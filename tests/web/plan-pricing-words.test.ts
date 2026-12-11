// @vitest-environment jsdom
// Per-plan pricing (Code PR 1832) in the web app: the two sentences Code says of a price (mirrored here, pinned to the same strings), the plan card and plan panel for both shapes (a plan priced from its own plan, and the older
// whole-task estimate), the Start quote's planning-only Full path, and what a member never sees.
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { PLANNING_REST_LINE, isPricedFromPlanText, planEstimateWords, planningEstimateWords, memberPreview, plannedOnly, parsePreviewV2, restrictPreviewV2 } from "@agentx/contracts/web";
import { ApprovalContext } from "../../packages/ui/src/screens/session/stream/ApprovalContext.js";
import { PlanChoices } from "../../packages/ui/src/design/PlanChoices.js";
import { initialPick } from "../../packages/ui/src/api/plan-pick.js";
import { PlanTab } from "../../packages/ui/src/screens/session/PlanTab.js";
import { StartEstimateComparison, quoteCostSummary, startUpTo } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { approvalCostLine, planPricedCostLines } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { plannedQuoteFixture, quoteFixture } from "./support/start-preview-fixture.js";

it("pins the wording Code's planningEstimateWords and planEstimateWords give (packages/contracts/src/money-words.ts there)", () => {
 expect(planningEstimateWords(0.6)).toBe("Planning: up to about $0.60");
 expect(planningEstimateWords(0.601)).toBe("Planning: up to about $0.61");
 expect(planEstimateWords(1.2, 2.8)).toBe("This plan: usually about $1.20, up to $2.80");
 expect(planEstimateWords(3, 3)).toBe("This plan: about $3.00");
 expect(planEstimateWords(undefined, 2.8)).toBe("This plan: about $2.80");
 expect(planEstimateWords(5, 2.8)).toBe("This plan: about $2.80");
 expect(PLANNING_REST_LINE).toBe("The rest is priced from the plan, before any code changes.");
});

it("reads the plan's own price from Code's words, not from a flag the task view drops", () => {
 expect(isPricedFromPlanText("Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request")).toBe(true);
 expect(isPricedFromPlanText("This plan: usually about $1.20, up to $2.80, 20 to 45 minutes")).toBe(true);
 expect(isPricedFromPlanText("Builds in 20 to 45 minutes, usually about $1.20, up to $2.80, and opens a pull request")).toBe(false);
 expect(isPricedFromPlanText("updated after planning: usually about $1.20, up to $2.80")).toBe(false);
 expect(isPricedFromPlanText(undefined)).toBe(false);
});

it("words the plan card's cost lines: the plan's price and the limit approving sets, only what Code served", () => {
 expect(planPricedCostLines({ lowUsd: 1.2, highUsd: 2.8, runLimitUsd: 4 }, { limitUsd: 4.5 })).toEqual(["This plan: usually about $1.20, up to $2.80", "Limit if you approve: $4.50 (spent so far plus up to)"]);
 // No limit on the card: the estimate's own limit (Code worked it out: spent so far plus up to) stands.
 expect(planPricedCostLines({ lowUsd: 1.2, highUsd: 2.8, runLimitUsd: 4 }, {})).toEqual(["This plan: usually about $1.20, up to $2.80", "Limit if you approve: $4.00 (spent so far plus up to)"]);
 // The card's up-to figure alone (no estimate on the task): the price says the one amount; no limit is guessed.
 expect(planPricedCostLines(undefined, { highUsd: 2.8 })).toEqual(["This plan: about $2.80"]);
 expect(planPricedCostLines(undefined, {})).toEqual([]);
 // The older whole-task line is untouched.
 expect(approvalCostLine(undefined, { lowUsd: 1, highUsd: 3, runLimitUsd: 6 })).toBe("Estimate: usually about $1.00, up to $3.00 · Planning limit $6.00");
});

const card = (nextText: string, extra: Record<string, unknown> = {}) => ({ card: { kind: "approve_plan", next: { text: nextText, ...extra }, ...("runLimit" in extra ? { runLimit: extra["runLimit"] } : {}) }, tabs: undefined, details: [], choices: undefined }) as never;
function renderApproval(decision: never, estimate: unknown) {
 const f = fakeHost(async () => ({ status: 404, body: {} })), client = createQueryClient();
 return renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client, children: h(MantineAppearance, { children: h(ApprovalContext, { session: { money: undefined } as never, task: { taskId: "11111111-1111-4111-8111-111111111111", ...(estimate === undefined ? {} : { runEstimate: estimate }) } as never, decision }) }) }) }));
}
it("the plan card says 'This plan' and the limit if you approve when the plan was priced from its own plan", () => {
 renderApproval(card("Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request", { costUsd: 2.8, runLimit: { currentUsd: 1, proposedUsd: 3.9 } }), { lowUsd: 1.2, highUsd: 2.8, runLimitUsd: 3.9, stopAtUsd: 3.9, basis: "default", samples: 0 });
 const text = screen.getByTestId("approval-cost").textContent ?? "";
 expect(text).toContain("This plan: usually about $1.20, up to $2.80");
 expect(text).not.toMatch(/Estimate:|updated after planning/);
 // The card's own choices say the limit, so this block does not say it a second time.
 expect(text).not.toContain("Limit if you approve");
});
it("says the limit from the estimate when the card carries none of its own", () => {
 renderApproval(card("Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request", { costUsd: 2.8 }), { lowUsd: 1.2, highUsd: 2.8, runLimitUsd: 3.9, stopAtUsd: 3.9, basis: "default", samples: 0 });
 expect(screen.getByTestId("approval-cost").textContent).toContain("Limit if you approve: $3.90 (spent so far plus up to)");
});
function renderChoices(nextText: string) {
 const decision = { card: { id: "approve_plan:11111111-1111-4111-8111-111111111111", kind: "approve_plan", next: { text: nextText }, runLimit: { currentUsd: 1, proposedUsd: 3.9 } }, tabs: undefined, details: [], choices: undefined } as never;
 return renderUi(h(MantineAppearance, { children: h(PlanChoices, { decision, pick: initialPick(undefined), onPick: () => undefined, disabled: false }) }));
}
it("the card's choices say the limit once, as 'Limit if you approve', in place of the now / once you approve line", () => {
 renderChoices("Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request");
 const text = screen.getByTestId("plan-choices").textContent ?? "";
 expect(text).toContain("Limit if you approve: $3.90 (spent so far plus up to)");
 expect(text).not.toContain("Task limit:");
 expect(text).toContain("I agree Rovara may spend up to $3.90 on this task.");
});
it("the card's choices keep the older now / once you approve line for a whole-task estimate", () => {
 renderChoices("Builds in about 25 minutes, about $3.10, opens a pull request");
 const text = screen.getByTestId("plan-choices").textContent ?? "";
 expect(text).toContain("Task limit: $1.00 now, $3.90 once you approve.");
 expect(text).not.toContain("Limit if you approve");
});
it("leaves the limit line out when Code served no limit, rather than guessing one", () => {
 renderApproval(card("Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request", { costUsd: 2.8 }), undefined);
 const text = screen.getByTestId("approval-cost").textContent ?? "";
 expect(text).toBe("This plan: about $2.80");
});
it("keeps the older card: no 'This plan' words, so the one Estimate line with its limit", () => {
 renderApproval(card("Builds in about 25 minutes, about $3.10, opens a pull request", { costUsd: 3.1 }), { lowUsd: 1.2, highUsd: 3.1, runLimitUsd: 6.2, stopAtUsd: 6.2, basis: "default", samples: 0 });
 expect(screen.getByTestId("approval-cost").textContent).toBe("Estimate: usually about $1.20, up to $3.10 · Planning limit $6.20");
});
it("shows a member no dollars: no estimate, no card cost, so no cost lines at all", () => {
 renderApproval(card("Rovara builds the change and opens a pull request"), undefined);
 expect(screen.queryByTestId("approval-cost")).toBeNull();
 expect(screen.queryByTestId("approval-context")).toBeNull();
});

const taskOf = (cost: string | undefined, runLimitUsd: number, state = "WAITING") => ({
 taskId: "11111111-1111-4111-8111-111111111111",
 runEstimate: { lowUsd: 1.2, highUsd: 2.8, runLimitUsd, stopAtUsd: runLimitUsd, basis: "default", samples: 0 },
 workflow: { state, stage: "PLAN_REVIEW", planContent: "# Plan\n\nDo it.", artifacts: [], path: "FULL" },
 planOneScreen: cost === undefined ? undefined : { kind: "plan", label: "Plan to approve", title: "t", asked: "p", willDo: "a", requirements: [{ id: "1", text: "a", proof: "check", how: "Check: a.", baseExpectation: "none" }], requirementsMore: 0, requirementsTotal: 1, files: [], filesMore: 0, wontTouch: [], risk: { word: "Low", reason: "x" }, rows: { changes: "No file named", risk: "Low: x", cost }, nextStep: "n", characters: 10, fullCharacters: 10, tooBig: false },
}) as never;
const session = { you: { owner: false }, approvals: [], sessionId: "ses_aaaaaaaaaaaaaaaaaaaa", anchors: [] } as never;
function renderPlan(task: never) {
 const f = fakeHost(async () => ({ status: 404, body: {} }));
 return renderUi(h(AppHostProvider, { host: f.host, children: h(PlanTab, { session, task }) }));
}
it("the plan panel gives the plan's price and the limit if you approve while the plan waits (priced from the plan)", () => {
 renderPlan(taskOf("This plan: usually about $1.20, up to $2.80, 20 to 45 minutes", 3.9));
 expect(screen.getByTestId("plan-cost").textContent).toBe("This plan: usually about $1.20, up to $2.80");
 expect(screen.getByTestId("plan-limit").textContent).toBe("Limit if you approve: $3.90 (spent so far plus up to)");
 expect(document.body.textContent).not.toContain("Estimated cost");
});
it("the plan panel calls it the task limit once the plan is no longer waiting for approval", () => {
 renderPlan(taskOf("This plan: usually about $1.20, up to $2.80, 20 to 45 minutes", 3.9, "RUNNING"));
 expect(screen.getByTestId("plan-cost").textContent).toBe("This plan: usually about $1.20, up to $2.80");
 expect(screen.queryByTestId("plan-limit")).toBeNull();
 expect(document.body.textContent).toContain("Task limit: $3.90");
});
it("the plan panel keeps the older words for a whole-task estimate", () => {
 renderPlan(taskOf("updated after planning: about $1.20 to $2.80, 20 to 45 minutes", 5.6));
 expect(document.body.textContent).toContain("Estimated cost: about $1.20 to $2.80");
 expect(document.body.textContent).toContain("Task limit: $5.60");
 expect(screen.queryByTestId("plan-cost")).toBeNull();
 expect(document.body.textContent).not.toContain("Limit if you approve");
});

it("the Start quote with build, test and review not included reads as planning only, for the owner and for a member's copy (which has no figure)", () => {
 const quote = parsePreviewV2(plannedQuoteFixture())!;
 expect(quote).toBeDefined();
 expect(plannedOnly(quote.options[1])).toBe(true);
 expect(plannedOnly(quote.options[0])).toBe(false);
 const member = memberPreview(restrictPreviewV2(quote), quote);
 expect(plannedOnly(member.options[1])).toBe(true);
 expect(plannedOnly(member.options[0])).toBe(false);
 // The member's Full copy carries no range (so no planning dollars), still parses as Cloud reads it back, and a member's Quick range is untouched.
 expect(member.options[1].range).toEqual({ state: "unavailable", reason: "not_applicable" });
 expect(member.options[0].range).toEqual(quote.options[0].range);
 expect(parsePreviewV2(JSON.parse(JSON.stringify(member)))).toBeDefined();
 expect(quoteCostSummary(member)).toBe("Just do it: usually about $1.00, up to $3.00; Plan first: priced from the plan");
 expect(quoteCostSummary(quote)).toBe("Just do it: usually about $1.00, up to $3.00; Plan first: Planning: up to about $0.60");
 expect(startUpTo(quote, "full")).toBeUndefined();
 expect(startUpTo(quote, "quick")).toBe("$3.00");
 renderUi(h(StartEstimateComparison, { quote }));
 expect(screen.getByTestId("start-planning-only").textContent).toBe("Plan first: Planning: up to about $0.60.The rest is priced from the plan, before any code changes.");
});
it("the older quote (every stage included) is not planning only and reads as before", () => {
 const quote = parsePreviewV2(quoteFixture())!;
 expect(plannedOnly(quote.options[1])).toBe(false);
 expect(plannedOnly(memberPreview(restrictPreviewV2(quote), quote).options[1])).toBe(false);
 expect(quoteCostSummary(quote)).toBe("Just do it: usually about $1.00, up to $3.00; Plan first: usually about $4.00, up to $10.00");
 expect(startUpTo(quote, "full")).toBe("$10.00");
});

// Code labels the path itself when Cloud asks with `scopeLabels` (Code PR 1832): `scope: "planning"` is read before the stage list is.
it("the Start quote labelled scope 'planning' reads as planning only, and a labelled member copy keeps no figure", () => {
 const labelled = plannedQuoteFixture() as { options: Array<{ scope: string; stages: Array<{ included: boolean }> }> };
 labelled.options[1]!.scope = "planning";
 const quote = parsePreviewV2(labelled)!;
 expect(plannedOnly(quote.options[1])).toBe(true);
 expect(plannedOnly(quote.options[0])).toBe(false);
 // The label alone is enough: a copy with no stage list (the member's) still reads as planning only.
 expect(plannedOnly({ ...quote.options[1], stages: [] })).toBe(true);
 const member = memberPreview(restrictPreviewV2(quote), quote);
 expect(member.options[1].scope).toBe("planning");
 expect(member.options[1].range).toEqual({ state: "unavailable", reason: "not_applicable" });
 expect(quoteCostSummary(member)).toBe("Just do it: usually about $1.00, up to $3.00; Plan first: priced from the plan");
});
