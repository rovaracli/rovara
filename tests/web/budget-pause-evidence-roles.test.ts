// PRICING-CLOUD-A-1202 Opus review (owner decision 10, Z117): the pause card shows a monthly limit amount to a member only when it is their own
// person limit; a company or project monthly limit amount is shown to an administrator only. The task's own cost and the reset show to everyone.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import type { TaskMoneyV1 } from "@agentx/contracts/web";
import { viewerTime } from "../../packages/ui/src/design/viewer-time.js";
import { budgetPauseEvidence } from "../../packages/ui/src/screens/session/budget-pause-evidence.js";

const av = <T>(value: T) => ({ state: "available" as const, value });
const pausedBy = (scope: "company_month" | "project_month" | "person_month"): TaskMoneyV1 => {
 const money = (JSON.parse(readFileSync("contracts/shared/task-money.v1.json", "utf8")) as { examples: TaskMoneyV1[] }).examples[0]!;
 const stop: TaskMoneyV1["stop"] = { ...money.stop, bindingScope: av(scope), limits: [{ scope, maximumMicros: av(123_456_789), availableMicros: av(0), heldMicros: av(0), resetAt: av("2026-12-01T00:00:00.000Z") }] };
 return { ...money, stop, spentMicros: av(4_980_000) } as TaskMoneyV1;
};

it.each([
 ["company_month", false, false], ["project_month", false, false], ["person_month", false, true],
 ["company_month", true, true], ["project_month", true, true], ["person_month", true, true],
] as const)("%s limit, admin=%s: limit amount shown=%s; own cost and reset always shown", (scope, admin, shown) => {
 const { evidence } = budgetPauseEvidence({ scope: "budget", money: pausedBy(scope), admin });
 expect(evidence.kind).toBe("monthly_limit_refusal");
 const text = JSON.stringify(evidence);
 expect(text.includes("$123.45")).toBe(shown);
 if (!shown) expect(evidence).not.toHaveProperty("allowance");
 expect(text).toContain("$4.98 spent on this task so far");
 // In the viewer's own time and zone (never a fixed UTC date).
 expect(text).toContain(viewerTime(new Date("2026-12-01T00:00:00.000Z"), { month: "long", day: "numeric" }));
 expect(text).not.toContain("UTC");
});
