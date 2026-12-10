// TE-H1: the task's `evidence` (the before and after pictures among it) reaches the page exactly as Code sent it. The session read builds the body from Code's task with a spread; nothing may strip or rewrite it.
import { describe, expect, it } from "vitest";
import { sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import type { WorkSession } from "../../packages/cloud-server/src/work-sessions.js";

const TASK = "44444444-4444-4444-8444-444444444444";
const record = { sessionId: "ses_aaaaaaaaaaaaaaaaaaaa", taskId: TASK, project: "web", startedBy: { developerId: "a".repeat(64), name: "Ada" }, owner: { developerId: "a".repeat(64), name: "Ada" }, createdAt: "2026-12-10T10:00:00.000Z", revision: 1 } as WorkSession;
const evidence = {
  schemaVersion: 1, candidateDigest: "c".repeat(64), environment: { tier: "sandbox", envRevision: 1, services: [], dependencies: [], data: "synthetic", accounts: [] }, checks: [], selection: { method: "full", selected: 0, total: 0 }, api: [],
  browser: [{ scenarioId: "/pricing", strip: { before: [{ kind: "jpeg", sha256: "1".repeat(64), bytes: 10, retentionClass: "evidence-std", state: "available", href: `/v1/app/tasks/${TASK}/evidence/${"1".repeat(64)}` }], after: [{ kind: "jpeg", sha256: "2".repeat(64), bytes: 10, retentionClass: "evidence-std", state: "available", href: `/v1/app/tasks/${TASK}/evidence/${"2".repeat(64)}` }] } }],
  notTested: [],
};
const task = { taskId: TASK, title: "t", project: "web", status: "SUCCEEDED", updatedAt: "2026-12-10T11:00:00.000Z", createdAt: "2026-12-10T10:00:00.000Z", evidence } as unknown as CodeTask;

describe("the session read carries the task's evidence untouched", () => {
  it.each([["the owner", "a".repeat(64), "member"], ["another member", "b".repeat(64), "member"], ["a company admin", "c".repeat(64), "admin"]])("%s", (_name, developerId, companyRole) => {
    const view = sessionView(record, task, { developerId, companyRole }, "https://cloud.example.test");
    expect(view.body.kind).toBe("task");
    expect((view.body as { task: Record<string, unknown> }).task["evidence"]).toEqual(evidence);
  });
});
