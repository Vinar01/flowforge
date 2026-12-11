import { randomUUID } from "node:crypto";
import {
  parseGraph,
  canonicalJson,
  type ExecutionEvent,
  type Workflow,
} from "@flowforge/shared-types";
import { validateGraph } from "@flowforge/graph-utils";
import { createExecution, runExecution } from "@flowforge/workflow-engine";
import { emptyGraph } from "./examples";
import { requestNode } from "./security";
import { Store } from "./store";
export class Service {
  controllers = new Map<string, AbortController>();
  tasks = new Set<Promise<void>>();
  listeners = new Set<(event: ExecutionEvent) => void>();
  private keys = new Map<string, { id: string; created: number }>();
  private checkpoint: ReturnType<typeof setTimeout> | undefined;
  constructor(readonly store: Store) {}
  validate(value: unknown) {
    const graph = parseGraph(value);
    const errors = validateGraph(graph);
    if (errors.length) throw new Error(errors.join("; "));
    return graph;
  }
  async create(name: string) {
    if (!name.trim() || name.length > 120)
      throw new Error("Name must contain 1–120 characters");
    const w: Workflow = {
      id: randomUUID(),
      name: name.trim(),
      description: "",
      tags: [],
      graph: emptyGraph(),
      versions: [],
      updatedAt: new Date().toISOString(),
      revision: 1,
    };
    this.store.data.workflows.unshift(w);
    await this.store.save();
    return w;
  }
  async update(args: {
    id: string;
    name: string;
    description: string;
    graph: unknown;
    revision: number;
  }) {
    const w = this.store.workflow(args.id);
    if (args.revision !== w.revision)
      throw new Error("This workflow changed elsewhere. Reload before saving.");
    const graph = this.validate(args.graph);
    if (
      !args.name.trim() ||
      args.name.length > 120 ||
      args.description.length > 2000
    )
      throw new Error("Invalid workflow name or description");
    Object.assign(w, {
      name: args.name.trim(),
      description: args.description,
      graph,
      revision: w.revision + 1,
      updatedAt: new Date().toISOString(),
    });
    await this.store.save();
    return w;
  }
  async publish(id: string) {
    const w = this.store.workflow(id);
    this.validate(w.graph);
    w.versions.unshift({
      id: randomUUID(),
      number: w.versions.length + 1,
      createdAt: new Date().toISOString(),
      graph: structuredClone(w.graph),
    });
    w.revision++;
    await this.store.save();
    return w;
  }
  async restore(id: string, versionId: string) {
    const w = this.store.workflow(id);
    const v = w.versions.find((v) => v.id === versionId);
    if (!v) throw new Error("Version not found");
    w.graph = structuredClone(v.graph);
    w.revision++;
    w.updatedAt = new Date().toISOString();
    await this.store.save();
    return w;
  }
  async duplicate(id: string) {
    const w = structuredClone(this.store.workflow(id));
    w.id = randomUUID();
    w.name = `${w.name} (copy)`;
    w.versions = [];
    w.revision = 1;
    w.updatedAt = new Date().toISOString();
    this.store.data.workflows.unshift(w);
    await this.store.save();
    return w;
  }
  async remove(id: string) {
    this.store.workflow(id);
    this.store.data.workflows = this.store.data.workflows.filter(
      (w) => w.id !== id,
    );
    await this.store.save();
    return true;
  }
  async start(workflowId: string, input?: unknown, idempotencyKey?: string) {
    const now = Date.now();
    for (const [key, value] of this.keys)
      if (now - value.created > 3600000) this.keys.delete(key);
    const key = idempotencyKey
      ? `${workflowId}:${idempotencyKey.slice(0, 200)}`
      : undefined;
    const existing = key ? this.keys.get(key) : undefined;
    if (existing) return this.store.execution(existing.id);
    if (this.controllers.size >= 8)
      throw new Error("At most 8 simultaneous executions are allowed");
    const w = this.store.workflow(workflowId);
    this.validate(w.graph);
    const execution = createExecution(
      w.graph,
      w.id,
      w.name,
      w.versions.find((v) => canonicalJson(v.graph) === canonicalJson(w.graph))
        ?.id ?? "draft-snapshot",
    );
    const controller = new AbortController();
    this.controllers.set(execution.id, controller);
    this.store.data.executions.unshift(execution);
    if (key) this.keys.set(key, { id: execution.id, created: now });
    try {
      await this.store.save();
    } catch (error) {
      this.controllers.delete(execution.id);
      if (key) this.keys.delete(key);
      throw error;
    }
    const task = runExecution(execution, {
      signal: controller.signal,
      input,
      request: requestNode,
      onEvent: (event) => {
        for (const listener of this.listeners) listener(event);
        if (!this.checkpoint)
          this.checkpoint = setTimeout(() => {
            this.checkpoint = undefined;
            void this.store.save().catch(console.error);
          }, 100);
      },
    })
      .then(async () => {
        await this.store.save();
      })
      .catch(async (error) => {
        execution.status = "FAILED";
        execution.completedAt = new Date().toISOString();
        console.error(error);
        await this.store.save();
      })
      .finally(() => {
        this.controllers.delete(execution.id);
        this.tasks.delete(task);
      });
    this.tasks.add(task);
    return execution;
  }
  async cancel(id: string) {
    const execution = this.store.execution(id);
    this.controllers.get(id)?.abort(new Error("Cancelled by user"));
    return execution;
  }
  events(
    executionId: string,
    kind?: string,
  ): AsyncIterableIterator<ExecutionEvent> {
    this.store.execution(executionId);
    const queue: ExecutionEvent[] = [];
    let wake: (() => void) | undefined;
    let closed = false;
    const listener = (event: ExecutionEvent) => {
      if (event.executionId === executionId && (!kind || event.kind === kind)) {
        if (queue.length >= 1000) {
          closed = true;
          this.listeners.delete(listener);
          wake?.();
          return;
        }
        queue.push(structuredClone(event));
        wake?.();
      }
    };
    this.listeners.add(listener);
    const remove = () => {
      closed = true;
      this.listeners.delete(listener);
      wake?.();
    };
    return {
      [Symbol.asyncIterator]() {
        return this;
      },
      next: async () => {
        while (!queue.length && !closed)
          await new Promise<void>((resolve) => {
            wake = resolve;
          });
        if (queue.length) return { value: queue.shift()!, done: false };
        return { value: undefined, done: true };
      },
      return: async () => {
        remove();
        return { value: undefined, done: true };
      },
      throw: async (error) => {
        remove();
        throw error;
      },
    };
  }
  async close() {
    if (this.checkpoint) clearTimeout(this.checkpoint);
    for (const c of this.controllers.values())
      c.abort(new Error("Server shutting down"));
    await Promise.allSettled(this.tasks);
    await this.store.save();
    await this.store.close();
  }
}
