// Batch 1204Y: the stage row's marks and default stage, the details redirect's stage names, and the Inbox receipt words.
import { describe, expect, it } from "vitest";
import { defaultStage, stageOfDetailsHash, stageStates, stagesOf, FULL_STAGES, QUICK_STAGES, type StageFacts } from "../../packages/ui/src/screens/session/stream/stages.js";
import { nextWords } from "../../packages/ui/src/text/task-words.js";
import { isRealReason } from "../../packages/ui/src/design/DecisionProblems.js";
import { factWords } from "../../packages/ui/src/design/DecisionCard.js";
import { receiptOf, type AttentionItem } from "../../packages/ui/src/screens/inbox/InboxAttention.js";

const art = (...types: string[]) => types.map(type => ({ type }));
const full = (workflow: NonNullable<StageFacts["workflow"]>, extra: Partial<StageFacts> = {}): StageFacts => ({ workflow: { path: "FULL", ...workflow }, approved: {}, ...extra });
const marks = (facts: StageFacts) => { const stages = stagesOf(facts.workflow);return Object.fromEntries(stages.map(id => [id, stageStates(facts, stages)[id]])); };

describe("the stage row", () => {
 it("a Full task has six stages and a Quick one four", () => {
  expect(stagesOf({ path: "FULL" })).toEqual(FULL_STAGES);
  expect(stagesOf({ path: "QUICK", artifacts: art("plan") })).toEqual(QUICK_STAGES);
  expect(stagesOf(undefined)).toEqual(QUICK_STAGES);
  // A task that holds requirements or a design is Full whatever its path says.
  expect(stagesOf({ path: "QUICK", artifacts: art("requirements") })).toEqual(FULL_STAGES);
 });
 it("a Full task waiting on its requirements: they need you, the rest wait", () => {
  const facts = full({ stage: "UNDERSTAND", state: "WAITING", artifacts: art("requirements") }, { card: { kind: "approve_requirements" }, approved: { requirements: false } });
  expect(marks(facts)).toEqual({ requirements: "need", design: "todo", plan: "todo", changes: "todo", checks: "todo", "pull-request": "todo" });
  expect(defaultStage(FULL_STAGES, stageStates(facts, FULL_STAGES))).toBe("requirements");
 });
 it("a waiting task shows its earlier documents approved and the current one not yet approved", () => {
  const facts = full({ stage: "PLAN_REVIEW", state: "WAITING", artifacts: art("requirements", "design", "plan") }, { card: { kind: "approve_plan" }, approved: { requirements: true, design: true, plan: false } });
  expect(marks(facts)).toMatchObject({ requirements: "done", design: "done", plan: "need", changes: "todo" });
  expect(defaultStage(FULL_STAGES, stageStates(facts, FULL_STAGES))).toBe("plan");
 });
 it("a pair card with two tabs names the first tab still open", () => {
  const facts = full({ stage: "PLAN_REVIEW", state: "WAITING", artifacts: art("requirements", "design") }, { card: { kind: "approve_requirements", openTabs: ["design"] }, approved: { requirements: true, design: false } });
  expect(marks(facts)).toMatchObject({ requirements: "done", design: "need" });
 });
 it("building: the documents are done, Changes is in progress, the rest wait", () => {
  const facts = full({ stage: "IMPLEMENT", state: "RUNNING", artifacts: art("requirements", "design", "plan") });
  expect(marks(facts)).toEqual({ requirements: "done", design: "done", plan: "done", changes: "working", checks: "todo", "pull-request": "todo" });
  expect(defaultStage(FULL_STAGES, stageStates(facts, FULL_STAGES))).toBe("changes");
 });
 it("proof runs, then the pull request needs the person and the page opens on it", () => {
  const verifying = full({ stage: "VERIFY", state: "RUNNING" });
  expect(marks(verifying)).toMatchObject({ changes: "done", checks: "working", "pull-request": "todo" });
  const ready = full({ stage: "WAIT_FOR_MERGE", state: "WAITING" }, { card: { kind: "merge" } });
  expect(marks(ready)).toMatchObject({ changes: "done", checks: "done", "pull-request": "need" });
  expect(defaultStage(FULL_STAGES, stageStates(ready, FULL_STAGES))).toBe("pull-request");
 });
 it("a blocked build is marked stopped; a merged task is done everywhere and opens on the pull request", () => {
  expect(marks(full({ stage: "IMPLEMENT", state: "BLOCKED" }))).toMatchObject({ changes: "failed" });
  const merged = full({ stage: "MERGED", state: "COMPLETE" });
  expect(Object.values(marks(merged))).toEqual(Array(6).fill("done"));
  expect(defaultStage(FULL_STAGES, stageStates(merged, FULL_STAGES))).toBe("pull-request");
 });
 it("a Quick task has four stages, and its plan waits on the one approval", () => {
  const facts: StageFacts = { workflow: { path: "QUICK", stage: "PLAN_REVIEW", state: "WAITING", artifacts: art("plan") }, card: { kind: "approve_plan" }, approved: { plan: false } };
  expect(marks(facts)).toEqual({ plan: "need", changes: "todo", checks: "todo", "pull-request": "todo" });
 });
 it("a task with no workflow marks nothing and opens on its first stage", () => {
  const facts: StageFacts = { workflow: undefined, approved: {} };
  expect(Object.values(marks(facts))).toEqual(Array(4).fill("todo"));
  expect(defaultStage(QUICK_STAGES, stageStates(facts, QUICK_STAGES))).toBe("plan");
 });
});

describe("an older ?view=details link", () => {
 it("names the stage the old tab named", () => {
  expect(["#plan", "#design", "#tests", "#changes", "#pull-request", "#step-2-plan", "#pipeline", "", "#nonsense"].map(stageOfDetailsHash)).toEqual(["plan", "design", "checks", "changes", "pull-request", "plan", undefined, undefined, undefined]);
 });
});

describe("the Inbox receipt", () => {
 const item = (kind: string): AttentionItem => ({ detail: "", next: undefined, id: "t1", title: "Add a guide", project: "pyweather", status: "Approve the plan", summary: "", at: "", href: "/s/ses_aaaaaaaaaaaaaaaaaaaa",
  work: { decision: { card: { kind, next: { text: "Builds in about 25 minutes, about $3.10" } } } } as unknown as AttentionItem["work"] });
 it("says what the person did and what Rovara does next, in the card's own words", () => {
  expect(receiptOf(item("approve_plan"), "approved")).toMatchObject({ receipt: true, id: "t1", status: "Decided", summary: "You approved the plan just now. Next: Builds in about 25 minutes, about $3.10." });
  expect(receiptOf(item("approve_requirements"), "changes_requested")?.summary).toContain("You asked for changes to the requirements just now.");
 });
 it("makes none for a row with no decision", () => {
  expect(receiptOf({ ...item("approve_plan"), work: undefined }, "approved")).toBeUndefined();
 });
});

describe("the fixes sent back on the first review", () => {
 it("the build time is said once in the Next line", () => {
  expect(nextWords("Builds in 12 to 25 minutes, about $1.20 to $3.10, 12 to 25 minutes, and opens a pull request.")).toBe("Builds in 12 to 25 minutes, about $1.20 to $3.10, and opens a pull request.");
  expect(nextWords("Builds in about 25 minutes, about $2.10, then opens a pull request.")).toBe("Builds in about 25 minutes, about $2.10, then opens a pull request.");
  expect(nextWords("Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request")).toBe("Builds in 20 to 45 minutes, usually about $1.20, up to $2.80, and opens a pull request");
 });
 it("\"The pull request is low risk.\" is the risk, not a reason to look", () => {
  expect(isRealReason("The pull request is low risk.")).toBe(false);
  expect(isRealReason("The plan is low risk")).toBe(false);
  expect(isRealReason("It is a kind of decision that always gets a look first.")).toBe(false);
  expect(isRealReason("It changes the billing webhook.")).toBe(true);
 });
 it("an evidence chip is one short phrase, with no label over a value", () => {
  const chip = (label: string, value: string, state: "good" | "bad" = "good"): Parameters<typeof factWords>[0] => ({ kind: "other", label, value, state });
  expect(factWords(chip("Proof", "4 proven or passed, 0 failed, 0 not tested"))).toBe("Proof 4/4");
  expect(factWords(chip("Proof", "3 proven or passed, 1 failed, 0 not tested", "bad"))).toBe("Proof 3/4 (1 failed) (problem)");
  expect(factWords(chip("Requirements", "4 claims"))).toBe("4 requirements");
  expect(factWords(chip("Files named", "1 file"))).toBe("1 file");
  expect(factWords(chip("CI", "passing"))).toBe("CI passing");
 });
});
