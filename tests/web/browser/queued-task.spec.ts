import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage, WorkPage } from "./pages/index.js";

// Code 1.21 (queue), on the pretend Code: a start made while every open-task place is taken waits in line. The start box clears and keeps its Queued card (place, who is ahead, Cancel), the project page lists
// "Waiting to start" in order, the task page says where the task stands (nothing spent, nothing made yet), the Work list says Queued with its time and has its own tab, a full line refuses with a neutral notice and
// every waiting task to cancel, and a task stopped at the re-check says why with Start again. The pretend Code queues a start whose text begins "[queue]" (five at most), and "[queue-stopped]" makes one that was
// stopped at the re-check. Set QUEUE_SHOTS_DIR to save a screenshot of each state there.
const SHOTS = process.env["QUEUE_SHOTS_DIR"];
async function shot(page: Page, name: string): Promise<void> {
  if (SHOTS === undefined) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: resolve(SHOTS, `${name}.png`), fullPage: true });
}
const stamp = (): string => String(Date.now());
/** Cancels every task still waiting (through the project page's cards), so the next spec starts with an empty line. */
async function emptyLine(page: Page): Promise<void> {
  await new ProjectPage(page).open(PROJECT);
  const cancel = page.getByTestId("tasks-waiting").getByTestId("queued-cancel");
  while (await cancel.count() > 0) { await cancel.first().click();await page.waitForTimeout(250); }
}
async function queue(page: Page, title: string): Promise<void> {
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill(`[queue] ${title}`);
  await project.start.click();
  await expect(page.getByTestId("start-queued")).toBeVisible();
}

test.beforeEach(async ({ page }) => { await emptyLine(page); });

test("a start that waits clears the box, says Queued with its place and Cancel, and Cancel takes it out of the line", async ({ page }) => {
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill(`[queue] Add a retry to refunds ${stamp()}`);
  await project.start.click();
  await expect(page.getByTestId("start-queued-line")).toHaveText("Queued, 1st in line");
  await expect(page.getByTestId("start-queued")).toContainText("It starts by itself when one of your tasks finishes. Nothing is spent while it waits.");
  await expect(page).not.toHaveURL(/\/s\/ses_/u);
  // The box is empty and ready for the next task.
  await expect(project.text).toHaveValue("");
  await expect(project.text).toBeEnabled();
  await project.text.fill(`Another task ${stamp()}`);
  await expect(project.start).toBeEnabled();
  await shot(page, "1-start-box-queued-1st");
  await project.text.fill("");
  await page.getByTestId("start-queued").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("start-queued")).toBeHidden();
  await expect(page.getByTestId("tasks-waiting")).toBeHidden();
  await shot(page, "2-start-box-after-cancel");
});

test("two waiting tasks: 2nd in line says who is ahead, the project lists them in order with one Cancel each, the task page and Work list say Queued", async ({ page }) => {
  const first = `Fix the refund rounding ${stamp()}`, second = `Retry failed refunds ${stamp()}`;
  await queue(page, first);
  await queue(page, second);
  await expect(page.getByTestId("start-queued-line")).toHaveText("Queued, 2nd in line");
  await expect(page.getByTestId("start-queued-ahead")).toContainText(first);
  // "Your tasks": the waiting ones are their own group, in the order they will start, each with its place and one Cancel (no Following).
  const waiting = page.getByTestId("tasks-waiting");
  await expect(page.getByRole("heading", { name: "Your tasks" })).toBeVisible();
  await expect(waiting.getByRole("heading", { name: "Waiting to start" })).toBeVisible();
  await expect(waiting.locator("article")).toHaveCount(2);
  await expect(waiting.locator("article").nth(0)).toContainText(first);
  await expect(waiting.locator("article").nth(0)).toContainText("1st in line");
  await expect(waiting.locator("article").nth(1)).toContainText("2nd in line");
  await expect(waiting.getByTestId("queued-cancel")).toHaveCount(2);
  await expect(waiting.getByRole("button", { name: "Following" })).toHaveCount(0);
  await expect(waiting.getByRole("button", { name: "Stop" })).toHaveCount(0);
  await shot(page, "3-start-box-and-project-tasks-queued");
  // The task page.
  await page.getByTestId("start-queued-open").click();
  await expect(page.getByTestId("task-queued-line")).toHaveText("Queued: starts when one of your tasks finishes (2nd in line)");
  await expect(page.getByTestId("task-queued-ahead")).toContainText(first);
  await expect(page.getByTestId("session-status")).toContainText("Queued");
  // Said once, in the card; no separate cost line and no workspace step.
  await expect(page.getByTestId("session-cost-line")).toHaveCount(0);
  await expect(page.getByText("Nothing is spent while it waits.")).toHaveCount(1);
  await expect(page.getByText(/Setting up the workspace/u)).toHaveCount(0);
  // The timeline says it was queued, never that it started.
  await expect(page.getByText("Queued. Starts when a place frees up.")).toBeVisible();
  await expect(page.getByText(/Task started|Now at/u)).toHaveCount(0);
  // Plan, Changes and Checks have nothing yet, like the pull request.
  for (const name of ["Plan", "Changes", "Proof", "Pull request"]) await expect(page.locator("[data-rail-item]", { hasText: name }).first()).toHaveAttribute("data-unserved", "");
  await shot(page, "4-task-page-queued");
  // The Work list says Queued with the time it queued, has its own tab, and the Running tab does not hold them.
  const work = new WorkPage(page);
  await work.open();
  const rows = work.rows.filter({ hasText: "Queued: starts when one of your tasks finishes" });
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText(/Queued \d{2}:\d{2}/u);
  await expect(rows.first()).not.toContainText(/\b0 s\b/u);
  await expect(page.getByRole("button", { name: /^Waiting to start · 2$/u })).toBeVisible();
  await page.getByRole("button", { name: /^Waiting to start/u }).click();
  await expect(work.rows).toHaveCount(2);
  await shot(page, "5-work-list-waiting-tab");
  await page.getByRole("button", { name: /^Running/u }).click();
  await expect(work.rows.filter({ hasText: "Queued: starts" })).toHaveCount(0);
  // Cancelling the first moves the second up.
  await new ProjectPage(page).open(PROJECT);
  await page.getByTestId("tasks-waiting").getByTestId("queued-cancel").first().click();
  await expect(page.getByTestId("tasks-waiting").locator("article")).toHaveCount(1);
  await expect(page.getByTestId("tasks-waiting").locator("article").first()).toContainText("1st in line");
  await shot(page, "6-project-tasks-after-cancel");
});

test("the project page lists what is running and what is waiting as two groups, side by side where there is room", async ({ page }) => {
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(`Speed up the export ${stamp()}`);
  await queue(page, `Fix the refund rounding ${stamp()}`);
  await queue(page, `Retry failed refunds ${stamp()}`);
  const running = page.getByTestId("tasks-running"), waiting = page.getByTestId("tasks-waiting");
  await expect(running.getByRole("heading", { name: "Running" })).toBeVisible();
  await expect(running.locator("article").first()).toBeVisible();
  await expect(waiting.locator("article")).toHaveCount(2);
  // Two to a row where there is room: the two waiting cards share a row.
  const boxes = await waiting.locator("article").evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().top));
  expect(boxes[0]).toBe(boxes[1]);
  // The running card offers Stop alone and says its cost is on its way; the checklist does not ask for a first task when one is running or waiting.
  const runningCard = running.locator("article").first();
  await expect(runningCard.getByRole("button", { name: "Stop" })).toBeVisible();
  await expect(runningCard.getByRole("button", { name: "Close task" })).toHaveCount(0);
  await expect(runningCard).toContainText("Cost so far: updating");
  await expect(runningCard).not.toContainText("Cost unavailable");
  await expect(page.getByTestId("checklist-start-task")).toHaveCount(0);
  // With the first task done and only the optional invite left, nothing is owed, so the checklist leaves the page (as it does once Code has started a task).
  await expect(page.getByTestId("project-checklist")).toHaveCount(0);
  // And with nothing in the right-hand column the start box and Your tasks fill the page's width (the waiting cards still sit two to a row).
  const width = (id: string) => page.getByTestId(id).evaluate((node) => node.getBoundingClientRect().width);
  expect(await width("tasks-waiting")).toBeGreaterThan(700);
  await shot(page, "11-project-running-and-waiting");
});

test("a full line says so in a neutral notice with the real number and lists every waiting task to cancel", async ({ page }) => {
  for (let n = 1; n <= 5; n += 1) await queue(page, `Waiting task ${String(n)} ${stamp()}`);
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill(`[queue] One too many ${stamp()}`);
  await project.start.click();
  const notice = project.startError;
  await expect(notice).toHaveText("You already have 5 tasks waiting to start, the most allowed. Cancel one to queue this task.");
  // A neutral notice, not an alert.
  await expect(notice).toHaveAttribute("role", "status");
  const list = page.getByRole("list", { name: "Your waiting tasks" });
  await expect(list.locator("li")).toHaveCount(5);
  await expect(list.getByRole("button", { name: "Cancel" })).toHaveCount(5);
  await expect(list.getByRole("button", { name: "Close" })).toHaveCount(0);
  await shot(page, "7-start-box-line-full");
  await list.getByRole("button", { name: "Cancel" }).first().click();
  await expect(notice).toBeHidden();
});

test("a task stopped at the re-check says why, that nothing was spent, and Start again fills the start box", async ({ page }) => {
  const project = new ProjectPage(page);
  const title = `Add audit logging ${stamp()}`;
  await project.open(PROJECT);
  await project.text.fill(`[queue-stopped] ${title}`);
  await project.start.click();
  const stopped = page.getByTestId("task-queue-stopped");
  await expect(stopped).toContainText("Didn't start: the project's limit is now $0.50 per task, below the $0.72 estimate you queued with");
  await expect(stopped).toContainText("Nothing was spent.");
  await expect(page.getByTestId("session-status")).toContainText("Didn't start");
  await expect(page.getByText("See the changes, proof and pull request")).toHaveCount(0);
  await expect(page.getByText(/Task started|Now at/u)).toHaveCount(0);
  await expect(page.getByText("Queued. Starts when a place frees up.")).toBeVisible();
  await expect(page.getByText(/^Didn't start: the project's limit is now/u).first()).toBeVisible();
  await expect(stopped).toContainText("A project admin, or a company owner or admin, can raise the limit in Settings.");
  await expect(page.getByTestId("queue-settings-link")).toBeVisible();
  for (const name of ["Plan", "Changes", "Proof", "Pull request"]) await expect(page.locator("[data-rail-item]", { hasText: name }).first()).toHaveAttribute("data-unserved", "");
  await shot(page, "8-task-page-did-not-start");
  await page.getByTestId("queue-start-again").click();
  await expect(project.text).toHaveValue(title);
  await shot(page, "9-start-again-box-filled");
});

test.describe("dark", () => {
  test.use({ colorScheme: "dark" });
  test("the queued start box in the dark theme", async ({ page }) => {
    await queue(page, `Dark theme task ${stamp()}`);
    await expect(page.getByTestId("tasks-waiting")).toBeVisible();
    await shot(page, "10-start-box-queued-dark");
  });
});
