import { create } from "zustand";
import {
  enablePatches,
  produceWithPatches,
  applyPatches,
  type Patch,
} from "immer";
import type {
  Graph,
  Workflow,
  WorkflowNode,
  Execution,
} from "@flowforge/shared-types";
import { canonicalJson } from "@flowforge/shared-types";
enablePatches();
export interface Command {
  forward: Patch[];
  inverse: Patch[];
  label: string;
}
interface EditorStore {
  workflow: Workflow | null;
  graph: Graph;
  selected: string | null;
  dirty: boolean;
  history: Command[];
  future: Command[];
  execution: Execution | null;
  load: (w: Workflow) => void;
  edit: (label: string, fn: (graph: Graph) => void) => void;
  undo: () => void;
  redo: () => void;
  select: (id: string | null) => void;
  setExecution: (e: Execution | null) => void;
  markSaved: (w: Workflow) => void;
}
export const useEditor = create<EditorStore>((set, get) => ({
  workflow: null,
  graph: { nodes: [], edges: [] },
  selected: null,
  dirty: false,
  history: [],
  future: [],
  execution: null,
  load: (w) =>
    set({
      workflow: w,
      graph: structuredClone(w.graph),
      selected:
        w.graph.nodes.find((n) => n.type === "http")?.id ??
        w.graph.nodes[0]?.id ??
        null,
      dirty: false,
      history: [],
      future: [],
      execution: null,
    }),
  edit: (label, fn) => {
    const [graph, forward, inverse] = produceWithPatches(get().graph, fn);
    if (forward.length)
      set((s) => ({
        graph,
        dirty: true,
        history: [...s.history, { forward, inverse, label }].slice(-100),
        future: [],
      }));
  },
  undo: () => {
    const command = get().history.at(-1);
    if (command)
      set((s) => ({
        graph: applyPatches(s.graph, command.inverse),
        history: s.history.slice(0, -1),
        future: [...s.future, command],
        dirty: true,
      }));
  },
  redo: () => {
    const command = get().future.at(-1);
    if (command)
      set((s) => ({
        graph: applyPatches(s.graph, command.forward),
        history: [...s.history, command],
        future: s.future.slice(0, -1),
        dirty: true,
      }));
  },
  select: (selected) => set({ selected }),
  setExecution: (execution) =>
    set((s) => {
      if (execution && s.execution?.id === execution.id) {
        const nodes = Object.fromEntries(
          Object.entries(execution.nodes).map(([id, next]) => {
            const previous = s.execution?.nodes[id];
            return [
              id,
              previous && JSON.stringify(previous) === JSON.stringify(next)
                ? previous
                : next,
            ];
          }),
        );
        return { execution: { ...execution, nodes } };
      }
      return { execution };
    }),
  markSaved: (w) =>
    set((s) => ({
      workflow: w,
      dirty: canonicalJson(s.graph) !== canonicalJson(w.graph),
    })),
}));
export function deleteNodes(ids: string[]) {
  useEditor.getState().edit("Delete nodes", (g) => {
    g.nodes = g.nodes.filter((n) => !ids.includes(n.id));
    g.edges = g.edges.filter(
      (e) => !ids.includes(e.source) && !ids.includes(e.target),
    );
  });
  useEditor.getState().select(null);
}
export function addNode(node: WorkflowNode) {
  useEditor.getState().edit("Add node", (g) => {
    g.nodes.push(node);
  });
  useEditor.getState().select(node.id);
}
