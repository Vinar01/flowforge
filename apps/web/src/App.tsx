import {
  useCallback,
  useEffect,
  useRef,
  useState,
  lazy,
  Suspense,
} from "react";
import { useApolloClient, useQuery } from "@apollo/client/react";
import {
  Workflow as WorkflowIcon,
  Clock3,
  BarChart3,
  Settings2,
  HelpCircle,
  ChevronDown,
  Plus,
  Search,
  Undo2,
  Redo2,
  Play,
  Square,
  Save,
  MoreHorizontal,
  ArrowLeft,
  Check,
  Upload,
  GitBranch,
  PanelLeftClose,
  Command,
  Keyboard,
  Sun,
  Moon,
  LayoutGrid,
  Loader2,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import {
  Button,
  Tooltip,
  SearchInput,
  Dropdown,
  Modal,
  Input,
  Toast,
  CommandPalette,
  EmptyState,
  Skeleton,
} from "@flowforge/ui";
import {
  registry,
  definition,
  type Workflow,
  type WorkflowNode,
  type Execution,
  parseGraph,
} from "@flowforge/shared-types";
import { autoLayout, validateGraph, diffGraphs } from "@flowforge/graph-utils";
import {
  WorkflowsDocument,
  HistoryDocument,
  CreateDocument,
  SaveDocument,
  PublishDocument,
  RestoreDocument,
  DuplicateDocument,
  DeleteDocument,
  RunDocument,
  CancelDocument,
  LiveDocument,
  ExecutionDetailDocument,
  toWorkflow,
  toExecution,
} from "@flowforge/api-client";
import { useEditor, addNode } from "./store";
import { NodeIcon } from "./NodeIcon";
import Inspector from "./Inspector";
import ExecutionPanel from "./ExecutionPanel";
import { Dashboard, HistoryPage, AnalyticsPage } from "./Pages";
const Canvas = lazy(() => import("./Canvas"));
type Page = "editor" | "workflows" | "history" | "analytics";
export default function App() {
  const client = useApolloClient();
  const workflowsQuery = useQuery(WorkflowsDocument);
  const historyQuery = useQuery(HistoryDocument, {
    variables: { workflowId: null, after: null },
    fetchPolicy: "cache-and-network",
  });
  const workflows = workflowsQuery.data?.workflows.map(toWorkflow) ?? [];
  const executions = historyQuery.data?.executions.nodes.map(toExecution) ?? [];
  const workflow = useEditor((s) => s.workflow);
  const dirty = useEditor((s) => s.dirty);
  const graph = useEditor((s) => s.graph);
  const undoCount = useEditor((s) => s.history.length);
  const redoCount = useEditor((s) => s.future.length);
  const executionId = useEditor((s) => s.execution?.id);
  const executionStatus = useEditor((s) => s.execution?.status);
  const [page, setPage] = useState<Page>("editor");
  const [query, setQuery] = useState("");
  const [palette, setPalette] = useState(true);
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState<
    "create" | "versions" | "help" | "settings" | "rename" | null
  >(null);
  const [newName, setNewName] = useState("");
  const [commands, setCommands] = useState(false);
  const [saving, setSaving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("flowforge-theme") ?? "dark",
  );
  const file = useRef<HTMLInputElement>(null);
  const saveLock = useRef<Promise<Workflow | undefined> | null>(null);
  const initialized = useRef(false);
  const notify = useCallback((message: string) => setToast(message), []);
  const closeToast = useCallback(() => setToast(""), []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("flowforge-theme", theme);
  }, [theme]);
  useEffect(() => {
    if (workflowsQuery.data && !initialized.current) {
      const rows = workflowsQuery.data.workflows.map(toWorkflow);
      if (rows.length) {
        const id = new URLSearchParams(location.search).get("workflow");
        useEditor.getState().load(rows.find((w) => w.id === id) ?? rows[0]);
      } else setPage("workflows");
      initialized.current = true;
    }
  }, [workflowsQuery.data]);
  const save = useCallback(
    async (silent = false): Promise<Workflow | undefined> => {
      if (saveLock.current) {
        await saveLock.current;
        if (useEditor.getState().dirty) return save(silent);
        return useEditor.getState().workflow ?? undefined;
      }
      const state = useEditor.getState();
      if (!state.workflow) return;
      if (!state.dirty) return state.workflow;
      const errors = validateGraph(state.graph);
      if (errors.length) {
        if (!silent) notify(errors[0]);
        return;
      }
      const run = (async () => {
        setSaving(true);
        try {
          const result = await client.mutate({
            mutation: SaveDocument,
            variables: {
              id: state.workflow!.id,
              name: state.workflow!.name,
              description: state.workflow!.description,
              graph: state.graph,
              revision: state.workflow!.revision,
            },
          });
          if (result.data) {
            const w = toWorkflow(result.data.updateWorkflow);
            if (useEditor.getState().workflow?.id === w.id)
              useEditor.getState().markSaved(w);
            if (!silent) notify("Workflow saved");
            return w;
          }
        } catch (error) {
          notify(
            error instanceof Error ? error.message : "Unable to save workflow",
          );
        } finally {
          setSaving(false);
          saveLock.current = null;
        }
      })();
      saveLock.current = run;
      return run;
    },
    [client, notify],
  );
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => void save(true), 1200);
    return () => clearTimeout(timer);
  }, [graph, dirty, workflow?.name, save]);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (useEditor.getState().dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);
  const openWorkflow = useCallback(
    async (w: Workflow) => {
      if (useEditor.getState().dirty) {
        const saved = await save();
        if (!saved || useEditor.getState().dirty) {
          notify(
            "Connect and validate the current draft before switching workflows, or undo your changes.",
          );
          return;
        }
      }
      useEditor.getState().load(w);
      setPage("editor");
      history.replaceState(null, "", `?workflow=${w.id}`);
    },
    [save, notify],
  );
  const run = useCallback(async () => {
    if (
      starting ||
      executionStatus === "RUNNING" ||
      executionStatus === "PENDING"
    )
      return;
    setStarting(true);
    try {
      const w = await save();
      if (!w) return;
      const errors = validateGraph(useEditor.getState().graph);
      if (errors.length) {
        notify(errors[0]);
        return;
      }
      const result = await client.mutate({
        mutation: RunDocument,
        variables: { workflowId: w.id, idempotencyKey: crypto.randomUUID() },
      });
      if (result.data)
        useEditor
          .getState()
          .setExecution(toExecution(result.data.startExecution));
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Unable to start execution",
      );
    } finally {
      setStarting(false);
    }
  }, [save, client, notify, starting, executionStatus]);
  useEffect(() => {
    if (!executionId) return;
    let frame = 0;
    let pending: Execution | null = null;
    let active = true;
    const apply = (next: Execution) => {
      if (!active) return;
      const current = useEditor.getState().execution;
      const logs = new Map(
        (pending?.id === next.id
          ? pending.logs
          : current?.id === next.id
            ? current.logs
            : []
        ).map((l) => [l.id, l]),
      );
      next.logs.forEach((l) => logs.set(l.id, l));
      next.logs = [...logs.values()].sort((a, b) =>
        a.timestamp.localeCompare(b.timestamp),
      );
      pending = next;
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (pending) {
            useEditor.getState().setExecution(pending);
            if (pending.completedAt) void historyQuery.refetch();
            pending = null;
          }
        });
    };
    const subscription = client
      .subscribe({
        query: LiveDocument,
        variables: { executionId },
        fetchPolicy: "no-cache",
      })
      .subscribe({
        next: (result) => {
          if (result.data) {
            const event = result.data.executionUpdated;
            const next = toExecution(event.execution);
            if (event.log && !next.logs.some((l) => l.id === event.log!.id))
              next.logs.push({
                ...event.log,
                nodeId: event.log.nodeId ?? undefined,
                level: event.log.level as "info" | "warn" | "error",
              });
            apply(next);
          }
        },
        error: () =>
          notify(
            "Live connection interrupted. Reopen execution history to refresh the result.",
          ),
      });
    void client
      .query({
        query: ExecutionDetailDocument,
        variables: { id: executionId },
        fetchPolicy: "network-only",
      })
      .then((result) => {
        if (result.data) apply(toExecution(result.data.execution));
      })
      .catch(() => {});
    return () => {
      active = false;
      subscription.unsubscribe();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [client, executionId, notify, historyQuery.refetch]);
  const doLayout = useCallback(() => {
    try {
      useEditor.getState().edit("Auto layout", (g) => {
        g.nodes = autoLayout(g).nodes;
      });
      notify("Workflow arranged");
    } catch (error) {
      notify((error as Error).message);
    }
  }, [notify]);
  const exportWorkflow = useCallback(async () => {
    const w = await save();
    if (!w) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            format: "flowforge/v1",
            name: w.name,
            description: w.description,
            graph: w.graph,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${w.name.toLowerCase().replace(/\W+/g, "-")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [save]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const modifier = e.metaKey || e.ctrlKey;
      if (modifier && e.key === "k") {
        e.preventDefault();
        setCommands((v) => !v);
      }
      if (modifier && e.key === "s") {
        e.preventDefault();
        void save();
      }
      if (modifier && e.key === "Enter") {
        e.preventDefault();
        void run();
      }
      if (
        (e.target as HTMLElement).closest(
          'input,textarea,select,[contenteditable="true"]',
        )
      )
        return;
      if (modifier && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) useEditor.getState().redo();
        else useEditor.getState().undo();
      }
      if (e.key === "?") setModal("help");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [save, run]);
  const add = (kind: WorkflowNode["type"]) => {
    const def = definition(kind);
    addNode({
      id: crypto.randomUUID(),
      type: kind,
      label: def.title,
      config: structuredClone(def.defaults),
      position: (() => {
        const selected = useEditor.getState().selected;
        const anchor =
          graph.nodes.find((n) => n.id === selected) ?? graph.nodes.at(-1);
        return {
          x: (anchor?.position.x ?? 0) + 280,
          y: anchor?.position.y ?? 180,
        };
      })(),
    } as WorkflowNode);
    notify(`${def.title} added. Connect it to the workflow.`);
  };
  const create = async () => {
    if (!newName.trim()) return;
    try {
      const result = await client.mutate({
        mutation: CreateDocument,
        variables: { name: newName.trim() },
      });
      if (result.data) {
        setModal(null);
        setNewName("");
        await workflowsQuery.refetch();
        await openWorkflow(toWorkflow(result.data.createWorkflow));
      }
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const publish = async () => {
    const w = await save();
    if (!w) return;
    try {
      const result = await client.mutate({
        mutation: PublishDocument,
        variables: { id: w.id },
      });
      if (result.data) {
        useEditor.getState().markSaved(toWorkflow(result.data.publishWorkflow));
        notify("Immutable version published");
      }
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const duplicate = async (id: string) => {
    try {
      await client.mutate({ mutation: DuplicateDocument, variables: { id } });
      await workflowsQuery.refetch();
      notify("Workflow duplicated");
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const remove = async () => {
    if (!deleteId) return;
    try {
      await client.mutate({
        mutation: DeleteDocument,
        variables: { id: deleteId },
      });
      setDeleteId(null);
      if (workflow?.id === deleteId) {
        useEditor.setState({
          workflow: null,
          graph: { nodes: [], edges: [] },
          dirty: false,
        });
        setPage("workflows");
      }
      await workflowsQuery.refetch();
      notify("Workflow deleted");
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const errors = workflow ? validateGraph(graph) : [];
  const running =
    starting || executionStatus === "RUNNING" || executionStatus === "PENDING";
  return (
    <div className="app-shell">
      <nav className="rail" aria-label="Main navigation">
        <a className="brand-mark" href="/" aria-label="FlowForge home">
          <svg viewBox="0 0 24 24">
            <path d="M5 4h15v4H9v4h9v4H9v5H5z" fill="currentColor" />
          </svg>
        </a>
        <div className="rail-main">
          {(
            [
              { id: "workflows", icon: WorkflowIcon, label: "Workflows" },
              { id: "history", icon: Clock3, label: "Execution history" },
              { id: "analytics", icon: BarChart3, label: "Analytics" },
            ] as const
          ).map((item) => (
            <Tooltip label={item.label} key={item.id}>
              <button
                aria-label={item.label}
                className={
                  page === item.id ||
                  (page === "editor" && item.id === "workflows")
                    ? "active"
                    : ""
                }
                onClick={() => {
                  setPage(item.id);
                  if (item.id !== "workflows") void historyQuery.refetch();
                }}
              >
                <item.icon size={20} />
              </button>
            </Tooltip>
          ))}
        </div>
        <div className="rail-bottom">
          <Tooltip label="Command palette (⌘K)">
            <button
              aria-label="Command palette"
              onClick={() => setCommands(true)}
            >
              <Command size={18} />
            </button>
          </Tooltip>
          <Tooltip label="Help & shortcuts">
            <button
              aria-label="Help and shortcuts"
              onClick={() => setModal("help")}
            >
              <HelpCircle size={19} />
            </button>
          </Tooltip>
          <Tooltip label="Settings">
            <button aria-label="Settings" onClick={() => setModal("settings")}>
              <Settings2 size={19} />
            </button>
          </Tooltip>
          <div className="avatar">EV</div>
        </div>
      </nav>
      <main className="main-shell">
        <header className="global-header">
          <div className="workspace-brand">
            <strong>
              flowforge<span className="brand-dot">.</span>
            </strong>
            <span className="workspace-divider" />
            <Dropdown
              trigger={
                <button className="workspace-switch">
                  <span className="workspace-icon">W</span>Personal workspace
                  <ChevronDown size={12} />
                </button>
              }
              items={[
                {
                  label: "Workspace settings",
                  onSelect: () => setModal("settings"),
                },
                {
                  label: "View workflows",
                  onSelect: () => setPage("workflows"),
                },
              ]}
            />
            <span className="environment-tag">LOCAL</span>
          </div>
          <div className="global-actions">
            <button className="global-search" onClick={() => setCommands(true)}>
              <Search size={13} />
              <span>Search or jump to…</span>
              <kbd>⌘ K</kbd>
            </button>
            <span className="connection-indicator">
              <i />
              {workflowsQuery.error ? "Disconnected" : "Connected"}
            </span>
            <button className="github-link" onClick={() => setModal("help")}>
              Documentation
              <ExternalLink size={12} />
            </button>
          </div>
        </header>
        {workflowsQuery.error ? (
          <div className="error-page">
            <EmptyState
              title="Unable to connect to the API"
              description={workflowsQuery.error.message}
              action={
                <>
                  <Button onClick={() => void workflowsQuery.refetch()}>
                    Retry connection
                  </Button>
                  <Button onClick={() => setModal("settings")}>
                    Connection settings
                  </Button>
                </>
              }
            />
            <code>Start both services with pnpm dev.</code>
          </div>
        ) : workflowsQuery.loading && !workflow ? (
          <div className="loading-page">
            <Loader2 className="spin" />
            <span>Opening your workspace…</span>
          </div>
        ) : page === "editor" && workflow ? (
          <>
            <div className="editor-heading">
              <div className="editor-title-row">
                <div className="workflow-breadcrumb">
                  <button
                    aria-label="Back to workflows"
                    onClick={() => setPage("workflows")}
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <span className="breadcrumb-icon">
                    <GitBranch size={17} />
                  </span>
                  <div>
                    <button
                      className="editable-title"
                      onClick={() => {
                        setNewName(workflow.name);
                        setModal("rename");
                      }}
                    >
                      {workflow.name}
                      <ChevronDown size={13} />
                    </button>
                    <div className="workflow-subtitle">
                      {workflow.description ||
                        "Design and orchestrate your workflow."}
                    </div>
                  </div>
                  <span className="draft-tag">
                    {workflow.versions.length
                      ? `v${workflow.versions[0].number}`
                      : "Draft"}
                  </span>
                </div>
                <div className="editor-title-actions">
                  <span className={`save-state ${dirty ? "unsaved" : ""}`}>
                    {saving ? (
                      <Loader2 className="spin" size={12} />
                    ) : dirty ? (
                      <span className="unsaved-dot" />
                    ) : (
                      <Check size={13} />
                    )}
                    <span>
                      {saving
                        ? "Saving…"
                        : dirty
                          ? "Unsaved changes"
                          : "All changes saved"}
                    </span>
                  </span>
                  <Button onClick={() => void publish()}>
                    <Upload size={13} />
                    Publish
                  </Button>
                  <Button
                    variant="primary"
                    disabled={starting}
                    onClick={() =>
                      running
                        ? void client
                            .mutate({
                              mutation: CancelDocument,
                              variables: { id: executionId! },
                            })
                            .catch((e) => notify(e.message))
                        : void run()
                    }
                  >
                    {running ? (
                      <Square size={12} fill="currentColor" />
                    ) : (
                      <Play size={13} fill="currentColor" />
                    )}
                    {running ? "Stop execution" : "Run workflow"}
                    {!running && <kbd>⌘ ↵</kbd>}
                  </Button>
                  <Dropdown
                    trigger={
                      <Button size="icon" aria-label="Workflow actions">
                        <MoreHorizontal size={16} />
                      </Button>
                    }
                    items={[
                      {
                        label: "Export workflow JSON",
                        onSelect: () => void exportWorkflow(),
                      },
                      {
                        label: "Import workflow JSON",
                        onSelect: () => file.current?.click(),
                      },
                      {
                        label: "Version history",
                        onSelect: () => setModal("versions"),
                      },
                      {
                        label: "Duplicate workflow",
                        onSelect: () => void duplicate(workflow.id),
                      },
                      {
                        label: "Delete workflow",
                        danger: true,
                        onSelect: () => setDeleteId(workflow.id),
                      },
                    ]}
                  />
                </div>
              </div>
              <div className="editor-toolbar">
                <div className="editor-view-tabs">
                  <span className="active">
                    <WorkflowIcon size={13} />
                    Editor
                  </span>
                  <button
                    onClick={() => {
                      setPage("history");
                      void historyQuery.refetch();
                    }}
                  >
                    <Clock3 size={13} />
                    Executions
                    <span>
                      {
                        executions.filter((e) => e.workflowId === workflow.id)
                          .length
                      }
                    </span>
                  </button>
                  <button onClick={() => setModal("versions")}>
                    <GitBranch size={13} />
                    Versions<span>{workflow.versions.length}</span>
                  </button>
                </div>
                <div className="canvas-tools">
                  <Tooltip label="Toggle node library">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Toggle node library"
                      onClick={() => setPalette((p) => !p)}
                    >
                      <PanelLeftClose size={15} />
                    </Button>
                  </Tooltip>
                  <span className="toolbar-separator" />
                  <Tooltip label="Undo (⌘Z)">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Undo"
                      disabled={!undoCount}
                      onClick={() => useEditor.getState().undo()}
                    >
                      <Undo2 size={15} />
                    </Button>
                  </Tooltip>
                  <Tooltip label="Redo (⌘⇧Z)">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Redo"
                      disabled={!redoCount}
                      onClick={() => useEditor.getState().redo()}
                    >
                      <Redo2 size={15} />
                    </Button>
                  </Tooltip>
                  <span className="toolbar-separator" />
                  <Button variant="ghost" size="small" onClick={doLayout}>
                    <LayoutGrid size={13} />
                    Auto layout
                  </Button>
                  <Button
                    variant="ghost"
                    size="small"
                    disabled={!dirty || saving}
                    onClick={() => void save()}
                  >
                    <Save size={13} />
                    Save
                  </Button>
                  <span className="toolbar-separator" />
                  <Tooltip
                    label={errors.length ? errors[0] : "Workflow is valid"}
                  >
                    <button
                      className={`validation-pill ${errors.length ? "invalid" : ""}`}
                      onClick={() =>
                        notify(
                          errors.length
                            ? errors.join("\n")
                            : "Workflow validated: no cycles or disconnected nodes",
                        )
                      }
                    >
                      <ShieldCheck size={13} />
                      {errors.length
                        ? `${errors.length} issues`
                        : "Valid workflow"}
                    </button>
                  </Tooltip>
                </div>
              </div>
            </div>
            <div className="editor-body">
              {palette && (
                <aside className="node-library">
                  <div className="panel-heading">
                    <span>Node library</span>
                    <span className="count-badge">{registry.length}</span>
                  </div>
                  <div className="library-search">
                    <SearchInput
                      value={query}
                      onChange={setQuery}
                      label="Search nodes"
                      placeholder="Search nodes…"
                    />
                  </div>
                  <div className="library-scroll">
                    {(
                      [
                        "Triggers",
                        "Integrations",
                        "Logic & data",
                        "Flow control",
                      ] as const
                    ).map((category) => {
                      const list = registry.filter(
                        (n) =>
                          n.category === category &&
                          `${n.title} ${n.description}`
                            .toLowerCase()
                            .includes(query.toLowerCase()),
                      );
                      return list.length ? (
                        <section className="library-category" key={category}>
                          <h3>
                            {category}
                            <ChevronDown size={11} />
                          </h3>
                          {list.map((def) => (
                            <button
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  "application/flowforge",
                                  def.kind,
                                );
                                e.dataTransfer.effectAllowed = "move";
                              }}
                              className="library-node"
                              key={def.kind}
                              onClick={() => add(def.kind)}
                              title={`Add ${def.title}`}
                            >
                              <span
                                className="library-icon"
                                style={{
                                  color: def.color,
                                  background: `${def.color}12`,
                                }}
                              >
                                <NodeIcon kind={def.kind} size={15} />
                              </span>
                              <span>
                                <strong>{def.title}</strong>
                                <small>{def.description}</small>
                              </span>
                              <Plus size={12} className="add-node-plus" />
                            </button>
                          ))}
                        </section>
                      ) : null;
                    })}
                  </div>
                  <div className="library-footer">
                    <MouseHint />
                    <span>
                      Drag nodes onto the canvas
                      <br />
                      or click to add them
                    </span>
                  </div>
                </aside>
              )}
              <div className="canvas-column">
                <Suspense fallback={<Skeleton height={400} />}>
                  <Canvas
                    notify={notify}
                    onAddRequest={() => setPalette(true)}
                    highlight={highlight}
                  />
                </Suspense>
                <ExecutionPanel
                  onRun={() => void run()}
                  highlight={highlight}
                  setHighlight={setHighlight}
                />
              </div>
              <Inspector />
            </div>
            <footer className="app-statusbar">
              <span>
                <span className="live-dot" />
                All systems operational
              </span>
              <span>
                FlowForge v1.0<span className="statusbar-dot">·</span>Local
                execution engine<span className="statusbar-dot">·</span>
                <button onClick={() => setModal("help")}>
                  <Keyboard size={12} />
                  Keyboard shortcuts
                </button>
              </span>
            </footer>
          </>
        ) : page === "workflows" ? (
          <Dashboard
            workflows={workflows}
            executions={executions}
            onOpen={(w) => void openWorkflow(w)}
            onCreate={() => {
              setNewName("");
              setModal("create");
            }}
            onDuplicate={(id) => void duplicate(id)}
            onDelete={setDeleteId}
          />
        ) : page === "history" ? (
          <HistoryPage
            executions={executions}
            hasMore={!!historyQuery.data?.executions.pageInfo.hasNextPage}
            loadMore={() =>
              void historyQuery.fetchMore({
                variables: {
                  after: historyQuery.data?.executions.pageInfo.endCursor,
                },
              })
            }
          />
        ) : page === "analytics" ? (
          <AnalyticsPage executions={executions} />
        ) : (
          <EmptyState
            title="No workflow selected"
            action={
              <Button onClick={() => setPage("workflows")}>
                Open workflows
              </Button>
            }
          />
        )}
      </main>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        aria-label="Import workflow file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void f
              .text()
              .then(async (text) => {
                const imported = JSON.parse(text);
                parseGraph(imported.graph);
                const token = sessionStorage.getItem("flowforge-token");
                const response = await fetch("/api/workflows/import", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                  },
                  body: text,
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error);
                await workflowsQuery.refetch();
                await openWorkflow(data);
                notify("Workflow imported");
              })
              .catch((error) => notify(`Import failed: ${error.message}`));
          }
          e.target.value = "";
        }}
      />
      <Modal
        open={modal === "create" || modal === "rename"}
        onClose={() => setModal(null)}
        title={modal === "create" ? "Create workflow" : "Rename workflow"}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (modal === "create") void create();
            else {
              useEditor.setState((s) => ({
                workflow: s.workflow
                  ? { ...s.workflow, name: newName.trim() }
                  : null,
                dirty: true,
              }));
              setModal(null);
              void save();
            }
          }}
        >
          <label className="field">
            <span>Workflow name</span>
            <Input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={120}
              placeholder="e.g. Customer data pipeline"
              required
            />
          </label>
          <div className="modal-actions">
            <Button type="button" onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={!newName.trim()}>
              {modal === "create" ? "Create workflow" : "Save name"}
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete workflow?"
      >
        <p className="muted">
          The draft and published versions will be removed. Existing execution
          snapshots remain available in history.
        </p>
        <div className="modal-actions">
          <Button onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => void remove()}>
            Delete workflow
          </Button>
        </div>
      </Modal>
      <Modal
        open={modal === "versions"}
        onClose={() => setModal(null)}
        title="Version history"
      >
        <p className="muted text-small">
          Published versions are immutable. Restoring creates a new draft
          without changing past executions.
        </p>
        {workflow?.versions.length ? (
          workflow.versions.map((v) => (
            <div className="version-row" key={v.id}>
              <div>
                <strong>Version {v.number}</strong>
                <small>{new Date(v.createdAt).toLocaleString()}</small>
                <div className="version-diff">
                  {Object.entries(diffGraphs(v.graph, graph))
                    .filter(([key]) => key !== "connections")
                    .map(([key, value]) => (
                      <span key={key}>
                        {Array.isArray(value) ? value.length : 0} {key}
                      </span>
                    ))}
                </div>
              </div>
              <Button
                size="small"
                onClick={() => {
                  if (dirty) {
                    notify(
                      "Save or undo draft changes before restoring a version.",
                    );
                    return;
                  }
                  void client
                    .mutate({
                      mutation: RestoreDocument,
                      variables: { id: workflow.id, versionId: v.id },
                    })
                    .then((r) => {
                      if (r.data) {
                        useEditor
                          .getState()
                          .load(toWorkflow(r.data.restoreVersion));
                        setModal(null);
                        notify(`Version ${v.number} restored as draft`);
                      }
                    })
                    .catch((e) => notify(e.message));
                }}
              >
                Restore draft
              </Button>
            </div>
          ))
        ) : (
          <EmptyState
            title="No published versions"
            description="Publish a validated workflow to create an immutable version."
          />
        )}
        <div className="modal-actions">
          <Button variant="primary" onClick={() => void publish()}>
            Publish current draft
          </Button>
        </div>
      </Modal>
      <Modal
        open={modal === "help"}
        onClose={() => setModal(null)}
        title="FlowForge · quick reference"
      >
        <p className="muted">
          Build a graph, configure nodes, and run it. Select a node to inspect
          its input and output. All example integrations work offline.
        </p>
        <div className="shortcuts">
          {[
            ["Command palette", "⌘ K"],
            ["Save workflow", "⌘ S"],
            ["Run workflow", "⌘ Enter"],
            ["Undo / redo", "⌘ Z / ⌘ ⇧ Z"],
            ["Duplicate selection", "⌘ D"],
            ["Copy / paste selection", "⌘ C / ⌘ V"],
            ["Delete selection", "Backspace"],
            ["Fit canvas", "F"],
            ["Multi-select", "Shift + drag"],
          ].map(([name, key]) => (
            <div key={name}>
              <span>{name}</span>
              <kbd>{key}</kbd>
            </div>
          ))}
        </div>
        <p className="muted text-small">
          Use Ctrl in place of ⌘ on Windows and Linux. Right-click the canvas or
          a node for context actions.
        </p>
      </Modal>
      <Modal
        open={modal === "settings"}
        onClose={() => setModal(null)}
        title="Workspace settings"
      >
        <div className="settings-section">
          <h4>Appearance</h4>
          <div className="theme-options">
            <Button
              variant={theme === "dark" ? "primary" : "secondary"}
              onClick={() => setTheme("dark")}
            >
              <Moon size={15} />
              Dark
            </Button>
            <Button
              variant={theme === "light" ? "primary" : "secondary"}
              onClick={() => setTheme("light")}
            >
              <Sun size={15} />
              Light
            </Button>
          </div>
        </div>
        <div className="settings-section">
          <h4>API authentication</h4>
          <p className="muted text-small">
            Only needed if the server has API_TOKEN configured. The token is
            held in this tab's session storage.
          </p>
          <Input
            type="password"
            aria-label="API token"
            placeholder="Enter API token"
            defaultValue={sessionStorage.getItem("flowforge-token") ?? ""}
            onChange={(e) =>
              sessionStorage.setItem("flowforge-token", e.target.value)
            }
          />
          <Button onClick={() => location.reload()}>Reconnect</Button>
        </div>
        <div className="info-note">
          <ShieldCheck size={16} />
          <p>
            Single-user development workspace. Review docs/architecture.md
            before exposing it to a network.
          </p>
        </div>
      </Modal>
      <CommandPalette
        open={commands}
        onClose={() => setCommands(false)}
        commands={[
          { label: "Run workflow", shortcut: "⌘ ↵", action: () => void run() },
          {
            label: "Save workflow",
            shortcut: "⌘ S",
            action: () => void save(),
          },
          { label: "Auto layout", action: doLayout },
          {
            label: "Create workflow",
            action: () => {
              setNewName("");
              setModal("create");
            },
          },
          { label: "Import workflow", action: () => file.current?.click() },
          { label: "Export workflow", action: () => void exportWorkflow() },
          { label: "Execution history", action: () => setPage("history") },
          { label: "Analytics", action: () => setPage("analytics") },
          {
            label: "Toggle theme",
            action: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
          },
          ...workflows.map((w) => ({
            label: `Open ${w.name}`,
            action: () => void openWorkflow(w),
          })),
        ]}
      />
      {toast && <Toast message={toast} onClose={closeToast} />}
    </div>
  );
}
function MouseHint() {
  return (
    <svg width="18" height="24" viewBox="0 0 18 24" fill="none">
      <rect x="3" y="2" width="12" height="19" rx="6" stroke="currentColor" />
      <path d="M9 5v4" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}
