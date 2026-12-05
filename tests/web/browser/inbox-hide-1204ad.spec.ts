import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seedInbox } from "./pages/index.js";

// Batch 1204AD: Inbox dismiss and snooze, hidden for the person only, on the pretend Code (it keeps what each person hid). Screens are kept with UX_SHOTS=<folder>: the screen itself, not the whole page.
async function keep(page: Page, name: string) {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}
const numberIn = (text: string | null) => Number(/(\d+)/.exec(text ?? "")?.[1] ?? Number.NaN);

test.beforeEach(async ({ page }) => { await seedInbox(page, { off: false, hideOff: false, clear: true }); });

test("Dismiss takes a row out of Needs you and every count, Undo and Restore bring it back, and the Hidden tab says how", async ({ page }) => {
  await page.goto("/app/inbox");
  const needs = page.getByRole("button", { name: /^Needs you · \d+$/u });
  await expect(needs).toBeVisible();
  const dismiss = page.getByRole("button", { name: "Dismiss", exact: true });
  await expect(dismiss.first()).toBeVisible();
  const before = numberIn(await needs.textContent()), badge = page.getByRole("link", { name: /^Home, \d+ waiting/u });
  expect(numberIn(await badge.getAttribute("aria-label"))).toBe(before);
  const first = dismiss.first(), firstRow = page.getByRole("row").filter({ has: first }), title = (await firstRow.locator("strong").first().textContent())!, rowButton = page.locator("button[data-attention-id]").filter({ hasText: title });

  // The row menu: three choices with their times.
  await page.getByRole("button", { name: "Snooze", exact: true }).first().click();
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem", { name: /^Tomorrow\s*9:00 AM$/u })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: /^Next week/u })).toBeVisible();
  await page.waitForTimeout(400); // Mantine fades the menu in; a kept screen waits for it to finish.
  await keep(page, "inbox-snooze-1-row-menu");
  await page.keyboard.press("Escape");

  // Dismiss: the row is gone at once, the counts drop, and the toast names it.
  await first.click();
  await expect(rowButton).toHaveCount(0);
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before - 1)}$`, "u"));
  await expect(page.getByRole("link", { name: new RegExp(`^Home, ${String(before - 1)} waiting`, "u") })).toBeVisible();
  const toast = page.getByTestId("hide-toast");
  await expect(toast).toContainText("Dismissed");
  await expect(toast).toContainText("Hidden for you only. The task and pull request don't change.");
  await keep(page, "inbox-snooze-2-toast");
  // It stays hidden after a reload (Code kept it), and the Hidden tab lists it with a Restore.
  await page.reload();
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before - 1)}$`, "u"));
  await page.getByRole("button", { name: /^Hidden · 1$/u }).click();
  const row = page.getByTestId("hidden-row");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(title);
  await expect(row).toContainText("Dismissed");
  await keep(page, "inbox-snooze-3-hidden-tab");
  await row.getByRole("button", { name: /^Restore: / }).click();
  await expect(page.getByTestId("hidden-row")).toHaveCount(0);
  await page.getByRole("button", { name: /^Needs you/u }).click();
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before)}$`, "u"));
  await expect(rowButton).toBeVisible();
});

test("Snooze, Undo, and the keyboard: E dismisses, S opens the menu", async ({ page }) => {
  await page.goto("/app/inbox");
  const needs = page.getByRole("button", { name: /^Needs you · \d+$/u });
  await expect(needs).toBeVisible();
  const before = numberIn(await needs.textContent());
  await page.getByRole("button", { name: "Snooze", exact: true }).first().click();
  await page.getByRole("menuitem", { name: /^Tomorrow/u }).click();
  await expect(page.getByTestId("hide-toast")).toContainText(/Snoozed until Tomorrow 9:00 AM/u);
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before - 1)}$`, "u"));
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before)}$`, "u"));
  // The first Hidden count agrees after Undo.
  await expect(page.getByRole("button", { name: /^Hidden · 0$/u })).toBeVisible();

  // Keyboard: focus a row, S opens its menu, Escape closes it, E dismisses it.
  const row = page.getByRole("row").filter({ has: page.getByRole("button", { name: "Dismiss", exact: true }) }).first();
  await row.focus();
  await page.keyboard.press("s");
  await expect(page.getByRole("menuitem", { name: /^Later today|^Tomorrow/u }).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await row.focus();
  await page.keyboard.press("e");
  await expect(needs).toHaveText(new RegExp(`^Needs you · ${String(before - 1)}$`, "u"));
  await expect(page.getByRole("button", { name: /^Hidden · 1$/u })).toBeVisible();
});

test("a Code from before hiding shows no Dismiss, no Snooze and no Hidden tab", async ({ page }) => {
  // An older Code that ignores view=hidden answers its ordinary inbox, and an item without `hidden` is how Cloud tells it is not a hidden list.
  await seedInbox(page, { hideOff: true, rows: [{ taskTitle: "Add a retry to the billing webhook", kind: "needs_you", atMs: Date.now() }] });
  const asked = page.waitForResponse(response => response.url().includes("/v1/web/inbox?view=hidden"));
  await page.goto("/app/inbox");
  // Code ignores view=hidden and answers its ordinary inbox: Cloud reads that as "no hidden list" (501), never as a list of hidden items.
  expect((await asked).status()).toBe(501);
  await expect(page.getByRole("button", { name: /^Needs you · \d+$/u })).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Dismiss|Snooze)$/u })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Hidden/u })).toHaveCount(0);
});
