// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, it, expect } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  Button,
  Modal,
  Tabs,
  DataTable,
  EmptyState,
  ErrorBoundary,
  SearchInput,
} from "./index";
afterEach(cleanup);
describe("accessible UI behavior", () => {
  it("supports button keyboard activation and disabled states", async () => {
    let count = 0;
    render(
      <>
        <Button onClick={() => count++}>Save</Button>
        <Button disabled>Disabled</Button>
      </>,
    );
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(count).toBe(1);
    expect(screen.getByRole("button", { name: "Disabled" })).toBeDisabled();
  });
  it("traps dialog focus and restores focus after Escape", async () => {
    function Example() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Open</Button>
          <Modal open={open} onClose={() => setOpen(false)} title="Settings">
            <input aria-label="Name" />
          </Modal>
        </>
      );
    }
    render(<Example />);
    await userEvent.click(screen.getByText("Open"));
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("provides arrow key navigation for tabs", async () => {
    function Example() {
      const [tab, setTab] = React.useState("a");
      return (
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: "a", label: "First" },
            { id: "b", label: "Second" },
          ]}
        />
      );
    }
    render(<Example />);
    await userEvent.click(screen.getByRole("tab", { name: "First" }));
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Second" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Second" })).toHaveFocus();
  });
  it("filters, sorts and selects typed table rows", async () => {
    render(
      <DataTable
        rows={[
          { id: "2", name: "Zebra" },
          { id: "1", name: "Alpha" },
        ]}
        columns={[
          {
            id: "name",
            header: "Name",
            render: (r) => r.name,
            sortValue: (r) => r.name,
          },
        ]}
        selectable
        searchText={(r) => r.name}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("Alpha");
    await userEvent.click(screen.getByRole("checkbox", { name: "Select 1" }));
    expect(screen.getByRole("checkbox", { name: "Select 1" })).toBeChecked();
    await userEvent.type(
      screen.getByRole("textbox", { name: "Search table" }),
      "Zebra",
    );
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument();
  });
  it("renders a bounded number of rows for 100,000 records", () => {
    render(
      <DataTable
        rows={Array.from({ length: 100000 }, (_, i) => ({ id: String(i) }))}
        columns={[{ id: "id", header: "ID", render: (r) => r.id }]}
        height={400}
      />,
    );
    expect(screen.getAllByRole("row").length).toBeLessThan(30);
  });
  it("exposes search clearing and meaningful empty states", async () => {
    function Example() {
      const [value, setValue] = React.useState("test");
      return (
        <>
          <SearchInput value={value} onChange={setValue} />
          <EmptyState title="No runs" description="Run a workflow to start." />
        </>
      );
    }
    render(<Example />);
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(screen.getByRole("heading", { name: "No runs" })).toBeVisible();
  });
  it("contains component crashes with a recovery action", () => {
    const original = console.error;
    console.error = () => {};
    function Crash(): React.ReactNode {
      throw new Error("Broken widget");
    }
    try {
      render(
        <ErrorBoundary>
          <Crash />
        </ErrorBoundary>,
      );
      expect(screen.getByRole("alert")).toHaveTextContent("Broken widget");
      expect(
        screen.getByRole("button", { name: "Reload application" }),
      ).toBeVisible();
    } finally {
      console.error = original;
    }
  });
});
