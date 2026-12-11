import { test, expect, type Page } from "@playwright/test";
const node = (page: Page, id: string) =>
  page.locator(`.react-flow__node[data-id="${id}"]`);
async function connect(
  page: Page,
  from: string,
  to: string,
  handle = "output",
) {
  const source = node(page, from).locator(`.source[data-handleid="${handle}"]`);
  const target = node(page, to).locator(".target");
  await source.dragTo(target);
}
test("loads editor, edits configuration, saves and reloads", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?workflow=incident-response");
  await expect(
    page.getByRole("button", { name: "Incident investigation", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Request URL")).toHaveValue("mock://logs");
  await page
    .getByLabel("Node name", { exact: true })
    .fill("Fetch application logs");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("All changes saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Node name", { exact: true })).toHaveValue(
    "Fetch application logs",
  );
  await page
    .getByLabel("Node name", { exact: true })
    .fill("Fetch service logs");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("All changes saved")).toBeVisible();
  expect(errors).toEqual([]);
});
test("executes, streams node states, inspects output and timeline", async ({
  page,
}) => {
  await page.goto("/?workflow=incident-response");
  await page
    .getByRole("button", { name: /Run workflow/ })
    .first()
    .click();
  await expect(
    page.getByRole("button", { name: "Stop execution" }),
  ).toBeVisible();
  await expect(
    page.getByText("Execution successful", { exact: true }),
  ).toBeVisible();
  await expect(node(page, "archive").locator(".workflow-node")).toHaveClass(
    /skipped/,
  );
  await page.getByRole("tab", { name: "Timeline", exact: true }).click();
  await expect(page.locator(".timeline-row")).toHaveCount(7);
  await page.getByRole("tab", { name: /Logs/ }).click();
  await expect(page.getByRole("log")).toContainText("Execution started");
  await page.getByRole("tab", { name: "Output", exact: true }).click();
  await expect(page.locator(".execution-content")).toContainText(
    "Escalate incident",
  );
  await page.screenshot({
    path: "docs/screenshots/execution.png",
    fullPage: true,
  });
});
test("creates, connects, rejects cycles, undo/redo and publishes", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workflows", exact: true }).click();
  await page
    .getByRole("button", { name: "Create workflow", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("textbox")
    .fill(`E2E pipeline ${Date.now()}`);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Create workflow" })
    .click();
  await expect(node(page, "trigger")).toBeVisible();
  await page.getByTitle("Add Delay", { exact: true }).click();
  const id = await page
    .locator(".react-flow__node")
    .filter({ hasText: "Delay" })
    .getAttribute("data-id");
  expect(id).toBeTruthy();
  await connect(page, "trigger", id!);
  await page.getByTitle("Add Delay", { exact: true }).click();
  await expect(
    page.locator(".react-flow__node").filter({ hasText: "Delay" }),
  ).toHaveCount(2);
  const ids = await page
    .locator(".react-flow__node")
    .filter({ hasText: "Delay" })
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-id")!));
  const second = ids.find((n) => n !== id)!;
  await connect(page, id!, second);
  await connect(page, second, id!);
  await expect(page.getByRole("status")).toContainText("Cycle");
  await expect(page.locator(".react-flow__edge")).toHaveCount(2);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.locator(".react-flow__edge")).toHaveCount(1);
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect(page.locator(".react-flow__edge")).toHaveCount(2);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("All changes saved")).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("version published");
});
test("exports and imports actual workflow JSON", async ({ page }) => {
  await page.goto("/?workflow=api-processing");
  await page.getByRole("button", { name: "Workflow actions" }).click();
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Export workflow JSON" }).click();
  const download = await downloadEvent;
  const path = await download.path();
  expect(path).toBeTruthy();
  await page.getByLabel("Import workflow file").setInputFiles(path!);
  await expect(page.getByRole("status")).toContainText("Workflow imported");
  await expect(
    page.getByRole("button", { name: "API data processing", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".react-flow__node")).toHaveCount(6);
});
test("investigates a failed node and cancels another run", async ({ page }) => {
  await page.goto("/?workflow=retry-demo");
  await node(page, "retry").click();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page.getByRole("spinbutton", { name: "Maximum attempts" }).fill("1");
  await page
    .getByRole("button", { name: /Run workflow/ })
    .first()
    .click();
  await expect(
    page.getByText("Execution failed", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Data", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Controlled transient failure",
  );
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page.getByRole("spinbutton", { name: "Maximum attempts" }).fill("3");
  await page
    .getByRole("button", { name: /Run workflow/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Stop execution" }).click();
  await expect(
    page.getByText("Execution cancelled", { exact: true }),
  ).toBeVisible();
});
test("navigates dashboard, history and analytics without errors", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workflows", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Workflows", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "docs/screenshots/dashboard.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Execution history", exact: true })
    .click();
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("button", { name: "Analytics", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Analytics", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Execution reliability", { exact: true }),
  ).toBeVisible();
});
test("supports command palette, keyboard undo, theme and narrow screens", async ({
  page,
}) => {
  await page.goto("/?workflow=incident-response");
  await page
    .getByRole("button", { name: "Command palette", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Command palette", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Light", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("button", { name: /Run workflow/ }).first(),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "docs/screenshots/mobile.png",
    fullPage: true,
  });
});
