import { describe, expect, it } from "vitest";
import { APP_ROUTES, DEV_ROUTES } from "@preplabsai/rovara-contracts/code-api";
import { PlanCritiqueSchema } from "../../packages/contracts/src/rovara-code.js";
import { VerificationResultsSchema, WorkflowCheckPolicySchema, WorkflowDecisionRecordSchema } from "../../packages/contracts/src/task-workflow.js";

// Code #1939 (C-CHECKS, merged to mainline d19073047): what the task read carries about doubted and disputed checks, and what the plan card's approve does and does not take. Cloud reads every new field as optional,
// so an older Code that sends none still renders; the shapes below are the ones Code's own schemas (`task-workflow.ts`, `task-workflow-node.ts`, `rovara-code.ts`) hold.
const COMMAND = { cwd: "workspace/payments", executable: "git", args: ["diff", "--quiet"], timeoutSeconds: 60 };
const check = (id: string) => ({ id, label: "Only the planned files changed " + id, command: COMMAND });
const POLICY = { required: [], optional: [], selectedOptionalIds: [], proposed: [check("proposed-1"), check("proposed-2")] };
const DOUBT = { checkId: "proposed-2", label: "Only the planned files changed", text: "It would pass even if the handler were wrong.", claimId: "1.1" };
const DIGEST = "a".repeat(64);

describe("the doubted and disputed checks on the task read", () => {
  it("reads checkPolicy.doubted, disputed and trustedDoubtedIds, and still reads a policy that has none", () => {
    expect(WorkflowCheckPolicySchema.parse(POLICY)).toMatchObject({ proposed: [{ id: "proposed-1" }, { id: "proposed-2" }] });
    const sent = WorkflowCheckPolicySchema.parse({ ...POLICY, doubted: [DOUBT], disputed: [{ checkId: "proposed-1", reason: "It also fails on the file the task adds." }], trustedDoubtedIds: ["proposed-2"] });
    expect(sent.doubted).toEqual([DOUBT]);
    expect(sent.disputed).toEqual([{ checkId: "proposed-1", reason: "It also fails on the file the task adds." }]);
    expect(sent.trustedDoubtedIds).toEqual(["proposed-2"]);
  });
  it("keeps Code's own rules: a doubted, disputed or trusted check is one of the plan's, listed once, and only a doubted check is trusted", () => {
    expect(WorkflowCheckPolicySchema.safeParse({ ...POLICY, doubted: [{ ...DOUBT, checkId: "proposed-9" }] }).success).toBe(false);
    expect(WorkflowCheckPolicySchema.safeParse({ ...POLICY, doubted: [DOUBT, DOUBT] }).success).toBe(false);
    expect(WorkflowCheckPolicySchema.safeParse({ ...POLICY, disputed: [{ checkId: "proposed-9", reason: "x" }] }).success).toBe(false);
    expect(WorkflowCheckPolicySchema.safeParse({ ...POLICY, doubted: [DOUBT], trustedDoubtedIds: ["proposed-1"] }).success).toBe(false);
  });
  it("reads a failed check's outputTail, a critique point's checkId and a decision's trustedCheckIds", () => {
    const verification = { candidateDigest: DIGEST, producer: "worker", environmentId: "env-1", recordedAt: "2026-12-07T10:00:00.000Z" };
    expect(VerificationResultsSchema.parse({ ...verification, results: [{ checkId: "proposed-1", status: "FAILED", outputTail: "AssertionError: expected 404 to be 401" }] }).results[0]).toMatchObject({ outputTail: "AssertionError: expected 404 to be 401" });
    expect(VerificationResultsSchema.parse({ ...verification, results: [{ checkId: "proposed-1", status: "FAILED" }] }).results[0]!.outputTail).toBeUndefined();
    const model = { company: "anthropic", provider: "anthropic", modelId: "claude-opus" };
    const critique = (point: Record<string, unknown>) => PlanCritiqueSchema.safeParse({ verdict: "revise", points: [{ id: "p1", severity: "blocking", text: "No rollback.", ...point }], model });
    const withCheck = critique({ checkId: "proposed-2" });
    expect(withCheck.success ? true : JSON.stringify(withCheck.error.issues)).toBe(true);
    expect(critique({}).success).toBe(true);
    const decision = { requestId: "11111111-1111-4111-8111-111111111111", workflowRevision: 3, decision: "APPROVE", actorId: "b".repeat(64), actorRole: "TASK_OWNER", reason: "ok", at: "2026-12-07T10:00:00.000Z" };
    expect(WorkflowDecisionRecordSchema.parse({ ...decision, trustedCheckIds: ["proposed-2"] }).trustedCheckIds).toEqual(["proposed-2"]);
    expect(WorkflowDecisionRecordSchema.parse(decision).trustedCheckIds).toBeUndefined();
  });
});

// "Every button maps to a Code route": the routes the cards press, against Code's own route table.
describe("the routes the check cards and the plan card press exist in Code's route table", () => {
  const rows = [...DEV_ROUTES, ...APP_ROUTES].map((route) => `${route.method} ${route.path}`);
  it.each([
    ["Continue without this check (retry with the kept checks)", "POST /v1/dev/tasks/{taskId}/workflow/retry"],
    ["Send back with a note", "POST /v1/dev/tasks/{taskId}/workflow/send-back"],
    ["Approve a plan", "POST /v1/app/decisions/{kind}/{subject}/approve"],
    ["Request changes on a plan", "POST /v1/app/decisions/{kind}/{subject}/request-changes"],
  ])("%s", (_button, row) => { expect(rows).toContain(row); });
});
