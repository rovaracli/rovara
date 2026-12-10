import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "./fixtures.js";
import { seedInbox } from "./pages/index.js";

// Batch 1204AD: Inbox dismiss and snooze, hidden for the person only, on the pretend Code (it keeps what each person hid). Screens are kept with UX_SHOTS=<folder>: the screen itself, not the whole page.
async function keep(page: Page, name: string) {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}
const numberIn = (text: string | null) => Number(/(\d+)/.exec(text ?? "")?.[1] ?? Number.NaN);

const DONE_A = "Add a retry to the billing webhook", DONE_B = "Speed up the search index";
// Code's own inbox list holds the rows; only a finished-work notice (kind done) can be hidden. The kinds that still need the person (a plan, a pull request, a limit stop, a failure) have no controls.
const seed = (page: Page, extra: Array<{ taskTitle: string; kind: string }> = []) => seedInbox(page, { off: false, hideOff: false, clear: true, rows: [{ taskTitle: DONE_A, kind: "done", atMs: Date.now() }, { taskTitle: DONE_B, kind: "done", atMs: Date.now() - 1000 }, ...extra.map(row => ({ ...row, atMs: Date.now() - 2000 }))] });
const updateRow = (page: Page, title: string) => page.getByTestId("inbox-row").filter({ hasText: title });

test.beforeEach(async ({ page }) => { await seed(page); });

test("Dismiss takes an update out of the list, the Needs you count never moves, Undo and Restore bring it back, and the Hidden tab says how", async ({ page }) => {
  await page.goto("/app/inbox");
  const needs = page.getByRole("button", { name: /^Needs you · \d+$/u });
  await expect(needs).toBeVisible();
  // The sidebar's one count is Today's (one-plan 7.4); hiding an update never moves it.
  const before = numberIn(await needs.textContent()), badge = page.getByRole("complementary").getByRole("link", { name: /^Today/u });
  await expect(badge).toHaveAccessibleName(/^Today, \d+ needs? you$/u);
  const badgeBefore = await badge.getAttribute("aria-label");
  const target = updateRow(page, DONE_A);
  await expect(target).toBeVisible();
  // Work that waits for the person has no controls: only the two update rows do.
  await expect(page.getByRole("button", { name: "Dismiss", exact: true })).toHaveCount(2);

  // The row menu: three choices with their times.
  await target.getByRole("button", { name: "Snooze", exact: true }).click();
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem", { name: /^Tomorrow\s*9:00 AM$/u })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: /^Next week/u })).toBeVisible();
  await page.waitForTimeout(400); // Mantine fades the menu in; a kept screen waits for it to finish.
  await keep(page, "inbox-snooze-1-row-menu");
  await page.keyboard.press("Escape");

  // Dismiss: the update is gone at once, the count of waiting work does not move, and the toast names it.
  // The row leaves at once (before Code answers), so the spec also waits for the answer: a reload while the write is in flight would drop it.
  const sent = page.waitForResponse(response => response.url().includes("/inbox/hide") && response.request().method() === "POST");
  await target.getByRole("button", { name: "Dismiss", exact: true }).click();
  await expect(target).toHaveCount(0);
  await sent;
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before)}$`, "u"));
  await expect(badge).toHaveAttribute("aria-label", badgeBefore ?? "");
  const toast = page.getByTestId("hide-toast");
  await expect(toast).toContainText("Dismissed");
  await expect(toast).toContainText("Hidden for you only. The task and pull request don't change.");
  await keep(page, "inbox-snooze-2-toast");
  // It stays hidden after a reload (Code kept it, and the id Code gave the row was the one hidden), and the Hidden tab lists it with a Restore.
  await page.reload();
  await expect(updateRow(page, DONE_B)).toBeVisible();
  await expect(target).toHaveCount(0);
  await page.getByRole("button", { name: /^Hidden · 1$/u }).click();
  const row = page.getByTestId("hidden-row");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(DONE_A);
  await expect(row).toContainText("Dismissed");
  await keep(page, "inbox-snooze-3-hidden-tab");
  await row.getByRole("button", { name: /^Restore: / }).click();
  await expect(page.getByTestId("hidden-row")).toHaveCount(0);
  await expect(target).toBeVisible();
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before)}$`, "u"));
});

test("Snooze and Undo; a row that still waits for the person can only be snoozed, a limit stop not at all, and Home's count never moves", async ({ page }) => {
  await seed(page, [{ taskTitle: "Fix the README typo", kind: "needs_you" }, { taskTitle: "Upgrade the date library", kind: "paused" }]);
  await page.goto("/app/inbox");
  const needs = page.getByRole("button", { name: /^Needs you · \d+$/u });
  await expect(needs).toBeVisible();
  const before = numberIn(await needs.textContent());
  const waits = updateRow(page, "Fix the README typo");
  await expect(waits).toBeVisible();
  await expect(waits.getByRole("button", { name: "Dismiss", exact: true })).toHaveCount(0);
  await expect(waits.getByRole("button", { name: "Snooze", exact: true })).toHaveCount(1);
  await expect(updateRow(page, "Upgrade the date library").getByRole("button", { name: /^(Dismiss|Snooze)$/u })).toHaveCount(0);
  // G1205: the same task's row in the "Needs you" list offers Snooze too (never Dismiss), and says so once it is snoozed.
  const listed = page.getByTestId("inbox-attention").getByRole("row").filter({ hasText: "Fix the README typo" });
  await expect(listed.getByRole("button", { name: "Snooze", exact: true })).toHaveCount(1);
  await expect(listed.getByRole("button", { name: "Dismiss", exact: true })).toHaveCount(0);
  // Snoozing the row that still waits hides its notice only: the count of waiting work stays, and the Hidden tab says it still waits.
  await waits.getByRole("button", { name: "Snooze", exact: true }).click();
  await page.getByRole("menuitem", { name: /^Tomorrow/u }).click();
  await expect(waits).toHaveCount(0);
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before)}$`, "u"));
  await expect(listed.getByTestId("attention-snoozed")).toHaveText("Snoozed until Tomorrow 9:00 AM");
  await page.getByRole("button", { name: /^Hidden · 1$/u }).click();
  await expect(page.getByTestId("hidden-row")).toContainText(/Snoozed until Tomorrow 9:00 AM\. It still waits for you/u);
  await page.getByRole("button", { name: /^Needs you/u }).click();
  const target = updateRow(page, DONE_A);
  await target.getByRole("button", { name: "Snooze", exact: true }).click();
  await page.getByRole("menuitem", { name: /^Tomorrow/u }).click();
  await expect(page.getByTestId("hide-toast")).toContainText(/Snoozed until Tomorrow 9:00 AM/u);
  await expect(target).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(target).toBeVisible();
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before)}$`, "u"));
});

test("a Code from before hiding shows no Dismiss, no Snooze and no Hidden tab", async ({ page }) => {
  // An older Code ignores view=hidden and answers its ordinary inbox, and an item without `hidden` is how Cloud tells it is not a hidden list.
  await seedInbox(page, { hideOff: true });
  const asked = page.waitForResponse(response => response.url().includes("/v1/web/inbox?view=hidden"));
  await page.goto("/app/inbox");
  // A signed-out visit opens the sign-in page first (auth phase 0); the fixture presses Sign in only while a locator waits, so wait on the screen before the read's answer.
  await expect(page.getByRole("button", { name: /^Needs you · \d+$/u })).toBeVisible();
  expect((await asked).status()).toBe(501);
  await expect(updateRow(page, DONE_A)).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Dismiss|Snooze)$/u })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Hidden/u })).toHaveCount(0);
});
