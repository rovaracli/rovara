// @vitest-environment jsdom
import { expect, it } from "vitest";
import { DeveloperTaskViewSchema, SessionViewReaderSchema } from "@agentx/contracts/web";
import { sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { failedSections, finishedSections, readTask, sectionState, STAGE_ORDER, STEPS } from "../../packages/ui/src/api/work.js";
import { WorkflowStageSchema } from "../../packages/contracts/src/task-workflow.js";
import { createCandidateManifest } from "../../packages/contracts/src/task-workflow-node.js";
import { detailedRow, workTask } from "../../packages/cloud-server/src/work-reads.js";
import { DeveloperTaskListItemSchema } from "../../packages/contracts/src/developer-tasks-node.js";
import { meFixture } from "./support/fixtures.js";
import { sessionPerson, SESSION_FIXTURE_ID, taskFixture } from "./support/session-fixture.js";
import { workspaceWorkflow } from "./support/workspace-fixture.js";
import { PROOF } from "./support/work-fixture.js";

function coreTask(patch: Record<string, unknown> = {}): CodeTask {
 return { ...taskFixture(), workflow: { ...workspaceWorkflow(), stage: "IMPLEMENT", state: "RUNNING" }, ...patch } as CodeTask;
}
function servedSession(task: CodeTask, viewer: Parameters<typeof sessionView>[2] = sessionPerson) {
 return sessionView({ sessionId: SESSION_FIXTURE_ID, taskId: task.taskId, project: task.project, owner: sessionPerson, startedBy: sessionPerson, createdAt: task.createdAt, revision: 1 }, task, viewer, "https://cell.example");
}

// These cases catch replacing the running-step check with a nonterminal/display-status check.
const steps: Array<[string, Record<string, unknown>, boolean]> = [
 ["running step", {}, true],
 ["completed last run with a running workflow", { status: "SUCCEEDED" }, true],
 ["WAIT_FOR_MERGE", { status: "SUCCEEDED", workflow: { stage: "WAIT_FOR_MERGE", state: "WAITING" } }, false],
 ["WAITING despite a RUNNING task status", { workflow: { stage: "IMPLEMENT", state: "WAITING" } }, false],
 ["pending plan decision", { workflow: { stage: "PLAN_REVIEW", state: "WAITING" } }, false],
 ["READY between steps", { workflow: { stage: "IMPLEMENT", state: "READY" } }, false],
 ["blocked step", { workflow: { stage: "VERIFY", state: "BLOCKED" } }, false],
 ["unknown workflow state", { workflow: { stage: "IMPLEMENT", state: "FUTURE" } }, false],
 ["missing workflow state", { workflow: { stage: "IMPLEMENT" } }, false],
 ["legacy running session without a workflow", { workflow: undefined }, true],
 ["legacy starting session", { workflow: undefined, status: "STARTING" }, false],
 ["cancelled task with stale running workflow", { status: "CANCELLED" }, false],
 ["failed task with stale running workflow", { status: "FAILED" }, false],
];
it.each(steps)("served actions: %s offers Stop only for running work and keeps Close (except an unknown workflow state)", (_name, patch, stop) => {
 const view = servedSession(coreTask(patch));
 expect(view.you.actions.includes("stop")).toBe(stop);
 // DECOUPLE T2 (Opus S5, DEC 540): a workflow state this build does not know reads as an unknown status, so it offers no Close either (it was "Running" with Close before).
 if (_name === "unknown workflow state") expect(view.you.actions).not.toContain("close"); else expect(view.you.actions).toContain("close");
});

it.each(["member", "admin"])("served actions: a %s watcher cannot Stop a running step or Close the task", companyRole => {
 const view = servedSession(coreTask(), { developerId: "b".repeat(64), name: "Sam", companyRole });
 expect(view.you.actions).not.toContain("stop");
 expect(view.you.actions).not.toContain("close");
});

// The existing Code contract (DEC 254zzz382) must survive both Cloud projections.
it.each(["own-machine-starting", "unknown"] as const)("keeps the documented startupReason %s on the task and detailed row", startupReason => {
 const task = coreTask({ status: "STARTING", startupReason });
 expect(DeveloperTaskViewSchema.parse(task).startupReason).toBe(startupReason);
 expect(SessionViewReaderSchema.parse(servedSession(task)).body).toMatchObject({ task: { startupReason } });
 expect(workTask(task)).toMatchObject({ startupReason });
 expect(readTask(workTask(task))).toMatchObject({ startupReason });
});

it("the startup reason contract accepts old inputs and refuses invented queue reasons", () => {
 expect(DeveloperTaskViewSchema.parse(coreTask()).startupReason).toBeUndefined();
 expect(DeveloperTaskViewSchema.safeParse(coreTask({ startupReason: "daily-limit" })).success).toBe(false);
 expect(DeveloperTaskViewSchema.safeParse(coreTask({ startupReason: 1 })).success).toBe(false);
 expect(workTask(coreTask({ startupReason: "daily-limit" }))?.["startupReason"]).toBeUndefined();
 expect(readTask(coreTask({ startupReason: "daily-limit" }))?.startupReason).toBeUndefined();
});

it("section mapping leaves missing and unknown workflow observations unmarked", () => {
 expect(sectionState(undefined, "build")).toBe("todo");
 for (const workflow of [undefined, { stage: "FUTURE", state: "RUNNING" }, { stage: "IMPLEMENT" }]) {
  expect(sectionState(readTask(coreTask({ workflow })), "build")).toBe("todo");
 }
});
const finishedAt = (patch: Record<string, unknown>) => finishedSections(readTask(coreTask(patch))).map(entry => entry.step);
const FIXED_ORDER = ["request", "spec", "build", "proof", "pull_request"] as const;
it("the fixed stage order is Code's workflow stage order (CLOSED has none)", () => {
 expect([...STAGE_ORDER]).toEqual(WorkflowStageSchema.options.filter(stage => stage !== "CLOSED"));
 expect(STEPS.map(entry => entry.step)).toEqual([...FIXED_ORDER]);
});
it.each([
 ["UNDERSTAND", "WAITING", 0],
 ["PLAN", "RUNNING", 1],
 ["PLAN_CRITIQUE", "RUNNING", 1],
 ["PLAN_REVIEW", "WAITING", 1],
 ["IMPLEMENT", "RUNNING", 2],
 ["VERIFY", "RUNNING", 3],
 ["REVIEW", "RUNNING", 3],
 ["PULL_REQUEST", "READY", 4],
 ["WAIT_FOR_MERGE", "WAITING", 4],
] as const)("a running task at %s / %s has its first %i sections finished and no others", (stage, state, count) => {
 const task = readTask(coreTask({ workflow: { ...workspaceWorkflow(), stage, state } }));
 expect(finishedSections(task).map(entry => entry.step)).toEqual(FIXED_ORDER.slice(0, count));
 for (const [index, step] of FIXED_ORDER.entries()) expect(sectionState(task, step) === "done").toBe(index < count);
});
it("a merged task has every section finished", () => {
 expect(finishedAt({ status: "SUCCEEDED", workflow: { ...workspaceWorkflow(), stage: "MERGED", state: "COMPLETE", outcome: "MERGED" } })).toEqual([...FIXED_ORDER]);
});
it.each([
 ["a never-started task with a stage", { status: "STARTING", workflow: { ...workspaceWorkflow(), stage: "WAIT_FOR_MERGE", state: "WAITING" } }],
 ["a never-started task with no workflow", { status: "STARTING", workflow: undefined }],
 ["no workflow", { workflow: undefined }],
 ["an unknown stage", { workflow: { ...workspaceWorkflow(), stage: "FUTURE_STAGE", state: "RUNNING" } }],
 ["no stage", { workflow: { ...workspaceWorkflow(), stage: undefined, state: "RUNNING" } }],
 ["a closed task (no record of how far it got)", { status: "CLOSED", workflow: { ...workspaceWorkflow(), stage: "CLOSED", state: "COMPLETE" } }],
 ["a skipped stage: a custom program may skip or reorder stages and serves no per-stage done", { workflow: { ...workspaceWorkflow(), stage: "VERIFY", state: "RUNNING", program: { steps: [{ id: "build", kind: "build" }, { id: "check", kind: "check" }] } } }],
] as const)("%s: no section is finished", (_name, patch) => {
 const task = readTask(coreTask(patch));
 expect(finishedSections(task)).toEqual([]);
 for (const step of FIXED_ORDER) expect(sectionState(task, step)).not.toBe("done");
});
it("a custom program reaches the page through the Work list projection too", () => {
 const task = coreTask({ workflow: { ...workspaceWorkflow(), stage: "VERIFY", state: "RUNNING", program: { steps: [{ id: "build", kind: "build" }, { id: "check", kind: "check" }] } } });
 expect(readTask(workTask(task))?.workflow?.programmed).toBe(true);
 expect(finishedSections(readTask(workTask(task)))).toEqual([]);
 expect(readTask(workTask(coreTask()))?.workflow?.programmed).toBeUndefined();
});
function listSummary(task: unknown) {
 // Code's actual detail=1 projection deliberately omits both definitionId and program.
 const parsed = DeveloperTaskViewSchema.parse(task), workflow = parsed.workflow!;
 const row = DeveloperTaskListItemSchema.parse(parsed);
 return detailedRow({ ...row, workflow: { stage: workflow.stage, state: workflow.state, revision: workflow.revision, path: workflow.path, ...(workflow.blockReason === undefined ? {} : { blockReason: workflow.blockReason }) } });
}
const customTask = () => coreTask({ workflow: { ...workspaceWorkflow(), stage: "VERIFY", state: "RUNNING", program: { steps: [{ id: "build", kind: "build" }, { id: "check", kind: "check" }] } } });
it.each(["custom", "built-in"])("real %s list summary cannot prove the built-in order", kind => {
 const full = DeveloperTaskViewSchema.parse(kind === "custom" ? customTask() : coreTask());
 const listed = readTask(workTask(listSummary(full)));
 expect(listed).toBeDefined();
 expect(finishedSections(listed)).toEqual([]);
 for (const step of FIXED_ORDER) expect(sectionState(listed, step)).not.toBe("done");
 // A full built-in read still proves its earlier sections, while a custom one never does.
 expect(finishedSections(readTask(full)).length).toBe(kind === "custom" ? 0 : 2);
});
it("an unknown workflow definition cannot prove the built-in order", () => {
 expect(finishedSections(readTask(workTask(coreTask({ workflow: { ...workspaceWorkflow(), definitionId: "future-workflow", stage: "VERIFY", state: "RUNNING" } }))))).toEqual([]);
});
it("a task whose only failure is an advisory plan check keeps a current step beside its finished ones; a real failure does not", () => {
 const advisory = { id: "plan-check", kind: "task", status: "FAILED", workflowMode: "PLAN_CRITIQUE" };
 const patch = (operations: unknown[]) => ({ status: "FAILED", failure: { category: "timed_out", message: "the reviewer timed out" }, workflow: { ...workspaceWorkflow(), stage: "IMPLEMENT", state: "RUNNING" }, operations });
 const quiet = readTask(coreTask(patch([advisory])));
 expect(sectionState(quiet, "build")).toBe("current");
 expect(finishedSections(quiet).map(entry => entry.step)).toEqual(["request", "spec"]);
 const real = readTask(coreTask(patch([advisory, { id: "build-run", kind: "task", status: "FAILED", workflowMode: "IMPLEMENT" }])));
 expect(sectionState(real, "build")).toBe("todo");
 expect(finishedSections(real).map(entry => entry.step)).toEqual(["request", "spec"]);
});

// TASK-STATUS-TRUTH round 6: a step whose SERVED results include a failure is not finished; it needs attention, and "N steps finished" counts clean steps only.
const AT_MERGE = { status: "SUCCEEDED", workflow: { ...workspaceWorkflow(), stage: "WAIT_FOR_MERGE", state: "WAITING" } };
const tracking = (patch: Record<string, unknown>) => [{ orgId: meFixture().org.orgId, taskId: taskFixture().taskId, repositoryId: "acme/payments", number: 42, version: 1, headSha: "5b81d0c3e9a47f126bd8c0e5a1f34d97c2b6e810", draft: false, state: "open", baseBranch: "main", ci: "passing", ciBasis: "required", checksEverSeen: true, failingChecks: [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-11-21", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-11-21T19:38:00.000Z", ...patch }];
it("failedSections reads only served failures: a failing tracked check, or a current failed proof item", () => {
 const clean = readTask(coreTask(AT_MERGE));
 expect([...failedSections(clean)]).toEqual([]);
 expect([...failedSections(clean, PROOF.items)]).toEqual(["proof"]);
 expect([...failedSections(clean, [{ verdict: "fail", stale: true }, { verdict: "unknown", stale: false }, { verdict: "pass", stale: false }])]).toEqual([]);
 expect([...failedSections(readTask(coreTask({ ...AT_MERGE, mergeTracking: tracking({ ci: "failing" }) })))]).toEqual(["proof"]);
 expect([...failedSections(readTask(coreTask({ ...AT_MERGE, mergeTracking: tracking({ failingChecks: ["Refund idempotency"] }) })))]).toEqual(["proof"]);
 expect([...failedSections(readTask(coreTask({ ...AT_MERGE, mergeTracking: tracking({ ci: "failing", state: "merged" }) })))]).toEqual([]);
 expect([...failedSections(readTask(coreTask({ ...AT_MERGE, mergeTracking: tracking({ ci: "pending" }) })))]).toEqual([]);
});
it("a failure is not a finish: the stage says Proof is past, a served failure makes it need attention, and only clean sections are counted", () => {
 const task = readTask(coreTask(AT_MERGE)), failed = failedSections(task, PROOF.items);
 expect(sectionState(task, "proof")).toBe("done");
 expect(sectionState(task, "proof", failed)).toBe("attention");
 expect(finishedSections(task, failed).map(entry => entry.step)).toEqual(["request", "spec", "build"]);
 expect(finishedSections(task).map(entry => entry.step)).toEqual(["request", "spec", "build", "proof"]);
 // The current section stays current, a not-yet-reached section stays unconfirmed, whatever failed.
 const running = readTask(coreTask({ workflow: { ...workspaceWorkflow(), stage: "VERIFY", state: "RUNNING" } }));
 expect(sectionState(running, "proof", failed)).toBe("current");
 expect(sectionState(running, "pull_request", new Set(["pull_request"]))).toBe("todo");
});
it("the Work list projection and the reader carry a served failing check", () => {
 const task = coreTask({ ...AT_MERGE, mergeTracking: tracking({ ci: "failing" }) });
 expect(readTask(workTask(task))?.failedChecks).toBe(true);
 expect(readTask(task)?.failedChecks).toBe(true);
 expect(readTask(workTask(coreTask({ ...AT_MERGE, mergeTracking: tracking({}) })))?.failedChecks).toBeUndefined();
 expect(readTask(workTask(coreTask(AT_MERGE)))?.failedChecks).toBeUndefined();
});
it.each([21, 32])("the full bounded tracking array preserves a failure at entry %i", count => {
 const entries = Array.from({ length: count }, (_, index) => tracking({ number: index + 1, ...(index === count - 1 ? { ci: "failing", failingChecks: ["Refund idempotency"] } : {}) })[0]!);
 const candidate = createCandidateManifest([{ repositoryId: "acme/payments", commitSha: "a".repeat(40), treeSha: "b".repeat(40) }]);
 const recordedAt = "2026-11-21T19:38:00.000Z";
 const task = DeveloperTaskViewSchema.parse(coreTask({ ...AT_MERGE, mergeTracking: entries, workflow: {
  ...AT_MERGE.workflow, candidate,
  verification: { candidateDigest: candidate.digest, producer: "scripted", environmentId: "test", recordedAt, results: [{ checkId: "unit", status: "PASS" }] },
  reviews: ["CRITIC", "SECURITY"].map(role => ({ operationId: taskFixture().taskId, candidateDigest: candidate.digest, role, provider: "scripted", version: "1", status: "PASS", findings: [], readOnly: true, recordedAt })),
  pullRequests: entries.map(entry => ({ repositoryId: entry.repositoryId, number: entry.number, url: "https://github.com/acme/payments/pull/" + String(entry.number), candidateDigest: candidate.digest, required: true, state: "OPEN" })),
 } }));
 const full = readTask(task), listed = readTask(workTask(task));
 expect(full?.failedChecks).toBe(true);
 expect(listed?.failedChecks).toBe(true);
 expect([...failedSections(listed)]).toEqual(["proof"]);
 expect(sectionState(listed, "proof", failedSections(listed))).toBe("attention");
 expect(finishedSections(listed, failedSections(listed)).map(entry => entry.step)).toEqual(["request", "spec", "build"]);
 expect(finishedSections(listed, failedSections(listed))).toEqual(finishedSections(full, failedSections(full)));
});
