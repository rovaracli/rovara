import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { HowWeWorkPage, PROJECT } from "./pages/index.js";

// How we work (lane 2): what Rovara has learned here (Noticed, Proposed, In use, Skills) and History, under the task pipeline, on the pretend Code
// (project "web": approved, proposed and retired lessons, three skills, and the rules' versions). Reads only, so the other specs' data is left as found.
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
async function violations(page: Page): Promise<string[]> {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run(context: string): Promise<{ violations: { id: string; nodes: { target: unknown }[] }[] }> } };
    return (await axe.run("main")).violations.map(violation => `${violation.id}: ${JSON.stringify(violation.nodes.map(node => node.target))}`);
  });
}

test("the learning band reads left to right and keeps every control: the mode, keep and drop, the folds", async ({ page }) => {
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await expect(hww.learned.getByRole("heading", { level: 2, name: "What Rovara has learned here" })).toBeVisible();
  await expect(hww.learned.locator(".hww-board > .hww-col h3")).toHaveText([/^Noticed/u, /^Proposed/u, /^In use/u, /^Skills/u]);
  await expect(hww.learned.getByRole("group", { name: "Learning" }).getByRole("radio", { name: "Suggest" })).toBeChecked();
  await expect(hww.column("In use")).toContainText("Log request ids with every error");
  await expect(hww.column("Proposed").getByRole("button", { name: /^Keep:/u }).first()).toBeVisible();
  await expect(hww.learned.getByRole("button", { name: "Retired and dropped lessons" })).toBeVisible();
  await expect(hww.learned.getByRole("button", { name: /^Where Rovara learns from/u })).toBeVisible();
  // The decisions sit on the cards and in the column headers, and a banner says what waits; there is no panel of its own above the columns.
  await expect(hww.learned.getByTestId("needs-you")).toBeVisible();
  await expect(hww.learned.getByRole("heading", { name: "Lessons waiting for a decision" })).toHaveCount(0);
  await expect(hww.column("In use").getByRole("button", { name: "Make permanent" })).toBeVisible();
  await expect(hww.column("In use").getByRole("button", { name: /least used: retire\? Review$/u })).toBeVisible();
  await expect(hww.column("Proposed").getByText(/^Draft tasks Rovara wrote/u)).toBeVisible();
  await expect(hww.column("Proposed").getByRole("article")).toHaveCount(3);
  await expect(page.getByRole("main")).not.toContainText(/playbook\.yaml|\.rovara|Read at |Nothing new this week/u);
});

test("at 1280 wide each card ends in a row of at most two lines (Details left, actions right), buttons never touch, nothing is cut off, and no column is stretched", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await expect(hww.column("In use").getByRole("button", { name: "Make permanent" })).toBeVisible();
  const shape = await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".hww-learned .hww-foot-row")].map(row => ({ height: row.getBoundingClientRect().height, scroll: row.scrollWidth - row.clientWidth, detailsFirst: row.firstElementChild?.textContent === "Details" || row.firstElementChild?.tagName === "SPAN" }));
    const columns = [...document.querySelectorAll(".hww-board > .hww-col")].map(col => col.getBoundingClientRect().height);
    const titles = [...document.querySelectorAll(".hww-lc-title")].map(title => title.scrollHeight - title.clientHeight);
    // The smallest space between two neighbours in a row (Details, Make permanent, Retire, Drop, Keep).
    const gaps = [...document.querySelectorAll(".hww-learned .hww-foot-row")].flatMap(row => { const items = [...new Set(row.querySelectorAll("summary, button, .hww-details-toggle"))].filter(item => item.getBoundingClientRect().width > 0).map(item => item.getBoundingClientRect()).sort((a, b) => a.left - b.left); return items.slice(1).map((box, at) => { const before = items[at]!; return Math.abs(box.top - before.top) < 12 ? box.left - before.right : 99; }); });
    return { rows, columns, titles, gaps };
  });
  expect(shape.rows.length).toBeGreaterThan(3);
  for (const row of shape.rows) { expect(row.height).toBeLessThan(70); expect(row.scroll).toBeLessThanOrEqual(0); expect(row.detailsFirst).toBe(true); }
  expect(shape.titles.every(extra => extra <= 0)).toBe(true);
  expect(Math.min(...shape.gaps)).toBeGreaterThanOrEqual(4);
  expect(new Set(shape.columns.map(Math.round)).size).toBeGreaterThan(1);
});

test("the weekly summary of lessons is a control in Settings, under Notifications", async ({ page }) => {
  await page.goto(`/app/projects/${PROJECT}?tab=settings`);
  await expect(page.getByRole("heading", { level: 2, name: "Notifications" })).toBeVisible();
  await expect(page.getByTestId("weekly-summary")).toContainText("Weekly summary in chat");
  await new HowWeWorkPage(page).open(PROJECT);
  await expect(page.getByText("Weekly summary in chat")).toHaveCount(0);
});

test("a skill's card opens its page below the band, and the way back is one link", async ({ page }) => {
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  const skills = hww.column("Skills");
  await expect(skills.getByRole("heading", { level: 4, name: "add-queue-handler" })).toBeVisible();
  await expect(skills).toContainText("In use · version 2");
  await skills.getByRole("link", { name: /^(Open|Read and approve) log-request-ids$/u }).click();
  await expect(page).toHaveURL(/\?tab=how-we-work#skills$/u);
  await expect(page.getByRole("button", { name: "Open log-request-ids" }).or(page.getByRole("heading", { name: "log-request-ids" })).first()).toBeVisible();
  await page.getByRole("link", { name: "Back to what Rovara has learned" }).click();
  await expect(hww.learned).toBeVisible();
});

test("History lists what changed from data Code already serves, and says model changes are not listed yet", async ({ page }) => {
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await expect(hww.history.getByRole("list", { name: "What changed" })).toHaveCount(0);
  await hww.history.getByRole("button", { name: "Show history" }).click();
  const list = hww.history.getByRole("list", { name: "What changed" });
  await expect(list.getByRole("listitem").first()).toBeVisible();
  await expect(list).toContainText("Skill");
  await expect(list).toContainText("add-queue-handler: ");
  await expect(hww.history).toContainText("Changes to AI models are not listed here yet.");
  await hww.history.getByRole("button", { name: "Hide history" }).click();
  await expect(list).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`the learning band, a skill's page and History have no accessibility violations in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const hww = new HowWeWorkPage(page);
    await hww.open(PROJECT);
    await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme);
    await expect(hww.column("In use")).toContainText("Log request ids with every error");
    await expect(hww.column("Skills").getByRole("heading", { level: 4 }).first()).toBeVisible();
    expect(await violations(page), "band").toEqual([]);
    await hww.history.getByRole("button", { name: "Show history" }).click();
    await expect(hww.history.getByRole("list", { name: "What changed" })).toBeVisible();
    expect(await violations(page), "history").toEqual([]);
    await hww.column("Skills").getByRole("link", { name: /^(Open|Read and approve) add-queue-handler$/u }).click();
    await expect(page).toHaveURL(/#skills$/u);
    await expect(page.getByRole("link", { name: "Back to what Rovara has learned" })).toBeVisible();
    expect(await violations(page), "skill page").toEqual([]);
  });
}
