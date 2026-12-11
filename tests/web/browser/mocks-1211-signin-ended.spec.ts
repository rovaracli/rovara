// MOCKS 12-11 frame 05 (Triage #7), in a real browser: the sign-in ends while a page is open. A bar above the whole app says so; the page stays readable; the actions lock with their reason; a page that
// shows money also gets a blocking dialog; the tab says "Signed out". With MOCKS_SHOTS_DIR set the screens are kept as f05-sign-in-ended.png (1440), f05-sign-in-ended-phone.png (390) and the money page's dialog.
import { createHash } from "node:crypto";
import { expect, test } from "./fixtures.js";
import { FAKE_CODE_URL, ROUTES } from "./pages/index.js";
import { mockShot } from "./pages/mocks-shot.js";
import { VIEWS } from "../support/task-view-fixtures.js";
import type { Page, Route } from "@playwright/test";

const TASK = "44444444-4444-4444-8444-444444444444"; // the fake Code's task waiting to merge
const SESSION = `ses_${createHash("sha256").update(`task-session\n${TASK}`, "utf8").digest("hex").slice(0, 20)}`;

/** From now on every read answers "sign in again", and the page is asked to read (the way a tab that comes back to the front does). */
async function endSignIn(page: Page): Promise<void> {
  // The task's own reads, its decision card and the shell's nav read are left alone, so the page stays as it was and readable; every other read is refused.
  const refuse = (route: Route) => [SESSION, TASK, "/v1/web/nav", "/v1/web/sessions", "/v1/web/decisions", "/v1/web/me"].some(part => route.request().url().includes(part)) ? route.fallback() : route.fulfill({ status: 401, json: { error: { code: "AUTH_REQUIRED", message: "Sign in to continue." } } });
  await page.route("**/v1/web/**", refuse);
  await page.route("**/v1/app/**", refuse);
  // The reads are fresh for 15 seconds: the clock moves past that, then the page is brought back to the front.
  await page.clock.fastForward(20_000);
  await page.evaluate(() => { document.dispatchEvent(new Event("visibilitychange"));window.dispatchEvent(new Event("focus")); });
}

test.afterAll(async ({ request }) => { await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: null } }); });

test("the task page: a bar above the app, the actions locked, reading open", async ({ page, request }) => {
  await page.clock.install();
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: VIEWS["plan-approval"] } });
  await page.goto(`/app/sessions/${SESSION}`);
  await expect(page.getByTestId("task-view-status")).toBeVisible();
  await expect(page.getByTestId("session-ended-bar")).toHaveCount(0);
  await endSignIn(page);
  const bar = page.getByTestId("session-ended-bar");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("Your sign-in ended. This page stopped updating at");
  await expect(bar).toContainText("Anything you typed is kept.");
  await expect(page).toHaveTitle(/^Signed out/u);
  // The bar is the top of the page, above the sidebar.
  const box = await bar.boundingBox();
  expect(box?.y).toBe(0);
  expect((await page.getByRole("navigation", { name: "Workspace" }).boundingBox())?.y ?? 0).toBeGreaterThanOrEqual((box?.height ?? 0) - 1);
  // Reading stays open; a decision does not.
  await expect(page.getByTestId("task-view")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const approve = page.getByRole("button", { name: /Approve/u }).first();
  await expect(approve).toBeDisabled();
  await expect(page.getByRole("button", { name: /Request changes/u })).toBeDisabled();
  await expect(page.getByText("Sign in again to decide.").first()).toBeVisible();
  await mockShot(page, "f05-sign-in-ended");
  await mockShot(page, "f05-sign-in-ended-phone", 390);
});

test("a page that shows money: the bar and a blocking dialog", async ({ page }) => {
  await page.clock.install();
  await page.goto(ROUTES.admin.spendingLimits);
  await expect(page.getByTestId("limit-tree")).toBeVisible();
  await endSignIn(page);
  const dialog = page.getByRole("dialog", { name: "Your sign-in ended" });
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId("session-ended-bar")).toBeAttached();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await mockShot(page, "f05-sign-in-ended-money-dialog");
});

test("a network drop never shows the bar", async ({ page }) => {
  await page.clock.install();
  await page.goto(ROUTES.home);
  await expect(page.getByTestId("today")).toBeVisible();
  await page.route("**/v1/web/**", (route) => route.abort("connectionrefused"));
  await page.clock.fastForward(20_000);
  await page.evaluate(() => { document.dispatchEvent(new Event("visibilitychange"));window.dispatchEvent(new Event("focus")); });
  await page.waitForTimeout(1500);
  await expect(page.getByTestId("session-ended-bar")).toHaveCount(0);
});
