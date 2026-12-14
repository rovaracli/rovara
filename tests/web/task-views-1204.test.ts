
import { describe, expect, it } from "vitest";
import { planChanges } from "../../packages/ui/src/screens/session/stream/plan-diff.js";
import { readPlan, stepStatesFromRows, taskStepRows, readTask } from "../../packages/ui/src/api/work.js";
import { workPlan } from "../../packages/cloud-server/src/work-reads.js";

const TASK_ID = "11111111-1111-4111-8111-111111111111";
const at = "2026-10-23T12:00:00.000Z";
const art = (...types: string[]) => types.map((type, index) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: at }));
const planV1 = { version: 1, versions: [1, 2], approved: false, summary: { headline: "Retry failed payments", checks: [] }, requirements: [{ id: "1", title: "Payments are retried", criteria: [{ id: "1", when: "", then: "Payments are retried", taskIds: [] }] }, { id: "2", title: "A payment is never charged twice", criteria: [{ id: "2", when: "", then: "A payment is never charged twice", taskIds: [] }] }], tasks: [], questions: [] };

describe("G1204-144 the Plan panel shows the whole plan", () => {
 it("planChanges says nothing changed for identical versions", () => {
  expect(planChanges(readPlan(planV1), readPlan(planV1))).toEqual([]);
 });
 it("Cloud serves the checks in Code's plain words with the claims each proves, the steps and the versions", () => {
  const served = workPlan({ plan: { taskId: TASK_ID, document: "plan", version: 2, versions: [1, 2], approved: false, current: true,
   content: { schemaVersion: 1, title: "T", claims: [{ id: "1", text: "A" }], workBreakdown: { schemaVersion: 1, items: [{ id: "a", title: "Step one", description: "Do it", repository: "r", dependsOn: [] }] } },
   summary: { checks: [{ checkId: "p1", label: "Unit tests", does: "runs npx vitest run", builtin: false, proves: ["claim 1", "Not changing 1"], direction: "should fail now and pass after the change" }] } } });
  expect(served["versions"]).toEqual([1, 2]);
  expect(served["checkPlan"]).toEqual([{ id: "p1", label: "Unit tests", does: "runs npx vitest run", direction: "should fail now and pass after the change", builtin: false, claims: ["1"], other: ["Not changing 1"] }]);
  expect(served["steps"]).toEqual([{ title: "Step one", description: "Do it" }]);
  expect(readPlan(served)).toMatchObject({ versions: [1, 2], steps: [{ title: "Step one", description: "Do it" }], checkPlan: [{ label: "Unit tests", claims: ["1"] }] });
 });
});

describe("G1204-147 the step tabs", () => {
 it("the tabs say what the rows of Where this task is say", () => {
  const task = readTask({ taskId: TASK_ID, title: "T", project: "p", status: "RUNNING", workflow: { stage: "IMPLEMENT", state: "RUNNING", path: "FULL", artifacts: art("requirements", "design", "plan") }, pullRequests: [], createdAt: at, updatedAt: at })!;
  const states = stepStatesFromRows(taskStepRows(task));
  expect(states).toEqual({ request: "done", spec: "done", build: "current", proof: "todo", pull_request: "todo" });
 });
});

const money = (spent: number, limit: number | undefined) => ({ version: 1, taskId: "t", currency: "USD", revision: 1, asOf: "2026-12-03T10:00:00.000Z", state: "current", finality: "provisional", terminal: false,
 spentMicros: { state: "available", value: spent }, stop: { taskMaximumMicros: limit === undefined ? { state: "unavailable" } : { state: "available", value: limit } }, unpricedCalls: { state: "available", value: 0 }, coverage: { awaitingUsageCalls: 0 } }) as never;

describe("limits, over-estimate note and plain words (G1204-123/126/129/132/138/139/140)", () => {
 it("says in one line when the cost passed the top of the estimate", async () => {
  const { overEstimateNote } = await import("../../packages/ui/src/screens/session/stream/StreamCostLine.js");
  expect(overEstimateNote(money(3_500_000, 6_000_000), { lowUsd: 1, highUsd: 3 })).toBe("This task has cost more than its estimate of up to $3.00. It is still inside its limit of $6.00.");
  expect(overEstimateNote(money(2_000_000, 6_000_000), { lowUsd: 1, highUsd: 3 })).toBeUndefined();
  expect(overEstimateNote(money(9_000_000, undefined), undefined)).toBeUndefined();
 });
 it("uses plain labels and words instead of jargon", async () => {
  const { statusWords, plainEventText } = await import("../../packages/ui/src/screens/session/stream/rail-words.js");
  const { chipWords } = await import("../../packages/ui/src/design/DecisionCard.js");
  const { TECHNICAL_NOTE } = await import("../../packages/ui/src/screens/session/stream/critic-text.js");
  expect(TECHNICAL_NOTE).not.toMatch(/technical/iu);
  expect(plainEventText("Publish · succeeded")).toBe("Pull request · opened");
  expect(statusWords("succeeded")).toBe("done");
  expect(chipWords({ label: "Requirements", value: "4 claims", state: "ok" } as never).value).toBe("4 requirements");
  expect(chipWords({ label: "Requirements", value: "1 claim", state: "ok" } as never).value).toBe("1 requirement");
 });
});
