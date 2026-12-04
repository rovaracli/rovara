import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ROUTES } from "./pages/index.js";
import { shot } from "./pages/shot.js";

// Project Settings after the beta walk of 2026-12-04 (G1204-24, G1204-25). Set UX_SHOTS to a folder to keep a screenshot of each view; without it the specs only assert.
// The pretend Code serves no company member list, so a company owner would read "no permission" here. The real Code serves it; the page is given the same list.
const COMPANY_MEMBERS = { members: [
  { developerId: createHash("sha256").update("fake-code:priya").digest("hex"), name: "Priya", role: "owner", identities: ["slack"], joinedAt: "2026-10-01T00:00:00Z" },
  { developerId: "b".repeat(64), name: "Sam", role: "member", identities: ["github"], joinedAt: "2026-10-02T00:00:00Z" },
  { developerId: "c".repeat(64), name: "Maya", role: "member", identities: ["github"], joinedAt: "2026-10-03T00:00:00Z" },
] };
async function open(page: Page, theme: "light" | "dark") {
  await page.route("**/v1/web/org/members", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(COMPANY_MEMBERS) }));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(`${ROUTES.project(PROJECT)}?tab=settings`);
  await expect(page.getByTestId("project-settings")).toBeVisible();
  await expect(page.getByTestId("project-spend-limits")).toBeVisible();
  await expect(page.getByTestId("ticket-updates-settings")).toBeVisible();
}

test("Linear sharing: the four options are cards of one width, and Post comments sits under them", async ({ page }) => {
  await open(page, "light");
  const section = page.getByTestId("ticket-updates-settings");
  const cards = section.locator(".mantine-Paper-root").filter({ has: page.getByRole("radio") });
  await expect(cards).toHaveCount(4);
  const boxes = await cards.evaluateAll(nodes => nodes.map(node => { const box = node.getBoundingClientRect(); return { width: Math.round(box.width), bottom: box.bottom }; }));
  expect(new Set(boxes.map(box => box.width)).size).toBe(1);
  const comments = await section.locator(".mantine-Checkbox-root").boundingBox();
  expect(comments!.y).toBeGreaterThan(Math.max(...boxes.map(box => box.bottom)) - 1);
});

test("the per-task limit options and the Linear options are not boxed in a fieldset border with the legend cut into it", async ({ page }) => {
  await open(page, "light");
  for (const fieldset of [page.getByTestId("project-spend-limits").locator("fieldset"), page.getByTestId("ticket-updates-settings").locator("fieldset")]) {
    expect(await fieldset.evaluate(node => getComputedStyle(node).borderTopWidth)).toBe("0px");
    const legend = await fieldset.locator("legend").boundingBox(), field = await fieldset.boundingBox();
    expect(Math.abs(legend!.x - field!.x)).toBeLessThan(2);
  }
});

test("People: the table's name is for screen readers only, access comes from the company role for the owner, and the words are plain", async ({ page }) => {
  await open(page, "light");
  const people = page.locator("#people");
  await expect(people.getByRole("table", { name: "Project people" })).toBeVisible();
  const caption = await people.locator("caption").boundingBox();
  expect(caption!.width).toBeLessThanOrEqual(1);
  const owner = people.getByRole("row", { name: /Priya/u });
  await expect(owner).toContainText("Through their company role");
  await expect(people).not.toContainText("Maintainer grant");
  await expect(people).not.toContainText("Project grant");
  await expect(people).not.toContainText("not needed");
  await expect(people).not.toContainText("permission to view company members");
  await expect(people.getByRole("button", { name: "Try again" })).toHaveCount(0);
  await expect(people.getByRole("button", { name: /Remove access for Sam/u })).toHaveClass(/rv-button-danger/u);
});

test("Notifications: one border and no repeated 'Off'", async ({ page }) => {
  await open(page, "light");
  const box = page.getByTestId("weekly-summary");
  await expect(box).toBeVisible();
  expect(await box.locator("fieldset").evaluate(node => getComputedStyle(node).borderTopWidth)).toBe("0px");
  expect(await box.evaluate(node => getComputedStyle(node).borderTopWidth)).toBe("1px");
  await expect(box).not.toContainText("Off by default.");
});

test("Project Settings, light and dark", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await open(page, theme);
    await shot(page, `project-settings-${theme}`);
  }
});

test("the company page for the app's own AI is named apart from the company's AI and spending", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(ROUTES.admin.home);
  await expect(page.getByRole("link", { name: "Your app's AI" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "AI for this app" })).toHaveCount(0);
  await page.getByRole("link", { name: "Your app's AI" }).first().click();
  await expect(page.getByRole("heading", { name: "AI your app uses (for testing)" }).first()).toBeVisible();
  await shot(page, "admin-ai-your-app-uses-light");
});

// The pretend Code serves no product AI read, so the one project row ("web") is given one, the way ai-for-app-layout.spec.ts does.
const off = { connected: false };
const WEB_PRODUCT_AI = { project: "web", revision: 3, canChange: true, key: off, removedUntil: null, vertex: off, bedrock: off,
  providers: { anthropic: off, openai: off, openrouter: { connected: true, updatedAt: Date.UTC(2026, 10, 29) }, endpoint: off }, canConnectEndpoint: true,
  evalBudget: { calls: 20, costMicros: 2_000_000 }, evalApproval: null, paused: null,
  projectLimit: { message: "This project: $50 a month unless you change it." }, companyLimit: { message: "Company limit for app AI: none set.", reached: false } };
test("G1204-50 the provider table keeps the Project column wide enough to read at 1280px", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // The screen lists projects from the company cost report first; the pretend Code's may not name "web" (as ai-for-app-layout.spec.ts serves it).
  const numbers = { tasks: 2, prsOpened: 2, prsMerged: 1, costCents: 6123, unpricedCalls: 1, costIsFloor: true, pricedTasks: 1, foreignCurrencyTasks: 0, endToEndMs: 7500000, endToEndSoFar: true };
  const report = { range: {}, asOf: "2026-11-21T15:20:00Z", totals: numbers, projects: ["web"], byFeature: [], byProject: [{ ...numbers, key: "web", name: "web" }], canChange: true, features: [] };
  await page.route("**/v1/web/org/report*", route => (route.request().method() === "GET" ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(report) }) : route.fallback()));
  await page.route("**/v1/web/projects/web/product-ai", route => (route.request().method() === "GET" ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(WEB_PRODUCT_AI) }) : route.fallback()));
  await page.goto(ROUTES.admin.home);
  await page.getByRole("link", { name: "Your app's AI" }).first().click();
  await expect(page.getByRole("heading", { name: "AI your app uses (for testing)" }).first()).toBeVisible();
  const cell = page.locator("[data-testid^='project-cell-']").first();
  await expect(cell).toBeVisible();
  const box = await cell.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(160);
  // A project's name is never broken letter by letter: its cell holds the whole name on a line, or breaks at hyphens.
  expect(await cell.evaluate(element => getComputedStyle(element).wordBreak)).toBe("normal");
});
