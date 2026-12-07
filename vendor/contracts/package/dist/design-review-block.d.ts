import { z } from "zod";
import { DESIGN_SECTIONS, type DesignCitation, type DesignFinding, type DesignQuestion, type ReviewerRole } from "./design-review.js";
import type { DroppedCitation, DroppedFinding } from "./design-review-citations.js";
export declare const DESIGN_REVIEW_INFO_STRING = "rovara-design-review";
export declare const DESIGN_META_INFO_STRING = "rovara-design-meta";
export declare const DESIGN_MERGE_INFO_STRING = "rovara-design-merge";
export declare const DESIGN_RESOLVE_INFO_STRING = "rovara-design-resolve";
/** The most findings one reviewer may report (3.5). */
export declare const DESIGN_REVIEW_FINDINGS_PER_REVIEWER_MAX = 15;
/** The most characters of a finding's text (the same as `DesignFindingSchema`). */
export declare const DESIGN_FINDING_TEXT_MAX_CHARS = 500;
/** The design document's size cap (3.3). Over it, the review says "too long: split the work". */
export declare const DESIGN_TEXT_MAX_BYTES: number;
export declare const DESIGN_PARAPHRASE_PART_MAX_CHARS = 700;
export declare const DESIGN_META_LIST_MAX = 20;
export declare const DESIGN_META_SOURCES_MAX = 40;
export type DesignSection = (typeof DESIGN_SECTIONS)[number];
/**
 * A design section as a model may write it: "§3", "§3.1", "§3.2.4", "3.1" or "Section 3". A subsection is read as its top-level section. It is a section only when that number is one of
 * `DESIGN_SECTIONS`; anything else ("§9", "§3a", "Alternatives") is undefined, never guessed.
 */
export declare function normalizeDesignSection(value: unknown): DesignSection | undefined;
/** One finding as a reviewer reported it. `rawId` is the reviewer's id made unique across reviewers (`critic-1`). */
export interface RawDesignFinding {
    rawId: string;
    role: ReviewerRole;
    severity: DesignFinding["severity"];
    section: DesignFinding["section"];
    text: string;
    citations: DesignCitation[];
}
export type ReadDesignReview = {
    ok: true;
    role: ReviewerRole;
    paraphrase?: string;
    findings: RawDesignFinding[];
    /** Findings of the block that could not be used (an invalid field, no valid citation, no readable text) and whose severity and section could be read. Fixed fields only, never the words. */
    dropped: DroppedFinding[];
    /** Findings that could not be used and are not in `dropped` because their severity or section could not be read either (or they were not objects). */
    unusable: number;
    /** Of `unusable`, those that may have been blockers: the severity said blocker, or could not be read. A lost blocker must never read as "nothing found". */
    unusableMaybeBlocker: number;
    /** Well-formed citations left out of a finding that already held five (design and code citations are kept first). */
    droppedCitations: DroppedCitation[];
    /** Citations that were not an allowed shape, in findings that were kept: a count, there is nothing to keep. */
    invalidCitations: number;
} | {
    ok: false;
    error: string;
};
/**
 * A reviewer's findings from the last `rovara-design-review` block of its answer. A missing, unclosed or non-JSON block, a block of the wrong top-level shape (more than 15 findings, an unknown
 * top-level field, a bad paraphrase) is an `error`, and the worker may ask once more. Inside a readable block each finding stands on its own: its id is kept when plain and otherwise generated
 * (`f<position>`, made unique), a design section written as a subsection is read as its top-level section, a citation that is not an allowed shape is dropped, and a finding that ends with no
 * citation, no readable text or an unreadable field is dropped and listed in `dropped`/`unusable`. Finding text is redacted, put on one line and cut to 500 characters. The comprehension
 * reviewer must give a paraphrase; no other reviewer may, except the Light tier's Critic (`withParaphrase: true`), which must. A block with no findings is a valid answer ("I found nothing"): it is information, and lowers nothing.
 */
export declare function readDesignReview(answer: string, role: ReviewerRole, options?: {
    withParaphrase?: boolean;
}): ReadDesignReview;
/** A blocker that cites only source items must also cite the design or the code; otherwise it is shown as "source-only" and cannot be the only basis for blocking (3.12 item 5). */
export declare function findingRestsOnSourceAlone(finding: {
    citations: readonly DesignCitation[];
}): boolean;
export declare const DESIGN_META_SOURCE_KINDS: readonly ["repo_file", "meta_repo_file", "mcp_item"];
declare const DesignMetaSchema: z.ZodObject<{
    touches: z.ZodArray<z.ZodEnum<{
        auth: "auth";
        money: "money";
        infrastructure: "infrastructure";
        new_api: "new_api";
        api_change: "api_change";
        data_model: "data_model";
        cross_repo_or_service: "cross_repo_or_service";
        new_dependency: "new_dependency";
        pii: "pii";
        small_change: "small_change";
        bug_fix: "bug_fix";
    }>>;
    repositories: z.ZodArray<z.ZodString>;
    services: z.ZodArray<z.ZodString>;
    sources: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            repo_file: "repo_file";
            meta_repo_file: "meta_repo_file";
            mcp_item: "mcp_item";
        }>;
        ref: z.ZodString;
        repo: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type DesignMeta = z.infer<typeof DesignMetaSchema>;
export type ReadDesignMeta = {
    ok: true;
    meta: DesignMeta;
} | {
    ok: false;
    error: string;
};
/** The §6 and §8 data from the last `rovara-design-meta` block of the design. Strict, like the intent block: any breach is an error, and nothing is guessed. Repeats are an error. */
export declare function readDesignMeta(design: string): ReadDesignMeta;
export interface DesignMergeDraft {
    rawIds: string[];
    severity: DesignFinding["severity"];
    section: DesignFinding["section"];
    text: string;
}
export type ReadDesignMerge = {
    ok: true;
    merged: DesignMergeDraft[];
} | {
    ok: false;
    error: string;
};
/** The merge model's groups from the last `rovara-design-merge` block. It has no field for a citation: it cannot add one. */
export declare function readDesignMerge(answer: string): ReadDesignMerge;
export type DesignMergeFailure = "raw_missing" | "raw_repeated" | "raw_unknown" | "raw_duplicate" | "severity_changed" | "section_invented" | "section_mixed" | "text_not_from_raw" | "too_many" | "fingerprint_repeated";
export type DesignMergeCheck = {
    ok: true;
    findings: DesignFinding[];
} | {
    ok: false;
    failure: DesignMergeFailure;
};
/**
 * The merge model's groups, checked against the raw findings (3.5, 3.12 item 6). Every raw id appears in exactly one group and no group names an unknown id; a group's severity is
 * exactly the highest of its raw findings (so the model can neither soften a blocker nor raise a nit); all its raw findings share one section, which is the group's; its text is one of its
 * highest-severity raw findings' own words; its citations are taken by code from the raw findings, so none can be added. The model's free choices are the grouping and which top-severity
 * wording to show. The reviewers' words are kept on the finding (`rawFindings`), and its identity across rounds comes from them.
 */
export declare function checkDesignMerge(rawFindings: readonly RawDesignFinding[], merged: readonly DesignMergeDraft[]): DesignMergeCheck;
/**
 * The code-only merge: findings with the same section and the same words become one (highest severity, the first-found wording of that severity, the union of citations). Nothing is
 * reworded. When more than 30 remain, the lowest severities are left out and `omitted` counts the raw findings they held; blockers go last to be cut.
 */
export declare function mergeDesignFindingsByCode(rawFindings: readonly RawDesignFinding[]): {
    findings: DesignFinding[];
    omitted: number;
};
export interface DesignMergeResult {
    findings: DesignFinding[];
    omitted: number;
    /** "model" when the merge model's grouping passed every check; "code" otherwise. */
    source: "model" | "code";
    /** Why the model's merge was not used. Fixed codes only. */
    fallback?: DesignMergeFailure | "no_answer" | "unreadable";
}
/**
 * The merged findings. With no model answer (the Light tier, or a failed merge call), an unreadable one or one that fails a check, the code-only merge is used.
 * `verifiedRoles`: when given, raw findings of any other reviewer are left out BEFORE the merge (a voided reviewer's findings do not count and must not fail the round, 3.13); the count is
 * returned as `droppedUnverified`. Two raw findings that share an id but differ throw: that is a bug in the caller, never resolved by dropping one.
 */
export declare function mergeDesignFindings(rawFindings: readonly RawDesignFinding[], mergeAnswer?: string, options?: {
    verifiedRoles?: ReadonlySet<ReviewerRole>;
}): DesignMergeResult & {
    droppedUnverified: number;
};
/** A resolution as the planner wrote it. `settled` is not here: code sets it after the next round (3.12 item 4). */
export interface DesignResolutionDraft {
    findingId: string;
    action: "fixed" | "contested" | "asked" | "declined";
    note: string;
    evidence?: DesignCitation[];
    questionId?: "q1" | "q2" | "q3";
}
export type ReadDesignResolve = {
    ok: true;
    resolutions: DesignResolutionDraft[];
    questions: DesignQuestion[];
} | {
    ok: false;
    error: string;
};
/**
 * The planner's answers to the findings from the last `rovara-design-resolve` block. Each finding gets exactly one answer, a "contested" one carries evidence a reviewer could read
 * (a design or code citation: a source alone cannot argue a finding away, 3.12 item 5), and an "asked" one names a question that is in the block. There is no field for a severity.
 */
export declare function readDesignResolve(answer: string, findingIds: readonly string[]): ReadDesignResolve;
export {};
