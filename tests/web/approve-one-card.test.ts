// @vitest-environment jsdom
// Approve updates ONE card from the answer it already has: the page settles at once, the counts and the header follow, and the whole list of decisions (thousands of reads on Code) is read again only
// when the outcome is unknown, in the background.
import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { DECISIONS_EVERY_TICKS, refreshOneTask, refreshTaskOnTick, settleDecision } from "../../packages/ui/src/api/decision-settle.js";
import { readDecisions, type ReadDecision } from "../../packages/ui/src/api/decisions.js";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { workspaceFixture } from "./support/workspace-fixture.js";

const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, { cards: Array<{ id: string }> }> };
const TASK_ID = "11111111-1111-4111-8111-111111111111";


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
