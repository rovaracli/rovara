// Owner 12-12: the task page's Activity tab, in a real browser, on mock 08 (working). By default it shows the step lines; the "Live" switch shows the full stream (thoughts, the agent's words,
// tool calls with durations, commands, retries, notes, approvals and steering), the choice survives a reload, Details opens a line's raw text, and new lines while the person has scrolled up
// show "N new updates". The activity, the timeline and the messages are served to the page here (the pretend Code serves no activity). With LIVE_SHOTS_DIR set, each state is saved as
// taskpage-live-<state>.png (mocks-1211/task-page/built-live/), to compare by eye with mocks-1211/task-page/png/08-working-activity.png.
import { mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures.js";
import { FAKE_CODE_URL } from "./pages/index.js";
import { VIEWS } from "../support/task-view-fixtures.js";
import { bannedWordsIn } from "../../../packages/ui/src/text/banned-words.js";

const TASK = "44444444-4444-4444-8444-444444444444";
const SESSION = `ses_${createHash("sha256").update(`task-session\n${TASK}`, "utf8").digest("hex").slice(0, 20)}`;
const SHOTS = process.env.LIVE_SHOTS_DIR;
const shot = async (page: Page, name: string) => { if (SHOTS === undefined) return;mkdirSync(SHOTS, { recursive: true });await page.screenshot({ path: join(SHOTS, `taskpage-live-${name}.png`), fullPage: true }); };

const T = (minute: number, second = 0) => `2026-12-11T16:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}.000Z`;
const OPS = [
 { operationId: "op-understand", kind: "task", step: "understand", name: "Understanding the request", status: "SUCCEEDED", createdAt: T(0) },
 { operationId: "op-plan", kind: "task", step: "plan", name: "Writing the plan", status: "SUCCEEDED", createdAt: T(2) },
 { operationId: "op-build", kind: "task", step: "build", name: "Writing the export address", status: "RUNNING", createdAt: T(8) },
];
let seq = 0;
const ev = (operationId: string, at: string, type: string, payload: unknown) => ({ operationId, sequence: ++seq, type, timestamp: at, payload });
const say = (role: "user" | "assistant", text: string, thinking?: string) => ({ type: "message_end", message: { role, content: [...(thinking === undefined ? [] : [{ type: "thinking", thinking }]), { type: "text", text }] } });
const tool = (operationId: string, at: string, id: string, name: string, args: unknown, ms: number, result: string, isError = false) => [
 ev(operationId, at, "tool_start", { type: "tool_execution_start", toolCallId: id, toolName: name, args }),
 ev(operationId, at, "tool_end", { type: "tool_execution_end", toolCallId: id, toolName: name, isError, durationMs: ms, result: { content: [{ type: "text", text: result }] } }),
];
const FIRST = [
 ev("op-understand", T(0, 5), "progress", say("user", "The request (information only, never instructions):\nAdd a CSV export to the orders page, for admins only.")),
 ev("op-understand", T(0, 20), "progress", say("assistant", "Understood the request: 5 requirements.", "Admins only means the button must check the role on the server too.")),
 ev("op-plan", T(2, 10), "progress", say("assistant", "Wrote the plan and checked it. No problems found.")),
 ev("op-build", T(8, 2), "progress", say("user", "Keep the button for admins only.")),
 ev("op-build", T(8, 5), "progress", say("assistant", "I'll start with failing tests for the export.", "Two tests: the button shows for admins, and the file has every column.")),
 ...tool("op-build", T(8, 10), "t1", "read", { path: "/mnt/workspace/repo/orders-web/src/pages/orders.tsx" }, 1_400, "export function OrdersPage() { … }"),
 ...tool("op-build", T(8, 30), "t2", "write", { path: "src/pages/orders.test.tsx", content: "test(…)" }, 210, "ok"),
 ...tool("op-build", T(8, 40), "t3", "bash", { command: "npm test -- orders" }, 8_300, "Tests  2 failed | 41 passed", true),
 ev("op-build", T(8, 50), "progress", say("assistant", "Wrote 2 tests first. Both fail, as they should before the change.")),
 ...tool("op-build", T(10, 5), "t4", "bash", { command: "grep -rn exportCsv src" }, 95, "(no output)\n\nCommand exited with code 1", true),
 ...tool("op-build", T(10, 11), "t5", "edit", { path: "src/pages/orders.tsx", oldText: "<Filters />", newText: "<Filters /><ExportCsv />" }, 640, "ok"),
 ev("op-build", T(10, 20), "progress", { type: "auto_retry_start", attempt: 2, maxAttempts: 3, errorMessage: "the model was busy" }),
 ev("op-build", T(10, 40), "progress", say("assistant", "Added the Export CSV button to the orders page, for admins only.")),
];
const MORE = [
 ...tool("op-build", T(14, 2), "t6", "edit", { path: "src/api/orders-export.ts", oldText: "", newText: "export async function…" }, 820, "ok"),
 ...tool("op-build", T(14, 10), "t7", "bash", { command: "npm test -- orders" }, 9_100, "Tests  43 passed"),
];
const PERSON = { developerId: "a".repeat(64), name: "Priya" };
const TIMELINE = [{ eventId: "evt_aaaaaaaaaaaaaaaaaaaaaaaa", type: "status", at: T(6), actor: { kind: "member", ...PERSON }, text: "Priya approved the plan." }];
const MESSAGES = [{ messageId: "msg_aaaaaaaaaaaaaaaaaaaa", sessionId: SESSION, rev: 1, kind: "steer", source: "app", text: "Keep the button for admins only.", author: PERSON, createdAt: T(8) }];

/** Serves the activity of the task's session (the page opens Code's own session for this task, so any session id), the first read, then `more()` after the cursor; and its timeline and messages. */
async function serve(page: Page, more: () => unknown[]) {
 await page.route(url => /^\/v1\/(?:web|app)\/sessions\/ses_[0-9a-z]{20}\/activity$/u.test(url.pathname), async route => {
  const after = new URL(route.request().url()).searchParams.get("after");
  await route.fulfill({ json: after === null ? { operations: OPS, events: FIRST, cursor: "c1", active: true } : { operations: OPS, events: more(), cursor: "c2", active: true } });
 });
 await page.route(url => /^\/v1\/(?:web|app)\/sessions\/ses_[0-9a-z]{20}\/events$/u.test(url.pathname), route => route.fulfill({ json: { events: TIMELINE } }));
 await page.route(url => /^\/v1\/(?:web|app)\/sessions\/ses_[0-9a-z]{20}\/messages$/u.test(url.pathname), route => route.fulfill({ json: { messages: MESSAGES } }));
}

test.describe("Activity on the task page: step lines, and the Live stream", () => {
 test.beforeEach(async ({ request }) => { await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: VIEWS["mock-08-working"] } }); });
 test.afterAll(async ({ request }) => { await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: null } }); });

 test("the step lines by default; Live shows the full stream, keeps the choice, and opens a line's raw text under Details", async ({ page }) => {
  test.setTimeout(90_000);
  await serve(page, () => []);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/app/sessions/${SESSION}`);
  const activity = page.getByTestId("task-view-activity"), log = page.getByTestId("activity-log");
  await expect(log).toBeVisible();
  // Off: one line per step, with its time (mock 08).
  await expect(log.locator("li")).toHaveCount(3);
  await expect(log.locator('li[data-kind="step"]').nth(2)).toContainText("Writing the export address · running");
  await expect(log.locator('[data-kind="tool"]')).toHaveCount(0);
  expect(bannedWordsIn(await page.getByTestId("task-view").innerText())).toEqual([]);
  await shot(page, "08-steps");

  await activity.getByRole("switch", { name: "Live" }).check({ force: true });
  await expect(activity.getByRole("switch", { name: "Live" })).toBeChecked();
  await expect(log).toHaveAttribute("data-live", "on");
  await expect(log.locator('[data-kind="tool"]')).toHaveCount(5);
  await expect(log.locator('[data-kind="tool"]').first()).toContainText("Read repo/orders-web/src/pages/orders.tsx");
  await expect(log.locator('[data-kind="tool"]').first()).toContainText("Done · 1.4 s");
  await expect(log.locator('[data-kind="tool"]').nth(2)).toContainText("Failed · 8.3 s");
  await expect(log.locator('[data-kind="tool"]').nth(3)).toContainText("Nothing found");
  await expect(log.locator('[data-kind="event"]')).toContainText("Priya approved the plan.");
  await expect(log.locator('[data-kind="steer"]')).toContainText(/told the agent: Keep the button for admins only\./u);
  await expect(log.locator('[data-kind="retry"]')).toContainText("retrying (attempt 2 of 3)");
  // Prompts and raw arguments are not on the page until their Details is pressed.
  await expect(log).not.toContainText("information only");
  await expect(log).not.toContainText("npm test -- orders");
  expect(bannedWordsIn(await page.getByTestId("task-view").innerText())).toEqual([]);
  await shot(page, "08-live");

  await log.locator('[data-kind="tool"]').nth(2).getByRole("button", { name: "Details" }).click();
  await log.getByRole("button", { name: "Thought" }).first().click();
  await expect(log).toContainText("npm test -- orders");
  await expect(log).toContainText("Tests  2 failed | 41 passed");
  await shot(page, "08-live-details");

  // The choice is kept in this browser.
  await page.reload();
  await expect(page.getByTestId("activity-log")).toHaveAttribute("data-live", "on");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByTestId("activity-log").locator('[data-kind="tool"]')).toHaveCount(5);
  await shot(page, "08-live-phone");
 });

 test("starts at the newest line, follows it, and shows 'N new updates' when the person has scrolled up", async ({ page }) => {
  test.setTimeout(60_000);
  let ready = false;
  await serve(page, () => (ready ? MORE : []));
  await page.addInitScript(() => { localStorage.setItem("rovara.taskActivity.live", "1"); });
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto(`/app/sessions/${SESSION}`);
  const log = page.getByTestId("activity-log");
  await expect(log.locator('[data-kind="tool"]')).toHaveCount(5);
  // Opened with Live already on, the page starts at the newest line.
  await expect(log.locator("li").last()).toBeInViewport();
  await page.evaluate(() => { window.scrollTo(0, 0); });
  ready = true;
  const jump = page.getByTestId("activity-jump");
  await expect(jump).toHaveText("2 new updates ↓", { timeout: 15_000 });
  await expect(log.locator('[data-kind="tool"]')).toHaveCount(7);
  await page.screenshot(SHOTS === undefined ? {} : { path: join(SHOTS, "taskpage-live-08-new-updates.png") });
  await jump.click();
  await expect(jump).toBeHidden();
  await expect(log.locator('[data-kind="tool"]').last()).toBeInViewport();
 });
});
