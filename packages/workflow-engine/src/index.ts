import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { adjacency, validateGraph } from "@flowforge/graph-utils";
import {
  redact,
  type Graph,
  type WorkflowNode,
  type Execution,
  type ExecutionEvent,
  type NodeExecution,
} from "@flowforge/shared-types";
import { compare, readPath, transform } from "./expression";
export { compare, readPath, transform } from "./expression";
export interface EngineOptions {
  concurrency?: number;
  signal?: AbortSignal;
  input?: unknown;
  request?: (
    node: WorkflowNode,
    input: unknown,
    signal: AbortSignal,
  ) => Promise<unknown>;
  onEvent?: (event: ExecutionEvent) => void;
  handler?: (
    node: WorkflowNode,
    input: unknown,
    signal: AbortSignal,
    attempt: number,
  ) => Promise<unknown>;
}
export async function executeNode(
  node: WorkflowNode,
  input: unknown,
  signal: AbortSignal,
  attempt: number,
  options: EngineOptions,
): Promise<unknown> {
  signal.throwIfAborted();
  switch (node.type) {
    case "manual":
    case "webhook":
      return options.input ?? node.config.payload ?? {};
    case "http":
    case "graphql":
      if (!options.request)
        throw new Error("No external request adapter configured");
      return options.request(node, input, signal);
    case "transform":
      return transform(input, node.config.path, node.config.mapping);
    case "condition":
      return {
        branch: compare(
          readPath(input, node.config.path),
          node.config.operator,
          node.config.value,
        ),
        data: input,
      };
    case "filter": {
      const data = readPath(input, node.config.path);
      if (!Array.isArray(data)) throw new Error("Filter expects an array");
      return data.filter((item) =>
        compare(
          readPath(item, node.config.field),
          node.config.operator,
          node.config.value,
        ),
      );
    }
    case "aggregate":
      {
        const data = readPath(input, node.config.path);
        if (!Array.isArray(data)) throw new Error("Aggregate expects an array");
        const values = data.map((v) =>
          Number(node.config.field ? readPath(v, node.config.field) : v),
        );
        switch (node.config.operation) {
          case "count":
            return { count: data.length };
          case "collect":
            return data;
          case "sum":
          case "average":
            if (values.some((v) => !Number.isFinite(v)))
              throw new Error("Aggregate expects finite numeric values");
            return {
              [node.config.operation]:
                values.reduce((a, b) => a + b, 0) /
                (node.config.operation === "average" ? data.length || 1 : 1),
            };
        }
      }
      break;
    case "delay":
      await sleep(node.config.ms, undefined, { signal });
      if (attempt <= (node.config.failAttempts ?? 0))
        throw new Error("Controlled transient failure");
      return input;
    case "merge":
      return node.config.mode === "array"
        ? Object.values(input as object)
        : input;
    case "output":
      return readPath(input, node.config.path);
  }
  throw new Error("Unsupported node");
}
export function createExecution(
  graph: Graph,
  workflowId: string,
  workflowName: string,
  versionId = "draft",
): Execution {
  return {
    id: randomUUID(),
    workflowId,
    workflowName,
    versionId,
    graph: structuredClone(graph),
    status: "PENDING",
    startedAt: new Date().toISOString(),
    durationMs: 0,
    nodes: Object.fromEntries(
      graph.nodes.map((n) => [
        n.id,
        { nodeId: n.id, status: "PENDING", durationMs: 0, attempts: 0 },
      ]),
    ),
    logs: [],
  };
}
export async function runExecution(
  execution: Execution,
  options: EngineOptions = {},
): Promise<Execution> {
  const errors = validateGraph(execution.graph);
  if (errors.length) throw new Error(errors.join("; "));
  const { graph } = execution;
  const { outgoing, incoming } = adjacency(graph);
  const counts = new Map([...incoming].map(([id, e]) => [id, e.length]));
  const ready = graph.nodes
    .filter((n) => counts.get(n.id) === 0)
    .map((n) => n.id);
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const inactive = new Set<string>();
  const failed = new Set<string>();
  const controller = new AbortController();
  const abort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener("abort", abort, { once: true });
  if (options.signal?.aborted) abort();
  const start = performance.now();
  const limit = Math.max(1, Math.min(32, options.concurrency ?? 4));
  let running = 0,
    finished = 0;
  const emit = (
    kind: ExecutionEvent["kind"],
    nodeId?: string,
    log?: ExecutionEvent["log"],
  ) => {
    options.onEvent?.({
      executionId: execution.id,
      execution,
      kind,
      nodeId,
      log,
    });
  };
  const log = (
    message: string,
    nodeId?: string,
    level: "info" | "warn" | "error" = "info",
  ) => {
    const entry = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      nodeId,
      level,
      message,
    };
    execution.logs.push(entry);
    emit("log", nodeId, entry);
  };
  execution.status = "RUNNING";
  emit("execution");
  log(`Execution started · concurrency ${limit}`);
  function complete(id: string) {
    finished++;
    const state = execution.nodes[id];
    for (const edge of outgoing.get(id) ?? []) {
      if (state.status === "FAILED" || failed.has(id)) failed.add(edge.target);
      if (state.status === "SKIPPED" || state.status === "CANCELLED")
        inactive.add(edge.id);
      if (
        byId.get(id)?.type === "condition" &&
        state.status === "SUCCESS" &&
        String((state.output as { branch: boolean }).branch) !==
          edge.sourceHandle
      )
        inactive.add(edge.id);
      counts.set(edge.target, counts.get(edge.target)! - 1);
      if (counts.get(edge.target) === 0) ready.push(edge.target);
    }
  }
  async function task(id: string) {
    const node = byId.get(id)!;
    const state = execution.nodes[id];
    const edges = incoming.get(id) ?? [];
    const active = edges.filter((e) => !inactive.has(e.id));
    if (
      controller.signal.aborted ||
      failed.has(id) ||
      (edges.length > 0 && active.length === 0)
    ) {
      state.status = controller.signal.aborted ? "CANCELLED" : "SKIPPED";
      state.completedAt = new Date().toISOString();
      emit("node", id);
      complete(id);
      return;
    }
    state.status = "READY";
    emit("node", id);
    const values = active.map((e) => {
      const s = execution.nodes[e.source];
      return [
        e.source,
        byId.get(e.source)?.type === "condition"
          ? (s.output as { data: unknown })?.data
          : s.output,
      ] as const;
    });
    const input =
      values.length === 0
        ? options.input
        : values.length === 1 && node.type !== "merge"
          ? values[0][1]
          : Object.fromEntries(values);
    state.input = redact(input);
    state.status = "RUNNING";
    state.startedAt = new Date().toISOString();
    const nodeStart = performance.now();
    emit("node", id);
    log(`${node.label} started`, id);
    const retryAllowed =
      !["http", "graphql"].includes(node.type) ||
      ("allowRetry" in node.config && node.config.allowRetry === true) ||
      (node.type === "http" && node.config.method === "GET");
    const attempts = retryAllowed ? (node.retry?.attempts ?? 1) : 1;
    try {
      for (let attempt = 1; attempt <= attempts; attempt++) {
        state.attempts = attempt;
        const timeout = new AbortController();
        const cancel = () => timeout.abort(controller.signal.reason);
        controller.signal.addEventListener("abort", cancel, { once: true });
        if (controller.signal.aborted) cancel();
        const timer = setTimeout(
          () => timeout.abort(new Error("Node timed out")),
          node.timeoutMs ?? 30000,
        );
        try {
          const work = (
            options.handler ??
            ((n, i, s, a) => executeNode(n, i, s, a, options))
          )(node, input, timeout.signal, attempt);
          let rejectAbort: (() => void) | undefined;
          try {
            const aborted = new Promise<never>((_, reject) => {
              rejectAbort = () =>
                reject(timeout.signal.reason ?? new Error("Aborted"));
              timeout.signal.addEventListener("abort", rejectAbort, {
                once: true,
              });
              if (timeout.signal.aborted) rejectAbort();
            });
            state.output = redact(await Promise.race([work, aborted]));
          } finally {
            if (rejectAbort)
              timeout.signal.removeEventListener("abort", rejectAbort);
          }
          state.status = "SUCCESS";
          break;
        } catch (error) {
          if (controller.signal.aborted) throw error;
          if (attempt === attempts) throw error;
          log(`${node.label}: retry ${attempt}/${attempts - 1}`, id, "warn");
          await sleep(
            (node.retry?.backoffMs ?? 100) * 2 ** (attempt - 1),
            undefined,
            { signal: controller.signal },
          );
        } finally {
          clearTimeout(timer);
          controller.signal.removeEventListener("abort", cancel);
        }
      }
    } catch (error) {
      state.status = controller.signal.aborted ? "CANCELLED" : "FAILED";
      state.error = controller.signal.aborted
        ? "Execution cancelled"
        : error instanceof Error
          ? error.message
          : "Node failed";
      log(`${node.label}: ${state.error}`, id, "error");
    } finally {
      state.durationMs = performance.now() - nodeStart;
      state.completedAt = new Date().toISOString();
      log(`${node.label} ${state.status.toLowerCase()}`, id);
      emit("node", id);
      complete(id);
    }
  }
  await new Promise<void>((resolve, reject) => {
    function pump() {
      while (ready.length && running < limit) {
        const id = ready.shift()!;
        running++;
        task(id).then(() => {
          running--;
          pump();
        }, reject);
      }
      if (finished === graph.nodes.length && running === 0) resolve();
    }
    pump();
  });
  options.signal?.removeEventListener("abort", abort);
  execution.status = controller.signal.aborted
    ? "CANCELLED"
    : Object.values(execution.nodes).some((n) => n.status === "FAILED")
      ? "FAILED"
      : "SUCCESS";
  execution.durationMs = performance.now() - start;
  execution.completedAt = new Date().toISOString();
  log(
    `Execution ${execution.status.toLowerCase()} · ${Math.round(execution.durationMs)}ms`,
  );
  emit("execution");
  return execution;
}
export function durations(execution: Execution): Record<string, number> {
  return Object.fromEntries(
    Object.values(execution.nodes).map((n: NodeExecution) => [
      n.nodeId,
      n.durationMs,
    ]),
  );
}
