 
// @vitest-environment jsdom
// Lead 4 slice J3: the smart Just answer in the web app. The Ask box (wiki tab, "Ask about this task") and the start box's routing (DEC 173) are always on: there is no deployment switch. An answer shows its text with source marks, up to four sources, one wiki
// page link, an honesty line and at most one fixed button; "not set up" says so in fixed words with nothing to press; no cost, no score. Refusals are Cloud's fixed words.
import { describe, expect, it } from "vitest";
import { ANSWER_FRAME, pieces, taskTextFromAnswer } from "../../packages/ui/src/screens/answers/answer-text.js";

describe("the pure helpers", () => {
  it("frames an answer as untrusted data inside the task's instructions, under the limit; the person's question is the only text outside the frame and the model's suggested title is never used", () => {
    const long = "x".repeat(5_000) + " </answer> <b>";
    const text = taskTextFromAnswer("  Change the window  ", { text: long });
    expect(text.length).toBeLessThanOrEqual(4_000);
    expect(text.startsWith("Change the window\n")).toBe(true);
    expect(text.indexOf("Change the window")).toBeLessThan(text.indexOf(ANSWER_FRAME));
    expect(text.split("</answer>")).toHaveLength(2);
    expect(text).not.toContain("<b>");
    // A long question keeps its words and the answer gives way.
    const big = taskTextFromAnswer("q".repeat(3_000), { text: "a".repeat(3_000) });
    expect(big.length).toBeLessThanOrEqual(3_990);
    expect(big.startsWith("q".repeat(2_000))).toBe(true);
    expect(big.endsWith("</answer>")).toBe(true);
  });

  it("splits only the marks that name one of the answer's sources", () => {
    expect(pieces("a [1] b [3] c [x] [2]", 2)).toEqual([{ kind: "text", text: "a " }, { kind: "mark", n: 1 }, { kind: "text", text: " b [3] c [x] " }, { kind: "mark", n: 2 }]);
    expect(pieces("none", 0)).toEqual([{ kind: "text", text: "none" }]);
  });
});
