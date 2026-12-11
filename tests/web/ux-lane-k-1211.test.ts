// @vitest-environment jsdom
// UX lane K (12-11): small confirmed gaps, each with the words a person reads. The Proof, People, Request changes, Recommended and repository rows have their tests beside the screens they change.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { createElement as h } from "react";
import { MemoryRouter } from "react-router";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { LoadingYourWork, HOME_SLOW_MS, HOME_SLOW_WORDS } from "../../packages/ui/src/screens/home/LoadingYourWork.js";
import { QuietCard, stoppedTaskWords } from "../../packages/ui/src/screens/work/work-read-cards.js";
import { recommendedWords } from "../../packages/ui/src/design/DecisionCard.js";
import { SpecStep } from "../../packages/ui/src/screens/session/SpecStep.js";
import { readPlan } from "../../packages/ui/src/api/work.js";
import { renderUi } from "./support/render.js";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup();vi.useRealTimers(); });

// d1210-300: a Home that is still loading says so after a while, with a way to ask again.
it("Home's first read says it is slow after a while and offers Try again", () => {
  const retry = vi.fn();
  renderUi(h(MantineAppearance, { children: h(LoadingYourWork, { onRetry: retry }) }));
  expect(screen.getByText("Loading your work…")).toBeTruthy();
  expect(screen.queryByTestId("home-slow")).toBeNull();
  act(() => { vi.advanceTimersByTime(HOME_SLOW_MS - 1); });
  expect(screen.queryByTestId("home-slow")).toBeNull();
  act(() => { vi.advanceTimersByTime(2); });
  expect(screen.getByTestId("home-slow").textContent).toContain(HOME_SLOW_WORDS);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledTimes(1);
});

// G1204-47: a stopped task's panel never says "needs you, its decision isn't available", and never shows the engine's own sentence.
const stoppedRow = (blockReason: string) => ({ group: "you", tone: "bad", need: "Stopped", line: "Open it to continue or close it", title: "t", project: "p", id: "i", task: { status: "RUNNING", hasThread: false, workflow: { stage: "IMPLEMENT", state: "BLOCKED", blockReason } } }) as never;

it("a stopped task's Work panel says where it stopped and what to do, not the engine's sentence", () => {
  expect(stoppedTaskWords(stoppedRow("implementation operation ended failed"))).toEqual({ title: "Stopped at Build", next: "Open the task to try again or close it." });
  renderUi(h(MemoryRouter, { children: h(MantineAppearance, { children: h(QuietCard, { row: stoppedRow("implementation operation ended failed"), decisionsError: undefined }) }) }));
  const panel = screen.getByTestId("decision-quiet");
  expect(panel.textContent).toBe("Stopped at BuildOpen the task to try again or close it.");
  expect(panel.textContent).not.toMatch(/needs you|isn't available|operation ended/u);
});

it("a stopped task keeps Code's own reason when it is a real sentence", () => {
  expect(stoppedTaskWords(stoppedRow("the check for the README failed twice"))?.reason).toContain("README");
});

it("recommendedWords turns the open action into advice and leaves the others", () => {
  expect(recommendedWords("open")).toBe("Look before you approve");
  expect(recommendedWords("approve")).toBe("approve");
});

// G1204-140: the spec's help line says check, not eval.
it("the spec step's help line has no 'eval'", () => {
  const plan = readPlan({ version: 1, approved: false, summary: { headline: "h", checks: [] }, requirements: [{ id: "R1", title: "Explain it", criteria: [{ id: "R1.1", when: "a", then: "b", taskIds: [] }] }], tasks: [] });
  renderUi(h(MemoryRouter, { children: h(MantineAppearance, { children: h(SpecStep, { plan, comments: [] }) }) }));
  const help = document.querySelector(".rv-spec-help")?.textContent ?? "";
  expect(help).toBe("Each requirement is checked on its own, shown one by one under Proof.");
  expect(help).not.toMatch(/eval|criterion/u);
});
