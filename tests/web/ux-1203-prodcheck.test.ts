// @vitest-environment jsdom
// Prod check 1203 UX: the estimate in the owner's "usually about $X, up to $Y" words, one-step Start, stale waiting tasks set apart, claims and cost on approval cards, folded meta labels,
// a neutral tool misuse, "Approved" saying what was approved, and a neutral "no files named yet".
import { expect, it } from "vitest";
import type { SessionActivityItem } from "@agentx/contracts/web";
import { parsePreviewV2 } from "@agentx/contracts/web";
import { startUpTo } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { approvalCostLine, usuallyUpToWords } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import { failedSteps, toolMisuse } from "../../packages/ui/src/screens/session/stream/critic-text.js";
import { ToolCallLine } from "../../packages/ui/src/screens/session/stream/ToolCallLine.js";
import { groupActivity } from "../../packages/ui/src/screens/session/stream/meta-groups.js";
import { claimLines } from "../../packages/ui/src/screens/session/stream/ApprovalContext.js";
import { draftPlanOf } from "../../packages/ui/src/screens/session/stream/RailPanels.js";
import { approvalWords, isBareApproval } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { splitRunningTiles } from "../../packages/ui/src/screens/project/RunningTasksList.js";
import { chipWords } from "../../packages/ui/src/design/DecisionCard.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { quoteFixture } from "./support/start-preview-fixture.js";

type Tool = Extract<SessionActivityItem, { kind: "tool" }>;
const AT = "2026-12-03T10:00:00.000Z";
const tool = (sequence: number, name: string, status: Tool["status"], result?: string, operationId = "op-1"): Tool => ({ kind: "tool", operationId, sequence, at: AT, toolCallId: "c" + String(sequence), name, args: "{}", status, ...(result === undefined ? {} : { result }) });
const given = (sequence: number, operationId: string): SessionActivityItem => ({ kind: "message", role: "user", operationId, sequence, at: AT, text: "Do the work " + String(sequence) });
const technical = (sequence: number, operationId: string): SessionActivityItem => ({ kind: "note", operationId, sequence, at: AT, text: "The base commit was read." });
const step = (operationId: string, status: string, label = "task"): SessionActivityItem => ({ kind: "step", operationId, sequence: 0, at: AT, label, status });

it("P1203-1 tells an estimate as usually about the low end, up to the high end", () => {
 expect(usuallyUpToWords(970_000, 2_960_000)).toBe("usually about $0.97, up to $2.96");
 expect(usuallyUpToWords(3_000_000, 3_000_000)).toBe("about $3.00");
 expect(usuallyUpToWords(4_000_000, 9_851_000)).toBe("usually about $4.00, up to $9.86");
});

it("P1203-2 names the most the chosen path should cost for the Start button", () => {
 const quote = parsePreviewV2(quoteFixture())!;
 expect(startUpTo(quote, "quick")).toBe("$3.00");
 expect(startUpTo(quote, "full")).toBe("$10.00");
});

it("P1203-11 reads a tool misuse as the agent's slip, and keeps it red when the step itself failed", () => {
 expect(toolMisuse("Tool submit_understanding not found")).toBe("unknown_tool");
 expect(toolMisuse("Validation failed for tool find: path is required")).toBe("bad_arguments");
 expect(toolMisuse("tsc exit 2")).toBeUndefined();
 expect(failedSteps([step("op-1", "FAILED"), step("op-2", "SUCCEEDED")])).toEqual(new Set(["op-1"]));
 const draw = (item: Tool, stepFailed: boolean) => h(MantineDesktopArea, { children: h(ToolCallLine, { item, stepFailed }) });
 const grey = renderUi(draw(tool(1, "submit_understanding", "failed", "Tool submit_understanding not found"), false));
 expect(document.body.textContent).toContain("The agent tried a tool that isn't available here.");
 expect(document.body.textContent).not.toContain("Failed");
 grey.unmount();
 renderUi(draw(tool(2, "submit_understanding", "failed", "Tool submit_understanding not found"), true));
 expect(document.body.textContent).toContain("Failed");
 expect(document.body.textContent).not.toContain("isn't available here");
});

it("P1203-8 gathers a stage's instructions and technical notes under one header and drops a repeated step header", () => {
 const items = [step("op-1", "SUCCEEDED"), given(1, "op-1"), technical(2, "op-1"), tool(3, "read", "done"), given(1, "op-2"), step("op-2", "SUCCEEDED")];
 const entries = groupActivity(items, new Set());
 expect(entries.map(entry => entry.kind)).toEqual(["item", "meta", "item", "item"]);
 const meta = entries[1]!;
 expect(meta.kind === "meta" && meta.items).toHaveLength(2);
 // The lone instruction of op-2 stays as it was, and the second "Working on the task · done" is left out.
 expect(entries.filter(entry => entry.kind === "item" && entry.item.kind === "step")).toHaveLength(1);
});

it("P1203-5 lists the first three claims, then how many more", () => {
 expect(claimLines(["a", "b"])).toEqual(["a", "b"]);
 expect(claimLines(["a", "b", "c", "d", "e"])).toEqual(["a", "b", "c", "and 2 more"]);
 expect(approvalCostLine(undefined, { lowUsd: 1, highUsd: 3, runLimitUsd: 6 })).toBe("Estimate: usually about $1.00, up to $3.00 · Limit set when you approve the plan");
 expect(approvalCostLine(undefined, undefined)).toBeUndefined();
});

it("P1203-7 says what a bare Approved line approved, and shows the agent's draft plan", () => {
 expect(isBareApproval("Approved")).toBe(true);
 expect(isBareApproval("Approved by Sam on GitHub")).toBe(false);
 const entries = [{ kind: "approval", at: "2026-12-03T10:00:30.000Z", what: "requirements", outcome: "approved" }, { kind: "approval", at: "2026-12-03T09:00:00.000Z", what: "design", outcome: "approved" }];
 expect(approvalWords(AT, entries)).toBe("You approved the requirements.");
 expect(approvalWords("2026-12-03T20:00:00.000Z", entries)).toBe("A decision was approved.");
 const plan = { kind: "message", role: "assistant", operationId: "op-1", sequence: 1, at: AT, text: "Here is the plan.\n\n```agentx-plan\n{\"claims\":[]}\n{\"tasks\":[]}\n```" } as SessionActivityItem;
 expect(draftPlanOf([plan])).toContain("claims");
 expect(draftPlanOf([given(1, "op-1")])).toBeUndefined();
});

it("P1203-9 reads zero files named as neutral words", () => {
 expect(chipWords({ kind: "other", label: "Files named", value: "0 files", state: "unknown" })).toEqual({ label: "Files", value: "No files named yet" });
 expect(chipWords({ kind: "other", label: "Files named", value: "1 file", state: "unknown" })).toEqual({ label: "Files named", value: "1 file" });
});

it("P1203-3 puts a waiting task older than a day under Older, newest first", () => {
 const now = Date.parse("2026-12-03T12:00:00.000Z");
 const tile = (id: string, status: string, updatedAt: string) => ({ sessionId: id, status, updatedAt }) as never;
 const { recent, older } = splitRunningTiles([tile("a", "needs_person", "2026-11-29T12:00:00.000Z"), tile("b", "running", "2026-12-03T11:00:00.000Z"), tile("c", "needs_person", "2026-12-03T10:00:00.000Z"), tile("d", "running", "2026-11-28T12:00:00.000Z")], now);
 expect(recent.map(item => item.sessionId)).toEqual(["b", "c", "d"]);
 expect(older.map(item => item.sessionId)).toEqual(["a"]);
});
