// @vitest-environment jsdom
// SETUP-STEP-ERROR-1201: the step that stopped the task's own setup is drawn near the top of the task page ("Project setup failed at step 9: `uv sync`, exit 2") with the scrubbed end of its output in an expandable block.
import { expect, it } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { SetupFailureNotice, setupFailureEnding } from "../../packages/ui/src/screens/session/SetupFailureNotice.js";
import { readTask } from "../../packages/ui/src/api/work.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { taskFixture } from "./support/session-fixture.js";

/** The notice inside the app's own provider (it is drawn with the design system's components). */
const draw = (failure: Parameters<typeof SetupFailureNotice>[0]["failure"]) => renderUi(h(MantineAppearance, { children: h(SetupFailureNotice, { failure }) }));
const failure = { stage: "setup", step: 9, reason: "exited", exitCode: 2, command: "uv sync", outputTail: "Resolved 3 packages\nerror: no solution found" } as const;

it("says the step, the command and how it ended, with the output in a block that starts closed", () => {
 draw(failure);
 const notice = screen.getByTestId("task-setup-failure");
 expect(notice.querySelector("p")!.textContent).toBe("Project setup failed at step 9: uv sync (exit code 2)");
 expect(notice.querySelector("code")!.textContent).toBe("uv sync");
 const details = notice.querySelector("details")!;
 expect(details.open).toBe(false);
 fireEvent.click(details.querySelector("summary")!);
 expect(notice.querySelector("pre")!.textContent).toBe("Resolved 3 packages\nerror: no solution found");
});

it("says how each kind of ending reads, and draws a step with no command or no output without an empty block", () => {
 expect(setupFailureEnding({ ...failure, reason: "timed_out" })).toBe("timed out");
 expect(setupFailureEnding({ ...failure, reason: "killed" })).toBe("stopped");
 expect(setupFailureEnding({ ...failure, reason: "could_not_run" })).toBe("could not run");
 const bare = { stage: failure.stage, step: failure.step, reason: failure.reason };
 draw({ ...bare, reason: "could_not_run" });
 const notice = screen.getByTestId("task-setup-failure");
 expect(notice.textContent).toBe("Project setup failed at step 9, could not run");
 expect(notice.querySelector("details")).toBeNull();
 expect(notice.querySelector("code")).toBeNull();
});

it("shows text only: markup in the command or output is never drawn as markup, and control characters are made visible", () => {
 draw({ ...failure, command: "echo <b>x</b>", outputTail: "<img src=x onerror=alert(1)>\nbell\u0007" });
 const notice = screen.getByTestId("task-setup-failure");
 expect(notice.querySelector("b")).toBeNull();
 expect(notice.querySelector("img")).toBeNull();
 expect(notice.querySelector("pre")!.textContent).toBe("<img src=x onerror=alert(1)>\nbell[U+0007]");
});

it("reads the field from the task view tolerantly: a missing or unreadable one is absent, never a refused task", () => {
 const task = taskFixture({ setupFailure: failure });
 expect(readTask(task)?.setupFailure).toEqual(failure);
 expect(readTask(taskFixture())?.setupFailure).toBeUndefined();
 expect(readTask({ ...taskFixture(), setupFailure: { stage: "setup", step: 0, reason: "from-the-future" } })?.setupFailure).toBeUndefined();
 expect(readTask({ ...taskFixture(), setupFailure: "garbage" })?.taskId).toBe(task.taskId);
});
