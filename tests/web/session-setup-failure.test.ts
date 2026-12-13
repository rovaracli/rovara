// @vitest-environment jsdom
// SETUP-STEP-ERROR-1201: the step that stopped the task's own setup is drawn near the top of the task page ("Project setup failed at step 9: `uv sync`, exit 2") with the scrubbed end of its output in an expandable block.
import { expect, it } from "vitest";
import { readTask } from "../../packages/ui/src/api/work.js";
import { taskFixture } from "./support/session-fixture.js";
const failure = { stage: "setup", step: 9, reason: "exited", exitCode: 2, command: "uv sync", outputTail: "Resolved 3 packages\nerror: no solution found" } as const;

it("reads the field from the task view tolerantly: a missing or unreadable one is absent, never a refused task", () => {
 const task = taskFixture({ setupFailure: failure });
 expect(readTask(task)?.setupFailure).toEqual(failure);
 expect(readTask(taskFixture())?.setupFailure).toBeUndefined();
 expect(readTask({ ...taskFixture(), setupFailure: { stage: "setup", step: 0, reason: "from-the-future" } })?.setupFailure).toBeUndefined();
 expect(readTask({ ...taskFixture(), setupFailure: "garbage" })?.taskId).toBe(task.taskId);
});
