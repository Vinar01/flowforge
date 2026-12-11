import { beforeEach, it, expect } from "vitest";
import { useEditor, deleteNodes, addNode } from "./store";
import { exampleWorkflows } from "../../api/src/examples";
beforeEach(() =>
  useEditor.getState().load(structuredClone(exampleWorkflows()[0])),
);
it("undoes and redoes structural edits with patches", () => {
  const before = structuredClone(useEditor.getState().graph);
  deleteNodes(["logs"]);
  expect(useEditor.getState().graph.nodes.some((n) => n.id === "logs")).toBe(
    false,
  );
  useEditor.getState().undo();
  expect(useEditor.getState().graph).toEqual(before);
  useEditor.getState().redo();
  expect(useEditor.getState().graph.nodes.some((n) => n.id === "logs")).toBe(
    false,
  );
});
it("reverses configuration changes without replacing other nodes", () => {
  const unchanged = useEditor.getState().graph.nodes[1];
  useEditor.getState().edit("rename", (g) => {
    g.nodes[0].label = "Changed";
  });
  expect(useEditor.getState().graph.nodes[1]).toBe(unchanged);
  useEditor.getState().undo();
  expect(useEditor.getState().graph.nodes[0].label).toBe("Incident received");
});
it("clears redo history after a divergent edit", () => {
  deleteNodes(["logs"]);
  useEditor.getState().undo();
  deleteNodes(["metrics"]);
  expect(useEditor.getState().future).toHaveLength(0);
});
it("bounds history to 100 commands", () => {
  for (let i = 0; i < 120; i++)
    useEditor.getState().edit("move", (g) => {
      g.nodes[0].position.x = i;
    });
  expect(useEditor.getState().history).toHaveLength(100);
});
it("keeps edits that occur during an autosave dirty", () => {
  const original = structuredClone(useEditor.getState().workflow!);
  useEditor.getState().edit("move", (g) => {
    g.nodes[0].position.x += 10;
  });
  useEditor.getState().markSaved(original);
  expect(useEditor.getState().dirty).toBe(true);
});
it("adds a node and selects it in one operation", () => {
  addNode({
    id: "test",
    type: "output",
    label: "Test",
    position: { x: 1, y: 2 },
    config: { path: "" },
  });
  expect(useEditor.getState().selected).toBe("test");
  useEditor.getState().undo();
  expect(
    useEditor.getState().graph.nodes.find((n) => n.id === "test"),
  ).toBeUndefined();
});

it("recognizes a saved graph after schema serialization reorders object members", () => {
  const state = useEditor.getState();
  const node = {
    id: "roundtrip",
    type: "delay" as const,
    label: "Delay",
    config: { ms: 800 },
    position: { x: 300, y: 180 },
  };
  addNode(node);
  const saved = structuredClone(state.workflow!);
  saved.graph = structuredClone(useEditor.getState().graph);
  saved.graph.nodes = saved.graph.nodes.map(
    (n) =>
      ({
        position: n.position,
        config: n.config,
        label: n.label,
        type: n.type,
        id: n.id,
        ...(n.retry ? { retry: n.retry } : {}),
        ...(n.timeoutMs ? { timeoutMs: n.timeoutMs } : {}),
      }) as typeof n,
  );
  useEditor.getState().markSaved(saved);
  expect(useEditor.getState().dirty).toBe(false);
});
