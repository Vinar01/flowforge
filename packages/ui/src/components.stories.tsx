import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Button,
  Input,
  Select,
  Modal,
  Tooltip,
  Dropdown,
  Toast,
  Tabs,
  Drawer,
  StatusBadge,
  DataTable,
  Skeleton,
  EmptyState,
  ErrorBoundary,
  SearchInput,
  CommandPalette,
  JSONViewer,
  ChartContainer,
} from "./index";
const meta = {
  title: "FlowForge/Design system",
  component: Button,
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Buttons: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12 }}>
      <Button variant="primary">Run workflow</Button>
      <Button>Save draft</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger">Delete</Button>
      <Button disabled>Disabled</Button>
    </div>
  ),
};
export const FormControls: Story = {
  render: () => (
    <div style={{ width: 300, display: "grid", gap: 15 }}>
      <Input aria-label="Workflow name" placeholder="Workflow name" />
      <Input aria-label="Disabled input" disabled value="Disabled" />
      <Input
        aria-label="Invalid input"
        aria-invalid="true"
        defaultValue="Invalid"
        style={{ borderColor: "var(--danger)" }}
      />
      <Select label="Method">
        <option>GET</option>
        <option>POST</option>
      </Select>
      <SearchInput value="" onChange={() => {}} />
      <Tooltip label="Run the workflow">
        <Button>Hover or focus me</Button>
      </Tooltip>
    </div>
  ),
};
export const Statuses: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12 }}>
      {[
        "PENDING",
        "READY",
        "RUNNING",
        "SUCCESS",
        "FAILED",
        "SKIPPED",
        "CANCELLED",
      ].map((s) => (
        <StatusBadge key={s} status={s} />
      ))}
    </div>
  ),
};
export const Loading: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 10, width: 350 }}>
      <Skeleton height={25} />
      <Skeleton width="65%" />
      <Skeleton height={120} />
      <Button disabled>Loading…</Button>
    </div>
  ),
};
export const Empty: Story = {
  render: () => (
    <EmptyState
      title="No executions yet"
      description="Run a workflow to see its history."
      action={<Button variant="primary">Run workflow</Button>}
    />
  ),
};
export const Error: Story = {
  render: () => (
    <div role="alert" className="validation-error">
      The connection introduces a cycle. Choose a downstream target.
    </div>
  ),
};
export const StructuredData: Story = {
  render: () => (
    <JSONViewer
      value={{
        service: "payments-api",
        status: "healthy",
        latencyMs: 42,
        checks: [true, true],
      }}
    />
  ),
};
export const Table: Story = {
  render: () => (
    <DataTable
      rows={[
        { id: "1", name: "Incident investigation", status: "SUCCESS" },
        { id: "2", name: "API pipeline", status: "FAILED" },
      ]}
      searchText={(r) => r.name}
      selectable
      columns={[
        {
          id: "name",
          header: "Workflow",
          render: (r) => r.name,
          sortValue: (r) => r.name,
        },
        {
          id: "status",
          header: "Status",
          render: (r) => <StatusBadge status={r.status} />,
        },
      ]}
    />
  ),
};
export const EmptyTable: Story = {
  render: () => (
    <DataTable
      rows={[]}
      columns={[{ id: "id", header: "Workflow", render: () => "" }]}
    />
  ),
};
export const OverlayPatterns: Story = {
  render: function Patterns() {
    const [open, setOpen] = useState("");
    return (
      <div style={{ display: "flex", gap: 10 }}>
        <Button onClick={() => setOpen("modal")}>Open modal</Button>
        <Button onClick={() => setOpen("drawer")}>Open drawer</Button>
        <Button onClick={() => setOpen("command")}>Command palette</Button>
        <Button onClick={() => setOpen("toast")}>Show toast</Button>
        <Modal
          open={open === "modal"}
          onClose={() => setOpen("")}
          title="Publish workflow"
        >
          <p>Create an immutable snapshot of this graph.</p>
          <Button onClick={() => setOpen("")}>Publish</Button>
        </Modal>
        <Drawer
          open={open === "drawer"}
          onClose={() => setOpen("")}
          title="Node inspector"
        >
          <JSONViewer value={{ ms: 500 }} />
        </Drawer>
        <CommandPalette
          open={open === "command"}
          onClose={() => setOpen("")}
          commands={[
            {
              label: "Save workflow",
              shortcut: "⌘ S",
              action: () => setOpen(""),
            },
          ]}
        />
        {open === "toast" && (
          <Toast message="Workflow saved" onClose={() => setOpen("")} />
        )}
        <Dropdown
          trigger={<Button>Actions</Button>}
          items={[
            { label: "Duplicate", onSelect: () => {} },
            { label: "Delete", danger: true, onSelect: () => {} },
          ]}
        />
      </div>
    );
  },
};
export const Navigation: Story = {
  render: function Navigation() {
    const [tab, setTab] = useState("overview");
    return (
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "overview", label: "Overview" },
          { id: "logs", label: "Logs", count: 42 },
          { id: "timeline", label: "Timeline" },
        ]}
      />
    );
  },
};
export const ChartFrame: Story = {
  render: () => (
    <ChartContainer
      title="Execution duration"
      subtitle="No completed executions"
    >
      <EmptyState title="Run your first workflow" />
    </ChartContainer>
  ),
};
export const Containment: Story = {
  render: () => (
    <ErrorBoundary>
      <p>Child content is protected by an error boundary.</p>
    </ErrorBoundary>
  ),
};
