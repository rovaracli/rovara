// @vitest-environment jsdom
// Web task channel K6: Rovara Code's sentences that talk about a Slack thread are said without it for a task that has no thread, and stay exactly Code's words for a task that does.
import { expect, it } from "vitest";
import { NO_CHANGE_CHOICES_NO_THREAD, NO_CHANGE_CHOICES_PAGE } from "@agentx/contracts/web";
import { WORKFLOW_BLOCK_REASONS } from "../../packages/contracts/src/task-workflow.js";
import { taskWords } from "../../packages/ui/src/text/task-words.js";
import { rovaraWords } from "../../packages/ui/src/text/rovara-words.js";
import { readTask } from "../../packages/ui/src/api/work.js";
import { task } from "./support/work-fixture.js";

const REASONS = Object.values(WORKFLOW_BLOCK_REASONS);
const REVISE = WORKFLOW_BLOCK_REASONS.liveSteerReapprovalRevise, STALE = WORKFLOW_BLOCK_REASONS.checkRetryStale;
const SLACKY = /slack|thread/iu;

it("keeps Code's words exactly, bar the old product name, for a task that has a Slack thread (golden)", () => {
  for (const reason of REASONS) expect(taskWords(reason, true)).toBe(rovaraWords(reason));
  expect(taskWords(REVISE, true)).toContain("(in the task's Slack thread or on the task page)");
  expect(taskWords(STALE, true)).toBe("This check run no longer matches the task's current step. Use the latest update in the thread.");
});

it("says the two Slack-thread sentences with the page alone for a task with no thread", () => {
  expect(taskWords(REVISE, false)).toBe(REVISE.replace(" (in the task's Slack thread or on the task page)", " (on the task page)"));
  expect(taskWords(REVISE, false)).toContain("Choose Revise the plan (on the task page): Rovara plans again");
  expect(taskWords(STALE, false)).toBe("This check run no longer matches the task's current step. Use the latest update on the task page.");
});

it("changes nothing else: every other block reason is the same bytes with or without a thread", () => {
  for (const reason of REASONS.filter((one) => one !== REVISE && one !== STALE)) expect(taskWords(reason, false), reason).toBe(rovaraWords(reason));
});

it("leaves no word about Slack or a thread in any of Code's block reasons for a task with no thread, so a new such reason fails here until it has a rule", () => {
  for (const reason of REASONS) expect(SLACKY.test(taskWords(reason, false)), reason).toBe(false);
});

it("keeps the no-change last line for each kind of task (golden), the one without a thread free of Slack words", () => {
  expect(NO_CHANGE_CHOICES_PAGE).toBe("No tests were run and no pull request was opened. To change something, reply here and choose Retry coding; otherwise close the task.");
  expect(NO_CHANGE_CHOICES_NO_THREAD).toBe("No tests were run and no pull request was opened. To change something, start a new request describing it; otherwise close the task.");
  expect(SLACKY.test(NO_CHANGE_CHOICES_NO_THREAD)).toBe(false);
});

it("reads a task as having a thread from a list row's `shared` or a share with a thread, and a private task as having none", () => {
  const base = task("66666666-6666-4666-8666-666666666666", "T");
  expect(readTask({ ...base, shared: true })?.hasThread).toBe(true);
  expect(readTask({ ...base, shared: false })?.hasThread).toBe(false);
  expect(readTask(base)?.hasThread).toBe(false);
  expect(readTask({ ...base, share: { threadUrl: "https://example.slack.test/archives/C1/p1" } })?.hasThread).toBe(true);
  expect(readTask({ ...base, share: { threadTs: "1763380800.000100" } })?.hasThread).toBe(true);
  expect(readTask({ ...base, share: { channelId: "C1" } })?.hasThread).toBe(false);
});

// ---- Code's block reasons kept in the old product name ----
const AGENTX_REASON = "AgentX couldn't open the pull request automatically. Use Retry opening the pull request to try again.";
const ROVARA_REASON = "Rovara couldn't open the pull request automatically. Use Retry opening the pull request to try again.";

it("says Rovara, not AgentX, in a stored block reason, with or without a Slack thread, and only for the exact word", () => {
  expect(taskWords(AGENTX_REASON, false)).toBe(ROVARA_REASON);
  expect(taskWords(AGENTX_REASON, true)).toBe(ROVARA_REASON);
  const other = "agentx, AGENTX and AgentXs stay; the AgentX name goes.";
  expect(taskWords(other, true)).toBe("agentx, AGENTX and AgentXs stay; the Rovara name goes.");
});
