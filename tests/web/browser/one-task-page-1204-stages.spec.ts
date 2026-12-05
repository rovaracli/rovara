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

interface Scene { name: string; viewport?: { width: number; height: number }; path: "FULL" | "QUICK"; stage: string; state: string; status: string; docs: Docs; approved: Docs; card?: string; changes?: boolean; pr?: boolean; proof?: boolean }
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
    await route.fulfill({ response, json: body });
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
  await setUp(page, { name: "pr", path: "FULL", stage: "WAIT_FOR_MERGE", state: "WAITING", status: "needs_person", docs: { requirements: true, design: true, plan: true }, approved: { requirements: true, design: true, plan: true }, changes: true, pr: true, proof: true, card: "merge" });
  const task = await open(page, "Pull request ready");
  expect(await marks(task)).toBe("Requirements=done Design=done Plan=done Changes=done Proof=done Pull request=need");
  await expect(task.stage("Pull request")).toHaveAttribute("aria-selected", "true");
  await expect(task.nowBar.getByText("Merge this pull request?")).toBeVisible();
  await expect(task.panel.getByRole("region", { name: "Pull request", exact: true })).toContainText("acme/payments #42");
  await shot(page, "full-pull-request-ready");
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
