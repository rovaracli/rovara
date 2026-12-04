// @vitest-environment jsdom
// G1204-60: a blocked task's reason has no "candidate checks" jargon, old stored wording included. G1204-61: the activity names no engine block ("agentx-plan") in the agent's words,
// and says the plan step's retry lines once, not again for every step.
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import type { ActivityEvent, ActivityOperation, SessionActivityItem } from "@agentx/contracts/web";
import { rovaraWords } from "../../packages/ui/src/text/rovara-words.js";
import { taskWords } from "../../packages/ui/src/text/task-words.js";
import { messageParts, plainAgentWords, plainNote, withoutRepeatedPlanNotes } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { StreamActivityItem, StreamMetaGroup } from "../../packages/ui/src/screens/session/stream/StreamActivity.js";
import { ActivityPanel } from "../../packages/ui/src/screens/session/ActivityPanel.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { fakeHost } from "./support/fake-host.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { h } from "./support/h.js";
import { renderUi } from "./support/render.js";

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

it("says each plan-retry line once, however many steps repeat it, and keeps a line that differs", () => {
  const other = "The plan could not be used: the plan cites code that does not match the files. The agent is asked to write it again, once.";
  const items = [note(1, "op-1", ASKED), note(2, "op-1", GAVE_UP), note(1, "op-2", ASKED), note(2, "op-2", GAVE_UP), note(3, "op-2", other), note(4, "op-2", "Rovara tried the proposed checks on the code as the task started.")];
  expect(withoutRepeatedPlanNotes(items).map(item => (item.kind === "note" ? item.text : ""))).toEqual([ASKED, GAVE_UP, other, "Rovara tried the proposed checks on the code as the task started."]);
  // The older wording of the same line is the same line.
  const older = [note(1, "op-1", "The plan could not be read; the agent is asked to answer again."), note(1, "op-2", "The plan could not be read; the agent is asked to answer again.")];
  expect(withoutRepeatedPlanNotes(older)).toHaveLength(1);
  expect(plainNote(ASKED)).toBe(ASKED);
});

it("takes the engine's block name out of the agent's own words, and out of Rovara's instructions to it", () => {
  const said = "I will return the complete answer again, ending with the agentx-plan block, and fix the `agentx-plan` fenced block.";
  expect(plainAgentWords(said)).toBe("I will return the complete answer again, ending with the plan, and fix the plan.");
  expect(plainAgentWords("Your answer has no agentx-plan block. AgentX will read it.")).toBe("Your answer has no plan. Rovara will read it.");
  const parts = messageParts(`${said}\n\n\`\`\`agentx-plan\n{\n "claims": []\n}\n\`\`\`\n\nDone with the agentx-plan block.`);
  expect(parts.map(part => part.kind)).toEqual(["prose", "folded", "prose"]);
  for (const part of parts.filter(candidate => candidate.kind === "prose")) expect(part.text).not.toMatch(/agentx/iu);
});

it("draws no agentx name in the stream's message or its behind-the-scenes group", () => {
  const message: SessionActivityItem = { kind: "message", role: "assistant", operationId: "op-1", sequence: 3, at: AT, text: "Fixing it now and ending with the agentx-plan block." };
  renderUi(h("ul", {}, h(StreamActivityItem, { item: message })));
  expect(screen.getByText("Fixing it now and ending with the plan.")).toBeTruthy();
  const meta = { kind: "message" as const, role: "user" as const, operationId: "op-1", sequence: 4, at: AT, text: "Return the complete answer again, ending with the agentx-plan block." };
  renderUi(h(MantineProvider, {}, h("ul", {}, h(StreamMetaGroup, { items: [meta, { ...meta, sequence: 5 }] }))));
  expect(document.body.textContent).not.toMatch(/agentx-plan/u);
});

it("the activity panel says the plan's retry lines once when two steps both said them", async () => {
  const ops: ActivityOperation[] = [{ operationId: "op-1", kind: "plan", status: "SUCCEEDED", createdAt: AT }, { operationId: "op-2", kind: "plan_revision", status: "SUCCEEDED", createdAt: AT }];
  const progress = (operationId: string, sequence: number, message: string): ActivityEvent => ({ operationId, sequence, type: "progress", timestamp: AT, payload: { message } });
  const events = [progress("op-1", 1, ASKED), progress("op-1", 2, GAVE_UP), progress("op-2", 1, ASKED), progress("op-2", 2, GAVE_UP)];
  const f = fakeHost(async () => ({ status: 200, body: { operations: ops, events, cursor: "c1", active: false } }));
  renderUi(h(AppHostProvider, { host: f.host, children: h(ActivityPanel, { id: SESSION_FIXTURE_ID }) }));
  const log = await screen.findByTestId("activity-log");
  await screen.findAllByText(ASKED);
  expect(screen.getAllByText(ASKED)).toHaveLength(1);
  expect(screen.getAllByText(GAVE_UP)).toHaveLength(1);
  expect(log.textContent).not.toMatch(/agentx/iu);
});
