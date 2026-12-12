// @vitest-environment jsdom
// G1204-60: a blocked task's reason has no "candidate checks" jargon, old stored wording included. G1204-61: the activity names no engine block ("agentx-plan") in the agent's words,
// and says the plan step's retry lines once, not again for every step.
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import type { ActivityEvent, ActivityOperation, SessionActivityItem } from "@agentx/contracts/web";
import { rovaraWords } from "../../packages/ui/src/text/rovara-words.js";
import { taskWords } from "../../packages/ui/src/text/task-words.js";
import { messageParts, plainAgentWords, stepWords, plainNote, withoutRepeatedPlanNotes, withRepeatedStepsNamed } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { onlyActivity, renderActivity } from "./support/live-activity.js";
import { fakeHost } from "./support/fake-host.js";

const AT = "2026-12-04T10:00:00.000Z";
const NEW_WORDS = "Some checks failed or couldn't be run.";

it("shows the plain checks reason for every wording Code has stored, and leaves a longer text alone", () => {
  for (const stored of ["The candidate checks failed or have unknown results.", "The candidate checks failed or have unknown results", "candidate checks failed or have unknown results", NEW_WORDS]) {
    expect(taskWords(stored, true), stored).toBe(NEW_WORDS);
    expect(taskWords(stored, false), stored).toBe(NEW_WORDS);
  }
  expect(NEW_WORDS.toLowerCase()).not.toContain("candidate");
  expect(rovaraWords("The candidate checks failed or have unknown results: lint")).toBe("The candidate checks failed or have unknown results: lint");
});

const note = (sequence: number, operationId: string, text: string): SessionActivityItem => ({ kind: "note", operationId, sequence, at: AT, text });
const ASKED = "The plan could not be used: its answer did not match the required format. The agent is asked to write it again, once.";
const GAVE_UP = "The plan still could not be used: its answer did not match the required format. The agent is not asked again in this step.";

it("says a plan-retry line once per step, and never hides a line of another step, a different line or a later attempt", () => {
  const other = "The plan could not be used: the plan cites code that does not match the files. The agent is asked to write it again, once.";
  const same = (items: SessionActivityItem[]) => withoutRepeatedPlanNotes(items).map(item => (item.kind === "note" ? `${item.operationId}:${item.text}` : ""));
  // The same step saying the very same line again says nothing new.
  expect(same([note(1, "op-1", ASKED), note(2, "op-1", ASKED), note(3, "op-1", GAVE_UP)])).toEqual([`op-1:${ASKED}`, `op-1:${GAVE_UP}`]);
  // Two different steps each made their own retry: both are said, as are a different reason and an unrelated note between them.
  const items = [note(1, "op-1", ASKED), note(2, "op-1", GAVE_UP), note(1, "op-2", ASKED), note(2, "op-2", GAVE_UP), note(3, "op-2", other), note(4, "op-2", "Rovara tried the proposed checks on the code as the task started.")];
  expect(same(items)).toEqual(items.map(item => (item.kind === "note" ? `${item.operationId}:${item.text}` : "")));
  // The older wording of the same line is the same line, within one step only.
  const older = "The plan could not be read; the agent is asked to answer again.";
  expect(withoutRepeatedPlanNotes([note(1, "op-1", older), note(2, "op-1", older), note(1, "op-2", older)])).toHaveLength(2);
  expect(plainNote(ASKED)).toBe(ASKED);
});

it("a step that ran a second time reads 'again', and one run of each step is left as it was", () => {
  const step = (operationId: string, label: string, name?: string): SessionActivityItem => ({ kind: "step", operationId, sequence: 0, at: AT, label, ...(name === undefined ? {} : { name }), status: "succeeded" });
  const named = (items: SessionActivityItem[]) => withRepeatedStepsNamed(items).map(item => (item.kind === "step" ? stepWords(item.label, item.name) : ""));
  const run = [step("a", "prepare", "Getting the project ready"), step("b", "task", "Writing the plan"), step("c", "prepare", "Getting the project ready"), step("d", "task", "Writing the plan"), step("e", "task", "Writing the plan")];
  expect(named(run)).toEqual(["Getting the project ready", "Writing the plan", "Getting the project ready again", "Writing the plan again", "Writing the plan again"]);
  // Two different steps that share a name are not a repeat, and a step Code gave no name is left as it is.
  expect(named([step("a", "plan_critic"), step("b", "plan_critic")])).toEqual(["Checking the plan", "Checking the plan"]);
  expect(named([step("a", "code_review", "Reviewing the change"), step("b", "security_review", "Reviewing the change")])).toEqual(["Reviewing the change", "Reviewing the change"]);
});

it("takes the engine's block name out of the agent's own words, and out of Rovara's instructions to it", () => {
  const said = "I will return the complete answer again, ending with the agentx-plan block, and fix the `agentx-plan` fenced block.";
  expect(plainAgentWords(said)).toBe("I will return the complete answer again, ending with the plan, and fix the plan.");
  expect(plainAgentWords("Your answer has no agentx-plan block. AgentX will read it.")).toBe("Your answer has no plan. Rovara will read it.");
  const parts = messageParts(`${said}\n\n\`\`\`agentx-plan\n{\n "claims": []\n}\n\`\`\`\n\nDone with the agentx-plan block.`);
  expect(parts.map(part => part.kind)).toEqual(["prose", "folded", "prose"]);
  for (const part of parts.filter(candidate => candidate.kind === "prose")) expect(part.text).not.toMatch(/agentx/iu);
});

it("leaves fenced code, paths, addresses and package names alone when it rewords the agent's words", () => {
  const fenced = "```agentx-plan\n{\"name\": \"agentx-plan\"}\n```";
  expect(plainAgentWords(`Here it is:\n${fenced}\nAgentX wrote the agentx-plan block.`)).toBe(`Here it is:\n${fenced}\nRovara wrote the plan.`);
  const short = "```agentx-plan\n{}```";
  expect(plainAgentWords(short)).toBe(short);
  for (const keep of ["see packages/agentx-cli/src", "https://example.com/org/agentx-tools", "npm i @org/agentx-sdk", "agentx-broker.json", "my-agentx-plan"]) expect(plainAgentWords(keep), keep).toBe(keep);
  expect(plainAgentWords("It ends with `agentx-plan`.")).toBe("It ends with plan.");
});

it("the activity panel says a step's repeated retry line once and keeps each step's own", async () => {
  const ops: ActivityOperation[] = [{ operationId: "op-1", kind: "plan", status: "SUCCEEDED", createdAt: AT }, { operationId: "op-2", kind: "plan_revision", status: "SUCCEEDED", createdAt: AT }];
  const progress = (operationId: string, sequence: number, message: string): ActivityEvent => ({ operationId, sequence, type: "progress", timestamp: AT, payload: { message } });
  const events = [progress("op-1", 1, ASKED), progress("op-1", 2, ASKED), progress("op-1", 3, GAVE_UP), progress("op-2", 1, ASKED), progress("op-2", 2, GAVE_UP)];
  const f = fakeHost(onlyActivity(async () => ({ status: 200, body: { operations: ops, events, cursor: "c1", active: false } })));
  renderActivity(f.host);
  const log = await screen.findByTestId("activity-log");
  await screen.findAllByText(ASKED);
  expect(screen.getAllByText(ASKED)).toHaveLength(2);
  expect(screen.getAllByText(GAVE_UP)).toHaveLength(2);
  expect(log.textContent).not.toMatch(/agentx/iu);
});
