// @vitest-environment jsdom
import { expect, it } from "vitest";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { sessionStatus, sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { workTask } from "../../packages/cloud-server/src/work-reads.js";
import { readTask, workRow } from "../../packages/ui/src/api/work.js";
import { workspaceWorkflow } from "./support/workspace-fixture.js";
import { taskFixture, sessionPerson, SESSION_FIXTURE_ID } from "./support/session-fixture.js";

const now = "2026-11-22T15:30:00.000Z";
const advisory = { id: "plan-check", kind: "task", status: "FAILED", workflowMode: "PLAN_CRITIQUE" };
function task(patch: Record<string, unknown> = {}): CodeTask {
 return { ...taskFixture({ status: "FAILED", workflow: workspaceWorkflow(), failure: { category: "timed_out", message: "the review timed out" }, updatedAt: now }), operations: [advisory], ...patch } as unknown as CodeTask;
}
function view(t: CodeTask) {
 return sessionView({ sessionId: SESSION_FIXTURE_ID, taskId: t.taskId, project: t.project, owner: sessionPerson, startedBy: sessionPerson, createdAt: t.createdAt, revision: 1 }, t, sessionPerson, "https://cell.example");
}

it.each(["WAITING", "RUNNING", "READY"])("advisory failure preserves the healthy %s workflow on the session and task row", state => {
 const t = task({ workflow: { ...workspaceWorkflow(), state } }), v = SessionViewReaderSchema.parse(view(t));
 expect(v.status).toBe(state === "WAITING" ? "needs_person" : "running");
 expect(v.lastRunFailed).toBeUndefined();expect(v.endedAt).toBeUndefined();
 const row = workRow(readTask(t)!, undefined, new Date(now));
 expect(row.tone).toBe(state === "WAITING" ? "wait" : "run");
 expect(row.line).not.toContain("stopped");
 // The list read must retain the same evidence, including old-server omissions.
 const listed = workRow(readTask(workTask(t))!, undefined, new Date(now));
 expect(listed.tone).toBe(row.tone);
});

const unchanged: Array<[string, Record<string, unknown>, string]> = [
 ["real build failure", { operations: [{ ...advisory, workflowMode: "IMPLEMENT" }] }, "failed"],
 ["publish failure", { operations: [{ ...advisory, kind: "publish" }] }, "failed"],
 ["prepare failure", { operations: [{ ...advisory, kind: "prepare" }] }, "failed"],
 ["mixed failures", { operations: [advisory, { ...advisory, id: "build", workflowMode: "IMPLEMENT" }] }, "failed"],
 ["mixed interrupted failure", { operations: [advisory, { ...advisory, kind: "publish", status: "INTERRUPTED" }] }, "failed"],
 ["old server without workflowMode", { operations: [{ id: "old", kind: "task", status: "FAILED" }] }, "failed"],
 ["old server without operations", { operations: undefined }, "failed"],
 ["empty operations", { operations: [] }, "failed"],
 ["no failed operation", { operations: [{ ...advisory, status: "SUCCEEDED" }] }, "failed"],
 ["unreadable operations", { operations: [null] }, "failed"],
 ["malformed operations", { operations: [{ kind: "task", workflowMode: "PLAN_CRITIQUE" }] }, "failed"],
 ["missing workflow", { workflow: undefined }, "failed"],
 ["complete workflow", { workflow: { ...workspaceWorkflow(), state: "COMPLETE" } }, "failed"],
 ["malformed workflow state", { workflow: { ...workspaceWorkflow(), state: { toString: "WAITING" } } }, "failed"],
 ["unknown workflow state", { workflow: { ...workspaceWorkflow(), state: "FUTURE" } }, "failed"],
 ["closed task", { status: "CLOSED" }, "stopped"],
 ["cancelled task", { status: "CANCELLED" }, "cancelled"],
 ["interrupted task", { status: "INTERRUPTED" }, "failed"],
 ["starting task", { status: "STARTING" }, "starting"],
];
it.each(unchanged)("keeps %s unchanged", (_name, patch, expected) => {
 const t = task(patch);expect(sessionStatus(t)).toBe(expected);
 expect(readTask(t)!.advisoryPlanFailure).toBeUndefined();
 const row = workRow(readTask(t)!, undefined, new Date(now));
 if (t.status === "FAILED") expect(row.tone).toBe("bad");
});

it("BLOCKED remains blocked rather than running", () => {
 const t = task({ workflow: { ...workspaceWorkflow(), state: "BLOCKED" } });
 expect(sessionStatus(t)).toBe("needs_person");
 expect(workRow(readTask(t)!, undefined, new Date(now)).tone).toBe("bad");
});

it("a note with no served reason says so without inventing one", () => {
 expect(readTask(task({ failure: undefined }))!.advisoryPlanFailure).toBe("No reason was provided.");
});

it.each(["RUNNING", "SUCCEEDED"])("preserves an ordinary %s task's existing waiting mapping", status => {
 expect(sessionStatus(task({ status, operations: undefined }))).toBe("needs_person");
 expect(workRow(readTask(task({ status, operations: undefined }))!, undefined, new Date(now)).tone).toBe("wait");
});
