// ONE-PLAN 1210: task views in every state the task page draws (PLAN.md 5.3, 7.6, 7.7, 7.12, Appendix C.4 and C.5), shaped as Code's view (Appendix A.1). Shared by the page's component tests, the
// banned-words test and the pretend Code's `/v1/dev/tasks/{id}/view` (the screen captures). Plain data: a test that wants a variant spreads over one.
// Code API 1.48: every action that needs typed values carries its form (`fields`, the registry's own `describe` list). Cloud draws it generically and knows no action id.
export const REQUEST_CHANGES_FIELDS = [{ kind: "text", id: "reason", label: "What should change?", required: true, max: 500, multiline: true }];
export const REJECT_FIELDS = [{ kind: "text", id: "reason", label: "Why reject it?", required: true, max: 500, multiline: true }];
export const SEND_BACK_FIELDS = [{ kind: "text", id: "instructions", label: "What should coding do?", required: false, max: 1000, multiline: true }];
export const VIEW_TASK_ID = "33333333-3333-4333-8333-333333333333";
const at = "2026-12-10T19:35:00.000Z";
const dana = { id: "d-dana", name: "Dana" };
const evidenceLink = (sha: string) => `/v1/app/tasks/${VIEW_TASK_ID}/evidence/${sha.repeat(64).slice(0, 64)}`;

const PICTURE = { page: "/orders", before: evidenceLink("a"), after: evidenceLink("b"), consoleErrors: { before: 0, after: 0 }, failedRequests: { before: 0, after: 0 } };
const REQUIREMENTS = [
 { id: "r1", text: "An admin sees an Export button on /orders", status: "proven", evidence: [{ kind: "picture", label: "picture (after)", link: evidenceLink("a") }] },
 { id: "r2", text: "The file has the table's columns", status: "proven", evidence: [{ kind: "check", label: "test csv.test.ts", link: "https://github.com/acme/orders-web/blob/rovara/csv/web/src/lib/csv.test.ts" }] },
 { id: "r3", text: "A non-admin does not see the button", status: "proven", evidence: [{ kind: "check", label: "test Orders.test.tsx", link: "https://github.com/acme/orders-web/blob/rovara/csv/web/src/pages/Orders.test.tsx" }] },
];
const CHECKS = [
 { name: "Unit tests", command: "npm test", result: "pass", reason: "312 tests · 41 s", link: "https://github.com/acme/orders-web/actions/runs/1" },
 { name: "Type check", command: "npx tsc --noEmit", result: "pass", reason: "12 s", link: "https://github.com/acme/orders-web/actions/runs/2" },
 { name: "Lint", command: "npm run lint", result: "failing_before", reason: "the same 2 warnings as main", link: "https://github.com/acme/orders-web/actions/runs/3" },
 { name: "Pictures of /orders", result: "pass", reason: "console errors 0 → 0 · failed requests 0 → 0", link: evidenceLink("a") },
];
const NOT_CHECKED = [
 { what: "The CSV download in a real browser click", why: "pages are pictured, not clicked" },
 { what: "Large tables", why: "tests use 3 rows" },
];
const PROVEN = { level: "proven", requirements: REQUIREMENTS, checks: CHECKS, pictures: [PICTURE], notChecked: NOT_CHECKED, candidate: { repos: ["orders-web"], files: 3, plus: 84, minus: 2, setupFilesExcluded: 1 } };
// ONE-PLAN 1210 (Code #2062): every proven requirement says HOW it was proven (`provenBy`); a requirement a picture sits beside and no check asserts is Not proven with the picture attached.
const PROVEN_HOW = { ...PROVEN, requirements: [
 { ...REQUIREMENTS[0], provenBy: "browser-signed-in" },
 { ...REQUIREMENTS[1], provenBy: "test" },
 { ...REQUIREMENTS[2], provenBy: "test-simulated-sign-in" },
 { id: "r4", text: "A signed-out visitor is sent to sign in", status: "proven", provenBy: "browser-signed-out", evidence: [{ kind: "browser", label: "browser check /orders (signed out)", link: evidenceLink("c") }] },
 { id: "r5", text: "The button matches the page's other buttons", status: "not_checked", evidence: [{ kind: "picture", label: "picture (after)", link: evidenceLink("b") }] },
], level: "partly_proven" };
// The plan card Code serves while a plan waits (Code API 1.47, the task view's `card`; FABLE-ZERO-SETUP-AND-PLAN-UI-1210 3.5): the page draws it as sent.
const NO_CHECK_APPEARANCE = "No check can prove this. You'll get before and after pictures to judge.";
const PLAN_CARD = {
 kind: "plan", label: "Plan to approve", title: "Add CSV export to the orders page", asked: "Add a CSV export to the orders page, admins only.",
 willDo: "Add an Export CSV button to the orders page that downloads the table. Only admins see it.",
 requirements: [
  { id: "1", text: "An admin sees an \"Export CSV\" button on the orders page", proof: "test", how: "Test: shows the orders page to an admin and finds the button.", baseExpectation: "fails_today" },
  { id: "2", text: "The file has the table's columns and one row per order", proof: "test", how: "Test: builds the file from 3 orders and compares it.", baseExpectation: "fails_today" },
  { id: "3", text: "The button matches the page's other buttons", proof: "not_planned", how: NO_CHECK_APPEARANCE, baseExpectation: "none", noCheck: "appearance" },
  { id: "4", text: "A member does not see the button", proof: "browser", how: "Browser check on /orders: the button is not there.", baseExpectation: "fails_today", countsWith: "1", signedIn: true },
 ],
 requirementsMore: 0, requirementsTotal: 4, files: ["web/src/pages/Orders.tsx", "web/src/lib/csv.ts", "web/src/lib/csv.test.ts"], filesMore: 0, wontTouch: ["The refund flow", "the orders API", "who counts as an admin"],
 risk: { word: "Medium", reason: "it changes what a role can see" }, limitUsd: 5, cost: { lowUsd: 0.4, highUsd: 0.9 }, minutes: { low: 10, high: 20 },
 rows: { changes: "3 files: web/src/pages/Orders.tsx, web/src/lib/csv.ts, web/src/lib/csv.test.ts", wontTouch: "The refund flow · the orders API · who counts as an admin", risk: "Medium: it changes what a role can see", cost: "About $0.40 to $0.90 of your $5.00 limit · 10 to 20 minutes" },
 nextStep: "After you approve, Rovara writes the code and opens a pull request. Nothing merges without you.", characters: 900, fullCharacters: 900, tooBig: false, approval: { state: "needs_you" },
};
const NOTHING = { level: "not_proven", requirements: [], checks: [], pictures: [], notChecked: [] };
const PR = { repo: "orders-web", url: "https://github.com/acme/orders-web/pull/8", number: 8, state: "open", checks: "pass" };

/** The parts every view shares: a web-app task Dana asked for on Orders web. */
export const baseView = {
 id: VIEW_TASK_ID, version: 7, project: { id: "p-orders", name: "Orders web" },
 source: { kind: "slack", link: "https://acme.slack.com/archives/C1/p1", requestedBy: dana },
 asked: "Add a CSV export button to the orders page. Admins only.", title: "Add CSV export to the orders page",
 stage: "build", status: "working", headline: "Building · running tests, 2 of 3 · 6 min. Rovara is quiet while tests run.", move: { who: "rovara" },
 secondary: [{ id: "task.stop", label: "Stop", allowed: true, confirm: "Stop this task? The change so far is kept." }],
 proof: NOTHING, cost: { spentUsd: 0.31, limitUsd: 5, estimate: { lowUsd: 0.4, highUsd: 0.9 } }, prs: [], proofHere: "Proof here: tests and pictures. Not CI.", updatedAt: at,
 /** Ask is on for this reader (Code's K2 `canAsk`): the page offers Ask only when Code says so. */
 canAsk: true,
};

/** Every state the page draws, by name. The names are the screen captures' file names (taskpage-<name>.png). */
export const VIEWS: Record<string, Record<string, unknown>> = {
 queued: { ...baseView, stage: "plan", status: "queued", headline: "Queued: 2 tasks are ahead of this one. It starts by itself.", wait: { code: "QUEUED_CAPACITY" }, cost: { spentUsd: 0, limitUsd: 5 } },
 // Beta 1210: asked a minute ago, its machine still starting (queued, not in a line, no step begun).
 starting: { ...baseView, stage: "plan", status: "queued", firstStepStarted: false, canMessage: false, headline: "Getting ready. Nothing needs you.", updatedAt: "2026-12-10T19:59:00.000Z", cost: { spentUsd: 0, limitUsd: 5 } },
 working: { ...baseView },
 "plan-approval": {
  ...baseView, stage: "plan", status: "needs_you", move: { who: "you" }, wait: { code: "PLAN_APPROVAL" },
  headline: "Approve the plan · 3 files · 2 tests + 1 picture · risk Medium · est. $0.40-0.90",
  action: { id: "plan.approve", label: "Approve", allowed: true }, secondary: [{ id: "plan.request-changes", label: "Request changes", allowed: true, fields: REQUEST_CHANGES_FIELDS }], cost: { spentUsd: 0.12, limitUsd: 5, estimate: { lowUsd: 0.4, highUsd: 0.9 } },
 },
 question: {
  ...baseView, stage: "plan", status: "needs_you", move: { who: "you" }, wait: { code: "QUESTION" },
  headline: "Rovara asks: Should the export include cancelled orders?", action: { id: "task.answer", label: "Answer", allowed: true }, secondary: [],
 },
 "waiting-on-someone": {
  ...baseView, stage: "plan", status: "waiting", move: { who: "role", role: "an admin" }, wait: { code: "PLAN_APPROVAL", role: "an admin" },
  headline: "The plan waits for an admin to approve it: a requester may not approve their own plan here.", secondary: [{ id: "task.ask-admin", label: "Remind an admin", allowed: true }],
 },
 "ready-to-merge": {
  ...baseView, stage: "pull_request", status: "needs_you", move: { who: "you" }, wait: { code: "READY_TO_MERGE" }, headline: "Ready to merge. Proven 3 of 3.",
  action: { id: "task.merge", label: "Merge #8", allowed: true, confirm: "Merging puts the code in main; it does not deploy it." }, secondary: [{ id: "plan.request-changes", label: "Request changes", allowed: true, opensBox: true }],
  proof: PROVEN, prs: [PR], cost: { spentUsd: 0.62, limitUsd: 5 },
 },
 // 7.12 case 2: never "Ready to merge. Everything required is in" beside "0 of 2 proven".
 "ready-not-proven": {
  ...baseView, title: "Fix the orders page title", asked: "Change the orders page title to \"Orders\".", stage: "pull_request", status: "needs_you", move: { who: "you" }, wait: { code: "READY_TO_MERGE" },
  headline: "Ready to merge. Not proven: no check covers 2 requirements.",
  action: { id: "task.merge", label: "Merge anyway", allowed: true, confirm: "Nothing proves this change. Merging puts the code in main; it does not deploy it." }, secondary: [{ id: "proof.add-checks", label: "Ask Rovara to add checks", allowed: true }],
  proof: { level: "not_proven", requirements: [{ id: "r1", text: "The page title reads \"Orders\"", status: "not_proven", evidence: [] }, { id: "r2", text: "No other page title changes", status: "not_proven", evidence: [] }],
   checks: [{ name: "public/index.html contains \"<title>Orders</title>\"", command: "grep -q '<title>Orders</title>' public/index.html", result: "could_not_run", reason: "the check's file was not in the change", link: "" }],
   pictures: [], notChecked: [{ what: "The page in a browser", why: "this project cannot run its app yet", fix: { id: "setup.add-service", label: "Fix setup", allowed: true } }], candidate: { repos: ["orders-web"], files: 1, plus: 1, minus: 1, setupFilesExcluded: 0 } },
  prs: [{ ...PR, number: 7, url: "https://github.com/acme/orders-web/pull/7" }],
 },
 // 7.7: a stopped task with its cause, who can fix it, a working button and the evidence. The last good state stays.
 "stopped-review": {
  ...baseView, title: "Rate limit on /login", project: { id: "p-auth", name: "Auth API" }, asked: "Add a rate limit to /login: 5 tries a minute per address.", stage: "proof", status: "stopped", move: { who: "you" },
  headline: "Stopped: the code review could not start.",
  stop: { code: "REVIEW_COULD_NOT_RUN", params: {}, cause: "The code review could not start: files changed while it started.", fixer: "requester", action: { id: "step.retry", label: "Retry review", allowed: true }, evidence: "https://github.com/acme/auth-api/actions/runs/9", attempts: 2 },
  // Code has no "continue without review" action yet, so the review stop offers only its retry and, for a task that has already stopped, "Close the task" (Code's task-view-words closeLabel), never "Stop".
  secondary: [{ id: "task.close", label: "Close the task", allowed: true, confirm: "Close this task? Nothing more runs on it." }],
  proof: { ...PROVEN, level: "partly_proven", requirements: [REQUIREMENTS[1], { ...REQUIREMENTS[2], status: "not_checked", evidence: [] }], pictures: [] }, prs: [], cost: { spentUsd: 0.88, limitUsd: 5 },
 },
 // 7.12 case 3: a failed AI call is "Stopped" with its cause and Retry now, never "Cancelled" with the reason in the last small line.
 "stopped-model": {
  ...baseView, title: "Check the model on prod", stage: "plan", status: "stopped", move: { who: "you" }, headline: "Stopped. An AI call failed after 3 tries.",
  stop: { code: "PROVIDER_ERROR", params: {}, cause: "The AI provider answered with an error 3 times in a row.", fixer: "rovara", action: { id: "step.retry", label: "Retry now", allowed: true }, attempts: 3 },
  secondary: [{ id: "task.close", label: "Close the task", allowed: true, confirm: "Close this task? Nothing more runs on it." }],
 },
 // 5.3: when the fixer is not this reader the stop is neutral and reads "waiting on an admin", with Ask an admin.
 "stopped-admin": {
  ...baseView, stage: "build", status: "stopped", move: { who: "role", role: "an admin" }, headline: "New work waits until an admin raises the monthly limit.",
  stop: { code: "COMPANY_LIMIT_REACHED", params: { limitUsd: 500 }, cause: "Your company reached its $500.00 monthly limit.", fixer: "admin", action: { id: "task.ask-admin", label: "Ask an admin", allowed: true } },
  secondary: [{ id: "task.close", label: "Close the task", allowed: true }],
 },
 "stopped-platform": {
  ...baseView, stage: "build", status: "stopped", move: { who: "rovara" }, headline: "Something failed on Rovara's side. Retry, or contact support.",
  stop: { code: "PLATFORM_ERROR", params: {}, cause: "Something failed on Rovara's side (ref 7F3K). Retry, or contact support.", fixer: "rovara", action: { id: "step.retry", label: "Retry now", allowed: true }, incidentRef: "7F3K" },
  secondary: [{ id: "support.help", label: "Get help", allowed: true }],
 },
 // 7.12 case 1: a pull request closed on GitHub is "Done · Closed", neutral, with a quiet Reopen. Never "Stopped" with "I'm still changing this pull request".
 "done-closed": {
  ...baseView, title: "Add a line to the README", stage: "done", status: "done", outcome: "closed", move: { who: "nobody" }, headline: "The pull request was closed on GitHub without merging.",
  secondary: [{ id: "pull-request.reopen", label: "Reopen", allowed: true }], proof: { ...PROVEN, requirements: [REQUIREMENTS[0]], pictures: [] }, prs: [{ ...PR, number: 16, url: "https://github.com/acme/orders-web/pull/16", state: "closed", checks: "pass" }],
 },
 "done-merged": { ...baseView, stage: "done", status: "done", outcome: "merged", move: { who: "nobody" }, headline: "Merged into main. Proven 3 of 3.", secondary: [], proof: PROVEN, prs: [{ ...PR, state: "merged" }], cost: { spentUsd: 0.71, limitUsd: 5 } },
 // C.4 Answered: no "What needs you" heading on an answer.
 "done-answered": {
  ...baseView, title: "Add a GET /health endpoint", project: { id: "p-api", name: "Orders API" }, asked: "Add a GET /health endpoint", stage: "done", status: "done", outcome: "answered", move: { who: "nobody" },
  headline: "It already exists: GET /health in routes.py:32-34, tested in test_health.py. No code changed.", action: { id: "task.make-change", label: "Make a change anyway", allowed: true }, secondary: [], cost: { spentUsd: 0.04, limitUsd: 5 },
 },
 "several-repos": {
  ...baseView, stage: "pull_request", status: "needs_you", move: { who: "you" }, wait: { code: "READY_TO_MERGE" }, headline: "Ready to merge 2 pull requests. Proven 4 of 4.",
  action: { id: "task.merge", label: "Merge both", allowed: true, confirm: "Merges orders-api #12 first, then orders-web #8. Merging does not deploy." }, secondary: [],
  proof: { ...PROVEN, requirements: [...REQUIREMENTS, { id: "r4", text: "The API returns the CSV with a header row", status: "proven", evidence: [{ kind: "check", label: "test export_test.py", link: "https://github.com/acme/orders-api/blob/rovara/csv/tests/export_test.py" }] }], notChecked: [NOT_CHECKED[0]], candidate: { repos: ["orders-api", "orders-web"], files: 5, plus: 131, minus: 4, setupFilesExcluded: 0 } },
  prs: [{ repo: "orders-api", url: "https://github.com/acme/orders-api/pull/12", number: 12, state: "open", checks: "pass" }, PR],
 },
};

// Plan card: the plan waiting for approval, drawn as ONE card with the way each requirement will be proved (Code serves `card`).
VIEWS["plan-approval-card"] = { ...VIEWS["plan-approval"]!, card: PLAN_CARD, headline: "Approve the plan · 3 files · risk Medium · est. $0.40-0.90" };
// Someone else must approve: the same card, no buttons.
VIEWS["plan-waiting-card"] = { ...VIEWS["waiting-on-someone"]!, card: { ...PLAN_CARD, approval: { state: "waiting_on", waitingOn: "Waiting on an admin to approve. You can read the plan." } } };
// 7.2 and Code #2062: how each requirement was proven, in the owner's words.
VIEWS["ready-to-merge-how"] = { ...VIEWS["ready-to-merge"]!, headline: "Ready to merge. Partly proven 4 of 5.", proof: PROVEN_HOW };
// A high risk plan: Code's card lists what its approval asks first (`approval.fields`, the same list the door validates), here a line on why and the tick for the parts left out.
VIEWS["plan-approval-card-high"] = { ...VIEWS["plan-approval-card"], card: { ...PLAN_CARD, risk: { word: "High", reason: "it changes who can sign in" }, rows: { ...PLAN_CARD.rows, risk: "High: it changes who can sign in" }, notInPlan: ["Excel export: not asked for by the request"], approval: { state: "needs_you", fields: [{ id: "reason", kind: "text", label: "A line on why you approve this high risk plan", required: true }, { id: "left_out_ack", kind: "tick", label: "I accept that these parts are left out", required: true, value: "yes" }] } } };

// ---- The mocks (mocks-1211/task-page, 12-11): the sample is a made-up store admin app, "Orders web" at Example Co, asked for by Dana. Each name is a frame of board.html; the screenshots of the built page are saved beside the PNGs.
const MOCK_BASE = { ...baseView, title: "Add CSV export to the orders page", asked: "Admins need to download the orders table as a CSV. Members shouldn't see it.", updatedAt: "2026-12-11T15:57:00.000Z" };
const MOCK_NO_CHECK = "No check planned. The test data has 3 orders, so speed can't be measured here.";
const MOCK_REQUIREMENTS = [
 { id: "1", text: "An admin sees an Export CSV button on the orders page.", proof: "browser", how: "Signed-in browser check: opens the orders page as an admin and finds the button.", baseExpectation: "fails_today", signedIn: true , subs: [{ id: "1.1", text: "Pressing it downloads a file named orders-2026-12-11.csv." }] },
 { id: "2", text: "The file has the same columns as the table, in the same order.", proof: "test", how: "Test: exports 3 sample orders and compares the first row with the table headings.", baseExpectation: "fails_today" },
 { id: "3", text: "A member does not see the button, and cannot export by calling the address directly.", proof: "browser", how: "Signed-in browser check as a member. A test calls the export address as a member and expects a refusal.", baseExpectation: "fails_today", signedIn: true },
 { id: "4", text: "An export of 10,000 orders finishes in under 5 seconds.", proof: "not_planned", noCheck: "other", how: MOCK_NO_CHECK, baseExpectation: "none" },
];
const MOCK_CARD = {
 kind: "plan", label: "Plan to approve", title: "Add an Export CSV button for admins on the orders page", asked: "Admins need to download the orders table as a CSV. Members shouldn't see it.",
 willDo: "Add the button for admins only and a new export address. The file has the same columns as the table.", requirements: MOCK_REQUIREMENTS, requirementsMore: 0, requirementsTotal: 5,
 files: ["web/src/pages/Orders.tsx", "api/src/export.ts", "api/src/export.test.ts"], filesMore: 0, wontTouch: ["The orders table", "refunds", "billing"], risk: { word: "Low", reason: "One new button and one new address. Nothing that exists today changes." },
 limitUsd: 5, cost: { lowUsd: 0.4, highUsd: 0.9 }, minutes: { low: 10, high: 20 },
 rows: { changes: "3 files: the orders page, a new export address, and its test.", wontTouch: "The orders table, refunds and billing.", risk: "Low. One new button and one new address. Nothing that exists today changes.", cost: "About $0.40 to $0.90 of your $5.00 limit · 10 to 20 minutes" },
 nextStep: "After you approve, Rovara writes the code and opens a pull request. Nothing merges without you.", characters: 1100, fullCharacters: 1100, tooBig: false, approval: { state: "needs_you" },
};
const MOCK_NEEDS_YOU = { ...MOCK_BASE, stage: "plan", status: "needs_you", move: { who: "you" }, wait: { code: "PLAN_APPROVAL" }, headline: "Approve the plan · 3 files · risk Low · about $0.40 to $0.90", cost: { spentUsd: 0.12, limitUsd: 5, estimate: { lowUsd: 0.4, highUsd: 0.9 } },
 action: { id: "plan.approve", label: "Approve", allowed: true }, secondary: [{ id: "plan.request-changes", label: "Request changes", allowed: true, fields: REQUEST_CHANGES_FIELDS }] };
VIEWS["mock-01-plan-approval"] = { ...MOCK_NEEDS_YOU, card: MOCK_CARD };
// Blocking plan-check problems: Code sends no approve action, and the card says "Ask for changes" is the way on.
VIEWS["mock-02-plan-check-blocking"] = { ...MOCK_NEEDS_YOU, action: undefined, secondary: [{ id: "plan.request-changes", label: "Request changes", allowed: true, fields: REQUEST_CHANGES_FIELDS }], cost: { spentUsd: 0.14, limitUsd: 5 },
 card: { ...MOCK_CARD, problems: ["Requirement 3 is a permission rule and has no check. A member could still export.", "The plan edits billing/charge.ts. Dana asked to leave billing alone."], requirements: [...MOCK_REQUIREMENTS.slice(0, 2), { ...MOCK_REQUIREMENTS[2], proof: "not_planned", noCheck: "other", how: "No check planned. Blocking: a permission rule must have one.", signedIn: undefined }, MOCK_REQUIREMENTS[3]] } };
// The same blocked plan with Code's "Approve anyway" (owner decision 12-11): Ask for changes is the first move, "Approve anyway" is beside it, and the card's approval inputs hold the reason and the tick of how many problems the person saw.
VIEWS["mock-02b-approve-anyway"] = { ...VIEWS["mock-02-plan-check-blocking"], action: { id: "plan.request-changes", label: "Request changes", allowed: true, fields: REQUEST_CHANGES_FIELDS }, secondary: [{ id: "plan.approve-anyway", label: "Approve anyway", allowed: true }, { id: "plan.reject", label: "Reject", allowed: true }],
 card: { ...(VIEWS["mock-02-plan-check-blocking"]["card"] as object), approval: { state: "needs_you", approveOffered: false, fields: [
  { id: "override_reason", kind: "text", label: "Why go past this? (at least 10 characters; your name and this reason go on the record)", required: true, min: 10 },
  { id: "problems_seen", kind: "tick", label: "I saw 2 problems from the plan check", required: true, value: "2" }] } } };
VIEWS["mock-03-requirements-approval"] = { ...MOCK_NEEDS_YOU, headline: "Is this what you want built?", cost: { spentUsd: 0.05, limitUsd: 5 },
 card: { ...MOCK_CARD, kind: "requirements", label: "Requirements to approve", title: "Is this what you want built?", requirements: MOCK_REQUIREMENTS, requirementsMore: 2, requirementsTotal: 7, cost: { lowUsd: 0.6, highUsd: 1.4 }, nextStep: "After you approve, Rovara moves on to the design. Nothing merges without you." } };
VIEWS["mock-04-design"] = { ...MOCK_NEEDS_YOU, card: { ...MOCK_CARD, kind: "design", label: "Design to approve", cost: { lowUsd: 0.6, highUsd: 1.4 }, nextStep: "After you approve, Rovara writes the plan. Nothing merges without you." } };
VIEWS["mock-04-cant-approve"] = { ...MOCK_NEEDS_YOU, status: "waiting", move: { who: "person", person: { id: "d-dana", name: "Dana" } }, action: undefined, secondary: [{ id: "task.message", label: "Message Dana and Rovara", allowed: true }], card: { ...MOCK_CARD, approval: { state: "waiting_on", waitingOn: "Waiting on Dana to approve. You can read the plan." } } };
// A high risk plan: the press is held for a confirm that lists each reason on its own line (the spec answers the door with `confirmLines`).
VIEWS["mock-05-high-risk"] = { ...MOCK_NEEDS_YOU, title: "Retry failed card payments", project: { id: "p-billing", name: "Billing api" }, asked: "Payments that time out should retry instead of failing the order.", cost: { spentUsd: 0.21, limitUsd: 10, estimate: { lowUsd: 1.8, highUsd: 3.2 } },
 card: { ...MOCK_CARD, title: "Try a timed-out card payment again, without charging twice", asked: "Payments that time out should retry instead of failing the order.", willDo: "Add up to 3 more tries to the charge step, each waiting longer, with a key that stops a second charge.", limitUsd: 10, cost: { lowUsd: 1.8, highUsd: 3.2 }, risk: { word: "High", reason: "It changes how customers are charged." },
  requirements: [{ id: "1", text: "A card payment that fails with a time-out is tried again, up to 3 times.", proof: "test", how: "Test: makes the payment service time out twice, then answer, and expects one charge.", baseExpectation: "fails_today" }, { id: "2", text: "A customer is never charged twice for one order.", proof: "test", how: "Test: sends the same payment twice and expects one charge.", baseExpectation: "keeps_passing" }, { id: "3", text: "A payment declined by the bank is not tried again.", proof: "not_planned", noCheck: "other", how: "No check planned. The test payment service can't decline a card.", baseExpectation: "none" }],
  rows: { changes: "2 files: the charge step and its test.", wontTouch: "Refunds, invoices and saved cards.", risk: "High. See the three reasons beside Approve." } } };
const MOCK_PROOF_REQS = [
 { id: "1", text: "An admin sees an Export CSV button on the orders page.", status: "proven", provenBy: "browser-signed-in", state: "proven", evidence: [{ kind: "picture", label: "Picture: orders page", link: evidenceLink("b") }] },
 { id: "1.1", text: "Pressing it downloads a file named orders-2026-12-11.csv.", status: "proven", provenBy: "browser-signed-in", state: "proven", evidence: [{ kind: "browser", label: "Browser check", link: evidenceLink("c") }] },
 { id: "2", text: "The file has the same columns as the table, in the same order.", status: "proven", provenBy: "test", state: "proven", evidence: [{ kind: "check", label: "Test: export columns", link: "https://github.com/acme/orders-web/blob/rovara/csv/api/src/export.test.ts" }] },
 { id: "3", text: "A member does not see the button, and cannot export by calling the address directly.", status: "proven", provenBy: "browser-signed-in", state: "proven", evidence: [{ kind: "picture", label: "Picture: member view", link: evidenceLink("a") }, { kind: "check", label: "Test: member refused", link: "https://github.com/acme/orders-web/blob/rovara/csv/api/src/export.test.ts" }] },
 { id: "4", text: "An export of 10,000 orders finishes in under 5 seconds.", status: "not_checked", state: "could_not_check", reason: "the test data has 3 orders, so 10,000 can't be timed here", evidence: [] },
];
const MOCK_CHECKS = ["Unit tests", "Type check", "Lint", "Pictures of /orders"].map((name, index) => ({ name, command: index === 0 ? "npm test" : undefined, result: "pass", reason: index === 0 ? "314 tests · 41 s" : "no new console errors", link: `https://github.com/acme/orders-web/actions/runs/${String(index + 1)}` }));
const MOCK_PROOF = { level: "partly_proven", requirements: MOCK_PROOF_REQS, checks: MOCK_CHECKS, pictures: [{ ...PICTURE, page: "/orders" }, { page: "/orders (member)", before: evidenceLink("a"), after: evidenceLink("a"), consoleErrors: { before: 0, after: 0 }, failedRequests: { before: 0, after: 0 } }],
 notChecked: [{ what: "Very large exports", why: "the test data has 3 orders" }, { what: "Opening the file in a spreadsheet app", why: "only the file's text was read" }], candidate: { repos: ["orders-web"], files: 3, plus: 84, minus: 2, setupFilesExcluded: 0 } };
VIEWS["mock-06-ready-to-merge"] = { ...MOCK_BASE, stage: "pull_request", status: "needs_you", move: { who: "you" }, wait: { code: "READY_TO_MERGE" }, headline: "The Export CSV button is built. 4 of 5 requirements are proven.", updatedAt: "2026-12-11T15:59:00.000Z",
 action: { id: "task.merge", label: "Merge pull request #8", allowed: true, confirm: "Merging puts the code in main. It does not deploy it." }, secondary: [{ id: "plan.request-changes", label: "Request changes", allowed: true, opensBox: true }],
 proof: MOCK_PROOF, prs: [PR], cost: { spentUsd: 0.62, limitUsd: 5, estimate: { lowUsd: 0.4, highUsd: 0.9 } } };
VIEWS["mock-08-working"] = { ...MOCK_BASE, stage: "build", status: "working", headline: "Writing the export address. Step 3 of 5. Nothing needs you. Rovara will ask when the pull request is ready, in about 10 minutes.", updatedAt: "2026-12-11T16:14:00.000Z", cost: { spentUsd: 0.31, limitUsd: 5 },
 secondary: [{ id: "task.stop", label: "Stop the task", allowed: true, confirm: "Stop this task? The change so far is kept." }] };
VIEWS["mock-09-stopped"] = { ...MOCK_BASE, stage: "proof", status: "stopped", move: { who: "you" }, headline: "Stopped: the export file is missing a column, and 3 tries didn't fix it.", updatedAt: "2026-12-11T16:05:00.000Z",
 stop: { code: "CHECK_STILL_FAILING", params: {}, cause: "Rovara tried 3 times and stopped so it wouldn't spend more. Nothing was merged. Pull request #8 is a draft.", short: "a check still fails", tried: ["Try 1: added the Status column to the file. The test still failed.", "Try 2: read the column list from the table instead. The test still failed.", "Try 3: the table's Status column comes from a second place Rovara could not find."], fixer: "requester", action: { id: "step.retry", label: "Try again with a note", allowed: true }, attempts: 3 },
 secondary: [{ id: "task.close", label: "Close the task", allowed: true, confirm: "Close this task? Nothing more runs on it." }], cost: { spentUsd: 1.38, limitUsd: 5, estimate: { lowUsd: 0.4, highUsd: 0.9 } }, prs: [{ ...PR, state: "draft" }],
 proof: { ...MOCK_PROOF, level: "not_proven", requirements: [MOCK_PROOF_REQS[0], { ...MOCK_PROOF_REQS[1], status: "not_proven", state: "not_proven", reason: "the check ran but no file was downloaded in the test browser", provenBy: undefined }, { ...MOCK_PROOF_REQS[2], status: "not_proven", state: "failed", reason: "the file has 5 columns and the table has 6. Status is missing.", provenBy: undefined }, MOCK_PROOF_REQS[3], MOCK_PROOF_REQS[4]],
  checks: [{ name: "Unit tests", command: "npm test", result: "fail", reason: "1 of 314 failed: \"export has the table's columns\". Expected 6 columns, got 5.", link: "https://github.com/acme/orders-web/actions/runs/9" }, ...MOCK_CHECKS.slice(1)] } };
