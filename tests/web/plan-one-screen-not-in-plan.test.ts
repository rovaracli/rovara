// @vitest-environment jsdom
// UX-PLANNING-BATCH-1202 item 1: the plan card lists what the request asked for and the plan does not do ("Not in this plan"), one line each with its reason; a plan that covers every ask has no such line.
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { PlanOneScreenSchema } from "@agentx/contracts";
import { OneScreen } from "../../packages/ui/src/screens/session/PlanTab.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const base = {
 kind: "plan", label: "Plan to approve", title: "Fix the README", asked: "Fix the README: the README misses a line.", willDo: "The README gets the new line.",
 requirements: [{ id: "1", text: "The README gets the new line.", proof: "check", how: "Check: reads the README.", baseExpectation: "fails_today" }], requirementsMore: 0, requirementsTotal: 1,
 files: ["README.md"], filesMore: 0, wontTouch: [], risk: { word: "Low", reason: "one line of text" },
 rows: { changes: "1 file: README.md", risk: "Low: one line of text" }, nextStep: "After you approve, Rovara writes the code and opens a pull request. Nothing merges without you.", characters: 200, fullCharacters: 200, tooBig: false,
} as const;
const left = "Paste the six network checks into the pull request: the pull request text is written by Rovara, not by this plan.";
const draw = (view: unknown) => renderUi(h(MantineAppearance, { children: h(OneScreen, { one: PlanOneScreenSchema.parse(view) }) }));

it("lists what the plan does not do under 'Not in this plan', with the reason", () => {
 draw({ ...base, notInPlan: [left] });
 const block = screen.getByTestId("plan-not-in-plan");
 expect(block.textContent).toBe(left);
 expect(block.previousElementSibling!.textContent).toBe("Not in this plan");
});

it("has no such line when the plan covers every ask, and the card still reads a plan without the member", () => {
 draw(base);
 expect(screen.queryByTestId("plan-not-in-plan")).toBeNull();
 expect(screen.queryByText("Not in this plan")).toBeNull();
});

it("refuses an empty list and more lines than the plan holds", () => {
 expect(PlanOneScreenSchema.safeParse({ ...base, notInPlan: [] }).success).toBe(false);
 expect(PlanOneScreenSchema.safeParse({ ...base, notInPlan: Array.from({ length: 6 }, () => left.slice(0, 40)) }).success).toBe(false);
});
