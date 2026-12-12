// @vitest-environment jsdom
// UX-1203 task page: no stray "When , " in the plan's acceptance lines, a review's "is running" line over once the review is over, exploration misses and retried failures read as
// neutral (not red errors) without hiding anything, the old product name never shown, and one cost line on the session page.
import { expect, it } from "vitest";
import { plainEventText, plainNote } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { costLine, estimateRange } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";

it("GAP-1 shows the product as Rovara in progress lines, old saved ones included", () => {
 expect(plainNote("AgentX is running the security review on this candidate.", false)).toBe("Rovara is running the security review on the change.");
 expect(plainNote("Remote AgentX worker is running (3 progress events received).")).toBe("Remote Rovara worker is running (3 progress events received).");
 expect(plainEventText("AgentX is running the code review on this candidate.")).toBe("Rovara is running the code review on the change.");
});

const money = (spent: number, limit: number | undefined) => ({ version: 1, taskId: "t", currency: "USD", revision: 1, asOf: "2026-12-03T10:00:00.000Z", state: "current", finality: "provisional", terminal: false,
 spentMicros: { state: "available", value: spent }, stop: { taskMaximumMicros: limit === undefined ? { state: "unavailable" } : { state: "available", value: limit } }, unpricedCalls: { state: "available", value: 0 }, coverage: { awaitingUsageCalls: 0 } }) as never;

it("GAP-4 tells spent so far, the limit and the estimate on one line, and only what was served", () => {
 expect(estimateRange({ lowUsd: 0.5, highUsd: 2 })).toBe("about $0.50 to $2.00");
 expect(estimateRange({ lowUsd: 0.5 })).toBeUndefined();
 expect(costLine(money(1_230_000, 5_000_000), { lowUsd: 0.5, highUsd: 2 })).toBe("Cost: About $1.23 so far · limit $5.00 (estimate about $0.50 to $2.00)");
 expect(costLine(money(1_230_000, 5_000_000), undefined)).toBe("Cost: About $1.23 so far · limit $5.00");
 expect(costLine(undefined, { lowUsd: 1, highUsd: 3, runLimitUsd: 4 })).toBe("Cost unavailable · limit $4.00 (estimate about $1.00 to $3.00)");
 expect(costLine(undefined, undefined)).toBeUndefined();
 expect(costLine(money(20_000, undefined), undefined)).toBe("Cost: About $0.02 so far");
});

it("LIMIT-001 a task a limit stopped tells its spend as 'about', at cent precision, beside the limit", () => {
 const ended = (spent: number, limit: number) => ({ ...(money(spent, limit) as unknown as object), terminal: true, finality: "final" }) as never;
 expect(costLine(ended(22_765, 10_000), undefined, true, false, true)).toBe("Cost: about $0.02 · limit $0.01");
 expect(costLine(ended(22_765, 10_000), undefined, true, false, false)).toBe("Cost: $0.02 · limit $0.01");
 expect(costLine(money(22_765, 10_000), undefined, true, false, true)).toBe("Cost: About $0.02 so far · limit $0.01");
 expect(costLine(ended(7_000, 10_000), undefined, true, false, true)).toBe("Cost: under $0.01 · limit $0.01");
 expect(costLine(undefined, undefined, true, false, true)).toBeUndefined();
});

