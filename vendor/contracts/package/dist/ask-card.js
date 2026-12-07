// The Ask card (owner decision 2026-12-06: ONE ask card for web, Slack and Linear). This is not a new object: it is the design-review question (`DesignQuestionSchema`) with the parts an ask needs to be
// answered from any surface, kept in one place so every flow that asks a person reads the same rules:
//   - the OPTION: an id, a label, and what happens next (`consequence`); 2 to 4 per question, one of them recommended, with a `why` written for this task;
//   - the RISK CLASS and the rule for WHO may answer (`who`): the task's owner (a People co-owner included) only: owner decision G1206-256 took the project's administrators and org owners off every Ask, a Danger dispute included;
//   - the DEFAULT-AFTER rule: what Rovara does when nobody answers, only for an easy-to-undo, low-risk choice, after at least 4 hours, and never for a merge, an accepted risk, money or a deletion;
//   - the ANSWER: the option and/or words, with who gave it, from which surface and when; and the AUDIT FACT every answer leaves.
// Browser-safe and a leaf: it imports only types from the card and log contracts (design-review.ts holds an Ask, so a runtime import of either would make a cycle), and a test pins its lists to theirs. Nothing here reads a store, a clock or a person. The broker supplies the facts (is this person the owner, an administrator) and the time.
import { z } from "zod";
const NO_HIDDEN = /^[^\p{Cc}\p{Cf}]*$/u;
/** One plain line: no control or format characters. */
export const AskLine = (max) => z.string().min(1).max(max).regex(NO_HIDDEN, "must be plain text");
/** What a question's option is: its id (used once per question), its label, and what happens next if it is picked. */
export const AskOptionSchema = z.object({ id: z.string().min(1).max(16), label: AskLine(80), consequence: AskLine(120) }).strict();
/** The ids an ask's options get, in the order given: Code assigns them to every question asked from now on (a model's own are replaced where the question is read, `readDesignResolve`). */
export const ASK_OPTION_IDS = ["a", "b", "c", "d"];
/**
 * An option id as the one answer path takes it in a request body: the stored option's own id shape (`AskOptionSchema.id`), not only `ASK_OPTION_IDS`. Read-compat: a design round stored before Code assigned
 * the ids keeps the ids its card showed, and a task waiting on it must still be answerable. The answered question's stored options decide which id is right; this only bounds the shape.
 */
export const AskOptionIdSchema = AskOptionSchema.shape.id;
/** What an ask is about. The kind decides the default rule (below) and the icon, never the layout. */
export const ASK_KINDS = ["clarify", "plan", "choice", "risk", "spend", "setup", "merge", "delete"];
/** Kinds that never get a default: a person always decides them (owner decision: never merges, risks, money or deleting). */
export const ASK_NO_DEFAULT_KINDS = ["risk", "spend", "merge", "delete"];
/** Who may answer. Since owner decision G1206-256 every ask is the task owner's (or a People co-owner's); `task_owner_or_admins` stays only so an ask stored with it still reads, and grants an administrator nothing. */
export const ASK_WHO = ["task_owner", "task_owner_or_admins"];
export const AskWhoSchema = z.enum(ASK_WHO);
/**
 * The DEFAULT-AFTER rule is a contract only in this slice: nothing reads `defaultAfter` to pick for a person (no executor, no sweep), and a policy carries no reversibility flag yet. It is allowed only for a
 * low-risk ask (`askPolicyProblems`, enforced when a policy is read), and the later slice that adds the executor adds the "easy to undo" fact it must also check. Until then every ask waits for a person.
 */
/** The least wait before a default may apply, in hours, and the most. */
export const ASK_DEFAULT_MIN_HOURS = 4;
export const ASK_DEFAULT_MAX_HOURS = 72;
/** What Rovara does if nobody answers: pick this option, after this many hours. The option must be one the person could undo. */
export const AskDefaultSchema = z.object({ optionId: z.string().min(1).max(16), afterHours: z.number().int().min(ASK_DEFAULT_MIN_HOURS).max(ASK_DEFAULT_MAX_HOURS) }).strict();
/** The risk classes of a decision card (`DECISION_RISKS`). */
export const ASK_RISKS = ["low", "medium", "high"];
const AskRiskSchema = z.enum(ASK_RISKS);
/** Where an answer came from: the task log's surfaces (`TASK_LOG_SURFACES`), so one list serves the log, the audit and every renderer. */
export const ASK_SURFACES = ["web", "slack", "linear", "jira", "github", "cli", "mcp"];
export const AskSurfaceSchema = z.enum(ASK_SURFACES);
/**
 * The policy of an ask: what it is about, how risky it is, who may answer and what happens if nobody does. Code works it out from the facts it has (for a design question: the review's reasons), never from a model's words,
 * and a flow that stores a question keeps only what it cannot work out again. A policy without `who` is the task owner's; without `risk` it is low; without `defaultAfter` it waits for a person.
 */
export const AskPolicySchema = z.object({ kind: z.enum(ASK_KINDS), risk: AskRiskSchema, who: AskWhoSchema, defaultAfter: AskDefaultSchema.optional() }).strict().superRefine((policy, context) => {
    // A policy that would let Rovara pick for the person is refused when it is read, not only when a flow remembers to ask `askPolicyProblems` (the option's membership is the card's to check, so it is passed as given here).
    askPolicyProblems(policy, policy.defaultAfter === undefined ? [] : [policy.defaultAfter.optionId]).forEach((message) => context.addIssue({ code: "custom", path: ["defaultAfter"], message }));
});
/** The problems of an ask card's options, in plain words (empty: well formed). */
export function askCardProblems(card) {
    const problems = [];
    const ids = card.options.map((option) => option.id);
    if (new Set(ids).size !== ids.length)
        problems.push("option ids are used once");
    if (!ids.includes(card.recommended))
        problems.push("the recommended answer must be one of the options");
    return problems;
}
/** The problems of an ask's policy against its options: a default is one of the options, only for a low-risk ask, never for a merge, a risk, money or a deletion. */
export function askPolicyProblems(policy, optionIds) {
    const fallback = policy.defaultAfter;
    if (fallback === undefined)
        return [];
    const problems = [];
    if (!optionIds.includes(fallback.optionId))
        problems.push("the default must be one of the options");
    if (policy.risk !== "low")
        problems.push("only a low-risk ask may have a default");
    if (ASK_NO_DEFAULT_KINDS.includes(policy.kind))
        problems.push("a merge, a risk, money or a deletion never has a default");
    return problems;
}
/** The check schemas that hold an ask card's options use: adds each problem of `askCardProblems` as an issue. */
export function addAskIssues(card, context) {
    askCardProblems(card).forEach((message) => context.addIssue({ code: "custom", path: [], message }));
}
/** Whether this person may answer an ask: only the people on the task, its owner or a People co-owner, whatever rule the ask was stored with (owner decision G1206-256). */
export function askMayAnswer(_who, facts) {
    return facts.taskOwner;
}
/** The rule an ask gets from its risk class: the task's owner for every risk (owner decision G1206-256: a high-risk ask is no longer the project administrators' too). */
const ASK_WHO_BY_RISK = { low: "task_owner", medium: "task_owner", high: "task_owner" };
export const askWhoOfRisk = (risk) => ASK_WHO_BY_RISK[risk];
export function askAuditFact(input) {
    return {
        askId: input.askId, family: input.family, optionIds: input.answers.flatMap((answer) => (answer.optionId === undefined ? [] : [answer.optionId])), by: input.by, surface: input.surface, at: input.at,
        answeredByRule: input.facts.taskOwner ? "task_owner" : "admin",
    };
}
