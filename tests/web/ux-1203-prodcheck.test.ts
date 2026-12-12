// @vitest-environment jsdom
// Prod check 1203 UX: the estimate in Code's "about $X to $Y" words, one-step Start, stale waiting tasks set apart, claims and cost on approval cards, folded meta labels,
// a neutral tool misuse, "Approved" saying what was approved, and a neutral "no files named yet".
import { expect, it } from "vitest";
import { parsePreviewV2 } from "@agentx/contracts/web";
import { startRange } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { rangeWords } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import { chipWords } from "../../packages/ui/src/design/DecisionCard.js";
import { quoteFixture } from "./support/start-preview-fixture.js";


it("P1203-1 tells an estimate as one range, about the low end to the high end", () => {
 expect(rangeWords(970_000, 2_960_000)).toBe("about $0.97 to $2.96");
 expect(rangeWords(3_000_000, 3_000_000)).toBe("about $3.00");
 expect(rangeWords(4_000_000, 9_851_000)).toBe("about $4.00 to $9.86");
});

it("P1203-2 names what the chosen path should cost, as one range, for the Start button", () => {
 const quote = parsePreviewV2(quoteFixture())!;
 expect(startRange(quote, "quick")).toBe("about $1.00 to $3.00");
 expect(startRange(quote, "full")).toBe("about $4.00 to $10.00");
});





it("P1203-9 reads zero files named as neutral words", () => {
 expect(chipWords({ kind: "other", label: "Files named", value: "0 files", state: "unknown" })).toEqual({ label: "Files", value: "No files named yet" });
 expect(chipWords({ kind: "other", label: "Files named", value: "1 file", state: "unknown" })).toEqual({ label: "Files named", value: "1 file" });
});

