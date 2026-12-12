// Batch 1204Y: the details redirect's stage names, and the Inbox receipt words.
import { describe, expect, it } from "vitest";
import { stageOfDetailsHash } from "../../packages/ui/src/screens/session/stream/stages.js";
import { nextWords } from "../../packages/ui/src/text/task-words.js";
import { isRealReason } from "../../packages/ui/src/design/DecisionProblems.js";
import { factWords } from "../../packages/ui/src/design/DecisionCard.js";

describe("an older ?view=details link", () => {
 it("names the stage the old tab named", () => {
  expect(["#plan", "#design", "#tests", "#changes", "#pull-request", "#step-2-plan", "#pipeline", "", "#nonsense"].map(stageOfDetailsHash)).toEqual(["plan", "design", "checks", "changes", "pull-request", "plan", undefined, undefined, undefined]);
 });
});

describe("the fixes sent back on the first review", () => {
 it("the build time is said once in the Next line", () => {
  expect(nextWords("Builds in 12 to 25 minutes, about $1.20 to $3.10, 12 to 25 minutes, and opens a pull request.")).toBe("Builds in 12 to 25 minutes, about $1.20 to $3.10, and opens a pull request.");
  expect(nextWords("Builds in about 25 minutes, about $2.10, then opens a pull request.")).toBe("Builds in about 25 minutes, about $2.10, then opens a pull request.");
  expect(nextWords("Builds in 20 to 45 minutes, This plan: about $1.20 to $2.80, and opens a pull request")).toBe("Builds in 20 to 45 minutes, about $1.20 to $2.80, and opens a pull request");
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
