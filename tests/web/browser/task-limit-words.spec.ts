import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { quoteFixture } from "../support/start-preview-fixture.js";
import { PROJECT, ProjectPage, SessionPage } from "./pages/index.js";

// LIMIT-001 in the browser, on the pretend Code: a project's per-task limit below the task's estimate is said before Start (and Start is "Start anyway"), and a task a spending limit stopped reads
// "Stopped: spending limit". Set TASK_LIMIT_SHOTS to a folder to save light-mode screenshots of both there.
const av = <T>(value: T) => ({ state: "available", value });
const SHOTS = process.env["TASK_LIMIT_SHOTS"];
async function shot(page: Page, name: string): Promise<void> {
  if (SHOTS === undefined) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.emulateMedia({ colorScheme: "light" });
  await page.screenshot({ path: resolve(SHOTS, name), fullPage: false });
}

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
  await shot(page, "task-limit-start-warning-light.png");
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
    return route.fulfill({ response, json: json.session === undefined ? session : { ...json, session } });
  });
  await page.reload();
  const header = page.getByTestId("session-header");
  await expect(header).toContainText("Stopped: spending limit");
  await expect(header).not.toContainText("Cancelled");
  await shot(page, "task-limit-stopped-header-light.png");
});
