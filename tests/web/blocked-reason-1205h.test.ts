// @vitest-environment jsdom
// Batch 1205H: a Blocked task says why in Code's own words (Code API 1.34 `blocked`) and offers its next move as one primary button: Add the project secret, Retry this step or Close task, whichever Code names first that the
// page can do. The failed check's last output sits behind a disclosure. A task Code sent no `blocked` for reads exactly as before.
import { createElement as h } from "react";
import { expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { TaskEndedNotice, taskEnding, type BlockedWhy } from "../../packages/ui/src/screens/session/TaskEndedNotice.js";
import { TaskSlotsProvider, useRegisterTaskRetry, useRegisterTaskClose } from "../../packages/ui/src/screens/session/task-slots.js";
import { renderUi } from "./support/render.js";

const BLOCKED_WORKFLOW = { state: "BLOCKED", blockReason: "the checks couldn't run" };
const SECRET: BlockedWhy = { reason: "Missing project secret E2E_DUMMY_API_TOKEN", next: "Add it as a project secret, then retry this step.", actions: ["secret.add", "step.retry"], missingSecrets: ["E2E_DUMMY_API_TOKEN"], failedCheck: { name: "npm test", output: "Error: project secret E2E_DUMMY_API_TOKEN is missing" } };
const FAILED: BlockedWhy = { reason: 'The check "npm test" failed.', next: "Retry this step, or change the plan.", actions: ["step.retry", "plan.change"], failedCheck: { name: "npm test" } };

function Registers({ retry, close }: { retry?: () => void; close?: () => void }) {
 useRegisterTaskRetry(retry === undefined ? undefined : { disabled: false, onSelect: retry });
 useRegisterTaskClose(close === undefined ? undefined : { disabled: false, onSelect: close });
 return null;
}
function mount(blocked: BlockedWhy | undefined, actions: string[], handlers: { retry?: () => void; close?: () => void } = {}) {
 const ending = taskEnding("needs_person", { status: "RUNNING", workflow: BLOCKED_WORKFLOW, ...(blocked === undefined ? {} : { blocked }) })!;
 return renderUi(h(MemoryRouter, { initialEntries: ["/here"] }, h(MantineDesktopArea, null, h(TaskSlotsProvider, null, h(Registers, handlers), h(Routes, null, h(Route, { path: "/here", element: h(TaskEndedNotice, { ending, hasThread: false, actions, project: "web" }) }), h(Route, { path: "*", element: h("p", null, "went elsewhere") }))))));
}

it("taskEnding carries Code's blocked words only for a task that is Blocked", () => {
 expect(taskEnding("needs_person", { status: "RUNNING", workflow: BLOCKED_WORKFLOW, blocked: SECRET })?.blocked).toEqual(SECRET);
 expect(taskEnding("needs_person", { status: "RUNNING", workflow: BLOCKED_WORKFLOW })).not.toHaveProperty("blocked");
 expect(taskEnding("needs_person", { status: "RUNNING", workflow: BLOCKED_WORKFLOW, blocked: { next: "x" } })).not.toHaveProperty("blocked");
 expect(taskEnding("running", { status: "RUNNING", workflow: { state: "RUNNING" }, blocked: SECRET })).toBeUndefined();
});

it("a missing secret says so in plain words, with Add NAME as the one primary button, and the check's last output behind a disclosure", () => {
 mount(SECRET, ["retry", "close"], { retry: vi.fn() });
 const notice = screen.getByTestId("task-ended-notice");
 expect(notice.textContent).toContain("This task is blocked");
 expect(screen.getByTestId("task-blocked-reason").textContent).toBe("Missing project secret E2E_DUMMY_API_TOKEN");
 expect(screen.getByTestId("task-blocked-next").textContent).toBe("Add it as a project secret, then retry this step.");
 expect(within(screen.getByTestId("task-blocked-action")).getAllByRole("button")).toHaveLength(1);
 expect(screen.getByRole("button", { name: "Add E2E_DUMMY_API_TOKEN" })).toBeTruthy();
 expect(screen.queryByRole("button", { name: "Retry this step" })).toBeNull();
 const output = screen.getByTestId("task-blocked-output");
 expect(output.querySelector("summary")!.textContent).toBe("Last output of npm test");
 expect(output.textContent).toContain("project secret E2E_DUMMY_API_TOKEN is missing");
});

it("Add NAME opens the project's secrets form with the name filled in", () => {
 mount(SECRET, ["retry"]);
 fireEvent.click(screen.getByRole("button", { name: "Add E2E_DUMMY_API_TOKEN" }));
 expect(screen.getByText("went elsewhere")).toBeTruthy();
});

it("a failed check says which, and its one button is the page's own Retry (sent once); nothing is offered the page cannot do", () => {
 const retry = vi.fn();
 mount(FAILED, ["retry", "close"], { retry });
 expect(screen.getByTestId("task-blocked-reason").textContent).toBe('The check "npm test" failed.');
 expect(within(screen.getByTestId("task-blocked-action")).getAllByRole("button")).toHaveLength(1);
 fireEvent.click(screen.getByRole("button", { name: "Retry this step" }));
 expect(retry).toHaveBeenCalledTimes(1);
 expect(screen.queryByTestId("task-blocked-output")).toBeNull();
});

it("with no retry on the page and no secret to add there is no button, only Code's words", () => {
 mount(FAILED, ["close"]);
 expect(screen.getByTestId("task-blocked-reason").textContent).toBe('The check "npm test" failed.');
 expect(screen.getByTestId("task-blocked-next").textContent).toBe("Retry this step, or change the plan.");
 expect(screen.queryByTestId("task-blocked-action")).toBeNull();
});

it("Close task is the button when Code names it first and the page offers it", () => {
 const close = vi.fn();
 mount({ reason: "The pull request was closed.", next: "Close this task.", actions: ["task.close"] }, ["close"], { close });
 fireEvent.click(screen.getByRole("button", { name: "Close task" }));
 expect(close).toHaveBeenCalledTimes(1);
});

it("a Blocked task Code sent no words for reads as it did before", () => {
 mount(undefined, ["retry", "close"], { retry: vi.fn() });
 const notice = screen.getByTestId("task-ended-notice");
 expect(notice.textContent).toContain("This task stopped");
 expect(screen.queryByTestId("task-blocked-reason")).toBeNull();
});
