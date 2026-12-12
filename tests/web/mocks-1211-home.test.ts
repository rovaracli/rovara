// @vitest-environment jsdom
// Mocks 12-11 (lane MB), frames 01, 02 and 03: Home's "Needs you" rows with their action and their reason, Home on a phone, and the Tasks tabs (a starting task under Running, a place in line, an empty tab that says where the others are).
// Fields Code's lane M adds (`needs`, `deciders`, `approvedBy`, `queue`, `starting`; Rovara-Code m2/op-mocks-code-1211 @ 4937f770a) are drawn only when present: the first tests send none and expect none.
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { TodayScreen, OFFER_RETRY_MS } from "../../packages/ui/src/screens/today/TodayScreen.js";
import { WorkPreviewScreen } from "../../packages/ui/src/screens/work/WorkPreviewScreen.js";
import { askOf, bodyOf, lackingView, proofCounts, todayOf } from "../../packages/ui/src/api/today.js";
import { homeExtras, approvedByWords } from "../../packages/ui/src/api/home-extras.js";
import { queueRowLine } from "../../packages/ui/src/text/queue-line.js";
import { MACHINE_START_WORDS } from "../../packages/ui/src/text/machine-start.js";
import { readTask, workRows } from "../../packages/ui/src/api/work-read.js";
import { rowDetail } from "../../packages/ui/src/screens/work/WorkPreviewList.js";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { h } from "./support/h.js";
import { renderUi } from "./support/render.js";
import { NOW, rowFixture, viewFixture } from "./support/today-fixture.js";
import { task as workTask, decisionsView } from "./support/work-fixture.js";

afterEach(() => { cleanup();vi.useRealTimers(); });
const read = (rows: unknown[]) => rows.flatMap(row => { const one = readTask(row);return one === undefined ? [] : [one]; });
const PLAN_VIEW = { status: "needs_you", stage: "plan", title: "Add CSV export to orders", headline: "Approve the plan · 3 files · 2 tests + 1 picture · risk medium", move: { who: "you" }, wait: { code: "PLAN_APPROVAL" }, action: { id: "plan.approve", label: "Approve plan", allowed: true }, secondary: [{ id: "plan.changes", label: "Ask for changes", allowed: true }, { id: "plan.reject", label: "Reject", allowed: true }] } as const;
const MERGE_VIEW = { status: "needs_you", stage: "pull_request", title: "Fix date parsing in reports", project: { id: "reports-api", name: "Reports API" }, headline: "Ready to merge. It is still a draft.", move: { who: "you" }, wait: { code: "READY_TO_MERGE" }, prs: [{ repo: "reports-api", url: "https://github.com/acme/reports-api/pull/41", number: 41, state: "open", checks: "pass" }], action: { id: "pull-request.merge", label: "Merge #41", allowed: true },
 proof: { level: "partly_proven", requirements: [{ id: "r1", text: "a", status: "proven", evidence: [] }, { id: "r2", text: "b", status: "proven", evidence: [] }], checks: [], pictures: [], notChecked: [{ what: "The time zone case", why: "needs real report data" }] } } as const;
const STOP_VIEW = { status: "stopped", stage: "pull_request", title: "Rate limit on /login", project: { id: "auth-api", name: "Auth API" }, headline: "Someone changed the same file after Rovara started.", move: { who: "you" }, stop: { code: "MERGE_CONFLICT", params: {}, cause: "The pull request conflicts with main.", fixer: "requester", action: { id: "step.retry", label: "Update and retry", allowed: true } }, action: { id: "step.retry", label: "Update and retry", allowed: true } } as const;

function mountToday(rows: unknown[], width = 1280, reply: (path: string) => ApiResponse | undefined = () => undefined) {
 if (width < 768) vi.stubGlobal("matchMedia", (query: string) => ({ matches: /max-width:\s*767px/u.test(query), media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, onchange: null, dispatchEvent: () => false }));
 const f = fakeHost(async request => {
  const path = request.path.split("?")[0]!, more = reply(request.path);
  if (more !== undefined) return more;
  if (path === "/v1/app/sessions") return { status: 200, body: { tasks: rows } };
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 });
 const query = createQueryClient();
 query.setQueryData(["nav"], navFixture());
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app"], children: h(Routes, {}, h(Route, { path: "/app", element: h(TodayScreen, {}) })) }) }) }));
 return f;
}

it("says what is asked from the gate or stop Code sent, and strips it from the sentence under it", () => {
 expect(askOf(viewFixture("a", PLAN_VIEW as never))).toBe("Approve the plan");
 expect(askOf(viewFixture("b", MERGE_VIEW as never))).toBe("Merge pull request #41");
 expect(askOf(viewFixture("c", STOP_VIEW as never))).toBe("Stopped: the pull request conflicts with main");
 expect(askOf(viewFixture("d", { status: "working" }))).toBeUndefined();
 expect(bodyOf("Approve the plan · 3 files · risk medium", "Approve the plan")).toBe("3 files · risk medium");
 expect(bodyOf("Building.", "Approve the plan")).toBe("Building.");
});

it("counts the four proof states for a merge row: Proven, Not proven, Couldn't check, Failed", () => {
 expect(proofCounts(viewFixture("b", MERGE_VIEW as never))).toEqual({ proven: 2, notProven: 0, couldNotCheck: 1, failed: 0 });
 expect(proofCounts(viewFixture("x"))).toBeUndefined();
});

it("frame 01: each Needs you row shows its ask, its facts and its action on the row; nothing is drawn for a field Code does not send", async () => {
 const f = mountToday([rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", PLAN_VIEW as never)), rowFixture("t2aaaaaaaaaaaaaaaaaa", viewFixture("t2", MERGE_VIEW as never)), rowFixture("t3aaaaaaaaaaaaaaaaaa", viewFixture("t3", STOP_VIEW))]);
 const needs = await screen.findByTestId("today-needs-you"), rows = within(needs).getAllByTestId("today-row");
 expect(within(rows[0]!).getByTestId("today-ask").textContent).toBe("Approve the plan");
 expect(rows[0]!.textContent).toContain("3 files · 2 tests + 1 picture · risk medium");
 expect(within(rows[0]!).getByTestId("today-action").getAttribute("href")).toBe("/app/sessions/ses_t1aaaaaaaaaaaaaaaaaa?action=plan.approve");
 expect(within(rows[0]!).getByRole("link", { name: "Ask for changes" }).getAttribute("href")).toContain("action=plan.changes");
 expect(within(rows[0]!).getByRole("link", { name: "Reject" })).toBeTruthy();
 expect(within(rows[1]!).getByTestId("today-ask").textContent).toBe("Merge pull request #41");
 const chips = within(rows[1]!).getByTestId("today-proof-counts").textContent;
 expect(chips).toContain("Proven 2");expect(chips).toContain("Not proven 0");expect(chips).toContain("Couldn't check 1");expect(chips).toContain("Failed 0");
 expect(within(rows[2]!).getByTestId("today-ask").textContent).toBe("Stopped: the pull request conflicts with main");
 expect(within(rows[2]!).getByTestId("today-action").textContent).toBe("Update and retry");
 // No field from Code's lane M: no reason line, no deciders, no sub-heading about other people deciding.
 expect(screen.queryByTestId("today-reason")).toBeNull();
 expect(screen.queryByTestId("today-deciders")).toBeNull();
 expect(needs.textContent).not.toContain("decided by other people");
 expect(f.request.mock.calls.every(([request]) => request.method === "GET")).toBe(true);
});

it("a reason and who decided are drawn on Home when Code sends them; Home never lists who else can decide", async () => {
 const extras = { needs: { reason: "Dana Whitfield asked for this in Slack. It came to you because you maintain Orders web.", href: "/s/ses_t1" }, deciders: "Lee Tran (who asked), a project maintainer or a company admin" };
 const rows = [rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", { ...PLAN_VIEW, ...extras } as never)),
  rowFixture("t5aaaaaaaaaaaaaaaaaa", viewFixture("t5", { status: "waiting", stage: "plan", title: "Show the app version in the footer", headline: "Waiting for a plan decision.", move: { who: "role", role: "a maintainer" }, wait: { code: "PLAN_APPROVAL" }, deciders: extras.deciders } as never)),
  rowFixture("t6aaaaaaaaaaaaaaaaaa", viewFixture("t6", { status: "done", outcome: "merged", stage: "done", title: "Add a GET /version endpoint", headline: "Merged by you.", approvedBy: { by: { id: "dev_sam", name: "Sam Okafor" }, at: "2026-12-10T10:00:00.000Z" }, updatedAt: new Date(NOW - 5 * 3_600_000).toISOString() } as never))];
 vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
 mountToday(rows);
 expect((await screen.findByTestId("today-reason")).textContent).toContain("you maintain Orders web");
 // Owner decision 12-11: a waiting plan shows on Home only to the asker and co-owners; Home draws no "can decide" notice or list, even when Code sends the people.
 expect(screen.getByTestId("today-needs-you").textContent).not.toContain("decided by other people");
 expect(screen.queryByTestId("today-deciders")).toBeNull();
 expect(document.body.textContent).not.toContain("Lee Tran");
 fireEvent.click(screen.getByRole("button", { name: "Show" }));
 expect((await screen.findByTestId("today-approved-by")).textContent).toBe("Plan approved by Sam Okafor. ");
 expect(homeExtras(viewFixture("z")).reason).toBeUndefined();
 expect(homeExtras(viewFixture("z", { deciders: "A, B or a company admin", queue: { place: 2, words: "Starts when a place frees up." }, starting: true }))).toMatchObject({ deciders: "A, B or a company admin", queue: { place: 2 }, starting: true });
 expect(homeExtras(viewFixture("z", { needs: { reason: "R", actionId: "other.thing" }, action: { id: "plan.approve", label: "Approve", allowed: true } })).direct).toBeUndefined();
 expect(approvedByWords(undefined)).toBeUndefined();
});

it("a low-risk action Code marks direct is pressed on the row through the task's action door; a high-risk one opens the task", async () => {
 const rows = [rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", { ...PLAN_VIEW, needs: { reason: "You asked for this.", actionId: "plan.approve", actionLabel: "Approve plan" } } as never)), rowFixture("t2aaaaaaaaaaaaaaaaaa", viewFixture("t2", MERGE_VIEW as never))];
 const f = mountToday(rows, 1280, path => /\/actions\//u.test(path) ? { status: 200, body: { done: true } } : undefined);
 const direct = await screen.findByTestId("today-action-direct");
 expect(direct.textContent).toBe("Approve plan");
 expect(screen.getAllByTestId("today-action").map(link => link.textContent)).toEqual(["Merge #41"]);
 fireEvent.click(direct);
 await waitFor(() => expect(f.request.mock.calls.some(([request]) => request.method === "POST" && request.path === "/v1/app/sessions/ses_t1aaaaaaaaaaaaaaaaaa/actions/plan.approve")).toBe(true));
});

it("a direct press that Code holds for a confirm opens the task at the action instead of deciding", async () => {
 const f = mountToday([rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", { ...PLAN_VIEW, needs: { reason: "You asked for this.", actionId: "plan.approve", actionLabel: "Approve plan" } } as never))], 1280, path => /\/actions\//u.test(path) ? { status: 200, body: { pending: { kind: "confirm", words: "Sure?" } } } : undefined);
 fireEvent.click(await screen.findByTestId("today-action-direct"));
 // eslint-disable-next-line @typescript-eslint/unbound-method -- a vi.fn() on the pretend host
 const navigate = f.host.navigate;
 await waitFor(() => expect(navigate).toHaveBeenCalledWith("/app/sessions/ses_t1aaaaaaaaaaaaaaaaaa?action=plan.approve"));
});

it("frame 02: on a phone only the first three rows show, then 'N more need you'", async () => {
 const many = ["t1", "t2", "t3", "t4", "t5"].map((id, index) => rowFixture(id + "aaaaaaaaaaaaaaaaaa", viewFixture(id, { ...PLAN_VIEW, title: "Task " + String(index + 1) } as never)));
 mountToday(many, 390);
 const needs = await screen.findByTestId("today-needs-you");
 expect(within(needs).getAllByTestId("today-row")).toHaveLength(3);
 fireEvent.click(within(needs).getByTestId("today-needs-you-fold"));
 expect(within(needs).getAllByTestId("today-row")).toHaveLength(5);
 vi.unstubAllGlobals();
});

it("a waiting task says its place and why in ONE line, and a starting task says Starting", () => {
 const [queued] = read([rowFixture("tqaaaaaaaaaaaaaaaaaa", viewFixture("tq", { status: "queued", title: "Add a health page", headline: "Queued." }), { queue: { position: 2, reason: "some_running", holders: [{ taskId: "h1", title: "A", needsPerson: false }, { taskId: "h2", title: "B", needsPerson: false }] }, status: "STARTING" })]);
 const today = todayOf(queued === undefined ? [] : [queued], new Date(NOW));
 expect(today.working[0]?.queue).toEqual({ place: "2nd in line.", rest: "Starts when one of your 2 running tasks finishes." });
 expect(queueRowLine({ queuePosition: 1, queueReason: "company_full" })?.rest).toBe("Starts when your company has a free place.");
 const [starting] = read([rowFixture("tsaaaaaaaaaaaaaaaaaa", viewFixture("ts", { status: "working", title: "Speed up the search index", headline: "Getting its workspace ready." }), { status: "STARTING" })]);
 const row = todayOf(starting === undefined ? [] : [starting], new Date(NOW)).working[0];
 expect(row?.word).toBe("Starting");
 expect(row?.starting).toBe(true);
});

// ---- Tasks tabs (frame 03)
function mountTasks(path: string, tasks: unknown[]) {
 const replies: Record<string, ApiResponse> = {
  "/v1/app/me": { status: 200, body: meFixture() }, "/v1/app/sessions": { status: 200, body: { tasks } }, "/v1/app/decisions": { status: 200, body: decisionsView([]) }, "/v1/app/involved": { status: 200, body: { tasks: [] } },
  "/v1/app/lessons/inbox": { status: 200, body: { state: "on", batches: [], unavailable: [] } }, "/v1/app/nav": { status: 200, body: navFixture({ projects: [] }) },
 };
 const f = fakeHost(async request => replies[request.path.split("?")[0]!] ?? { status: 200, body: { notices: [], next: "settled" } });
 const query = createQueryClient();
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [path], children: h(Announcer, { children: h(Routes, {}, h(Route, { path: "/app/live", element: h(WorkPreviewScreen) })) }) }) }) }));
 return f;
}
const ID_RUNNING = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1", ID_STARTING = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2", ID_WAITING = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3";

it("frame 03 state A: a starting task counts under Running and says Starting", async () => {
 vi.setSystemTime(NOW);
 mountTasks("/app/live?filter=running", [workTask(ID_RUNNING, "Add pagination to invoices"), workTask(ID_STARTING, "Speed up the search index", { status: "STARTING", workflow: undefined })]);
 expect(await screen.findByRole("button", { name: "Running · 2" })).toBeTruthy();
 await waitFor(() => expect(document.querySelector(`button[data-task-id="${ID_STARTING}"]`)).toBeTruthy());
 expect(screen.getAllByTestId("work-status-starting")[0]?.textContent).toBe("Starting");
});

it("frame 03 state B: a waiting row says its place and why in one line", async () => {
 vi.setSystemTime(NOW);
 mountTasks("/app/live?filter=waiting", [workTask(ID_RUNNING, "Add pagination to invoices"), workTask(ID_WAITING, "Add a health page for the queue", { status: "STARTING", workflow: undefined, queue: { position: 1, reason: "some_running", holders: [{ taskId: ID_RUNNING, title: "Add pagination to invoices", needsPerson: false }, { taskId: "x2", title: "B", needsPerson: false }] } })]);
 const row = await waitFor(() => { const one = document.querySelector(`button[data-task-id="${ID_WAITING}"]`);expect(one).toBeTruthy();return one!; });
 expect(row.textContent).toContain("1st in line. Starts when one of your 2 running tasks finishes.");
});

it("frame 03 state C: an empty Waiting to start tab says where the starting task is, with a link to Running", async () => {
 vi.setSystemTime(NOW);
 mountTasks("/app/live?filter=waiting", [workTask(ID_RUNNING, "Add pagination to invoices"), workTask(ID_STARTING, "Speed up the search index", { status: "STARTING", workflow: undefined })]);
 const empty = await screen.findByTestId("work-empty-tab");
 expect(empty.textContent).toContain("Nothing is waiting to start.");
 expect(empty.textContent).toContain("1 task is starting right now. See it in Running");
 fireEvent.click(within(empty).getByRole("button", { name: "See it in Running" }));
 await waitFor(() => expect(document.querySelector(`button[data-task-id="${ID_STARTING}"]`)).toBeTruthy());
});

it("Home's first read says it is slow after a while and offers Try again (lane K, on the live screen)", async () => {
 vi.useFakeTimers({ shouldAdvanceTime: true });
 let reads = 0;
 mountToday([], 1280, path => { if (path.split("?")[0] !== "/v1/app/sessions") return undefined;reads += 1;return new Promise<ApiResponse>(() => undefined) as never; });
 expect(await screen.findByTestId("today-loading")).toBeTruthy();
 expect(screen.queryByTestId("today-slow")).toBeNull();
 await act(async () => { await vi.advanceTimersByTimeAsync(OFFER_RETRY_MS + 1_000); });
 const slow = await screen.findByTestId("today-slow");
 expect(slow.textContent).toContain("This is taking longer than usual. Rovara may be updating. Try again in a moment.");
 expect(within(slow).getByRole("button", { name: "Try again" })).toBeTruthy();
 expect(reads).toBeGreaterThan(0);
});

it("the Tasks list names who can decide a waiting plan and who approved a decided one, from Code's own sentences", () => {
 const waiting = readTask({ ...workTask("11111111-1111-4111-8111-111111111111", "Show the app version in the footer"), view: viewFixture("w", { status: "waiting", stage: "plan", title: "Show the app version in the footer", headline: "Waiting for a plan decision.", move: { who: "role", role: "a maintainer" }, wait: { code: "PLAN_APPROVAL" }, deciders: "Lee Tran (who asked), a project maintainer or a company admin" } as never) });
 const decided = readTask({ ...workTask("22222222-2222-4222-8222-222222222222", "Add a GET /version endpoint"), view: viewFixture("d", { status: "working", stage: "build", title: "Add a GET /version endpoint", approvedBy: { by: { id: "d1", name: "Sam Okafor" }, at: "2026-12-10T10:00:00.000Z" } } as never) });
 const rows = workRows([waiting!, decided!], [], new Date(NOW));
 const details = rows.map(row => rowDetail(row, false));
 expect(details.some(line => line.includes("Waiting for a plan decision from Lee Tran (who asked), a project maintainer or a company admin"))).toBe(true);
 expect(details.some(line => line.includes("Plan approved by Sam Okafor"))).toBe(true);
});

it("a closed row with no view does not turn on the old slow reads (Code sends no view for closed or cancelled tasks)", async () => {
 const paths: string[] = [];
 mountToday([rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", PLAN_VIEW as never)), rowFixture("t9aaaaaaaaaaaaaaaaaa", undefined, { status: "CLOSED" }), rowFixture("t8aaaaaaaaaaaaaaaaaa", undefined, { status: "CANCELLED" })], 1280, path => { paths.push(path.split("?")[0]!);return undefined; });
 await screen.findByTestId("today-needs-you");
 expect(paths.filter(path => path === "/v1/app/decisions" || path === "/v1/app/home")).toEqual([]);
 expect(screen.getAllByTestId("today-row")).toHaveLength(1);
});

it("a row with no view that could still need a person does bring the old reads in", async () => {
 const paths: string[] = [];
 mountToday([rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", PLAN_VIEW as never)), rowFixture("t9aaaaaaaaaaaaaaaaaa", undefined, { status: "RUNNING" })], 1280, path => { paths.push(path.split("?")[0]!);return undefined; });
 await waitFor(() => expect(paths.filter(path => path === "/v1/app/decisions" || path === "/v1/app/home").length).toBeGreaterThan(0));
});

it("a finished row with no view (closed, cancelled, merged, succeeded, failed, interrupted) never brings the old reads in; a running one does", () => {
 const one = (status: string, extra: Record<string, unknown> = {}) => read([rowFixture("t9aaaaaaaaaaaaaaaaaa", undefined, { status, ...extra })]);
 for (const status of ["CLOSED", "CANCELLED", "SUCCEEDED", "FAILED", "INTERRUPTED"]) expect(lackingView(one(status)), status).toBe(false);
 expect(lackingView(one("RUNNING"))).toBe(true);
 expect(lackingView(one("STARTING"))).toBe(true);
 expect(lackingView(undefined)).toBe(false);
 expect(lackingView([...one("FAILED"), ...one("RUNNING")])).toBe(true);
});

it("a starting row says only the Starting badge and the machine words, never Code's Building headline", async () => {
 const [starting] = read([rowFixture("tsaaaaaaaaaaaaaaaaaa", viewFixture("ts", { status: "working", stage: "build", title: "Speed up the search index", headline: "Building. Running tests, 2 of 3." }), { status: "STARTING" })]);
 const row = todayOf(starting === undefined ? [] : [starting], new Date(NOW)).working[0];
 expect(row?.word).toBe("Starting");
 expect(row?.headline).toBe(MACHINE_START_WORDS);
 expect(row?.headline).not.toContain("Building");
 // A running task keeps Code's headline; so does one that waits in a line.
 const [running] = read([rowFixture("trbbbbbbbbbbbbbbbbbb", viewFixture("tr", { status: "working", stage: "build", title: "Add pagination", headline: "Building. Running tests, 2 of 3." }))]);
 expect(todayOf(running === undefined ? [] : [running], new Date(NOW)).working[0]?.headline).toBe("Building. Running tests, 2 of 3.");
 // The Tasks list says the same words.
 const rows = workRows(read([rowFixture("tsaaaaaaaaaaaaaaaaaa", viewFixture("ts", { status: "working", stage: "build", title: "Speed up the search index", headline: "Building. Running tests, 2 of 3." }), { status: "STARTING" })]), [], new Date(NOW));
 expect(rows[0]?.line).toBe(MACHINE_START_WORDS);
});

it("a question row shows the answers Code sends as buttons with Write an answer; with none it keeps Answer the question", async () => {
 const question = (needs: unknown) => viewFixture("t4", { status: "needs_you", stage: "plan", title: "Rename the billing settings page", headline: "Rovara can't go on without this.", move: { who: "you" }, wait: { code: "QUESTION" }, action: { id: "answer", label: "Answer the question", allowed: true }, ...(needs === undefined ? {} : { needs }) } as never);
 mountToday([rowFixture("t4aaaaaaaaaaaaaaaaaa", question({ reason: "You asked for this task.", options: [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] }))]);
 const row = await screen.findByTestId("today-row"), answers = within(row).getByTestId("today-answers");
 expect(within(answers).getAllByRole("link").map(link => link.textContent)).toEqual(["Yes", "No", "Write an answer"]);
 expect(within(answers).getByRole("link", { name: "Yes" }).getAttribute("href")).toBe("/app/sessions/ses_t4aaaaaaaaaaaaaaaaaa?action=answer&answer=Yes");
 expect(within(row).queryByTestId("today-action")).toBeNull();
 cleanup();
 for (const needs of [undefined, { reason: "You asked for this task." }, { reason: "You asked for this task.", options: [{ id: "yes", label: "Yes" }] }, { reason: "You asked for this task.", options: [{ id: "yes", label: "Yes" }, 4] }, { reason: "You asked for this task.", options: "Yes" }]) {
  mountToday([rowFixture("t4aaaaaaaaaaaaaaaaaa", question(needs))]);
  const plain = await screen.findByTestId("today-row");
  expect(within(plain).getByTestId("today-action").textContent).toBe("Answer the question");
  expect(within(plain).queryByTestId("today-answers")).toBeNull();
  cleanup();
 }
 expect(homeExtras(question({ reason: "r", options: ["Yes", "yes"] })).needs?.options).toBeUndefined();
});
