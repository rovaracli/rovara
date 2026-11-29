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

test("Start opens the session's live stream in a new tab, and the project page says where it went", async ({ page }) => {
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
  expect(await violations(tab)).toEqual([]);
  await tab.emulateMedia({ colorScheme: "dark" });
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

test("the stream fits a phone-width screen without sideways scrolling", async ({ page }) => {
  const title = `Narrow stream ${String(Date.now())}`;
  await page.setViewportSize({ width: 390, height: 844 });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(title);
  await expect(page.getByTestId("session-stream")).toBeVisible();
  await expect(page.getByTestId("session-title")).toHaveText(title);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("the agent's questions wait in the dock as tabs: pick, move on, review and send", async ({ page }) => {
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
  await dock.getByRole("radio", { name: /refunds/u }).click();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("1");
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await dock.getByLabel("Your answer").fill("Nothing else");
  await dock.getByRole("button", { name: "Review" }).click();
  expect(await violations(page)).toEqual([]);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await violations(page)).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await tabs.first().click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("the session page's right-hand list shows the task's real plan, changes, checks, pull request, activity and people, with no raw JSON on the page", async ({ page }, info) => {
  const title = `Rail panels ${String(Date.now())}`;
  const op = { operationId: "op-1", kind: "task", step: "build", status: "RUNNING", createdAt: "2026-11-27T10:00:30.000Z" };
  const step = (sequence: number, type: string, payload: unknown) => ({ operationId: "op-1", sequence, type, timestamp: `2026-11-27T10:0${String(sequence)}:30.000Z`, payload });
  const activity = { operations: [op], active: true, events: [
    step(1, "tool_start", { type: "tool_execution_start", toolCallId: "t1", toolName: "edit", args: { path: "repo/seller-intel/README.md", edits: [{ oldText: "old words", newText: "new words" }] } }),
    step(2, "tool_end", { type: "tool_execution_end", toolCallId: "t1", toolName: "edit", result: "Edited the file" }),
    step(3, "tool_start", { type: "tool_execution_start", toolCallId: "t2", toolName: "edit", args: { path: "README.md", edits: [{ oldText: "a", newText: "b" }] } }),
    step(4, "tool_end", { type: "tool_execution_end", toolCallId: "t2", toolName: "edit", result: "Edited the file" }),
    step(5, "tool_start", { type: "tool_execution_start", toolCallId: "t3", toolName: "submit_plan_check", args: { points: [{ claim: "readme", ok: true }] } }),
    step(6, "tool_end", { type: "tool_execution_end", toolCallId: "t3", toolName: "submit_plan_check", result: "{\"accepted\":true}" }),
  ] };
  // The pretend Code's session read of a task carries no plan, proof or changed files (as Code's does not); the plan, the checks and the activity are its own routes.
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue();return; }
    const response = await route.fetch(), body = await response.json() as { session: { body: { kind: string; task: { pullRequests?: unknown[] } } } };
    body.session.body.task.pullRequests = [{ repository: "acme/seller-intel", number: 3, url: "https://github.com/acme/seller-intel/pull/3", state: "open" }];
    await route.fulfill({ response, json: body });
  });
  await page.route(/\/tasks\/[^/]+\/documents\/plan$/u, (route) => route.fulfill({ json: { version: 1, approved: true, summary: { headline: "Add the seller intel summary", checks: [] }, requirements: [{ id: "R1", title: "Explain the summary", criteria: [{ id: "R1.1", when: "a seller opens the README", then: "the summary is described", taskIds: [] }] }], tasks: [{ id: "T1", title: "Edit the README", status: "done", criterionIds: ["R1.1"] }] } }));
  await page.route(/\/tasks\/[^/]+\/evidence$/u, (route) => route.fulfill({ json: { items: [{ id: "c1", sha256: "a".repeat(64), title: "Unit tests", kind: "test_report", verdict: "pass", criterionIds: ["R1.1"], stale: false }, { id: "c2", sha256: "b".repeat(64), title: "Plan review", kind: "review", verdict: "pass", criterionIds: [] }] } }));
  await page.route(/\/sessions\/ses_[0-9a-z]{20}\/activity/u, (route) => route.fulfill({ json: activity }));
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(title);
  const stream = page.getByTestId("session-stream");
  await expect(stream).toBeVisible();
  const rail = page.getByRole("complementary", { name: "About this session" });
  const panels: Array<[string, RegExp]> = [["Plan", /Add the seller intel summary/u], ["Changes", /1 file changed/u], ["Checks", /2 recorded results/u], ["Pull request", /acme\/seller-intel #3/u], ["Activity", /Submitted the plan check/u], ["People", /Owner/u]];
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [name, content] of panels) {
      await rail.getByRole("button", { name, exact: true }).click();
      const panel = rail.getByRole("region", { name, exact: true });
      await expect(panel).toContainText(content);
      await expect(panel).not.toContainText("No plan yet");
      await expect(panel).not.toContainText("No changes yet");
      await expect(panel).not.toContainText("No checks");
      // Nothing on the page shows raw JSON until Details is pressed.
      expect(await stream.innerText()).not.toContain("{\"");
      if (name === "Changes") await expect(panel.getByRole("listitem")).toHaveCount(1);
      if (process.env.RAIL_SHOTS_DIR !== undefined) await page.screenshot({ path: `${process.env.RAIL_SHOTS_DIR}/${name.toLowerCase().replace(" ", "-")}-${scheme}.png`, fullPage: true });
    }
  }
  await rail.getByRole("button", { name: "Activity", exact: true }).click();
  await rail.getByRole("region", { name: "Activity", exact: true }).getByRole("button", { name: "Details" }).first().click();
  await expect(rail.getByRole("region", { name: "Activity", exact: true })).toContainText("old words");
  info.annotations.push({ type: "note", description: "raw JSON only after Details" });
});
