// @vitest-environment jsdom
// UX-PLANNING-BATCH-1202 item 1: the plan card lists what the request asked for and the plan does not do ("Not in this plan"), one line each with its reason; a plan that covers every ask has no such line.
import { expect, it } from "vitest";
import { PlanOneScreenSchema } from "@agentx/contracts";

const base = {
 kind: "plan", label: "Plan to approve", title: "Fix the README", asked: "Fix the README: the README misses a line.", willDo: "The README gets the new line.",
 requirements: [{ id: "1", text: "The README gets the new line.", proof: "check", how: "Check: reads the README.", baseExpectation: "fails_today" }], requirementsMore: 0, requirementsTotal: 1,
 files: ["README.md"], filesMore: 0, wontTouch: [], risk: { word: "Low", reason: "one line of text" },
 rows: { changes: "1 file: README.md", risk: "Low: one line of text" }, nextStep: "After you approve, Rovara writes the code and opens a pull request. Nothing merges without you.", characters: 200, fullCharacters: 200, tooBig: false,
} as const;
const left = "Paste the six network checks into the pull request: the pull request text is written by Rovara, not by this plan.";

it("refuses an empty list and more lines than the plan holds", () => {
 expect(PlanOneScreenSchema.safeParse({ ...base, notInPlan: [] }).success).toBe(false);
 expect(PlanOneScreenSchema.safeParse({ ...base, notInPlan: Array.from({ length: 6 }, () => left.slice(0, 40)) }).success).toBe(false);
});
