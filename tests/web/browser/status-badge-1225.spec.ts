// 12-25: the status badge ("Needs you", "Working", ...) shows its words whole in the Tasks list and on the task page, at 1280, 1024 and 390 px wide, in light and dark: the title gives way, never the badge.
// The pretend Code sends no task view on a list row, so the list answer is given one here (the task page's own fixtures). With STATUS_BADGE_SHOTS_DIR set, each picture is saved as <screen>-<width>-<scheme>.png.
import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures.js";
import { FAKE_CODE_URL, WorkPage } from "./pages/index.js";
import { VIEWS } from "../support/task-view-fixtures.js";

const TASK = "44444444-4444-4444-8444-444444444444"; // the fake Code's task waiting to merge
const SESSION = `ses_${createHash("sha256").update(`task-session\n${TASK}`, "utf8").digest("hex").slice(0, 20)}`;
const SHOTS = process.env["STATUS_BADGE_SHOTS_DIR"];
const WIDTHS = [1280, 1024, 390] as const;
const SCHEMES = ["light", "dark"] as const;
const LONG_TITLE = "Make the weekly orders export keep working when a customer has more than ten thousand rows and a very long company name that needs room";
// One view for each word the badge says, cycled over the rows the pretend Code lists.
const LIST_VIEWS = ["plan-approval", "working", "waiting-on-someone", "mock-09-stopped", "done-merged", "queued"] as const;

/** Whether the badge's words are all in view: nothing is cut inside the badge, the words take their whole width, and the badge itself is not cut by its cell. */
async function wholeWords(badge: Locator): Promise<{ text: string; whole: boolean; detail: string }> {
 return badge.evaluate(element => {
  const text = (element.textContent ?? "").trim();
  const label = [...element.children].find(child => (child.textContent ?? "").trim() === text && child.children.length === 0) as HTMLElement | undefined;
  if (label === undefined) return { text, whole: false, detail: "no label element" };
  const range = document.createRange();
  range.selectNodeContents(label);
  const wanted = range.getBoundingClientRect().width, shown = label.getBoundingClientRect().width;
  const badgeBox = element.getBoundingClientRect(), labelBox = label.getBoundingClientRect();
  const cell = element.closest("td, header");
  const cellBox = cell?.getBoundingClientRect();
  const detail = `label ${shown.toFixed(1)} of ${wanted.toFixed(1)} px, scroll ${String(label.scrollWidth)}/${String(label.clientWidth)}, badge ${badgeBox.width.toFixed(1)} px`;
  const cut = label.scrollWidth > label.clientWidth + 0.5 || shown < wanted - 0.5 || labelBox.right > badgeBox.right + 0.5 || (cellBox !== undefined && badgeBox.right > cellBox.right + 0.5);
  return { text, whole: !cut, detail };
 });
}

test.describe("the status badge is never cut", () => {
 test.afterAll(async ({ request }) => { await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: null } }); });

 async function giveRowsViews(page: Page) {
  await page.route(/\/v1\/web\/sessions(?:\?.*)?$/u, async route => {
   const response = await route.fetch();
   const body = await response.json() as { tasks?: Array<Record<string, unknown>> };
   (body.tasks ?? []).forEach((task, index) => { const name = LIST_VIEWS[index % LIST_VIEWS.length]!;task["view"] = { ...VIEWS[name], id: task["taskId"], title: task["title"] }; });
   await route.fulfill({ response, json: body });
  });
 }
 const shot = async (page: Page, name: string, width: number, scheme: string) => { if (SHOTS === undefined) return;mkdirSync(SHOTS, { recursive: true });await page.screenshot({ path: join(SHOTS, `${name}-${String(width)}-${scheme}.png`), fullPage: true }); };

 for (const scheme of SCHEMES) for (const width of WIDTHS) {
  test(`Tasks list, ${String(width)} px, ${scheme}`, async ({ page }) => {
   await page.emulateMedia({ colorScheme: scheme });
   await page.setViewportSize({ width, height: 900 });
   await giveRowsViews(page);
   const work = new WorkPage(page);
   await work.open();
   await work.expectLoaded();
   const badges = work.list.getByTestId("task-status-word");
   await expect(badges.first()).toBeVisible();
   await page.waitForLoadState("networkidle");
   await shot(page, "tasks-list", width, scheme);
   const cut: string[] = [];
   for (let index = 0; index < await badges.count(); index += 1) { const result = await wholeWords(badges.nth(index));if (!result.whole) cut.push(`${result.text}: ${result.detail}`); }
   expect(await badges.count()).toBeGreaterThan(2);
   expect(cut).toEqual([]);
  });

  test(`Task page with a long title, ${String(width)} px, ${scheme}`, async ({ page }) => {
   await page.emulateMedia({ colorScheme: scheme });
   await page.setViewportSize({ width, height: 900 });
   const cut: string[] = [];
   for (const name of ["plan-approval", "working", "waiting-on-someone", "done-merged", "mock-09-stopped"] as const) {
    await page.request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: { ...VIEWS[name], title: LONG_TITLE } } });
    await page.goto(`/app/sessions/${SESSION}`);
    const status = page.getByTestId("task-view-status");
    await expect(status).toBeVisible();
    await page.waitForLoadState("networkidle");
    if (name === "plan-approval" || name === "mock-09-stopped") await shot(page, `task-page-${name}`, width, scheme);
    const result = await wholeWords(status);
    if (!result.whole) cut.push(`${name} "${result.text}": ${result.detail}`);
   }
   expect(cut).toEqual([]);
  });
 }
});
