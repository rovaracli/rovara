// Batch 1214c: the task page's small word above a box's headline reads Code's ONE stage-action function (`stageActionOf`), so a pull request that waits with no CI to wait for says "Draft pull request open" / "Pull request open", not "Opening a pull request".
import { expect, it } from "vitest";
import { parseTaskView, stageActionOf } from "@agentx/contracts/web";
import { kickerOf } from "../../packages/ui/src/screens/task-view/parts.js";
import { VIEWS } from "./support/task-view-fixtures.js";

const working = (over: Record<string, unknown>) => parseTaskView({ ...VIEWS["mock-08-working"], ...over })!;

it("a working task at the pull request step says the pull request is open, draft or not", () => {
 expect(kickerOf(working({ stage: "pull_request", pullRequestOpen: "draft" }))).toBe("Draft pull request open");
 expect(kickerOf(working({ stage: "pull_request", pullRequestOpen: "open" }))).toBe("Pull request open");
});

it("without pullRequestOpen (an older Code, or no pull request yet) the stage's own word stands", () => {
 expect(kickerOf(working({ stage: "pull_request" }))).toBe("Opening a pull request");
 expect(kickerOf(working({ stage: "build" }))).toBe("Building");
 expect(kickerOf(working({ stage: "proof" }))).toBe("Checking");
});

it("the kicker is exactly Code's stageActionOf for a working task, and pullRequestOpen survives the parse", () => {
 const view = working({ stage: "pull_request", pullRequestOpen: "draft" });
 expect(view.pullRequestOpen).toBe("draft");
 expect(kickerOf(view)).toBe(stageActionOf(view));
});

it("a stopped task and a task ready to merge keep their own kickers", () => {
 expect(kickerOf(working({ status: "stopped", pullRequestOpen: "open", stage: "pull_request", stop: undefined }))).toBe("Stopped");
 expect(kickerOf(parseTaskView({ ...VIEWS["mock-06-ready-to-merge"], pullRequestOpen: "open" })!)).toBe("Ready to merge");
});
