// Batch C hotfixes + Batch P: the contract words and fields Code now writes must read in the web's own copies (a task that had a test strengthening round, a plan check point with a typed doubt) and in the
// vendored modules the web shims (the tests round's reason words, the registry stop, the merge ask).
import { describe, expect, it } from "vitest";
import {
  FixSourceSchema, PlanCritiqueSchema, TEST_STRENGTHEN_ROUNDS_MAX, WorkflowFixRoundsSchema, workflowFixRoundsBegun, workflowFixRoundsLeft,
} from "@agentx/contracts";
import { WorkflowDoubtedCheckSchema } from "../../packages/contracts/src/task-workflow.js";
import { TestProofControlRunSchema, TestProofSchema } from "@preplabsai/rovara-contracts/test-proof";
import { CHECKING_TESTS_TITLE } from "@preplabsai/rovara-contracts/rovara-check";
import { REASON_WORDS } from "@preplabsai/rovara-contracts/task-words";
import { STOP_TABLE } from "@preplabsai/rovara-contracts/typed-stop-words";

describe("the web reads what Code writes for Batch C and Batch P", () => {
  it("reads a task that had a test strengthening round", () => {
    expect(FixSourceSchema.parse("tests")).toBe("tests");
    expect(WorkflowFixRoundsSchema.parse({ ci: 0, conflict: 0, feedbackAuto: 0, tests: 1 }).tests).toBe(1);
    // A workflow that never had one keeps the shape it always had, and reads as no round used.
    expect(WorkflowFixRoundsSchema.parse({ ci: 1, conflict: 0, feedbackAuto: 0 })).toEqual({ ci: 1, conflict: 0, feedbackAuto: 0 });
    expect(() => WorkflowFixRoundsSchema.parse({ ci: 0, conflict: 0, feedbackAuto: 0, tests: TEST_STRENGTHEN_ROUNDS_MAX + 1 })).toThrow();
    expect(workflowFixRoundsLeft({}, "tests")).toBe(TEST_STRENGTHEN_ROUNDS_MAX);
    expect(workflowFixRoundsLeft({ fixRounds: { ci: 0, conflict: 0, feedbackAuto: 0, tests: 1 } }, "tests")).toBe(0);
    expect(workflowFixRoundsBegun({ fixRounds: { ci: 1, conflict: 0, feedbackAuto: 1, tests: 1 } })).toBe(3);
    expect(REASON_WORDS.fixTests).toMatch(/strengthening a test/u);
  });

  it("reads a typed doubt on a plan check point and on a stored doubted check", () => {
    const model = { provider: "p", modelId: "m", company: "other" };
    const point = { id: "p1", severity: "blocking", text: "x", checkId: "proposed-1", doubt: "cannot_prove", claimIds: ["c1"] };
    expect(PlanCritiqueSchema.safeParse({ verdict: "revise", points: [point, { ...point, id: "p2", doubt: "convention", claimIds: undefined }], model }).success).toBe(true);
    expect(WorkflowDoubtedCheckSchema.parse({ checkId: "proposed-1", label: "l", text: "t", type: "cannot_prove", claimIds: ["c1"] }).type).toBe("cannot_prove");
    expect(WorkflowDoubtedCheckSchema.parse({ checkId: "proposed-1", label: "l", text: "t" }).type).toBeUndefined();
    expect(WorkflowDoubtedCheckSchema.safeParse({ checkId: "proposed-1", label: "l", text: "t", type: "convention" }).success).toBe(false);
  });

  it("reads a proof's control runs and the words for a review still pending, and a registry stop", () => {
    const run = { checkId: "c", command: "check", after: "passed", exitCode: 0, tests: "read", keptPassed: ["a"], keptPassedCount: 1, controlPassedCount: 1, headPassedCount: 1, controlFailed: [], controlFailedCount: 0, regressedCount: 0 };
    expect(TestProofControlRunSchema.safeParse(run).success).toBe(true);
    expect(TestProofSchema).toBeDefined();
    expect(CHECKING_TESTS_TITLE).toBe("Rovara is still checking the tests");
    const row = STOP_TABLE.INSTALL_FAILED;
    expect(row.cause({ registry: "NuGet", host: "api.nuget.org" }, {})).toMatch(/could not reach the NuGet package registry/u);
    expect(row.cause({}, {})).toMatch(/Installing the project's dependencies failed/u);
  });
});
