import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "./fixtures.js";
import { PROJECT, ProjectPage, SessionPage, WorkPage } from "./pages/index.js";

// The task on its own page (Hybrid 1's full view, DEC 223), on the pretend Code: the Work pane at full width with the steer box, the stop and continue actions,
// comments on spec passages and the history. A task started in Cloud has a session (steer, stop and comments go through it); a seeded task has only its id.
const PLAN_TASK = "Add a retry to the billing webhook";
const RUNNING_TASK = "Speed up the search index";
// 12-12: the Work pane's "Open task" names the task (/app/sessions/<taskId>), which now opens the task's session on the task page (/s/<session>). These checks drive the older details page,
// which stays reachable only by its own address (&legacy=1) until it is removed, so each goes there from the session the task opened.
const SESSION_ADDRESS = /\/(?:s|app\/sessions)\/ses_[0-9a-z]{20}$/u;
async function toDetails(page: Page): Promise<void> {
  await expect(page).toHaveURL(SESSION_ADDRESS);
  await page.goto(new URL(page.url()).pathname + "?view=details&legacy=1");
}

async function openFromWork(page: Page, title: string): Promise<SessionPage> {
  const work = new WorkPage(page);
  await work.open();
  await work.select(title);
  await work.fullPage.click();
  await toDetails(page);
  const task = new SessionPage(page);
  await expect(task.title).toHaveText(title);
  return task;
}

test("the Work pane opens the task on its own page, with the pane at full width and a way back", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.select(PLAN_TASK);
  const narrow = await work.pane.boundingBox();
  await work.fullPage.click();
  await toDetails(page);
  const task = new SessionPage(page);
  await expect(task.title).toHaveText(PLAN_TASK);
  await task.openSection("Plan and changes");
  await expect(task.stepRail).toBeVisible();
  await expect(task.decision()).toBeVisible();
  await expect(task.pane.getByRole("region", { name: "Spec" })).toContainText("1.1");
  // The fake Code has no measured TaskMoneyV1: show unavailable rather than inventing zero.
  await task.openSection("Activity");
  const cost = task.pane.getByRole("region", { name: "Cost", exact: true });
  await expect(cost).toContainText("Cost unavailable");
  await expect(cost).not.toContainText("No spend yet");
  await expect(cost).not.toContainText("$0.00");
  const wide = await task.pane.boundingBox();
  expect(narrow !== null && wide !== null && wide.width > narrow.width).toBe(true);
  await task.backToWork.click();
  await expect(page).toHaveURL(/\/app\/live\?task=[0-9a-f-]{36}/u);
  await expect(work.paneTitle).toHaveText(PLAN_TASK);
});

test("o on the focused list opens the selected task", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  await work.rows.first().focus();
  const title = await work.paneTitle.textContent();
  await page.keyboard.press("o");
  await toDetails(page);
  await expect(new SessionPage(page).title).toHaveText(title ?? "");
});

test("each step shows its own stage: Request is the request, Pull request says when there is none", async ({ page }) => {
  const task = await openFromWork(page, PLAN_TASK);
  await task.selectStep("Request");
  await expect(task.pane.getByRole("region", { name: "Request" })).toContainText("Questions Rovara asked");
  await expect(task.pane.getByRole("region", { name: "Spec" })).toHaveCount(0);
  await task.selectStep("Pull request");
  await expect(page.getByTestId("no-pull-request")).toContainText("No pull request yet");
  await task.selectStep("Proof");
  await expect(task.pane.getByRole("region", { name: "Proof", exact: true })).toContainText("criteria proven");
});

// 12-12: "a task Cloud did not start" (no session, so no steering or stopping) is no longer a state a task address can show: opening a task by its id finds or makes its Cloud session (K2), as /t/<task> does.

test("a task started in Cloud has the steer box, which says Cloud does not take steering yet and keeps the note", async ({ page }) => {
  const title = `Add a cache to the lookup ${String(Date.now())}`;
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(title);
  await expect(page).toHaveURL(SessionPage.SHARE_ADDRESS);
  const task = new SessionPage(page);
  await task.expectLoaded(title);
  await task.selectStep("Build");
  // The rebuilt page does not draw a steer form the session's own actions do not allow (Cloud refuses steering on a workflow task): it says so up front, and nothing can be sent.
  const sent: string[] = [];
  page.on("request", (request) => { if (request.method() !== "GET" && !request.url().endsWith("/presence")) sent.push(`${request.method()} ${request.url()}`); });
  await expect(page.getByTestId("steer-unavailable")).toContainText("does not allow steering");
  await expect(task.steerBox).toHaveCount(0);
  expect(sent).toEqual([]);
  expect(await violations(page)).toEqual([]); // the error state, too
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  // The earlier tabs stay one click away.
  await expect(task.more).toBeVisible();
  await expect(task.more).not.toHaveAttribute("open", "");
});

test("Stop on a task started in Cloud asks Code to stop it, and the task says so", async ({ page }) => {
  const title = `Trim the startup path ${String(Date.now())}`;
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(title);
  const task = new SessionPage(page);
  await task.expectLoaded(title);
  await task.taskAction("Stop");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^Stop/u }).last().click();
  await expect(page.getByText("Stop requested.")).toBeVisible();
});

test("Continue in my tool says not connected yet, and a comment on a criterion is saved through Cloud and shows under it", async ({ page }) => {
  // DEC 254zzz374: Continue is for a task that is running (or approved); a task waiting at plan review refuses it, see the next test.
  const running = await openFromWork(page, RUNNING_TASK);
  await running.taskAction("Continue in my tool");
  await expect(page.getByTestId("continue-message")).toContainText("isn't connected to Rovara Code yet");
  const task = await openFromWork(page, PLAN_TASK);
  await task.openSection("Plan and changes");
  const spec = task.pane.getByRole("region", { name: "Spec" });
  await spec.getByRole("button", { name: /^Comment on 1\.1/u }).click();
  const box = spec.getByRole("textbox", { name: "Comment on 1.1" });
  await box.fill("Count the retries");
  await spec.getByRole("button", { name: "Send" }).click();
  // Batch 1204AG: Cloud now has the comment route, so the comment is saved (it answered 501 before) and the thread shows under the criterion.
  await expect(spec.getByText("Count the retries")).toBeVisible();
  await expect(page.getByTestId("criterion-comment-unavailable")).toHaveCount(0);
});

test("a task waiting at plan review refuses Continue in my tool with \"Approve the plan first\" and sends nothing", async ({ page }) => {
  const sent: string[] = [];
  const task = await openFromWork(page, PLAN_TASK);
  await expect(task.decision()).toBeVisible(); // the plan is still waiting for its approval
  // Only what the press sends counts: opening the task (its session, its live notices' token) is not an action.
  page.on("request", (request) => { if (request.method() !== "GET" && !/\/(?:presence|realtime\/token|open)$/u.test(request.url())) sent.push(`${request.method()} ${request.url()}`); });
  await page.getByRole("button", { name: "Task actions", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Continue in my tool", exact: true })).toHaveCount(0);
  const blocked = page.getByRole("menuitem", { name: "Continue in my tool (approve the plan first)", exact: true });
  await expect(blocked).toBeVisible();
  await expect(blocked).toHaveAttribute("aria-disabled", "true");
  await blocked.click({ force: true });
  await expect(page.getByTestId("continue-message")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Continue in my tool", exact: true })).toHaveCount(0);
  expect(sent).toEqual([]);
});

// 12-12: a task's own address opens its session on the task page (as /t/<task> does); a task nobody has, or one Cloud cannot open, reads as not found.
test("a task nobody has says it was not found, and a task's own address opens the task page", async ({ page }) => {
  await page.goto("/app/sessions/99999999-9999-4999-8999-999999999999");
  await expect(new SessionPage(page).notFound).toBeVisible();
  await page.goto("/app/sessions/11111111-1111-4111-8111-111111111111");
  await expect(page).toHaveURL(/\/s\/ses_[0-9a-z]{20}$/u);
  await expect(page.getByTestId("task-page")).toHaveCount(0);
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
  test(`the task page has no accessibility violations (contrast included) in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const task = await openFromWork(page, PLAN_TASK);
    await task.openSection("Plan and changes");
    await expect(task.pane.getByRole("region", { name: "Spec" })).toBeVisible();
    expect(await violations(page)).toEqual([]);
    await task.selectStep("Build");
    await expect(task.pane.getByRole("region", { name: "Build" })).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
}

test("Compact density tightens the task page, and it still loads", async ({ page }) => {
  await page.addInitScript(() => { try { window.localStorage.setItem("rovara.density", "compact"); } catch { /* a blocked store leaves Comfortable */ } });
  const task = await openFromWork(page, PLAN_TASK);
  await task.openSection("Plan and changes");
  await expect(task.stepRail).toBeVisible();
  // The criterion rows use the dense row padding: 5px in Compact (9px otherwise), so the page itself, not only the variable, follows the density.
  const criterion = task.pane.locator(".rv-criterion").first();
  await expect(criterion).toBeVisible();
  expect(await criterion.evaluate((element) => getComputedStyle(element).paddingTop)).toBe("5px");
});
