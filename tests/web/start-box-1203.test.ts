// @vitest-environment jsdom
// Start box and task header (web, 1203): the task header never shows the money held at the start as the limit, says "$0.00 so far" before anything is spent,
// and a Full task still planning says its limit is set after planning.
import { expect, it } from "vitest";
import { costLine, LIMIT_AFTER_PLANNING_WORDS, NOTHING_SPENT_WORDS, SPEND_UPDATING_WORDS, stillPlanning } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";

const unmeasured = { version: 1, taskId: "t", currency: "USD", revision: 0, asOf: "2026-12-03T10:00:00.000Z", state: "unavailable", finality: "unavailable", terminal: false,
 spentMicros: { state: "unavailable", reason: "not_measured" }, stop: { taskMaximumMicros: { state: "available", value: 10_000 } }, unpricedCalls: { state: "unavailable", reason: "not_measured" }, coverage: { awaitingUsageCalls: 0 } } as never;
const unreadable = { ...(unmeasured as object), spentMicros: { state: "unavailable", reason: "unreadable" } } as never;

const provenZero = { ...(unmeasured as object), state: "current", finality: "provisional", spentMicros: { state: "available", value: 0 }, finalMicros: { state: "available", value: 0 }, estimatedMicros: { state: "available", value: 0 }, unpricedCalls: { state: "available", value: 0 }, coverage: { awaitingUsageCalls: 0 } } as never;

it("G1203-47 says $0.00 so far only for a spend Code proved to be zero; a spend it has not measured says the cost is updating, and an unreadable one stays unavailable", () => {
 expect(NOTHING_SPENT_WORDS).toBe("$0.00 so far");
 expect(costLine(provenZero, undefined)).toBe("Cost: $0.00 so far · limit $0.01");
 expect(costLine(unmeasured, undefined)).toBe("Cost: " + SPEND_UPDATING_WORDS + " · limit $0.01");
 expect(costLine(unmeasured, undefined)).not.toContain("$0.00");
 expect(costLine(unreadable, undefined)).toBe("Cost: Cost unavailable · limit $0.01");
});

it("G1203-47 never shows a number as the limit while a Full task is still planning", () => {
 const line = costLine(unmeasured, undefined, true, true);
 expect(line).toBe("Cost: " + SPEND_UPDATING_WORDS + " · " + LIMIT_AFTER_PLANNING_WORDS);
 expect(line).not.toContain("$0.01");
 expect(costLine(unmeasured, { lowUsd: 0.5, highUsd: 0.72, runLimitUsd: 0.01 }, true, true)).not.toMatch(/limit \$|\$0\.01/);
 // Once planning is over the server's own limit is shown, exactly.
 expect(costLine(unmeasured, undefined, true, false)).toContain("limit $0.01");
});

it("G1203-47 a task is still planning only while a Full workflow is before its plan is ready", () => {
 expect(stillPlanning({ stage: "UNDERSTAND", state: "RUNNING" })).toBe(true);
 expect(stillPlanning({ stage: "PLAN", state: "RUNNING", path: "FULL" })).toBe(true);
 expect(stillPlanning({ stage: "PLAN_CRITIQUE", state: "RUNNING", path: "FULL" })).toBe(true);
 expect(stillPlanning({ stage: "PLAN", state: "RUNNING", path: "QUICK" })).toBe(false);
 expect(stillPlanning({ stage: "PLAN_REVIEW", state: "WAITING", path: "FULL" })).toBe(false);
 expect(stillPlanning({ stage: "IMPLEMENT", state: "RUNNING", path: "FULL" })).toBe(false);
 expect(stillPlanning(undefined)).toBe(false);
});

it("review 479: never says $0.00 for a spend Code has not measured (Code returns not_measured for unbooked usage, a moving total and an unreadable receipt)", () => {
 // Code's readTaskMoney (broker/src/core/cost/task-money.ts) returns spentMicros not_measured whenever it cannot prove no spend: a running or hosted task with no booked
 // entry yet, a TOTAL that moved during the read, or a receipt that does not parse. Only "a terminal, idle local workspace with no ledger" is proven empty, and that comes back available 0.
 const running = { ...(unmeasured as object), terminal: false } as never;
 expect(costLine(running, undefined)).not.toContain("$0.00");
});
