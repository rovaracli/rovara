import { type WorkflowReviewFinding } from "./task-workflow.js";
/**
 * A finding's `file` as AgentX keeps it: a relative path with no `..` segment, NUL or backslash, unchanged by
 * redaction. Anything else is treated as no file, so the finding cannot point at host files or carry a secret.
 */
export declare function safeFindingFile(file: string): string | undefined;
/** The code reviewer's own level for a change (Rovara Code v2): one of three words, never free text. */
export type WorkflowReviewerRisk = "low" | "medium" | "high";
export type WorkflowReviewerResponse = {
    status: "PASS" | "FINDINGS" | "UNKNOWN";
    findings: WorkflowReviewFinding[];
    risk?: WorkflowReviewerRisk;
    failureReason?: "RESPONSE_TOO_LARGE" | "INVALID_JSON" | "INVALID_SHAPE";
};
/** Strips one fenced block wrapping the whole answer, e.g. ```json\n{...}\n```. */
export declare function unfence(value: string): string;
/**
 * Reads a reviewer's JSON answer. `classify` sees every kept finding before ranking and the 20-finding cut,
 * so a finding it moves to INTRODUCED is ranked, and decides the status, as one. The "advisory" flag is dropped from
 * a SECURITY reviewer's findings: a security finding is never advisory, so it blocks (the owner's accept is the waiver).
 */
export declare function parseWorkflowReviewerResponse(value: string, options?: {
    classify?: (finding: WorkflowReviewFinding) => WorkflowReviewFinding;
    role?: "CRITIC" | "SECURITY";
    risk?: boolean;
}): WorkflowReviewerResponse;
/**
 * The JSON answer each reviewer is asked for. The security reviewer has no "advisory" field: a security finding is never
 * advisory (only the owner's accept waives one), and the gate ignores the flag on it.
 */
export declare function reviewJsonShape(role: "CRITIC" | "SECURITY", options?: {
    risk?: boolean;
}): string;
/** What each reviewer looks at: the code reviewer the change's correctness, the security reviewer its security only. */
export declare function reviewerFocus(role: "CRITIC" | "SECURITY"): string;
