// @vitest-environment jsdom
// Walk polish 1204 (G1204-17 to G1204-21): one "needs you" list for Home, Inbox and the sidebar; one plain status per row; plain words for Code's sentences.
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { createElement as h } from "react";
import { readTask, workRow, workRows, involvedRows, endedWords, type ReadTask } from "../../packages/ui/src/api/work-read.js";
import { homeCardsToDraw, needsYouOf, otherRowsToDraw } from "../../packages/ui/src/api/needs-you.js";
import { plainEngineText, withoutKindWord } from "../../packages/ui/src/text/engine-words.js";
import { rowDetail } from "../../packages/ui/src/screens/work/WorkPreviewList.js";
import { WorkRowStatus } from "../../packages/ui/src/screens/work/WorkRowStatus.js";
import { cutAtWord } from "../../packages/ui/src/text/title-words.js";

const now = new Date("2026-12-04T12:00:00.000Z");
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 36e5).toISOString();
function task(id: string, patch: Record<string, unknown> = {}): ReadTask {
 const read = readTask({ taskId: id, title: "Task " + id, project: "web", status: "RUNNING", updatedAt: hoursAgo(1), createdAt: hoursAgo(2), sessionId: "ses_" + id.padEnd(20, "a"), pullRequests: [], ...patch });
 if (read === undefined) throw new Error("task did not read");
 return read;
}
const waitingForMerge = (id: string, state = "open") => task(id, { status: "RUNNING", workflow: { stage: "WAIT_FOR_MERGE", state: "WAITING", path: "STANDARD" }, pullRequests: [{ repository: "acme/web", number: 9, url: "https://github.com/acme/web/pull/9", state }] });

it("a task whose pull request is open waits for the person: it is in Needs you, like Inbox and Home list it", () => {
 const row = workRow(waitingForMerge("pr1"), undefined, now);
 expect(row).toMatchObject({ group: "you", need: "Review the pull request" });
 expect(row.line).toContain("Waiting for you to review and merge");
 expect(workRow(waitingForMerge("pr2", "merged"), undefined, now).group).toBe("done");
 expect(workRow(waitingForMerge("pr3", "closed"), undefined, now).group).toBe("others");
});

it("Failed and Stopped are the two words: a task still BLOCKED waits for a person and reads Stopped, and the chip says the same word as the line", () => {
 const failed = task("f1", { status: "FAILED", workflow: { stage: "IMPLEMENT", state: "RUNNING" } }), blocked = task("b1", { status: "RUNNING", workflow: { stage: "IMPLEMENT", state: "BLOCKED" } }), stopped = task("s1", { status: "INTERRUPTED", workflow: { stage: "IMPLEMENT", state: "RUNNING" } });
 const failedThenBlocked = task("fb1", { status: "FAILED", workflow: { stage: "IMPLEMENT", state: "BLOCKED" } });
 expect([failed, blocked, stopped, failedThenBlocked].map(item => endedWords(item).word)).toEqual(["Failed", "Stopped", "Stopped", "Stopped"]);
 for (const [item, chip] of [[failed, "Failed"], [blocked, "Stopped"], [stopped, "Stopped"], [failedThenBlocked, "Stopped"]] as const) {
  const row = workRow(item, undefined, now);
  expect(row.need).toBe(chip);
  const view = render(h(WorkRowStatus, { row }));
  expect(screen.getByRole("img", { name: chip })).toBeTruthy();
  view.unmount();
 }
});

it("a row says one plain status: no outcome word beside a stopped task, no trailing 'waiting'", () => {
 const row = workRow(task("s2", { status: "INTERRUPTED", workflow: { stage: "VERIFY", state: "RUNNING", outcome: "PASSED" }, outcome: "PASSED", updatedAt: hoursAgo(80) }), undefined, now);
 const detail = rowDetail(row);
 expect(detail).toMatch(/^Stopped · Open it to continue or close it/);
 expect(detail).not.toMatch(/Passed|waiting/i);
 expect(row.stale).toBe(true);
});

it("a stopped task that nobody picked up for a week says its own word, not Unknown", () => {
 const old = workRow(task("f2", { status: "FAILED", workflow: { stage: "IMPLEMENT", state: "RUNNING" }, updatedAt: hoursAgo(24 * 9) }), undefined, now);
 expect(old.group).toBe("stopped");
 expect(old.line).toBe("Failed 9d ago");
 render(h(WorkRowStatus, { row: old }));
 expect(screen.getByRole("img", { name: "Failed" })).toBeTruthy();
});

it("closed, finished and waiting rows get plain chips, never Unknown", () => {
 const closed = workRow(task("c1", { status: "CLOSED", workflow: undefined }), undefined, now), finished = workRow(task("d1", { status: "SUCCEEDED", workflow: { stage: "REVIEW", state: "COMPLETE" } }), undefined, now), waiting = workRow(task("w1", { status: "RUNNING", workflow: { stage: "PLAN", state: "WAITING" } }), undefined, now);
 for (const [row, name] of [[closed, "Closed"], [finished, "Done"], [waiting, "Waiting"]] as const) {
  const view = render(h(WorkRowStatus, { row }));
  expect(screen.getByRole("img", { name })).toBeTruthy();
  expect(screen.queryByRole("img", { name: "Unknown" })).toBeNull();
  view.unmount();
 }
});

it("Needs you is one list: tasks that ask, Code's own cards about anything else, cards beyond those sent, and lesson batches; a card about a listed task is that task", () => {
 const stopped = task("s3", { status: "FAILED", workflow: { stage: "IMPLEMENT", state: "RUNNING" } }), pr = waitingForMerge("pr4"), running = task("r1");
 const card = (cardId: string, sessionId?: string) => ({ cardId, kind: "failure" as const, title: cardId, reason: "reason", at: hoursAgo(1), buttons: [], ...(sessionId === undefined ? {} : { sessionId }) });
 const sent = [card("failure:one", stopped.sessionId), card("failure:two", running.sessionId), card("offer:three")] as unknown as Parameters<typeof needsYouOf>[0]["homeCards"];
 const needs = needsYouOf({ tasks: [stopped, pr, running], decisions: [], homeCards: sent, homeTotal: 5, batches: [{ project: "web", lessons: [{}] } as never], now });
 // 2 asking tasks + the card about a task that is only running + the card with no task + 2 cards Code counted but did not send + 1 lesson batch.
 expect(needs.rows.map(row => row.id)).toEqual(expect.arrayContaining(["s3", "pr4"]));
 expect(needs.cards.map(item => item.cardId)).toEqual(["failure:two", "offer:three"]);
 expect(needs.hidden).toBe(2);
 expect(needs.count).toBe(2 + 2 + 2 + 1);
 // Home draws the stopped task's own card (it has no decision or question), and lists the PR row as a plain line; the stopped task is not listed twice.
 expect(homeCardsToDraw(sent, needs.rows).map(item => item.cardId)).toEqual(["failure:one", "failure:two", "offer:three"]);
 expect(otherRowsToDraw(needs.rows, sent).map(row => row.id)).toEqual(["pr4"]);
});

it("Needs you has the same rows as the Work list's own Needs you group", () => {
 const tasks = [waitingForMerge("pr5"), task("s4", { status: "FAILED", workflow: { stage: "IMPLEMENT", state: "RUNNING" } }), task("r2")];
 const needs = needsYouOf({ tasks, decisions: [], homeCards: [], homeTotal: 0, batches: [], now });
 expect(needs.rows.map(row => row.id).sort()).toEqual(workRows(tasks, [], now).filter(row => row.group === "you").map(row => row.id).sort());
 expect(needs.count).toBe(2);
});

it("Code's sentences are made plain: no repeated kind word, no first person, task not session", () => {
 expect(withoutKindWord("Needs you", "Needs you: Review the plan")).toBe("Review the plan");
 expect(withoutKindWord("Failed", "failed - the build broke")).toBe("the build broke");
 expect(withoutKindWord("Done", "Merged yesterday")).toBe("Merged yesterday");
 expect(plainEngineText("I could not tell whether the tests ran. I'm checking my own notes.")).toBe("Rovara could not tell whether the tests ran. Rovara is checking its own notes.");
 expect(plainEngineText("Open session")).toBe("Open task");
 expect(plainEngineText("Your sessions")).toBe("Your tasks");
});

it("a long title is cut at the end of a whole word with an ellipsis", () => {
 const cut = cutAtWord("We'll keep the retry logic for the payment webhook handler in one place and test it end to end", 40);
 expect(cut.endsWith("…")).toBe(true);
 expect(cut).toBe("We'll keep the retry logic for the…");
});

it("a pull request open on someone else's task never says it waits for the person added to it", () => {
 const [row] = involvedRows([waitingForMerge("pr6")], now);
 expect(row).toMatchObject({ group: "involved", need: undefined, line: "Pull request open" });
});

it("Code's sentences keep their meaning: verbs agree with Rovara, a sign-in session is not a task", () => {
 expect(plainEngineText("I need your answer. I am waiting. I have the plan. I don't know which repo.")).toBe("Rovara needs your answer. Rovara is waiting. Rovara has the plan. Rovara doesn't know which repo.");
 expect(plainEngineText("Your GitHub session expired. Open session")).toBe("Your GitHub session expired. Open task");
 expect(plainEngineText("The sign-in session ended")).toBe("The sign-in session ended");
});

it("Needs you counts every pending decision once, also one whose task is beyond the loaded task list or about no task (PR #494)", async () => {
 const { readDecisions } = await import("../../packages/ui/src/api/decisions-read.js");
 const { DecisionCardsViewReaderSchema } = await import("@agentx/contracts/web");
 const { CARDS, decisionsView } = await import("./support/work-fixture.js");
 const decisions = readDecisions(DecisionCardsViewReaderSchema.parse(decisionsView(CARDS)));
 const listed = task(decisions[0]!.card.taskId!, { status: "RUNNING", workflow: { stage: "PLAN", state: "WAITING" } });
 const withListed = needsYouOf({ tasks: [listed], decisions, homeCards: [], homeTotal: 0, batches: [], now });
 const carried = withListed.rows.flatMap(row => row.decision === undefined ? [] : [row.decision.card.id]);
 expect(withListed.decisions.map(item => item.card.id).sort()).toEqual(decisions.filter(item => item.card.status === "pending" && !carried.includes(item.card.id)).map(item => item.card.id).sort());
 expect(withListed.count).toBe(withListed.rows.length + withListed.decisions.length);
 // No task loaded at all: every pending card still counts.
 const none = needsYouOf({ tasks: [], decisions, homeCards: [], homeTotal: 0, batches: [], now });
 expect(none.count).toBe(decisions.filter(item => item.card.status === "pending").length);
 expect(none.count).toBeGreaterThan(0);
});
