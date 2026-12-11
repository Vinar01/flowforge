import { useState, useMemo } from "react";
import {
  Terminal,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock3,
  Download,
  Play,
  GitBranch,
} from "lucide-react";
import {
  Button,
  Tabs,
  StatusBadge,
  SearchInput,
  JSONViewer,
  Select,
} from "@flowforge/ui";
import type { Execution, ExecutionLog } from "@flowforge/shared-types";
import { useEditor } from "./store";
export function Timeline({
  execution,
  onSelect,
}: {
  execution: Execution;
  onSelect?: (id: string) => void;
}) {
  const start = new Date(execution.startedAt).getTime();
  const duration = Math.max(
    1,
    execution.durationMs,
    ...Object.values(execution.nodes).map((n) =>
      n.startedAt ? new Date(n.startedAt).getTime() - start + n.durationMs : 0,
    ),
  );
  return (
    <div className="timeline">
      <div className="timeline-scale">
        <span>0ms</span>
        <span>{Math.round(duration / 2)}ms</span>
        <span>{Math.round(duration)}ms</span>
      </div>
      {execution.graph.nodes.map((node) => {
        const n = execution.nodes[node.id];
        const offset = n?.startedAt
          ? new Date(n.startedAt).getTime() - start
          : 0;
        return (
          <button
            key={node.id}
            className="timeline-row"
            onClick={() => onSelect?.(node.id)}
          >
            <span>{node.label}</span>
            <div className="timeline-track">
              <div
                title={`${n?.status} · ${n?.durationMs.toFixed(1)}ms`}
                className={`timeline-bar ${n?.status.toLowerCase()}`}
                style={{
                  left: `${(offset / duration) * 100}%`,
                  width: `${Math.max(0.8, ((n?.durationMs ?? 0) / duration) * 100)}%`,
                }}
              />
            </div>
            <small>
              {n?.status === "SKIPPED"
                ? "Skipped"
                : `${Math.round(n?.durationMs ?? 0)}ms`}
            </small>
          </button>
        );
      })}
    </div>
  );
}
export function VirtualLogs({
  logs,
  height = 135,
}: {
  logs: ExecutionLog[];
  height?: number;
}) {
  const [scroll, setScroll] = useState(0);
  const rowHeight = 29,
    start = Math.max(0, Math.floor(scroll / rowHeight) - 4),
    end = Math.min(logs.length, start + Math.ceil(height / rowHeight) + 8);
  return (
    <div
      className="log-scroll"
      style={{ height }}
      onScroll={(e) => setScroll(e.currentTarget.scrollTop)}
      role="log"
      aria-label="Execution logs"
    >
      <div style={{ height: logs.length * rowHeight, position: "relative" }}>
        {logs.slice(start, end).map((log, index) => (
          <div
            key={log.id}
            className={`log-row ${log.level}`}
            style={{
              position: "absolute",
              top: (start + index) * rowHeight,
              height: rowHeight,
              left: 0,
              right: 0,
            }}
          >
            <time>
              {new Date(log.timestamp).toLocaleTimeString("en-GB", {
                hour12: false,
              })}
              <span>
                .
                {new Date(log.timestamp)
                  .getMilliseconds()
                  .toString()
                  .padStart(3, "0")}
              </span>
            </time>
            <span className="log-level">{log.level.toUpperCase()}</span>
            <span className="log-message">{log.message}</span>
            {log.nodeId && <code>{log.nodeId.slice(0, 16)}</code>}
          </div>
        ))}
      </div>
    </div>
  );
}
export default function ExecutionPanel({
  onRun,
  highlight,
  setHighlight,
}: {
  onRun: () => void;
  highlight: boolean;
  setHighlight: (value: boolean) => void;
}) {
  const execution = useEditor((s) => s.execution);
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState("overview");
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const logs = useMemo(
    () =>
      execution?.logs.filter(
        (l) =>
          (level === "all" || l.level === level) &&
          l.message.toLowerCase().includes(query.toLowerCase()),
      ) ?? [],
    [execution?.logs, query, level],
  );
  const nodes = execution ? Object.values(execution.nodes) : [];
  const success = nodes.filter((n) => n.status === "SUCCESS").length;
  return (
    <section className={`execution-panel ${open ? "open" : "collapsed"}`}>
      <div className="execution-heading">
        <div className="execution-title">
          <Terminal size={15} />
          <strong>Execution</strong>
          {execution ? (
            <>
              <StatusBadge status={execution.status} />
              <span className="run-id">{execution.id.slice(0, 8)}</span>
            </>
          ) : (
            <span className="ready-label">Ready to run</span>
          )}
        </div>
        <div className="execution-actions">
          {execution && (
            <>
              <span>
                <Clock3 size={12} />
                {(execution.durationMs / 1000).toFixed(2)}s
              </span>
              <span>
                <CheckCircle2 size={12} />
                {success}/{nodes.length} nodes
              </span>
              <TooltipButton
                active={highlight}
                onClick={() => setHighlight(!highlight)}
              />
              <a
                className="icon-link"
                aria-label="Export execution logs"
                href={`/api/executions/${execution.id}/logs/export`}
              >
                <Download size={14} />
              </a>
            </>
          )}
          <Button
            size="icon"
            variant="ghost"
            aria-label={
              open ? "Collapse execution panel" : "Expand execution panel"
            }
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
          </Button>
        </div>
      </div>
      {open && (
        <>
          {execution ? (
            <>
              <div className="execution-subnav">
                <Tabs
                  items={[
                    { id: "overview", label: "Overview" },
                    { id: "logs", label: "Logs", count: execution.logs.length },
                    { id: "timeline", label: "Timeline" },
                    { id: "output", label: "Output" },
                  ]}
                  value={tab}
                  onChange={setTab}
                />
                {tab === "logs" && (
                  <div className="log-filters">
                    <SearchInput
                      value={query}
                      onChange={setQuery}
                      label="Search logs"
                      placeholder="Filter logs…"
                    />
                    <Select
                      aria-label="Log level"
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                    >
                      <option value="all">All levels</option>
                      <option value="info">Info</option>
                      <option value="warn">Warning</option>
                      <option value="error">Error</option>
                    </Select>
                  </div>
                )}
              </div>
              <div className="execution-content">
                {tab === "overview" ? (
                  <div className="execution-overview">
                    <div className="execution-stats">
                      <div>
                        <span>STATUS</span>
                        <strong
                          className={
                            execution.status === "SUCCESS" ? "success-text" : ""
                          }
                        >
                          {execution.status === "RUNNING"
                            ? "Running workflow"
                            : execution.status === "SUCCESS"
                              ? "Execution successful"
                              : execution.status === "FAILED"
                                ? "Execution failed"
                                : execution.status === "CANCELLED"
                                  ? "Execution cancelled"
                                  : "Waiting"}
                        </strong>
                        <small>
                          {new Date(execution.startedAt).toLocaleTimeString()} ·{" "}
                          {execution.versionId === "draft-snapshot"
                            ? "Draft snapshot"
                            : "Published version"}
                        </small>
                      </div>
                      <div>
                        <span>DURATION</span>
                        <strong>
                          {(execution.durationMs / 1000).toFixed(2)}
                          <small>s</small>
                        </strong>
                        <small>Wall-clock execution time</small>
                      </div>
                      <div>
                        <span>NODES COMPLETED</span>
                        <strong>
                          {success}
                          <small> / {nodes.length}</small>
                        </strong>
                        <small>
                          {nodes.filter((n) => n.status === "SKIPPED").length}{" "}
                          skipped ·{" "}
                          {nodes.filter((n) => n.status === "FAILED").length}{" "}
                          failed
                        </small>
                      </div>
                      <div>
                        <span>EXECUTION LOGS</span>
                        <strong>
                          {execution.logs.length}
                          <small> events</small>
                        </strong>
                        <small>Structured and timestamped</small>
                      </div>
                    </div>
                    <div className="execution-node-strip">
                      {execution.graph.nodes.map((node) => (
                        <button
                          key={node.id}
                          onClick={() => useEditor.getState().select(node.id)}
                        >
                          <i
                            className={execution.nodes[
                              node.id
                            ]?.status.toLowerCase()}
                          />
                          {node.label}
                          <span>
                            {Math.round(
                              execution.nodes[node.id]?.durationMs ?? 0,
                            )}
                            ms
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : tab === "logs" ? (
                  <VirtualLogs logs={logs} />
                ) : tab === "timeline" ? (
                  <Timeline
                    execution={execution}
                    onSelect={(id) => useEditor.getState().select(id)}
                  />
                ) : (
                  <JSONViewer
                    value={execution.graph.nodes
                      .filter((n) => n.type === "output")
                      .filter(
                        (n) => execution.nodes[n.id]?.status === "SUCCESS",
                      )
                      .map((n) => ({
                        node: n.label,
                        data: execution.nodes[n.id]?.output,
                      }))}
                  />
                )}
              </div>
            </>
          ) : (
            <div className="execution-empty">
              <div className="empty-terminal">
                <Terminal size={24} />
              </div>
              <div>
                <strong>See your workflow come to life</strong>
                <p>
                  Run the workflow to inspect live events, node outputs, and
                  execution timing.
                </p>
              </div>
              <Button size="small" onClick={onRun}>
                <Play size={12} />
                Run workflow
              </Button>
              <div className="empty-keyboard">
                <kbd>⌘</kbd>
                <kbd>↵</kbd>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
function TooltipButton({
  active,
  onClick,
}: {
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      aria-label="Highlight critical path"
      title="Highlight critical path"
      size="icon"
      variant={active ? "secondary" : "ghost"}
      onClick={onClick}
    >
      <GitBranch size={14} />
    </Button>
  );
}
