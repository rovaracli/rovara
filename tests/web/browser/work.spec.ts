import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "./fixtures.js";
import { WorkPage } from "./pages/index.js";

// Work (the rebuilt page of boards 2c and 2f, mounted on the real /app/live by WIRING-3), on the pretend Code. The pretend Code keeps its state in memory and the specs run one after another, so the one spec
// that approves a plan runs last among the ones that read it.
const PLAN_TASK = "Add a retry to the billing webhook";
const MERGE_TASK = "Fix the README typo";
const RUNNING_TASK = "Speed up the search index";

const TASK_PAGE = /\/(?:s|app\/sessions)\/(?:ses_[0-9a-z]{20}|[0-9a-f-]{36})$/u;

test("the list shows who owns the next move for every task, and a row opens the task's page", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  // One table: the status chip says who owns the next move.
  await expect(work.status(PLAN_TASK, "Needs you")).toBeVisible();
  await expect(work.status(RUNNING_TASK, "Running")).toBeVisible();
  // Both decisions have waited over a day, so the quickest is first: the plan (about 25 minutes) goes before the ones with no estimate.
  await expect(work.rows.first()).toContainText(PLAN_TASK);
  await expect(work.status(MERGE_TASK, "Needs you")).toBeVisible();
  // The Tasks peek is deleted (owner 12-13): a click on a row opens the task's own page.
  await work.rowByTitle(PLAN_TASK).click();
  await expect(page).toHaveURL(TASK_PAGE);
});

test("j and k move along the rows while the list has focus, and Enter opens the focused task's page", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  // The table's own row takes the keys (its button is the row's click target, not a tab stop).
  const rows = work.list.getByRole("row");
  await rows.nth(1).focus();
  await page.keyboard.press("j");
  await expect(rows.nth(2)).toBeFocused();
  await page.keyboard.press("k");
  await expect(rows.nth(1)).toBeFocused();
  // Moving never opens a task, and the address stays on Work.
  await expect(page).toHaveURL(/\/app\/live(?:\?|$)/u);
  // Keys typed anywhere else leave the focus alone.
  await page.getByRole("link", { name: /^Today/u }).first().focus();
  await page.keyboard.press("j");
  await expect(page).toHaveURL(/\/app\/live/u);
  await rows.nth(1).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(TASK_PAGE);
});

test("all filters fit on a narrow desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1040, height: 850 });
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  expect(await work.filters.evaluate(group => group.scrollWidth <= group.clientWidth)).toBe(true);
  const running = work.filters.getByRole("button", { name: /^Running/u });
  await running.click();
  await expect(running).toHaveAttribute("aria-pressed", "true");
  await expect(work.rowByTitle(RUNNING_TASK)).toBeVisible();
  await expect(work.rowByTitle(PLAN_TASK)).toHaveCount(0);
});

test("Work search opens on demand on a phone and filters the list", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const work = new WorkPage(page);
  await work.open();
  await expect(work.rows.first()).toBeVisible();
  await expect(work.search).toBeHidden();
  await work.showSearch.click();
  await work.search.fill("search index");
  await expect(work.rowByTitle(RUNNING_TASK)).toBeVisible();
  await expect(work.rowByTitle(PLAN_TASK)).toHaveCount(0);
});

test("an unserved task list says it is not connected yet, never a spinner", async ({ page }) => {
  await page.route("**/v1/web/sessions", (route) => route.fulfill({ status: 501, contentType: "application/json", body: JSON.stringify({ error: { code: "NOT_ON_CODE_YET", message: "/v1/app/sessions isn't connected to Rovara Code yet." } }) }));
  const work = new WorkPage(page);
  await work.open();
  await expect(work.loadError).toContainText("Work isn't available yet.");
  await expect(page.getByRole("progressbar")).toHaveCount(0);
});

test("loading, could not load and empty are each said in the list", async ({ page }) => {
  const work = new WorkPage(page);
  let release: (() => void) | undefined;
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/v1/web/sessions", async (route) => { await held; await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ tasks: [] }) }); });
  // No lessons waiting either (a lesson batch is work that needs the person, so the list would not be empty).
  await page.route("**/v1/web/lessons/inbox", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ state: "on", batches: [], unavailable: [] }) }));
  await work.open();
  await expect(work.list.getByRole("progressbar", { name: "Loading your work" })).toBeVisible();
  release?.();
  await expect(work.empty).toBeVisible();
  await page.unroute("**/v1/web/sessions");
  await page.route("**/v1/web/sessions", (route) => route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: { code: "FORBIDDEN", message: "Your access ended." } }) }));
  await page.reload();
  await expect(work.loadError).toContainText("Your access ended.");
  await expect(work.loadError.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("with no agents, Work shows no agents row and never says agents aren't connected (UAT A5)", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  await expect(page.getByRole("region", { name: "Agents" })).toHaveCount(0);
  await expect(page.getByTestId("agents-not-connected")).toHaveCount(0);
  await expect(page.getByText(/aren't connected/u)).toHaveCount(0);
});

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
async function violations(page: Page): Promise<string[]> {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const result = await (window as unknown as { axe: { run(context: string): Promise<{ violations: Array<{ id: string; nodes: Array<{ target: unknown }> }> }> } }).axe.run("main");
    return result.violations.map((violation) => `${violation.id}: ${JSON.stringify(violation.nodes.map((node) => node.target))}`);
  });
}
for (const scheme of ["light", "dark"] as const) {
  test(`Work has no accessibility violations (contrast included) in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const work = new WorkPage(page);
    await work.open();
    await work.expectLoaded();
    expect(await violations(page)).toEqual([]);
  });
}

test("Compact density tightens the rows, and Work still loads", async ({ page }) => {
  await page.addInitScript(() => { try { window.localStorage.setItem("rovara.density", "compact"); } catch { /* a blocked store leaves Comfortable */ } });
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--rv-density-row-y-dense").trim())).toBe("5px");
});

// A plan is decided on the task page (owner pick 6, 12-11): Work only opens the task. It draws no decision card and sends nothing.
test("a plan that needs a decision is decided on the task page: a click on its row opens the page and sends no decision", async ({ page }) => {
  const decisions: string[] = [];
  page.on("request", request => { if (request.method() !== "GET" && /\/decisions?\b|\/cards?\b/u.test(request.url())) decisions.push(request.method() + " " + request.url()); });
  const work = new WorkPage(page);
  await work.open();
  await work.rowByTitle(PLAN_TASK).click();
  await expect(page).toHaveURL(TASK_PAGE);
  expect(decisions).toEqual([]);
  // The list still shows the task as waiting on the person: nothing was decided from Work.
  await work.open();
  await expect(work.status(PLAN_TASK, "Needs you")).toBeVisible();
});

// A saved `?task=<id>` link (the peek's address) opens the task page itself.
test("an older Work link with ?task=<id> opens that task's page", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  const id = await work.rows.first().getAttribute("data-task-id");
  expect(id).not.toBeNull();
  await work.open(id ?? "");
  await expect(page).toHaveURL(TASK_PAGE);
});
