import { type WorkflowReviewFinding } from "./task-workflow.js";
import { type SecurityReviewLevel, type SecurityReviewTier } from "./security-review-tier.js";
/**
 * A finding's `file` as AgentX keeps it: a relative path with no `..` segment, NUL or backslash, unchanged by
 * redaction. Anything else is treated as no file, so the finding cannot point at host files or carry a secret.
 */
export declare function safeFindingFile(file: string): string | undefined;
/** The code reviewer's own level for a change (Rovara Code v2): one of three words, never free text. */
export type WorkflowReviewerRisk = "low" | "medium" | "high";
/** A round-two reviewer's verdict on one finding of the round before (`n` counts from 1 in the order it was shown). */
export type WorkflowReviewerEarlierVerdict = {
    n: number;
    status: "fixed" | "not_fixed";
    evidence: string;
};
/** A blocking finding of the round before, as the next review round is shown it. */
export type WorkflowEarlierFinding = {
    text: string;
    file?: string | undefined;
    line?: number | undefined;
};
export type WorkflowReviewerResponse = {
    status: "PASS" | "FINDINGS" | "UNKNOWN";
    findings: WorkflowReviewFinding[];
    risk?: WorkflowReviewerRisk;
    earlier?: WorkflowReviewerEarlierVerdict[];
    failureReason?: "RESPONSE_TOO_LARGE" | "INVALID_JSON" | "INVALID_SHAPE";
};
/** Strips one fenced block wrapping the whole answer, e.g. ```json\n{...}\n```. */
export declare function unfence(value: string): string;
/**
 * `notes: false`: the reader of this report predates the `blocking` flag (an older broker, whose strict report schema refuses it), so the flag is dropped from every finding and each one blocks by the old rule.
 * Absent or true: a finding may be a note.
 */
type ParseOptions = {
    classify?: (finding: WorkflowReviewFinding) => WorkflowReviewFinding;
    role?: "CRITIC" | "SECURITY";
    risk?: boolean;
    earlier?: readonly WorkflowEarlierFinding[];
    notes?: boolean;
    securityLevel?: SecurityReviewLevel;
};
/**
 * Reads a reviewer's JSON answer. `classify` sees every kept finding before ranking and the 20-finding cut,
 * so a finding it moves to INTRODUCED is ranked, and decides the status, as one. The "advisory" flag is dropped from
 * a SECURITY reviewer's findings: a security finding is never advisory, so it blocks (the owner's accept is the waiver).
 * A finding marked `blocking: false` is a note: it is kept and listed, and a review with only notes passes.
 */
export declare function parseWorkflowReviewerResponse(value: string, options?: ParseOptions): WorkflowReviewerResponse;
/**
 * What counts as blocking, for every stack: only a serious finding sends the work back to coding. Everything else is a note, listed on the pull request and the task, that costs no extra round. The words are the same for
 * every language and project; the gate trusts the flag, so this prompt is what keeps "blocking" narrow.
 */
export declare const BLOCKING_RULE = "Set \"blocking\": true only for a finding that must be fixed before the change can merge: a correctness bug, a security issue, a failing or missing proof of the change (a check that fails, or behaviour that changed with no test or check that would catch a mistake in it), data loss, or breaking a public interface that others depend on. Set \"blocking\": false for everything else (style, naming, readability, small refactors, optional hardening, suggestions): those are notes and never send the work back. Style and naming nits never block.";
/**
 * The JSON answer each reviewer is asked for. The security reviewer has no "advisory" field: a security finding is never
 * advisory (only the owner's accept waives one), and the gate ignores the flag on it.
 */
export declare function reviewJsonShape(role: "CRITIC" | "SECURITY", options?: {
    risk?: boolean;
    earlier?: boolean;
    notes?: boolean;
    securityTier?: boolean;
}): string;
/**
 * Round two: the reviewer is given the blocking findings of the round before, and its first job is to say for each one whether it is fixed. It is not a fresh review: a new blocking finding is raised only for something new and serious.
 */
export declare const EARLIER_RULE = "This is a follow-up round. Your first job: for EACH earlier blocking finding listed above, give one \"earlier\" entry with its number n, \"status\" \"fixed\" or \"not_fixed\", and \"evidence\" (the file and line, or the test, that shows it). Include every number exactly once. Do not review the change from scratch: put in \"findings\" only something new that is serious (it would be blocking under the rule above); anything minor is not worth another round, leave it out or mark it \"blocking\": false.";
/** What each reviewer looks at: the code reviewer the change's correctness, the security reviewer its security only. */
export declare function reviewerFocus(role: "CRITIC" | "SECURITY", securityTier?: SecurityReviewTier): string;
export {};
