// ENV-UI PR1 in the browser, on the pretend Code: the project's Environment tab through the real router, the real Cloud and the real routes. Priya (company owner) reads, suggests from the repository, edits and saves; Sam (a developer)
// reads only; every state Code can name is drawn; light and dark have no accessibility violations. Screenshots go to $ENV_UI_SHOTS when it is set.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { EnvironmentPage, PROJECT, ROUTES, environmentRunCalls, environmentSaves, savedRow, setEnvironment, setFakePerson } from "./pages/index.js";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const NOT_SET_UP = "No setup is saved for this repository yet. Run Get ready to save one.";
const rows = () => [
  { repo: "web", state: "not_set_up", words: NOT_SET_UP }, savedRow("api", 1, ["npm ci", "npm run build"]),
  { repo: "legacy", state: "unreadable", words: "The saved setup for this repository could not be read." },
  { repo: "moved", state: "address_changed", words: "This repository is at another address than the one its saved setup was made for." },
];
const scan = { repo: "web", commit: "c".repeat(40), state: "read", scannerVersion: "1", digest: "d".repeat(64), ecosystems: [], versions: [], browserDownloads: [], registries: [], notes: [],
  install: [{ text: "npm ci", source: { kind: "scan", file: "package-lock.json" } }, { text: "npm run build", source: { kind: "ci", file: ".github/workflows/ci.yml" } }],
  checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test", source: { kind: "scan", file: "package.json" } }] };
const violations = (page: Page) => page.evaluate(async () => (await (window as unknown as { axe: { run(): Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run()).violations.map(violation => `${violation.id}: ${violation.nodes.map(node => node.html.slice(0, 160)).join(" | ")}`));
const settled = (page: Page) => expect(page.getByRole("dialog")).toHaveCSS("opacity", "1");
const shot = async (page: Page, name: string) => { const dir = process.env["ENV_UI_SHOTS"]; if (dir !== undefined) await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true }); };

test.afterEach(async ({ page }) => { await setEnvironment(page); await setFakePerson(page, "priya"); });

test("the owner sees every state in Code's words, edits api's install script and saves it once over the revision she opened", async ({ page }) => {
  await setEnvironment(page, { repos: rows() });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(env.headline).toHaveText("1 of 4 repositories have a saved setup.");
  await expect(env.row("web")).toContainText("Not set up");
  await expect(env.row("web")).toContainText("No saved setup yet. Use Add install script to save one.");
  await expect(env.row("web")).not.toContainText("Get ready");
  await expect(env.row("api")).toContainText("Revision 1. 2 install lines and 1 check saved with this script.");
  await expect(env.row("legacy")).toContainText("Can't read");
  await expect(env.row("moved")).toContainText("Other address");
  // The badge shows its whole word (it was cut to "Other addre...").
  expect(await env.row("moved").locator(".mantine-Badge-label").evaluate(label => label.scrollWidth <= label.clientWidth)).toBe(true);
  await expect(env.openScript("legacy")).toHaveCount(0);
  await expect(env.openScript("moved")).toHaveCount(0);
  await page.evaluate(axeSource);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme);
    expect(await violations(page)).toEqual([]);
    await shot(page, `environment-admin-${colorScheme}`);
  }
  await env.openScript("api").click();
  await expect(env.text).toHaveValue("npm ci\nnpm run build");
  await env.text.fill("npm ci\nnpm run build\nnpm run lint");
  await settled(page);
  for (const colorScheme of ["light", "dark"] as const) { await page.emulateMedia({ colorScheme }); await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme); await page.waitForTimeout(400); expect(await violations(page)).toEqual([]); await shot(page, `environment-edit-${colorScheme}`); }
  await env.save.click();
  await expect(page.getByTestId("environment-saved")).toHaveText("Saved the install script for api as revision 2.");
  await expect(env.row("api")).toContainText("Revision 2. 3 install lines and 1 check saved with this script.");
  const saves = await environmentSaves(page);
  expect(saves).toHaveLength(1);
  expect(saves[0]).toMatchObject({ repo: "api", person: "priya", body: { expectedRevision: 1, install: [{ text: "npm ci" }, { text: "npm run build" }, { text: "npm run lint" }], checks: [{ id: "unit", label: "Unit tests", text: "npm test", kind: "test" }] } });
});

test("a repository with no saved setup: Suggest from repo fills what its files say, with where each line came from, and the person saves it", async ({ page }) => {
  await setEnvironment(page, { repos: [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }], scans: { web: { body: scan } } });
  const env = new EnvironmentPage(page);
  await env.open();
  await env.openScript("web").click();
  await env.suggest.click();
  await expect(env.text).toHaveValue("npm ci\nnpm run build");
  await expect(page.getByTestId("found-line")).toHaveText(["npm ci found in package-lock.json", "npm run build from the CI file .github/workflows/ci.yml"]);
  await settled(page);
  await page.evaluate(axeSource);
  for (const colorScheme of ["light", "dark"] as const) { await page.emulateMedia({ colorScheme }); await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme); await page.waitForTimeout(400); expect(await violations(page)).toEqual([]); await shot(page, `environment-suggest-${colorScheme}`); }
  await env.save.click();
  await expect(env.row("web")).toContainText("Revision 1. 2 install lines and 1 check saved with this script.");
  expect((await environmentSaves(page))[0]).toMatchObject({ repo: "web", body: { expectedRevision: 0, install: [{ text: "npm ci" }, { text: "npm run build" }], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test" }] } });
});

test("a Code that does not serve the scan: the action goes away and the person can still type a script and save it", async ({ page }) => {
  await setEnvironment(page, { repos: [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }] });
  const env = new EnvironmentPage(page);
  await env.open();
  await env.openScript("web").click();
  await env.suggest.click();
  await expect(env.suggest).toHaveCount(0);
  await env.text.fill("make setup");
  await env.save.click();
  await expect(env.row("web")).toContainText("Revision 1. 1 install line and 0 checks saved with this script. The checks tasks run are listed in How we work.");
});

test("a save over a stale revision shows Code's words, keeps what she typed, and Reload reads again", async ({ page }) => {
  await setEnvironment(page, { repos: [savedRow("web", 1, ["npm ci"])], failPut: { status: 409, code: "CHANGE_STALE", message: "The Environment changed since you opened it. Reload it and try again." } });
  const env = new EnvironmentPage(page);
  await env.open();
  await env.openScript("web").click();
  await env.text.fill("npm ci\nmy line");
  await env.save.click();
  await expect(page.getByTestId("install-refused")).toContainText("The Environment changed since you opened it. Reload it and try again.");
  await expect(env.text).toHaveValue("npm ci\nmy line");
  await page.getByRole("button", { name: "Reload" }).click();
  await expect(page.getByTestId("install-note")).toContainText("Reloaded. The saved setup is now revision 1; your lines are unchanged.");
  await expect(page.getByTestId("install-newer")).toContainText("Saved now (revision 1), by someone else:");
  await expect(page.getByTestId("newer-line")).toHaveText(["npm ci"]);
  await expect(env.text).toHaveValue("npm ci\nmy line");
});

test("a developer reads the same table and the script, with no way to save or suggest", async ({ page }) => {
  await setFakePerson(page, "sam");
  await setEnvironment(page, { repos: [savedRow("web", 1, ["npm ci", "npm run build"])] });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(env.row("web")).toContainText("Saved");
  await expect(page.getByTestId("environment-start")).toBeVisible();
  await env.openScript("web").click();
  await expect(env.text).toHaveValue("npm ci\nnpm run build");
  await expect(env.text).toHaveJSProperty("readOnly", true);
  await expect(page.getByTestId("install-member-note")).toHaveText("A project admin can change this.");
  await settled(page);
  await expect(env.save).toHaveCount(0);
  await expect(env.suggest).toHaveCount(0);
  await page.evaluate(axeSource);
  for (const colorScheme of ["light", "dark"] as const) { await page.emulateMedia({ colorScheme }); await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme); await page.waitForTimeout(400); expect(await violations(page)).toEqual([]); await shot(page, `environment-member-${colorScheme}`); }
});

test("a read that fails says so with Try again, and an old ?tab=setup address opens the Environment tab", async ({ page }) => {
  await setEnvironment(page, { failRead: { status: 500, code: "RUNTIME_UNAVAILABLE", message: "x" } });
  await page.goto(`${ROUTES.project(PROJECT)}?tab=setup`);
  await expect(page.getByTestId("environment-failed")).toContainText("Couldn't read the environment. Try again.");
  await expect(page.getByRole("tab", { name: "Environment" })).toHaveAttribute("aria-selected", "true");
  await setEnvironment(page, { repos: [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }] });
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(new EnvironmentPage(page).headline).toHaveText("No setup is saved yet.");
});

// ---- ENV-UI PR2: the Get ready run on the tab
const line = (text: string, kind = "scan", file = "package-lock.json") => ({ text, source: { kind, file } });
const runRepo = (repo: string, key: string, extra: Record<string, unknown> = {}) => ({
  repo, startedFrom: "scan", readiness: { key, words: key === "ready" ? "Ready" : key === "needs_you" ? "Needs you" : "Works with limits", detail: key === "ready" ? "Every install line ran and passed on a clean copy of the code." : "The setup is a draft; it was not fully proved on a clean copy." },
  outcome: key === "ready" ? "ok" : undefined, verified: key === "ready", asks: [], notes: [], aiCents: 0,
  draft: { install: [line("npm ci"), line("npm run build", "ci", ".github/workflows/ci.yml")], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test", result: { status: "passed", seconds: 12 }, source: { kind: "scan", file: "package.json" } }] },
  ...extra,
});
const todos = [{ id: "scan", label: "Read each repository's own files and CI", state: "done" }, { id: "install:web", label: "Run the install lines of web", state: "done" }, { id: "report", label: "Report what is ready", state: "done" }];
const finished = (repos: unknown[]) => ({ status: "done", sessionId: "run-1", taskId: "run-1", todos, repos, cost: { aiCents: 0 } });

test("the owner presses Get ready, reads what Rovara proposes for each repository, and saves both with one press: one PUT each", async ({ page }) => {
  await setEnvironment(page, {
    repos: [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }, { repo: "api", state: "not_set_up", words: NOT_SET_UP }],
    run: { status: "none", todos: [], repos: [], cost: { aiCents: 0 } },
    afterStart: finished([runRepo("web", "ready"), runRepo("api", "works_with_limits", { notes: ["System packages were not installed."] })]),
    journal: { entries: [{ n: 1, command: "npm ci", exitCode: 0, tail: "added 12 packages" }], hosts: [] },
  });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(env.run).toHaveCount(0);
  await env.getReady.click();
  await expect(env.run).toBeVisible();
  await expect(page.getByTestId("run-todo-count")).toHaveText("3 of 3 steps done");
  await expect(page.getByTestId("run-draft-web")).toContainText("passed (took 12 s)");
  await expect(page.getByTestId("run-repo-web")).toContainText("Ready");
  await expect(page.getByTestId("run-repo-api")).toContainText("Works with limits");
  await expect(page.getByTestId("run-draft-web")).toContainText("npm run build from the CI file .github/workflows/ci.yml");
  await page.getByRole("button", { name: "Show commands" }).click();
  await expect(page.getByTestId("run-command")).toContainText("npm ci");
  await page.evaluate(axeSource);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme);
    await page.waitForTimeout(400);
    expect(await violations(page)).toEqual([]);
    await shot(page, `environment-run-${colorScheme}`);
  }
  await page.getByTestId("run-save").click();
  await expect(env.row("web")).toContainText("Revision 1. 2 install lines and 1 check saved with this script.");
  await expect(env.row("api")).toContainText("Revision 1. 2 install lines and 1 check saved with this script.");
  await expect(page.getByTestId("run-saved-web")).toBeVisible();
  const saves = await environmentSaves(page);
  expect(saves.map(save => save.repo).sort()).toEqual(["api", "web"]);
  expect(saves[0]!.body).toMatchObject({ expectedRevision: 0, install: [{ text: "npm ci" }, { text: "npm run build" }], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test" }] });
  expect(JSON.stringify(saves)).not.toContain("source");
  expect((await environmentRunCalls(page)).starts).toHaveLength(1);
});

test("a developer reads the run and is told to wait for a project admin: no Get ready, Stop, Review or Save", async ({ page }) => {
  await setFakePerson(page, "sam");
  await setEnvironment(page, { repos: [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }], run: finished([runRepo("web", "ready")]) });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(page.getByTestId("run-repo-web")).toContainText("Ready");
  await expect(page.getByTestId("run-waiting")).toHaveText("Waiting for a project admin to save.");
  for (const id of ["run-save", "run-review-web", "environment-get-ready", "run-stop"]) await expect(page.getByTestId(id)).toHaveCount(0);
  await page.evaluate(axeSource);
  for (const colorScheme of ["light", "dark"] as const) { await page.emulateMedia({ colorScheme }); await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme); await page.waitForTimeout(400); expect(await violations(page)).toEqual([]); await shot(page, `environment-run-member-${colorScheme}`); }
});

test("while it runs the owner can stop it; what needs a person is named and not saved; Code's refusal to start shows its words", async ({ page }) => {
  await setEnvironment(page, {
    repos: [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }],
    run: { ...finished([runRepo("web", "needs_you", { asks: [{ kind: "token", name: "NPM_TOKEN", host: "registry.example" }] })]), status: "running", cost: { aiCents: 40 } },
  });
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(page.getByTestId("run-status")).toHaveText("Rovara is getting this project ready.");
  await expect(page.getByTestId("run-ask")).toContainText("A token for a private package registry is needed. NPM_TOKEN (registry.example)");
  await expect(page.getByTestId("run-cost")).toHaveText("AI used so far: $0.40");
  await expect(env.getReady).toBeDisabled();
  await page.getByTestId("run-stop").click();
  await expect(page.getByTestId("run-status")).toHaveText("The run was stopped.");
  expect((await environmentRunCalls(page)).stops).toHaveLength(1);
  await expect(page.getByTestId("run-save")).toHaveCount(0);
  await setEnvironment(page, { repos: [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }], run: { status: "none", todos: [], repos: [], cost: { aiCents: 0 } }, failStart: { status: 409, code: "WORKSPACE_BUSY", message: "Rovara is already getting this project ready." } });
  await env.open();
  await env.getReady.click();
  await expect(page.getByTestId("environment-start-failed")).toHaveText("Rovara is already getting this project ready.");
});
