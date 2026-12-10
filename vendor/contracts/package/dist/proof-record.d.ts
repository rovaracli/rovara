import { z } from "zod";
import { type TaskViewAction } from "./task-view-action.js";
export declare const PROOF_LEVELS: readonly ["proven", "partly_proven", "not_proven", "could_not_run"];
export type ProofLevel = (typeof PROOF_LEVELS)[number];
export declare const REQUIREMENT_STATUSES: readonly ["proven", "not_proven", "not_checked"];
export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number];
/** `failing_before` only when a stored baseline exists (M6a); before that a failure reads "failed (not told apart from old failures)". */
export declare const CHECK_RESULTS: readonly ["pass", "fail", "failing_before", "could_not_run"];
export type CheckResult = (typeof CHECK_RESULTS)[number];
export declare const EVIDENCE_KINDS: readonly ["check", "picture", "file", "browser", "log", "link"];
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number];
/** A pointer to the evidence behind a claim: a passed check, a picture or browser assertion, a file read, a log. */
export type EvidenceRef = {
    kind: EvidenceKind;
    label: string;
    link: string;
};
export declare const EvidenceRefSchema: z.ZodType<EvidenceRef, unknown>;
export type ProofRequirement = {
    id: string;
    text: string;
    status: RequirementStatus;
    evidence: EvidenceRef[];
};
export type ProofCheck = {
    name: string;
    command?: string | undefined;
    result: CheckResult;
    reason?: string | undefined;
    link: string;
};
export type ProofPicture = {
    page: string;
    before?: string | undefined;
    after: string;
    consoleErrors: {
        before: number;
        after: number;
    };
    failedRequests: {
        before: number;
        after: number;
    };
};
export type NotCheckedItem = {
    what: string;
    why: string;
    fix?: TaskViewAction | undefined;
};
export type ProofCandidate = {
    repos: string[];
    files: number;
    plus: number;
    minus: number;
    setupFilesExcluded: number;
};
/** The proof of one task (Appendix A.4's `ProofSummary`). `ProofRecord` is the same type under the name the build briefs use. */
export type ProofSummary = {
    level: ProofLevel;
    requirements: ProofRequirement[];
    checks: ProofCheck[];
    pictures: ProofPicture[];
    notChecked: NotCheckedItem[];
    candidate?: ProofCandidate | undefined;
};
export type ProofRecord = ProofSummary;
/** Tolerant: a malformed requirement, check, picture or gap is dropped, not the whole proof. The level is required (a proof without a level is not a proof). */
export declare const ProofSummarySchema: z.ZodType<ProofSummary, unknown>;
export declare const ProofRecordSchema: z.ZodType<ProofSummary, unknown, z.core.$ZodTypeInternals<ProofSummary, unknown>>;
/** What a view shows when the proof it was sent does not read: nothing proven, nothing claimed. Never a false "proven". */
export declare const EMPTY_PROOF: ProofSummary;
/**
 * The level, derived from the requirements and the checks (section 5.5): every requirement proven is `proven`; some is `partly_proven`; none proven and no check could run
 * (or no check at all and nothing to prove) is `could_not_run`; otherwise `not_proven`. No requirements and at least one passing check, none failing, is still not `proven`:
 * a claim needs a requirement.
 */
export declare function proofLevelFor(requirements: readonly Pick<ProofRequirement, "status">[], checks: readonly Pick<ProofCheck, "result">[]): ProofLevel;
