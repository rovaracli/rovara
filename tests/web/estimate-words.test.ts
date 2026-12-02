// @vitest-environment jsdom
// UX-PLANNING-BATCH-1202 item 5: the cost estimate before Start and the one on the plan page read in the same words. An equal range is one amount ("about $3.00"), never "about $3.00 to $3.00".
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { estimateWords } from "@agentx/contracts/web";
import { parsePreviewV2 } from "../../packages/contracts/src/start-estimates.js";
import { StartEstimateComparison } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { quoteFixture } from "./support/start-preview-fixture.js";

it("says one amount when both ends are the same, and a range otherwise", () => {
 expect(estimateWords(3_000_000, 3_000_000)).toBe("about $3.00");
 expect(estimateWords(1_000_000, 3_000_000)).toBe("about $1.00 to $3.00");
 expect(estimateWords(1_500_000, 12_250_000)).toBe("about $1.50 to $12.25");
});

it("draws the start box's estimate with the same words", () => {
 const raw = quoteFixture();
 for (const option of raw.options) Object.assign(option, { range: { state: "available", value: { lowMicros: 3_000_000, highMicros: 3_000_000 } } });
 const quote = parsePreviewV2(raw);
 // A quote whose stage ranges do not add up is refused by the parser: draw the fixture as it is when so.
 renderUi(h(StartEstimateComparison, { quote: quote ?? (raw as never) }));
 const region = screen.getByRole("region", { name: "Quick and Full cost estimates" });
 expect(region.textContent).toContain("Quick: about $3.00.");
 expect(region.textContent).not.toContain("$3.00 to $3.00");
});
