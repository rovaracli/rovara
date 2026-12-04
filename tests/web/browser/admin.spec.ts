import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { AccountPage, AdminPage, ROUTES } from "./pages/index.js";

// The admin area on the pretend Code (Hybrid 1, DEC 223). Priya signs in as an administrator. Cloud serves none of the company routes against the pretend Code, so every
// page must say "not connected yet" and stop loading; the pages that show numbers or lists are given a served route here with `page.route`, and say so in the spec.
const json = (body: unknown, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const SPEND = {
  spentThisMonthUsd: 412.6, remainingUsd: 549.2, heldUsd: 38.2, limitUsd: 961.8, runsOutOn: "2026-11-29", costPerMergedChangeUsd: 3.84, mergedCount: 96, month: "2026-11",
  provisionalMicros: 1_230_000,
  byPerson: [{ name: "Sam Okoye", role: "Member", spentUsd: 139.9, allowanceUsd: 150, allowanceSource: "company_default", tasks: 36, mergedCount: 31 }],
};

async function serve(page: Page, path: string, body: unknown, status = 200): Promise<void> {
  await page.route(`**/v1/web${path}`, route => (route.request().method() === "GET" ? route.fulfill(json(body, status)) : route.fallback()));
}

test("the admin area has eight sections in a sidebar, with the pages of a section as tabs", async ({ page }) => {
  const admin = new AdminPage(page);
  await admin.open();
  await expect(admin.nav.getByRole("link")).toHaveText(["Overview", "Spending", "People and access", "Rules", "Connections", "AI your app uses (for testing)", "Audit log", "Data and privacy"]);
  await expect(admin.link("Overview")).toHaveAttribute("aria-current", "page");
  // The sidebar is a column beside the page, not a row of tabs above it.
  const nav = await admin.nav.boundingBox(), main = await page.locator(".rv-admin-surface").boundingBox();
  expect(nav !== null && main !== null && main.x >= nav.x + nav.width - 1 && Math.abs(main.y - nav.y) < 80).toBe(true);
  await admin.link("Spending").click();
  await expect(admin.tab("Limits")).toBeVisible();
  // One visible title: the section's, above the tabs. The page's own h1 stays for screen readers only (a 1 px box), so the title is not drawn twice.
  await expect(page.getByText("Money in one place: what was spent, the limits, and requests waiting on someone.")).toBeVisible();
  const inner = await page.locator("main h1").first().boundingBox();
  expect(inner === null || inner.width <= 2).toBe(true);
  await expect(admin.tab("Overview")).toHaveAttribute("aria-selected", "true");
  await admin.tab("Alerts").click();
  await expect(page.getByText("This part of Administration is coming in a later update.")).toBeVisible();
  await admin.link("Audit log").click();
  await expect(admin.heading("Audit")).toBeVisible();
  await expect(admin.link("Audit log")).toHaveAttribute("aria-current", "page");
});

test("Spending shows a read error without inventing amounts when Cloud has no gateway meter", async ({ page }) => {
  const admin = new AdminPage(page);
  await admin.open(ROUTES.admin.spending);
  await expect(admin.heading("Spending")).toBeVisible();
  await expect(page.getByTestId("spend-error")).toContainText("Couldn't load spending.");
  await expect(page.getByText("No AI spending recorded yet this month")).toHaveCount(0);
  await expect(admin.stats("Spending in November")).toHaveCount(0);
});

test("Spending shows company totals, provisional charges, links to people, and the over-budget state", async ({ page }) => {
  await serve(page, "/org/spend", SPEND);
  const admin = new AdminPage(page);
  await admin.open(ROUTES.admin.spending);
  const stats = admin.stats("Spending in November");
  await expect(stats).toContainText("$412.60");
  await expect(stats).toContainText("$38.20");
  await expect(stats).toContainText("$549.20");
  await expect(page.getByText("Not yet confirmed: $1.23", { exact: true })).toBeVisible();
  await expect(page.getByText("Not yet confirmed amounts are already counted in Spent or Held.")).toBeVisible();
  await expect(page.getByRole("region", { name: "By project" })).toHaveCount(0);
  await expect(page.getByText(/Spending by project isn't connected/u)).toHaveCount(0);
  // Per-person spending is on People and limits only (owner rule D2): a link here, no table, no names.
  await expect(page.getByRole("table", { name: "Spending by person" })).toHaveCount(0);
  await expect(page.getByText("Sam Okoye")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "People and limits" }).first()).toHaveAttribute("href", "/app/admin/money/people");
  await expect(page.getByText("This month's budget is used up")).toHaveCount(0);
  // Over budget: Rovara says so, by how much, and where to raise the limit.
  await page.unroute("**/v1/web/org/spend");
  await serve(page, "/org/spend", { ...SPEND, spentThisMonthUsd: 966.3, remainingUsd: -4.5, limitUsd: 961.8 });
  await page.reload();
  await expect(page.getByText("This month's budget is used up")).toBeVisible();
  await expect(page.getByRole("link", { name: "Raise the limit" })).toHaveAttribute("href", "/app/admin/ai-spending");
});

test("Overview shows this month's money and the people at a glance", async ({ page }) => {
  await serve(page, "/org/spend", SPEND);
  const admin = new AdminPage(page);
  await admin.open();
  // G1 SHIP selector edit: the "At a glance" stat group became the Money row of the company pages list.
  await expect(page.getByTestId("overview-spend")).toContainText("$412.60");
  await expect(page.getByRole("link", { name: "Open Spending", exact: true })).toBeVisible();
});


// Company settings is served for real: Cloud's company backend runs in memory (CLOUD_COMPANY_DATA=memory in playwright.config.ts) for the company the pretend Code's access check names.
test("Company settings shows the monthly limit read-only and links to its sole editor", async ({ page }) => {
  const admin = new AdminPage(page);
  await admin.open(ROUTES.admin.settings);
  await expect(admin.heading("Company settings")).toBeVisible();
  await expect(page.getByText("No company rules yet")).toBeVisible();
  await expect(page.getByText("Set a monthly limit to use the model gateway.")).toBeVisible();
  await expect(page.getByText(/No monthly limit is saved yet, so AI work waits until one is set/u)).toBeVisible();
  const monthly = page.getByRole("region", { name: "Monthly limit", exact: true });
  await expect(monthly.getByRole("link", { name: "AI and spending" })).toHaveAttribute("href", "/app/admin/ai-spending");
  await expect(monthly.getByRole("textbox")).toHaveCount(0);
  await expect(admin.notConnected).toHaveCount(0);
});

test("Spending and the Overview say the same, and link to where the cap is set", async ({ page }) => {
  await serve(page, "/org/spend", SPEND);
  const admin = new AdminPage(page);
  await admin.open(ROUTES.admin.spending);
  const banner = page.getByRole("region", { name: "Set a monthly limit to use the model gateway." });
  await expect(banner).toBeVisible();
  await banner.getByRole("link", { name: "Set the monthly limit" }).click();
  await expect(page).toHaveURL(/\/app\/admin\/ai-spending/u);
  await admin.open(ROUTES.admin.home);
  await expect(page.getByRole("region", { name: "Set a monthly limit to use the model gateway." })).toBeVisible();
});

// Settings PUTs are answered here so a saved rule cannot change what later specs read.
async function answerSettingsWrites(page: Page): Promise<void> {
  await page.route("**/v1/web/org/settings", route => (route.request().method() === "PUT" ? route.fulfill(json({ companyId: "org_aaaaaaaaaaaaaaaaaaaa", version: 2, settings: {} })) : route.fallback()));
}

test("changing company rules needs no step-up: the editor opens at once and preserves the read-only monthly limit", async ({ page }) => {
  await answerSettingsWrites(page);
  const admin = new AdminPage(page);
  await admin.open(ROUTES.admin.settings);
  await page.getByRole("button", { name: "Change rules" }).click();
  await expect(admin.freshSignIn).toHaveCount(0);
  await expect(page.getByLabel("Company monthly limit (USD)")).toHaveCount(0);
  await page.getByRole("button", { name: "Add a rule" }).click();
  await page.getByLabel("Rule 1", { exact: true }).fill("Keep the tests passing.");
  await page.getByRole("button", { name: "Save rules" }).click();
  await expect(page.getByText(/Saved\. The new rules apply/u)).toBeVisible();
  await expect(admin.freshSignIn).toHaveCount(0);
});

// Every write goes through the browser host's one signed-write path: it carries its body's SHA-256 in x-amz-content-sha256 (Cloud #48, behind CloudFront).
test("the settings write carries the body hash like every other write", async ({ page }) => {
  const writes: Array<{ method: string; url: string; hash: string | undefined; body: string | null }> = [];
  page.on("request", request => { if (request.method() !== "GET" && request.url().includes("/v1/web/")) writes.push({ method: request.method(), url: request.url(), hash: request.headers()["x-amz-content-sha256"], body: request.postData() }); });
  await answerSettingsWrites(page);
  const admin = new AdminPage(page);
  await admin.open(ROUTES.admin.settings);
  await page.getByRole("button", { name: "Change rules" }).click();
  await page.getByRole("button", { name: "Add a rule" }).click();
  await page.getByLabel("Rule 1", { exact: true }).fill("Keep the tests passing.");
  await page.getByRole("button", { name: "Save rules" }).click();
  await expect.poll(() => writes.some(write => write.method === "PUT" && write.url.endsWith("/v1/web/org/settings"))).toBe(true);
  for (const write of writes.filter(entry => entry.url.endsWith("/v1/web/org/settings"))) {
    expect(write.hash, `${write.method} ${write.url}`).toBe(createHash("sha256").update(write.body ?? "").digest("hex"));
  }
});

test("Your account has no confirmation email or passkeys, and never asks for sign-in factors (owner DEC 254zzz73)", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", request => { if (request.url().includes("/sign-in-factors")) asked.push(request.url()); });
  const account = new AccountPage(page);
  await account.open();
  await expect(page.getByRole("heading", { name: "Account", level: 1 })).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Confirmation email" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Passkeys" })).toHaveCount(0);
  expect(asked).toEqual([]);
});

test("the account menu's Settings leads to the account page", async ({ page }) => {
  await page.goto(ROUTES.home);
  await page.getByTestId("account-menu").click();
  await page.getByRole("menuitem", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/app\/account/u);
});

// Contrast and structure in a real browser (jsdom cannot judge colour), in both themes, on the pages that carry the new colours: the stat tiles, the meters, the
// over-budget flags and the "not connected yet" boxes.
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
async function violations(page: Page): Promise<string[]> {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const result = await (window as unknown as { axe: { run(context: string): Promise<{ violations: Array<{ id: string; nodes: Array<{ target: unknown }> }> }> } }).axe.run("main");
    return result.violations.map((violation) => `${violation.id}: ${JSON.stringify(violation.nodes.map((node) => node.target))}`);
  });
}
for (const scheme of ["light", "dark"] as const) {
  test(`Spending (amounts and over-budget flags) has no accessibility violations in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await serve(page, "/org/spend", { ...SPEND, spentThisMonthUsd: 966.3, remainingUsd: -4.5 });
    const admin = new AdminPage(page);
    await admin.open(ROUTES.admin.spending);
    await expect(admin.stats("Spending in November")).toBeVisible();
    await expect(page.getByText("This month's budget is used up")).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
  test(`Account has no accessibility violations in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const account = new AccountPage(page);
    await account.open();
    await expect(page.getByRole("heading", { name: "Account", level: 1 })).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
}

test("an absent company meter month is calm on Spending and Overview", async ({ page }) => {
 await serve(page, "/org/spend", { month: "2026-11", empty: true });
 const admin = new AdminPage(page);
 for (const path of [ROUTES.admin.spending, ROUTES.admin.home]) {
  await admin.open(path);
  // G1 SHIP: on the Overview the line is the Money row of the company pages list ("... · limits, who pays, the report"), so it is matched as a substring (was an exact match of a stand-alone line).
  await expect(page.getByText("No AI spending recorded yet this month").first()).toBeVisible();
  await expect(page.getByTestId("spend-error")).toHaveCount(0);
  await expect(page.getByText("$0.00", { exact: true })).toHaveCount(0);
 }
});

test("the sole monthly limit editor refuses zero on AI and spending without requesting step-up", async ({ page }) => {
 await serve(page, "/org/engine-model", { model: "zai.glm-4.7", source: "company", offered: ["zai.glm-4.7"], preselect: "zai.glm-4.7", canChange: true });
 await serve(page, "/org/agent-ai", { source: "rovara", version: 1, canChange: true, anthropicKeyConnected: false, bedrockConnected: null, choices: [{ source: "rovara", available: true }, { source: "anthropic_key", available: true }, { source: "bedrock_byo", available: false }] });
 await serve(page, "/org/settings", { companyId: "org_aaaaaaaaaaaaaaaaaaaa", version: 1, modelGateway: { ready: true }, settings: { instructions: [], budgets: { companyMonthlyUsdMicros: 100_000_000 } } });
 // The editor sits in the rebuilt AI page's "Change spending" dialog (WIRING-1 restore): the same component as the setup step's.
 const admin = new AdminPage(page);
 await admin.open("/app/admin/ai-spending");
 await page.getByRole("button", { name: "Change spending" }).click();
 await expect(page.getByTestId("ai-spend-step")).toBeVisible();
 const limit = page.getByLabel("Company monthly limit (USD)");
 await expect(limit).toHaveValue("100");
 await limit.fill("0");
 await expect(page.getByText("The monthly limit must be an amount in dollars above 0, like 500 or 1500.50, up to 1,000,000.", { exact: true })).toBeVisible();
 await expect(page.getByTestId("ai-spend-step").getByRole("button", { name: "Save", exact: true })).toBeDisabled();
 await expect(admin.freshSignIn).toHaveCount(0);
});
