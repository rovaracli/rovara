// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 sections 3.5 to 3.8): the plan card Code serves, and the one place the page reads it. CLOUD NEVER COMPUTES THE CARD: Code builds it from the plan document with no model call
// (Code API 1.47, `PlanCardViewSchema` in its `packages/contracts/src/plan-one-screen.ts`, built by `core/task-view/plan-card.ts`) and Cloud draws what it was sent: the requirement sentences, the four finished rows, the next-step
// line, the sentence for someone else's approval. This file MIRRORS the card's shape and the few fixed words the page itself says (the base-expectation lines, "Counts together with", the too-big sentence); the vendored contracts
// (vendor/contracts) predate Code 1.47, so the card is read here, tolerantly. When the contracts are re-vendored, replace `PlanCard`, `readPlanCard` and the word tables with imports of Code's `PlanCardViewSchema` and
// `PLAN_CARD_WORDS`, and keep `planCardOf` as the one adapter. Where the card is: the task view's `card` member, present only while the wait is PLAN_APPROVAL (Code serves nothing else); absent, the page keeps the action box.
// Read tolerantly: a malformed requirement drops itself; a card without its restatement, its risk, its two required rows or its approval state is no card (the page keeps the action box), never a half-drawn one.
import type { OneTaskView } from "@agentx/contracts/web";

export const PLAN_CARD_KINDS = ["requirements", "design", "plan"] as const;
export type PlanCardKind = (typeof PLAN_CARD_KINDS)[number];
/** What the plan predicts the requirement's check does on today's code (Code's `PLAN_BASE_EXPECTATIONS`). */
export const BASE_EXPECTATIONS = ["fails_today", "keeps_passing", "none"] as const;
export type BaseExpectation = (typeof BASE_EXPECTATIONS)[number];
export const RISK_WORDS = ["Low", "Medium", "High"] as const;
export type RiskWord = (typeof RISK_WORDS)[number];
export const APPROVAL_STATES = ["needs_you", "waiting_on"] as const;
export type ApprovalState = (typeof APPROVAL_STATES)[number];
/** The two halves of a permission requirement (Code's `PLAN_CARD_PERMISSION_KINDS`): the screen does not show it, and the server refuses the call. */
export const PERMISSION_KINDS = ["not_visible", "refused"] as const;
export type PermissionKind = (typeof PERMISSION_KINDS)[number];
/** The ids of the inputs the approve door may require (Code's `PLAN_CARD_APPROVAL_FIELD_IDS`). */
export const APPROVAL_FIELD_IDS = ["reason", "left_out_ack", "limit_ack"] as const;
export type ApprovalFieldId = (typeof APPROVAL_FIELD_IDS)[number];
/** One input the approve door will require of THIS plan, from the same list the door validates with (so the card asks for no more and no less): a line of words (`text`) or a box to tick (`tick`, which for the run limit accepts the amount its label names). */
export type ApprovalField = { id: ApprovalFieldId; kind: "text" | "tick"; label: string; required: boolean };

export type PlanCardRequirement = {
 /** The requirement's number as the plan has it ("1", "1.1"). */
 id: string;
 text: string;
 proof: string;
 /** "Test: shows the orders page to an admin and finds the button." or, with no check, Code's fixed sentence ("No check can prove this. You'll get before and after pictures to judge."). Drawn as sent. */
 how: string;
 baseExpectation: BaseExpectation;
 /** A requirement that says something is absent counts only beside the one that says it is there: that one's `id`. */
 countsWith?: string | undefined;
 noCheck?: string | undefined;
 /** The browser check signs in as test accounts made in Rovara's own sandbox: the muted line says so. */
 signedIn?: boolean | undefined;
 /** A permission requirement's half: what the screen shows (`not_visible`) or what the server does when a member calls the action directly (`refused`). */
 permission?: PermissionKind | undefined;
};
export type PlanCard = {
 kind: PlanCardKind;
 /** "Plan to approve", "Design to approve" or "Requirements to approve". */
 label: string;
 asked?: string | undefined;
 willDo: string;
 requirements: PlanCardRequirement[];
 /** How many more top-level requirements the plan has than are listed. */
 requirementsMore: number;
 notInPlan?: string[] | undefined;
 risk: { word: RiskWord; reason: string };
 /** The four labelled rows as finished sentences: Changes, Won't touch, Risk, Cost. */
 rows: { changes: string; wontTouch?: string | undefined; risk: string; cost?: string | undefined };
 /** "After you approve, Rovara writes the code and opens a pull request. Nothing merges without you." */
 nextStep?: string | undefined;
 tooBig: boolean;
 /** `needs_you`: this reader may approve (the buttons are the view's own `action` and `secondary`). `waiting_on`: someone else decides, `waitingOn` is the sentence, and there are no buttons. */
 approval: { state: ApprovalState; waitingOn?: string | undefined; /** What the approve door requires of this plan first; none for a reader who may not decide. */ fields: ApprovalField[] };
};

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): string | undefined => (typeof value === "string" && value.trim() !== "" ? value.trim().slice(0, max) : undefined);
const oneOf = <T extends string>(list: readonly T[], value: unknown): T | undefined => list.find(item => item === value);
const count = (value: unknown): number => (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100_000 ? value : 0);

function requirementOf(raw: unknown): PlanCardRequirement | undefined {
 if (!isObj(raw)) return undefined;
 const id = text(raw["id"], 12), said = text(raw["text"], 200);
 if (id === undefined || said === undefined) return undefined;
 return {
  id, text: said, proof: text(raw["proof"], 20) ?? "", how: text(raw["how"], 300) ?? "", baseExpectation: oneOf(BASE_EXPECTATIONS, raw["baseExpectation"]) ?? "none",
  countsWith: text(raw["countsWith"], 12), noCheck: text(raw["noCheck"], 30), signedIn: raw["signedIn"] === true ? true : undefined, permission: oneOf(PERMISSION_KINDS, raw["permission"]),
 };
}

function fieldOf(raw: unknown): ApprovalField | undefined {
 if (!isObj(raw)) return undefined;
 const id = oneOf(APPROVAL_FIELD_IDS, raw["id"]), label = text(raw["label"], 200);
 if (id === undefined || label === undefined || (raw["kind"] !== "text" && raw["kind"] !== "tick")) return undefined;
 return { id, kind: raw["kind"], label, required: raw["required"] !== false };
}

/** Reads a card; undefined when its core (the restatement, the risk, the two rows that are always there and the approval state) does not read. */
export function readPlanCard(raw: unknown): PlanCard | undefined {
 if (!isObj(raw)) return undefined;
 const risk = isObj(raw["risk"]) ? raw["risk"] : undefined, rows = isObj(raw["rows"]) ? raw["rows"] : undefined, approval = isObj(raw["approval"]) ? raw["approval"] : undefined;
 const willDo = text(raw["willDo"], 400), word = oneOf(RISK_WORDS, risk?.["word"]), changes = text(rows?.["changes"], 400), riskRow = text(rows?.["risk"], 400), state = oneOf(APPROVAL_STATES, approval?.["state"]);
 if (willDo === undefined || word === undefined || changes === undefined || riskRow === undefined || state === undefined) return undefined;
 const left = (Array.isArray(raw["notInPlan"]) ? raw["notInPlan"] : []).slice(0, 5).map(line => text(line, 200)).filter((line): line is string => line !== undefined);
 return {
  kind: oneOf(PLAN_CARD_KINDS, raw["kind"]) ?? "plan", label: text(raw["label"], 60) ?? "Plan to approve", asked: text(raw["asked"], 400), willDo,
  requirements: (Array.isArray(raw["requirements"]) ? raw["requirements"] : []).slice(0, 12).map(requirementOf).filter((item): item is PlanCardRequirement => item !== undefined),
  requirementsMore: count(raw["requirementsMore"]), notInPlan: left.length === 0 ? undefined : left,
  risk: { word, reason: text(risk?.["reason"], 200) ?? "" },
  rows: { changes, wontTouch: text(rows?.["wontTouch"], 400), risk: riskRow, cost: text(rows?.["cost"], 300) },
  nextStep: text(raw["nextStep"], 300), tooBig: raw["tooBig"] === true, approval: { state, waitingOn: text(approval?.["waitingOn"], 300), fields: (Array.isArray(approval?.["fields"]) ? approval["fields"] : []).slice(0, 3).map(fieldOf).filter((field): field is ApprovalField => field !== undefined) },
 };
}

/** The ONE adapter that says where the card is in the view: `card`, which Code serves only while the wait is PLAN_APPROVAL. Nothing about the stage, status or action is second-guessed here. */
export const planCardOf = (view: OneTaskView): PlanCard | undefined => readPlanCard((view as unknown as Obj)["card"]);

// The fixed words of the card (Code's `PLAN_CARD_WORDS`, section 3.6). Sentences Code wrote are drawn as sent; these are the words the page itself says.
export const PLAN_CARD_WORDS = {
 youAsked: "You asked", rovaraWill: "Rovara will", whenDone: "When it's done", howProve: "How we'll prove it",
 rows: { changes: "Changes", wontTouch: "Won't touch", risk: "Risk", cost: "Cost" },
 approve: "Approve and build", askForChanges: "Ask for changes", fullPlan: "Show the full plan",
 nextStep: "After you approve, Rovara writes the code and opens a pull request. Nothing merges without you.",
 tooBig: "This plan is longer than one screen. Consider asking for it in smaller pieces.",
 notInPlan: "Not in this plan",
 /** A permission requirement's two halves, and what each says (Code's `PLAN_CARD_WORDS.permission` and `.permissionDetail`). */
 permission: { not_visible: "Can't see it", refused: "Is refused" } satisfies Record<PermissionKind, string>,
 permissionDetail: { not_visible: "A member does not see it on the screen.", refused: "A member calling the action gets a refusal." } satisfies Record<PermissionKind, string>,
} as const;
export const BASE_WORDS: Readonly<Record<BaseExpectation, string>> = { fails_today: "Fails today, must pass after.", keeps_passing: "Passes today, must keep passing.", none: "" };
export const countsWithWords = (id: string): string => `Counts together with ${id}.`;

/** The value a ticked box sends (Code's door): `yes` for the parts left out; for the run limit, the amount its label names ("Accept a run limit of $5.00" sends "5.00"). An amount that cannot be read sends `yes`, and Code's door then says what is wrong. */
export function tickValueOf(field: ApprovalField): string {
 if (field.id !== "limit_ack") return "yes";
 return /\$(\d+(?:\.\d+)?)/u.exec(field.label)?.[1] ?? "yes";
}
