// @vitest-environment jsdom
// The 12-11 evening beta walk's Cloud fixes, one check each: one list of step names (W1211-08/26), one name for a task before its first step (W1211-06), no stage code in the plan panel (W1211-07),
// the peek's full stop (W1211-05), the whole limit sentence (W1211-36), the true starting-limit sentence and a plain default estimate (W1211-04/28), Ask for changes (W1211-13), the receipt that ends once
// the build moved on (W1211-18), requirement words at every depth with Code's reason (W1211-21/35), Not changing checks apart from proof, and the proof beside "Ready to merge" (W1211-23).
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { DECISION_LABELS } from "@agentx/contracts/web";
import { STAGE_LABEL, FULL_STAGES, QUICK_STAGES } from "../../packages/ui/src/screens/session/stream/stages.js";
import { RAIL_PANELS } from "../../packages/ui/src/screens/session/stream/SessionRail.js";
import { FULL_STEP_NAMES, STEP_NAMES } from "../../packages/ui/src/text/step-names.js";
import { GETTING_READY_WORDS } from "../../packages/ui/src/text/machine-start.js";
import { statusChipLabel } from "../../packages/ui/src/design/StatusChip.js";
import { SETUP_TITLE } from "../../packages/ui/src/screens/session/TaskSetupOverlay.js";
import { stepWords, stageDoingWords } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { failedTaskWords } from "../../packages/ui/src/screens/work/work-read-cards.js";
import { limitIfApprovedLine } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import { receiptCurrent } from "../../packages/ui/src/api/decision-settle.js";
import { isNotChangingCheck, requirementRows, requirementResultWords } from "../../packages/ui/src/api/work.js";
import { readProofRequirements } from "../../packages/ui/src/api/work-read.js";
import { MergeProof } from "../../packages/ui/src/screens/task-view/parts.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

it("W1211-08/26: the task page's steps are the one list (Plan, Build, Check, Review; Requirements and Design first on Full), never Changes", () => {
 expect(QUICK_STAGES.map(id => STAGE_LABEL[id])).toEqual([...STEP_NAMES]);
 expect(FULL_STAGES.map(id => STAGE_LABEL[id])).toEqual([...FULL_STEP_NAMES]);
 expect(RAIL_PANELS.filter(panel => (FULL_STAGES as readonly string[]).includes(panel.id)).map(panel => panel.label)).toEqual([...FULL_STEP_NAMES]);
 expect(Object.values(STAGE_LABEL)).not.toContain("Changes");
});

it("W1211-06: a task before its first step has one name everywhere: the chip, the setup banner and the activity's prepare step", () => {
 expect(statusChipLabel("setting_up")).toBe(GETTING_READY_WORDS);
 expect(SETUP_TITLE).toBe(GETTING_READY_WORDS);
 expect(stepWords("prepare")).toBe(GETTING_READY_WORDS);
});

it("W1211-07: the plan panel says what Rovara is doing, never the stage's code", () => {
 expect(stageDoingWords("understand")).toBe("Rovara is understanding the request.");
 expect(stageDoingWords("PLAN")).toBe("Rovara is writing the plan.");
});

it("W1211-05: the peek's reason always ends its sentence before 'Open the task'", () => {
 const row = { group: "you", tone: "bad", need: "Stopped", task: { status: "FAILED", taskId: "t", hasThread: false, workflow: { stage: "VERIFY", blockReason: "The check npm test did not pass" } } } as never;
 expect(failedTaskWords(row)?.reason).toBe("The check npm test did not pass.");
});

it("W1211-36: the limit line is one whole sentence", () => {
 expect(limitIfApprovedLine("$10.00")).toBe("Limit if you approve: $10.00.");
});

it("W1211-13: the change button says Ask for changes", () => {
 expect(DECISION_LABELS.requestChanges).toBe("Ask for changes");
});

it("W1211-18: an approved plan's receipt ends once the build has moved on to the pull request", () => {
 const receipt = { decision: { card: { kind: "approve_plan" } } } as never;
 expect(receiptCurrent(receipt, "IMPLEMENT")).toBe(true);
 expect(receiptCurrent(receipt, "WAIT_FOR_MERGE")).toBe(false);
 expect(receiptCurrent({ decision: { card: { kind: "approve_requirements" } } } as never, "PLAN")).toBe(true);
});

it("W1211-21/35: a requirement row uses Code's title, else the nearest line above it, and Code's reason for not proven", () => {
 const requirements = readProofRequirements({ requirements: { total: 3, proven: 0, results: [{ id: "1.1.1", result: "passed" }, { id: "2", result: "passed", title: "A test covers /health", reason: "The test also passes on the original code." }, { id: "9", result: "not_tested" }] } })!;
 const plan = [{ id: "1", title: "A /health route", criteria: [{ id: "1.1", when: "", then: "It answers 200 with no database.", taskIds: [] }] }];
 const rows = requirementRows(requirements, plan, []);
 expect(rows.map(row => row.text)).toEqual(["It answers 200 with no database.", "A test covers /health", "Requirement 9"]);
 expect(requirementResultWords(requirements.results[1]!).why).toBe("The test also passes on the original code.");
});

it("Not changing checks (nc* criteria) are regression guards, never proof", () => {
 expect(isNotChangingCheck({ criterionIds: ["nc1", "nc2"] })).toBe(true);
 expect(isNotChangingCheck({ criterionIds: ["1.1", "nc1"] })).toBe(false);
 expect(isNotChangingCheck({ criterionIds: [] })).toBe(false);
});

it("W1211-23: the merge card shows the proof summary and each requirement that is not proven, with its reason", () => {
 const approval = { couldNotCheck: 0, failed: 0, fields: [], summary: { counts: { total: 4, proven: 1, notProven: 3, couldNotCheck: 0, failed: 0 }, changed: "1 file, +4 -0", safe: "3 requirements are not proven; read them before you merge.", tone: "check" }, notProven: [{ id: "1.2", text: "README ends with the test line", state: "not_proven", reason: "The check also passes on the original code" }] } as never;
 renderUi(h(MantineDesktopArea, { children: h(MergeProof, { approval }) }));
 const box = screen.getByTestId("merge-proof");
 expect(box.textContent).toContain("Proven 1 of 4 · Not proven 3");
 expect(box.textContent).toContain("3 requirements are not proven; read them before you merge.");
 expect(screen.getByTestId("merge-not-proven").textContent).toBe("1.2 README ends with the test line: Not proven. The check also passes on the original code.");
});
