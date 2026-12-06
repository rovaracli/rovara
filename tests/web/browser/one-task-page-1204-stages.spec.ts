import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage, SessionPage } from "./pages/index.js";

// Batch 1204Y: the one task page at each point of a task's life, with documents that agree with each other (an earlier document is approved, the one waiting is not) and each its own words.
// The pretend Code keeps no documents and gives a started task no cards, so the session read, the document reads and the decisions read are given them here. Screens are kept with UX_SHOTS=<folder>.
const cards = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const FIXTURE_TASK = "11111111-1111-4111-8111-111111111111";
const at = "2026-12-04T12:00:00.000Z";
const artifact = (type: string, index: number) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: at });

interface Docs { requirements?: boolean; design?: boolean; plan?: boolean }
const doc = (name: string, approved: boolean) => {
  const words = {
    requirements: { headline: "Retries are bounded and never double charge", claims: ["A payment that times out is retried up to three times.", "A payment is never charged twice."] },
    design: { headline: "Retry with a growing wait, keyed by the payment", claims: ["Each retry waits twice as long as the one before.", "The payment's own id is the key, so a retry cannot charge again."] },
    plan: { headline: "Add the retry loop and prove it with two tests", claims: ["Add a retry loop around the charge call.", "Add a test that a timed-out charge is retried, and one that it is charged once."] },
  }[name]!;
  return { taskId: "x", document: name, version: 1, approved, current: true, versions: [1], summary: { headline: words.headline, checks: [] }, requirements: words.claims.map((claim, index) => ({ id: String(index + 1), title: claim, criteria: [{ id: String(index + 1), when: "", then: claim, taskIds: [] }] })), notChanging: [], files: name === "requirements" ? [] : ["src/retry.ts"], risks: [], cited: [] };
};

interface Scene { /** The merge read fails (503) instead of answering from `merge`. */ readFails?: boolean; name: string; viewport?: { width: number; height: number }; path: "FULL" | "QUICK"; stage: string; state: string; status: string; docs: Docs; approved: Docs; card?: string; changes?: boolean; pr?: boolean; draft?: boolean; proof?: boolean; merge?: { ready: boolean; message?: string }; ci?: "passing" | "failing" }
async function setUp(page: Page, scene: Scene): Promise<void> {
  await page.setViewportSize(scene.viewport ?? { width: 1280, height: 800 });
  let taskId!: (id: string) => void;
  const known = new Promise<string>((resolve) => { taskId = resolve; });
  const held = (["requirements", "design", "plan"] as const).filter((name) => scene.docs[name] === true);
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { session: { status: string; step?: string; body: { task: { taskId: string; workflow?: Record<string, unknown>; changedFiles?: unknown[]; pullRequests?: unknown[] } } } };
    const task = body.session.body.task;
    taskId(task.taskId);
    body.session.status = scene.status;
    task.workflow = { ...(task.workflow ?? {}), path: scene.path, stage: scene.stage, state: scene.state, artifacts: held.map((name, index) => artifact(name, index)) };
    if (scene.changes === true) task.changedFiles = [{ repository: "acme/payments", path: "src/retry.ts", added: 31, removed: 4 }, { repository: "acme/payments", path: "tests/retry.test.ts", added: 58, removed: 0 }];
    if (scene.pr === true) task.pullRequests = [{ repository: "acme/payments", number: 42, url: "https://github.com/acme/payments/pull/42", state: "open" }];
    if (scene.pr === true) (task as Record<string, unknown>)["mergeTracking"] = [{ orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: task.taskId, repositoryId: "acme/payments", number: 42, version: 1, headSha: "a".repeat(40), draft: scene.draft === true, state: "open", baseBranch: "main", ci: scene.ci ?? "passing", ciBasis: "required", checksEverSeen: true, failingChecks: scene.ci === "failing" ? ["unit-tests"] : [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-12-04", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-12-04T10:00:00.000Z" }];
    if (scene.merge !== undefined) (task as Record<string, unknown>)["merge"] = scene.merge;
    await route.fulfill({ response, json: body });
  });
  // The merge read (GET .../merge) answers what the task's own merge facts say, so the bar, the badge and the Pull request panel all read one answer; `readFails` makes it fail for all three.
  if (scene.pr === true) await page.route(/\/sessions\/ses_[0-9a-z]{20}\/merge$/u, (route) => {
    if (route.request().method() !== "GET") return route.continue();
    if (scene.readFails === true) return route.fulfill({ status: 503, json: { error: { code: "UPSTREAM", message: "Try again" } } });
    return route.fulfill({ json: { mayMerge: true, ready: scene.merge?.ready ?? false, ...(scene.merge?.message === undefined ? {} : { message: scene.merge.message }), risk: "low", heads: [{ repositoryId: "acme/payments", number: 42, headSha: "a".repeat(40) }], pullRequests: [{ repositoryId: "acme/payments", number: 42, url: "https://github.com/acme/payments/pull/42" }] } });
  });
  for (const name of ["requirements", "design", "plan"] as const) {
    await page.route(new RegExp("/tasks/[^/]+/documents/" + name + "$", "u"), (route) => scene.docs[name] === true ? route.fulfill({ json: doc(name, scene.approved[name] === true) }) : route.fulfill({ status: 404, json: { error: { code: "NOT_FOUND", message: "this task has no " + name + " yet" } } }));
  }
  if (scene.proof === true) await page.route(/\/tasks\/[^/]+\/evidence$/u, (route) => route.fulfill({ json: { items: [{ id: "c1", sha256: "a".repeat(64), title: "Retry tests", kind: "test_report", verdict: "pass", criterionIds: ["1", "2"], stale: false }] } }));
  await page.route(/\/v1\/web\/decisions$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const id = await known;
    const view = scene.card === undefined ? { cards: [], total: 0, tabs: {}, details: {}, digests: {}, dropped: 0 } : JSON.parse(JSON.stringify(cards.views[scene.card]).replaceAll(FIXTURE_TASK, id)) as unknown;
    await route.fulfill({ json: view });
  });
}
async function shot(page: Page, name: string): Promise<void> {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  // The side navigation fills in a moment after the page loads: a kept screen is taken once it has.
  if ((page.viewportSize()?.width ?? 0) >= 900) await expect(page.getByRole("navigation", { name: "Workspace" })).toBeVisible();
  // The page scrolls to the card that waits; the kept screen starts at the top.
  await page.evaluate(() => { window.scrollTo(0, 0); const main = document.querySelector("main"); if (main !== null) main.scrollTop = 0; });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}
async function open(page: Page, title: string): Promise<SessionPage> {
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`${title} ${String(Date.now())}`);
  const task = new SessionPage(page);
  await expect(task.stageRow).toBeVisible();
  // The cards are read before the session names its task: read them again once it has.
  await page.reload();
  await expect(task.stageRow).toBeVisible();
  return task;
}
const marks = async (task: SessionPage) => (await task.stageRow.getByRole("tab").evaluateAll((tabs) => tabs.map((tab) => `${(tab.textContent ?? "").split(":")[0]}=${(tab as HTMLElement).dataset["state"]}`))).join(" ");

test("Full task waiting on its requirements: they are the one that needs you, the rest have not started", async ({ page }) => {
  await setUp(page, { name: "waiting", path: "FULL", stage: "UNDERSTAND", state: "WAITING", status: "needs_person", docs: { requirements: true }, approved: { requirements: false }, card: "approve_requirements" });
  const task = await open(page, "Waiting on requirements");
  expect(await marks(task)).toBe("Requirements=need Design=todo Plan=todo Changes=todo Proof=todo Pull request=todo");
  await expect(task.stage("Requirements")).toHaveAttribute("aria-selected", "true");
  await expect(task.nowBar.getByText("Approve these requirements?")).toBeVisible();
  await expect(task.panel.getByRole("region", { name: "Requirements", exact: true })).toContainText("A payment is never charged twice.");
  await task.stage("Design").click();
  await expect(task.panel.getByRole("region", { name: "Design", exact: true })).toContainText("Not written yet");
  await task.stage("Requirements").click();
  await expect(task.stage("Requirements")).toHaveAttribute("aria-selected", "true");
  await shot(page, "full-waiting-on-requirements");
});

test("Full task building: the documents are done and Changes is in progress", async ({ page }) => {
  await setUp(page, { name: "building", path: "FULL", stage: "IMPLEMENT", state: "RUNNING", status: "running", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true });
  const task = await open(page, "Building");
  expect(await marks(task)).toBe("Requirements=done Design=done Plan=done Changes=working Proof=todo Pull request=todo");
  await expect(task.stage("Changes")).toHaveAttribute("aria-selected", "true");
  await expect(task.panel.getByRole("region", { name: "Changes", exact: true })).toContainText("src/retry.ts");
  await expect(task.nowBar).toContainText("Rovara is working");
  // Each document says its own words.
  await task.stage("Design").click();
  await expect(task.panel.getByRole("region", { name: "Design", exact: true })).toContainText("Each retry waits twice as long");
  await task.stage("Requirements").click();
  await expect(task.panel.getByRole("region", { name: "Requirements", exact: true })).toContainText("retried up to three times");
  await task.stage("Changes").click();
  await expect(task.stage("Changes")).toHaveAttribute("aria-selected", "true");
  await expect(task.panel.getByRole("region", { name: "Changes", exact: true })).toContainText("src/retry.ts");
  await shot(page, "full-building");
});

test("Full task with its pull request ready: the Now bar asks for the merge and the page opens on the pull request", async ({ page }) => {
  await setUp(page, { name: "pr", path: "FULL", stage: "WAIT_FOR_MERGE", state: "WAITING", status: "needs_person", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true, pr: true, proof: true, merge: { ready: true }, card: "merge" });
  const task = await open(page, "Pull request ready");
  expect(await marks(task)).toBe("Requirements=done Design=done Plan=done Changes=done Proof=done Pull request=need");
  await expect(task.stage("Pull request")).toHaveAttribute("aria-selected", "true");
  // Rovara never merges: the bar names GitHub and offers no Approve (fix 3 of the review).
  await expect(task.nowBar.getByText("Merge this pull request?")).toHaveCount(0);
  await expect(task.nowBar.getByRole("button", { name: /^(Approve|Merge)/u })).toHaveCount(0);
  await expect(task.nowBar).not.toContainText("The pull request is merged into the base branch");
  // The merge read here says this person can merge in Rovara (G1205-249), so the bar says Ready to merge and its one action is Merge #42, which opens the panel's confirm. Where merging is on GitHub only, see merge-banner-249.spec.ts.
  await expect(task.nowBar.getByRole("link", { name: "Merge #42" })).toBeVisible();
  await expect(task.nowBar.getByRole("link", { name: "Open on GitHub to merge" })).toHaveCount(0);
  await expect(task.nowBar).not.toContainText("Rovara doesn't merge here");
  // The bar is compact (G1204-192): the state line, one reason line, the facts on one line and the one link.
  await expect(task.nowBar).not.toContainText("What would be merged");
  // "The pull request is low risk." is not a reason (fix 4); the facts are on one line (fix 2, 6).
  await expect(task.nowBar).not.toContainText("Why this needs a look");
  await expect(task.nowBar.locator("[data-decision-facts]")).toHaveText("Proof 4/4 \u00b7 Review no concerns \u00b7 CI passing \u00b7 Low risk");
  await expect(task.panel.getByRole("region", { name: "Pull request", exact: true })).toContainText("acme/payments #42");
  // The side navigation is whole on this screen (fix 5).
  await expect(page.getByRole("link", { name: "Inbox" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Work", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /^Home/u }).first()).toBeVisible();
  await shot(page, "full-pull-request-ready");
});

test("a draft pull request says it is a draft and offers no merge", async ({ page }) => {
  await setUp(page, { name: "draft", path: "FULL", stage: "WAIT_FOR_MERGE", state: "WAITING", status: "needs_person", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true, pr: true, draft: true, proof: true, card: "merge" });
  const task = await open(page, "Draft pull request");
  await expect(task.nowBar.getByText("The pull request is still a draft.")).toBeVisible();
  await expect(task.nowBar).toContainText("ready for review");
  await expect(task.nowBar.getByRole("button", { name: /^(Approve|Merge)/u })).toHaveCount(0);
  await expect(task.nowBar.getByRole("link", { name: "Open on GitHub to merge" })).toHaveCount(0);
  await expect(task.nowBar.getByRole("link", { name: "Open on GitHub", exact: true })).toBeVisible();
  await shot(page, "full-pull-request-draft");
});

const APPROVAL = "This pull request needs an approval from someone other than you before it can be merged.";
test("a pull request that waits on a teammate's approval says so in the bar and never says ready", async ({ page }) => {
  await setUp(page, { name: "approval", path: "FULL", stage: "WAIT_FOR_MERGE", state: "WAITING", status: "needs_person", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true, pr: true, proof: true, merge: { ready: false, message: APPROVAL }, card: "merge" });
  const task = await open(page, "Waiting for approval");
  await expect(task.nowBar).toContainText("Waiting for a teammate to approve the pull request on GitHub");
  await expect(task.nowBar.getByTestId("merge-ask-lock")).toHaveText("Merge locked until the pull request is approved.");
  await expect(task.nowBar).not.toContainText("Ready to merge");
  await expect(task.nowBar.getByRole("link", { name: "Open on GitHub to merge" })).toHaveCount(0);
});

// G1204-192 and G1204-193, the real merge-wait state: no Rovara card asks anything (the pull request waits on a teammate on GitHub), so the bar comes from the merge read alone.
test("waiting on a teammate with no card: a compact bar, the full merge card in the Pull request panel, an honest badge and no spinner", async ({ page }) => {
  await setUp(page, { name: "wait", path: "FULL", stage: "WAIT_FOR_MERGE", state: "WAITING", status: "waiting", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true, pr: true, proof: true, merge: { ready: false, message: APPROVAL } });
  const task = await open(page, "Waiting on a teammate");
  await expect(task.nowBar).toContainText("Waiting for a teammate to approve the pull request on GitHub");
  await expect(task.nowBar.getByTestId("merge-ask-lock")).toHaveText("Merge locked until the pull request is approved.");
  await expect(task.nowBar.getByRole("link", { name: "Open on GitHub", exact: true })).toHaveAttribute("href", "https://github.com/acme/payments/pull/42");
  await expect(task.nowBar).not.toContainText("What would be merged");
  await expect(task.nowBar.getByRole("button", { name: /^Merge/u })).toHaveCount(0);
  expect((await task.nowBar.boundingBox())!.height).toBeLessThan(150);
  // The stage and the panel's badge say the same thing as the bar, and nothing spins.
  await expect(task.stage("Pull request")).toHaveAttribute("aria-selected", "true");
  await expect(task.stage("Pull request").locator("[data-stage-mark]")).toHaveAttribute("data-state", "waiting");
  await expect(task.panel.locator(".rv-rail-panel-state")).toHaveText("Waiting on a teammate");
  await expect(task.panel.getByTestId("pull-request-merge")).toBeVisible();
  await expect(task.panel.getByTestId("pull-request-merge")).not.toContainText("couldn't read this from GitHub");
  await shot(page, "merge-wait-no-card");
});

// The controller's screenshot (merge-wait-no-card.png): the merge read failed, the bar still said "Waiting for a teammate" and the panel said "couldn't read this". All three now say the read failed.
test("a failed merge read says so in the bar, the badge and the panel, and Read again in the bar reads it again", async ({ page }) => {
  await setUp(page, { name: "readfail", path: "FULL", stage: "WAIT_FOR_MERGE", state: "WAITING", status: "waiting", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true, pr: true, proof: true, merge: { ready: false, message: APPROVAL }, readFails: true });
  const task = await open(page, "Merge read fails");
  await expect(task.nowBar).toContainText("Couldn't read the pull request from GitHub. Merge stays locked.");
  await expect(task.nowBar).not.toContainText("Waiting for a teammate");
  await expect(task.panel.locator(".rv-rail-panel-state")).toHaveText("Couldn't read");
  await expect(task.stage("Pull request")).toContainText("Couldn't read");
  await expect(task.panel.getByTestId("pull-request-merge")).toContainText("Rovara couldn't read this from GitHub just now");
  await expect(task.nowBar.getByRole("button", { name: "Read again" })).toBeVisible();
  // Tab order in the bar: Read again, then Open on GitHub.
  await task.nowBar.getByRole("button", { name: "Read again" }).focus();
  await page.keyboard.press("Tab");
  await expect(task.nowBar.getByRole("link", { name: "Open on GitHub", exact: true })).toBeFocused();
});

test("failing checks say so in the bar and lock Merge", async ({ page }) => {
  await setUp(page, { name: "failing", path: "FULL", stage: "WAIT_FOR_MERGE", state: "WAITING", status: "needs_person", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true, pr: true, proof: true, ci: "failing", merge: { ready: true }, card: "merge" });
  const task = await open(page, "Failing checks");
  await expect(task.nowBar).toContainText("Checks are failing on the pull request.");
  await expect(task.nowBar).not.toContainText("Ready to merge");
});

test("the stage row moves with the arrow keys, and Tab reaches the bar before the row", async ({ page }) => {
  await setUp(page, { name: "keys", path: "FULL", stage: "IMPLEMENT", state: "RUNNING", status: "running", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true });
  const task = await open(page, "Keyboard");
  await task.stage("Requirements").focus();
  await page.keyboard.press("ArrowRight");
  await expect(task.stage("Design")).toBeFocused();
  await page.keyboard.press("End");
  await expect(task.stageRow.getByRole("tab").last()).toBeFocused();
  await page.keyboard.press("Home");
  await expect(task.stage("Requirements")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(task.stage("Requirements")).toHaveAttribute("aria-selected", "true");
});

test("the story is the wide column, the stage row is on screen at 1280 by 800, and the panel closes", async ({ page }) => {
  await setUp(page, { name: "wide", path: "FULL", stage: "WAIT_FOR_MERGE", state: "WAITING", status: "needs_person", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true, pr: true, proof: true, merge: { ready: true }, card: "merge" });
  const task = await open(page, "Wide story");
  await expect(task.stageRow).toBeInViewport({ ratio: 1 });
  await expect(task.nowBar.getByRole("link", { name: "Merge #42" })).toBeInViewport({ ratio: 1 });
  const story = await page.locator(".rv-stream-main").boundingBox(), panel = await task.panel.boundingBox();
  expect(story).not.toBeNull(); expect(panel).not.toBeNull();
  const share = story!.width / (story!.width + panel!.width);
  expect(share).toBeGreaterThanOrEqual(0.6); expect(share).toBeLessThanOrEqual(0.7);
  expect(panel!.x).toBeGreaterThan(story!.x);
  await shot(page, "desktop-1280-both-columns");
  await task.panel.getByRole("button", { name: /^Close the .* panel$/u }).click();
  await expect(task.panel).toHaveCount(0);
  const wide = await page.locator(".rv-stream-main").boundingBox();
  expect(wide!.width).toBeGreaterThan(story!.width + panel!.width - 40);
  await shot(page, "desktop-1280-panel-closed");
  await task.stage("Pull request").click();
  await expect(task.panel).toBeVisible();
});

test("a Full approval card is a bar: facts on one line, the comment button sits under its list", async ({ page }) => {
  await setUp(page, { name: "bar", path: "FULL", stage: "UNDERSTAND", state: "WAITING", status: "needs_person", docs: { requirements: true }, approved: { requirements: false }, card: "approve_requirements" });
  const task = await open(page, "Bar");
  await expect(task.nowBar.locator("[data-decision-facts]")).toContainText("4 requirements");
  await expect(task.nowBar.locator("dt")).toHaveCount(0);
  await expect(task.nowBar).not.toContainText("Recommended:");
  await expect(task.stageRow).toBeInViewport({ ratio: 1 });
  // The Comment button is part of the list it comments on: it starts right under the last line, with no empty band.
  const list = await task.nowBar.getByRole("list", { name: "What you are approving" }).boundingBox(), comment = await task.nowBar.getByRole("button", { name: /^Comment/u }).boundingBox();
  expect(comment!.y - (list!.y + list!.height)).toBeLessThan(16);
  // And no empty band under it: the buttons follow within a line's height.
  const approve = await task.nowBar.getByRole("button", { name: "Approve", exact: true }).boundingBox();
  expect(approve!.y - (comment!.y + comment!.height)).toBeLessThan(24);
});

test("a Quick task has four stages and its plan waits on the one approval", async ({ page }) => {
  await setUp(page, { name: "quick", path: "QUICK", stage: "PLAN_REVIEW", state: "WAITING", status: "needs_person", docs: { plan: true }, approved: { plan: false }, card: "approve_plan" });
  const task = await open(page, "Quick task");
  expect(await marks(task)).toBe("Plan=need Changes=todo Proof=todo Pull request=todo");
  await expect(task.stage("Requirements")).toHaveCount(0);
  await expect(task.nowBar.getByText("Approve this plan and start the build?")).toBeVisible();
  await shot(page, "quick-waiting-on-plan");
});

test("on a phone the page has no sideways scroll, and the bar and the row stay on screen", async ({ page }) => {
  await setUp(page, { name: "phone", viewport: { width: 390, height: 844 }, path: "FULL", stage: "UNDERSTAND", state: "WAITING", status: "needs_person", docs: { requirements: true }, approved: { requirements: false }, card: "approve_requirements" });
  const task = await open(page, "Phone");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(task.nowBar.getByRole("button", { name: "Approve", exact: true })).toBeVisible();
  await expect(task.stageRow).toBeInViewport();
  await shot(page, "phone-390-waiting-on-requirements");
});
