import { createHash } from "node:crypto";
import { expect, test, type Page, type Route } from "@playwright/test";
import { HowWeWorkPage, NewSessionPage, PROJECT, ROUTES, SessionPage, ShellPage, startsInThisTab } from "./pages/index.js";
import { howWeWorkView } from "../support/how-we-work-view.js";

// Release 2, Cloud parts: (1) How we work shows where each project rule is from (the repository's .rovara/playbook.yaml, or kept in Rovara), its repo, and where the two overlap; the file's rules are read only and
// only the rules kept in Rovara are edited. (2) The task page splits review results into Must fix and Notes, shows round two's Fixed / Not fixed with evidence, and says plainly when a task stopped with serious
// findings open. The pretend Code serves neither new field, so each spec answers the page's reads itself. `R2_SHOT_DIR` (set by hand) saves light-mode screenshots.
const SHOTS = process.env["R2_SHOT_DIR"];
const OVERLAP = "The repository's file and Rovara both give instructions here. The agent is told both; check they agree.";
const FILE = { source: "project", locked: false, from: "repo" }, kept = (id: string, over: Record<string, unknown> = {}) => ({ source: "project", locked: false, from: "app", id, ...over });
const KEPT = { version: 3, rules: [{ id: "r1", text: "Every change adds or updates a test." }, { id: "r2", text: "Use the api repo's own formatter.", stage: "build", repo: "api" }] };

async function light(page: Page): Promise<void> {
  await page.addInitScript(() => { try { localStorage.setItem("rovara.theme", "light"); } catch { /* none */ } });
  await page.emulateMedia({ colorScheme: "light" });
}
const json = (route: Route, body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
/** The project's overview as the pretend Code serves it, with the repositories and the person's right to change settings as the spec says. */
async function overview(page: Page, over: { repositories?: number; canEditSettings?: boolean }): Promise<void> {
  await page.route(`**/v1/web/projects/${PROJECT}/overview`, async (route) => {
    const response = await route.fetch(), body = await response.json() as { project: { repositories: Array<Record<string, unknown>> }; you: Record<string, unknown> };
    const extra = Math.max(0, (over.repositories ?? 1) - body.project.repositories.length);
    for (let index = 0; index < extra; index++) body.project.repositories.push({ fullName: `example/service-${String(index + 2)}`, defaultBranch: "main" });
    if (over.canEditSettings !== undefined) body.you["canEditSettings"] = over.canEditSettings;
    await json(route, body);
  });
}
async function serveRules(page: Page, rules: { status: number; body: unknown } = { status: 200, body: KEPT }): Promise<Array<Record<string, unknown>>> {
  const saves: Array<Record<string, unknown>> = [];
  await page.route(`**/v1/web/projects/${PROJECT}/rules`, async (route) => {
    if (route.request().method() === "PUT") { saves.push(route.request().postDataJSON() as Record<string, unknown>);await json(route, { ...KEPT, version: 4 }); } else await json(route, rules.body, rules.status);
  });
  return saves;
}
async function serveHow(page: Page, over: Record<string, unknown> = {}): Promise<void> {
  const base = howWeWorkView();
  const stages = base.stages.map((stage) => stage.id === "build" ? { ...stage, knows: { ...stage.knows, instructions: [
    { value: "Run the repository's linter before finishing.", ...FILE },
    { value: "Use the api repo's own formatter.", ...kept("r2", { repo: "api" }) },
    { value: "Every change adds or updates a test.", ...kept("r1") },
  ] } } : stage);
  const view = { ...base, project: PROJECT, rules: [{ value: "Keep changes small.", ...FILE }, { value: "Every change adds or updates a test.", ...kept("r1") }], stages, overlaps: [{ scope: "project", note: OVERLAP }, { scope: "build", note: OVERLAP }], ...over };
  await page.route(`**/v1/web/projects/${PROJECT}/how-we-work`, (route) => json(route, view));
}
async function shot(page: Page, name: string, around: ReturnType<Page["locator"]>): Promise<void> {
  if (SHOTS === undefined) return;
  await page.setViewportSize({ width: 1440, height: 1100 });
  await around.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
}

test.describe("How we work: project rules by source", () => {
  test("mixed sources, a repo on each rule of a project with more than one repo, an overlap with a link, and the file's rules read only", async ({ page }) => {
    await light(page);
    await overview(page, { repositories: 2, canEditSettings: true });
    await serveHow(page);
    await serveRules(page);
    const hww = new HowWeWorkPage(page);
    await hww.open(PROJECT, "?tab=how-we-work&step=build");
    const build = hww.panel("4 · Build");
    await expect(build).toBeVisible();
    const rules = build.getByRole("list", { name: "Project rules for Build" });
    await expect(rules.getByText("Repo file", { exact: true })).toHaveCount(1);
    await expect(rules.getByText("Repo file", { exact: true })).toHaveAttribute("title", "From the repo file (.rovara/playbook.yaml)");
    await expect(rules.getByText("Kept in Rovara")).toHaveCount(3);
    await expect(rules.getByTestId("rule-repo")).toHaveText(["All repos", "Repo: api", "All repos"]);
    await expect(rules.getByTestId("rule-readonly")).toHaveText("Change this in the repository.");
    await expect(rules.getByTestId("rule-overlap").first()).toContainText("Overlaps with a rule");
    // The link goes to the other rule's own row.
    const first = rules.getByRole("listitem").filter({ hasText: "Use the api repo's own formatter." });
    await first.getByRole("link", { name: "See the repo-file rule" }).click();
    await expect(rules.getByRole("listitem").filter({ hasText: "Run the repository's linter" })).toBeInViewport();
    await shot(page, "how-we-work-mixed-sources-overlap-light", build);
  });

  test("a project admin edits the rules kept in Rovara and the save goes to Rovara's rules only", async ({ page }) => {
    await light(page);
    await overview(page, { repositories: 1, canEditSettings: true });
    await serveHow(page);
    const saves = await serveRules(page);
    const hww = new HowWeWorkPage(page);
    await hww.open(PROJECT, "?tab=how-we-work&step=build");
    await page.getByRole("button", { name: "Add or edit rules kept in Rovara" }).click();
    const editor = page.getByTestId("kept-rules-editor");
    await expect(editor.getByTestId("kept-rule-draft")).toHaveCount(2);
    await editor.getByRole("textbox", { name: "Rule 1" }).fill("Every change adds or updates a test, always.");
    await shot(page, "how-we-work-edit-rules-kept-in-rovara-light", editor);
    await editor.getByRole("button", { name: "Save rules" }).click();
    await expect(editor.getByTestId("kept-rules-saved")).toBeVisible();
    expect(saves).toHaveLength(1);
    expect(saves[0]).toMatchObject({ expectedVersion: 3, rules: [{ id: "r1", text: "Every change adds or updates a test, always." }, { id: "r2", stage: "build", repo: "api" }] });
  });

  test("a viewer reads every rule and can change none", async ({ page }) => {
    await light(page);
    await overview(page, { repositories: 2, canEditSettings: false });
    await serveHow(page);
    await serveRules(page);
    const hww = new HowWeWorkPage(page);
    await hww.open(PROJECT, "?tab=how-we-work&step=build");
    const build = hww.panel("4 · Build");
    await expect(build.getByRole("list", { name: "Project rules for Build" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Edit|Add or edit/u })).toHaveCount(0);
    await expect(build.getByTestId("rule-cannot-edit").first()).toHaveText("Only a project admin or a company owner or admin can change this.");
    await expect(build.getByTestId("rule-readonly")).toHaveText("Change this in the repository.");
    await shot(page, "how-we-work-viewer-read-only-light", build);
  });
});

// ---- The task page ----
const REPOSITORIES = [{ repositoryId: "example/web", commitSha: "c".repeat(40), treeSha: "d".repeat(40) }];
const DIGEST = createHash("sha256").update(JSON.stringify({ schemaVersion: 1, repositories: REPOSITORIES })).digest("hex");
const REVIEW_STEP = { id: "review", kind: "review", reviewers: ["code", "security"], onFindings: { backTo: "build", maxRounds: 3 } };
const PROGRAM = { steps: [{ id: "plan", kind: "plan" }, { id: "build", kind: "build" }, { id: "check", kind: "check" }, REVIEW_STEP] };
const serious = { origin: "INTRODUCED", severity: "MEDIUM", file: "src/billing.ts", line: 42, text: "The webhook retry sends the charge twice when the first attempt times out." };
const second = { origin: "INTRODUCED", severity: "MEDIUM", file: "src/billing.ts", text: "The retry delay is never capped." };
const fresh = { origin: "INTRODUCED", severity: "MEDIUM", file: "src/billing.ts", text: "The retry has no test for a timeout on the second attempt." };
const note = { origin: "INTRODUCED", severity: "LOW", blocking: false, text: "The helper name retryIt could say what it retries." };
const report = (role: string, findings: Array<Record<string, unknown>>, extra: Record<string, unknown> = {}) => ({ candidateDigest: DIGEST, operationId: "6a756d44-f9d4-43f2-bc1c-8298e1296d5b", provider: "amazon-bedrock", readOnly: true, recordedAt: "2026-12-03T10:00:00.000Z", role, status: findings.some((finding) => finding["blocking"] !== false) ? "FINDINGS" : "PASS", version: "us.anthropic.claude-sonnet-4-6", findings, ...extra });

/** Opens the pretend Code's plan task with its workflow replaced by one that holds the reviews the spec names. */
async function openReviewed(page: Page, workflow: Record<string, unknown>): Promise<SessionPage> {
  await light(page);
  // The task's workflow reaches the page in the session read and in the task reads: every JSON answer that holds a task gets the reviews the spec names.
  const patch = (value: unknown): void => {
    if (Array.isArray(value)) { value.forEach(patch);return; }
    if (typeof value !== "object" || value === null) return;
    const record = value as Record<string, unknown>;
    if (typeof record["taskId"] === "string" && typeof record["status"] === "string") {
      const flow = typeof record["workflow"] === "object" && record["workflow"] !== null ? record["workflow"] as Record<string, unknown> : { revision: 1, round: 1 };
      record["workflow"] = { ...flow, candidate: { schemaVersion: 1, digest: DIGEST, repositories: REPOSITORIES }, program: PROGRAM, programStepId: "review", ...workflow };
    }
    Object.values(record).forEach(patch);
  };
  await page.route(/\/v1\/web\/(sessions|tasks|involved|decisions)/u, async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    const response = await route.fetch(), text = await response.text();
    try { const body: unknown = JSON.parse(text);patch(body);return await route.fulfill({ response, body: JSON.stringify(body) }); } catch { return route.fulfill({ response, body: text }); }
  });
  await page.goto(ROUTES.home);
  const composer = new NewSessionPage(page);
  await new ShellPage(page).newSession.click();
  await composer.request.fill("Cap the invoice export retry delay");
  await composer.selectProject(PROJECT);
  await startsInThisTab(page, () => composer.start.click());
  const task = new SessionPage(page);
  await task.details();
  return task;
}
async function results(page: Page, task: SessionPage) {
  await task.openSection("More about this task");
  const region = page.getByTestId("review-results");
  await expect(region).toBeVisible();
  return region;
}

test.describe("Task page: review results", () => {
  // The task page keeps polling its session; a poll still in flight when the test ends must not fail the test. Every assertion has already run.
  test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: "ignoreErrors" }); });

  test("round one: Must fix (sent back to Build) apart from Notes (added to the pull request)", async ({ page }) => {
    const task = await openReviewed(page, { stage: "REVIEW", state: "WAITING", reviews: [report("CRITIC", [serious, note]), report("SECURITY", [])] });
    const region = await results(page, task);
    await expect(region.getByRole("list", { name: "Must fix (sent back to Build)" })).toContainText(serious.text);
    await expect(region.getByRole("list", { name: "Must fix (sent back to Build)" })).not.toContainText(note.text);
    await expect(region.getByRole("list", { name: "Notes (added to the pull request)" })).toContainText(note.text);
    await shot(page, "review-results-round-one-light", region);
  });

  test("round two: each earlier serious finding is Fixed or Not fixed, with its evidence", async ({ page }) => {
    const task = await openReviewed(page, { stage: "REVIEW", state: "WAITING", programRounds: { review: 2 },
      earlierReview: { findings: [{ role: "CRITIC", text: serious.text, file: serious.file, line: serious.line }, { role: "CRITIC", text: second.text, file: second.file }] },
      reviews: [report("CRITIC", [serious, fresh, note], { earlier: [{ n: 1, status: "not_fixed", evidence: "src/billing.ts line 42 still calls charge() inside the retry loop." }, { n: 2, status: "fixed", evidence: "The delay is now capped at 30 seconds in src/billing.ts." }] }), report("SECURITY", [])] });
    const region = await results(page, task);
    const rows = region.getByTestId("review-earlier");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText("Not fixed");
    await expect(rows.nth(0)).toContainText("Evidence: src/billing.ts line 42 still calls charge() inside the retry loop.");
    await expect(rows.nth(1)).toContainText("Fixed");
    await expect(rows.nth(1)).toContainText("Evidence: The delay is now capped at 30 seconds");
    // Each item once: the not-fixed finding is under Earlier only, Must fix holds the new one.
    await expect(region.getByText(serious.text)).toHaveCount(1);
    await expect(region.getByRole("list", { name: "Must fix (sent back to Build)" })).toContainText(fresh.text);
    await shot(page, "review-results-round-two-fixed-not-fixed-light", region);
  });

  test("stopped at the round limit with serious findings open: says so, never clean", async ({ page }) => {
    const task = await openReviewed(page, { stage: "REVIEW", state: "BLOCKED", blockReason: "the code review did not pass", programRounds: { review: 3 },
      earlierReview: { findings: [{ role: "CRITIC", text: serious.text, file: serious.file, line: serious.line }] },
      reviews: [report("CRITIC", [serious, fresh], { earlier: [{ n: 1, status: "not_fixed", evidence: "src/billing.ts line 42 still calls charge() inside the retry loop." }] }), report("SECURITY", [])] });
    const region = await results(page, task);
    await expect(region.getByTestId("review-stopped")).toHaveText("Stopped: serious review findings were still open after 3 rounds");
    await expect(region).not.toContainText(/clean|no problems/iu);
    await expect(region.getByRole("list", { name: "Still open" })).toBeVisible();
    await expect(region).not.toContainText("sent back to Build");
    await expect(region).not.toContainText("Notes");
    await shot(page, "review-results-stopped-at-limit-light", region);
  });
});
