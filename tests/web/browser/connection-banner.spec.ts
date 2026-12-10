// 1205: the "connections that need an owner" banner in the browser, on the pretend Code. The pretend Code's Slack and Linear are healthy, so the reads the banner makes
// (Cloud's /v1/web/slack, /v1/web/linear) are answered here with fixtures: a connected Slack workspace that has not approved the new permission, as Code's `reapprove` line
// reaches the app. Names are made up. Screenshots go to the test output (and to UX_SHOTS when set): the owner sees the banner, a member sees nothing.
// Batch 1205E: GitHub missing a permission (its line and "Review GitHub permissions"), all three apps at once (one compact line each), the confirmation after coming back from Slack, and friendly model names.
import { expect, test, type Page, type TestInfo } from "./fixtures.js";
import { shot } from "./pages/shot.js";
import { ROUTES } from "./pages/index.js";

const AT = "2026-12-05T12:00:00.000Z";
const json = (body: unknown, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const STALE_SLACK = { workspace: { teamName: "Example Slack", state: "connected", needsReapproval: true, connectedAt: AT, connectedBy: { kind: "person", name: "Maya" } } };
const APPROVED_SLACK = { workspace: { teamName: "Example Slack", state: "connected", connectedAt: AT, connectedBy: { kind: "person", name: "Maya" } } };

/** The person's company role is set by the fixture: Cloud's nav answer is read and only `me.orgRole` is changed. */
async function asRole(page: Page, role: "owner" | "member", slack: unknown): Promise<void> {
  await page.route("**/v1/web/nav", async (route) => {
    const answer = await route.fetch();
    const body = await answer.json() as { me?: Record<string, unknown> };
    // Before sign-in (or on a refusal) the answer has no `me`: pass it on untouched.
    if (answer.status() !== 200 || body.me === undefined) { await route.fulfill({ response: answer }); return; }
    body.me["orgRole"] = role;
    await route.fulfill({ response: answer, json: body });
  });
  await page.route("**/v1/web/slack", (route) => route.request().method() === "GET" ? route.fulfill(json(slack)) : route.fallback());
}
async function keep(page: Page, info: TestInfo, name: string): Promise<void> {
  await info.attach(name, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
  await shot(page, name);
}

test("an owner sees the banner on Home, with the Slack line and its button, and again inside Company settings", async ({ page }, info) => {
  await asRole(page, "owner", STALE_SLACK);
  await page.goto(ROUTES.home);
  const banner = page.getByTestId("integration-banner");
  await expect(banner).toBeVisible();
  await expect(banner.getByTestId("integration-banner-line")).toHaveCount(1);
  await expect(banner).toContainText("Slack needs a new permission so Rovara can read direct messages.");
  await expect(banner.getByRole("button", { name: "Re-approve Slack" })).toBeVisible();
  // Owner 2026-12-05: said once. Home's "Connection needs attention" card does not repeat what the banner shows.
  await expect(page.getByTestId("today")).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.getByTestId("integration-notice")).toHaveCount(0);
  await expect(page.getByText("Slack needs a new permission so Rovara can read direct messages.")).toHaveCount(1);
  await keep(page, info, "connection-banner-owner");
  await page.goto("/app/admin/connections");
  await expect(page.getByTestId("integration-banner")).toContainText("Slack needs a new permission");
  await expect(page.getByTestId("connections-slack-reapprove")).toBeVisible();
});

test("Hide for now folds it for this page's life; a new page load brings it back", async ({ page }, info) => {
  await asRole(page, "owner", STALE_SLACK);
  await page.goto(ROUTES.home);
  await page.getByTestId("integration-banner-hide").click();
  await expect(page.getByTestId("integration-banner")).toHaveAttribute("data-folded", "true");
  await expect(page.getByTestId("integration-banner-line")).toHaveCount(0);
  await keep(page, info, "connection-banner-owner-folded");
  await page.locator('a[href="/app/live"]').first().click();
  await expect(page).toHaveURL(/\/app\/live/u);
  await expect(page.getByTestId("integration-banner")).toHaveAttribute("data-folded", "true");
  await page.reload();
  await expect(page.getByTestId("integration-banner-hide")).toBeVisible();
  await expect(page.getByTestId("integration-banner")).not.toHaveAttribute("data-folded", "true");
});

test("Re-approve Slack goes straight to Slack's consent page", async ({ page }) => {
  await asRole(page, "owner", STALE_SLACK);
  const consent = "https://slack.com/oauth/v2/authorize?client_id=1.2&scope=chat%3Awrite&redirect_uri=" + encodeURIComponent(`http://127.0.0.1:${process.env.ROVARA_E2E_CLOUD_PORT ?? "18787"}/api/connect/slack/callback`) + "&state=" + "s".repeat(43);
  await page.route("**/v1/web/slack/install", (route) => route.fulfill(json({ authorizeUrl: consent, expiresAt: AT })));
  await page.route("https://slack.com/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<p>Slack</p>" }));
  await page.goto(ROUTES.home);
  const asked = page.waitForRequest((request) => request.url().startsWith("https://slack.com/oauth/v2/authorize"), { timeout: 10_000 });
  await page.getByRole("button", { name: "Re-approve Slack" }).click();
  expect((await asked).url()).toContain("state=");
});

test("it clears once Slack has approved the permission", async ({ page }) => {
  await asRole(page, "owner", STALE_SLACK);
  await page.goto(ROUTES.home);
  await expect(page.getByTestId("integration-banner")).toBeVisible();
  await page.unroute("**/v1/web/slack");
  await page.route("**/v1/web/slack", (route) => route.request().method() === "GET" ? route.fulfill(json(APPROVED_SLACK)) : route.fallback());
  await page.reload();
  await expect(page.getByTestId("today")).toBeVisible();
  await expect(page.getByTestId("integration-banner")).toHaveCount(0);
});

test("a member sees no banner and the page never asks about connections", async ({ page }, info) => {
  const asked: string[] = [];
  page.on("request", (request) => { if (/\/v1\/web\/(slack|linear|github\/connections)$/u.test(new URL(request.url()).pathname)) asked.push(request.url()); });
  await asRole(page, "member", STALE_SLACK);
  await page.goto(ROUTES.home);
  await expect(page.getByTestId("today")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId("integration-banner")).toHaveCount(0);
  expect(asked).toEqual([]);
  await keep(page, info, "connection-banner-member");
});

// ---- Batch 1205E ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const GITHUB_URL = "https://github.com/organizations/example-org/settings/installations/4242";
const GITHUB_HEALTHY = { installations: [{ installationId: 4242, accountLogin: "example-org", status: "active", accountType: "Organization", connectedAt: AT, connectedBy: { kind: "person", name: "Maya" } }] };
const GITHUB_STALE = { ...GITHUB_HEALTHY, needsReapproval: true, reapprove: "GitHub has new permissions the Rovara app needs. An owner of example-org must approve them.", missing: ["Read checks", "Write pull requests"], reapproveUrl: GITHUB_URL };
const LINEAR_STALE = { status: "connected", needsReapproval: true, workspace: { name: "Example Linear", urlKey: "example" }, connectedAt: AT, connectedBy: { name: "Maya" } };
const LINEAR_OK = { ...LINEAR_STALE, needsReapproval: undefined };

/** What the three connection reads answer for this page; the person's role is set as in asRole. */
async function serve(page: Page, role: "owner" | "member", reads: { github?: unknown; slack?: unknown; linear?: unknown }): Promise<void> {
  await asRole(page, role, reads.slack ?? APPROVED_SLACK);
  await page.route("**/v1/web/github/connections", (route) => route.request().method() === "GET" ? route.fulfill(json(reads.github ?? GITHUB_HEALTHY)) : route.fallback());
  await page.route("**/v1/web/linear", (route) => route.request().method() === "GET" ? route.fulfill(json(reads.linear ?? LINEAR_OK)) : route.fallback());
}

test("GitHub missing a permission: the banner says so with Review GitHub permissions, which opens GitHub's settings page in a new tab", async ({ page, context }, info) => {
  await serve(page, "owner", { github: GITHUB_STALE });
  await page.goto(ROUTES.home);
  const banner = page.getByTestId("integration-banner");
  await expect(banner).toBeVisible();
  await expect(banner.getByTestId("integration-banner-line")).toHaveCount(1);
  await expect(banner).toContainText("GitHub has new permissions the Rovara app needs.");
  const review = banner.getByRole("link", { name: "Review GitHub permissions" });
  await expect(review).toHaveAttribute("href", GITHUB_URL);
  await expect(review).toHaveAttribute("target", "_blank");
  await keep(page, info, "banner-github-only");
  await context.route("https://github.com/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<p>GitHub</p>" }));
  const opened = context.waitForEvent("page");
  await review.click();
  expect((await opened).url()).toBe(GITHUB_URL);
  await expect(page).toHaveURL(new RegExp(`${ROUTES.home}$`, "u"));
  // The same line is in the GitHub card on Connections, with the permission names as a short list.
  await page.goto("/app/admin/connections");
  await expect(page.getByTestId("connections-github-reapprove")).toContainText("GitHub has new permissions");
  await expect(page.getByTestId("connections-github-missing").getByRole("listitem")).toHaveText(["Read checks", "Write pull requests"]);
  await expect(page.getByTestId("connections-github-review")).toHaveAttribute("href", GITHUB_URL);
});

test("GitHub, Slack and Linear all missing a permission: one compact line each, and Hide for now still folds it", async ({ page }, info) => {
  await serve(page, "owner", { github: GITHUB_STALE, slack: STALE_SLACK, linear: LINEAR_STALE });
  await page.goto(ROUTES.home);
  const banner = page.getByTestId("integration-banner");
  await expect(banner.getByTestId("integration-banner-line")).toHaveCount(3);
  await expect(banner).toContainText("3 connections need your action");
  await expect(banner.getByTestId("integration-banner-app")).toHaveText(["GitHub", "Slack", "Linear"]);
  await expect(banner.getByTestId("integration-banner-lines")).toHaveAttribute("data-compact", "true");
  await expect(banner.getByRole("link", { name: "Review GitHub permissions" })).toBeVisible();
  await expect(banner.getByRole("button", { name: "Re-approve Slack" })).toBeVisible();
  await expect(banner.getByRole("button", { name: "Reconnect Linear" })).toBeVisible();
  await keep(page, info, "banner-all-three-apps");
  await page.getByTestId("integration-banner-hide").click();
  await expect(banner).toHaveAttribute("data-folded", "true");
  await expect(banner.getByTestId("integration-banner-line")).toHaveCount(0);
});

test("coming back from Slack says it was re-approved, then the address is clean; the banner's Slack line is gone because the fresh status no longer asks", async ({ page }, info) => {
  // The real flow: Slack's result is kept for this sign-in, and the approved workspace no longer carries `reapprove`. The status is stale until the result has been read.
  let approved = false;
  await asRole(page, "owner", STALE_SLACK);
  await page.unroute("**/v1/web/slack");
  await page.route("**/v1/web/slack", (route) => route.request().method() === "GET" ? route.fulfill(json(approved ? APPROVED_SLACK : STALE_SLACK)) : route.fallback());
  await page.route("**/v1/web/slack/install/result", (route) => { approved = true; return route.fulfill(json({ status: "connected", alreadyConnected: true, workspaceName: "Example Slack" })); });
  await page.goto(`${ROUTES.home}?slack=result`);
  await expect(page.getByTestId("connect-return-slack")).toContainText("Slack re-approved. Rovara has the permissions it asked for.");
  await expect(page).not.toHaveURL(/slack=/u);
  await expect(page.getByTestId("integration-banner")).toHaveCount(0);
  await keep(page, info, "slack-reapproved-notice");
});

test("coming back from Slack with a status that still asks for the permission shows no success notice and keeps the banner", async ({ page }) => {
  await asRole(page, "owner", STALE_SLACK);
  await page.route("**/v1/web/slack/install/result", (route) => route.fulfill(json({ status: "connected", alreadyConnected: true, workspaceName: "Example Slack" })));
  await page.goto(`${ROUTES.home}?slack=result`);
  await expect(page.getByTestId("integration-banner")).toContainText("Slack needs a new permission");
  await expect(page).not.toHaveURL(/slack=/u);
  await expect(page.getByTestId("connect-return-slack")).toHaveCount(0);
  await page.goto(`${ROUTES.home}?slack=taken`);
  await expect(page.getByTestId("connect-return-slack")).toContainText("This Slack workspace is already connected to another company.");
  await expect(page).not.toHaveURL(/slack=/u);
});

test("the AI and spending page shows friendly model names, with the id kept beside them", async ({ page }, info) => {
  await asRole(page, "owner", APPROVED_SLACK);
  // A served page with several models, one discovered with a raw id (us.amazon.ergo-1.0) that Code names "Ergo 1.0".
  const names = { "us.amazon.ergo-1.0": "Ergo 1.0", "zai.glm-4.7": "GLM 4.7" };
  const offered = ["claude-sonnet-4-5", "claude-haiku-4-5", "zai.glm-4.7", "us.amazon.ergo-1.0"];
  const step = (stage: string, model: string, setting: string | null = null) => ({ stage, setting, effective: { model, ...(names[model as keyof typeof names] === undefined ? {} : { displayName: names[model as keyof typeof names] }), companyDefault: setting === null }, refused: false });
  await page.route("**/v1/web/org/agent-models", (route) => route.request().method() === "GET" ? route.fulfill(json({ revision: 3, canChange: true, offered, displayNames: names, steps: [
    step("understand", "claude-sonnet-4-5"), step("plan", "claude-sonnet-4-5"), step("plan_check", "claude-haiku-4-5"), step("build", "us.amazon.ergo-1.0", "us.amazon.ergo-1.0"),
    step("code_review", "zai.glm-4.7", "zai.glm-4.7"), step("pull_request", "us.amazon.ergo-1.0")] })) : route.fallback());
  await page.route("**/v1/web/org/engine-model", (route) => route.request().method() === "GET" ? route.fulfill(json({ model: "claude-sonnet-4-5", source: "install", offered, preselect: "claude-sonnet-4-5", canChange: true, displayNames: names })) : route.fallback());
  await page.route("**/v1/web/org/agent-ai", (route) => route.request().method() === "GET" ? route.fulfill(json({ source: null, effectiveSource: "rovara", sourceIsDefault: true, version: 1, canChange: true, anthropicKeyConnected: false, bedrockConnected: false, choices: [{ source: "rovara", available: true }, { source: "anthropic_key", available: true }] })) : route.fallback());
  await page.route("**/v1/web/org/model-sources", (route) => route.request().method() === "GET" ? route.fulfill(json({ revision: 3, canChange: true, order: ["rovara", "anthropic_key"], sources: [{ source: "rovara", available: true, connected: true, inOrder: true }, { source: "anthropic_key", available: true, connected: false, inOrder: true }] })) : route.fallback());
  await page.route("**/v1/web/org/settings", (route) => route.request().method() === "GET" ? route.fulfill(json({ version: 1, settings: { budgets: { companyMonthlyUsdMicros: 500000000 } } })) : route.fallback());
  await page.goto("/app/admin/ai-spending");
  const table = page.getByRole("table", { name: "Effective step models" });
  await expect(table).toBeVisible();
  await expect(table).toContainText("Ergo 1.0");
  await expect(table).toContainText("GLM 4.7");
  await expect(table).toContainText("Claude Sonnet 4.5");
  await expect(table.locator('[title="us.amazon.ergo-1.0"]').first()).toBeVisible();
  await expect(table.locator("small.g2-model-id").first()).toBeVisible();
  await expect(page.getByText("Claude Sonnet 4.5, Claude Haiku 4.5, GLM 4.7, Ergo 1.0")).toBeVisible();
  await expect(page.getByText("Rovara couldn't read this section")).toHaveCount(0);
  await keep(page, info, "ai-page-friendly-names");
});

test("a member sees no banner and no return notice, even with the facts in Code's answers", async ({ page }, info) => {
  const asked: string[] = [];
  page.on("request", (request) => { if (/\/v1\/web\/(slack|linear|github\/connections)$/u.test(new URL(request.url()).pathname)) asked.push(request.url()); });
  await serve(page, "member", { github: GITHUB_STALE, slack: STALE_SLACK, linear: LINEAR_STALE });
  await page.goto(`${ROUTES.home}?slack=result`);
  await expect(page.getByTestId("today")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId("integration-banner")).toHaveCount(0);
  await expect(page.getByTestId("connect-return-notices")).toHaveCount(0);
  expect(asked).toEqual([]);
  await keep(page, info, "member-no-banner");
});
