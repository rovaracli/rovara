// TITLE-CUT-1202: a task title that is too long for a row is cut at the end of a whole word, with an ellipsis; the full title is on hover.
import { expect, it } from "vitest";
import { cutAtWord } from "../../packages/ui/src/text/title-words.js";

it("TITLE-CUT-1202 leaves a title that fits as it is", () => {
 expect(cutAtWord("Fix duplicate refunds")).toBe("Fix duplicate refunds");
 expect(cutAtWord("  padded  ")).toBe("padded");
 expect(cutAtWord("x".repeat(80))).toBe("x".repeat(80));
});

it("TITLE-CUT-1202 cuts at a word boundary with an ellipsis, never inside a word", () => {
 const title = "Add the retry logic to the payment webhook handler";
 expect(cutAtWord(title, 30)).toBe("Add the retry logic to the…");
 for (let max = 8; max < title.length; max += 1) {
  const cut = cutAtWord(title, max);
  expect(Array.from(cut).length).toBeLessThanOrEqual(max);
  expect(cut.endsWith("…")).toBe(true);
  expect(title.startsWith(cut.slice(0, -1))).toBe(true);
  const next = title.charAt(cut.length - 1);
  expect(next === " " || next === "").toBe(true);
 }
});

it("TITLE-CUT-1202 drops the punctuation left at the cut and cuts a single long word where it must", () => {
 expect(cutAtWord("Update the docs, then the changelog entry", 20)).toBe("Update the docs…");
 expect(cutAtWord("Supercalifragilisticexpialidocious", 10)).toBe("Supercali…");
});
