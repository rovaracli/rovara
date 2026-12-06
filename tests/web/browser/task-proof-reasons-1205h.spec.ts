// Batch 1205H in the browser, on the pretend Code: the task page says why a check gave no verdict (G1205-243), a Blocked task says why with one primary button, and the Environment repo table stacks at phone width
// (G1205-239). The pretend Code serves no 1.36 checks read, so the page's reads are given the shapes Cloud sends. Screens go to $SHOTS_1205H (1280 and 390 wide) when it is set.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { EnvironmentPage, PROJECT, ProjectPage, SessionPage, savedRow, setEnvironment, setProjectSecrets } from "./pages/index.js";

const REASON = "needs secret E2E_DUMMY_API_TOKEN";
const PLAN = {
  version: 1, approved: true, summary: { headline: "Document the retry", checks: [] },
  requirements: [
    { id: "1", title: "The README names the change.", criteria: [{ id: "1.1", when: "", then: "The README names the change.", taskIds: [] }] },
    { id: "2", title: "The unit tests pass.", criteria: [{ id: "2", when: "", then: "The unit tests pass.", taskIds: [] }] },
  ],
  tasks: [],
};
// What Cloud passes on of Code 1.36: "npm test" could not run for a missing secret (never a failure), Lint was already failing, and Code counts one of two requirements proven.
const EVIDENCE = {
  items: [
    { id: "check:0", title: "npm test", kind: "check_result", verdict: "fail", criterionIds: ["2"], couldntRun: REASON },
    { id: "check:1", title: "README mentions the change", kind: "check_result", verdict: "pass", criterionIds: ["1", "1.1"] },
    { id: "check:2", title: "Lint", kind: "check_result", verdict: "fail", criterionIds: [], alreadyFailing: true },
  ],
  requirements: { total: 2, proven: 1, results: [{ id: "1", result: "proven", basis: "file_content" }, { id: "2", result: "not_tested" }] },
};
const SIZES = [["1280", 1280, 900], ["390", 390, 844]] as const;
async function shot(page: Page, target: Locator, name: string): Promise<void> {
  const dir = process.env["SHOTS_1205H"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  for (const [label, width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    await target.scrollIntoViewIfNeeded();
    await target.screenshot({ path: join(dir, `${name}-${label}.png`) });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}
/** Nothing in the box scrolls sideways at 390 wide, the table's own wrapper included. */
async function expectNoSidewaysScroll(page: Page, testId: string): Promise<void> {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  const wide = await page.evaluate((id) => {
    const found: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth + 1) found.push("page scrolls sideways");
    for (let el = document.querySelector(`[data-testid="${id}"]`); el !== null && el !== document.body; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible") found.push(`${el.tagName.toLowerCase()} scrolls sideways (${String(el.scrollWidth)} > ${String(el.clientWidth)})`);
    return found;
  }, testId);
  expect(wide).toEqual([]);
  await page.setViewportSize({ width: 1280, height: 900 });
}

test.afterEach(async ({ page }) => { await setEnvironment(page); await setProjectSecrets(page); });

test("a check that could not run says why, never FAILED, and Add opens the secrets form with the name filled in", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route(/\/tasks\/[^/]+\/documents\/plan$/u, (route) => route.fulfill({ json: PLAN }));
  await page.route(/\/tasks\/[^/]+\/evidence$/u, (route) => route.fulfill({ json: EVIDENCE }));
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(`Proof reasons ${String(Date.now())}`);
  const rail = page.getByRole("complementary", { name: "About this session" });
  await page.getByTestId("stage-row").getByRole("tab", { name: /^Proof/u }).click();
  const panel = rail.getByRole("region", { name: "Proof", exact: true });
  const checks = panel.locator("li[data-check-state]");
  await expect(checks).toHaveCount(3);
  await expect(checks.nth(0)).toContainText("npm test");
  await expect(checks.nth(0)).toContainText("Couldn't run: needs secret E2E_DUMMY_API_TOKEN");
  await expect(checks.nth(0)).not.toContainText("Failed");
  await expect(checks.nth(1)).toContainText("Passed");
  await expect(checks.nth(2)).toContainText("Already failing before this change");
  await expect(panel.getByText("3 checks: 1 passed, 1 couldn't run, 1 already failing")).toBeVisible();
  await expect(panel.locator("li[data-requirement='2']")).toContainText("Its check couldn't run.");
  await expect(panel.locator("li[data-requirement='2']")).not.toContainText("No check covered it");
  await shot(page, panel, "proof-rail");
  // The full task page's Proof section says the same.
  const task = new SessionPage(page);
  await task.details();
  await task.openSection("Checks and reviews");
  const proof = page.getByTestId("task-page").getByRole("region", { name: "Proof", exact: true });
  const notes = proof.getByTestId("proof-check-notes");
  await expect(notes).toContainText("npm test");
  await expect(notes).toContainText("Couldn't run: needs secret E2E_DUMMY_API_TOKEN");
  await expect(notes).toContainText("Already failing before this change");
  await expect(proof.locator("tr[data-requirement='2']")).not.toContainText("No check covered it");
  await expect(proof).not.toContainText("FAILED");
  await shot(page, proof, "proof-section");
  // Add E2E_DUMMY_API_TOKEN: the Environment tab opens with the secrets form already naming it.
  await notes.getByRole("link", { name: "Add E2E_DUMMY_API_TOKEN" }).click();
  await expect(page).toHaveURL(/\/app\/projects\/[^/?]+\?tab=environment&secret=E2E_DUMMY_API_TOKEN/u);
  await expect(page.getByTestId("project-secrets-form")).toBeVisible();
  await expect(page.getByTestId("project-secrets-name")).toHaveValue("E2E_DUMMY_API_TOKEN");
  // Focus lands in the first empty field (the value: the name is already there), and Cancel puts it back on a control that exists.
  await expect(page.getByTestId("project-secrets-value")).toBeFocused();
  await shot(page, page.getByTestId("project-secrets"), "secrets-form-prefilled");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("project-secrets-add")).toBeFocused();
});

test("a Blocked task says why in plain words, with one primary button for the next move", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // The session read of a started task, made to read as Code 1.34 sends a task blocked because the change broke a check (a missing secret never blocks a task).
  await page.route(/\/v1\/web\/sessions\/ses_[^/?]+(\?.*)?$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.fallback(); return; }
    const response = await route.fetch();
    const body = await response.json() as { session?: { status?: string; you?: { actions?: string[] }; body?: { task?: Record<string, unknown> } } };
    const task = body.session?.body?.task;
    if (task !== undefined) {
      task["status"] = "RUNNING";
      task["workflow"] = { ...(task["workflow"] as Record<string, unknown> | undefined), stage: "VERIFY", state: "BLOCKED", revision: 9, blockReason: "the checks couldn't run" };
      task["blocked"] = { reason: 'The change broke the check "npm test".', next: "Retry this step, or change the plan.", actions: ["step.retry", "plan.change"], failedCheck: { name: "npm test", output: "1 failing: parses an empty line" } };
      body.session!.status = "needs_person";
    }
    await route.fulfill({ response, json: body });
  });
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(`Blocked reason ${String(Date.now())}`);
  const notice = page.getByTestId("task-ended-notice");
  await expect(notice).toContainText("This task is blocked");
  await expect(page.getByTestId("task-blocked-reason")).toHaveText('The change broke the check "npm test".');
  await expect(page.getByTestId("task-blocked-next")).toHaveText("Retry this step, or change the plan.");
  // Nothing about a secret, and no Add button: a missing secret never blocks a task. (The buttons themselves are the page's own Retry and Close, covered in blocked-reason-1205h.test.ts.)
  await expect(notice).not.toContainText("secret");
  await expect(notice.getByRole("button", { name: /^Add / })).toHaveCount(0);
  await shot(page, notice, "blocked-notice");
});

test("the Environment repo table stacks at 390 wide: Detail wraps and nothing scrolls sideways", async ({ page }) => {
  const detail = "Saved as revision 12 with 4 install lines and 3 checks, and it is waiting for a package token from GitHub Packages before it can run";
  await setEnvironment(page, { repos: [savedRow("web", 12, ["npm ci", "npm run build", "npm run lint", "npm run typecheck"]), { repo: "an-unusually-long-repository-name-for-phone-width", state: "not_set_up", words: detail }] });
  const env = new EnvironmentPage(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await env.open();
  const table = page.getByTestId("environment-table");
  await expect(table).toBeVisible();
  // Wide: still a table with its header.
  await expect(table.locator("thead")).toBeVisible();
  await shot(page, table, "repo-table");
  await expectNoSidewaysScroll(page, "environment-table");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(table.locator("thead")).toBeHidden();
  for (const row of await table.locator("tbody tr").all()) {
    const box = await row.boundingBox();
    expect(box!.width).toBeLessThanOrEqual(390);
  }
  await expect(page.getByTestId("environment-detail-web")).toBeVisible();
});
