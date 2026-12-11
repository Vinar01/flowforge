import {
  configSchemas,
  canonicalJson,
  type Graph,
  type WorkflowEdge,
} from "@flowforge/shared-types";
export function adjacency(graph: Graph) {
  const outgoing = new Map(
    graph.nodes.map((n) => [n.id, [] as WorkflowEdge[]]),
  );
  const incoming = new Map(
    graph.nodes.map((n) => [n.id, [] as WorkflowEdge[]]),
  );
  for (const e of graph.edges) {
    outgoing.get(e.source)?.push(e);
    incoming.get(e.target)?.push(e);
  }
  return { outgoing, incoming };
}
export function cycle(graph: Graph): string[] | null {
  const { outgoing } = adjacency(graph);
  const colors = new Map<string, number>();
  for (const node of graph.nodes) {
    if (colors.get(node.id)) continue;
    const stack: { id: string; next: number }[] = [{ id: node.id, next: 0 }];
    colors.set(node.id, 1);
    while (stack.length) {
      const frame = stack[stack.length - 1],
        edges = outgoing.get(frame.id) ?? [];
      if (frame.next === edges.length) {
        colors.set(frame.id, 2);
        stack.pop();
        continue;
      }
      const target = edges[frame.next++].target;
      if (colors.get(target) === 1) {
        const start = stack.findIndex((f) => f.id === target);
        return [...stack.slice(start).map((f) => f.id), target];
      }
      if (!colors.get(target)) {
        colors.set(target, 1);
        stack.push({ id: target, next: 0 });
      }
    }
  }
  return null;
}
export function topologicalSort(graph: Graph): string[] {
  const { outgoing, incoming } = adjacency(graph);
  const degree = new Map([...incoming].map(([id, e]) => [id, e.length]));
  const queue = graph.nodes
    .filter((n) => degree.get(n.id) === 0)
    .map((n) => n.id);
  for (let i = 0; i < queue.length; i++)
    for (const e of outgoing.get(queue[i]) ?? []) {
      degree.set(e.target, degree.get(e.target)! - 1);
      if (degree.get(e.target) === 0) queue.push(e.target);
    }
  if (queue.length !== graph.nodes.length)
    throw new Error("Workflow contains a cycle");
  return queue;
}
export function traverse(
  graph: Graph,
  id: string,
  direction: "ancestors" | "descendants" = "descendants",
): Set<string> {
  const index =
    adjacency(graph)[direction === "ancestors" ? "incoming" : "outgoing"];
  const seen = new Set<string>();
  const queue = [id];
  for (let i = 0; i < queue.length; i++)
    for (const e of index.get(queue[i]) ?? []) {
      const next = direction === "ancestors" ? e.source : e.target;
      if (next !== id && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  return seen;
}
export function readyNodes(graph: Graph, completed: Set<string>): string[] {
  const { incoming } = adjacency(graph);
  return graph.nodes
    .filter(
      (n) =>
        !completed.has(n.id) &&
        (incoming.get(n.id) ?? []).every((e) => completed.has(e.source)),
    )
    .map((n) => n.id);
}
export function validateGraph(graph: Graph): string[] {
  const errors: string[] = [];
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const ids = new Set(byId.keys());
  if (ids.size !== graph.nodes.length) errors.push("Node IDs must be unique");
  const edgeIds = new Set(graph.edges.map((e) => e.id));
  if (edgeIds.size !== graph.edges.length)
    errors.push("Edge IDs must be unique");
  for (const e of graph.edges) {
    if (!ids.has(e.source) || !ids.has(e.target))
      errors.push(`Connection ${e.id} references a missing node`);
    const source = byId.get(e.source);
    const target = byId.get(e.target);
    if (source?.type === "output")
      errors.push("Output nodes cannot have outgoing connections");
    if (target && ["manual", "webhook"].includes(target.type))
      errors.push("Trigger nodes cannot have incoming connections");
    if (
      source?.type === "condition" &&
      !["true", "false"].includes(e.sourceHandle ?? "")
    )
      errors.push("Condition connections need a true or false port");
  }
  const triggers = graph.nodes.filter((n) =>
    ["manual", "webhook"].includes(n.type),
  );
  if (!triggers.length) errors.push("Add a trigger to start the workflow");
  const { outgoing } = adjacency(graph);
  const reachable = new Set(triggers.map((n) => n.id));
  const queue = [...reachable];
  for (let i = 0; i < queue.length; i++)
    for (const edge of outgoing.get(queue[i]) ?? [])
      if (!reachable.has(edge.target)) {
        reachable.add(edge.target);
        queue.push(edge.target);
      }
  for (const n of graph.nodes) {
    if (!reachable.has(n.id))
      errors.push(`${n.label} is disconnected from a trigger`);
    const r = configSchemas[n.type].safeParse(n.config);
    if (!r.success)
      errors.push(
        `${n.label}: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")}`,
      );
  }
  const c = cycle(graph);
  if (c) errors.push(`Cycle detected: ${c.join(" → ")}`);
  return [...new Set(errors)];
}
export function canConnect(graph: Graph, edge: WorkflowEdge): string | null {
  if (edge.source === edge.target) return "A node cannot connect to itself";
  if (
    graph.edges.some(
      (e) =>
        e.source === edge.source &&
        e.target === edge.target &&
        e.sourceHandle === edge.sourceHandle,
    )
  )
    return "This connection already exists";
  const result = validateGraph({
    ...graph,
    edges: [...graph.edges, edge],
  }).filter((x) => !x.includes("disconnected"));
  return result[0] ?? null;
}
export function autoLayout(graph: Graph): Graph {
  const { incoming } = adjacency(graph);
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const levels = new Map<string, number>();
  const rows = new Map<number, number>();
  return {
    ...graph,
    nodes: topologicalSort(graph).map((id) => {
      const n = byId.get(id)!;
      const level = Math.max(
        0,
        ...(incoming.get(id) ?? []).map((e) => (levels.get(e.source) ?? 0) + 1),
      );
      levels.set(id, level);
      const row = rows.get(level) ?? 0;
      rows.set(level, row + 1);
      return { ...n, position: { x: 60 + level * 270, y: 100 + row * 170 } };
    }),
  };
}
export function criticalPath(
  graph: Graph,
  durations: Record<string, number>,
): { path: string[]; duration: number } {
  const { incoming } = adjacency(graph);
  const costs = new Map<string, number>();
  const previous = new Map<string, string>();
  for (const id of topologicalSort(graph)) {
    let best = 0;
    for (const e of incoming.get(id) ?? [])
      if ((costs.get(e.source) ?? 0) > best) {
        best = costs.get(e.source)!;
        previous.set(id, e.source);
      }
    costs.set(id, best + (durations[id] ?? 0));
  }
  let end: string | undefined;
  let duration = 0;
  for (const [id, cost] of costs)
    if (end === undefined || cost > duration) {
      end = id;
      duration = cost;
    }
  const path: string[] = [];
  while (end) {
    path.push(end);
    end = previous.get(end);
  }
  return { path: path.reverse(), duration };
}
export function diffGraphs(before: Graph, after: Graph) {
  return {
    added: after.nodes
      .filter((n) => !before.nodes.some((b) => b.id === n.id))
      .map((n) => n.label),
    removed: before.nodes
      .filter((n) => !after.nodes.some((a) => a.id === n.id))
      .map((n) => n.label),
    modified: after.nodes
      .filter((n) =>
        before.nodes.some(
          (b) => b.id === n.id && canonicalJson(b) !== canonicalJson(n),
        ),
      )
      .map((n) => n.label),
    connections: {
      added: after.edges.filter(
        (e) => !before.edges.some((b) => canonicalJson(b) === canonicalJson(e)),
      ).length,
      removed: before.edges.filter(
        (e) => !after.edges.some((a) => canonicalJson(a) === canonicalJson(e)),
      ).length,
    },
  };
}
