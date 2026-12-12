// Mocks 12-11 lane MB, frames 09, 10 and 11: Admin Spending, Admin Models and Admin Spending on a phone, in a real browser on the pretend Code. The reads that the pretend Code does not send
// (the split by source and step, the sources and the step models) are answered here. With MOCKS_SHOTS_DIR set, each screen is kept as a picture next to the mock it was built from.
import { expect, test, type Page } from "./fixtures.js";
import { ROUTES } from "./pages/index.js";
import { mockShot } from "./pages/mocks-shot.js";

const json = (body: unknown, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const get = (page: Page, path: string, body: unknown) => page.route(`**/v1/web${path}`, (route) => route.request().method() === "GET" ? route.fulfill(json(body)) : route.fallback());

const SPEND = {
  month: "2026-12", spentThisMonthUsd: 412.6, heldUsd: 18.4, limitUsd: 1000, remainingUsd: 569, provisionalMicros: 6_200_000,
  byProject: [{ name: "Orders web", spentUsd: 228.4, mergedCount: 33 }, { name: "Reports API", spentUsd: 139.1, mergedCount: 17 }, { name: "Auth API", spentUsd: 45.1, mergedCount: 6 }],
};
const SPLIT = {
  month: "2026-12", spentUsd: 412.6,
  bySource: [{ source: "rovara_ai:anthropic", spentUsd: 268.1 }, { source: "company_key:anthropic", spentUsd: 131.3, estimated: true }, { source: "company_key:bedrock", spentUsd: 13.2, estimated: true }],
  byStep: [{ step: "build", spentUsd: 263.9 }, { step: "other", spentUsd: 62.4, estimated: true, note: "Spend with no recorded step: calls made before the split was recorded." }, { step: "plan", spentUsd: 48 }, { step: "review", spentUsd: 28.1 }, { step: "plan_check", spentUsd: 10.2 }],
  byProject: [{ project: "Orders web", taskCount: 41 }, { project: "Reports API", taskCount: 22 }, { project: "Auth API", taskCount: 9 }],
};
const NAMES = { "claude-sonnet-4-5": "Most capable", "claude-haiku-4-5": "Fast", "zai.glm-4.7": "Balanced" };
const step = (stage: string, model: string, setting: string | null) => ({ stage, setting, effective: { model, displayName: NAMES[model as keyof typeof NAMES], companyDefault: setting === null }, refused: false });

async function serveModels(page: Page): Promise<void> {
  const offered = Object.keys(NAMES);
  await get(page, "/org/agent-models", { revision: 3, canChange: true, offered, displayNames: NAMES, steps: [
    step("understand", "claude-sonnet-4-5", "claude-sonnet-4-5"), step("plan", "claude-sonnet-4-5", "claude-sonnet-4-5"), step("plan_check", "claude-haiku-4-5", null), step("build", "zai.glm-4.7", null),
    step("code_review", "claude-sonnet-4-5", "claude-sonnet-4-5"), step("security_review", "claude-sonnet-4-5", "claude-sonnet-4-5"), step("pull_request", "zai.glm-4.7", null)] });
  await get(page, "/org/engine-model", { model: "claude-sonnet-4-5", source: "install", offered, preselect: "claude-sonnet-4-5", canChange: true, displayNames: NAMES });
  await get(page, "/org/agent-ai", { source: null, effectiveSource: "rovara", sourceIsDefault: true, version: 1, canChange: true, anthropicKeyConnected: true, bedrockConnected: true, choices: [{ source: "rovara", available: true }, { source: "anthropic_key", available: true }, { source: "bedrock_byo", available: true }] });
  await get(page, "/org/model-sources", { revision: 3, canChange: true, order: ["rovara", "anthropic_key"], sources: [
    { source: "rovara", available: true, connected: true, inOrder: true }, { source: "anthropic_key", available: true, connected: true, inOrder: true }, { source: "bedrock_byo", available: true, connected: true, inOrder: false }] });
  await get(page, "/org/settings", { version: 1, settings: { budgets: { companyMonthlyUsdMicros: 1_000_000_000 } } });
}

test("f09: Admin Spending, one sentence for what is still being counted, the split by AI source and step", async ({ page }) => {
  await get(page, "/org/spend", SPEND);
  await get(page, "/org/report/spend", SPLIT);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ROUTES.admin.spending);
  await expect(page.getByRole("group", { name: "Spending in December" })).toContainText("$412.60");
  await expect(page.getByTestId("unconfirmed-spend")).toHaveText("$6.20 of the $412.60 is still being counted and may change by a few cents. It is already in Spent.");
  await expect(page.getByRole("table", { name: "Spending by AI source" })).toContainText("about $131.30");
  await expect(page.getByRole("table", { name: "Spending by step" }).getByRole("row")).toHaveCount(5);
  await expect(page.getByRole("table", { name: "Spending by project" })).toContainText("41");
  await expect(page.getByText("Unavailable")).toHaveCount(0);
  await mockShot(page, "f09-admin-spending");
});

test("f10: Admin Models, every connected source in the list and four steps with a picker each", async ({ page }) => {
  await serveModels(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(ROUTES.admin.aiSpending);
  await expect(page.getByTestId("source-count")).toHaveText("3 connected · 2 in your order");
  await expect(page.getByRole("table", { name: "AI sources" }).getByRole("row")).toHaveCount(4);
  await expect(page.getByRole("table", { name: "Model for each step" }).getByRole("row")).toHaveCount(5);
  await expect(page.getByTestId("step-until-build")).toContainText("Until you pick, tasks use Rovara's choice: Balanced.");
  await mockShot(page, "f10-admin-models");
});

test("f11: Admin Spending on a phone, a picker for the side menu, tabs that scroll and stacked rows", async ({ page }) => {
  await get(page, "/org/spend", SPEND);
  await get(page, "/org/report/spend", SPLIT);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ROUTES.admin.spending);
  await expect(page.getByTestId("admin-phone-menu")).toBeVisible();
  await expect(page.getByRole("group", { name: "Spending in December" })).toContainText("$412.60");
  await expect(page.getByText("Open this on a larger screen")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await mockShot(page, "f11-admin-spending-phone", 390);
});
