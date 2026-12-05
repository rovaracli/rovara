// 1205: the "connections that need an owner" banner in the browser, on the pretend Code. The pretend Code's Slack and Linear are healthy, so the reads the banner makes
// (Cloud's /v1/web/slack, /v1/web/linear) are answered here with fixtures: a connected Slack workspace that has not approved the new permission, as Code's `reapprove` line
// reaches the app. Names are made up. Screenshots go to the test output (and to UX_SHOTS when set): the owner sees the banner, a member sees nothing.
import { expect, test, type Page, type TestInfo } from "@playwright/test";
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
  await expect(page.getByTestId("home")).toBeVisible();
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
  const consent = "https://slack.com/oauth/v2/authorize?client_id=1.2&scope=chat%3Awrite&redirect_uri=" + encodeURIComponent("http://127.0.0.1:18787/api/connect/slack/callback") + "&state=" + "s".repeat(43);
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
  await expect(page.getByTestId("home")).toBeVisible();
  await expect(page.getByTestId("integration-banner")).toHaveCount(0);
});

test("a member sees no banner and the page never asks about connections", async ({ page }, info) => {
  const asked: string[] = [];
  page.on("request", (request) => { if (/\/v1\/web\/(slack|linear|github\/connections)$/u.test(new URL(request.url()).pathname)) asked.push(request.url()); });
  await asRole(page, "member", STALE_SLACK);
  await page.goto(ROUTES.home);
  await expect(page.getByTestId("home")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId("integration-banner")).toHaveCount(0);
  expect(asked).toEqual([]);
  await keep(page, info, "connection-banner-member");
});
