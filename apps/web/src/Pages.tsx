import { lazy, Suspense, useState } from "react";
import {
  Plus,
  ArrowUpRight,
  GitBranch,
  MoreHorizontal,
  Activity,
  CheckCircle2,
  Timer,
  Workflow as WorkflowIcon,
} from "lucide-react";
import type { Workflow, Execution } from "@flowforge/shared-types";
import {
  Button,
  SearchInput,
  StatusBadge,
  DataTable,
  Dropdown,
  Modal,
  JSONViewer,
  Tabs,
  Skeleton,
  EmptyState,
  type Column,
} from "@flowforge/ui";
import { Timeline, VirtualLogs } from "./ExecutionPanel";
const Analytics = lazy(() => import("./Analytics"));
export function Dashboard({
  workflows,
  executions,
  onOpen,
  onCreate,
  onDuplicate,
  onDelete,
}: {
  workflows: Workflow[];
  executions: Execution[];
  onOpen: (w: Workflow) => void;
  onCreate: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const filtered = workflows.filter(
    (w) =>
      `${w.name} ${w.tags.join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "all" ||
        (filter === "published" && w.versions.length > 0) ||
        (filter === "drafts" && !w.versions.length)),
  );
  const successes = executions.filter((e) => e.status === "SUCCESS").length;
  const completed = executions.filter((e) => e.completedAt);
  return (
    <div className="page dashboard">
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR WORKSPACE</div>
          <h1>Workflows</h1>
          <p>Build, connect, and orchestrate your operations.</p>
        </div>
        <Button variant="primary" onClick={onCreate}>
          <Plus size={15} />
          Create workflow
        </Button>
      </div>
      <div className="summary-grid">
        <Summary
          icon={<WorkflowIcon size={16} />}
          label="Total workflows"
          value={String(workflows.length)}
          detail={`${workflows.filter((w) => w.versions.length).length} published`}
        />
        <Summary
          icon={<Activity size={16} />}
          label="Total executions"
          value={String(executions.length)}
          detail="All retained runs"
        />
        <Summary
          icon={<CheckCircle2 size={16} />}
          label="Success rate"
          value={
            completed.length
              ? `${Math.round((successes / completed.length) * 100)}%`
              : "—"
          }
          detail={`${successes} successful runs`}
        />
        <Summary
          icon={<Timer size={16} />}
          label="Average duration"
          value={
            completed.length
              ? `${(completed.reduce((a, e) => a + e.durationMs, 0) / completed.length / 1000).toFixed(2)}s`
              : "—"
          }
          detail="Completed executions"
        />
      </div>
      <div className="list-toolbar">
        <Tabs
          value={filter}
          onChange={setFilter}
          items={[
            { id: "all", label: "All workflows", count: workflows.length },
            { id: "published", label: "Published" },
            { id: "drafts", label: "Drafts" },
          ]}
        />
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search workflows"
          placeholder="Search workflows…"
        />
      </div>
      <div className="workflow-grid">
        {filtered.map((w) => {
          const runs = executions.filter((e) => e.workflowId === w.id);
          const last = runs[0];
          return (
            <article className="workflow-card" key={w.id}>
              <div className="workflow-card-top">
                <span className="workflow-card-icon">
                  <GitBranch size={21} />
                </span>
                <Dropdown
                  trigger={
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Actions for ${w.name}`}
                    >
                      <MoreHorizontal size={17} />
                    </Button>
                  }
                  items={[
                    {
                      label: "Duplicate workflow",
                      onSelect: () => onDuplicate(w.id),
                    },
                    {
                      label: "Delete workflow",
                      danger: true,
                      onSelect: () => onDelete(w.id),
                    },
                  ]}
                />
              </div>
              <button className="workflow-card-title" onClick={() => onOpen(w)}>
                {w.name}
                <ArrowUpRight size={15} />
              </button>
              <p>
                {w.description || "A new workflow, ready for your next idea."}
              </p>
              <div className="workflow-tags">
                {w.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
                {!w.tags.length && <span>Custom workflow</span>}
              </div>
              <div className="workflow-card-footer">
                <span>
                  <GitBranch size={12} />
                  {w.graph.nodes.length} nodes
                </span>
                <span>
                  {last ? (
                    <StatusBadge status={last.status} />
                  ) : w.versions.length ? (
                    `Version ${w.versions[0].number}`
                  ) : (
                    "Draft"
                  )}
                </span>
              </div>
            </article>
          );
        })}
      </div>
      {!filtered.length && (
        <EmptyState
          title="No workflows found"
          description="Try another search, or create your first workflow."
        />
      )}
      <div className="section-title">
        <h2>Recent executions</h2>
        <span>Latest activity across your workspace</span>
      </div>
      <HistoryTable executions={executions.slice(0, 5)} />
    </div>
  );
}
function Summary({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="summary-stat">
      <div>
        <span>{label}</span>
        {icon}
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}
export function HistoryTable({
  executions,
  onSelect,
}: {
  executions: Execution[];
  onSelect?: (execution: Execution) => void;
}) {
  const columns: Column<Execution>[] = [
    {
      id: "workflow",
      header: "Workflow",
      render: (e) => (
        <span className="table-workflow">
          <GitBranch size={14} />
          {e.workflowName}
        </span>
      ),
      sortValue: (e) => e.workflowName,
    },
    {
      id: "id",
      header: "Execution ID",
      render: (e) => <code className="execution-id">{e.id.slice(0, 8)}</code>,
    },
    {
      id: "status",
      header: "Status",
      render: (e) => <StatusBadge status={e.status} />,
      sortValue: (e) => e.status,
    },
    {
      id: "started",
      header: "Started",
      render: (e) => (
        <span className="muted">{new Date(e.startedAt).toLocaleString()}</span>
      ),
      sortValue: (e) => e.startedAt,
    },
    {
      id: "duration",
      header: "Duration",
      render: (e) => `${(e.durationMs / 1000).toFixed(2)}s`,
      sortValue: (e) => e.durationMs,
    },
  ];
  return (
    <DataTable
      rows={executions}
      columns={columns}
      onRowClick={onSelect}
      searchText={(e) => `${e.workflowName} ${e.id} ${e.status}`}
      height={480}
    />
  );
}
export function HistoryPage({
  executions,
  loadMore,
  hasMore,
}: {
  executions: Execution[];
  loadMore: () => void;
  hasMore: boolean;
}) {
  const [selected, setSelected] = useState<Execution | null>(null);
  const [status, setStatus] = useState("all");
  const [tab, setTab] = useState("timeline");
  const [nodeId, setNodeId] = useState("");
  const rows =
    status === "all"
      ? executions
      : executions.filter((e) => e.status === status);
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">OBSERVABILITY</div>
          <h1>Execution history</h1>
          <p>Every run, every branch, every detail.</p>
        </div>
      </div>
      <div className="list-toolbar">
        <Tabs
          value={status}
          onChange={setStatus}
          items={[
            { id: "all", label: "All executions", count: executions.length },
            { id: "SUCCESS", label: "Successful" },
            { id: "FAILED", label: "Failed" },
            { id: "CANCELLED", label: "Cancelled" },
          ]}
        />
      </div>
      <HistoryTable
        executions={rows}
        onSelect={(e) => {
          setSelected(e);
          setNodeId(e.graph.nodes[0]?.id ?? "");
        }}
      />
      {hasMore && <Button onClick={loadMore}>Load older executions</Button>}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={`Execution ${selected?.id.slice(0, 8) ?? ""}`}
      >
        {selected && (
          <div className="history-detail">
            <div className="detail-heading">
              <strong>{selected.workflowName}</strong>
              <StatusBadge status={selected.status} />
              <span>{(selected.durationMs / 1000).toFixed(2)}s</span>
            </div>
            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                { id: "timeline", label: "Timeline" },
                { id: "logs", label: "Logs" },
                { id: "nodes", label: "Node data" },
              ]}
            />
            {tab === "timeline" ? (
              <Timeline
                execution={selected}
                onSelect={(id) => {
                  setNodeId(id);
                  setTab("nodes");
                }}
              />
            ) : tab === "logs" ? (
              <VirtualLogs logs={selected.logs} height={300} />
            ) : (
              <>
                <select
                  className="input"
                  aria-label="Inspect execution node"
                  value={nodeId}
                  onChange={(e) => setNodeId(e.target.value)}
                >
                  {selected.graph.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label} · {selected.nodes[n.id]?.status}
                    </option>
                  ))}
                </select>
                <JSONViewer value={selected.nodes[nodeId]} />
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
export function AnalyticsPage({ executions }: { executions: Execution[] }) {
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">WORKFLOW INTELLIGENCE</div>
          <h1>Analytics</h1>
          <p>
            Understand reliability, find bottlenecks, improve your workflows.
          </p>
        </div>
        <span className="data-caption">
          Based on {executions.length} retained executions
        </span>
      </div>
      <Suspense fallback={<Skeleton height={400} />}>
        <Analytics executions={executions} />
      </Suspense>
    </div>
  );
}
