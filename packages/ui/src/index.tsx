import React, {
  useState,
  useMemo,
  useRef,
  useEffect,
  type ReactNode,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
} from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import {
  Search,
  X,
  ChevronDown,
  ArrowUpDown,
  Inbox,
  AlertCircle,
} from "lucide-react";
import type { Status } from "@flowforge/shared-types";
export function Button({
  variant = "secondary",
  size = "normal",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "normal" | "icon" | "small";
}) {
  return (
    <button className={`button ${variant} ${size} ${className}`} {...props} />
  );
}
export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`input ${className}`} {...props} />;
}
export function Select({
  label,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="select-wrap">
      {label && <span>{label}</span>}
      <select className="input" aria-label={label} {...props}>
        {children}
      </select>
      <ChevronDown size={12} />
    </label>
  );
}
export function Tooltip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <TooltipPrimitive.Provider delayDuration={300}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content className="tooltip" sideOffset={7}>
            {label}
            <TooltipPrimitive.Arrow />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content className="modal">
          <div className="modal-heading">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button size="icon" variant="ghost" aria-label="Close dialog">
                <X size={16} />
              </Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            {title} controls and details
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Drawer(props: Parameters<typeof Modal>[0]) {
  return <Modal {...props} />;
}
export function Dropdown({
  trigger,
  items,
}: {
  trigger: ReactNode;
  items: { label: string; onSelect: () => void; danger?: boolean }[];
}) {
  return (
    <DropdownPrimitive.Root>
      <DropdownPrimitive.Trigger asChild>{trigger}</DropdownPrimitive.Trigger>
      <DropdownPrimitive.Portal>
        <DropdownPrimitive.Content className="dropdown" sideOffset={6}>
          {items.map((item) => (
            <DropdownPrimitive.Item
              className={item.danger ? "danger-text" : ""}
              key={item.label}
              onSelect={item.onSelect}
            >
              {item.label}
            </DropdownPrimitive.Item>
          ))}
        </DropdownPrimitive.Content>
      </DropdownPrimitive.Portal>
    </DropdownPrimitive.Root>
  );
}
export function StatusBadge({ status }: { status: Status | string }) {
  return (
    <span className={`status-badge ${status.toLowerCase()}`}>
      <i />
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}
export function Tabs({
  items,
  value,
  onChange,
}: {
  items: { id: string; label: ReactNode; count?: number }[];
  value: string;
  onChange: (value: string) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <div
      className="tabs"
      role="tablist"
      onKeyDown={(e) => {
        const index = items.findIndex((i) => i.id === value);
        const next =
          e.key === "ArrowRight"
            ? (index + 1) % items.length
            : e.key === "ArrowLeft"
              ? (index + items.length - 1) % items.length
              : -1;
        if (next >= 0) {
          e.preventDefault();
          onChange(items[next].id);
          refs.current[next]?.focus();
        }
      }}
    >
      {items.map((item, i) => (
        <button
          key={item.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          role="tab"
          aria-selected={value === item.id}
          tabIndex={value === item.id ? 0 : -1}
          className={value === item.id ? "active" : ""}
          onClick={() => onChange(item.id)}
        >
          {item.label}
          {item.count !== undefined && (
            <span className="tab-count">{item.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  label = "Search",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}) {
  return (
    <div className="search-input">
      <Search size={14} />
      <input
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button aria-label="Clear search" onClick={() => onChange("")}>
          <X size={12} />
        </button>
      )}
    </div>
  );
}
export function Skeleton({
  width = "100%",
  height = 20,
}: {
  width?: string;
  height?: number;
}) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="skeleton"
      style={{ width, height }}
    />
  );
}
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <Inbox size={25} />
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}
export function JSONViewer({ value }: { value: unknown }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="json-viewer">
      <Button
        size="small"
        variant="ghost"
        onClick={() => {
          void navigator.clipboard
            .writeText(JSON.stringify(value, null, 2) ?? "null")
            .then(() => setCopied(true));
        }}
      >
        {copied ? "Copied" : "Copy"}
      </Button>
      <pre>{JSON.stringify(value ?? null, null, 2)}</pre>
    </div>
  );
}
export function ChartContainer({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="chart-container">
      <h3>{title}</h3>
      {subtitle && <p>{subtitle}</p>}
      <div className="chart-body">{children}</div>
    </section>
  );
}
export class ErrorBoundary extends React.Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <div role="alert" className="error-state">
          <AlertCircle />
          <h2>Something went wrong</h2>
          <p>{this.state.error.message}</p>
          <Button onClick={() => location.reload()}>Reload application</Button>
        </div>
      );
    return this.props.children;
  }
}
export function Toast({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onClose, 4500);
    return () => clearTimeout(t);
  }, [message, onClose]);
  return (
    <div className="toast" role="status">
      <AlertCircle size={16} />
      {message}
      <button aria-label="Dismiss notification" onClick={onClose}>
        <X size={14} />
      </button>
    </div>
  );
}
export function CommandPalette({
  open,
  onClose,
  commands,
}: {
  open: boolean;
  onClose: () => void;
  commands: { label: string; shortcut?: string; action: () => void }[];
}) {
  const [query, setQuery] = useState("");
  return (
    <Modal open={open} onClose={onClose} title="Command palette">
      <SearchInput
        value={query}
        onChange={setQuery}
        label="Search commands"
        placeholder="What would you like to do?"
      />
      <div className="command-list">
        {commands
          .filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))
          .map((c) => (
            <button
              key={c.label}
              onClick={() => {
                c.action();
                onClose();
              }}
            >
              {c.label}
              <kbd>{c.shortcut}</kbd>
            </button>
          ))}
      </div>
    </Modal>
  );
}
export interface Column<T> {
  id: string;
  header: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
}
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  onRowClick,
  searchText,
  selectable = false,
  height = 420,
}: {
  rows: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  searchText?: (row: T) => string;
  selectable?: boolean;
  height?: number;
}) {
  const [sort, setSort] = useState<{ id: string; direction: number }>();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(new Set<string>());
  const [scroll, setScroll] = useState(0);
  const filtered = useMemo(() => {
    const result = rows.filter(
      (r) =>
        !searchText ||
        searchText(r).toLowerCase().includes(search.toLowerCase()),
    );
    const col = columns.find((c) => c.id === sort?.id);
    if (col?.sortValue)
      result.sort((a, b) => {
        const av = col.sortValue!(a),
          bv = col.sortValue!(b);
        return (
          (typeof av === "number" && typeof bv === "number"
            ? av - bv
            : String(av).localeCompare(String(bv))) * (sort?.direction ?? 1)
        );
      });
    return result;
  }, [rows, columns, sort, search, searchText]);
  const rowHeight = 52,
    start = Math.max(0, Math.floor(scroll / rowHeight) - 5),
    end = Math.min(filtered.length, start + Math.ceil(height / rowHeight) + 10);
  return (
    <div className="data-table">
      {searchText && (
        <SearchInput label="Search table" value={search} onChange={setSearch} />
      )}
      <div
        className="table-scroll"
        style={{ maxHeight: height }}
        onScroll={(e) => setScroll(e.currentTarget.scrollTop)}
      >
        <table>
          <thead>
            <tr>
              {selectable && <th aria-label="Selection" />}
              {columns.map((c) => (
                <th key={c.id}>
                  <button
                    disabled={!c.sortValue}
                    onClick={() =>
                      setSort({
                        id: c.id,
                        direction: sort?.id === c.id ? -sort.direction : 1,
                      })
                    }
                  >
                    {c.header}
                    {c.sortValue && <ArrowUpDown size={12} />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {start > 0 && (
              <tr aria-hidden="true" style={{ height: start * rowHeight }}>
                <td colSpan={columns.length + (selectable ? 1 : 0)} />
              </tr>
            )}
            {filtered.slice(start, end).map((row) => (
              <tr key={row.id} style={{ height: rowHeight }}>
                {selectable && (
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Select ${row.id}`}
                      checked={selected.has(row.id)}
                      onChange={() =>
                        setSelected((s) => {
                          const next = new Set(s);
                          if (next.has(row.id)) next.delete(row.id);
                          else next.add(row.id);
                          return next;
                        })
                      }
                    />
                  </td>
                )}
                {columns.map((c, i) => (
                  <td key={c.id}>
                    {i === 0 && onRowClick ? (
                      <button
                        className="row-link"
                        onClick={() => onRowClick(row)}
                      >
                        {c.render(row)}
                      </button>
                    ) : (
                      c.render(row)
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {end < filtered.length && (
              <tr
                aria-hidden="true"
                style={{ height: (filtered.length - end) * rowHeight }}
              >
                <td colSpan={columns.length + (selectable ? 1 : 0)} />
              </tr>
            )}
          </tbody>
        </table>
        {!filtered.length && (
          <EmptyState
            title="No matching results"
            description="Try a different search or run a workflow."
          />
        )}
      </div>
    </div>
  );
}
