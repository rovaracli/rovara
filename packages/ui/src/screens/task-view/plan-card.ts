// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 sections 3.5 to 3.8): the plan card Code serves, and the one place the page reads it. CLOUD NEVER COMPUTES THE CARD: Code builds it from the plan document
// (the extended `PlanOneScreenSchema` with `proofInWords`, Code lane `m2/op-plan-card-1210`, not pushed when this was written) and Cloud draws what it was sent. This file is the MINIMAL INTERFACE this page
// assumes of that card, defined here so the page can be built before the vendored contracts carry it (vendor/contracts predate it). Reconcile with Code's schema when the lane lands: replace `PlanCard`
// and `readPlanCard` with an import of Code's schema, keep `planCardOf` as the one place that says where in the view the card is.
//
// Where the card is: the task view's `planCard` member, present while the task waits for a plan, design or requirements approval. Absent: this Code does not serve it, and the page keeps the action box.
// Every field is read tolerantly: a malformed requirement drops itself; a card with no restatement is no card (the page keeps the action box), never a half-drawn one.
import type { OneTaskView } from "@agentx/contracts/web";

/** How a requirement's check relates to today's code (the table in section 3.6): a new test fails today and must pass after; a guard passes today and must keep passing. */
export const BASE_EXPECTATIONS = ["fails_today", "keeps_passing"] as const;
export type BaseExpectation = (typeof BASE_EXPECTATIONS)[number];
/** Why a requirement has no check: it is about looks (the person judges by pictures), or nothing is planned (it will read Not proven). */
export const NO_CHECK_KINDS = ["appearance", "other"] as const;
export type NoCheckKind = (typeof NO_CHECK_KINDS)[number];
/** A permission requirement is either "the person can't see it" (hidden) or "is refused" (the server says no). The card shows the two apart. */
export const ACCESS_KINDS = ["cannot_see", "is_refused"] as const;
export type AccessKind = (typeof ACCESS_KINDS)[number];
export const RISK_WORDS = ["Low", "Medium", "High"] as const;
export type RiskWord = (typeof RISK_WORDS)[number];

/**
 * One question the approval puts to the person (Code API 1.46: the form of the move; its answers go back as the press's `values`, keyed by `id`): a line of text (a plan approval's reason), or a choice (the run
 * limit to accept, the parts the plan leaves out, each ticked as a box when it has the one option). Code writes the questions and checks the answers; Cloud draws them and sends what was given.
 */
export type PlanCardField =
 | { kind: "text"; id: string; label: string; required: boolean; max: number }
 | { kind: "choice"; id: string; label: string; required: boolean; heading?: string | undefined; lines: string[]; options: Array<{ value: string; label: string }> };
export const REASON_FIELD_ID = "reason";
/** The one question a high risk plan always puts, whether or not Code's card spells the form out (Code API 1.46: a high risk plan is approved with a line on why). */
export const HIGH_RISK_REASON: PlanCardField = { kind: "text", id: REASON_FIELD_ID, label: "A line on why you approve this high risk plan", required: true, max: 500 };

export type PlanCardRequirement = {
 /** What will be true when it is done. */
 text: string;
 /** The plain sentence for "How we'll prove it" (Code's `proofInWords`, at most 90 characters): "Test: shows the orders page to an admin and finds the button." Empty when there is no check. */
 how: string;
 baseExpectation?: BaseExpectation | undefined;
 /** "Counts together with <n>": this check and requirement n are one proof (a negative case). */
 countsWith?: number | undefined;
 noCheck?: NoCheckKind | undefined;
 access?: AccessKind | undefined;
};
export type PlanCard = {
 /** "Plan to approve", "Design to approve" or "Requirements to approve". */
 label: string;
 /** The request in the asker's words; absent: the page uses the view's `asked`. */
 asked?: string | undefined;
 /** Rovara's one-line restatement of what it will build. */
 willDo: string;
 requirements: PlanCardRequirement[];
 /** "3 files in orders-web: the orders page, the export, one test". */
 changes: string;
 wontTouch: string[];
 risk: { word: RiskWord; reason: string };
 cost?: { lowUsd: number; highUsd: number; limitUsd: number; minutesLow?: number | undefined; minutesHigh?: number | undefined } | undefined;
 /** "After you approve, Rovara writes the code and opens a pull request." The page adds "Nothing merges without you." itself. */
 nextStep?: string | undefined;
 /** The plan is longer than one screen (`PlanOneScreen.tooBig`). */
 tooBig: boolean;
 /** What the approval asks the person first (the form of Code's approve move), in the order Code sent it. */
 form: PlanCardField[];
};

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): string | undefined => (typeof value === "string" && value.trim() !== "" ? value.trim().slice(0, max) : undefined);
const oneOf = <T extends string>(list: readonly T[], value: unknown): T | undefined => list.find(item => item === value);
const money = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined);
const minutes = (value: unknown): number | undefined => (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100_000 ? value : undefined);

function requirementOf(raw: unknown): PlanCardRequirement | undefined {
 if (!isObj(raw)) return undefined;
 const said = text(raw["text"], 500);
 if (said === undefined) return undefined;
 const countsWith = raw["countsWith"];
 return {
  text: said, how: text(raw["how"], 200) ?? "",
  baseExpectation: oneOf(BASE_EXPECTATIONS, raw["baseExpectation"]), noCheck: oneOf(NO_CHECK_KINDS, raw["noCheck"]), access: oneOf(ACCESS_KINDS, raw["access"]),
  countsWith: typeof countsWith === "number" && Number.isInteger(countsWith) && countsWith >= 1 && countsWith <= 50 ? countsWith : undefined,
 };
}

function fieldOf(raw: unknown): PlanCardField | undefined {
 if (!isObj(raw)) return undefined;
 const id = text(raw["id"], 220), label = text(raw["label"], 300), required = raw["required"] === true;
 if (id === undefined || label === undefined) return undefined;
 if (raw["kind"] === "text") return { kind: "text", id, label, required, max: typeof raw["max"] === "number" && Number.isInteger(raw["max"]) && raw["max"] > 0 && raw["max"] <= 3_000 ? raw["max"] : 500 };
 if (raw["kind"] !== "choice") return undefined;
 const options = (Array.isArray(raw["options"]) ? raw["options"] : []).slice(0, 20).flatMap(one => { const value = isObj(one) ? text(one["value"], 200) : undefined, said = isObj(one) ? text(one["label"], 300) : undefined; return value === undefined || said === undefined ? [] : [{ value, label: said }]; });
 if (options.length === 0) return undefined;
 return { kind: "choice", id, label, required, heading: text(raw["heading"], 200), lines: (Array.isArray(raw["lines"]) ? raw["lines"] : []).slice(0, 5).map(line => text(line, 300)).filter((line): line is string => line !== undefined), options };
}

/** Reads a card; undefined when its core (the restatement and the risk) does not read. */
export function readPlanCard(raw: unknown): PlanCard | undefined {
 if (!isObj(raw)) return undefined;
 const willDo = text(raw["willDo"], 400), risk = isObj(raw["risk"]) ? raw["risk"] : undefined, word = oneOf(RISK_WORDS, risk?.["word"]);
 if (willDo === undefined || word === undefined) return undefined;
 const cost = isObj(raw["cost"]) ? raw["cost"] : undefined, low = money(cost?.["lowUsd"]), high = money(cost?.["highUsd"]), limit = money(cost?.["limitUsd"]);
 return {
  label: text(raw["label"], 60) ?? "Plan to approve", asked: text(raw["asked"], 2000), willDo,
  requirements: (Array.isArray(raw["requirements"]) ? raw["requirements"] : []).slice(0, 12).map(requirementOf).filter((item): item is PlanCardRequirement => item !== undefined),
  changes: text(raw["changes"], 300) ?? "",
  wontTouch: (Array.isArray(raw["wontTouch"]) ? raw["wontTouch"] : []).slice(0, 8).map(item => text(item, 160)).filter((item): item is string => item !== undefined),
  risk: { word, reason: text(risk?.["reason"], 200) ?? "" },
  cost: low === undefined || high === undefined || limit === undefined ? undefined : { lowUsd: low, highUsd: high, limitUsd: limit, minutesLow: minutes(cost?.["minutesLow"]), minutesHigh: minutes(cost?.["minutesHigh"]) },
  nextStep: text(raw["nextStep"], 200), tooBig: raw["tooBig"] === true,
  form: (Array.isArray(raw["form"]) ? raw["form"] : []).slice(0, 10).map(fieldOf).filter((field): field is PlanCardField => field !== undefined),
 };
}

/** The ONE place that says where the card is in the view. The card shows only while the task waits for an approval (a stop or a later stage shows the action box). */
export function planCardOf(view: OneTaskView): PlanCard | undefined {
 if (view.stage !== "plan" || view.stop !== undefined || (view.status !== "needs_you" && view.status !== "waiting")) return undefined;
 return readPlanCard((view as unknown as Obj)["planCard"]);
}

// The fixed words of the card (section 3.6). Numbers and the sentences Code wrote are drawn as sent; these are the words the card itself owns.
export const PLAN_CARD_WORDS = {
 youAsked: "You asked", rovaraWill: "Rovara will", whenDone: "When it's done", howProve: "How we'll prove it",
 changes: "Changes", wontTouch: "Won't touch", risk: "Risk", cost: "Cost",
 approve: "Approve and build", askForChanges: "Ask for changes", fullPlan: "Show the full plan",
 nextStep: "After you approve, Rovara writes the code and opens a pull request.", nothingMerges: "Nothing merges without you.",
 tooBig: "This plan is longer than one screen. Consider asking for it in smaller pieces.",
 cannotSee: "can't see it", isRefused: "is refused",
} as const;
export const BASE_WORDS: Readonly<Record<BaseExpectation, string>> = { fails_today: "Fails today, must pass after.", keeps_passing: "Passes today, must keep passing." };
export const NO_CHECK_WORDS: Readonly<Record<NoCheckKind, string>> = { appearance: "No check can prove this. You'll get before and after pictures to judge.", other: "No check planned. This will read Not proven." };
/** The questions the approval asks: Code's own, and the line on why for a High risk plan when Code's form does not already ask it. */
export const approvalFields = (card: PlanCard): PlanCardField[] => (card.risk.word === "High" && !card.form.some(field => field.id === REASON_FIELD_ID) ? [HIGH_RISK_REASON, ...card.form] : card.form);
export const countsWithWords = (index: number): string => `Counts together with ${String(index)}.`;
/** "About $0.40 to $0.90 of your $5.00 limit · 10 to 20 minutes". The numbers are Code's; the words are the table's. */
export function costWords(cost: NonNullable<PlanCard["cost"]>): string {
 const usd = (value: number): string => "$" + value.toFixed(2);
 const time = cost.minutesLow !== undefined && cost.minutesHigh !== undefined ? ` · ${String(cost.minutesLow)} to ${String(cost.minutesHigh)} minutes` : "";
 return `About ${usd(cost.lowUsd)} to ${usd(cost.highUsd)} of your ${usd(cost.limitUsd)} limit${time}`;
}
