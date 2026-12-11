import { z } from "zod";
export const nodeKinds = [
  "manual",
  "webhook",
  "http",
  "graphql",
  "transform",
  "condition",
  "filter",
  "delay",
  "aggregate",
  "merge",
  "output",
] as const;
export type NodeKind = (typeof nodeKinds)[number];
export type Json =
  | null
  | boolean
  | number
  | string
  | Json[]
  | { [key: string]: Json };
export type Status =
  | "PENDING"
  | "READY"
  | "RUNNING"
  | "SUCCESS"
  | "FAILED"
  | "SKIPPED"
  | "CANCELLED";
export const configSchemas = {
  manual: z.object({ payload: z.unknown().optional() }),
  webhook: z.object({ payload: z.unknown().optional() }),
  http: z.object({
    url: z.string().min(1),
    method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).default("GET"),
    headers: z.record(z.string(), z.string()).optional(),
    query: z.record(z.string(), z.string()).optional(),
    body: z.unknown().optional(),
    timeoutMs: z.number().int().min(10).max(60000).optional(),
    allowRetry: z.boolean().optional(),
  }),
  graphql: z.object({
    url: z.string().min(1),
    query: z.string().min(1),
    variables: z.record(z.string(), z.unknown()).optional(),
    allowRetry: z.boolean().optional(),
  }),
  transform: z.object({
    path: z.string().default(""),
    mapping: z.record(z.string(), z.string()).optional(),
  }),
  condition: z.object({
    path: z.string(),
    operator: z.enum([
      "eq",
      "neq",
      "gt",
      "gte",
      "lt",
      "lte",
      "contains",
      "exists",
    ]),
    value: z.unknown().optional(),
  }),
  filter: z.object({
    path: z.string().default(""),
    field: z.string(),
    operator: z.enum([
      "eq",
      "neq",
      "gt",
      "gte",
      "lt",
      "lte",
      "contains",
      "exists",
    ]),
    value: z.unknown().optional(),
  }),
  delay: z.object({
    ms: z.number().int().min(0).max(60000),
    failAttempts: z.number().int().min(0).max(5).optional(),
  }),
  aggregate: z.object({
    path: z.string().default(""),
    operation: z.enum(["count", "sum", "average", "collect"]),
    field: z.string().optional(),
  }),
  merge: z.object({ mode: z.enum(["array", "object"]).default("array") }),
  output: z.object({ path: z.string().default("") }),
};
export type NodeConfig<K extends NodeKind> = z.infer<(typeof configSchemas)[K]>;
export type WorkflowNode = {
  [K in NodeKind]: {
    id: string;
    type: K;
    label: string;
    position: { x: number; y: number };
    config: NodeConfig<K>;
    retry?: { attempts: number; backoffMs: number };
    timeoutMs?: number;
  };
}[NodeKind];
export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}
export interface Graph {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}
export interface Version {
  id: string;
  number: number;
  createdAt: string;
  graph: Graph;
}
export interface Workflow {
  id: string;
  name: string;
  description: string;
  tags: string[];
  graph: Graph;
  versions: Version[];
  updatedAt: string;
  revision: number;
}
export interface NodeExecution {
  nodeId: string;
  status: Status;
  input?: unknown;
  output?: unknown;
  error?: string;
  startedAt?: string;
  completedAt?: string;
  durationMs: number;
  attempts: number;
}
export interface ExecutionLog {
  id: string;
  timestamp: string;
  nodeId?: string;
  level: "info" | "warn" | "error";
  message: string;
}
export interface Execution {
  id: string;
  workflowId: string;
  workflowName: string;
  versionId: string;
  graph: Graph;
  status: Status;
  startedAt: string;
  completedAt?: string;
  durationMs: number;
  nodes: Record<string, NodeExecution>;
  logs: ExecutionLog[];
}
export interface ExecutionEvent {
  executionId: string;
  execution: Execution;
  kind: "execution" | "node" | "log";
  nodeId?: string;
  log?: ExecutionLog;
}
export const graphSchema = z.object({
  nodes: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        type: z.enum(nodeKinds),
        label: z.string().min(1).max(120),
        position: z.object({ x: z.number().finite(), y: z.number().finite() }),
        config: z.record(z.string(), z.unknown()),
        retry: z
          .object({
            attempts: z.number().int().min(1).max(5),
            backoffMs: z.number().int().min(0).max(10000),
          })
          .optional(),
        timeoutMs: z.number().int().min(10).max(60000).optional(),
      }),
    )
    .min(1)
    .max(5000),
  edges: z
    .array(
      z.object({
        id: z.string().min(1),
        source: z.string(),
        target: z.string(),
        sourceHandle: z.string().optional(),
        targetHandle: z.string().optional(),
      }),
    )
    .max(20000),
});
export function parseGraph(value: unknown): Graph {
  const graph = graphSchema.parse(value);
  return {
    ...graph,
    nodes: graph.nodes.map((n) => ({
      ...n,
      config: configSchemas[n.type].parse(n.config),
    })),
  } as Graph;
}
export interface NodeDefinition {
  kind: NodeKind;
  title: string;
  description: string;
  category: "Triggers" | "Integrations" | "Logic & data" | "Flow control";
  color: string;
  icon: string;
  defaults: Record<string, unknown>;
}
export const registry: NodeDefinition[] = [
  {
    kind: "manual",
    title: "Manual trigger",
    description: "Start a workflow on demand",
    category: "Triggers",
    color: "#d3a64a",
    icon: "MousePointer2",
    defaults: {
      payload: { incidentId: "INC-2408", service: "payments-api", severity: 3 },
    },
  },
  {
    kind: "webhook",
    title: "Webhook",
    description: "Receive an HTTP event",
    category: "Triggers",
    color: "#d3a64a",
    icon: "Webhook",
    defaults: { payload: {} },
  },
  {
    kind: "http",
    title: "HTTP request",
    description: "Connect to any REST API",
    category: "Integrations",
    color: "#7ea9e6",
    icon: "Globe",
    defaults: { url: "mock://incidents", method: "GET" },
  },
  {
    kind: "graphql",
    title: "GraphQL query",
    description: "Query structured API data",
    category: "Integrations",
    color: "#bd91d7",
    icon: "Braces",
    defaults: {
      url: "mock://graphql",
      query: "query { incidents { id severity service } }",
    },
  },
  {
    kind: "transform",
    title: "Transform",
    description: "Shape and map your data",
    category: "Logic & data",
    color: "#ab91e5",
    icon: "Braces",
    defaults: {
      path: "",
      mapping: { id: "id", service: "service", severity: "severity" },
    },
  },
  {
    kind: "condition",
    title: "Condition",
    description: "Route by a comparison",
    category: "Logic & data",
    color: "#d4a665",
    icon: "GitBranch",
    defaults: { path: "severity", operator: "gte", value: 3 },
  },
  {
    kind: "filter",
    title: "Filter",
    description: "Keep matching records",
    category: "Logic & data",
    color: "#64b8ac",
    icon: "ListFilter",
    defaults: { path: "", field: "severity", operator: "gte", value: 3 },
  },
  {
    kind: "aggregate",
    title: "Aggregate",
    description: "Summarize a collection",
    category: "Logic & data",
    color: "#64b8ac",
    icon: "Layers",
    defaults: { path: "", operation: "count" },
  },
  {
    kind: "delay",
    title: "Delay",
    description: "Pause or simulate a task",
    category: "Flow control",
    color: "#d4a665",
    icon: "Timer",
    defaults: { ms: 800 },
  },
  {
    kind: "merge",
    title: "Merge",
    description: "Combine active branches",
    category: "Flow control",
    color: "#ab91e5",
    icon: "Combine",
    defaults: { mode: "object" },
  },
  {
    kind: "output",
    title: "Output",
    description: "Return the final result",
    category: "Flow control",
    color: "#7ab78e",
    icon: "ArrowUpRight",
    defaults: { path: "" },
  },
];
export const definition = (kind: NodeKind) =>
  registry.find((n) => n.kind === kind)!;
export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        /authorization|cookie|password|secret|token|api.?key/i.test(k)
          ? "[REDACTED]"
          : redact(v),
      ]),
    );
  return value;
}

/** JSON object member order is not part of graph identity. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (item && typeof item === "object" && !Array.isArray(item))
      return Object.fromEntries(
        Object.entries(item).sort(([a], [b]) => a.localeCompare(b)),
      );
    return item;
  });
}
