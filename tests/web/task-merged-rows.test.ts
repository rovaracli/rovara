import { expect, it } from "vitest";
import { readTask as readTaskPage, workRow as workRowPage } from "../../packages/ui/src/api/work.js";
import { readTask as readTaskList, workRow as workRowList } from "../../packages/ui/src/api/work-read.js";
import { taskMerged } from "../../packages/ui/src/api/task-merged.js";
import { workspaceWorkflow } from "./support/workspace-fixture.js";
import { taskFixture } from "./support/session-fixture.js";

const now = "2026-11-30T15:30:00.000Z";
const pull = (number: number, state: string, repository = "acme/payments") => ({ repository, number, url: "https://github.com/" + repository + "/pull/" + String(number), state });
// Built as the list read serves it (the contract schema refuses a stage with merge tracking and no candidate, which is not what these rules are about).
const make = (status: string, stage: string, pullRequests: unknown[]) => ({ ...taskFixture({ status, updatedAt: now }), workflow: { ...workspaceWorkflow(), stage, state: status === "CLOSED" ? "COMPLETE" : "WAITING" }, pullRequests });

/** The work list's row and the session page's row read from one rule, so both are asserted for every case. */
function rows(raw: unknown) {
 return [workRowPage(readTaskPage(raw)!, undefined, new Date(now)), workRowList(readTaskList(raw)!, undefined, new Date(now))];
}

it("a task whose one pull request merged reads Merged and is done", () => {
 for (const row of rows(make("CLOSED", "CLOSED", [pull(1, "merged")]))) expect(row).toMatchObject({ group: "done", line: "Merged" });
});

it("a task whose every pull request merged reads Merged and is done", () => {
 for (const row of rows(make("CLOSED", "CLOSED", [pull(1, "merged"), pull(2, "merged", "acme/web")]))) expect(row).toMatchObject({ group: "done", line: "Merged" });
});

it("a multi-repository task with one pull request merged and another open is not Merged and does not move to Done", () => {
 for (const row of rows(make("RUNNING", "WAIT_FOR_MERGE", [pull(1, "merged"), pull(2, "open", "acme/web")]))) {
  expect(row.line).not.toBe("Merged");
  expect(row.group).not.toBe("done");
  expect(row.step).toBe("pull_request");
 }
});

it("a multi-repository task closed with one pull request merged and another closed without merging is not Merged", () => {
 for (const row of rows(make("CLOSED", "CLOSED", [pull(1, "merged"), pull(2, "closed", "acme/web")]))) expect(row.line).not.toBe("Merged");
});

it("a failed task with one of two pull requests merged still needs the person (Failed, never Merged)", () => {
 for (const row of rows(make("FAILED", "IMPLEMENT", [pull(1, "merged"), pull(2, "open", "acme/web")]))) {
  expect(row.line).not.toBe("Merged");
  expect(row).toMatchObject({ group: "you", need: "Failed" });
 }
});

it("a pull request closed without merging is not a merged task", () => {
 for (const row of rows(make("CLOSED", "CLOSED", [pull(1, "closed")]))) expect(row.line).not.toBe("Merged");
});

it("the chip and both rows share one rule, and a task the workflow marked MERGED is merged whatever its pull requests say", () => {
 expect(taskMerged({ pullRequests: [{ state: "merged" }, { state: "open" }] })).toBe(false);
 expect(taskMerged({ pullRequests: [] })).toBe(false);
 expect(taskMerged({})).toBe(false);
 expect(taskMerged({ workflow: { stage: "MERGED" }, pullRequests: [{ state: "open" }] })).toBe(true);
});
