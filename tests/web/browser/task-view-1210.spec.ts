// ONE-PLAN 1210 (PLAN.md 7.6, 7.7, 7.12, Appendix C.1 and C.4): the task page drawn from Code's task view, in a real browser, in every state. For each state the pretend Code serves the view
// (POST /__fake/task-view), the page shows the one status word, Code's headline and its action, and no word a person must never see is on the page.
// With TASKPAGE_SHOTS_DIR set, each state is also saved as taskpage-<state>.png (desktop) and the key states at phone width (taskpage-<state>-phone.png): the screen captures for the review.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "./fixtures.js";
import { FAKE_CODE_URL } from "./pages/index.js";
import { VIEWS } from "../support/task-view-fixtures.js";
import { bannedWordsIn } from "../../../packages/ui/src/text/banned-words.js";

const TASK = "44444444-4444-4444-8444-444444444444"; // the fake Code's task waiting to merge
const SHOTS = process.env.TASKPAGE_SHOTS_DIR;
const PHONE = new Set(["ready-to-merge", "stopped-review", "plan-approval"]);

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
  let picture = 0;
  await page.route("**/v1/web/tasks/**/evidence/**", async route => { picture += 1;await route.fulfill({ status: 200, contentType: "image/png", body: picture % 2 === 1 ? beforePng : afterPng }); });
  if (SHOTS !== undefined) mkdirSync(SHOTS, { recursive: true });

  await page.request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: VIEWS["working"] } });
  await page.goto(`/t/${TASK}`);
  await page.waitForURL(/\/s\/ses_[0-9a-z]{20}/u);
  const session = /\/s\/(ses_[0-9a-z]{20})/u.exec(page.url())![1]!;
  for (const [name, view] of Object.entries(VIEWS)) {
   await page.request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view } });
   picture = 0;
   await page.setViewportSize({ width: 1280, height: 900 });
   await page.goto(`/app/sessions/${session}`);
   const status = page.getByTestId("task-view-status");
   await expect(status).toBeVisible();
   await expect(page.getByTestId("task-view-box").getByRole("heading", { level: 2 })).toHaveText(String(view["headline"]).slice(0, 140));
   const label = (view["stop"] as { action?: { label?: string } } | undefined)?.action?.label ?? (view["action"] as { label?: string } | undefined)?.label;
   if (label !== undefined) await expect(page.getByTestId("task-view-box").getByRole("button", { name: label, exact: true })).toBeVisible();
   if ((view["proof"] as { pictures?: unknown[] }).pictures?.length) await expect(page.getByRole("img", { name: /After the change/u })).toBeVisible();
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

 test("a press goes through the one action door", async ({ page, request }) => {
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: VIEWS["stopped-review"] } });
  await page.goto(`/t/${TASK}`);
  await expect(page.getByTestId("task-view-status")).toHaveText("Stopped");
  await page.getByRole("button", { name: "Retry review" }).click();
  await expect.poll(async () => ((await (await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: VIEWS["stopped-review"] } })).json()) as { presses: string[] }).presses).toContain("step.retry");
 });

 test("a Code without the view keeps the earlier task page", async ({ page, request }) => {
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: null } });
  await page.goto(`/t/${TASK}`);
  await expect(page.getByTestId("session-stream")).toBeVisible();
  await expect(page.getByTestId("task-view")).toHaveCount(0);
 });
});
