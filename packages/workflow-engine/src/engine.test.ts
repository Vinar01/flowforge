import { describe, it, expect } from "vitest";
import { setTimeout as sleep } from "node:timers/promises";
import {
  createExecution,
  runExecution,
  readPath,
  compare,
  transform,
} from "./index";
import { exampleWorkflows } from "../../../apps/api/src/examples";
import { requestNode } from "../../../apps/api/src/security";
import type { Graph, WorkflowNode } from "@flowforge/shared-types";
const node = (
  id: string,
  type: WorkflowNode["type"] = "delay",
  config: unknown = { ms: 5 },
): WorkflowNode =>
  ({ id, type, label: id, position: { x: 0, y: 0 }, config }) as WorkflowNode;
const graph = (nodes: WorkflowNode[], pairs: string[][]): Graph => ({
  nodes: [node("t", "manual", { payload: { severity: 3 } }), ...nodes],
  edges: pairs.map(([source, target, sourceHandle], i) => ({
    id: String(i),
    source,
    target,
    ...(sourceHandle ? { sourceHandle } : {}),
  })),
});
const execute = (g: Graph, options: Parameters<typeof runExecution>[1] = {}) =>
  runExecution(createExecution(g, "w", "Test"), options);
describe("dependency-aware scheduler", () => {
  it("starts dependents only after all dependencies complete", async () => {
    const g = graph(
      [node("a"), node("b"), node("m", "merge", { mode: "object" })],
      [
        ["t", "a"],
        ["t", "b"],
        ["a", "m"],
        ["b", "m"],
      ],
    );
    const states: string[] = [];
    const e = await execute(g, {
      onEvent: (event) => {
        if (
          event.kind === "node" &&
          event.execution.nodes[event.nodeId!].status === "RUNNING"
        )
          states.push(event.nodeId!);
      },
    });
    expect(e.status).toBe("SUCCESS");
    expect(states.at(-1)).toBe("m");
    expect(e.nodes.m.output).toEqual({
      a: { severity: 3 },
      b: { severity: 3 },
    });
  });
  it("runs parallel tasks with a strict configurable concurrency cap", async () => {
    const nodes = Array.from({ length: 8 }, (_, i) => node(`n${i}`));
    let active = 0,
      max = 0;
    const e = await execute(
      graph(
        nodes,
        nodes.map((n) => ["t", n.id]),
      ),
      {
        concurrency: 3,
        handler: async (_n, input, signal) => {
          active++;
          max = Math.max(active, max);
          await sleep(10, undefined, { signal });
          active--;
          return input;
        },
      },
    );
    expect(e.status).toBe("SUCCESS");
    expect(max).toBe(3);
  });
  it("skips inactive branches and merges successful active inputs", async () => {
    const g = graph(
      [
        node("c", "condition", { path: "severity", operator: "gte", value: 3 }),
        node("yes"),
        node("no"),
        node("m", "merge", { mode: "object" }),
      ],
      [
        ["t", "c"],
        ["c", "yes", "true"],
        ["c", "no", "false"],
        ["yes", "m"],
        ["no", "m"],
      ],
    );
    const e = await execute(g);
    expect(e.nodes.yes.status).toBe("SUCCESS");
    expect(e.nodes.no.status).toBe("SKIPPED");
    expect(e.nodes.m.status).toBe("SUCCESS");
    expect(e.nodes.m.output).toEqual({ yes: { severity: 3 } });
  });
  it("skips downstream merge when all incoming branches are inactive", async () => {
    const g = graph(
      [
        node("c", "condition", { path: "severity", operator: "lt", value: 1 }),
        node("a"),
        node("b"),
        node("m", "merge", { mode: "array" }),
      ],
      [
        ["t", "c"],
        ["c", "a", "true"],
        ["a", "b"],
        ["a", "m"],
        ["b", "m"],
      ],
    );
    const e = await execute(g);
    expect(e.nodes.m.status).toBe("SKIPPED");
    expect(e.status).toBe("SUCCESS");
  });
  it("propagates failures to descendants while independent work succeeds", async () => {
    const g = graph(
      [
        node("a", "delay", { ms: 1, failAttempts: 2 }),
        node("b"),
        node("child"),
      ],
      [
        ["t", "a"],
        ["t", "b"],
        ["a", "child"],
      ],
    );
    const e = await execute(g);
    expect(e.status).toBe("FAILED");
    expect(e.nodes.child.status).toBe("SKIPPED");
    expect(e.nodes.b.status).toBe("SUCCESS");
  });
  it("retries with exponential backoff and records attempts", async () => {
    const n = {
      ...node("a", "delay", { ms: 1, failAttempts: 2 }),
      retry: { attempts: 3, backoffMs: 2 },
    };
    const e = await execute(graph([n], [["t", "a"]]));
    expect(e.nodes.a.attempts).toBe(3);
    expect(e.nodes.a.status).toBe("SUCCESS");
    expect(e.logs.filter((l) => l.level === "warn")).toHaveLength(2);
    expect(e.nodes.a.durationMs).toBeGreaterThanOrEqual(6);
  });
  it("does not retry mutating HTTP without explicit permission", async () => {
    let calls = 0;
    const n = {
      ...node("a", "http", { url: "https://example.com", method: "POST" }),
      retry: { attempts: 3, backoffMs: 0 },
    };
    const e = await execute(graph([n], [["t", "a"]]), {
      request: async () => {
        calls++;
        throw new Error("Request failed");
      },
    });
    expect(calls).toBe(1);
    expect(e.status).toBe("FAILED");
  });
  it("honors an explicit idempotent retry policy", async () => {
    let calls = 0;
    const n = {
      ...node("a", "http", {
        url: "https://example.com",
        method: "POST",
        allowRetry: true,
      }),
      retry: { attempts: 3, backoffMs: 0 },
    };
    const e = await execute(graph([n], [["t", "a"]]), {
      request: async () => {
        if (++calls < 3) throw new Error("Transient");
        return { ok: true };
      },
    });
    expect(calls).toBe(3);
    expect(e.status).toBe("SUCCESS");
  });
  it("times out a task and propagates failure", async () => {
    const n = { ...node("a", "delay", { ms: 100 }), timeoutMs: 10 };
    const e = await execute(graph([n], [["t", "a"]]));
    expect(e.nodes.a.error).toContain("timed out");
    expect(e.status).toBe("FAILED");
  });
  it("times out an uncooperative handler without hanging scheduler", async () => {
    const n = { ...node("a"), timeoutMs: 10 };
    const e = await execute(graph([n], [["t", "a"]]), {
      handler: async (n) => (n.id === "t" ? {} : new Promise(() => {})),
    });
    expect(e.nodes.a.status).toBe("FAILED");
  });
  it("cancels running and pending nodes", async () => {
    const controller = new AbortController();
    const promise = execute(
      graph(
        [node("a", "delay", { ms: 200 }), node("b")],
        [
          ["t", "a"],
          ["a", "b"],
        ],
      ),
      { signal: controller.signal },
    );
    setTimeout(() => controller.abort(), 10);
    const e = await promise;
    expect(e.status).toBe("CANCELLED");
    expect(e.nodes.a.status).toBe("CANCELLED");
    expect(e.nodes.b.status).toBe("CANCELLED");
  });
  it("honors an already cancelled execution", async () => {
    const e = await execute(graph([node("a")], [["t", "a"]]), {
      signal: AbortSignal.abort(),
    });
    expect(e.status).toBe("CANCELLED");
    expect(Object.values(e.nodes).every((n) => n.status === "CANCELLED")).toBe(
      true,
    );
  });
  it("rejects invalid graphs before scheduling", async () => {
    await expect(execute(graph([node("a")], []))).rejects.toThrow(
      "disconnected",
    );
  });
  it("snapshots the execution independently of draft changes", () => {
    const g = graph([node("a")], [["t", "a"]]);
    const e = createExecution(g, "w", "Test");
    g.nodes[0].label = "Changed";
    expect(e.graph.nodes[0].label).toBe("t");
  });
  it("redacts sensitive keys in published data", async () => {
    const g: Graph = {
      nodes: [
        node("t", "manual", {
          payload: {
            token: "secret",
            nested: { authorization: "Bearer secret" },
            ok: true,
          },
        }),
      ],
      edges: [],
    };
    const e = await execute(g);
    expect(e.nodes.t.output).toEqual({
      token: "[REDACTED]",
      nested: { authorization: "[REDACTED]" },
      ok: true,
    });
    expect(JSON.stringify(e.logs)).not.toContain("Bearer");
  });
  it.each(
    exampleWorkflows()
      .slice(0, 4)
      .map((w) => [w.name, w.graph] as const),
  )(
    "executes the %s local example",
    async (_name, g) => {
      const e = await execute(g, { request: requestNode });
      expect(e.status).toBe("SUCCESS");
    },
    5000,
  );
});
describe("restricted expression system", () => {
  it("reads own properties and indexed arrays", () =>
    expect(readPath({ data: [{ id: 4 }] }, "$.data[0].id")).toBe(4));
  it("returns undefined for absent paths", () =>
    expect(readPath({}, "a.b")).toBeUndefined());
  it.each(["constructor.name", "__proto__.x", "a()", "process.env", "a[foo]"])(
    "cannot access unsafe path %s",
    (path) => {
      if (path === "process.env") expect(readPath({}, path)).toBeUndefined();
      else expect(() => readPath({}, path)).toThrow();
    },
  );
  it("maps arrays with declarative property selections", () =>
    expect(
      transform({ items: [{ x: 1 }, { x: 2 }] }, "items", { value: "x" }),
    ).toEqual([{ value: 1 }, { value: 2 }]));
  it("supports explicit comparisons", () => {
    expect(compare(3, "gte", 2)).toBe(true);
    expect(compare("abc", "contains", "b")).toBe(true);
    expect(compare(null, "exists", null)).toBe(false);
    expect(() => compare(1, "eval", 2)).toThrow();
  });
});
