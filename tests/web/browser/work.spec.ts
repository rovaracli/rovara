import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "./fixtures.js";
import { SessionPage, WorkPage } from "./pages/index.js";

// Work (the rebuilt page of boards 2c and 2f, mounted on the real /app/live by WIRING-3), on the pretend Code. The pretend Code keeps its state in memory and the specs run one after another, so the one spec
// that approves a plan runs last among the ones that read it.
const PLAN_TASK = "Add a retry to the billing webhook";
const MERGE_TASK = "Fix the README typo";
const RUNNING_TASK = "Speed up the search index";

test("the list shows who owns the next move for every task and opens a task beside it", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  // One table: the status chip says who owns the next move.
  await expect(work.status(PLAN_TASK, "Needs you")).toBeVisible();
  await expect(work.status(RUNNING_TASK, "Running")).toBeVisible();
  // Both decisions have waited over a day, so the quickest is first: the plan (about 25 minutes) goes before the ones with no estimate.
  await expect(work.rows.first()).toContainText(PLAN_TASK);
  await expect(work.status(MERGE_TASK, "Needs you")).toBeVisible();
  await expect(work.paneTitle).toHaveText(PLAN_TASK);
  // The peek carries the task's decision; the step rail is on the task's own page (Open task).
  await expect(work.fullPage).toBeVisible();
  await expect(work.decision()).toBeVisible();
  // List and pane are side by side on a desktop screen.
  const list = await work.filterBar.boundingBox(), pane = await work.pane.boundingBox();
  expect(list !== null && pane !== null && pane.x >= list.x + list.width - 1 && Math.abs(pane.y - list.y) < 4).toBe(true);
});

test("j and k move the selection while the list has focus, and the address follows", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  // The table's own row takes the keys (its button is the row's click target, not a tab stop).
  const first = work.list.getByRole("row").nth(1);
  await first.focus();
  const before = await work.paneTitle.textContent();
  await page.keyboard.press("j");
  await expect(work.paneTitle).not.toHaveText(before ?? "");
  await expect(page).toHaveURL(/[?&]task=[0-9a-f-]{36}/u);
  const after = await work.paneTitle.textContent();
  await page.keyboard.press("k");
  await expect(work.paneTitle).toHaveText(before ?? "");
  expect(after).not.toBe(before);
  // Keys typed anywhere else leave the selection alone.
  await page.getByRole("link", { name: /^Today/u }).first().focus();
  await page.keyboard.press("j");
  await expect(page).toHaveURL(/\/app\/live/u);
});

test("all filters fit beside the preview on a narrow desktop", async ({ page }) => {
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

test("the spec shows its criteria with ids, asks its question in place, and says what is not connected yet", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.select(PLAN_TASK);
  const spec = work.pane.getByRole("region", { name: "Spec" });
  await expect(spec).toContainText("1.1");
  await expect(spec).toContainText("Question for you.");
  await spec.getByRole("button", { name: /Three times/u }).click();
  // This task has no Cloud session yet (K0b): nothing is sent, and the question says where to answer, plainly.
  await expect(page.getByTestId("answer-error").first()).toContainText("Answer this question on the task's session page.");
  await expect(page.getByRole("progressbar")).toHaveCount(0);
});

test("a click on a step shows that stage: build activity, then proof per criterion", async ({ page }) => {
  // The peek is short (board 2c): the step rail and the stages are on the task's own page, one click away.
  const work = new WorkPage(page);
  await work.open();
  await work.select(PLAN_TASK);
  await work.openDetails();
  const task = new SessionPage(page);
  await expect(task.title).toHaveText(PLAN_TASK);
  await task.selectStep("Build");
  const build = task.pane.getByRole("region", { name: "Build" });
  // Code's plan names no task list of its own, so the build activity shows the latest lines together.
  await expect(build.getByRole("log")).toContainText(/Now (at start|[a-z]+ )/u);
  await expect(build.getByRole("log")).not.toContainText(/Now at [A-Z]/u);
  await task.selectStep("Proof");
  const proof = task.pane.getByRole("region", { name: "Proof", exact: true });
  const rows = proof.getByRole("table").getByRole("row");
  await expect(rows).toHaveCount(3); // the head row and one per acceptance criterion
  await expect(proof).toContainText("2 of 2 criteria proven");
  await expect(proof).toContainText("Also checked.");
});

test("the merge card shows the pull request and its decision, with the merge-by-itself box off", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.select(MERGE_TASK);
  await expect(work.decision()).toContainText("Merge pull request");
  // The peek carries the decision; the pull request card is on the task's own page.
  await work.openDetails();
  const task = new SessionPage(page);
  await expect(task.title).toHaveText(MERGE_TASK);
  await task.selectStep("Pull request");
  await expect(task.pane.getByRole("region", { name: "Pull request" })).toContainText("example/web #42");
  await expect(task.pane.getByRole("link", { name: /View on GitHub/u })).toHaveAttribute("href", "https://github.com/example/web/pull/42");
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
    await expect(work.pane.getByRole("region", { name: "Spec" })).toBeVisible().catch(() => undefined);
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

// A plan is decided on the task page (owner pick 6, 12-11): Work's peek says what is asked and points there. It draws no decision card and sends nothing.
test("a plan that needs a decision is decided on the task page: Work's peek points there and offers no approve button", async ({ page }) => {
  const decisions: string[] = [];
  page.on("request", request => { if (request.method() !== "GET" && /\/decisions?\b|\/cards?\b/u.test(request.url())) decisions.push(request.method() + " " + request.url()); });
  const work = new WorkPage(page);
  await work.open();
  await work.select(PLAN_TASK);
  const decision = page.getByTestId("peek-decision");
  await expect(decision).toContainText("Approve this plan?");
  await expect(decision.getByRole("button")).toHaveCount(0);
  await expect(work.pane.getByRole("button", { name: /^Approve plan/u })).toHaveCount(0);
  await page.getByTestId("peek-open-to-decide").getByRole("link", { name: "Open the task to decide" }).click();
  await expect(page).toHaveURL(/\/(?:s|app\/sessions)\//u);
  expect(decisions).toEqual([]);
  // The list still shows the task as waiting on the person: nothing was decided from Work.
  await work.open();
  await expect(work.status(PLAN_TASK, "Needs you")).toBeVisible();
});
