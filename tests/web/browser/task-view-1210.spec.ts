// ONE-PLAN 1210 (PLAN.md 7.6, 7.7, 7.12, Appendix C.1 and C.4): the task page drawn from Code's task view, in a real browser, in every state. For each state the pretend Code serves the view
// (POST /__fake/task-view), the page shows the one status word, Code's headline and its action, and no word a person must never see is on the page.
// With TASKPAGE_SHOTS_DIR set, each state is also saved as taskpage-<state>.png (desktop) and the key states at phone width (taskpage-<state>-phone.png): the screen captures for the review.
import { mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { expect, test } from "./fixtures.js";
import { EnvironmentPage, FAKE_CODE_URL, setEnvironment } from "./pages/index.js";
import { VIEWS } from "../support/task-view-fixtures.js";
import { bannedWordsIn } from "../../../packages/ui/src/text/banned-words.js";

const TASK = "44444444-4444-4444-8444-444444444444"; // the fake Code's task waiting to merge
const SESSION = `ses_${createHash("sha256").update(`task-session\n${TASK}`, "utf8").digest("hex").slice(0, 20)}`;
const SHOTS = process.env.TASKPAGE_SHOTS_DIR;
const PHONE = new Set(["ready-to-merge", "stopped-review", "plan-approval", "plan-approval-card", "starting", "mock-01-plan-approval", "mock-02-plan-check-blocking", "mock-05-high-risk", "mock-06-ready-to-merge", "mock-08-working", "mock-09-stopped"]);

/** A page of a pretend orders app, pictured before and after the change, for the before and after pictures (the pretend Code's evidence files are not pictures). */
const ordersPage = (after: boolean) => `<!doctype html><html><body style="margin:0;font:14px system-ui;background:#fff;color:#1d2530">
<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-bottom:1px solid #e3e7ee"><b>Acme orders</b><span style="color:#5b6778">Dana · Admin</span></div>
<div style="padding:20px"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0">Orders</h2>${after ? '<button style="background:#244fc2;color:#fff;border:0;border-radius:6px;padding:8px 14px;font:inherit">Export CSV</button>' : ""}</div>
<table style="width:100%;border-collapse:collapse;margin-top:16px">${["#1042 · Ana Ruiz · $84.00 · Paid", "#1041 · Ben Ode · $12.50 · Paid", "#1040 · Cy Park · $230.10 · Refunded", "#1039 · Di Lowe · $45.00 · Paid", "#1038 · Ed Moss · $9.99 · Cancelled"].map(row => `<tr>${row.split(" · ").map(cell => `<td style="padding:10px 8px;border-bottom:1px solid #eef1f5">${cell}</td>`).join("")}</tr>`).join("")}</table></div></body></html>`;

test.describe("the task page from Code's task view", () => {
 test.afterAll(async ({ request }) => { await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: null } }); });

 test("every state: one status word, Code's headline and action, and no banned word", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const before = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await before.setContent(ordersPage(false));
  const beforePng = await before.screenshot();
  await before.setContent(ordersPage(true));
  const afterPng = await before.screenshot();
  await before.close();
  await page.route("**/tasks/*/evidence/*", async route => { await route.fulfill({ status: 200, contentType: "image/png", body: route.request().url().endsWith("b".repeat(64)) ? afterPng : beforePng }); });
  if (SHOTS !== undefined) mkdirSync(SHOTS, { recursive: true });

  const session = SESSION;
  for (const [name, fixed] of Object.entries(VIEWS)) {
   // The starting task was asked a minute ago by the real clock, so its line is the calm one.
   const view = name === "starting" ? { ...fixed, updatedAt: new Date(Date.now() - 60_000).toISOString() } : fixed;
   await page.request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view } });
   await page.setViewportSize({ width: 1280, height: 900 });
   await page.goto(`/app/sessions/${session}`);
   const status = page.getByTestId("task-view-status");
   await expect(status).toBeVisible();
   // A plan card (Code's `card`) is the action box itself: its title is the heading and "Plan to approve" the small label over it; its approve button reads "Approve and build" on a plan, "Approve" on a design or requirements, and none when the plan check found problems.
   const card = view["card"] as { kind: string; title: string; label: string; problems?: unknown[] } | undefined;
   if (card !== undefined) await expect(page.getByTestId("plan-card-label")).toContainText(card.problems?.length ? "Plan needs changes" : card.label);
   await expect(page.getByTestId("task-view-box").getByRole("heading", { level: 2 })).toHaveText(card !== undefined ? card.title : String(view["headline"]).slice(0, 140));
   const label = card !== undefined ? (view["status"] === "needs_you" && !card.problems?.length ? (card.kind === "plan" ? "Approve and build" : "Approve") : undefined) : (view["stop"] as { action?: { label?: string } } | undefined)?.action?.label ?? (view["action"] as { label?: string } | undefined)?.label;
   if (label !== undefined) await expect(page.getByTestId("task-view-box").getByRole("button", { name: label, exact: true })).toBeVisible();
   if ((view["proof"] as { pictures?: unknown[] }).pictures?.length) await expect(page.getByRole("img", { name: /After the change/u }).first()).toBeVisible();
   expect(bannedWordsIn(await page.getByTestId("task-view").innerText()), name).toEqual([]);
   if (SHOTS !== undefined) {
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: join(SHOTS, `taskpage-${name}.png`), fullPage: true });
    if (name === "ready-to-merge") {
     await page.getByRole("tab", { name: "Proof" }).click();
     await page.getByText("Passed checks (3)").click();
     await page.screenshot({ path: join(SHOTS, "taskpage-ready-to-merge-proof.png"), fullPage: true });
    }
    if (PHONE.has(name)) {
     await page.setViewportSize({ width: 390, height: 844 });
     await page.goto(`/app/sessions/${session}`);
     await expect(status).toBeVisible();
     await page.screenshot({ path: join(SHOTS, `taskpage-${name}-phone.png`), fullPage: true });
    }
   }
  }
 });

 // The mocks' interaction frames (task-page frames 05, 07, 10, 11): the high risk confirm, the picture viewer and the Proof tab, saved when TASKPAGE_SHOTS_DIR is set.
 test("the high risk confirm lists each reason, and the picture viewer opens and closes", async ({ page, browser, request }) => {
  // The page and the Mantine picture viewer draw under the app's CSP and Trusted Types: nothing is refused (a refused style or script shows as a console error).
  const refused: string[] = [];
  page.on("console", message => { if (/Content Security Policy|Trusted Type/iu.test(message.text())) refused.push(message.text()); });
  page.on("pageerror", error => { if (/Trusted Type/iu.test(error.message)) refused.push(error.message); });
  const before = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await before.setContent(ordersPage(false));
  const beforePng = await before.screenshot();
  await before.setContent(ordersPage(true));
  const afterPng = await before.screenshot();
  await before.close();
  await page.route("**/tasks/*/evidence/*", async route => { await route.fulfill({ status: 200, contentType: "image/png", body: route.request().url().endsWith("b".repeat(64)) ? afterPng : beforePng }); });
  if (SHOTS !== undefined) mkdirSync(SHOTS, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  // Frame 05: Code holds the press for a confirm that lists each reason.
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: VIEWS["mock-05-high-risk"] } });
  await page.route("**/actions/plan.approve", async route => {
   await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ pending: { kind: "confirm", words: "This plan is High risk.", digest: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", lines: { title: "This plan is High risk", lines: ["Approving means Rovara may change how customers are charged. Nothing merges without you.", "- It changes how customers are charged.", "- It edits the retry step in the charge code.", "- Its tests cover a double charge, but not a bank decline."], button: "Approve and build", danger: true } } }) });
  });
  await page.goto(`/app/sessions/${SESSION}`);
  await page.getByTestId("task-view-box").getByRole("button", { name: "Approve and build", exact: true }).click();
  const group = page.getByRole("group", { name: "Confirm Approve and build" });
  await expect(group).toBeVisible();
  await expect(group.getByRole("listitem")).toHaveCount(3);
  await expect(group.getByRole("button", { name: "Go back" })).toBeVisible();
  if (SHOTS !== undefined) await page.screenshot({ path: join(SHOTS, "taskpage-mock-05-confirm.png"), fullPage: true });
  await group.getByRole("button", { name: "Go back" }).click();
  await expect(group).toHaveCount(0);
  // Frame 06 and 07: the proof, the pictures large, and the viewer.
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: VIEWS["mock-06-ready-to-merge"] } });
  await page.goto(`/app/sessions/${SESSION}`);
  // A pull request ready to merge shows its proof once, in the card above; the Proof tab is one click away, not open under it (firstTab).
  await expect(page.getByRole("tab", { name: "Proof" })).toHaveAttribute("aria-selected", "false");
  await page.getByRole("tab", { name: "Proof" }).click();
  await expect(page.getByRole("tab", { name: "Proof" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("proof-summary-words")).toBeVisible();
  if (SHOTS !== undefined) await page.screenshot({ path: join(SHOTS, "taskpage-mock-06-proof.png"), fullPage: true });
  await page.getByRole("button", { name: /Open full size/u }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  if (SHOTS !== undefined) await page.screenshot({ path: join(SHOTS, "taskpage-mock-07-viewer.png"), fullPage: true });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(refused).toEqual([]);
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: null } });
 });

 test("a press goes through the one action door", async ({ page, request }) => {
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: VIEWS["stopped-review"] } });
  await page.goto(`/app/sessions/${SESSION}`);
  await expect(page.getByTestId("task-view-status")).toHaveText("Stopped");
  await page.getByRole("button", { name: "Retry review" }).click();
  await expect.poll(async () => ((await (await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: VIEWS["stopped-review"] } })).json()) as { presses: string[] }).presses).toContain("step.retry");
 });

 test("a Code without the view says so with Try again (the earlier task page is deleted)", async ({ page, request }) => {
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: null } });
  await page.goto(`/app/sessions/${SESSION}`);
  await expect(page.getByTestId("task-view-unreadable")).toBeVisible();
  await expect(page.getByTestId("task-view")).toHaveCount(0);
 });
 test("a Get ready run whose machine is still starting says so, not 0 of 3 steps done, and keeps its Stop", async ({ page }) => {
  await setEnvironment(page, {
   repos: [{ repo: "web", state: "not_set_up", words: "Not set up yet." }],
   run: { status: "running", sessionId: "run-boot", taskId: "run-boot", startedAt: new Date(Date.now() - 60_000).toISOString(), todos: [{ id: "scan", label: "Read each repository's own files and CI", state: "todo" }, { id: "install:web", label: "Run the install lines of web", state: "todo" }, { id: "report", label: "Report what is ready", state: "todo" }], repos: [], cost: { aiCents: 0 } },
  });
  await new EnvironmentPage(page).open();
  await expect(page.getByTestId("machine-start")).toContainText("Starting a machine for this work.");
  await expect(page.getByTestId("run-todo-count")).toHaveCount(0);
  await expect(page.getByTestId("run-stop")).toBeVisible();
  if (SHOTS !== undefined) await page.screenshot({ path: join(SHOTS, "taskpage-getready-starting.png"), fullPage: true });
 });
});
