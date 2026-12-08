// @vitest-environment jsdom
// Approve updates ONE card from the answer it already has: the page settles at once, the counts and the header follow, and the whole list of decisions (thousands of reads on Code) is read again only
// when the outcome is unknown, in the background.
import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { DECISIONS_EVERY_TICKS, refreshOneTask, refreshTaskOnTick, settleDecision } from "../../packages/ui/src/api/decision-settle.js";
import { readDecisions, type ReadDecision } from "../../packages/ui/src/api/decisions.js";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { TaskPane } from "../../packages/ui/src/screens/work/TaskPane.js";
import { readTaskList, workRows } from "../../packages/ui/src/api/work.js";
import { CARDS, EVENTS, ID, NOW, PLAN, PROOF, TASKS, decisionsView } from "./support/work-fixture.js";
import { navFixture } from "./support/fixtures.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, { cards: Array<{ id: string }> }> };
const APPROVE = "/v1/app/decisions/approve_plan/plan1/approve";
const TASK_ID = "11111111-1111-4111-8111-111111111111";

/** `listAfterFirst`: what every read of the decisions list after the second does ("hang" never answers, like Code's slow list). The first is the page opening and the second is the check made just before the press (guarded by DEC283). `approve`: the answer to the press. */
function mount(options: { listAfterFirst: "hang" | "same"; approve: "decided" | "unknown" }) {
 let lists = 0;
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path === "/v1/app/decisions") { lists += 1;if (lists > 2 && options.listAfterFirst === "hang") return new Promise<never>(() => undefined);return { status: 200, body: fixture.views["approve_plan"] }; }
  if (r.path === APPROVE && r.method === "POST") return options.approve === "decided" ? { status: 200, body: { cardId: "approve_plan:plan1", outcome: "approved", remainingTabs: [] } } : { status: 500, body: { error: { code: "UNKNOWN", message: "Unknown result" } } };
  return { status: 200, body: { session: workspaceFixture() } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, query, close() { ui.unmount();router.dispose();query.clear(); } };
}
const listReads = (f: ReturnType<typeof mount>) => f.request.mock.calls.filter(([r]) => r.method === "GET" && r.path === "/v1/app/decisions").length;
const approvals = (f: ReturnType<typeof mount>) => f.request.mock.calls.filter(([r]) => r.method === "POST" && r.path === APPROVE).length;

it("settles on the answer without reading the whole list again, and the header stops saying it waits for you", async () => {
 const f = mount({ listAfterFirst: "hang", approve: "decided" });
 const dock = await screen.findByTestId("session-dock");
 const header = await screen.findByTestId("session-header");
 expect(header.textContent).toMatch(/Waiting for you|Needs you/u);
 expect(listReads(f)).toBe(1);
 fireEvent.click(await within(dock).findByRole("button", { name: "Approve" }));
 await waitFor(() => expect(dock.textContent).toMatch(/Approved by you at/u));
 expect(approvals(f)).toBe(1);
 // After the answer nothing read the list again (and a read that would hang cannot hold the page): once when the page opened, once for the check before the press.
 expect(listReads(f)).toBe(2);
 await waitFor(() => expect(header.textContent).not.toMatch(/Waiting for you|Needs you/u));
 expect(within(dock).queryByRole("button", { name: /^Approve/u })).toBeNull();
 f.close();
});

it("updates the card, the task, Home's card and the counts in the cache from the answer", () => {
 const query = createQueryClient();
 const decision = readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views["approve_plan"]))[0]!;
 const session = workspaceFixture();
 query.setQueryData<ReadDecision[]>(["decisions"], [decision]);
 query.setQueryData(["work", "tasks"], [{ taskId: TASK_ID, sessionId: session.sessionId, status: "RUNNING", workflow: { stage: "PLAN_REVIEW", state: "WAITING", blockReason: "x" } }, { taskId: "22222222-2222-4222-8222-222222222222", status: "RUNNING", workflow: { stage: "PLAN_REVIEW", state: "WAITING" } }]);
 query.setQueryData(["session", session.sessionId], session);
 query.setQueryData(["home"], { cards: [{ sessionId: session.sessionId }, { sessionId: "ses_other" }], total: 5 });
 settleDecision(query, decision, "approved", 1_000);
 expect(query.getQueryData<ReadDecision[]>(["decisions"])?.[0]?.card.status).toBe("approved");
 expect(query.getQueryData<ReadDecision[]>(["decisions"])?.[0]?.card.actions).toEqual([]);
 const tasks = query.getQueryData<Array<{ taskId: string; status: string; workflow: { stage: string; state: string; blockReason?: string } }>>(["work", "tasks"])!;
 expect(tasks[0]).toMatchObject({ status: "RUNNING", workflow: { stage: "IMPLEMENT", state: "RUNNING" } });
 expect(tasks[0]!.workflow.blockReason).toBeUndefined();
 expect(tasks[1]!.workflow).toMatchObject({ stage: "PLAN_REVIEW", state: "WAITING" });
 expect(query.getQueryData<{ status: string }>(["session", session.sessionId])?.status).toBe("running");
 expect(query.getQueryData<{ cards: unknown[]; total: number }>(["home"])).toMatchObject({ total: 4, cards: [{ sessionId: "ses_other" }] });
});

it("an unknown outcome reads the whole list again in the background and does not settle the page", async () => {
 const f = mount({ listAfterFirst: "hang", approve: "unknown" });
 const dock = await screen.findByTestId("session-dock");
 fireEvent.click(await within(dock).findByRole("button", { name: "Approve" }));
 await waitFor(() => expect(listReads(f)).toBe(3));
 await waitFor(() => expect(within(dock).queryByRole("button", { name: "Check" })).not.toBeNull());
 expect(dock.textContent).not.toMatch(/Approved by you/u);
 f.close();
});

it("refreshing one task asks for that task's reads only, never the whole list of decisions or the other tasks", async () => {
 const query = createQueryClient();
 const keys = [["work", "tasks"], ["work", "plan", TASK_ID], ["work", "plan", "other-task"], ["work", "org-spend"], ["decisions"], ["session", "ses_one"], ["session", "ses_two"]];
 for (const key of keys) await query.fetchQuery({ queryKey: key, queryFn: () => "read" });
 const stale = () => keys.filter(key => query.getQueryState(key)?.isInvalidated === true).map(key => key.join("/"));
 refreshOneTask(query, TASK_ID, "ses_one");
 expect(stale()).toEqual(["work/plan/" + TASK_ID, "session/ses_one"]);
 query.clear();
 for (const key of keys) await query.fetchQuery({ queryKey: key, queryFn: () => "read" });
 refreshOneTask(query, TASK_ID, undefined);
 expect(stale()).toEqual(["work/tasks", "work/plan/" + TASK_ID]);
});

it("moves the task as Code's decision does, per kind: approved plan builds, approved requirements or design write the next document, send back writes again, a declined spec closes, a merge moves nothing", () => {
 const base = readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views["approve_plan"]))[0]!;
 const moved = (kind: ReadDecision["card"]["kind"], outcome: "approved" | "rejected" | "changes_requested") => {
  const query = createQueryClient(), decision = { ...base, card: { ...base.card, kind } };
  query.setQueryData<ReadDecision[]>(["decisions"], [decision]);
  query.setQueryData(["work", "tasks"], [{ taskId: TASK_ID, status: "WAITING", workflow: { stage: "PLAN_REVIEW", state: "WAITING" } }]);
  settleDecision(query, decision, outcome, 1_000);
  return query.getQueryData<Array<{ status: string; workflow: { stage: string; state: string } }>>(["work", "tasks"])![0]!;
 };
 expect(moved("approve_plan", "approved")).toMatchObject({ status: "RUNNING", workflow: { stage: "IMPLEMENT", state: "RUNNING" } });
 expect(moved("approve_requirements", "approved")).toMatchObject({ status: "RUNNING", workflow: { stage: "PLAN", state: "RUNNING" } });
 expect(moved("approve_design", "approved")).toMatchObject({ status: "RUNNING", workflow: { stage: "PLAN", state: "RUNNING" } });
 expect(moved("approve_plan", "changes_requested")).toMatchObject({ status: "RUNNING", workflow: { stage: "PLAN", state: "RUNNING" } });
 expect(moved("approve_plan", "rejected")).toMatchObject({ status: "CLOSED" });
 expect(moved("merge", "approved")).toMatchObject({ status: "WAITING", workflow: { stage: "PLAN_REVIEW", state: "WAITING" } });
});

it("a kind not checked against Code only marks its card decided: the task, its session and Home are left for the next read", () => {
 const base = readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views["approve_plan"]))[0]!;
 for (const kind of ["choose_checks", "approve_spend", "approve_dependency", "review_feedback"] as const) {
  const query = createQueryClient(), decision = { ...base, card: { ...base.card, kind } }, session = workspaceFixture();
  query.setQueryData<ReadDecision[]>(["decisions"], [decision]);
  query.setQueryData(["work", "tasks"], [{ taskId: TASK_ID, sessionId: session.sessionId, status: "WAITING", workflow: { stage: "PLAN_REVIEW", state: "WAITING", blockReason: "x" } }]);
  query.setQueryData(["session", session.sessionId], session);
  query.setQueryData(["home"], { cards: [{ sessionId: session.sessionId }], total: 1 });
  settleDecision(query, decision, "approved", 1_000);
  expect(query.getQueryData<ReadDecision[]>(["decisions"])?.[0]?.card).toMatchObject({ status: "approved", actions: [] });
  expect(query.getQueryData<unknown[]>(["decision-receipts"])).toHaveLength(1);
  expect(query.getQueryData(["work", "tasks"])).toEqual([{ taskId: TASK_ID, sessionId: session.sessionId, status: "WAITING", workflow: { stage: "PLAN_REVIEW", state: "WAITING", blockReason: "x" } }]);
  expect(query.getQueryData(["session", session.sessionId])).toBe(session);
  expect(query.getQueryData(["home"])).toEqual({ cards: [{ sessionId: session.sessionId }], total: 1 });
 }
});

/** The task pane with no decision waiting, and what this person just decided passed in as the receipt. */
function pane(receipt: { kind: ReadDecision["card"]["kind"]; outcome: "approved" | "rejected" | "changes_requested" } | undefined, readOnly = false) {
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (request.path.endsWith("/documents/plan")) return { status: 200, body: PLAN };
  if (request.path.endsWith("/evidence")) return { status: 200, body: PROOF };
  if (request.path.endsWith("/events")) return { status: 200, body: EVENTS };
  if (request.path.endsWith("/comments")) return { status: 200, body: { comments: [] } };
  return { status: 200, body: { lessons: [] } };
 });
 const decision = readDecisions(DecisionCardsViewReaderSchema.parse(decisionsView([CARDS[0]!])))[0]!, row = workRows(readTaskList({ tasks: [{ ...TASKS[0]!, workflow: { ...TASKS[0]!.workflow, stage: "IMPLEMENT", state: "RUNNING" } }] }), [], NOW)[0]!;
 const query = createQueryClient();
 const given = receipt === undefined ? undefined : { decision: { ...decision, card: { ...decision.card, kind: receipt.kind } }, outcome: receipt.outcome, at: Date.UTC(2026, 10, 15, 12, 7) };
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(TaskPane, { row, readOnly, decisionsError: undefined, onDecided: () => undefined, receipt: given }) }) }) }));
 return { ...ui, close() { ui.unmount();query.clear(); } };
}
it("the task pane keeps 'Approved by you at' in the decision's place while no card waits, and not for a merge, a read-only view or no receipt", async () => {
 const ui = pane({ kind: "approve_plan", outcome: "approved" });
 try {
  const settled = await screen.findByTestId("decision-settled");
  expect(settled.textContent).toMatch(/Approved by you at/u);
  expect(within(settled).queryByRole("button")).toBeNull();
 } finally { ui.close(); }
 for (const [receipt, readOnly] of [[{ kind: "merge", outcome: "approved" }, false], [{ kind: "approve_plan", outcome: "approved" }, true], [undefined, false]] as const) {
  const other = pane(receipt, readOnly);
  try { await screen.findByTestId("pane-title");expect(screen.queryByTestId("decision-settled")).toBeNull(); } finally { other.close(); }
 }
});

afterEach(() => { vi.useRealTimers(); });
it("the task page's own refresh reads the cards only every fourth tick, and this task's reads every tick", async () => {
 const query = createQueryClient();
 await query.fetchQuery({ queryKey: ["decisions"], queryFn: () => "read" });
 await query.fetchQuery({ queryKey: ["work", "plan", TASK_ID], queryFn: () => "read" });
 const stale = (key: string[]) => query.getQueryState(key)?.isInvalidated === true, fresh = () => { query.setQueryData(["decisions"], "read");query.setQueryData(["work", "plan", TASK_ID], "read"); };
 for (let tick = 1; tick < DECISIONS_EVERY_TICKS; tick++) { fresh();refreshTaskOnTick(query, tick, TASK_ID, undefined);expect(stale(["work", "plan", TASK_ID])).toBe(true);expect(stale(["decisions"])).toBe(false); }
 fresh();refreshTaskOnTick(query, DECISIONS_EVERY_TICKS, TASK_ID, undefined);
 expect(stale(["decisions"])).toBe(true);
});

it("a task page with no session reads only its own task every 15 s and the cards once a minute", async () => {
 const nav = navFixture(), tasks = [TASKS[0]!];
 const f = fakeHost(async request => {
  const url = request.path.split("?")[0]!;
  if (url === "/v1/app/me") return { status: 200, body: meFixture() };
  if (url === "/v1/app/nav") return { status: 200, body: nav };
  if (url === "/v1/app/sessions") return { status: 200, body: { tasks } };
  if (url === "/v1/app/decisions") return { status: 200, body: decisionsView([CARDS[0]!]) };
  if (url.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (url.endsWith("/documents/plan")) return { status: 200, body: PLAN };
  if (url.endsWith("/evidence")) return { status: 200, body: PROOF };
  if (url.endsWith("/events")) return { status: 200, body: EVENTS };
  if (url.endsWith("/comments")) return { status: 200, body: { comments: [] } };
  if (url.endsWith("/lessons")) return { status: 200, body: { lessons: [] } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not served" } } };
 });
 // The refresh is a setInterval started when the page mounts, so the clock is replaced before it mounts.
 vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
 const routes = appRoutes(nav.features), leaf = routes.find(route => route.path === "/app")!.children!.find(route => route.path === "sessions/:id")!;
 const router = createMemoryRouter([{ path: "/app/sessions/:id", lazy: leaf.lazy! }], { initialEntries: ["/app/sessions/" + ID.plan] });
 const query = createQueryClient();query.setQueryData(["nav"], nav);
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 const reads = (path: string) => f.request.mock.calls.filter(([r]) => r.method === "GET" && r.path.split("?", 1)[0] === path).length;
 try {
  await screen.findByTestId("session-title", {}, { timeout: 15_000 });
  await waitFor(() => expect(query.isFetching()).toBe(0));
  const [cards0, list0] = [reads("/v1/app/decisions"), reads("/v1/app/sessions")];
  for (let tick = 1; tick <= 3; tick++) { await act(async () => { vi.advanceTimersByTime(15_000);await Promise.resolve(); }); await waitFor(() => expect(reads("/v1/app/sessions")).toBe(list0 + tick)); }
  expect(reads("/v1/app/decisions")).toBe(cards0);
  await act(async () => { vi.advanceTimersByTime(15_000);await Promise.resolve(); });
  await waitFor(() => expect(reads("/v1/app/decisions")).toBe(cards0 + 1));
  expect(reads("/v1/app/sessions")).toBe(list0 + 4);
 } finally { vi.useRealTimers();ui.unmount();router.dispose();query.clear(); }
}, 40_000);
