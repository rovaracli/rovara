import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage } from "./pages/index.js";

// Batch 1204U: a task waiting at plan approval. Requirements and design are approved (v1); the plan is v2, not approved yet, and v1 is one press away. Each document has DIFFERENT content, so one panel
// showing another's text fails the test. The shapes are what Cloud serves at /v1/web/tasks/<id>/documents/<name> (workPlan in packages/cloud-server/src/work-reads.ts).
const cards = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const claim = (id: string, then: string) => ({ id, title: then, criteria: [{ id, when: "", then, taskIds: [] }] });
const base = { taskId: "x", current: true, notChanging: [] as string[], files: [] as string[], risks: [] as string[], cited: [] as string[] };
const REQUIREMENTS = { ...base, document: "requirements", version: 1, approved: true, summary: { headline: "What you asked for", checks: [] }, requirements: [
  { id: "1", title: "A charge that times out is tried again", criteria: [{ id: "1.1", when: "a charge times out", then: "it is tried again, up to three times", taskIds: [] }, { id: "1.2", when: "the third try fails", then: "the customer sees the failure", taskIds: [] }] },
  claim("2", "A payment is never charged twice"),
] };
const DESIGN = { ...base, document: "design", version: 1, approved: true, summary: { headline: "Retry with a growing wait", checks: [] }, requirements: [
  claim("1", "The wait before each retry doubles: one second, two, four"), claim("2", "One idempotency key rides along on every retry"),
], files: ["src/retry.ts", "src/charge.ts"], notChanging: ["The refund flow stays as it is."], risks: ["A slow gateway could hold a retry open for a long time."] };
const checkPlan = [
  { id: "retry-unit", label: "Retry unit tests", does: "runs the retry tests", direction: "should fail now and pass after the change", builtin: false, claims: ["1"] },
  { id: "key-unit", label: "Idempotency key test", does: "charges twice with one key", direction: "should fail now and pass after the change", builtin: false, claims: ["2"] },
  { id: "lint", label: "Lint", does: "runs the linter", builtin: true, claims: [] },
];
const PLAN_V2 = { ...base, document: "plan", version: 2, versions: [1, 2], approved: false, summary: { headline: "Add bounded retries to charges", checks: ["Retry unit tests", "Idempotency key test", "Lint"] }, checkPlan,
  requirements: [claim("1", "A charge that times out is tried again, three times at most"), claim("2", "A payment is never charged twice"), claim("3", "Every retry is logged")],
  steps: [{ title: "Add the retry loop", description: "src/retry.ts" }, { title: "Carry the idempotency key", description: "src/charge.ts" }, { title: "Cover both with tests" }], files: ["src/retry.ts", "src/charge.ts", "tests/retry.test.ts"] };
const PLAN_V1 = { ...base, document: "plan", version: 1, versions: [1, 2], approved: false, summary: { headline: "Add bounded retries to charges", checks: ["Retry unit tests"] }, checkPlan: checkPlan.slice(0, 1),
  requirements: [claim("1", "A charge that times out is tried again"), claim("2", "A payment is never charged twice")], steps: [{ title: "Add the retry loop" }], files: ["src/retry.ts"] };
const artifacts = ["requirements", "design", "plan"].map((type, index) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: "2026-12-04T12:00:00.000Z" }));

async function setUp(page: Page): Promise<() => string> {
  let taskId = "";
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = (await response.json()) as { session: { body: { task: { taskId: string; workflow?: Record<string, unknown> } } } };
    const task = body.session.body.task;
    taskId = task.taskId;
    task.workflow = { ...(task.workflow ?? {}), stage: "PLAN_REVIEW", state: "WAITING", artifacts };
    await route.fulfill({ response, json: body });
  });
  await page.route(/\/v1\/web\/decisions$/u, (route) => { const card: unknown = JSON.parse(JSON.stringify(cards.views["approve_plan"]).replaceAll("11111111-1111-4111-8111-111111111111", taskId === "" ? "11111111-1111-4111-8111-111111111111" : taskId)); return route.fulfill({ json: card }); });
  await page.route(/\/tasks\/[^/]+\/documents\/requirements(\?.*)?$/u, (route) => route.fulfill({ json: REQUIREMENTS }));
  await page.route(/\/tasks\/[^/]+\/documents\/design(\?.*)?$/u, (route) => route.fulfill({ json: DESIGN }));
  await page.route(/\/tasks\/[^/]+\/documents\/plan(\?.*)?$/u, (route) => route.fulfill({ json: new URL(route.request().url()).searchParams.get("version") === "1" ? PLAN_V1 : PLAN_V2 }));
  return () => taskId;
}

test("each side panel tab and details section shows its own document, the plan shows checks, steps and versions, and a comment box opens", async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  const task = await setUp(page);
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Task views ${String(Date.now())}`);
  await expect.poll(task).not.toBe("");
  await page.reload();
  const url = page.url().split("#")[0]!;
  const shot = (name: string) => page.screenshot({ path: testInfo.outputPath(name + ".png") });
  const entry = (tab: string) => page.getByTestId("stage-row").getByRole("tab", { name: new RegExp("^" + tab, "u") });

  await entry("Requirements").click();
  const panel = page.locator(".rv-rail-panel");
  await expect(panel.getByText("Requirements v1", { exact: true })).toBeVisible();
  await expect(panel.getByText("What it must do")).toBeVisible();
  await expect(panel.getByText("it is tried again, up to three times", { exact: false })).toBeVisible();
  await expect(panel.getByText("src/retry.ts")).toHaveCount(0);
  await expect(panel.getByText("Retry unit tests")).toHaveCount(0);
  await shot("panel-requirements");

  await entry("Design").click();
  await expect(panel.getByText("Design v1", { exact: true })).toBeVisible();
  await expect(panel.getByText("How it will work")).toBeVisible();
  await expect(panel.getByText("The wait before each retry doubles", { exact: false })).toBeVisible();
  await expect(panel.getByText("src/retry.ts")).toBeVisible();
  await expect(panel.getByText("The refund flow stays as it is.")).toBeVisible();
  await expect(panel.getByText("A slow gateway could hold a retry open", { exact: false })).toBeVisible();
  await expect(panel.getByText("it is tried again, up to three times", { exact: false })).toHaveCount(0);
  await shot("panel-design");

  await entry("Plan").click();
  await expect(panel.getByText("Plan v2", { exact: true })).toBeVisible();
  await expect(panel.getByText("Not approved yet")).toBeVisible();
  await expect(panel.getByText("What it will do")).toBeVisible();
  await expect(panel.getByText("Checks for requirement 1")).toBeVisible();
  await expect(panel.getByText("Retry unit tests", { exact: false }).first()).toBeVisible();
  await expect(panel.getByText("Other checks")).toBeVisible();
  await expect(panel.getByTestId("plan-steps")).toContainText("Carry the idempotency key");
  await expect(panel.getByTestId("plan-versions")).toContainText("What changed from v1");
  await expect(panel.getByTestId("plan-versions")).toContainText("Added requirement 3");
  await expect(panel.getByText("The wait before each retry doubles", { exact: false })).toHaveCount(0);
  await shot("panel-plan");
  await panel.getByRole("button", { name: "Show v1" }).click();
  await expect(panel.getByTestId("plan-earlier-version")).toContainText("A charge that times out is tried again");
  await panel.getByTestId("plan-earlier-version").scrollIntoViewIfNeeded();
  await shot("panel-plan-v1-open");
  // A comment box opens on a requirement (the first Comment button of the plan itself, not the earlier version).
  await panel.getByTestId("plan-body-plan").first().getByRole("button", { name: /Comment/u }).first().click();
  await expect(panel.getByTestId("comment-who-reads")).toBeVisible();
  await panel.getByTestId("comment-who-reads").scrollIntoViewIfNeeded();
  await shot("panel-plan-comment-box");

  await page.goto(url + "?view=details&legacy=1");
  for (const [name, text, absent] of [["requirements", "it is tried again, up to three times", "src/retry.ts"], ["design", "The wait before each retry doubles", "it is tried again, up to three times"]] as const) {
    const section = page.getByTestId("section-" + name);
    await section.locator("summary").click();
    await expect(section.getByText(text, { exact: false })).toBeVisible();
    await expect(section.getByText(absent, { exact: false })).toHaveCount(0);
    await section.scrollIntoViewIfNeeded();
    await shot("details-" + name);
  }
});

test("the approval card stays where it is while the activity grows, and stays on screen while the page scrolls (G1204-133)", async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  const task = await setUp(page);
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Card steady ${String(Date.now())}`);
  await expect.poll(task).not.toBe("");
  await page.reload();
  const dock = page.getByTestId("session-dock");
  const approve = dock.getByRole("button", { name: /^Approve/u }).first();
  await expect(approve).toBeVisible();
  const before = await approve.boundingBox();
  // Grow the activity the way a long run does: the Now bar is above the story, so nothing that grows sits above it.
  await page.evaluate(() => {
    const story = document.querySelector(".rv-stream-main")!;
    const filler = document.createElement("div");
    filler.style.height = "1400px";
    filler.setAttribute("data-testid", "test-filler");
    story.insertBefore(filler, story.firstChild);
  });
  await page.waitForTimeout(300);
  const after = await approve.boundingBox();
  await page.screenshot({ path: testInfo.outputPath("card-after-growth.png") });
  expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1);
  // Following the feed to its end (the page scrolls to the bottom) does not take the buttons off the screen: the bar stays at the top.
  await page.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); for (const element of document.querySelectorAll("main, [data-scroll]")) element.scrollTop = element.scrollHeight; });
  await page.waitForTimeout(300);
  await expect(approve).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("stage-row")).toBeInViewport({ ratio: 1 });
});

test("the start box stays where it is while the options and the estimate open (G1204-119)", async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await new ProjectPage(page).open(PROJECT);
  const box = page.getByTestId("start-work-text");
  await expect(box).toBeVisible();
  const before = await box.boundingBox();
  await box.fill("Add a retry to the billing webhook and keep the refund flow as it is");
  await expect(page.getByTestId("start-path")).toBeVisible();
  await page.waitForTimeout(2500);
  const after = await box.boundingBox();
  await page.screenshot({ path: testInfo.outputPath("start-box-after-estimate.png") });
  expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1);
});
