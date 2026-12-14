// @vitest-environment jsdom
// Batch 1205H, G1205-243: the task page's proof and checks say what Code 1.36 sent. A check that could not run reads "Couldn't run: <reason>" (never Failed), one that failed before the change too reads "Already failing
// before this change", a reason that names a missing project secret carries one "Add NAME" link to the project's secrets form, and a requirement is never "No check covered it" while a check is linked to it.
import { expect, it } from "vitest";
import { proofRows, readPlan, readProofIndex } from "../../packages/ui/src/api/work.js";
import { PLAN } from "./support/work-fixture.js";

const TASK_ID = "11111111-1111-4111-8111-111111111111";
const REASON = "needs secret E2E_DUMMY_API_TOKEN";
// The beta task: "npm test" could not run for a missing secret, the README check passed; Code counts one of two requirements proven and one linked to a check that did not give a verdict.
const EVIDENCE = { taskId: TASK_ID, items: [
  { id: "check:0", title: "npm test", kind: "check_result", verdict: "fail", criterionIds: ["2"], couldntRun: REASON },
  { id: "check:1", title: "README mentions the change", kind: "check_result", verdict: "pass", criterionIds: ["1", "1.1"] },
  { id: "check:2", title: "Lint", kind: "check_result", verdict: "fail", criterionIds: [], alreadyFailing: true },
], requirements: { total: 2, proven: 1, results: [{ id: "1", result: "proven", basis: "file_content" }, { id: "2", result: "not_tested" }] } };
const PLAN_2 = { ...PLAN, requirements: [
  { id: "1", title: "The README names the change", criteria: [{ id: "1.1", when: "", then: "The README names the change.", taskIds: [] }] },
  { id: "2", title: "The unit tests pass", criteria: [{ id: "2", when: "", then: "The unit tests pass.", taskIds: [] }] },
] };

it("reads what Cloud passes on about a check that could not run or was already failing, and nothing else", () => {
  const items = readProofIndex(EVIDENCE).items;
  expect(items[0]).toMatchObject({ couldntRun: REASON });
  expect(items[2]).toMatchObject({ alreadyFailing: true });
  expect(items[1]).not.toHaveProperty("couldntRun");
  // A reason with hidden characters, an empty one or a non-string is dropped; so is any other value of alreadyFailing.
  const odd = readProofIndex({ items: [{ id: "a", title: "A", kind: "check_result", verdict: "fail", couldntRun: "x‮y" }, { id: "b", title: "B", kind: "check_result", verdict: "fail", couldntRun: "  " }, { id: "c", title: "C", kind: "check_result", verdict: "fail", couldntRun: 3, alreadyFailing: "yes" }] }).items;
  for (const item of odd) { expect(item).not.toHaveProperty("couldntRun"); expect(item).not.toHaveProperty("alreadyFailing"); }
});

it("a criterion's row does not turn red for a check that could not run, and a check that ran and failed still does", () => {
  const read = readPlan(PLAN_2);
  const ran = readProofIndex({ taskId: TASK_ID, items: [{ id: "a", title: "npm test", kind: "check_result", verdict: "fail", criterionIds: ["2"], couldntRun: REASON }] }).items;
  expect(proofRows(read.requirements, ran, read.tasks).find(row => row.criterion.id === "2")!.state).toBe("partly");
  const broke = readProofIndex({ taskId: TASK_ID, items: [{ id: "a", title: "npm test", kind: "check_result", verdict: "fail", criterionIds: ["2"] }] }).items;
  expect(proofRows(read.requirements, broke, read.tasks).find(row => row.criterion.id === "2")!.state).toBe("fail");
});
