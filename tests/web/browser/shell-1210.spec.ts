// One-plan shell lane: Today, Give work, the project's Setup tab and Admin's limit tree in a real browser. The pretend Code does not send task views or project profiles yet, so the
// two reads are answered here with the same fixtures the unit tests use. With UX_SHOTS set, each screen is kept as a picture (1280 and 390 wide).
import { expect, test } from "./fixtures.js";
import { PROJECT, ROUTES } from "./pages/index.js";
import { shot } from "./pages/shot.js";
import { todayRows } from "../support/today-fixture.js";
import type { Page } from "@playwright/test";

/** The sidebar is its own chunk: a picture is taken once it has loaded (its stand-in, the plain links, is gone and the full Workspace menu is there). */
async function sidebarLoaded(page: Page): Promise<void> {
  await expect(page.getByTestId("sidebar-fallback")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Workspace" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Today/u })).toBeVisible();
}

const profile = { projectId: PROJECT, version: 2, updatedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(), units: [
  { path: "orders-web", language: ["TypeScript"], read: { state: "verified", source: "scan" }, build: { state: "verified", source: "scan" }, test: { state: "verified", source: "ci", value: { command: "npm test", tests: 312, minutes: 2, baselineRef: "b/1" } },
    app: { state: "missing", source: "scan", gap: { why: "DATABASE_URL is read at start (server/db.ts:4).", fix: { id: "add_secret", label: "Add DATABASE_URL", allowed: true } } }, ci: { state: "verified", source: "ci" } },
  { path: "orders-api", language: ["Python"], read: { state: "verified", source: "scan" }, build: { state: "verified", source: "scan" }, test: { state: "verified", source: "scan", value: { command: "uv run pytest", tests: 140, minutes: 1, baselineRef: "b/2" } }, app: { state: "not_needed", source: "agent" } },
] };

test("Today: Needs you, Working and Recently done from the task view", async ({ page }) => {
  // Rows dated against the real clock, so "Recently done" keeps its week.
  const shift = Date.now() - Date.parse("2026-12-10T18:00:00.000Z");
  const rows = todayRows().map((row) => ({ ...row, updatedAt: new Date(Date.parse(row.updatedAt) + shift).toISOString(), ...(row.view === undefined ? {} : { view: { ...row.view, updatedAt: new Date(Date.parse(row.view.updatedAt) + shift).toISOString() } }) }));
  await page.route("**/v1/web/sessions*", (route) => route.fulfill({ json: { tasks: rows } }));
  await page.goto(ROUTES.home);
  await expect(page.getByTestId("today-needs-you-count")).toHaveText("3");
  await expect(page.getByTestId("today-action").first()).toHaveText("Review plan");
  await page.getByRole("button", { name: "Show Recently done" }).click();
  await expect(page.getByText("Waiting for a status")).toHaveCount(0);
  await expect(page.getByTestId("home-finish-setup").first()).toBeVisible();
  await sidebarLoaded(page);
  await shot(page, "shell-today");
});

test("Give work: one box, Rovara's pick and why", async ({ page }) => {
  await page.goto(`/app/sessions/new?project=${PROJECT}`);
  await expect(page.getByTestId("give-work-title")).toHaveText("Give work");
  await expect(page.getByTestId("start-path-line")).toBeVisible();
  await expect(page.getByText("Quick", { exact: true })).toHaveCount(0);
  await sidebarLoaded(page);
  await shot(page, "shell-give-work");
});

test("Project Setup: what Rovara can check here", async ({ page }) => {
  await page.route(`**/v1/web/projects/${PROJECT}/profile`, (route) => route.fulfill({ json: profile }));
  await page.goto(`${ROUTES.project(PROJECT)}?tab=environment`);
  await expect(page).toHaveURL(/tab=setup/u);
  await expect(page.getByTestId("capability-gap-app")).toContainText("DATABASE_URL");
  await sidebarLoaded(page);
  await shot(page, "shell-project-setup");
});

test("Admin: five pages and one limit tree", async ({ page }) => {
  await page.goto(ROUTES.admin.spendingLimits);
  await expect(page.getByRole("link", { name: "Models and spending" })).toBeVisible();
  await expect(page.getByTestId("limit-tree")).toBeVisible();
  await sidebarLoaded(page);
  await shot(page, "shell-admin-limits");
  await page.goto(ROUTES.admin.spending);
  await sidebarLoaded(page);
  await shot(page, "shell-admin-spending");
});
