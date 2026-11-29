// PKG-TOKEN-UI in the browser, on the pretend Code (which checks a token's shape as Code does and forgets the value): Admin, Connections, "Private packages". Priya, the company owner, reads the steps, connects a token and
// sees who and when, replaces it, removes it, and reads Code's refusal words as Code gave them. Sam (a plain member) is never offered the card, and the route refuses him. The token is never on the page after it is sent.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { PrivatePackagesCard, ROUTES, setFakePerson, setPackageRegistries } from "./pages/index.js";

const TOKEN = "ghp_BrowserSpecFakeTokenOnly0123456789";
const GITHUB = "https://github.com/settings/tokens/new?scopes=read:packages&description=Rovara%20packages";
test.afterEach(async ({ page }) => { await setPackageRegistries(page, { reset: true }); await setFakePerson(page, "priya"); });

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
async function violations(page: Page): Promise<string[]> {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const result = await (window as unknown as { axe: { run(context: string, options: unknown): Promise<{ violations: Array<{ id: string; nodes: Array<{ target: unknown }> }> }> } }).axe.run('[data-testid="private-packages"]', { rules: { "color-contrast": { enabled: false } } });
    return result.violations.map((violation) => `${violation.id}: ${JSON.stringify(violation.nodes.map((node) => node.target))}`);
  });
}

test("the owner reads the steps, connects a token, and the card says who and when and never shows the token; the browser sent it once", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (request) => { if (request.method() !== "GET" || request.url().includes(TOKEN)) sent.push(`${request.method()} ${request.url()} ${request.postData() ?? ""}`); });
  const card = new PrivatePackagesCard(page);
  await card.open();
  await expect(card.state).toHaveText("Not connected");
  await expect(card.card).toContainText("a GitHub token that can only read your private packages");
  await expect(card.card).toContainText("Tokens (classic)");
  await expect(card.card).toContainText("Without a token, tasks still run");
  await expect(card.card.getByRole("link", { name: /GitHub's token page/u })).toHaveAttribute("href", GITHUB);
  await expect(card.token).toHaveAttribute("type", "password");
  expect(await violations(page)).toEqual([]);
  await card.fill(TOKEN, "@example-org");
  await card.button("Connect").click();
  await expect(card.state).toHaveText("Connected");
  await expect(card.card).toContainText("npm.pkg.github.com");
  await expect(card.card).toContainText("@example-org");
  await expect(card.page.getByTestId("private-packages-by")).toContainText("Connected by");
  await expect(card.token).toHaveCount(0);
  expect(await page.content()).not.toContain(TOKEN);
  expect(page.url()).not.toContain(TOKEN);
  const written = sent.filter((line) => line.includes(TOKEN));
  expect(written).toHaveLength(1);
  expect(written[0]).toMatch(/^PUT .*\/v1\/web\/company\/package-registries /u);
  await page.reload();
  await expect(card.state).toHaveText("Connected");
  expect(await page.content()).not.toContain(TOKEN);
  expect(await violations(page)).toEqual([]);
});

test("Code's refusal words show as Code gave them; the field is empty afterwards and nothing is connected", async ({ page }) => {
  const card = new PrivatePackagesCard(page);
  await card.open();
  for (const [token, words] of [
    ["ghp_toobroadFakeTokenOnly0123456789", "That token can do more than read packages."],
    ["github_pat_FineGrainedFakeOnly0123456789", "needs a classic token, not a fine-grained one."],
    ["ghp_rejectedFakeTokenOnly0123456789", "GitHub did not accept this token."],
  ] as const) {
    await card.fill(token, "@example-org");
    await card.button("Connect").click();
    await expect(card.page.getByTestId("private-packages-error")).toContainText(words);
    await expect(card.token).toHaveValue("");
    await expect(card.state).toHaveText("Not connected");
    expect(await page.content()).not.toContain(token);
    // The scope stays in the box (it is not a secret); only the token is emptied.
    await expect(card.card).toContainText("@example-org");
  }
});

test("connected: Replace shows an empty box and keeps the scopes; Remove asks first, then the card says the token is being removed and offers Connect with the old scopes", async ({ page }) => {
  await setPackageRegistries(page, { row: { state: "set", revision: 2, scopes: ["@example-org", "@example-labs"] } });
  const card = new PrivatePackagesCard(page);
  await card.open();
  await expect(card.state).toHaveText("Connected");
  await expect(card.card).toContainText("@example-org, @example-labs");
  await card.button("Replace token").click();
  await expect(card.token).toHaveValue("");
  await card.token.fill(TOKEN);
  await card.button("Replace token").click();
  await expect(card.page.getByTestId("private-packages-said")).toContainText("Token saved");
  await expect(card.token).toHaveCount(0);
  await card.button("Remove").click();
  await expect(card.page.getByTestId("private-packages-remove-confirm")).toContainText("7 days");
  await card.button("Remove token").click();
  await expect(card.state).toHaveText("Being removed");
  await expect(card.page.getByTestId("private-packages-removing")).toContainText("You can connect a new token now.");
  await expect(card.card).toContainText("@example-org");
  await card.token.fill(TOKEN);
  await card.button("Connect").click();
  await expect(card.state).toHaveText("Connected");
  expect(await page.content()).not.toContain(TOKEN);
});

test("a stale page is refused, and the card re-reads Code's state by itself", async ({ page }) => {
  const card = new PrivatePackagesCard(page);
  await card.open();
  await setPackageRegistries(page, { row: { state: "set", revision: 5, scopes: ["@example-org"] } });
  await card.fill(TOKEN, "@example-org");
  await card.button("Connect").click();
  await expect(card.page.getByTestId("private-packages-stale")).toContainText("the card was out of date");
  await expect(card.state).toHaveText("Connected");
  await expect(card.token).toHaveCount(0);
  expect(await page.content()).not.toContain(TOKEN);
});

test("a Rovara that does not serve it yet says so in one line", async ({ page }) => {
  await setPackageRegistries(page, { off: true });
  const card = new PrivatePackagesCard(page);
  await card.open();
  await expect(page.getByTestId("private-packages-absent")).toHaveText("Private package tokens aren't available on this Rovara yet.");
  await expect(card.token).toHaveCount(0);
});

test("a plain member is never offered the card, and Cloud refuses the route without asking Code", async ({ page }) => {
  await setFakePerson(page, "sam");
  await page.goto(ROUTES.admin.connections);
  await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();
  await expect(page.getByTestId("private-packages")).toHaveCount(0);
  const answer = await page.request.get("/v1/web/company/package-registries");
  expect(answer.status()).toBe(403);
  expect(JSON.stringify(await answer.json())).toContain("Only a company owner or admin");
});
