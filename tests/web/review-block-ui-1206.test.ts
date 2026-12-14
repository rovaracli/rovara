// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "@testing-library/react";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { readProofIndex, readReviewGates } from "../../packages/ui/src/api/work.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { blockedByFindings, FINDINGS } from "./support/review-fixture.js";

afterEach(cleanup);
const ACTIONS = ["findings.accept", "task.send_back", "task.close"];
const ACCEPT_BY = "The task owner or a co-owner on its People list can accept these.";
const GATE = { role: "security" as const, model: "provider-x/model-y", rating: "notes only", line: "Security review by Model Y (not yet rated for security review): findings shown as notes, not blocking. To make it block, choose a model rated for this job." };

/** The task as the page reads it, with keys a newer Code adds put in after the strict fixture parse. */
function fixtureWith(base: ReturnType<typeof blockedByFindings>, edit: (task: Record<string, unknown>, workflow: Record<string, unknown>) => void, you?: Record<string, unknown>) {
 const raw = workspaceFixture({ status: "needs_person", ...(you === undefined ? {} : { you } as never) }, base) as unknown as { body: { task: Record<string, unknown> & { workflow: Record<string, unknown> } } };
 edit(raw.body.task, raw.body.task.workflow);
 return raw;
}
const blockedWords = (extra: Record<string, unknown> = {}) => ({ reason: "The code review found 1 problem that blocks this change: x.", next: "n", actions: ACTIONS, acceptBy: ACCEPT_BY, ...extra });

describe("the readers keep working when Code adds these fields", () => {
 it("an unreadable review-block member is dropped without losing the task or the rest of the block", () => {
  const raw = fixtureWith(blockedByFindings(FINDINGS), task => { task["blocked"] = blockedWords({ findings: "nope", moreFindings: "many", acceptBy: 5 }); });
  const task = workspaceTask(SessionViewReaderSchema.parse(raw))!;
  expect(task).toBeDefined();
  expect(task.blocked).toMatchObject({ actions: ACTIONS });
  expect(task.blocked?.findings).toBeUndefined();
  expect(task.blocked?.moreFindings).toBeUndefined();
  expect(task.blocked?.acceptBy).toBeUndefined();
 });
 it("the proof index keeps the review gates Cloud passes on, and drops a row it cannot read", () => {
  expect(readProofIndex({ items: [], reviewGates: [GATE] }).reviewGates).toEqual([GATE]);
  expect(readReviewGates({ reviewGates: [{ ...GATE, role: "other" }, { role: "code", model: 1 }, "x", null] })).toEqual([]);
  expect(readProofIndex({ items: [] })).not.toHaveProperty("reviewGates");
 });
});
