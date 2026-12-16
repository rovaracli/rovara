// Batch B3 (Rovara Code #2231): a task read's `workflow.stop.limit` is the stop reason's KIND from Code's one closed list. INVARIANT: no stop that is not a spending limit a customer sets is ever labelled
// "Stopped: spending limit" (the session's `stoppedBy: "limit"`, its status words, the session status): not a pause (the emergency stop `install_paused`, `spend_unknown`, `spend_read_failed`, ...), not a stop of the
// company's own AI account (its words say no limit was reached), not `other`, and not a kind this build does not know. Checked over every kind Code names and over generated unknown kinds.
// Also L2: a pending estimate is a money figure: a reader who may not see the task's money never gets it. And the server's read of it (`estimatePendingOf`) and its route.
import { describe, expect, it } from "vitest";
import { STOP_PAUSE_KINDS, STOP_REASON_KINDS, isBudgetStop } from "@preplabsai/rovara-contracts/stop-reason";
import { BUDGET_LIMIT_KINDS } from "@preplabsai/rovara-contracts/limit-words";
import { OWN_AI_ACCOUNT_STOP_KINDS, SPENDING_LIMIT_KINDS, isSpendingLimitKind } from "@agentx/contracts";
import { LIMIT_STOPPED_WORDS, limitStopped, sessionStatus, sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { TASK_VIEW_ROUTES, estimatePendingOf } from "../../packages/cloud-server/src/task-view-routes.js";
import { taskFixture, sessionPerson, SESSION_FIXTURE_ID } from "../web/support/session-fixture.js";

const record = (taskId: string) => ({ sessionId: SESSION_FIXTURE_ID, taskId, project: "payments", owner: sessionPerson, startedBy: sessionPerson, createdAt: "2026-12-16T12:00:00.000Z", revision: 1 });
/** A task Code cancelled at a stop of `kind` (the workflow is done, so nothing waits for a person). */
const stoppedAt = (kind: unknown): CodeTask => ({ ...taskFixture({ status: "CANCELLED" }), workflow: { stage: "IMPLEMENT", state: "COMPLETE", revision: 4, stop: { limit: kind } } } as unknown as CodeTask);
const labelledLimit = (task: CodeTask): boolean => {
  const view = sessionView(record(task.taskId), task, sessionPerson, "https://cell.example") as { stoppedBy?: string; statusWords?: string };
  return limitStopped(task) || sessionStatus(task) === "stopped" || view.stoppedBy === "limit" || view.statusWords === LIMIT_STOPPED_WORDS;
};

/** A small deterministic generator (no Math.random: the same kinds every run). */
function* unknownKinds(count: number): Generator<string> {
  let seed = 1216;
  const letters = "abcdefghijklmnopqrstuvwxyz_";
  for (let index = 0; index < count; index += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const length = 3 + (seed % 18);
    let word = "";
    for (let at = 0; at < length; at += 1) { seed = (seed * 1103515245 + 12345) % 2147483648; word += letters[seed % letters.length]; }
    if (!(STOP_REASON_KINDS as readonly string[]).includes(word)) yield word;
  }
}

describe("B3 invariant: no non-budget stop is ever labelled a spending limit", () => {
  it("the spending limits are Code's limit list less the own-AI-account pauses, and none of them is a pause", () => {
    expect([...SPENDING_LIMIT_KINDS].sort()).toEqual(BUDGET_LIMIT_KINDS.filter(kind => !OWN_AI_ACCOUNT_STOP_KINDS.includes(kind)).sort());
    for (const kind of SPENDING_LIMIT_KINDS) expect(isBudgetStop({ limit: kind }), kind).toBe(true);
    for (const kind of STOP_PAUSE_KINDS) expect(SPENDING_LIMIT_KINDS.includes(kind), kind).toBe(false);
    expect(SPENDING_LIMIT_KINDS).not.toContain("other");
  });
  it.each([...STOP_REASON_KINDS])("kind %s: labelled a spending limit exactly when it is one", kind => {
    expect(labelledLimit(stoppedAt(kind))).toBe(SPENDING_LIMIT_KINDS.includes(kind));
  });
  it("the emergency stop and the two failed money reads are never a limit, and neither is a stop of the company's own AI account", () => {
    for (const kind of ["install_paused", "spend_unknown", "spend_read_failed", "customer_source", "customer_source_held", "other"]) {
      expect(isSpendingLimitKind(kind), kind).toBe(false);
      expect(labelledLimit(stoppedAt(kind)), kind).toBe(false);
    }
  });
  it("an unknown kind is generic: 500 generated kinds and odd values, none labelled a limit", () => {
    let checked = 0;
    for (const kind of unknownKinds(500)) { expect(labelledLimit(stoppedAt(kind)), kind).toBe(false); checked += 1; }
    expect(checked).toBeGreaterThan(400);
    for (const odd of [undefined, null, "", 3, {}, ["org"], "ORG", " org", "org "]) expect(labelledLimit(stoppedAt(odd)), JSON.stringify(odd)).toBe(false);
  });
  it("still labels a real spending limit (the company's month) as stopped at a limit", () => {
    const view = sessionView(record(stoppedAt("org").taskId), stoppedAt("org"), sessionPerson, "https://cell.example") as { stoppedBy?: string; statusWords?: string; status?: string };
    expect(view.stoppedBy).toBe("limit");
    expect(view.status).toBe("stopped");
  });
});

describe("L2: the pending estimate is money", () => {
  const TASK = taskFixture({}).taskId;
  it("is read from Code's task read only when it names the task and is a positive amount", () => {
    expect(estimatePendingOf({ task: { taskId: TASK, estimatePending: { usd: 0.29 } } }, TASK)).toBe(0.29);
    expect(estimatePendingOf({ taskId: TASK, estimatePending: { usd: 1.5 } }, TASK)).toBe(1.5);
    for (const raw of [{ task: { taskId: "other", estimatePending: { usd: 1 } } }, { task: { taskId: TASK } }, { task: { taskId: TASK, estimatePending: { usd: 0 } } }, { task: { taskId: TASK, estimatePending: { usd: -2 } } }, { task: { taskId: TASK, estimatePending: { usd: "1" } } }, { task: { taskId: TASK, estimatePending: 1 } }, null, "x"]) {
      expect(estimatePendingOf(raw, TASK), JSON.stringify(raw)).toBeUndefined();
    }
  });
  it("the route answers only the estimate, from the session's own task, as the person", async () => {
    const route = TASK_VIEW_ROUTES.find(one => one.method === "GET" && one.path.test(`/sessions/${SESSION_FIXTURE_ID}/estimate-pending`))!;
    expect(route).toBeDefined();
    const asked: string[] = [];
    const context = (answer: unknown, known = true) => ({
      params: [SESSION_FIXTURE_ID], session: {}, work: { get: async () => (known ? record(TASK) : undefined) },
      client: { json: async (_session: unknown, path: string) => { asked.push(path); return answer; } },
    }) as unknown as Parameters<typeof route.answer>[0];
    expect(await route.answer(context({ task: { taskId: TASK, estimatePending: { usd: 9.206115 }, costUsd: 3, money: { spentMicros: 3 } } }))).toEqual({ status: 200, body: { estimatePendingUsd: 9.206115 } });
    expect(asked).toEqual([`/v1/dev/tasks/${TASK}`]);
    expect(await route.answer(context({ task: { taskId: TASK, costUsd: 3 } }))).toEqual({ status: 200, body: {} });
    expect((await route.answer(context({}, false))).status).toBe(404);
  });
  it("a reader who may not see the task's money never gets the estimate in the session read", () => {
    const task = { ...taskFixture({ status: "RUNNING" }), estimatePending: { usd: 0.5 } } as unknown as CodeTask;
    const other = { developerId: "f".repeat(64), name: "Someone else" };
    const shown = sessionView(record(task.taskId), task, other, "https://cell.example") as { body?: { task?: Record<string, unknown> } };
    expect(JSON.stringify(shown)).not.toContain("estimatePending");
  });
});
