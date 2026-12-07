// @vitest-environment jsdom
// Per-plan pricing, second part (Code PR 1832): the planning card ("Planning needs more than expected"), the plan card only a company owner or admin approves, the plan priced from the plan read from the
// task's `runEstimateFromPlan`, and the Start quote asked with `scopeLabels`. Old and new shapes both.
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router";
import { DecisionCardsViewReaderSchema, DeveloperTaskViewReaderSchema, KEEP_GOING_ADMIN_MAY_WORDS, KEEP_GOING_NEEDS_ADMIN_WORDS, PLAN_NEEDS_ADMIN_WORDS, keepGoingQuestion, planNeedsAdminWords, planningMoreQuestion } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { DecisionCard } from "../../packages/ui/src/design/DecisionCard.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { isKeepGoingCard, keepGoingOf, planNeedsAdmin, viewerMayKeepGoingBeyond, viewerMayNotApprovePlan, viewerMayNotKeepGoing } from "../../packages/ui/src/api/plan-cards.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ApprovalContext } from "../../packages/ui/src/screens/session/stream/ApprovalContext.js";
import { PlanTab } from "../../packages/ui/src/screens/session/PlanTab.js";
import { pricedFromPlan } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { renderUi } from "./support/render.js";

const views = (JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> }).views;
type CardJson = { evidence: unknown[]; actions: Array<{ kind: string }>; [key: string]: unknown };
type ViewJson = { cards: CardJson[] };
type Json = Record<string, unknown>;
const REJECT_REASONS = ["wrong_problem", "wrong_approach", "too_big", "missing_test", "not_now", "other"];

/** The card Code serves for planning that needs more than expected (project.ts): a spend card, Allow more and Close task, the figure only for a person who may see money. */
function planningView(options: { risk?: "low" | "medium" | "high"; member?: boolean; moreUsd?: number } = {}): unknown {
 const view = JSON.parse(JSON.stringify(views["approve_spend"])) as ViewJson;
 const card = view.cards[0]!, risk = options.risk ?? "low", moreUsd = options.moreUsd ?? 2;
 const base = "/v1/app/decisions/approve_spend/spr1";
 Object.assign(card, {
  question: planningMoreQuestion(options.member === true ? undefined : moreUsd),
  next: options.member === true ? { text: "Planning goes on once more is allowed." } : { text: "Planning goes on with " + `$${moreUsd.toFixed(2)} more.`, costUsd: moreUsd },
  evidence: [{ kind: "cost", label: "Planning", value: options.member === true ? "Used what was expected" : `Used what was expected; $${moreUsd.toFixed(2)} more asked`, state: "warning" }],
  risk, riskReasons: risk === "low" ? [] : ["Spend over $10."], friction: { expandEvidenceFirst: risk !== "low", secondPerson: false },
  actions: risk === "high" ? [{ kind: "open", label: "Open", href: "/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa?decision=approve_spend%3Aspr1", method: "GET" }]
   : [{ kind: "approve", label: "Allow more", href: base + "/approve", method: "POST" }, { kind: "reject", label: "Close task", href: base + "/reject", method: "POST" }, { kind: "open", label: "Open", href: "/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa?decision=approve_spend%3Aspr1", method: "GET" }],
  rejectReasons: risk === "high" ? [] : REJECT_REASONS,
 });
 return view;
}
/** The plan card above $25: the chip "Who approves", and no Approve for a person who may not approve it (or, high, for anyone). */
function planView(options: { viewerMay: boolean; risk?: "low" | "high"; shown?: boolean } = { viewerMay: true }): unknown {
 const view = JSON.parse(JSON.stringify(views["approve_plan"])) as ViewJson;
 const card = view.cards[0]!, high = options.risk === "high";
 card.evidence.push({ kind: "other", label: "Who approves", value: "A company owner or admin", state: "warning" });
 card.next = { text: "Builds in 12 to 25 minutes, This plan: usually about $20.00, up to $30.00, and opens a pull request.", ...(options.shown === false ? {} : { costUsd: 30 }) };
 if (high) { card.risk = "high"; card.friction = { expandEvidenceFirst: true, secondPerson: false }; }
 card.actions = card.actions.filter((action) => action.kind === "open" || action.kind === "request_changes" || (action.kind === "approve" && options.viewerMay && !high));
 return view;
}

function mount(view: unknown, handlers: { approve?: () => Promise<unknown>; reject?: () => Promise<unknown>; open?: () => Promise<void> } = {}) {
 const decision = readDecisions(DecisionCardsViewReaderSchema.parse(view))[0]!;
 const onApprove = vi.fn(handlers.approve ?? (async () => ({ kind: "decided" as const, outcome: "approved" as const })));
 const onReject = vi.fn(handlers.reject ?? (async () => ({ kind: "decided" as const, outcome: "rejected" as const })));
 const onOpenEvidence = vi.fn(handlers.open ?? (async () => undefined));
 const router = createMemoryRouter([{ path: "/", element: h(DecisionCard, { decision, actions: { onOpenEvidence, onApprove, onReject, onAuthorityRefused: () => false, onHasUnknownApproval: async () => false, onStale: () => undefined } as never }) }]);
 const ui = renderUi(h(AppHostProvider, { host: fakeHost().host, children: h(MantineAppearance, { children: h(RouterProvider, { router }) }) }));
 return { decision, onApprove, onReject, onOpenEvidence, close() { ui.unmount(); router.dispose(); } };
}

it("reads the planning card and the admin-only plan from the card's own words", () => {
 const planning = readDecisions(DecisionCardsViewReaderSchema.parse(planningView()))[0]!.card;
 expect(isKeepGoingCard(planning)).toBe(true);
 expect(isKeepGoingCard(readDecisions(DecisionCardsViewReaderSchema.parse(views["approve_spend"]))[0]!.card)).toBe(false);
 const plan = readDecisions(DecisionCardsViewReaderSchema.parse(planView({ viewerMay: false })))[0]!.card;
 expect(planNeedsAdmin(plan)).toBe(true);
 expect(viewerMayNotApprovePlan(plan)).toBe(true);
 expect(viewerMayNotApprovePlan(readDecisions(DecisionCardsViewReaderSchema.parse(planView({ viewerMay: true })))[0]!.card)).toBe(false);
 expect(planNeedsAdmin(readDecisions(DecisionCardsViewReaderSchema.parse(views["approve_plan"]))[0]!.card)).toBe(false);
});

it("reads the plan card's own needsAdmin flag first, and falls back to the chip when the flag is absent", () => {
 const card = (flag: unknown, viewerMay: boolean, risk: "low" | "high" = "low") => {
  const json = JSON.parse(JSON.stringify(planView({ viewerMay, risk }))) as ViewJson;
  // Code #1833 sends the flag and no chip; an older Code sends the chip and no flag.
  json.cards[0]!.evidence = json.cards[0]!.evidence.filter(chip => (chip as { label: string }).label !== "Who approves");
  if (flag !== undefined) json.cards[0]!.needsAdmin = flag;
  return readDecisions(DecisionCardsViewReaderSchema.parse(json))[0]!.card;
 };
 // The flag alone, with no chip.
 expect(planNeedsAdmin(card({ viewerMay: false }, false))).toBe(true);
 expect(viewerMayNotApprovePlan(card({ viewerMay: false }, false))).toBe(true);
 expect(planNeedsAdmin(card({ viewerMay: true }, true))).toBe(true);
 expect(viewerMayNotApprovePlan(card({ viewerMay: true }, true))).toBe(false);
 // On a high plan (no Approve for anyone) the flag now tells the person who may from the one who may not.
 expect(viewerMayNotApprovePlan(card({ viewerMay: false }, false, "high"))).toBe(true);
 expect(viewerMayNotApprovePlan(card({ viewerMay: true }, true, "high"))).toBe(false);
 // The flag wins over a chip and a missing Approve that would say otherwise.
 const flagged = JSON.parse(JSON.stringify(planView({ viewerMay: false }))) as ViewJson;
 flagged.cards[0]!.needsAdmin = { viewerMay: true };
 expect(viewerMayNotApprovePlan(readDecisions(DecisionCardsViewReaderSchema.parse(flagged))[0]!.card)).toBe(false);
 // No flag and no chip: an ordinary plan. A malformed flag reads as absent.
 expect(planNeedsAdmin(card(undefined, true))).toBe(false);
 expect(planNeedsAdmin(card({ viewerMay: "yes" }, true))).toBe(false);
 expect(viewerMayNotApprovePlan(card(undefined, true))).toBe(false);
 // No flag, the chip only (an older Code): as before.
 expect(viewerMayNotApprovePlan(readDecisions(DecisionCardsViewReaderSchema.parse(planView({ viewerMay: false })))[0]!.card)).toBe(true);
});

it("planning card: the question names the figure, Approve says Allow more, and Close task asks once before it closes", async () => {
 const s = mount(planningView({ moreUsd: 2 }));
 try {
  expect(document.body.textContent).toContain("Planning needs more than expected: allow up to $2.00 more?");
  expect(screen.getByRole("button", { name: "Allow more" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  expect(screen.queryByText("Not now", { selector: "summary" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Close task" }));
  expect(s.onReject).not.toHaveBeenCalled();
  expect(screen.getByTestId("close-task-ask").textContent).toContain("Close this task?");
  fireEvent.click(screen.getByRole("button", { name: "Keep it" }));
  expect(screen.queryByTestId("close-task-ask")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Close task" }));
  await act(async () => { fireEvent.click(screen.getAllByRole("button", { name: "Close task" }).at(-1)!); });
  expect(s.onReject).toHaveBeenCalledTimes(1);
  expect((s.onReject.mock.calls[0] as unknown[])[0]).toBe("other");
 } finally { s.close(); }
});

it("planning card: Allow more approves through the usual route", async () => {
 const s = mount(planningView());
 try {
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Allow more" })); });
  expect(s.onApprove).toHaveBeenCalledTimes(1);
 } finally { s.close(); }
});

it("planning card for a member names no figure", () => {
 const s = mount(planningView({ member: true }));
 try {
  expect(document.body.textContent).toContain("Planning needs more than expected: allow more?");
  expect(document.body.textContent).not.toMatch(/\$\d/);
  expect(screen.getByRole("button", { name: "Allow more" })).toBeTruthy();
 } finally { s.close(); }
});

it("planning card over $10 (medium): the evidence is opened before Allow more can be pressed", async () => {
 const s = mount(planningView({ risk: "medium", moreUsd: 12 }));
 try {
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Allow more" }).disabled).toBe(true);
  const panel = screen.getAllByText(/Open the evidence/u, { selector: "summary" })[0]!.closest("details")!;
  await act(async () => { panel.open = true; panel.dispatchEvent(new Event("toggle")); });
  expect(s.onOpenEvidence).toHaveBeenCalled();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Allow more" }).disabled).toBe(false);
 } finally { s.close(); }
});

it("planning card over $100 (high): the card only opens, no Allow more and no Close task", () => {
 const s = mount(planningView({ risk: "high", moreUsd: 120 }));
 try {
  expect(screen.queryByRole("button", { name: "Allow more" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Close task" })).toBeNull();
  expect(document.body.textContent).toContain("Planning needs more than expected: allow up to $120.00 more?");
 } finally { s.close(); }
});

it("an ordinary spend card keeps its Approve and Not now (the older shape)", () => {
 const s = mount(views["approve_spend"]);
 try {
  expect(screen.getByRole("button", { name: "Approve" })).toBeTruthy();
  expect(screen.getByText("Not now", { selector: "summary" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Close task" })).toBeNull();
 } finally { s.close(); }
});

it("plan above $25, viewer may approve: the chip says who approves, and Approve is there", () => {
 const s = mount(planView({ viewerMay: true }));
 try {
  expect(document.body.textContent).toContain("Who approves");
  expect(document.body.textContent).toContain("A company owner or admin");
  expect(screen.getByRole("button", { name: "Approve" })).toBeTruthy();
  expect(screen.queryByTestId("plan-needs-admin")).toBeNull();
 } finally { s.close(); }
});

it("plan above $25, viewer may not approve: no Approve button and a plain line that an owner or admin must", () => {
 const s = mount(planView({ viewerMay: false }));
 try {
  expect(document.body.textContent).toContain("A company owner or admin");
  expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  expect(screen.getByTestId("plan-needs-admin").textContent).toBe(planNeedsAdminWords(true));
 } finally { s.close(); }
});

it("plan above $25 for a member who sees no money: the line names the rule, not the figure", () => {
 const s = mount(planView({ viewerMay: false, shown: false }));
 try { expect(screen.getByTestId("plan-needs-admin").textContent).toBe(planNeedsAdminWords(false)); expect(document.body.textContent).not.toContain("more than $25"); } finally { s.close(); }
});

it("a refusal that needs an owner or admin shows Code's words for it", async () => {
 const s = mount(planView({ viewerMay: true }), { approve: async () => { throw new ApiError(403, "FORBIDDEN", "You can't do that."); } });
 try {
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Approve" })); });
  expect(document.body.textContent).toContain(PLAN_NEEDS_ADMIN_WORDS);
 } finally { s.close(); }
});

it("a plan below $25 keeps the older card: no chip, no line, a plain Approve", () => {
 const s = mount(views["approve_plan"]);
 try {
  expect(document.body.textContent).not.toContain("Who approves");
  expect(screen.getByRole("button", { name: "Approve" })).toBeTruthy();
  expect(screen.queryByTestId("plan-needs-admin")).toBeNull();
 } finally { s.close(); }
});

// The plan priced from its own plan: the task's `runEstimateFromPlan` (outside runEstimate); the card's words only for a Code that does not serve the field.
const PLAIN_NEXT = "Builds in 20 to 45 minutes, usually about $1.20, up to $2.80, and opens a pull request";
function approvalOf(nextText: string, task: Json) {
 const decision = { card: { kind: "approve_plan", next: { text: nextText, costUsd: 2.8 } }, tabs: undefined, details: [], choices: undefined } as never;
 const f = fakeHost(async () => ({ status: 404, body: {} }));
 return renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MantineAppearance, { children: h(ApprovalContext, { session: { money: undefined } as never, task: { taskId: "11111111-1111-4111-8111-111111111111", ...task } as never, decision }) }) }) }));
}
const ESTIMATE = { lowUsd: 1.2, highUsd: 2.8, runLimitUsd: 3.9, stopAtUsd: 3.9, basis: "default", samples: 0 };
it("the task's runEstimateFromPlan makes the plan card say 'This plan' even when the card's words do not", () => {
 approvalOf(PLAIN_NEXT, { runEstimate: ESTIMATE, runEstimateFromPlan: true });
 const text = screen.getByTestId("approval-cost").textContent ?? "";
 expect(text).toContain("This plan: usually about $1.20, up to $2.80");
 expect(text).toContain("Limit if you approve: $3.90 (spent so far plus up to)");
});
it("without the field and without the words, the older whole-task Estimate line stays", () => {
 approvalOf(PLAIN_NEXT, { runEstimate: ESTIMATE });
 expect(screen.getByTestId("approval-cost").textContent).toBe("Estimate: usually about $1.20, up to $2.80 · Planning limit $3.90");
});
it("an older build with the words only still reads as the plan's price (the fallback)", () => {
 approvalOf("Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request", { runEstimate: ESTIMATE });
 expect(screen.getByTestId("approval-cost").textContent).toContain("This plan: usually about $1.20, up to $2.80");
});
it("pricedFromPlan prefers the field and falls back to the words", () => {
 expect(pricedFromPlan({ runEstimateFromPlan: true }, undefined)).toBe(true);
 expect(pricedFromPlan({}, "This plan: about $2.00")).toBe(true);
 expect(pricedFromPlan({}, "about $2.00")).toBe(false);
 expect(pricedFromPlan(undefined, undefined)).toBe(false);
});
it("the plan panel reads the field too", () => {
 const task = { taskId: "11111111-1111-4111-8111-111111111111", runEstimate: ESTIMATE, runEstimateFromPlan: true, workflow: { state: "WAITING", stage: "PLAN_REVIEW", planContent: "# Plan\n\nDo it.", artifacts: [], path: "FULL" },
  planOneScreen: { problem: "p", approach: ["a"], files: [], filesMore: 0, risks: [], proof: [], tooBig: false, cost: "usually about $1.20, up to $2.80, 20 to 45 minutes" } } as never;
 const f = fakeHost(async () => ({ status: 404, body: {} }));
 renderUi(h(AppHostProvider, { host: f.host, children: h(PlanTab, { session: { you: { owner: false }, approvals: [], sessionId: "ses_aaaaaaaaaaaaaaaaaaaa", anchors: [] } as never, task }) }));
 expect(screen.getByTestId("plan-cost").textContent).toBe("This plan: usually about $1.20, up to $2.80");
 expect(screen.getByTestId("plan-limit").textContent).toBe("Limit if you approve: $3.90 (spent so far plus up to)");
});
it("the task reader keeps runEstimateFromPlan, and reads an unreadable one as absent", () => {
 const base: Json = { taskId: "11111111-1111-4111-8111-111111111111", title: "t", project: "web", status: "RUNNING", startingRevision: 1, client: "web", shared: false, createdAt: "2026-12-03T10:00:00.000Z", updatedAt: "2026-12-03T10:00:00.000Z", events: [] };
 const read = (extra: Json) => DeveloperTaskViewReaderSchema.safeParse({ ...base, ...extra });
 const withFlag = read({ runEstimateFromPlan: true }), odd = read({ runEstimateFromPlan: "yes" }), without = read({});
 expect(without.success, JSON.stringify(without.error?.issues)).toBe(true);
 expect((withFlag.data as Json | undefined)?.["runEstimateFromPlan"]).toBe(true);
 expect(odd.success).toBe(true);
 expect((odd.data as Json | undefined)?.["runEstimateFromPlan"]).toBeUndefined();
 expect((without.data as Json | undefined)?.["runEstimateFromPlan"]).toBeUndefined();
});

/**
 * The card Code serves when a task reaches its limit (owner decisions 2026-12-06, Code PR 1923 as merged): an ordinary spend card whose question opens "Keep going?", with the chip "Task limit: Reached; $X more asked" and, when the
 * amount would take the task past twice its limit, the chip "Who answers". There is no member for it on the card: a person who may not answer has no Keep going button, an admin who may has one.
 */
function keepGoingView(options: { moreUsd?: number; past2x?: { viewerMay: boolean }; member?: boolean } = {}): unknown {
 const view = JSON.parse(JSON.stringify(views["approve_spend"])) as ViewJson;
 const card = view.cards[0]!, moreUsd = options.moreUsd ?? 5, base = "/v1/app/decisions/approve_spend/spr1";
 const open = { kind: "open", label: "Open", href: "/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa?decision=approve_spend%3Aspr1", method: "GET" };
 Object.assign(card, {
  question: keepGoingQuestion(options.member === true ? undefined : moreUsd),
  next: { text: options.past2x?.viewerMay === false ? "This would take the task past twice its limit, so a company owner or admin has to answer. Close the task instead to end it." : "The task goes on from where it stopped. Close the task instead to end it." },
  evidence: [{ kind: "cost", label: "Task limit", value: options.member === true ? "Reached" : `Reached; $${moreUsd.toFixed(2)} more asked`, state: "warning" }, ...(options.past2x === undefined ? [] : [{ kind: "other", label: "Who answers", value: "A company owner or admin", state: "warning" }])],
  risk: "low", riskReasons: [], friction: { expandEvidenceFirst: false, secondPerson: false },
  actions: options.past2x?.viewerMay === false ? [{ kind: "reject", label: "Close task", href: base + "/reject", method: "POST" }, open]
   : [{ kind: "approve", label: "Keep going", href: base + "/approve", method: "POST" }, { kind: "reject", label: "Close task", href: base + "/reject", method: "POST" }, open],
  rejectReasons: REJECT_REASONS,
 });
 return view;
}
const keepGoingCardOf = (options: Parameters<typeof keepGoingView>[0] = {}) => readDecisions(DecisionCardsViewReaderSchema.parse(keepGoingView(options)))[0]!.card;

it("keep going, the task's owner (up to twice the limit): the question and the chip name the step amount, the button says Keep going, and it approves through the usual route; no admin line", async () => {
 const card = keepGoingCardOf({ moreUsd: 7.5 });
 expect(isKeepGoingCard(card)).toBe(true);
 expect(keepGoingOf(card)).toEqual({ moreUsd: 7.5 });
 expect(viewerMayNotKeepGoing(card)).toBe(false);
 expect(viewerMayKeepGoingBeyond(card)).toBe(false);
 const s = mount(keepGoingView({ moreUsd: 7.5 }));
 try {
  expect(document.body.textContent).toContain("Keep going? This task reached its limit. Add $7.50 more?");
  expect(screen.getByRole("button", { name: "Keep going" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Close task" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Allow more" })).toBeNull();
  expect(screen.queryByTestId("keep-going-needs-admin")).toBeNull();
  expect(screen.queryByTestId("keep-going-admin-may")).toBeNull();
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Keep going" })); });
  expect(s.onApprove).toHaveBeenCalledTimes(1);
 } finally { s.close(); }
});

it("keep going for a person who may not see money names no figure", () => {
 const s = mount(keepGoingView({ member: true }));
 try {
  expect(document.body.textContent).toContain("Keep going? This task reached its limit.");
  expect(document.body.textContent).not.toMatch(/\$\d/);
  expect(keepGoingOf(keepGoingCardOf({ member: true }))).toEqual({});
 } finally { s.close(); }
});

it("past twice the limit, an admin (company owner, company admin or the project's admin) sees the card with Keep going and a line that says why; the task's owner or a member sees no Keep going button", async () => {
 const adminCard = keepGoingCardOf({ past2x: { viewerMay: true } });
 expect(keepGoingOf(adminCard)).toEqual({ moreUsd: 5, needsAdmin: { viewerMay: true } });
 expect(viewerMayKeepGoingBeyond(adminCard)).toBe(true);
 const admin = mount(keepGoingView({ past2x: { viewerMay: true } }));
 try {
  expect(screen.getByRole("button", { name: "Keep going" })).toBeTruthy();
  expect(screen.getByTestId("keep-going-admin-may").textContent).toContain(KEEP_GOING_ADMIN_MAY_WORDS);
  expect(screen.queryByTestId("keep-going-needs-admin")).toBeNull();
  // On a list the admin may not own the task and only its owner closes it: the card offers Keep going and the link, not a Close that would be refused.
  expect(screen.queryByRole("button", { name: "Close task" })).toBeNull();
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Keep going" })); });
  expect(admin.onApprove).toHaveBeenCalledTimes(1);
 } finally { admin.close(); }
 const blockedCard = keepGoingCardOf({ past2x: { viewerMay: false } });
 expect(keepGoingOf(blockedCard)).toEqual({ moreUsd: 5, needsAdmin: { viewerMay: false } });
 expect(viewerMayNotKeepGoing(blockedCard)).toBe(true);
 const owner = mount(keepGoingView({ past2x: { viewerMay: false } }));
 try {
  expect(screen.getByTestId("keep-going-needs-admin").textContent).toContain(KEEP_GOING_NEEDS_ADMIN_WORDS);
  expect(screen.queryByRole("button", { name: "Keep going" })).toBeNull();
  expect(screen.queryByTestId("keep-going-admin-may")).toBeNull();
  expect(screen.getByRole("button", { name: "Close task" })).toBeTruthy();
 } finally { owner.close(); }
});

it("a refused answer past twice the limit names who may answer, and an older Code (no chips) draws today's plain spend card; a card that still carries a keepGoing member is read from it first", async () => {
 const refuse = async () => { throw new ApiError(403, "FORBIDDEN", "forbidden"); };
 const owner = mount(keepGoingView({ past2x: { viewerMay: false } }), { reject: refuse });
 try {
  fireEvent.click(screen.getByRole("button", { name: "Close task" }));
  await act(async () => { fireEvent.click(screen.getAllByRole("button", { name: "Close task" }).at(-1)!); });
  expect(screen.getByRole("alert").textContent).toContain(KEEP_GOING_NEEDS_ADMIN_WORDS);
 } finally { owner.close(); }
 const plain = readDecisions(DecisionCardsViewReaderSchema.parse(views["approve_spend"]))[0]!.card;
 expect(isKeepGoingCard(plain)).toBe(false);
 expect(keepGoingOf(plain)).toBeUndefined();
 expect(viewerMayNotKeepGoing(plain)).toBe(false);
 expect(viewerMayKeepGoingBeyond(plain)).toBe(false);
 // A "Blocked" limit chip on an ordinary spend card is not a Keep going card.
 const blockedChip = JSON.parse(JSON.stringify(views["approve_spend"])) as ViewJson;
 blockedChip.cards[0]!.evidence = [{ kind: "cost", label: "Task limit", value: "Blocked", state: "warning" }];
 expect(keepGoingOf(readDecisions(DecisionCardsViewReaderSchema.parse(blockedChip))[0]!.card)).toBeUndefined();
 const flagged = JSON.parse(JSON.stringify(views["approve_spend"])) as ViewJson;
 flagged.cards[0]!.keepGoing = { moreUsd: 6, needsAdmin: { viewerMay: false } };
 expect(keepGoingOf(readDecisions(DecisionCardsViewReaderSchema.parse(flagged))[0]!.card)).toEqual({ moreUsd: 6, needsAdmin: { viewerMay: false } });
});

it("a malformed keepGoing flag reads as absent, and the card is then a plain spend card", () => {
 for (const flag of [null, "yes", { moreUsd: "5" }, { moreUsd: -1 }, { moreUsd: Number.POSITIVE_INFINITY }]) {
  const json = JSON.parse(JSON.stringify(views["approve_spend"])) as ViewJson;
  json.cards[0]!.keepGoing = flag;
  const card = readDecisions(DecisionCardsViewReaderSchema.parse(json))[0]!.card;
  expect(keepGoingOf(card)).toBeUndefined();
  expect(isKeepGoingCard(card)).toBe(false);
 }
});
