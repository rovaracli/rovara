// @vitest-environment jsdom
// Approve updates ONE card from the answer it already has: the page settles at once, the counts and the header follow, and the whole list of decisions (thousands of reads on Code) is read again only
// when the outcome is unknown, in the background.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { refreshOneTask, settleDecision } from "../../packages/ui/src/api/decision-settle.js";
import { readDecisions, type ReadDecision } from "../../packages/ui/src/api/decisions.js";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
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
