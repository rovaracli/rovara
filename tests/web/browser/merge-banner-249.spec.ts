import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage, SessionPage } from "./pages/index.js";

// G1205-249 (website): the task page's Now bar and its Pull request panel say the same thing about merging, and a Merge press is answered at once.
// The pretend Code gives a started task no pull request or cards, so the session read, the merge read and the decisions read are given them here (as one-task-page-1204-stages.spec.ts does).
// The merge POST is answered here too: Code's own "MERGED" answer, or a lost answer. The task's tracking keeps saying "open" throughout, because Code records a merge a little later.
// Screens are kept with UX_SHOTS=<folder>, at 1280 and 390 wide, light and dark.
const cards = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const FIXTURE_TASK = "11111111-1111-4111-8111-111111111111";
const at = "2026-12-06T12:00:00.000Z";
const HEAD = "a".repeat(40), PR_URL = "https://github.com/acme/payments/pull/42";
const artifact = (type: string, index: number) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: at });

interface Scene { /** Whether this person may merge in Rovara (the merge read's `mayMerge`). */ mayMerge: boolean; /** What the press is answered with. */ press?: "merged" | "lost" }
async function setUp(page: Page, scene: Scene): Promise<{ posts: () => number }> {
  await page.setViewportSize({ width: 1280, height: 800 });
  let posts = 0;
  let taskId!: (id: string) => void;
  const known = new Promise<string>((resolve) => { taskId = resolve; });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { session: { status: string; body: { task: Record<string, unknown> & { taskId: string } } } };
    const task = body.session.body.task;
    taskId(task.taskId);
    body.session.status = "needs_person";
    task.workflow = { ...(task.workflow ?? {}), path: "QUICK", stage: "WAIT_FOR_MERGE", state: "WAITING", artifacts: [artifact("plan", 1)] };
    task.pullRequests = [{ repository: "acme/payments", number: 42, url: PR_URL, state: "open" }];
    task.mergeTracking = [{ orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: task.taskId, repositoryId: "acme/payments", number: 42, version: 1, headSha: HEAD, draft: false, state: "open", baseBranch: "main", ci: "passing", ciBasis: "required", checksEverSeen: true, failingChecks: [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-12-06", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-12-06T10:00:00.000Z" }];
    task.merge = { ready: true };
    await route.fulfill({ response, json: body });
  });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}\/merge$/u, (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { mayMerge: scene.mayMerge, ready: true, risk: "low", heads: [{ repositoryId: "acme/payments", number: 42, headSha: HEAD }], pullRequests: [{ repositoryId: "acme/payments", number: 42, url: PR_URL }] } });
    posts += 1;
    if (scene.press === "lost") return route.fulfill({ status: 503, json: { error: { code: "RUNTIME_UNAVAILABLE", message: "We couldn't confirm the result yet; checking GitHub. Reload this page in a moment." } } });
    return route.fulfill({ json: { status: "MERGED", pullRequests: [{ repositoryId: "acme/payments", number: 42 }] } });
  });
  await page.route(/\/tasks\/[^/]+\/documents\/plan$/u, (route) => route.fulfill({ status: 404, json: { error: { code: "NOT_FOUND", message: "Not found." } } }));
  await page.route(/\/v1\/web\/decisions$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const id = await known;
    await route.fulfill({ json: JSON.parse(JSON.stringify(cards.views["merge"]).replaceAll(FIXTURE_TASK, id)) as unknown });
  });
  return { posts: () => posts };
}
/** Keeps the screen at 1280 and 390 wide, light and dark, when UX_SHOTS names a folder. */
async function shots(page: Page, name: string): Promise<void> {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  for (const width of [1280, 390]) for (const scheme of ["light", "dark"] as const) {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 });
    await page.emulateMedia({ colorScheme: scheme });
    await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", scheme);
    await page.evaluate(() => { window.scrollTo(0, 0); const main = document.querySelector("main"); if (main !== null) main.scrollTop = 0; });
    await page.screenshot({ path: join(dir, `${name}-${String(width)}-${scheme}.png`) });
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ colorScheme: "light" });
}
async function open(page: Page, title: string): Promise<SessionPage> {
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`${title} ${String(Date.now())}`);
  const task = new SessionPage(page);
  await expect(task.stageRow).toBeVisible();
  // The cards are read before the session names its task: read them again once it has.
  await page.reload();
  await expect(task.stageRow).toBeVisible();
  await task.stage("Pull request").click();
  await expect(task.stage("Pull request")).toHaveAttribute("aria-selected", "true");
  return task;
}
const merge = (task: SessionPage) => task.panel.getByTestId("pull-request-merge");

test("a person who can merge in Rovara: the bar says Ready to merge, never 'Rovara doesn't merge here', and its Merge #42 button opens the panel's confirm", async ({ page }) => {
  await setUp(page, { mayMerge: true });
  const task = await open(page, "Can merge in Rovara");
  await expect(task.nowBar).toContainText("Ready to merge.");
  for (const words of ["Rovara doesn't merge here", "Merge it on GitHub"]) await expect(task.nowBar).not.toContainText(words);
  await expect(task.nowBar.getByRole("link", { name: "Open on GitHub to merge" })).toHaveCount(0);
  // The panel below agrees: the same ready state, with the same Merge button.
  await expect(merge(task).getByRole("heading", { name: "Ready to merge" })).toBeVisible();
  await expect(merge(task).getByRole("button", { name: /^Merge #42/u })).toBeVisible();
  await shots(page, "bar-can-merge");
  await task.nowBar.getByRole("link", { name: "Merge #42" }).click();
  const dialog = page.getByRole("dialog", { name: "Merge #42 into main?" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: /^Merge #42/u })).toBeVisible();
  await shots(page, "bar-confirm-open");
});

test("a person who cannot merge in Rovara: the bar says Merge it on GitHub and the panel agrees", async ({ page }) => {
  await setUp(page, { mayMerge: false });
  const task = await open(page, "Cannot merge in Rovara");
  await expect(task.nowBar).toContainText("Ready to merge. Merge it on GitHub.");
  await expect(task.nowBar.getByRole("link", { name: "Open on GitHub to merge" })).toHaveAttribute("href", PR_URL);
  await expect(task.nowBar.getByRole("link", { name: /^Merge #42/u })).toHaveCount(0);
  await expect(merge(task).getByRole("heading", { name: "Ready to merge on GitHub" })).toBeVisible();
  await expect(merge(task).getByRole("button", { name: /^Merge #42/u })).toHaveCount(0);
  await shots(page, "bar-on-github");
});

test("after a successful merge response the confirm closes and the panel, the pull request row, the bar and the stage say Merged, though the task's tracking still says open", async ({ page }) => {
  const sent = await setUp(page, { mayMerge: true, press: "merged" });
  const task = await open(page, "Merge answered");
  await task.nowBar.getByRole("link", { name: "Merge #42" }).click();
  await page.getByRole("dialog", { name: "Merge #42 into main?" }).getByRole("button", { name: /^Merge #42/u }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(merge(task).getByRole("heading", { name: "Merged", exact: true })).toBeVisible();
  await expect(merge(task)).toContainText("Merged acme/payments #42.");
  await expect(merge(task).locator(".rv-merge-pr .rv-merge-pr-head")).toContainText("Merged");
  await expect(merge(task).locator(".rv-merge-pr .rv-merge-pr-head")).not.toContainText("Open");
  await expect(merge(task).getByRole("button", { name: /^Merge #42/u })).toHaveCount(0);
  await expect(task.nowBar).toContainText("Merged.");
  await expect(task.nowBar).not.toContainText("Ready to merge");
  await expect(task.nowBar.getByRole("link", { name: /^Merge #42/u })).toHaveCount(0);
  await expect(task.stage("Pull request").locator("[data-stage-mark]")).toHaveAttribute("data-state", "done");
  expect(sent.posts()).toBe(1);
  await shots(page, "after-merge");
});

test("a merge answer that is truly unknown closes the confirm too and keeps the not-confirmed-yet text", async ({ page }) => {
  const sent = await setUp(page, { mayMerge: true, press: "lost" });
  const task = await open(page, "Merge answer lost");
  await task.nowBar.getByRole("link", { name: "Merge #42" }).click();
  await page.getByRole("dialog", { name: "Merge #42 into main?" }).getByRole("button", { name: /^Merge #42/u }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(merge(task).getByRole("heading", { name: "The result isn't confirmed yet" })).toBeVisible();
  await expect(task.nowBar).not.toContainText("Merged.");
  expect(sent.posts()).toBe(1);
  await shots(page, "merge-unknown");
});

test("the bar's Merge #42 opens the Pull request panel and its confirm when another stage is open", async ({ page }) => {
  await setUp(page, { mayMerge: true });
  const task = await open(page, "Merge from another stage");
  await task.stage("Plan").click();
  await expect(task.stage("Plan")).toHaveAttribute("aria-selected", "true");
  await task.nowBar.getByRole("link", { name: "Merge #42" }).click();
  await expect(page.getByRole("dialog", { name: "Merge #42 into main?" })).toBeVisible();
  // The open confirm hides the rest of the page from role queries, so the stage is read by its address.
  await expect(page).toHaveURL(/#pull-request$/u);
  await expect(page.locator('[data-rail-item="pull-request"]')).toHaveAttribute("aria-selected", "true");
});
