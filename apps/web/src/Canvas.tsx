import { memo, useCallback, useEffect, useState, useRef, useMemo } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  MiniMap,
  Handle,
  Position,
  useReactFlow,
  type Node,
  type Edge,
  type NodeProps,
  type Connection,
  type NodeChange,
} from "@xyflow/react";
import {
  Plus,
  Minus,
  Maximize,
  Map as MapIcon,
  Check,
  Loader2,
  AlertCircle,
  Copy,
  Trash2,
  BoxSelect,
  MousePointer,
} from "lucide-react";
import {
  definition,
  type NodeKind,
  type WorkflowNode,
  type Graph,
} from "@flowforge/shared-types";
import { canConnect, criticalPath } from "@flowforge/graph-utils";
import { Button, Tooltip } from "@flowforge/ui";
import { useEditor, addNode, deleteNodes } from "./store";
import { NodeIcon } from "./NodeIcon";
const WorkflowCard = memo(function WorkflowCard({
  id,
  data,
  selected,
}: NodeProps<Node<{ node: WorkflowNode }>>) {
  const node = data.node;
  const state = useEditor((s) => s.execution?.nodes[id]);
  const def = definition(node.type);
  return (
    <div
      className={`workflow-node ${selected ? "selected" : ""} ${state?.status.toLowerCase() ?? ""}`}
      style={{ "--node-color": def.color } as React.CSSProperties}
    >
      {!["manual", "webhook"].includes(node.type) && (
        <Handle type="target" position={Position.Left} id="input" />
      )}
      <div className="node-top">
        <span className="node-icon">
          <NodeIcon kind={node.type} />
        </span>
        <div className="node-titles">
          <span className="node-kind">{def.title}</span>
          <strong>{node.label}</strong>
        </div>
        {state?.status === "SUCCESS" ? (
          <Check className="node-success" size={15} />
        ) : state?.status === "RUNNING" ? (
          <Loader2 className="spin node-running" size={15} />
        ) : state?.status === "FAILED" ? (
          <AlertCircle className="danger-text" size={15} />
        ) : (
          <span className="node-options">···</span>
        )}
      </div>
      <div className="node-bottom">
        <span>
          {node.type === "http"
            ? node.config.method
            : node.type === "condition"
              ? `${node.config.path} ${node.config.operator} ${String(node.config.value)}`
              : node.type === "delay"
                ? `${node.config.ms}ms delay`
                : node.type === "manual"
                  ? "Run manually"
                  : node.type === "merge"
                    ? "Wait for active inputs"
                    : node.type === "output"
                      ? "Workflow result"
                      : node.type === "graphql"
                        ? "Query operation"
                        : def.description}
        </span>
        {state ? (
          <span>
            {state.status === "SKIPPED"
              ? "Skipped"
              : state.durationMs
                ? `${Math.round(state.durationMs)}ms`
                : state.status.toLowerCase()}
          </span>
        ) : (
          <span className="node-version">v1</span>
        )}
      </div>
      {node.type === "condition" ? (
        <>
          <Handle
            className="true-port"
            type="source"
            position={Position.Right}
            id="true"
            style={{ top: "34%" }}
          />
          <Handle
            className="false-port"
            type="source"
            position={Position.Right}
            id="false"
            style={{ top: "72%" }}
          />
          <span className="port-label true-label">true</span>
          <span className="port-label false-label">false</span>
        </>
      ) : (
        node.type !== "output" && (
          <Handle type="source" position={Position.Right} id="output" />
        )
      )}
    </div>
  );
});
const nodeTypes = { workflow: WorkflowCard };
function InnerCanvas({
  notify,
  onAddRequest,
  highlight,
}: {
  notify: (message: string) => void;
  onAddRequest: () => void;
  highlight: boolean;
}) {
  const graph = useEditor((s) => s.graph);
  const execution = useEditor((s) => s.execution);
  const selected = useEditor((s) => s.selected);
  const select = useEditor((s) => s.select);
  const edit = useEditor((s) => s.edit);
  const flow = useReactFlow();
  const [mapVisible, setMapVisible] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [context, setContext] = useState<{
    x: number;
    y: number;
    id?: string;
  } | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [moving, setMoving] = useState<
    Record<string, { x: number; y: number }>
  >({});
  const dragStart = useRef<Record<string, { x: number; y: number }>>({});
  const path =
    highlight && execution
      ? new Set(
          criticalPath(
            graph,
            Object.fromEntries(
              Object.values(execution.nodes).map((n) => [
                n.nodeId,
                n.durationMs,
              ]),
            ),
          ).path,
        )
      : new Set<string>();
  const dataCache = useRef(new WeakMap<WorkflowNode, { node: WorkflowNode }>());
  const nodes: Node<{ node: WorkflowNode }>[] = useMemo(
    () =>
      graph.nodes.map((node) => ({
        id: node.id,
        type: "workflow",
        position: moving[node.id] ?? node.position,
        data: (() => {
          let data = dataCache.current.get(node);
          if (!data) {
            data = { node };
            dataCache.current.set(node, data);
          }
          return data;
        })(),
        selected: selection.includes(node.id) || node.id === selected,
        draggable: true,
      })),
    [graph.nodes, moving, selection, selected],
  );
  const edges: Edge[] = graph.edges.map((e) => ({
    ...e,
    type: "smoothstep",
    animated: execution?.nodes[e.source]?.status === "RUNNING",
    label:
      e.sourceHandle === "true"
        ? "true"
        : e.sourceHandle === "false"
          ? "false"
          : undefined,
    style: {
      stroke:
        path.has(e.source) && path.has(e.target)
          ? "#e8ac6a"
          : execution?.nodes[e.source]?.status === "SUCCESS"
            ? "#5e9f80"
            : e.sourceHandle === "false"
              ? "#6f6575"
              : "#626873",
      strokeWidth: 1.5,
    },
    labelStyle: { fill: "#92979f", fontSize: 10 },
    labelBgStyle: { fill: "#191c20" },
  }));
  const connect = useCallback(
    (connection: Connection) => {
      const edge = {
        id: crypto.randomUUID(),
        source: connection.source,
        target: connection.target,
        ...(connection.sourceHandle
          ? { sourceHandle: connection.sourceHandle }
          : {}),
        ...(connection.targetHandle
          ? { targetHandle: connection.targetHandle }
          : {}),
      };
      const error = canConnect(useEditor.getState().graph, edge);
      if (error) {
        notify(error);
        return;
      }
      edit("Connect nodes", (g) => {
        g.edges.push(edge);
      });
    },
    [edit, notify],
  );
  const changes = useCallback((changes: NodeChange[]) => {
    for (const change of changes) {
      if (change.type === "select")
        setSelection((s) =>
          change.selected
            ? [...new Set([...s, change.id])]
            : s.filter((id) => id !== change.id),
        );
      if (change.type === "position" && change.position) {
        const position = change.position;
        setMoving((s) => ({ ...s, [change.id]: position }));
      }
    }
  }, []);
  const duplicate = (ids: string[]) => {
    const current = useEditor.getState().graph;
    const copied = current.nodes.filter((n) => ids.includes(n.id));
    const idMap = new Map(copied.map((n) => [n.id, crypto.randomUUID()]));
    edit("Duplicate nodes", (g) => {
      g.nodes.push(
        ...copied.map((n) => ({
          ...structuredClone(n),
          id: idMap.get(n.id)!,
          label: `${n.label} copy`,
          position: { x: n.position.x + 35, y: n.position.y + 100 },
        })),
      );
      g.edges.push(
        ...current.edges
          .filter((e) => idMap.has(e.source) && idMap.has(e.target))
          .map((e) => ({
            ...e,
            id: crypto.randomUUID(),
            source: idMap.get(e.source)!,
            target: idMap.get(e.target)!,
          })),
      );
    });
  };
  useEffect(() => {
    const timer = setTimeout(() => {
      void flow.fitView({ padding: 0.16, maxZoom: 1, duration: 350 });
    }, 150);
    return () => clearTimeout(timer);
  }, [graph.nodes.length, flow]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          'input,textarea,select,[contenteditable="true"]',
        )
      )
        return;
      const ids = selection.length ? selection : selected ? [selected] : [];
      if ((e.metaKey || e.ctrlKey) && e.key === "d") {
        e.preventDefault();
        duplicate(ids);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "c") {
        e.preventDefault();
        const g = useEditor.getState().graph;
        void navigator.clipboard.writeText(
          JSON.stringify({
            nodes: g.nodes.filter((n) => ids.includes(n.id)),
            edges: g.edges.filter(
              (edge) => ids.includes(edge.source) && ids.includes(edge.target),
            ),
          }),
        );
        notify("Selection copied");
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "v") {
        e.preventDefault();
        void navigator.clipboard
          .readText()
          .then((text) => {
            const parsed = JSON.parse(text) as Graph;
            if (
              !Array.isArray(parsed.nodes) ||
              !parsed.nodes.every((n) => n.id && n.type)
            )
              throw new Error("Invalid clipboard");
            const idMap = new Map(
              parsed.nodes.map((n) => [n.id, crypto.randomUUID()]),
            );
            edit("Paste nodes", (g) => {
              g.nodes.push(
                ...parsed.nodes.map((n) => ({
                  ...n,
                  id: idMap.get(n.id)!,
                  position: { x: n.position.x + 40, y: n.position.y + 100 },
                })),
              );
              g.edges.push(
                ...parsed.edges
                  .filter((e) => idMap.has(e.source) && idMap.has(e.target))
                  .map((e) => ({
                    ...e,
                    id: crypto.randomUUID(),
                    source: idMap.get(e.source)!,
                    target: idMap.get(e.target)!,
                  })),
              );
            });
          })
          .catch(() => notify("Clipboard does not contain FlowForge nodes"));
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteNodes(ids);
      }
      if (e.key === "f") void flow.fitView({ padding: 0.2, duration: 300 });
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });
  return (
    <div
      className="graph-canvas"
      aria-label="Workflow canvas"
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      }}
      onDrop={(e) => {
        e.preventDefault();
        const kind = e.dataTransfer.getData(
          "application/flowforge",
        ) as NodeKind;
        const def = definition(kind);
        if (!def) return;
        addNode({
          id: crypto.randomUUID(),
          type: kind,
          label: def.title,
          config: structuredClone(def.defaults),
          position: flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }),
        } as WorkflowNode);
      }}
      onClick={() => context && setContext(null)}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={changes}
        onEdgesDelete={(edges) =>
          edit("Delete connections", (g) => {
            g.edges = g.edges.filter((e) => !edges.some((x) => x.id === e.id));
          })
        }
        onConnect={connect}
        onNodeClick={(_e, n) => select(n.id)}
        onPaneClick={() => {
          select(null);
          setSelection([]);
        }}
        onNodeDragStart={(_e, _n, ns) => {
          dragStart.current = Object.fromEntries(
            ns.map((n) => [n.id, n.position]),
          );
        }}
        onNodeDragStop={(_e, _n, ns) => {
          edit("Move nodes", (g) => {
            for (const n of ns) {
              const node = g.nodes.find((x) => x.id === n.id);
              if (node) node.position = n.position;
            }
          });
          setMoving({});
        }}
        onMove={(_event, viewport) => setZoom(Math.round(viewport.zoom * 100))}
        onNodeContextMenu={(e, n) => {
          e.preventDefault();
          setContext({ x: e.clientX, y: e.clientY, id: n.id });
        }}
        onPaneContextMenu={(e) => {
          e.preventDefault();
          setContext({ x: e.clientX, y: e.clientY });
        }}
        fitView
        fitViewOptions={{ padding: 0.15, maxZoom: 1 }}
        minZoom={0.15}
        maxZoom={2}
        onlyRenderVisibleElements
        selectionOnDrag
        selectionKeyCode="Shift"
        multiSelectionKeyCode="Meta"
        deleteKeyCode={null}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1}
          color="#34383d"
        />
        {mapVisible && (
          <MiniMap
            nodeColor={(n) =>
              definition((n.data.node as WorkflowNode).type).color
            }
            maskColor="#17191bb8"
            pannable
            zoomable
          />
        )}
      </ReactFlow>
      <div className="canvas-caption">
        <span className="live-dot" />
        WORKFLOW CANVAS<span className="caption-separator">/</span>
        {graph.nodes.length} nodes · {graph.edges.length} connections
      </div>
      <div className="canvas-hint">
        <MousePointer size={12} />
        Drag to pan<span>·</span>
        <BoxSelect size={12} />
        Shift + drag to select
      </div>
      <div className="canvas-controls">
        <Tooltip label="Zoom out">
          <Button
            size="icon"
            variant="ghost"
            aria-label="Zoom out"
            onClick={() => void flow.zoomOut()}
          >
            <Minus size={15} />
          </Button>
        </Tooltip>
        <span>{zoom}%</span>
        <Tooltip label="Zoom in">
          <Button
            size="icon"
            variant="ghost"
            aria-label="Zoom in"
            onClick={() => void flow.zoomIn()}
          >
            <Plus size={15} />
          </Button>
        </Tooltip>
        <i />
        <Tooltip label="Fit to screen (F)">
          <Button
            size="icon"
            variant="ghost"
            aria-label="Fit to screen"
            onClick={() => void flow.fitView({ padding: 0.2, duration: 300 })}
          >
            <Maximize size={15} />
          </Button>
        </Tooltip>
        <Tooltip label="Toggle minimap">
          <Button
            size="icon"
            variant="ghost"
            aria-label="Toggle minimap"
            onClick={() => setMapVisible((v) => !v)}
          >
            <MapIcon size={15} />
          </Button>
        </Tooltip>
      </div>
      {context && (
        <div
          className="context-menu dropdown"
          style={{
            position: "fixed",
            left: Math.min(context.x, innerWidth - 200),
            top: Math.min(context.y, innerHeight - 160),
            zIndex: 60,
          }}
        >
          {context.id ? (
            <>
              <button onClick={() => duplicate([context.id!])}>
                <Copy size={14} />
                Duplicate node
              </button>
              <button
                className="danger-text"
                onClick={() => deleteNodes([context.id!])}
              >
                <Trash2 size={14} />
                Delete node
              </button>
            </>
          ) : (
            <button onClick={onAddRequest}>
              <Plus size={14} />
              Add node
            </button>
          )}
          <button onClick={() => void flow.fitView({ padding: 0.2 })}>
            <Maximize size={14} />
            Fit to screen
          </button>
        </div>
      )}
    </div>
  );
}
export default function Canvas(props: Parameters<typeof InnerCanvas>[0]) {
  return (
    <ReactFlowProvider>
      <InnerCanvas {...props} />
    </ReactFlowProvider>
  );
}
