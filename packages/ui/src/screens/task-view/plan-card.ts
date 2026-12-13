// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 sections 3.5 to 3.8): the plan card Code serves, and the one place the page reads it. CLOUD NEVER COMPUTES THE CARD: Code builds it from the plan document with no model call
// (`PlanCardViewSchema` in its `packages/contracts/src/plan-one-screen.ts`) and Cloud draws what it was sent: the requirement sentences, the four finished rows, the plan-check problems, the next-step line, the sentence for someone
// else's approval. The shape and the fixed words are Code's, imported from the vendored contracts (they were mirrored here until the contracts were re-vendored at Code's op-integ-1211). The card is the task view's `card`, present only
// while the task waits on the approval of its requirements, design or plan; when it should be there and is not, the view's `cardUnavailable` says why and the page says it (never a silent fallback).
import type { FormField } from "./form-spec.js";
import { PLAN_CARD_WORDS, TaskViewActionSchema, type OneTaskView, type PlanCardApprovalField, type PlanCardRequirement, type PlanCardView, type TaskViewAction } from "@agentx/contracts/web";

export type PlanCard = PlanCardView;
export type ApprovalField = PlanCardApprovalField;
export type { PlanCardRequirement };
/** The most inputs the approve door may ask of one plan (Code's schema holds seven since "Approve anyway" added two). */
export const APPROVAL_FIELDS_MAX = 7;
/** The two inputs only "Approve anyway" asks (Code's `plan.approve-anyway`): the typed reason, and the tick that names how many problems the person saw. */
export const OVERRIDE_FIELD_IDS: readonly string[] = ["override_reason", "problems_seen"];
/** The fewest and the most characters of an override's reason (Code's `OVERRIDE_REASON_MIN` and `_MAX`; Code refuses any other length). */
export const OVERRIDE_REASON_LIMITS = { min: 10, max: 400 } as const;

/** The ONE adapter that says where the card is in the view: `card`, which Code serves only while the wait is an approval of a document. Nothing about the stage, status or action is second-guessed here. */
export const planCardOf = (view: OneTaskView): PlanCard | undefined => view.card;

/** Why there is no card while a document waits for approval: Code's one sentence, or nothing (an older Code sends none and the page keeps its action box). */
export const cardUnavailableOf = (view: OneTaskView): string | undefined => (view.card === undefined && typeof view.cardUnavailable === "string" && view.cardUnavailable.trim() !== "" ? view.cardUnavailable.trim() : undefined);

/**
 * The inputs the door asks for, required ones first (a stable order inside each group), at most seven. `anyway`: the inputs of "Approve anyway", which adds `override_reason` and `problems_seen` to the approval's own; for an ordinary approval those two
 * are never drawn. A field this page cannot draw (an unknown id or kind of a newer Code) is left out, never drawn as a box that sends nothing.
 */
export function approvalFieldsOf(card: PlanCard, anyway = false): ApprovalField[] {
 const drawable = card.approval.fields?.filter(field => (anyway || !OVERRIDE_FIELD_IDS.includes(field.id)) && (field.kind === "pick_many" ? (field.options?.length ?? 0) > 0 : field.kind === "text" || field.kind === "tick")) ?? [];
 return [...drawable.filter(field => field.required), ...drawable.filter(field => !field.required)].slice(0, APPROVAL_FIELDS_MAX);
}

/** The words the page says itself (the rest of the card's words are Code's, drawn as sent). */
export const CARD_WORDS = {
 ...PLAN_CARD_WORDS,
 requirementsHeading: "What will be true when it's done",
 goBack: "Go back",
} as const;

/** One group of what approving the plan also approves (JOURNEY 1213, Fable J17): the setup changes it makes, the sign-up commands its signed-in checks run, the fake services Rovara drafted, the test services started for it. Code's finished sentences, drawn as sent. */
export interface AlsoApprovingGroup { kind: string; title: string; lines: string[]; /** What approving this group does, said once under its lines. */ after?: string | undefined; /** The moves Code puts on the group (the AI behaviour checks' edit, delete and add), each read with Code's own action schema. */ actions?: TaskViewAction[] | undefined }
/** The most groups, lines in a group and characters in a line the card draws (the rest is "and N more"; the full plan has everything). */
export const ALSO_APPROVING_LIMITS = { groups: 4, shown: 5, line: 400 } as const;
const said = (value: unknown, max: number): string | undefined => (typeof value === "string" && value.trim() !== "" && value.length <= max ? value.trim() : undefined);
/**
 * The card's `alsoApproving` groups, read tolerantly (an older Code sends none and the card shows none: nothing is guessed). The member is not in the vendored card schema yet; it is read off the card as Code sends it. A group with no title or no line is left out.
 */
export function alsoApprovingOf(card: PlanCard): AlsoApprovingGroup[] {
 const raw = (card as { alsoApproving?: unknown }).alsoApproving;
 if (!Array.isArray(raw)) return [];
 return raw.flatMap((entry): AlsoApprovingGroup[] => {
  if (typeof entry !== "object" || entry === null) return [];
  const group = entry as Record<string, unknown>, title = said(group["title"], 120), kind = said(group["kind"], 40) ?? "other";
  const lines = (Array.isArray(group["lines"]) ? group["lines"] : []).flatMap(line => { const one = said(line, ALSO_APPROVING_LIMITS.line); return one === undefined ? [] : [one]; });
  const after = said(group["after"], 400);
  // A group whose last input was deleted has no line left but still carries the moves (add): it is kept when it has actions.
  const actions = (Array.isArray(group["actions"]) ? group["actions"] : []).flatMap((one): TaskViewAction[] => { const read = TaskViewActionSchema.safeParse(one); return read.success ? [read.data] : []; }).slice(0, 3);
  return title === undefined || (lines.length === 0 && actions.length === 0) ? [] : [{ kind, title, lines, ...(after === undefined ? {} : { after }), ...(actions.length === 0 ? {} : { actions }) }];
 }).slice(0, ALSO_APPROVING_LIMITS.groups);
}

/**
 * The card's own `approval.fields` (the plan card's earlier dialect: `text`, `tick`, `pick_many`) read as the one form dialect (Code's `InputField`), for a Code that sends no `fields` on the approve action. The parts a plan leaves out are listed
 * under their tick (`notInPlan`), an override's reason keeps its length rules, and a list's options keep what the plan chose.
 */
export function cardFieldToForm(field: ApprovalField, notInPlan: readonly string[] | undefined): FormField {
 const base = { id: field.id, label: field.label, lines: field.id === "left_out_ack" && notInPlan !== undefined ? [...notInPlan] : [], ...(field.id === "left_out_ack" && notInPlan !== undefined ? { heading: "Not in this plan" } : {}) };
 if (field.kind === "text") return { ...base, kind: "text", required: field.required, multiline: true, max: field.id === "override_reason" ? OVERRIDE_REASON_LIMITS.max : 500, ...(field.min !== undefined ? { min: field.min } : field.id === "override_reason" ? { min: OVERRIDE_REASON_LIMITS.min } : {}) };
 if (field.kind === "pick_many") { const options = (field.options ?? []).map(option => ({ value: option.value, label: option.label, selected: option.selected })); return { ...base, kind: "pick-many", options, min: field.required ? 1 : 0, max: field.max ?? Math.max(1, options.length) }; }
 return { ...base, kind: "tick", required: field.required, ...(field.value !== undefined && field.value !== "" ? { value: field.value } : {}) };
}
