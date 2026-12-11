import type {
  Graph,
  Workflow,
  WorkflowNode,
  WorkflowEdge,
} from "@flowforge/shared-types";
const node = (
  id: string,
  type: WorkflowNode["type"],
  label: string,
  x: number,
  y: number,
  config: Record<string, unknown>,
): WorkflowNode =>
  ({ id, type, label, position: { x, y }, config }) as WorkflowNode;
const edge = (
  source: string,
  target: string,
  branch?: string,
): WorkflowEdge => ({
  id: `${source}-${target}`,
  source,
  target,
  ...(branch ? { sourceHandle: branch } : {}),
});
const make = (
  id: string,
  name: string,
  description: string,
  tags: string[],
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
): Workflow => ({
  id,
  name,
  description,
  tags,
  graph: { nodes, edges },
  versions: [],
  updatedAt: new Date().toISOString(),
  revision: 1,
});
export function exampleWorkflows(): Workflow[] {
  return [
    make(
      "incident-response",
      "Incident investigation",
      "Enrich incoming incidents, assess severity, and route the response.",
      ["Operations", "Production"],
      [
        node("trigger", "manual", "Incident received", 20, 210, {
          payload: {
            incidentId: "INC-2408",
            service: "payments-api",
            severity: 3,
          },
        }),
        node("logs", "http", "Fetch service logs", 285, 100, {
          url: "mock://logs",
          method: "GET",
        }),
        node("metrics", "http", "Fetch metrics", 285, 320, {
          url: "mock://metrics",
          method: "GET",
        }),
        node("enrich", "merge", "Enrich incident", 555, 210, {
          mode: "object",
        }),
        node("severity", "condition", "Critical severity?", 825, 210, {
          path: "logs.severity",
          operator: "gte",
          value: 3,
        }),
        node("alert", "output", "Escalate incident", 1095, 100, { path: "" }),
        node("archive", "output", "Archive incident", 1095, 320, { path: "" }),
      ],
      [
        edge("trigger", "logs"),
        edge("trigger", "metrics"),
        edge("logs", "enrich"),
        edge("metrics", "enrich"),
        edge("enrich", "severity"),
        edge("severity", "alert", "true"),
        edge("severity", "archive", "false"),
      ],
    ),
    make(
      "api-processing",
      "API data processing",
      "Fetch incidents, normalize records, keep critical events and summarize.",
      ["Data pipeline"],
      [
        node("start", "manual", "Manual trigger", 20, 180, { payload: {} }),
        node("fetch", "http", "Fetch incidents", 285, 180, {
          url: "mock://incidents",
          method: "GET",
        }),
        node("map", "transform", "Normalize records", 550, 180, {
          path: "",
          mapping: { id: "id", service: "service", severity: "severity" },
        }),
        node("filter", "filter", "Critical only", 815, 180, {
          path: "",
          field: "severity",
          operator: "gte",
          value: 3,
        }),
        node("count", "aggregate", "Count incidents", 1080, 180, {
          path: "",
          operation: "count",
        }),
        node("result", "output", "Pipeline result", 1345, 180, { path: "" }),
      ],
      [
        edge("start", "fetch"),
        edge("fetch", "map"),
        edge("map", "filter"),
        edge("filter", "count"),
        edge("count", "result"),
      ],
    ),
    make(
      "parallel-aggregation",
      "Parallel API aggregation",
      "Retrieve independent service signals concurrently and merge the results.",
      ["Parallel", "Integrations"],
      [
        node("start", "manual", "Manual trigger", 20, 210, { payload: {} }),
        node("logs", "http", "Application logs", 300, 40, {
          url: "mock://logs",
          method: "GET",
        }),
        node("metrics", "http", "Service metrics", 300, 210, {
          url: "mock://metrics",
          method: "GET",
        }),
        node("deploys", "http", "Recent deployments", 300, 380, {
          url: "mock://deploys",
          method: "GET",
        }),
        node("merge", "merge", "Combine signals", 600, 210, { mode: "object" }),
        node("result", "output", "Investigation context", 900, 210, {
          path: "",
        }),
      ],
      [
        edge("start", "logs"),
        edge("start", "metrics"),
        edge("start", "deploys"),
        edge("logs", "merge"),
        edge("metrics", "merge"),
        edge("deploys", "merge"),
        edge("merge", "result"),
      ],
    ),
    make(
      "graphql-pipeline",
      "GraphQL data pipeline",
      "Query nested records and aggregate the extracted incident data.",
      ["GraphQL", "Data pipeline"],
      [
        node("start", "manual", "Manual trigger", 20, 180, { payload: {} }),
        node("query", "graphql", "Query incidents", 300, 180, {
          url: "mock://graphql",
          query: "query { incidents { id severity service } }",
        }),
        node("extract", "transform", "Extract incidents", 580, 180, {
          path: "data.incidents",
        }),
        node("aggregate", "aggregate", "Average severity", 860, 180, {
          path: "",
          operation: "average",
          field: "severity",
        }),
        node("result", "output", "Query result", 1140, 180, { path: "" }),
      ],
      [
        edge("start", "query"),
        edge("query", "extract"),
        edge("extract", "aggregate"),
        edge("aggregate", "result"),
      ],
    ),
    make(
      "retry-demo",
      "Failure & retry lab",
      "Observe backoff, transient failures and cancellation in a deterministic workflow.",
      ["Testing", "Retries"],
      [
        node("start", "manual", "Manual trigger", 20, 180, {
          payload: { ready: true },
        }),
        {
          ...node("retry", "delay", "Transient operation", 300, 180, {
            ms: 500,
            failAttempts: 2,
          }),
          retry: { attempts: 3, backoffMs: 150 },
        },
        node("wait", "delay", "Cancellable delay", 580, 180, { ms: 2500 }),
        node("result", "output", "Recovered result", 860, 180, { path: "" }),
      ],
      [edge("start", "retry"), edge("retry", "wait"), edge("wait", "result")],
    ),
  ];
}
export const mockData = {
  incidents: [
    { id: "INC-2408", service: "payments-api", severity: 3 },
    { id: "INC-2407", service: "auth-service", severity: 2 },
    { id: "INC-2406", service: "checkout", severity: 4 },
    { id: "INC-2405", service: "notifications", severity: 1 },
  ],
  logs: {
    service: "payments-api",
    severity: 3,
    errorCount: 42,
    message: "Connection pool exhausted",
    entries: [
      { level: "error", message: "Database connection timeout" },
      { level: "warn", message: "Pool utilization above 90%" },
    ],
  },
  metrics: {
    p95LatencyMs: 842,
    errorRate: 0.032,
    cpuPercent: 72,
    requestsPerMinute: 1840,
  },
  deploys: [
    {
      sha: "a92f6c1",
      service: "payments-api",
      status: "healthy",
      deployedAt: "2026-12-07T02:30:00Z",
    },
  ],
};
export function mockResponse(url: string): unknown {
  const name = url.replace("mock://", "");
  if (name === "graphql") return { data: { incidents: mockData.incidents } };
  if (Object.hasOwn(mockData, name))
    return mockData[name as keyof typeof mockData];
  throw new Error(`Unknown local fixture: ${name}`);
}
export const emptyGraph = (): Graph => ({
  nodes: [
    node("trigger", "manual", "Manual trigger", 100, 180, {
      payload: { message: "Hello, FlowForge" },
    }),
  ],
  edges: [],
});
