// @vitest-environment jsdom
// The agent's questions as tabs (Claude Code style): a tab per question with a mark once answered, number keys pick an option, picking moves on, and a
// Review tab sends every answer in one go with the round and revision read.
import { expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { ANSWER_EVERY_QUESTION_MESSAGE } from "@agentx/contracts/web";
import { QuestionTabs, tabWords } from "../../packages/ui/src/screens/session/QuestionTabs.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const open = { round: 2, revision: 7, questions: [
 { id: "q1", text: "Which table holds the refunds?", options: [{ id: "a", label: "payments" }, { id: "b", label: "refunds" }], recommended: "b" },
 { id: "q2", text: "Should old refunds be migrated?", options: [{ id: "y", label: "Yes" }, { id: "n", label: "No" }] },
 { id: "q3", text: "Anything else we should know?" },
] };
function mount(overrides: Partial<Parameters<typeof QuestionTabs>[0]> = {}) {
 const send = vi.fn(async () => undefined), onSent = vi.fn(async () => undefined), onStale = vi.fn(async () => undefined);
 const ui = renderUi(h(QuestionTabs, { open, send, onSent, onStale, ...overrides }));
 return { ...ui, send, onSent, onStale };
}
const tab = (index: number) => screen.getAllByRole("tab")[index]!;

it("shows a tab per question and a Review tab, the first one open", () => {
 const p = mount();
 expect(screen.getAllByRole("tab").map(t => t.textContent)).toEqual(["1Which table holds the refun…, not answered yet", "2Should old refunds be migra…, not answered yet", "3Anything else we should kno…, not answered yet", "→Review and send"]);
 expect(tab(0).getAttribute("aria-selected")).toBe("true");
 expect(screen.getByRole("tabpanel").textContent).toContain("Question 1 of 3");
 expect(screen.getByRole("radio", { name: /refunds/u }).textContent).toContain("Recommended");
 p.unmount();
});

it("picking an option marks the tab answered and moves to the next unanswered question", async () => {
 const p = mount();
 fireEvent.click(screen.getByRole("radio", { name: /payments/u }));
 await waitFor(() => expect(tab(1).getAttribute("aria-selected")).toBe("true"));
 expect(tab(0).getAttribute("data-answered")).toBe("true");
 expect(tab(0).textContent).toContain("✓");
 expect(document.activeElement).toBe(tab(1));
 p.unmount();
});

it("a number key picks that option", async () => {
 const p = mount();
 fireEvent.keyDown(screen.getByRole("tabpanel"), { key: "2" });
 await waitFor(() => expect(tab(1).getAttribute("aria-selected")).toBe("true"));
 fireEvent.click(tab(0));
 expect(screen.getByRole("radio", { name: /refunds/u }).getAttribute("aria-checked")).toBe("true");
 p.unmount();
});

it("arrow keys move between tabs", () => {
 const p = mount();
 fireEvent.keyDown(tab(0), { key: "ArrowRight" });
 expect(tab(1).getAttribute("aria-selected")).toBe("true");
 fireEvent.keyDown(tab(1), { key: "ArrowLeft" });fireEvent.keyDown(tab(0), { key: "ArrowLeft" });
 expect(tab(3).getAttribute("aria-selected")).toBe("true");
 p.unmount();
});

it("the person's own words replace a picked option", async () => {
 const p = mount();
 fireEvent.click(screen.getByRole("radio", { name: /payments/u }));
 fireEvent.click(tab(0));
 fireEvent.change(screen.getByLabelText("Or answer in your own words"), { target: { value: "Both of them" } });
 expect(screen.getByRole("radio", { name: /payments/u }).getAttribute("aria-checked")).toBe("false");
 p.unmount();
});

it("sends every answer from the Review tab, with the round and revision", async () => {
 const p = mount();
 fireEvent.click(screen.getByRole("radio", { name: /refunds/u }));
 await waitFor(() => expect(tab(1).getAttribute("aria-selected")).toBe("true"));
 fireEvent.keyDown(screen.getByRole("tabpanel"), { key: "1" });
 await waitFor(() => expect(tab(2).getAttribute("aria-selected")).toBe("true"));
 fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "  It's urgent  " } });
 fireEvent.click(screen.getByRole("button", { name: "Review" }));
 expect(screen.getByRole("tabpanel").textContent).toContain("refunds");
 fireEvent.click(screen.getByRole("button", { name: "Send answers" }));
 await waitFor(() => expect(p.send).toHaveBeenCalledOnce());
 expect(p.send).toHaveBeenCalledWith({ requestId: expect.stringMatching(/^[0-9a-f-]{36}$/u) as unknown, round: 2, revision: 7, answers: [{ questionId: "q1", optionId: "b" }, { questionId: "q2", optionId: "y" }, { questionId: "q3", text: "It's urgent" }] });
 await waitFor(() => expect(p.onSent).toHaveBeenCalledOnce());
 p.unmount();
});

it("won't send until every question is answered, and offers to answer the missing one", () => {
 const p = mount();
 fireEvent.click(tab(3));
 expect(screen.getAllByText("Not answered yet.", { exact: false })).toHaveLength(3);
 fireEvent.click(screen.getByRole("button", { name: "Send answers" }));
 expect(screen.getByRole("alert").textContent).toBe(ANSWER_EVERY_QUESTION_MESSAGE);
 expect(p.send).not.toHaveBeenCalled();
 fireEvent.click(screen.getAllByRole("button", { name: "Answer it" })[1]!);
 expect(tab(1).getAttribute("aria-selected")).toBe("true");
 p.unmount();
});

it("says the questions moved on through onStale, and shows any other refusal as Code worded it", async () => {
 const answerAll = () => { fireEvent.click(screen.getByRole("radio", { name: /payments/u }));fireEvent.keyDown(screen.getByRole("tabpanel"), { key: "2" });fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "No" } });fireEvent.click(screen.getByRole("button", { name: "Review" }));fireEvent.click(screen.getByRole("button", { name: "Send answers" })); };
 const stale = mount({ send: vi.fn(async () => { throw new ApiError(409, "INTENT_NOT_WAITING", "moved on"); }) });
 answerAll();await waitFor(() => expect(stale.onStale).toHaveBeenCalledOnce());stale.unmount();
 const refused = mount({ send: vi.fn(async () => { throw new ApiError(403, "FORBIDDEN", "Only the task's owners can answer."); }) });
 answerAll();expect((await screen.findByRole("alert")).textContent).toBe("Only the task's owners can answer.");refused.unmount();
});

it("locks every control while locked", () => {
 const p = mount({ locked: true });
 expect(screen.getAllByRole("radio").every(radio => (radio as HTMLButtonElement).disabled)).toBe(true);
 fireEvent.click(tab(3));
 expect(screen.getByRole<HTMLButtonElement>("button", { name: "Send answers" }).disabled).toBe(true);
 p.unmount();
});

it("cuts a long question short for its tab", () => {
 expect(tabWords("Short one?")).toBe("Short one?");
 expect(tabWords("Which   table holds the refunds for the old system?")).toBe("Which table holds the refun…");
});

it("RR1214-7 (review): a number key pressed while text is still being composed picks nothing", () => {
 const p = mount();
 fireEvent.keyDown(screen.getByRole("tabpanel"), { key: "2", isComposing: true });
 expect(tab(0).getAttribute("aria-selected")).toBe("true");
 expect(screen.getByRole("radio", { name: /refunds/u }).getAttribute("aria-checked")).not.toBe("true");
 p.unmount();
});
