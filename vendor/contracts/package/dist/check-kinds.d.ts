/** The result parts a check can carry. The first four are v1's; `measures` and `pairs` are new in v2, and `traces` (what a page printed and what its requests answered, before and after) and `assertions` (the verdicts of the plan's page checks, ids and results only) are the visual check's own. */
export declare const CHECK_PARTS: readonly ["tests", "coverage", "findings", "migrations", "measures", "pairs", "traces", "assertions"];
export type CheckPart = (typeof CHECK_PARTS)[number];
/** A kind id: lower-case words joined by underscores, so it is safe to print and to use as a key. */
export declare const CHECK_KIND_ID_PATTERN: RegExp;
export interface CheckKindInfo {
    readonly id: string;
    /** The word a reader prints before the label ("Tests", "Lint"). */
    readonly words: string;
    /** The parts a check of this kind may carry. */
    readonly parts: readonly CheckPart[];
    /** Whether a passing check of this kind counts toward the proof that the change works. A lint, a type check, a scan, a build or a migration check passes whatever the change is, so it never proves one. */
    readonly countsTowardProof: boolean;
}
export declare const CHECK_KIND_REGISTRY: readonly CheckKindInfo[];
export declare function checkKindInfo(id: string): CheckKindInfo | undefined;
export declare function isRegisteredCheckKind(id: string): boolean;
/** What a reader that does not know the kind prints. */
export declare const UNKNOWN_CHECK_KIND_WORDS = "Newer check kind";
export declare function checkKindWords(id: string): string;
/** The parts in `present` that a check of this kind does not carry. An unregistered kind has no rule, so none are outside it. */
export declare function partsOutsideKind(id: string, present: readonly string[]): string[];
/**
 * How what answered a dependency, or a check, should be trusted. Real: a real service or a vendor test mode answered. Recorded: a recording of a real answer (with the day it was recorded).
 * Simulated: an in-process fake or scripted replies. Made by Rovara: a mock Rovara wrote. No outside calls: the tests called nothing outside the process. A recording is never Real (O11).
 */
export declare const EVIDENCE_TRUST_CLASSES: readonly ["real", "recorded", "simulated", "made_by_rovara", "no_outside_calls"];
export type EvidenceTrustClass = (typeof EVIDENCE_TRUST_CLASSES)[number];
export declare const EVIDENCE_TRUST_CLASS_WORDS: Record<EvidenceTrustClass, string>;
/** What a change was proven with, when that is not the ordinary way (DECISIONS 156). */
export declare const PROOF_BASES: readonly ["scripted_ai_replies"];
export type ProofBasis = (typeof PROOF_BASES)[number];
/** An AI product's change counts as proven when the new tests fail on main and pass with the change against scripted model replies. The label is this and never "Real". */
export declare const AGENT_REPLIES_UNCONFIRMED_WORDS = "proven with scripted replies written in this task: check them";
export declare const AGENT_REPLIES_DISAGREED_WORDS = "scripted replies written in this task: the real model did not agree";
export declare const SCRIPTED_AI_PROOF_WORDS = "proven with scripted AI replies";
export declare const PROOF_BASIS_WORDS: Record<ProofBasis, string>;
/** The words for a check's or dependency's trust. A proof basis wins over the trust class, so scripted replies can never read as "Real". Undefined when there is nothing to say. */
export declare function trustLabelWords(trust: EvidenceTrustClass | undefined, proofBasis?: ProofBasis): string | undefined;
/** The first line's words when readiness found the project's CI running on fakes. Words only: the renderer prints them when the pack says so (the field comes with the readiness lane). */
export declare const CI_USES_FAKES_WORDS = "real check: your CI (uses fakes)";
/**
 * Whether scripted AI replies of this provenance can prove a change: the one rule the Proof table uses (DECISIONS 192a, `proof-table.ts` with `agent-replies.ts`), in the reply set's own words (`REPLY_PROVENANCES`).
 * It is `replyCountsTowardProof` (model-reply-provenance.ts), the one rule: `before_task` counts. `task_made` counts only when the same test also passed on the real model in the final check (`realModel` is "confirmed");
 * unconfirmed, or the real model did not agree, it does not (the Proof table then shows `AGENT_REPLIES_UNCONFIRMED_WORDS` or `AGENT_REPLIES_DISAGREED_WORDS`). `independent` never counts (DEC 192a parks that agent).
 * Any other value, or a status spelled otherwise, never counts (fail closed).
 */
export declare function scriptedRepliesCountTowardProof(provenance: unknown, realModel?: unknown): boolean;
/** Whether an answer of this trust class can stand behind a proof. A mock Rovara made, or an answer Rovara made up, never does (O31, DECISIONS 169). A class this build does not know, or none, does not count. */
export declare function trustClassCountsTowardProof(trust: string | undefined): boolean;
/**
 * Whether a passing check counts toward the proof that the change works: its kind proves (`countsTowardProof` of its row), the trust class of what answered it counts, and, when the check names the provenance of the
 * scripted replies it ran against (`replies`), those replies count by `scriptedRepliesCountTowardProof` with the real-model result (`realModel`). A check that names no provenance is judged as the Proof table judges it
 * today. A kind or a proof basis this build does not know does not count.
 */
export declare function checkCountsTowardProof(check: {
    kind: string;
    trust?: string | undefined;
    proofBasis?: string | undefined;
    replies?: string | undefined;
    realModel?: string | undefined;
}): boolean;
/**
 * The words a change's proof can carry. "Proven" is a test that fails before the change and passes after. An eval can never yield it: a passing eval is "No regression measured (eval)" or "Improved on eval" (the last
 * shown with its effect size and noise range), and an eval result that does not qualify is shown with its score and a reason, never as a pass.
 */
export declare const CHANGE_PROOF_LABELS: readonly ["proven", "no_regression_eval", "improved_eval", "worse_eval", "eval_not_qualified"];
export type ChangeProofLabel = (typeof CHANGE_PROOF_LABELS)[number];
export declare const CHANGE_PROOF_LABEL_WORDS: Record<ChangeProofLabel, string>;
/** Whether a label says the change was shown to work. Only "Proven": an eval label never does. A label this build does not know, or none, does not. */
export declare function changeProofLabelCountsAsProven(label: string | undefined): boolean;
/** Whether a label is a qualified PASSING result (one that passed every guard of DECISIONS 170 A or B, or an ordinary proof). "Worse on eval" (a measured failure), "not qualified", and any label this build does not know, are not. */
export declare function changeProofLabelQualified(label: string | undefined): boolean;
/** Whether a label fails the check: only "Worse on eval", which is red like a failing test (DECISIONS 192b). A label this build does not know, or none, is not read as a failure here (it is never a pass either). */
export declare function changeProofLabelFailsCheck(label: string | undefined): boolean;
/** Why an eval result does not qualify, in fixed words (never text from a repository or a provider). TE-F3 picks the reason; "not_gated" is what a result with no gate reads as. */
export declare const EVAL_NOT_QUALIFIED_REASONS: readonly ["not_gated", "cannot_detect_drop", "too_few_questions", "cap_hit", "provider_outage", "questions_edited_by_change", "baseline_too_old", "no_coverage_evidence", "judge_not_pinned", "replies_not_independent"];
export type EvalNotQualifiedReason = (typeof EVAL_NOT_QUALIFIED_REASONS)[number];
export declare const EVAL_NOT_QUALIFIED_REASON_WORDS: Record<EvalNotQualifiedReason, string>;
/**
 * The label of an eval result, from what the gate (TE-F3) says. A gated "no regression" or "improved" is its own label and never "Proven"; a gated, measured regression is "Worse on eval" (DECISIONS 192b: a red check),
 * never hidden as "not qualified". Anything else, including a result that claims "proven", an outcome this build does not know and a result with no gate, is "not qualified" with a fixed reason: the score is still
 * shown, but never as a pass. TE-F3 still owns the later variants (the "questions the agent could read" wording of DECISIONS 192c and 194(1)).
 */
export declare function evalProofLabel(input: {
    outcome?: string | undefined;
    reason?: string | undefined;
}): {
    label: ChangeProofLabel;
    words: string;
};
