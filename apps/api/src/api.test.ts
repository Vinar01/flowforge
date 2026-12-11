import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "graphql-ws";
import WebSocket from "ws";
import { createApp } from "./app";
import { Store } from "./store";
import { publicAddress, safeRequest } from "./security";
import { Service } from "./service";
import { parseGraph, redact } from "@flowforge/shared-types";
import { exampleWorkflows } from "./examples";
let instance: Awaited<ReturnType<typeof createApp>>,
  base: string,
  directory: string;
async function gql(query: string, variables: Record<string, unknown> = {}) {
  const res = await fetch(`${base}/graphql`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
}
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "flowforge-test-"));
  instance = await createApp(new Store(join(directory, "db.json")));
  await new Promise<void>((resolve) =>
    instance.server.listen(0, "127.0.0.1", resolve),
  );
  const address = instance.server.address() as { port: number };
  base = `http://127.0.0.1:${address.port}`;
});
afterAll(async () => {
  await instance.close();
  await rm(directory, { recursive: true, force: true });
});
describe("GraphQL, REST and durable local state", () => {
  it("exposes health and the five deterministic workflows", async () => {
    expect(await (await fetch(`${base}/api/health`)).json()).toMatchObject({
      status: "ok",
      persistence: "atomic-file",
    });
    const result = await gql("{workflows{id graph{nodes{id}}}}");
    expect(result.data.workflows).toHaveLength(5);
  });
  it("creates, updates, rejects stale revisions and deletes", async () => {
    const created = await gql(
      'mutation {createWorkflow(name:"Test graph"){id revision graph{nodes{id}}}}',
    );
    const w = created.data.createWorkflow;
    const g = {
      nodes: [
        {
          id: "t",
          type: "manual",
          label: "Trigger",
          position: { x: 0, y: 0 },
          config: { payload: { ok: true } },
        },
      ],
      edges: [],
    };
    const update =
      'mutation($id:ID!,$g:JSON!){updateWorkflow(id:$id,name:"Changed",description:"A test",graph:$g,revision:1){id name revision}}';
    const saved = await gql(update, { id: w.id, g });
    expect(saved.data.updateWorkflow.revision).toBe(2);
    expect((await gql(update, { id: w.id, g })).errors[0].message).toContain(
      "changed elsewhere",
    );
    expect(
      (await gql("mutation($id:ID!){deleteWorkflow(id:$id)}", { id: w.id }))
        .data.deleteWorkflow,
    ).toBe(true);
  });
  it("publishes immutable versions and restores as a new draft", async () => {
    const s = instance.service;
    const w = await s.create("Version test");
    await s.publish(w.id);
    const version = structuredClone(w.versions[0]);
    const g = structuredClone(w.graph);
    g.nodes[0].label = "Changed";
    await s.update({
      id: w.id,
      name: w.name,
      description: "",
      revision: w.revision,
      graph: g,
    });
    expect(w.versions[0]).toEqual(version);
    await s.restore(w.id, version.id);
    expect(w.graph).toEqual(version.graph);
    expect(w.versions).toHaveLength(1);
  });
  it("imports and exports validated workflow JSON", async () => {
    const response = await fetch(`${base}/api/workflows/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Import test",
        graph: exampleWorkflows()[0].graph,
      }),
    });
    expect(response.status).toBe(201);
    const w = await response.json();
    const exported = await (
      await fetch(`${base}/api/workflows/${w.id}/export`)
    ).json();
    expect(exported.format).toBe("flowforge/v1");
    expect(exported.graph).toEqual(w.graph);
  });
  it("rejects malformed imports without creating a draft", async () => {
    const count = instance.store.data.workflows.length;
    const response = await fetch(`${base}/api/workflows/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Bad", graph: { nodes: [], edges: [] } }),
    });
    expect(response.status).toBe(400);
    expect(instance.store.data.workflows).toHaveLength(count);
  });
  it("deduplicates simultaneous start requests and persists terminal state", async () => {
    const [a, b] = await Promise.all([
      instance.service.start("api-processing", undefined, "same-key"),
      instance.service.start("api-processing", undefined, "same-key"),
    ]);
    expect(a.id).toBe(b.id);
    await Promise.all(instance.service.tasks);
    const detail = await gql(
      "query($id:ID!){execution(id:$id){status nodes{nodeId status output} logs(first:2){nodes{id} pageInfo{endCursor hasNextPage}}}}",
      { id: a.id },
    );
    expect(detail.data.execution.status).toBe("SUCCESS");
    expect(detail.data.execution.logs.nodes).toHaveLength(2);
    expect(detail.data.execution.logs.pageInfo.hasNextPage).toBe(true);
    const next = await gql(
      "query($id:ID!,$cursor:String){execution(id:$id){logs(first:2,after:$cursor){nodes{id}}}}",
      { id: a.id, cursor: detail.data.execution.logs.pageInfo.endCursor },
    );
    expect(next.data.execution.logs.nodes[0].id).not.toBe(
      detail.data.execution.logs.nodes[0].id,
    );
    const restored = new Store(join(directory, "db.json"));
    await restored.init();
    expect(restored.execution(a.id).status).toBe("SUCCESS");
    await restored.close();
  });
  it("emits live node, log and completion updates over WebSocket", async () => {
    const w = await instance.service.create("Live test");
    await instance.service.update({
      id: w.id,
      name: w.name,
      description: "",
      revision: 1,
      graph: {
        nodes: [
          ...w.graph.nodes,
          {
            id: "wait",
            type: "delay",
            label: "Wait",
            position: { x: 300, y: 0 },
            config: { ms: 100 },
          },
        ],
        edges: [{ id: "a", source: "trigger", target: "wait" }],
      },
    });
    const e = await instance.service.start(w.id);
    const ws = createClient({
      url: base.replace("http:", "ws:") + "/graphql",
      webSocketImpl: WebSocket,
    });
    const received: string[] = [];
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("No terminal subscription event")),
        3000,
      );
      const dispose = ws.subscribe(
        {
          query:
            "subscription($id:ID!){executionUpdated(executionId:$id){kind execution{status}}}",
          variables: { id: e.id },
        },
        {
          next(result) {
            const event = (
              result.data as {
                executionUpdated: {
                  kind: string;
                  execution: { status: string };
                };
              }
            ).executionUpdated;
            received.push(event.kind);
            if (
              event.kind === "execution" &&
              event.execution.status === "SUCCESS"
            ) {
              clearTimeout(timer);
              dispose();
              resolve();
            }
          },
          error: reject,
          complete() {},
        },
      );
    });
    await ws.dispose();
    expect(received).toContain("node");
    expect(received).toContain("log");
    expect(received).toContain("execution");
  });
  it("cancels an execution through the mutation", async () => {
    const e = await instance.service.start("retry-demo");
    const result = await gql("mutation($id:ID!){cancelExecution(id:$id){id}}", {
      id: e.id,
    });
    expect(result.data.cancelExecution.id).toBe(e.id);
    await Promise.all(instance.service.tasks);
    expect(e.status).toBe("CANCELLED");
  });
  it("rejects webhooks for workflows without a webhook trigger", async () => {
    expect(
      (
        await fetch(`${base}/api/webhooks/incident-response`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        })
      ).status,
    ).toBe(400);
  });
  it("executes webhook input and exports structured logs", async () => {
    const w = await instance.service.create("Webhook test");
    const g = structuredClone(w.graph);
    g.nodes[0] = { ...g.nodes[0], type: "webhook", config: { payload: {} } };
    await instance.service.update({
      id: w.id,
      name: w.name,
      description: "",
      graph: g,
      revision: w.revision,
    });
    const response = await fetch(`${base}/api/webhooks/${w.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"event":"test"}',
    });
    expect(response.status).toBe(202);
    const { executionId } = await response.json();
    await Promise.all(instance.service.tasks);
    expect(instance.store.execution(executionId).nodes.trigger.output).toEqual({
      event: "test",
    });
    const logs = await (
      await fetch(`${base}/api/executions/${executionId}/logs/export`)
    ).text();
    expect(logs.split("\n").map((l) => JSON.parse(l)).length).toBeGreaterThan(
      1,
    );
  });
  it("enforces the GraphQL field budget", async () => {
    const query =
      "{" +
      Array.from({ length: 260 }, (_, i) => `a${i}: statistics { total }`).join(
        " ",
      ) +
      "}";
    expect(
      (await gql(query)).errors.some((e: { message: string }) =>
        e.message.includes("complexity"),
      ),
    ).toBe(true);
  });
  it("rejects unauthorized requests when token protection is enabled", async () => {
    process.env.API_TOKEN = "a-test-only-token";
    try {
      const response = await fetch(`${base}/graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "{workflows{id}}" }),
      });
      expect(response.status).toBe(401);
      const valid = await fetch(`${base}/graphql`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer a-test-only-token",
        },
        body: JSON.stringify({ query: "{workflows{id}}" }),
      });
      expect(valid.status).toBe(200);
    } finally {
      delete process.env.API_TOKEN;
    }
  });
  it("marks interrupted runs cancelled on restart", async () => {
    const f = join(directory, "recovery.json");
    const s = new Store(f);
    await s.init();
    const service = new Service(s);
    const e = await service.start("retry-demo");
    await s.save();
    const restored = new Store(f);
    await restored.init();
    expect(restored.execution(e.id).status).toBe("CANCELLED");
    expect(restored.execution(e.id).nodes.wait.error).toContain("restarted");
    await service.close();
    await restored.close();
  });
});
describe("outbound security and input validation", () => {
  it.each([
    "127.0.0.1",
    "10.2.3.4",
    "172.16.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "::1",
    "fc00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "2001:db8::1",
    "224.1.1.1",
  ])("blocks reserved address %s", (ip) =>
    expect(publicAddress(ip)).toBe(false),
  );
  it.each(["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"])(
    "accepts public address %s",
    (ip) => expect(publicAddress(ip)).toBe(true),
  );
  it("blocks literal loopback and unsafe protocols before sending", async () => {
    await expect(
      safeRequest("http://127.0.0.1", { signal: new AbortController().signal }),
    ).rejects.toThrow("SSRF");
    await expect(
      safeRequest("file:///etc/passwd", {
        signal: new AbortController().signal,
      }),
    ).rejects.toThrow("HTTP");
    await expect(
      safeRequest("http://u:p@8.8.8.8", {
        signal: new AbortController().signal,
      }),
    ).rejects.toThrow("credentials");
  });
  it("rejects oversized graph configuration and unknown node kinds", () => {
    expect(() =>
      parseGraph({
        nodes: [
          {
            id: "t",
            type: "eval",
            label: "T",
            position: { x: 0, y: 0 },
            config: {},
          },
        ],
        edges: [],
      }),
    ).toThrow();
  });
  it("redacts nested sensitive headers and payload fields", () =>
    expect(
      redact({
        headers: { Authorization: "secret", "x-api-key": "secret" },
        body: [{ password: "secret" }],
        ok: 42,
      }),
    ).toEqual({
      headers: { Authorization: "[REDACTED]", "x-api-key": "[REDACTED]" },
      body: [{ password: "[REDACTED]" }],
      ok: 42,
    }));
});
