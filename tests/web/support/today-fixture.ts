// Task list rows that carry Code's task view (one-plan Appendix A.1), for Today, the sidebar count and the screenshots.
import type { OneTaskView } from "@agentx/contracts/web";
export const NOW = Date.parse("2026-12-10T18:00:00.000Z");
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
export function viewFixture(id: string, overrides: Partial<OneTaskView> = {}): OneTaskView {
 return {
  id, version: 3, project: { id: "orders-web", name: "Orders web" }, source: { kind: "web", requestedBy: { id: "p1", name: "Dana" } },
  asked: "Add a CSV export button to the orders page. Admins only.", title: "Add CSV export to orders", stage: "plan", status: "working", headline: "Building · running tests, 2 of 3.",
  move: { who: "rovara" }, secondary: [], proof: { level: "not_proven", requirements: [], checks: [], pictures: [], notChecked: [] }, cost: { spentUsd: 0.31, limitUsd: 5 }, prs: [], proofHere: "Proof here: tests and pictures. Not CI.",
  updatedAt: minutesAgo(10), ...overrides,
 };
}
/** A list row as Cloud's `/v1/app/sessions` answers it, with its view (omit `view` for a row from a Code that sends none). */
export function rowFixture(id: string, view: OneTaskView | undefined, extras: Record<string, unknown> = {}) {
 return { taskId: id, sessionId: "ses_" + id.padEnd(20, "0").slice(0, 20), title: view?.title ?? "A task with no view", project: view?.project.name ?? "orders-web", status: "RUNNING", updatedAt: view?.updatedAt ?? minutesAgo(5), createdAt: minutesAgo(60), pullRequests: (view?.prs ?? []).map(pr => ({ repository: pr.repo, number: pr.number, url: pr.url, state: pr.state === "draft" ? "open" : pr.state })), ...(view === undefined ? {} : { view }), ...extras };
}
/** The task list Today's screenshot and tests draw: two that need you, a stop, two working (one waiting on someone), two done (and one finished too long ago). Every row carries a view: rows from a Code that sends none are tested apart. */
export function todayRows() {
 return [
  rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", { status: "needs_you", stage: "plan", title: "Add CSV export to orders", headline: "Approve the plan · 3 files · 2 tests + 1 picture · risk Medium", move: { who: "you" }, action: { id: "review_plan", label: "Review plan", allowed: true }, wait: { code: "PLAN_APPROVAL" }, updatedAt: minutesAgo(4) })),
  rowFixture("t2aaaaaaaaaaaaaaaaaa", viewFixture("t2", { status: "needs_you", stage: "pull_request", title: "Fix date parsing in reports", project: { id: "reports-api", name: "Reports API" }, headline: "Ready to merge. Merging puts the code in main. It doesn't deploy it.", move: { who: "you" }, action: { id: "merge", label: "Merge #41", allowed: true }, wait: { code: "READY_TO_MERGE" },
   prs: [{ repo: "reports-api", url: "https://github.com/acme/reports-api/pull/41", number: 41, state: "open", checks: "pass" }],
   proof: { level: "proven", requirements: [{ id: "r1", text: "Dates parse", status: "proven", evidence: [] }, { id: "r2", text: "Old dates", status: "proven", evidence: [] }], checks: [], pictures: [], notChecked: [{ what: "Large reports", why: "tests use 3 rows" }] }, updatedAt: minutesAgo(30) })),
  rowFixture("t3aaaaaaaaaaaaaaaaaa", viewFixture("t3", { status: "stopped", stage: "pull_request", title: "Rate limit on /login", project: { id: "auth-api", name: "Auth API" }, headline: "The pull request has a merge conflict with main.", move: { who: "you" }, action: { id: "resolve", label: "Resolve", allowed: true }, updatedAt: minutesAgo(90) })),
  rowFixture("t4aaaaaaaaaaaaaaaaaa", viewFixture("t4", { status: "working", stage: "build", title: "Add pagination to invoices", updatedAt: minutesAgo(2) })),
  rowFixture("t5aaaaaaaaaaaaaaaaaa", viewFixture("t5", { status: "waiting", stage: "plan", title: "Rename the billing settings page", headline: "Waiting on Sam to approve the plan.", move: { who: "person", person: { id: "p2", name: "Sam" } }, wait: { code: "PLAN_APPROVAL", who: { id: "p2", name: "Sam" } }, updatedAt: minutesAgo(20) })),
  rowFixture("t6aaaaaaaaaaaaaaaaaa", viewFixture("t6", { status: "done", outcome: "merged", stage: "done", title: "Add a GET /version endpoint", headline: "Merged pull request #12.", updatedAt: minutesAgo(300) })),
  rowFixture("t7aaaaaaaaaaaaaaaaaa", viewFixture("t7", { status: "done", outcome: "answered", stage: "done", title: "Does /health exist?", headline: "It already exists: GET /health in routes.py:32-34.", updatedAt: minutesAgo(1500) })),
  rowFixture("t8aaaaaaaaaaaaaaaaaa", viewFixture("t8", { status: "done", outcome: "merged", stage: "done", title: "An old finished task", updatedAt: minutesAgo(60 * 24 * 9) })),
 ];
}
