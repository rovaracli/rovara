import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage } from "./pages/index.js";

// Fixtures from Batch 1204U: a task waiting at plan approval. Requirements and design are approved (v1); the plan is v2, not approved yet, and v1 is one press away. Each document has DIFFERENT content, so one panel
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


// Batch 1204AG (website): comments on requirements, design and plan, end to end on the pretend Code. A post goes through Cloud's new route to Code and the thread shows under the item; the labels, the state-dependent
// words, Rovara's answers and the older-Code fallback are shown on the real page. Screenshots go to ROVARA_COMMENT_SHOTS (the lane's folder) when it is set, else to the test output folder.
const commentPath = /\/tasks\/[^/]+\/comments(\?.*)?$/u;
const at = "2026-12-04T12:00:00.000Z";
const crafted = (comments: unknown[], role: string) => ({ comments, you: { role } });
const review = (id: string, anchor: string, text: string, extra: Record<string, unknown> = {}) => ({ commentId: id, document: "plan", author: { developerId: "d1", name: "Sam" }, text, at, rev: 1, resolved: false, anchor, version: 2, kind: "review", ...extra });

async function openPlan(page: Page, title: string) {
  await page.setViewportSize({ width: 1280, height: 900 });
  const task = await setUp(page);
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(title);
  await expect.poll(task).not.toBe("");
  await page.reload();
}
const shotTo = (page: Page, testInfo: { outputPath(name: string): string }) => (name: string) => page.screenshot({ path: process.env["ROVARA_COMMENT_SHOTS"] === undefined ? testInfo.outputPath(name + ".png") : process.env["ROVARA_COMMENT_SHOTS"] + "/" + name + ".png" });
const tab = (page: Page, name: string) => page.getByTestId("stage-row").getByRole("tab", { name: new RegExp("^" + name, "u") });

test("a comment posted in the Plan panel reaches Code through Cloud and shows under its requirement", async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  await openPlan(page, `Comment post ${String(Date.now())}`);
  const shot = shotTo(page, testInfo);
  await tab(page, "Plan").click();
  const panel = page.locator(".rv-rail-panel");
  await expect(panel.getByTestId("comment-who-reads-panel")).toContainText("Comments here go to Rovara when you press Request changes");
  await panel.getByTestId("plan-body-plan").first().getByRole("button", { name: /Comment/u }).first().click();
  await panel.getByRole("textbox").first().fill("Say what happens on the fourth timeout");
  await shot("1-comment-box-owner-review-waiting");
  const posted = page.waitForResponse((response) => commentPath.test(response.url()) && response.request().method() === "POST");
  await panel.getByRole("button", { name: "Send" }).click();
  expect((await posted).status()).toBe(201);
  await expect(panel.getByText("Say what happens on the fourth timeout")).toBeVisible();
  await shot("2-thread-under-item");
});

test("labels, Resolve and Rovara's answers show on the Plan and Requirements panels", async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  const list = [
    review("c-1", "claim:1", "Say how many tries", { handled: { outcome: "changed", reason: "", version: 2 }, resolved: true, version: 1 }),
    review("c-2", "claim:1", "Make it five", { handled: { outcome: "not_changed", reason: "Three is the product rule", version: 2 }, resolved: true, version: 1 }),
    review("c-3", "claim:3", "Log each retry", { handled: { outcome: "not_answered", reason: "", version: 2 }, resolved: true, version: 1 }),
    review("c-4", "claim:3", "Which logger?"),
    { ...review("c-5", "claim:2", "Seen this before", { kind: "note", author: { developerId: "d2", name: "Zed" } }) },
  ];
  await page.route(commentPath, (route) => route.request().method() === "GET" ? route.fulfill({ json: crafted(list, "owner") }) : route.continue());
  await openPlan(page, `Comment labels ${String(Date.now())}`);
  const shot = shotTo(page, testInfo);
  await tab(page, "Plan").click();
  const panel = page.locator(".rv-rail-panel");
  await expect(panel.getByTestId("comment-handled")).toHaveCount(3);
  await expect(panel.getByTestId("comment-handled").nth(0)).toContainText("Changed in v2");
  await expect(panel.getByTestId("comment-handled").nth(1)).toContainText("Not changed: Three is the product rule");
  await expect(panel.getByTestId("comment-handled").nth(2)).toContainText("Not answered");
  await expect(panel.getByText("Rovara reads this when you request changes").first()).toBeVisible();
  await expect(panel.getByRole("button", { name: "Resolve the comment by Sam" })).toHaveCount(1);
  await shot("3-labels-resolve-and-rovara-answers");
  await tab(page, "Requirements").click();
  await expect(panel.getByTestId("comment-who-reads-panel")).toContainText("Comments here are notes for people");
  await shot("4-requirements-approved-notes-for-people");
});

test("a viewer comments as a note; a People viewer reads only", async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  let role = "other";
  const list = [review("c-1", "claim:1", "Seen", { kind: "note" })];
  await page.route(commentPath, (route) => route.request().method() === "GET" ? route.fulfill({ json: crafted(list, role) }) : route.continue());
  await openPlan(page, `Comment viewer ${String(Date.now())}`);
  const shot = shotTo(page, testInfo);
  await tab(page, "Plan").click();
  const panel = page.locator(".rv-rail-panel");
  await expect(panel.getByTestId("comment-who-reads-panel")).toContainText("Comments here are notes for people");
  await expect(panel.getByRole("button", { name: /^Resolve/u })).toHaveCount(0);
  await shot("5-viewer-notes");
  role = "viewer";
  await page.reload();
  await tab(page, "Plan").click();
  await expect(panel.getByTestId("comments-read-only")).toBeVisible();
  await expect(panel.getByRole("button", { name: /^Comment on/u })).toHaveCount(0);
  await shot("6-people-viewer-read-only");
});

test("an older Code: the comment boxes are gone and the panel says comments are not available", async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  await page.route(commentPath, (route) => route.request().method() === "GET" ? route.fulfill({ status: 501, json: { error: { code: "NOT_ON_CODE_YET", message: "Comments aren't available on this installation yet." } } }) : route.continue());
  await openPlan(page, `Comment old code ${String(Date.now())}`);
  const shot = shotTo(page, testInfo);
  await tab(page, "Plan").click();
  const panel = page.locator(".rv-rail-panel");
  await expect(panel.getByTestId("comments-unavailable")).toContainText("Comments aren't available on this installation yet");
  await expect(panel.getByRole("button", { name: /^Comment on/u })).toHaveCount(0);
  await shot("7-older-code-comments-not-available");
});

const NEW_DESIGN = { ...DESIGN, approved: false, design: {
  approach: "A retry loop wraps the charge call and waits longer after each failure.", changes: [{ area: "src/retry.ts", change: "Adds the retry loop.", why: "It is the behaviour asked for." }], interfaces: [{ what: "charge() options", change: "Takes a retry limit." }],
  alternatives: [{ option: "Retry in the queue worker", whyNot: "It retries charges the caller gave up on." }], risks: [{ risk: "A slow gateway holds a retry open.", mitigation: "Each try has its own timeout." }],
  covers: [{ requirementId: "1", how: "The loop retries." }, { requirementId: "2", how: "A key stops a second charge." }] } };

test("the new design (approach, changes, trade-offs, risks) takes comments on the whole design and on each requirement it covers; the hint sits with those boxes", async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  const list: unknown[] = [];
  await page.route(commentPath, (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: crafted(list, "owner") });
    const sent = route.request().postDataJSON() as { document: string; text: string; anchor?: string };
    const saved = review("c-new-" + String(list.length), sent.anchor === "document" ? "document" : (sent.anchor ?? ""), sent.text, { document: sent.document, version: 1, author: { developerId: "d1", name: "Priya" } });
    list.push(sent.anchor === "document" ? { ...saved, anchor: undefined } : saved);
    return route.fulfill({ status: 201, json: { comment: saved } });
  });
  await openPlan(page, `Comment new design ${String(Date.now())}`);
  await page.route(/\/tasks\/[^/]+\/documents\/design(\?.*)?$/u, (route) => route.fulfill({ json: NEW_DESIGN }));
  await page.reload();
  const shot = shotTo(page, testInfo);
  await tab(page, "Design").click();
  const panel = page.locator(".rv-rail-panel");
  await expect(panel.getByTestId("design-sections")).toBeVisible();
  await expect(panel.getByTestId("comment-who-reads-panel")).toContainText("Comments here go to Rovara when you press Request changes");
  await panel.getByRole("button", { name: "Comment on the design" }).click();
  await panel.getByRole("textbox").first().fill("Why not retry in the queue worker?");
  await shot("8-new-design-comment-on-whole-design");
  const posted = page.waitForResponse((response) => commentPath.test(response.url()) && response.request().method() === "POST");
  await panel.getByRole("button", { name: "Send" }).click();
  const response = await posted;
  expect(response.status()).toBe(201);
  expect(response.request().postDataJSON()).toMatchObject({ document: "design", anchor: "document" });
  await expect(panel.getByTestId("design-comments").getByText("Why not retry in the queue worker?")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Comment on 2" })).toBeVisible();
  await shot("9-new-design-boxes-on-requirements-it-covers");
});
