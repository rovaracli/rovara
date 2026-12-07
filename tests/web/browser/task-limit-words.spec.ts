import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { quoteFixture } from "../support/start-preview-fixture.js";
import { PROJECT, ProjectPage, SessionPage } from "./pages/index.js";

// LIMIT-001 in the browser, on the pretend Code: a project's per-task limit below the task's estimate is said before Start (and Start is "Start anyway"), and a task a spending limit stopped reads
// "Stopped: spending limit". Set TASK_LIMIT_SHOTS to a folder to save light and dark screenshots of both there.
const av = <T>(value: T) => ({ state: "available", value });
const SHOTS = process.env["TASK_LIMIT_SHOTS"];
/** Saves `<name>-light.png` and `<name>-dark.png`, then puts the page back in light. */
async function shot(page: Page, name: string): Promise<void> {
  if (SHOTS === undefined) return;
  mkdirSync(SHOTS, { recursive: true });
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.screenshot({ path: resolve(SHOTS, `${name}-${colorScheme}.png`), fullPage: false });
  }
  await page.emulateMedia({ colorScheme: "light" });
}
const money = (spent: number, limit: number) => ({
  version: 1, taskId: "11111111-1111-4111-8111-111111111111", currency: "USD", revision: 9, asOf: "2026-12-03T14:50:00.000Z", state: "current", finality: "final", terminal: true,
  spentMicros: av(spent), finalMicros: av(spent), estimatedMicros: av(0), heldMicros: av(0), unpricedCalls: av(0), awaitingUsageCalls: av(0), awaitingUsageMicros: av(0),
  payer: av({ kind: "member", id: "p1", name: "Priya" }), allocations: [],
  coverage: { expectedCalls: av(1), finalCalls: 1, estimatedCalls: 0, awaitingUsageCalls: 0, incompatibleCurrencyCalls: 0 },
  stop: { taskMaximumMicros: av(limit), nextCallAvailableMicros: av(0), limits: [], coverage: "complete", bindingScope: av("project_task") },
});

test("the start box warns that the project's per-task limit is below the estimate, and Start becomes 'Start anyway'", async ({ page }) => {
  await page.route("**/v1/web/projects/*/start-preview", async (route) => {
    const body = route.request().postDataJSON() as { quoteVersion?: number };
    if (body.quoteVersion !== 2) return route.continue();
    const raw = quoteFixture();
    for (const option of raw.options) Object.assign(option, {
      firstBindingLimit: av({ scope: "project_task", appliesAt: "start", requiredMicros: av(1_000_000), availableMicros: 1_000_000, blocked: false, reason: "tightest_known" }),
      limits: [{ scope: "project_task", maximumMicros: av(1_000_000), availableMicros: av(1_000_000), heldMicros: av(0), resetAt: { state: "unavailable", reason: "not_measured" } }],
    });
    return route.fulfill({ json: { ...raw, project: PROJECT, asOf: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } });
  });
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill("Rewrite the billing module");
  const warning = page.getByTestId("start-limit-warning");
  await expect(warning).toContainText("This project's per-task limit is $1.00, below this task's estimate (up to $3.00). The task will likely stop early.");
  await expect(warning).toContainText("A project admin, or a company owner or admin, can raise it in Settings.");
  await expect(warning.getByRole("link", { name: "Settings" })).toHaveAttribute("href", new RegExp(`/projects/${PROJECT}\\?tab=settings$`, "u"));
  await expect(project.start).toHaveText("Start anyway");
  await expect(page.getByText("Fits the budget")).toHaveCount(0);
  await shot(page, "task-limit-start-warning");
});

test("a task a spending limit stopped says 'Stopped: spending limit' in its header, not 'Cancelled'", async ({ page }) => {
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(`Hit the limit ${String(Date.now())}`);
  await page.waitForURL(SessionPage.SHARE_ADDRESS);
  await page.route("**/v1/web/sessions/*", async (route) => {
    if (route.request().method() !== "GET" || new URL(route.request().url()).pathname.split("/").length > 5) return route.fallback();
    const response = await route.fetch();
    const json = await response.json() as { session?: Record<string, unknown> } & Record<string, unknown>;
    const session = (json.session ?? json);
    session["status"] = "stopped";
    session["stoppedBy"] = "limit";
    session["money"] = money(20_000, 10_000);
    const task = (session["body"] as { task?: Record<string, unknown> } | undefined)?.task;
    if (task !== undefined) {
      task["status"] = "CANCELLED";
      for (const key of ["changedFiles", "pullRequests"]) task[key] = [];
      for (const key of ["verificationReport", "proofTable", "evidence", "testing", "planContent"]) delete task[key];
    }
    return route.fulfill({ response, json: json.session === undefined ? session : { ...json, session } });
  });
  await page.reload();
  const header = page.getByTestId("session-header");
  await expect(header).toContainText("Stopped: spending limit");
  await expect(header).not.toContainText("Cancelled");
  const notice = page.getByTestId("task-ended-notice");
  await expect(page.getByTestId("task-limit-reason")).toHaveText("Stopped at this task's spending limit. It spent about $0.02 of its $0.01 limit and stopped before making any changes.");
  await expect(notice).toContainText("Start a new task to go on. A project admin, or a company owner or admin, can change the limit new tasks start with in Settings.");
  await expect(notice.getByRole("button", { name: "Start again" })).toBeVisible();
  await expect(notice).not.toContainText("didn't say why");
  await expect(page.getByText("This task was stopped.")).toHaveCount(0);
  await expect(page.getByTestId("session-stream-log")).not.toContainText("UNDERSTAND");
  await shot(page, "task-limit-stopped-header");
});
