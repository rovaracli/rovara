import { createHash } from "node:crypto";
import { expect, test, type Page } from "./fixtures.js";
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

test("Linear sharing: three choices, every row the full width of one list, and no loose Post comments box", async ({ page }) => {
  await open(page, "light");
  const section = page.getByTestId("ticket-updates-settings");
  const rows = section.getByTestId("ticket-updates-list").locator("> div");
  await expect(rows).toHaveCount(3);
  const widths = await rows.evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().width)));
  expect(new Set(widths).size).toBe(1);
  await expect(section.getByRole("checkbox")).toHaveCount(0);
  await expect(section).not.toContainText("Post comments");
});

test("the per-task limit options and the Linear options are not boxed in a fieldset border with the legend cut into it", async ({ page }) => {
  await open(page, "light");
  for (const fieldset of [page.getByTestId("project-spend-limits").locator("fieldset"), page.getByTestId("ticket-updates-settings").locator("fieldset")]) {
    expect(await fieldset.evaluate(node => getComputedStyle(node).borderTopWidth)).toBe("0px");
    const legend = await fieldset.locator("legend").boundingBox(), field = await fieldset.boundingBox();
    expect(Math.abs(legend!.x - field!.x)).toBeLessThan(2);
  }
});

test("People: the card heading names the table, access comes from the company role for the owner, and the words are plain", async ({ page }) => {
  await open(page, "light");
  const people = page.locator("#people");
  await expect(people.getByRole("table", { name: "Project people" })).toBeVisible();
  // The card's heading ("People in this project") is the table's visible name; it has no caption of its own.
  await expect(people.locator("caption")).toHaveCount(0);
  const owner = people.getByRole("row", { name: /Priya/u });
  await expect(owner).toContainText("Full access");
  await expect(owner).toContainText("Company owner");
  await expect(people).not.toContainText("Maintainer grant");
  await expect(people).not.toContainText("Project grant");
  await expect(people).not.toContainText("not needed");
  await expect(people).not.toContainText("permission to view company members");
  await expect(people.getByRole("button", { name: "Try again" })).toHaveCount(0);
  await expect(people.getByRole("button", { name: /Remove access for Sam/u })).toBeVisible();
});

test("Notifications: one border, and the state is said once", async ({ page }) => {
  await open(page, "light");
  const card = page.getByTestId("settings-card-notifications");
  await expect(card).toBeVisible();
  expect(await card.evaluate(node => getComputedStyle(node).borderTopWidth)).toBe("1px");
  expect(await page.getByTestId("weekly-summary").evaluate(node => getComputedStyle(node).borderTopWidth)).toBe("0px");
  await expect(card.getByRole("switch", { name: "Weekly summary" })).toBeVisible();
  await expect(card).not.toContainText("Off by default.");
});

test("Project Settings, light and dark", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await open(page, theme);
    await shot(page, `project-settings-${theme}`);
  }
});

test("the company page for the app's own AI is named apart from the company's AI and spending", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // Admin is five pages (one-plan C.9): the app's own AI is the "Keys your app needs" tab of Integrations.
  await page.goto(ROUTES.admin.connections);
  await expect(page.getByRole("tab", { name: "Keys your app needs" })).toBeVisible();
  await expect(page.getByRole("link", { name: "AI for this app" })).toHaveCount(0);
  await page.getByRole("tab", { name: "Keys your app needs" }).click();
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
  await page.goto(ROUTES.admin.connections);
  await page.getByRole("tab", { name: "Keys your app needs" }).click();
  await expect(page.getByRole("heading", { name: "AI your app uses (for testing)" }).first()).toBeVisible();
  const cell = page.locator("[data-testid^='project-cell-']").first();
  await expect(cell).toBeVisible();
  const box = await cell.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(160);
  // A project's name is never broken letter by letter: its cell holds the whole name on a line, or breaks at hyphens.
  expect(await cell.evaluate(element => getComputedStyle(element).wordBreak)).toBe("normal");
});
