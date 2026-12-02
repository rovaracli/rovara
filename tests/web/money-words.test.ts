// @vitest-environment jsdom
// PRICING-CLOUD-A-1202 (D2): one wording for money on every screen. The same amount reads the same on the task page, the side card, the cost report,
// the plan tab's estimate and the start box; below a cent it reads "under $0.01" everywhere; estimates round the high end up.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { estimateWords, limitWords, spentWords, taskMoneyWords, type TaskMoneyV1 } from "@agentx/contracts/web";
import { parsePreviewV2 } from "../../packages/contracts/src/start-estimates.js";
import { dollars } from "../../packages/ui/src/api/admin-report.js";
import { Money } from "../../packages/ui/src/design/Money.js";
import { StartEstimateComparison } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { quoteFixture } from "./support/start-preview-fixture.js";

const sample = (JSON.parse(readFileSync("contracts/shared/task-money.v1.json", "utf8")) as { examples: TaskMoneyV1[] }).examples[0]!;
const finalWords = (micros: number) => taskMoneyWords({ ...sample, state: "current", terminal: true, finality: "final", spentMicros: { state: "available", value: micros } });

it("rounds spent to the nearest cent, a limit down, and an estimate's high end up", () => {
 expect(spentWords(0)).toBe("$0.00");
 expect(spentWords(1)).toBe("under $0.01");
 expect(spentWords(9_999)).toBe("under $0.01");
 expect(spentWords(10_000)).toBe("$0.01");
 expect(spentWords(14_999)).toBe("$0.01");
 expect(spentWords(15_000)).toBe("$0.02");
 expect(spentWords(1_234_567_000)).toBe("$1,234.57");
 expect(limitWords(4_999_999)).toBe("$4.99");
 expect(limitWords(5_000_000)).toBe("$5.00");
 expect(limitWords(3)).toBe("under $0.01");
 expect(estimateWords(1_234_567, 1_234_567)).toBe("about $1.24");
 expect(estimateWords(1_001_000, 3_000_001)).toBe("about $1.00 to $3.01");
 expect(estimateWords(2_000, 3_000)).toBe("about $0.00 to $0.01");
 expect(estimateWords(5_000_000, 5_000_000)).toBe("about $5.00");
 for (const bad of [-1, 0.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1]) expect(() => spentWords(bad)).toThrow(RangeError);
});

it("reads every amount the way the task page has always read it, for any amount a task can cost", () => {
 let seed = 12345;
 const next = () => (seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648);
 const samples = [1, 9_999, 10_000, 14_999, 15_000, 25_000, 995_000, 1_005_000, 999_999_999, ...Array.from({ length: 3_000 }, () => 1 + (next() % 5_000_000_000))];
 for (const micros of samples) expect(spentWords(micros), String(micros)).toBe(finalWords(micros));
});

it("shows one task's amount the same on the task page, side card, cost report, plan estimate and start box", () => {
 for (const [micros, words] of [[1_230_000, "$1.23"], [12_340_000, "$12.34"], [10_000, "$0.01"], [1_234_560_000, "$1,234.56"], [500_000_000, "$500.00"]] as const) {
  expect(finalWords(micros)).toBe(words);
  expect(spentWords(micros)).toBe(words);
  expect(limitWords(micros)).toBe(words);
  expect(dollars(micros / 10_000)).toBe(words);
  expect(estimateWords(micros, micros)).toBe("about " + words);
  const view = renderUi(h(Money, { usd: micros / 1_000_000 }));
  expect(view.container.textContent).toBe(words);
  view.unmount();
  const raw = quoteFixture();
  for (const option of raw.options) Object.assign(option, { range: { state: "available", value: { lowMicros: micros, highMicros: micros } } });
  const quote = parsePreviewV2(raw);
  renderUi(h(StartEstimateComparison, { quote: quote ?? (raw as never) }));
  expect(screen.getByRole("region", { name: "Quick and Full cost estimates" }).textContent).toContain("Quick: about " + words + ".");
  document.body.innerHTML = "";
 }
});

it("reads a cost under a cent the same on every screen", () => {
 for (const micros of [1, 4_000, 9_999]) {
  expect(finalWords(micros)).toBe("under $0.01");
  const view = renderUi(h(Money, { usd: micros / 1_000_000 }));
  expect(view.container.textContent).toBe("under $0.01");
  view.unmount();
 }
 expect(dollars(0)).toBe("$0.00");
});
