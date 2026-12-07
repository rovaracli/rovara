// @vitest-environment jsdom
// Cost ceiling (owner decisions 2026-12-06, Code PR 1923 as merged): what the task page says when a task stopped at its limit. Code's own stop words are shown as sent; where nothing can raise the limit they are
// "Stopped: this task reached its own spending limit. Close it, or start a new task." and the page offers no Keep going; a person who may not act sees no buttons.
import { createElement as h } from "react";
import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { TaskEndedNotice, taskEnding, type BlockedWhy } from "../../packages/ui/src/screens/session/TaskEndedNotice.js";
import { TaskSlotsProvider, useRegisterTaskClose } from "../../packages/ui/src/screens/session/task-slots.js";
import { renderUi } from "./support/render.js";

const HARD_CAP_WORDS = "Stopped: this task reached its own spending limit. Close it, or start a new task.";
const KEEP_GOING_STOP_WORDS = "Stopped: this task reached its spending limit. Open the decision \"Keep going?\" to add more, or close the task.";

function Registers({ close }: { close?: () => void }) {
 useRegisterTaskClose(close === undefined ? undefined : { disabled: false, onSelect: close });
 return null;
}
function mount(workflow: { state: string; blockReason: string }, actions: string[], blocked?: BlockedWhy, close?: () => void) {
 const ending = taskEnding("needs_person", { status: "RUNNING", workflow, ...(blocked === undefined ? {} : { blocked }) })!;
 return renderUi(h(MemoryRouter, { initialEntries: ["/here"] }, h(MantineDesktopArea, null, h(TaskSlotsProvider, null, h(Registers, close === undefined ? {} : { close }), h(Routes, null, h(Route, { path: "/here", element: h(TaskEndedNotice, { ending, hasThread: false, actions }) }))))));
}

it("hard cap: nothing can raise the limit, so Code's words are shown as sent, with Close task for its owner and no Keep going", () => {
 const close = vi.fn();
 mount({ state: "BLOCKED", blockReason: HARD_CAP_WORDS }, ["close"], { reason: HARD_CAP_WORDS, next: "Close it, or start a new task.", actions: ["task.close"] }, close);
 expect(screen.getByTestId("task-blocked-reason").textContent).toBe(HARD_CAP_WORDS);
 expect(screen.getByRole("button", { name: "Close task" })).toBeTruthy();
 expect(screen.queryByRole("button", { name: /keep going/iu })).toBeNull();
 expect(document.body.textContent).not.toMatch(/raise it on Spending limits|choose Continue/u);
});

it("hard cap, older shape (Code sent no `blocked`): the stop words still read as sent, never 'Rovara didn't say why'", () => {
 mount({ state: "BLOCKED", blockReason: HARD_CAP_WORDS }, ["close"]);
 expect(screen.getByTestId("task-ended-notice").textContent).toContain("Stopped: this task reached its own spending limit. Close it, or start a new task.");
 expect(screen.getByTestId("task-ended-notice").textContent).not.toContain("didn't say why");
});

it("a person who may not act (a member on someone else's task) sees the stop words and no buttons at all", () => {
 mount({ state: "BLOCKED", blockReason: KEEP_GOING_STOP_WORDS }, [], { reason: KEEP_GOING_STOP_WORDS, next: "A person who owns this task decides.", actions: ["task.close"] });
 expect(screen.getByTestId("task-blocked-reason").textContent).toBe(KEEP_GOING_STOP_WORDS);
 expect(screen.queryAllByRole("button")).toHaveLength(0);
});
