import { useEffect, useState } from "react";
import {
  X,
  ExternalLink,
  Settings2,
  Code2,
  Info,
  Trash2,
  ArrowRight,
} from "lucide-react";
import {
  definition,
  configSchemas,
  type WorkflowNode,
  type NodeKind,
} from "@flowforge/shared-types";
import {
  Button,
  Input,
  Select,
  Tabs,
  EmptyState,
  JSONViewer,
} from "@flowforge/ui";
import { useEditor, deleteNodes } from "./store";
import { NodeIcon } from "./NodeIcon";
const fields: Record<NodeKind, string[]> = {
  manual: ["payload"],
  webhook: ["payload"],
  http: [
    "method",
    "url",
    "query",
    "headers",
    "body",
    "timeoutMs",
    "allowRetry",
  ],
  graphql: ["url", "query", "variables", "allowRetry"],
  transform: ["path", "mapping"],
  condition: ["path", "operator", "value"],
  filter: ["path", "field", "operator", "value"],
  delay: ["ms", "failAttempts"],
  aggregate: ["path", "operation", "field"],
  merge: ["mode"],
  output: ["path"],
};
const choices: Record<string, string[]> = {
  method: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  operator: ["eq", "neq", "gt", "gte", "lt", "lte", "contains", "exists"],
  operation: ["count", "sum", "average", "collect"],
  mode: ["array", "object"],
};
const labels: Record<string, string> = {
  url: "Request URL",
  method: "Method",
  path: "Data path",
  mapping: "Field mapping",
  payload: "Trigger payload",
  ms: "Duration (ms)",
  failAttempts: "Simulated failures",
  field: "Field",
  operator: "Operator",
  value: "Compare value",
  query: "Query",
  headers: "Headers",
  body: "Request body",
  variables: "Variables",
  operation: "Operation",
  mode: "Merge strategy",
  timeoutMs: "Request timeout (ms)",
  allowRetry: "Allow request retries",
};
function ConfigField({ node, name }: { node: WorkflowNode; name: string }) {
  const value = (node.config as Record<string, unknown>)[name];
  const object =
    ["mapping", "payload", "headers", "body", "variables"].includes(name) ||
    (name === "query" && node.type === "http");
  const [draft, setDraft] = useState(
    object ? JSON.stringify(value ?? {}, null, 2) : String(value ?? ""),
  );
  const [error, setError] = useState("");
  useEffect(() => {
    setDraft(
      object ? JSON.stringify(value ?? {}, null, 2) : String(value ?? ""),
    );
    setError("");
  }, [node.id, value, object]);
  const update = (raw: string) => {
    setDraft(raw);
    try {
      let parsed: unknown = raw;
      if (object) parsed = JSON.parse(raw);
      else if (["ms", "failAttempts", "timeoutMs"].includes(name))
        parsed = Number(raw);
      else if (name === "value") {
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = raw;
        }
      }
      useEditor.getState().edit("Configure node", (g) => {
        const n = g.nodes.find((n) => n.id === node.id)!;
        (n.config as Record<string, unknown>)[name] = parsed;
      });
      setError("");
    } catch {
      setError("Enter valid JSON");
    }
  };
  return (
    <label className="field">
      <span>
        {labels[name] ?? name}
        {name === "url" && <span className="field-required">*</span>}
      </span>
      {choices[name] ? (
        <Select
          aria-label={labels[name]}
          value={String(value ?? choices[name][0])}
          onChange={(e) => update(e.target.value)}
        >
          {choices[name].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </Select>
      ) : name === "allowRetry" ? (
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => {
            useEditor.getState().edit("Retry policy", (g) => {
              const n = g.nodes.find((n) => n.id === node.id)!;
              (n.config as Record<string, unknown>)[name] = e.target.checked;
            });
          }}
        />
      ) : object || name === "query" ? (
        <>
          <div className="code-field-label">
            <span>
              {name === "query" && node.type === "graphql" ? "GRAPHQL" : "JSON"}
            </span>
            <Code2 size={12} />
          </div>
          <textarea
            aria-label={labels[name]}
            className="code-input"
            value={draft}
            onChange={(e) => update(e.target.value)}
            rows={name === "payload" ? 7 : 4}
            spellCheck={false}
          />
        </>
      ) : (
        <Input
          aria-label={labels[name]}
          type={
            ["ms", "failAttempts", "timeoutMs"].includes(name)
              ? "number"
              : "text"
          }
          value={draft}
          placeholder={
            name === "path"
              ? "$ (entire input)"
              : name === "url"
                ? "https://api.example.com"
                : undefined
          }
          onChange={(e) => update(e.target.value)}
        />
      )}{" "}
      {error && (
        <small role="alert" className="danger-text">
          {error}
        </small>
      )}
      {name === "url" && (
        <small>Use mock://logs for a local, deterministic response.</small>
      )}
      {name === "path" && (
        <small>
          Dotted paths, e.g. data.incidents. Empty returns all data.
        </small>
      )}
    </label>
  );
}
export default function Inspector() {
  const selected = useEditor((s) => s.selected);
  const node = useEditor((s) => s.graph.nodes.find((n) => n.id === selected));
  const state = useEditor((s) =>
    selected ? s.execution?.nodes[selected] : undefined,
  );
  const [tab, setTab] = useState("parameters");
  if (!node)
    return (
      <aside className="inspector">
        <div className="panel-heading">
          Node inspector
          <Settings2 size={15} />
        </div>
        <EmptyState
          title="Select a node"
          description="Inspect its configuration, input, and output."
        />
      </aside>
    );
  const def = definition(node.type);
  const valid = configSchemas[node.type].safeParse(node.config);
  return (
    <aside className="inspector">
      <div className="panel-heading">
        <span>Node inspector</span>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Close inspector"
          onClick={() => useEditor.getState().select(null)}
        >
          <X size={15} />
        </Button>
      </div>
      <div className="inspector-node">
        <span
          className="node-icon"
          style={{ color: def.color, background: `${def.color}15` }}
        >
          <NodeIcon kind={node.type} size={21} />
        </span>
        <div>
          <strong>{def.title}</strong>
          <p>{def.description}</p>
        </div>
        <span className="version-tag">v1</span>
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "parameters", label: "Parameters" },
          { id: "settings", label: "Settings" },
          { id: "data", label: "Data" },
        ]}
      />
      <div className="inspector-scroll">
        {tab === "parameters" ? (
          <>
            <div className="inspector-section">
              <label className="field">
                <span>Node name</span>
                <Input
                  aria-label="Node name"
                  value={node.label}
                  onChange={(e) =>
                    useEditor.getState().edit("Rename node", (g) => {
                      g.nodes.find((n) => n.id === node.id)!.label =
                        e.target.value;
                    })
                  }
                />
              </label>
              {fields[node.type].map((name) => (
                <ConfigField
                  key={`${node.id}-${name}`}
                  node={node}
                  name={name}
                />
              ))}
            </div>
            {!valid.success && (
              <div className="validation-error" role="alert">
                {valid.error.issues.map((i) => i.message).join(", ")}
              </div>
            )}
            <div className="info-note">
              <Info size={14} />
              <p>
                {node.type === "http" || node.type === "graphql"
                  ? "Requests execute on the server. Private network addresses and redirects are blocked."
                  : node.type === "condition"
                    ? "True and false output ports route data independently. Inactive branches are skipped."
                    : "Changes are saved automatically when the workflow is valid."}
              </p>
            </div>
            <div className="contract">
              <span>DATA CONTRACT</span>
              <p>
                <code>
                  {["manual", "webhook"].includes(node.type) ? "Event" : "JSON"}
                </code>
                <ArrowRight size={13} />
                <code>
                  {node.type === "condition" ? "true / false" : "JSON"}
                </code>
              </p>
            </div>
          </>
        ) : tab === "settings" ? (
          <div className="inspector-section">
            <label className="field">
              <span>Node timeout (ms)</span>
              <Input
                type="number"
                min={10}
                max={60000}
                value={node.timeoutMs ?? 30000}
                onChange={(e) =>
                  useEditor.getState().edit("Node timeout", (g) => {
                    g.nodes.find((n) => n.id === node.id)!.timeoutMs = Number(
                      e.target.value,
                    );
                  })
                }
              />
            </label>
            <label className="field">
              <span>Maximum attempts</span>
              <Input
                type="number"
                min={1}
                max={5}
                value={node.retry?.attempts ?? 1}
                onChange={(e) =>
                  useEditor.getState().edit("Retry attempts", (g) => {
                    const n = g.nodes.find((n) => n.id === node.id)!;
                    n.retry = {
                      attempts: Number(e.target.value),
                      backoffMs: n.retry?.backoffMs ?? 100,
                    };
                  })
                }
              />
            </label>
            <label className="field">
              <span>Initial backoff (ms)</span>
              <Input
                type="number"
                min={0}
                max={10000}
                value={node.retry?.backoffMs ?? 100}
                onChange={(e) =>
                  useEditor.getState().edit("Retry backoff", (g) => {
                    const n = g.nodes.find((n) => n.id === node.id)!;
                    n.retry = {
                      attempts: n.retry?.attempts ?? 1,
                      backoffMs: Number(e.target.value),
                    };
                  })
                }
              />
            </label>
            <p className="muted text-small">
              Backoff doubles after each failure. Mutating HTTP and GraphQL
              requests require explicit retry permission.
            </p>
            <Button variant="danger" onClick={() => deleteNodes([node.id])}>
              <Trash2 size={14} />
              Delete node
            </Button>
          </div>
        ) : (
          <div className="inspector-section">
            {state ? (
              <>
                <h4>Input</h4>
                <JSONViewer value={state.input} />
                <h4>Output</h4>
                <JSONViewer value={state.output} />
                {state.error && (
                  <div role="alert" className="validation-error">
                    {state.error}
                  </div>
                )}
                <div className="detail-grid">
                  <span>
                    Attempts<strong>{state.attempts}</strong>
                  </span>
                  <span>
                    Duration<strong>{state.durationMs.toFixed(1)}ms</strong>
                  </span>
                  <span>
                    Started
                    <strong>
                      {state.startedAt
                        ? new Date(state.startedAt).toLocaleTimeString()
                        : "—"}
                    </strong>
                  </span>
                  <span>
                    Completed
                    <strong>
                      {state.completedAt
                        ? new Date(state.completedAt).toLocaleTimeString()
                        : "—"}
                    </strong>
                  </span>
                </div>
              </>
            ) : (
              <EmptyState
                title="No execution data"
                description="Run this workflow to inspect node data."
              />
            )}
          </div>
        )}
      </div>
      <div className="inspector-footer">
        <span>
          <span className="live-dot" />{" "}
          {valid.success ? "Configuration valid" : "Needs attention"}
        </span>
        <TooltipLink />
      </div>
    </aside>
  );
}
function TooltipLink() {
  return (
    <a
      href="https://www.rfc-editor.org/rfc/rfc8259"
      target="_blank"
      rel="noreferrer"
      title="JSON specification"
    >
      <ExternalLink size={13} />
    </a>
  );
}
