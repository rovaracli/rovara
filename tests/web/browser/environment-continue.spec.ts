// PR2b (SESSION-2) in the browser, on the pretend Code: the Get ready run with Continue, the message box for a run that is going and the end report, through the real router, the real Cloud and the real routes.
// States: running (the owner sees the message box, a developer does not), finished with the report and Continue, Continue unavailable (all ready), and a Code without Continue (no new control at all).
// Light and dark have no accessibility violations. Screenshots go to $ENV_UI_SHOTS when it is set.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { EnvironmentPage, environmentRunCalls, setEnvironment, setFakePerson } from "./pages/index.js";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const NOT_SET_UP = "No setup is saved for this repository yet. Run Get ready to save one.";
const SESSION = `ses_${"a".repeat(20)}`;
const violations = (page: Page) => page.evaluate(async () => (await (window as unknown as { axe: { run(): Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run()).violations.map(violation => `${violation.id}: ${violation.nodes.map(node => node.html.slice(0, 120)).join(" | ")}`));
const shot = async (page: Page, name: string) => { const dir = process.env["ENV_UI_SHOTS"]; if (dir !== undefined) await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true }); };
const bothThemes = async (page: Page, name: string) => {
  await page.evaluate(axeSource);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme);
    await page.waitForTimeout(400);
    expect(await violations(page)).toEqual([]);
    await shot(page, `${name}-${colorScheme}`);
  }
};
const line = (text: string, kind = "scan", file = "package-lock.json") => ({ text, source: { kind, file } });
const repo = (name: string, key: string, extra: Record<string, unknown> = {}) => ({
  repo: name, startedFrom: "scan", readiness: { key, words: key === "ready" ? "Ready" : key === "not_started" ? "Not started" : key === "failed" ? "Could not get ready" : "Works with limits", detail: key === "ready" ? "Every install line ran and passed on a clean copy of the code." : "Rovara has not finished this repository." },
  outcome: key === "ready" ? "ok" : undefined, verified: key === "ready", asks: [], notes: [], aiCents: 0,
  draft: { install: [line("npm ci"), line("npm run build", "ci", ".github/workflows/ci.yml")], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test", result: { status: "passed", seconds: 12 }, source: { kind: "scan", file: "package.json" } }] },
  ...extra,
});
const REPOS = [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }, { repo: "api", state: "not_set_up", words: NOT_SET_UP }];
const summary = (ready: number) => ({ ready, worksWithLimits: 0, needsYou: 0, failed: 2 - ready, notStarted: 0, gettingReady: 0, total: 2, headline: `${String(ready)} of 2 repositories are ready.` });
const run = (status: string, repos: unknown[], extra: Record<string, unknown> = {}) => ({
  status, sessionId: SESSION, taskId: "run-1", startedAt: "2026-11-29T13:00:00.000Z", reason: "first",
  todos: [{ id: "scan", label: "Read each repository's own files and CI", state: "done" }, { id: "kept:web", label: "Kept from the earlier run: web", state: "done" }, { id: "install:api", label: "Run the install lines of api", state: status === "running" ? "doing" : "skipped" }, { id: "report", label: "Report what is ready", state: "todo" }],
  repos, promptLocations: [], summary: summary(1), continue: { available: status !== "running", repos: ["api"] }, cost: { aiCents: 40, earlierAiCents: 110 }, ...extra,
});
const report = {
  headline: "1 of 2 repositories are ready.",
  validation: [{ repo: "web", install: "passed", checks: { passed: 1, failed: 0, slow: 0, notRun: 0, total: 1 }, cleanCopy: "checked", sources: "1 found in the repository's files, 1 from CI" }, { repo: "api", install: "not_run", checks: { passed: 0, failed: 0, slow: 0, notRun: 0, total: 0 }, cleanCopy: "not_checked", sources: "" }],
  actionRequired: [{ repo: "web", fix: "save", words: "Review the setup Rovara found and save it." }, { repo: "api", fix: "continue", words: "Press Continue to run the repositories that are not finished." }],
};
const kept = repo("web", "ready", { carriedFrom: "run-0", baseRevision: 0, change: "new" });

test.afterEach(async ({ page }) => { await setEnvironment(page); await setFakePerson(page, "priya"); });

test("a run that is going: the owner can tell Rovara something and reads Code's delivery words; the cost shows this run and the earlier ones", async ({ page }) => {
  await setEnvironment(page, { repos: REPOS, run: run("running", [kept, repo("api", "not_started", { draft: undefined })]), messageAnswer: { status: 200, body: { messageId: "msg_aaaaaaaaaaaaaaaaaaaa", kind: "steer", delivery: { state: "delivered", at: "2026-11-29T13:01:00.000Z", reason: "kept for the next fix" } } } });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(page.getByTestId("run-status")).toHaveText("Rovara is getting this project ready.");
  await expect(page.getByTestId("run-cost")).toHaveText("AI used: $0.40 in this run, $1.10 before.");
  await expect(page.getByTestId("run-kept-web")).toHaveText("Kept from the earlier run");
  await expect(page.getByTestId("run-continue")).toHaveCount(0);
  await expect(page.getByTestId("run-message-send")).toBeDisabled();
  await page.getByTestId("run-message-text").fill("use pnpm for api");
  await bothThemes(page, "session2-running-admin");
  await page.getByTestId("run-message-send").click();
  await expect(page.getByTestId("run-message-sent")).toHaveText("Delivered: kept for the next fix use pnpm for api");
  const calls = await environmentRunCalls(page);
  expect(calls.messages).toHaveLength(1);
  expect(calls.messages[0]).toMatchObject({ session: SESSION, person: "priya", body: { kind: "steer", text: "use pnpm for api" } });
  await shot(page, "session2-running-admin-sent");
});

test("a company admin who did not start the run is refused by Code, sees its words and the way forward", async ({ page }) => {
  await setEnvironment(page, { repos: REPOS, run: run("running", [kept, repo("api", "not_started", { draft: undefined })]), messageAnswer: { status: 403, body: { error: { code: "SESSION_LEVEL_REQUIRED", message: "You need to be able to use this session to message it." } } } });
  const env = new EnvironmentPage(page);
  await env.open();
  await page.getByTestId("run-message-text").fill("try pnpm");
  await page.getByTestId("run-message-send").click();
  await expect(page.getByTestId("run-message-refused")).toContainText("You need to be able to use this session to message it.");
  await expect(page.getByTestId("run-message-stop-first")).toHaveText("To change what Rovara does, press Stop, then Continue with a note.");
  await bothThemes(page, "session2-running-refused");
});

test("a developer reads a run that is going: the summary and the kept chip, but no message box and no Stop", async ({ page }) => {
  await setFakePerson(page, "sam");
  await setEnvironment(page, { repos: REPOS, run: run("running", [kept, repo("api", "not_started", { draft: undefined })]) });
  const env = new EnvironmentPage(page);
  await env.open();
  // One headline for the tab (the result), not a second line of Code's counts under it.
  await expect(env.headline).toHaveText("Rovara is getting this project ready.");
  await expect(page.getByTestId("run-headline")).toHaveCount(0);
  await expect(page.getByTestId("run-kept-web")).toBeVisible();
  for (const id of ["run-message", "run-stop", "run-continue"]) await expect(page.getByTestId(id)).toHaveCount(0);
  await bothThemes(page, "session2-running-member");
});

test("after a stop: the report in Code's words, Continue says at least how many repositories run and what it may cost, and one press sends continueOf with the note", async ({ page }) => {
  await setEnvironment(page, {
    repos: REPOS, run: run("stopped", [kept, repo("api", "not_started", { draft: undefined })], { report }),
    afterStart: run("running", [kept, repo("api", "not_started", { draft: undefined })], { taskId: "run-2" }),
    startAnswer: { sessionId: SESSION, taskId: "run-2", repos: [{ repo: "api", startedFrom: "scan" }], carried: [{ repo: "web" }] },
  });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(env.headline).toHaveText("The run was stopped before it finished.");
  await expect(page.getByTestId("run-headline")).toHaveCount(0);
  await expect(page.getByTestId("run-report-web")).toContainText("Install lines passed");
  await expect(page.getByTestId("run-report-web")).toContainText("Checked on a clean copy");
  await expect(page.getByTestId("run-report-api")).toContainText("Skipped");
  await expect(page.getByTestId("run-action-api")).toHaveText("api (Continue) Press Continue to run the repositories that are not finished.");
  await expect(page.getByTestId("run-continue-left")).toHaveText("Continue runs at least 1 repository: api.");
  await expect(page.getByTestId("run-continue-cost")).toHaveText("Free unless a step needs fixing.");
  await page.getByTestId("run-continue-note").fill("api needs the private registry flag");
  await bothThemes(page, "session2-stopped-report-continue");
  await page.getByTestId("run-continue-press").click();
  await expect(page.getByTestId("environment-continued")).toHaveText("Continuing: 1 to run, 1 kept from the earlier run.");
  await expect(page.getByTestId("run-status")).toHaveText("Rovara is getting this project ready.");
  const starts = (await environmentRunCalls(page)).starts as Array<Record<string, unknown>>;
  expect(starts).toHaveLength(1);
  expect(starts[0]).toMatchObject({ continueOf: "run-1", note: "api needs the private registry flag" });
});

test("a run where everything is ready: the report says nothing is left, and there is no Continue", async ({ page }) => {
  await setEnvironment(page, { repos: REPOS, run: run("done", [kept, repo("api", "ready", { baseRevision: 0, change: "new" })], { summary: summary(2), continue: { available: false, repos: [] }, report: { ...report, headline: "All 2 repositories are ready.", actionRequired: [] }, cost: { aiCents: 0 } }) });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(page.getByTestId("run-report-nothing")).toHaveText("Nothing is left to do.");
  await expect(page.getByTestId("run-continue")).toHaveCount(0);
  await bothThemes(page, "session2-done-nothing-left");
});

test("a Code without Continue (its read has no continue member): the run is drawn as before and none of the new controls appear", async ({ page }) => {
  const older = { status: "stopped", sessionId: SESSION, taskId: "run-1", startedAt: "2026-11-29T13:00:00.000Z", todos: [], repos: [repo("web", "ready"), repo("api", "not_started", { draft: undefined })], cost: { aiCents: 0 } };
  await setEnvironment(page, { repos: REPOS, run: older });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(page.getByTestId("run-repo-web")).toContainText("Ready");
  for (const id of ["run-continue", "run-message", "run-report", "run-headline"]) await expect(page.getByTestId(id)).toHaveCount(0);
  await bothThemes(page, "session2-older-code");
});
