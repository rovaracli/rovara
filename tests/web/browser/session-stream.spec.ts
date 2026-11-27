import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { createWorkflowSnapshot } from "@agentx/contracts";
import { PROJECT, ProjectPage, SessionPage } from "./pages/index.js";

// The live session view, on the pretend Code: Start opens the task's session in a new tab, on its stream (the request, then the agent's lines), with the
// dock at the bottom; the project page stays and says where the task went. Details is the full task page. Screenshots go to the test output folder.
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
async function violations(page: Page): Promise<string[]> {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const result = await (window as unknown as { axe: { run(context: string): Promise<{ violations: Array<{ id: string; nodes: Array<{ target: unknown }> }> }> } }).axe.run("main");
    return result.violations.map((violation) => `${violation.id}: ${JSON.stringify(violation.nodes.map((node) => node.target))}`);
  });
}

test("Start opens the session's live stream in a new tab, and the project page says where it went", async ({ page }, testInfo) => {
  const title = `Stream the refund fix ${String(Date.now())}`;
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill(title);
  const opened = page.waitForEvent("popup");
  await project.start.click();
  const tab = await opened;
  await tab.waitForURL(SessionPage.SHARE_ADDRESS);
  const stream = tab.getByTestId("session-stream");
  await expect(stream).toBeVisible();
  await expect(tab.getByTestId("session-title")).toHaveText(title);
  const log = tab.getByRole("log", { name: "What the agent is doing" });
  await expect(log.locator("li[data-kind='request']")).toContainText(title);
  await expect(tab.getByTestId("session-dock")).toBeVisible();
  await tab.screenshot({ path: testInfo.outputPath("session-stream.png"), fullPage: true });
  expect(await violations(tab)).toEqual([]);
  await tab.emulateMedia({ colorScheme: "dark" });
  await tab.screenshot({ path: testInfo.outputPath("session-stream-dark.png"), fullPage: true });
  expect(await violations(tab)).toEqual([]);
  // The project page is still there, ready for the next task, and links to the one that started.
  await expect(page.getByTestId("session-opened-in-tab")).toContainText("Your task is running in a new tab.");
  await expect(project.text).toHaveValue("");
  // Details is the full task page.
  await tab.getByTestId("session-details-link").click();
  await expect(tab.getByTestId("task-page")).toBeVisible();
  await expect(tab).toHaveURL(/\?view=details$/u);
  await tab.close();
});

test("the stream fits a phone-width screen without sideways scrolling", async ({ page }, testInfo) => {
  const title = `Narrow stream ${String(Date.now())}`;
  await page.setViewportSize({ width: 390, height: 844 });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(title);
  await expect(page.getByTestId("session-stream")).toBeVisible();
  await expect(page.getByTestId("session-title")).toHaveText(title);
  await page.screenshot({ path: testInfo.outputPath("session-stream-phone.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("the agent's questions wait in the dock as tabs: pick, move on, review and send", async ({ page }, testInfo) => {
  const title = `Questions in the dock ${String(Date.now())}`;
  // The pretend Code asks no questions: the session read is given a round of them (as Code's Understand step sends it) on its way to the page.
  const questions = [
    { id: "q1", text: "Which table holds the refunds?", options: [{ id: "a", label: "payments" }, { id: "b", label: "refunds" }], recommended: "b" },
    { id: "q2", text: "Should refunds older than a year be migrated too?", options: [{ id: "a", label: "Yes, migrate them" }, { id: "b", label: "No, leave them" }] },
    { id: "q3", text: "Anything else Rovara should know?" },
  ];
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue();return; }
    const response = await route.fetch(), body = await response.json() as { session: { status: string; owner: { developerId: string }; body: { kind: string; task: { taskId: string; workflow?: unknown } } } };
    const task = body.session.body.task;
    task.workflow = { ...createWorkflowSnapshot({ taskId: task.taskId, ownerId: body.session.owner.developerId, now: new Date().toISOString(), definitionVersion: "1.1.0", understand: true }), state: "WAITING", intent: { rounds: 1, pathFrom: "understand", answers: [], assessment: { kind: "questions", restatement: title, questions } } };
    body.session.status = "needs_person";
    await route.fulfill({ response, json: body });
  });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(title);
  const dock = page.getByTestId("session-dock");
  const tabs = dock.getByRole("tab");
  await expect(tabs).toHaveCount(4);
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await page.screenshot({ path: testInfo.outputPath("questions-first.png"), fullPage: true });
  await dock.getByRole("radio", { name: /refunds/u }).click();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("1");
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await dock.getByLabel("Your answer").fill("Nothing else");
  await dock.getByRole("button", { name: "Review" }).click();
  await page.screenshot({ path: testInfo.outputPath("questions-review.png"), fullPage: true });
  expect(await violations(page)).toEqual([]);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await violations(page)).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await tabs.first().click();
  await page.screenshot({ path: testInfo.outputPath("questions-phone.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
