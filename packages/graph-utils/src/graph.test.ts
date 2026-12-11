import { describe, it, expect } from "vitest";
import {
  adjacency,
  cycle,
  topologicalSort,
  traverse,
  readyNodes,
  validateGraph,
  canConnect,
  criticalPath,
  autoLayout,
  diffGraphs,
} from "./index";
import { exampleWorkflows } from "../../../apps/api/src/examples";
import type { Graph } from "@flowforge/shared-types";
const graph = () => structuredClone(exampleWorkflows()[0].graph);
describe("DAG algorithms", () => {
  it("builds incoming and outgoing adjacency lists", () => {
    const a = adjacency(graph());
    expect(a.outgoing.get("trigger")).toHaveLength(2);
    expect(a.incoming.get("enrich")).toHaveLength(2);
  });
  it("finds DFS back edges and reports the cycle path", () => {
    const g = graph();
    g.edges.push({ id: "back", source: "enrich", target: "logs" });
    expect(cycle(g)).toEqual(["logs", "enrich", "logs"]);
  });
  it("sorts all dependencies before dependents using Kahn", () => {
    const g = graph(),
      order = topologicalSort(g);
    for (const e of g.edges)
      expect(order.indexOf(e.source)).toBeLessThan(order.indexOf(e.target));
    expect(new Set(order).size).toBe(g.nodes.length);
  });
  it("rejects cyclic topological sorting", () => {
    const g = graph();
    g.edges.push({ id: "back", source: "enrich", target: "logs" });
    expect(() => topologicalSort(g)).toThrow(/cycle/);
  });
  it("finds ancestors and descendants", () => {
    expect([...traverse(graph(), "enrich", "ancestors")].sort()).toEqual([
      "logs",
      "metrics",
      "trigger",
    ]);
    expect(traverse(graph(), "severity").size).toBe(2);
  });
  it("identifies independent ready nodes", () => {
    expect(readyNodes(graph(), new Set(["trigger"])).sort()).toEqual([
      "logs",
      "metrics",
    ]);
  });
  it("rejects invalid graph, configuration and ports", () => {
    const g = graph();
    g.nodes.push({
      ...g.nodes[0],
      id: "orphan",
      type: "delay",
      config: { ms: -1 },
    } as Graph["nodes"][number]);
    g.edges[5].sourceHandle = "wrong";
    const errors = validateGraph(g).join(" ");
    expect(errors).toContain("disconnected");
    expect(errors).toContain("true or false");
    expect(errors).toContain("Too small");
  });
  it("rejects cycle-forming connections without mutating the graph", () => {
    const g = graph(),
      before = JSON.stringify(g);
    expect(
      canConnect(g, { id: "x", source: "enrich", target: "logs" }),
    ).toContain("Cycle");
    expect(JSON.stringify(g)).toBe(before);
  });
  it("rejects self, duplicate, output and trigger connections", () => {
    const g = graph();
    expect(
      canConnect(g, { id: "x", source: "logs", target: "logs" }),
    ).toContain("itself");
    expect(
      canConnect(g, { id: "x", source: "trigger", target: "logs" }),
    ).toContain("already");
    expect(
      canConnect(g, { id: "x", source: "alert", target: "logs" }),
    ).toContain("Output");
    expect(
      canConnect(g, { id: "x", source: "logs", target: "trigger" }),
    ).toContain("Trigger");
  });
  it("computes weighted critical path including parallel bottlenecks", () => {
    const r = criticalPath(graph(), {
      trigger: 1,
      logs: 10,
      metrics: 30,
      enrich: 2,
      severity: 3,
      alert: 4,
      archive: 1,
    });
    expect(r).toEqual({
      path: ["trigger", "metrics", "enrich", "severity", "alert"],
      duration: 40,
    });
  });
  it("lays out parallel nodes in distinct rows", () => {
    const g = autoLayout(graph());
    expect(g.nodes.find((n) => n.id === "logs")?.position.y).not.toEqual(
      g.nodes.find((n) => n.id === "metrics")?.position.y,
    );
    expect(validateGraph(g)).toEqual([]);
  });
  it("reports structured version changes", () => {
    const before = graph(),
      after = graph();
    after.nodes[0].label = "Renamed";
    after.nodes.pop();
    after.edges = after.edges.filter((e) => e.target !== "archive");
    expect(diffGraphs(before, after)).toMatchObject({
      removed: ["Archive incident"],
      modified: ["Renamed"],
      connections: { removed: 1, added: 0 },
    });
  });
});
