// Mocks 12-11 (lane MB), frames 01, 02 and 03 in a real browser: Home's Needs you rows, Home on a phone and the Tasks tabs. The pretend Code sends no task views and none of Code lane M's new fields yet, so the task
// list is answered here with fixtures (the same ones the unit tests use) that carry the PROVISIONAL field names of tests/web/mocks-1211-home.test.ts. With MOCKS_SHOTS_DIR set, each screen is kept as a picture.
import { expect, test } from "./fixtures.js";
import { ROUTES } from "./pages/index.js";
import { mockShot } from "./pages/mocks-shot.js";
import { rowFixture, viewFixture } from "../support/today-fixture.js";
import type { Page } from "@playwright/test";

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const PR = (repo: string, number: number) => ({ repo, url: `https://github.com/example-co/${repo}/pull/${String(number)}`, number, state: "open", checks: "pass" });
const proof = (proven: number, notChecked: string[] = []) => ({ level: notChecked.length === 0 ? "proven" : "partly_proven", requirements: Array.from({ length: proven }, (_, index) => ({ id: `r${String(index)}`, text: "A requirement", status: "proven", evidence: [] })), checks: [], pictures: [], notChecked: notChecked.map(what => ({ what, why: "needs real data" })) });
const NEEDS = [
 rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", { status: "needs_you", stage: "plan", title: "Add CSV export to orders", updatedAt: ago(4), headline: "Approve the plan · 3 files · 2 tests + 1 picture · risk medium · about $0.40 to $0.90", move: { who: "you" }, wait: { code: "PLAN_APPROVAL" },
  action: { id: "plan.approve", label: "Approve plan", allowed: true }, secondary: [{ id: "plan.changes", label: "Ask for changes", allowed: true }, { id: "plan.reject", label: "Reject", allowed: true }],
  needs: { reason: "Dana Whitfield asked for this in Slack. You are a co-owner of this task.", actionId: "plan.approve", actionLabel: "Approve plan" } } as never)),
 rowFixture("t2aaaaaaaaaaaaaaaaaa", viewFixture("t2", { status: "needs_you", stage: "pull_request", title: "Fix date parsing in reports", project: { id: "reports-api", name: "Reports API" }, updatedAt: ago(30), headline: "You asked for this. The pull request is still a draft because one requirement couldn't be checked: the time zone case needs real report data. Look at that case before you merge.",
  move: { who: "you" }, wait: { code: "READY_TO_MERGE" }, prs: [PR("reports-api", 41)], proof: proof(2, ["The time zone case"]), action: { id: "pull-request.merge", label: "Merge #41", allowed: true }, secondary: [{ id: "pull-request.send_back", label: "Send back", allowed: true }] } as never)),
 rowFixture("t3aaaaaaaaaaaaaaaaaa", viewFixture("t3", { status: "needs_you", stage: "pull_request", title: "Tidy the invoice email template", updatedAt: ago(60), headline: "This repo needs one person's review on GitHub before anything merges, and you are a reviewer. Rovara can't do this step for you.", move: { who: "you" }, wait: { code: "TEAMMATE_REVIEW" }, prs: [{ ...PR("orders-web", 57), state: "open" }],
  proof: proof(3), action: { id: "pull-request.open", label: "Review #57 on GitHub", allowed: true, href: "https://github.com/example-co/orders-web/pull/57" } } as never)),
 rowFixture("t4aaaaaaaaaaaaaaaaaa", viewFixture("t4", { status: "needs_you", stage: "plan", title: "Rename the billing settings page", updatedAt: ago(120), headline: "Rovara can't go on without this: \"Should old links to /settings/billing keep working?\" You asked for this task.", move: { who: "you" }, wait: { code: "QUESTION" }, action: { id: "answer", label: "Answer the question", allowed: true } } as never)),
 rowFixture("t5aaaaaaaaaaaaaaaaaa", viewFixture("t5", { status: "stopped", stage: "pull_request", title: "Rate limit on /login", project: { id: "auth-api", name: "Auth API" }, updatedAt: ago(180), headline: "Someone changed the same file after Rovara started. Rovara can bring in the new code and run the checks again.", move: { who: "you" },
  stop: { code: "MERGE_CONFLICT", params: {}, cause: "The pull request conflicts with main.", fixer: "requester", action: { id: "step.retry", label: "Update and retry", allowed: true } }, action: { id: "step.retry", label: "Update and retry", allowed: true } } as never)),
];
const WORKING = [
 rowFixture("t6aaaaaaaaaaaaaaaaaa", viewFixture("t6", { status: "working", stage: "build", title: "Add pagination to invoices", updatedAt: ago(2), headline: "Building. Running tests, 2 of 3." })),
 rowFixture("t7aaaaaaaaaaaaaaaaaa", viewFixture("t7", { status: "queued", stage: "plan", title: "Add a health page for the queue", project: { id: "reports-api", name: "Reports API" }, updatedAt: ago(6), headline: "Queued." }), { queue: { position: 2, reason: "some_running", holders: [{ taskId: "h1", title: "A", needsPerson: false }, { taskId: "h2", title: "B", needsPerson: false }] } }),
 rowFixture("t8aaaaaaaaaaaaaaaaaa", viewFixture("t8", { status: "waiting", stage: "plan", title: "Show the app version in the footer", project: { id: "mobile-app", name: "Mobile app" }, updatedAt: ago(20), headline: "", move: { who: "role", role: "a maintainer" }, wait: { code: "PLAN_APPROVAL" }, deciders: "Lee Tran (who asked), a Mobile app maintainer or a company admin" } as never)),
];
const DONE = [rowFixture("t9aaaaaaaaaaaaaaaaaa", viewFixture("t9", { status: "done", outcome: "merged", stage: "done", title: "Add a GET /version endpoint", updatedAt: ago(300), headline: "Merged by you. Proven 3 of 3.", approvedBy: { by: { id: "dev_sam", name: "Sam Okafor" }, at: "2026-12-10T10:00:00.000Z" } } as never))];

async function sidebarLoaded(page: Page): Promise<void> {
  await expect(page.getByTestId("sidebar-fallback")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Today/u })).toBeVisible();
}

test("f01 and f02: Home's Needs you rows with their action and reason, on a computer and on a phone", async ({ page }) => {
  await page.route("**/v1/web/sessions*", (route) => route.fulfill({ json: { tasks: [...NEEDS, ...WORKING, ...DONE] } }));
  await page.goto(ROUTES.home);
  await expect(page.getByTestId("today-needs-you-count")).toHaveText("5");
  await expect(page.getByTestId("today-ask").first()).toHaveText("Approve the plan");
  await expect(page.getByTestId("today-action-direct")).toHaveText("Approve plan");
  await page.getByRole("button", { name: "Show Recently done" }).click();
  await sidebarLoaded(page);
  await mockShot(page, "f01-home-needs-you");
  await page.setViewportSize({ width: 390, height: 844 });
  await mockShot(page, "f02-home-phone", 390);
});

test("f03: Tasks tabs, a starting task under Running, a place in line and an empty tab that says where the others are", async ({ page }) => {
  const running = (id: string, title: string, extra: Record<string, unknown> = {}) => rowFixture(id, viewFixture(id.slice(0, 2), { status: "working", stage: "build", title, updatedAt: ago(2), headline: "Building. Running tests, 2 of 3." }), extra);
  const tasks = [running("t6aaaaaaaaaaaaaaaaaa", "Add pagination to invoices"), { ...running("t7aaaaaaaaaaaaaaaaaa", "Speed up the search index", { status: "STARTING" }), workflow: undefined },
   rowFixture("t8aaaaaaaaaaaaaaaaaa", viewFixture("t8", { status: "queued", stage: "plan", title: "Add a health page for the queue", updatedAt: ago(6), headline: "Queued." }), { status: "STARTING", queue: { position: 1, reason: "some_running", holders: [{ taskId: "h1", title: "A", needsPerson: false }, { taskId: "h2", title: "B", needsPerson: false }] } }),
   ...DONE];
  await page.route("**/v1/web/sessions*", (route) => route.fulfill({ json: { tasks } }));
  await page.goto(`${ROUTES.work}?filter=running`);
  await expect(page.getByTestId("work-status-starting").first()).toBeVisible();
  await sidebarLoaded(page);
  await mockShot(page, "f03-tasks-queue-tabs-a-running");
  await page.goto(`${ROUTES.work}?filter=waiting`);
  await expect(page.getByText("1st in line. Starts when one of your 2 running tasks finishes.").first()).toBeVisible();
  await mockShot(page, "f03-tasks-queue-tabs-b-waiting");
  await page.route("**/v1/web/sessions*", (route) => route.fulfill({ json: { tasks: tasks.filter((one) => one.taskId !== "t8aaaaaaaaaaaaaaaaaa") } }));
  await page.goto(`${ROUTES.work}?filter=waiting`);
  await expect(page.getByTestId("work-empty-tab")).toContainText("1 task is starting right now. See it in Working");
  await mockShot(page, "f03-tasks-queue-tabs-c-empty");
});
