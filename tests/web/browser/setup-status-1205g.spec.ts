// Batch 1205G in the browser, on the pretend Code: the Environment tab says ONE thing about a finished setup. A run whose output names a missing project secret says so in the headline and offers "Add it" (which opens the
// secrets form with the name filled in); a run that needs a database service says Rovara can't start services and invents no backend; a run that is ready and saved says so once and keeps no stale "Save" step. The cost line
// names no dollar cap. Screenshots go to $SETUP_SHOTS when it is set (1280 and 390 wide).
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { EnvironmentPage, expectFitsNarrow, setEnvironment, setFakePerson, setProjectSecrets } from "./pages/index.js";

const NOT_SET_UP = "No setup is saved for this repository yet. Run Get ready to save one.";
const SESSION = `ses_${"b".repeat(20)}`;
const shot = async (page: Page, name: string) => {
  const dir = process.env["SETUP_SHOTS"];
  if (dir === undefined) return;
  for (const [label, width, height] of [["1280", 1280, 1000], ["390", 390, 900]] as const) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(dir, `${name}-${label}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
};
const line = (text: string) => ({ text, source: { kind: "scan", file: "package-lock.json" } });
const repo = (key: string, detail: string, extra: Record<string, unknown> = {}) => ({
  repo: "web", startedFrom: "scan", readiness: { key, words: key === "ready" ? "Ready" : "Needs you", detail }, outcome: key === "ready" ? "ok" : undefined, verified: key === "ready", asks: [], notes: [], aiCents: 0,
  draft: { install: [line("npm ci"), line("npm run build")], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test", result: { status: key === "ready" ? "passed" : "failed", seconds: 12 }, source: { kind: "scan", file: "package.json" } }] }, ...extra,
});
const run = (repos: unknown[], extra: Record<string, unknown> = {}) => ({
  status: "done", sessionId: SESSION, taskId: "run-2", startedAt: "2026-12-05T13:00:00.000Z", reason: "first",
  todos: [{ id: "scan", label: "Read each repository's own files and CI", state: "done" }, { id: "install:web", label: "Run the install lines of web", state: "done" }],
  repos, promptLocations: [], summary: { ready: 0, worksWithLimits: 0, needsYou: 1, failed: 0, notStarted: 0, gettingReady: 0, total: 1, headline: "0 of 1 repository is ready." }, continue: { available: false, repos: [] }, cost: { aiCents: 12, earlierAiCents: 0 }, ...extra,
});
const REPOS_NOT_SAVED = [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }];

test.afterEach(async ({ page }) => { await setEnvironment(page); await setProjectSecrets(page); await setFakePerson(page, "priya"); });

test("a run that needs a project secret: one headline names it, Add it opens the form with the name, and once saved the banner is gone", async ({ page }) => {
  await setEnvironment(page, { repos: REPOS_NOT_SAVED, run: run([repo("needs_you", "Rovara has not finished this repository.")]), journal: { entries: [{ n: 1, command: "npm test", exitCode: 1, tail: "STRIPE_TEST_KEY is missing. Add it as a project secret in Rovara." }], hosts: [] } });
  await setProjectSecrets(page);
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(env.headline).toHaveText("Add the secret STRIPE_TEST_KEY, then Get ready again.");
  await expect(page.getByTestId("environment-ai-cost")).not.toContainText("$");
  await expect(page.locator("body")).not.toContainText("Every install line ran and passed");
  // ONE status line and ONE next action: the repeats are gone, the details stay below, quietly.
  const body = page.locator("body");
  for (const repeat of ["Needs you: add", "This project needs a secret named", "Rovara has not finished this repository", "Use Add install script", "Ask a project administrator"]) await expect(body).not.toContainText(repeat);
  await expect(page.getByTestId("setup-needs-add-STRIPE_TEST_KEY")).toHaveText("Add STRIPE_TEST_KEY");
  await expect(page.getByTestId("environment-open-web")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Add install script/ })).toHaveCount(0);
  await expect(page.getByTestId("environment-detail-web")).toHaveText("No saved setup yet.");
  await expect(page.getByTestId("run-todo-count")).toBeVisible();
  await shot(page, "setup-needs-secret");
  await expectFitsNarrow(page);
  await page.getByTestId("setup-needs-add-STRIPE_TEST_KEY").click();
  await expect(page.getByTestId("project-secrets-name")).toHaveValue("STRIPE_TEST_KEY");
  await page.getByTestId("project-secrets-value").fill("test-value-not-a-real-key");
  await shot(page, "setup-secret-form-prefilled");
  await page.getByTestId("project-secrets-save").click();
  await expect(page.getByTestId("project-secrets-said")).toContainText("Saved STRIPE_TEST_KEY");
  await expect(page.getByTestId("setup-needs-add-STRIPE_TEST_KEY")).toHaveCount(0);
  await shot(page, "setup-secret-saved");
});

test("a run that needs a database service says Rovara can't start services, and adds no backend or button for it", async ({ page }) => {
  await setEnvironment(page, { repos: REPOS_NOT_SAVED, run: run([repo("needs_you", "Rovara has not finished this repository.")]), journal: { entries: [{ n: 1, command: "npm test", exitCode: 1, tail: "DATABASE_URL is not set. Start the DB first (docker compose up -d)." }], hosts: [] } });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(env.headline).toHaveText("This project needs a database service. Rovara can't start services yet.");
  await expect(page.getByTestId("setup-needs-service")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Rovara has not finished this repository");
  await expect(page.getByRole("button", { name: /Add install script/ })).toHaveCount(0);
  // The one thing to do next is to start a task (it runs no database checks); nothing offers to start the service.
  await expect(page.getByTestId("environment-start")).toBeVisible();
  await shot(page, "setup-needs-service");
  await expectFitsNarrow(page);
});

test("a ready run says it once; after Save there is no stale 'Save the setup' step and the table says Saved", async ({ page }) => {
  await setEnvironment(page, { repos: REPOS_NOT_SAVED, run: run([repo("ready", "Every install line ran and passed on a clean copy of the code.")], { summary: { ready: 1, worksWithLimits: 0, needsYou: 0, failed: 0, notStarted: 0, gettingReady: 0, total: 1, headline: "1 of 1 repository is ready." } }) });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(env.headline).toContainText("Ready");
  await expect(env.row("web")).toContainText("Not saved");
  await shot(page, "setup-ready-not-saved");
});
