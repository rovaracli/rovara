import type { DesignCitation, DesignQuestion, ReviewerRole } from "./design-review.js";
import { type CitablePacketItem } from "./design-review-citation-links.js";
export { CODE_CITATION_UNCHECKED, codeCitationInPacket, codeCitationLinkPath, type CitablePacketItem } from "./design-review-citation-links.js";
import type { DesignResolutionDraft, RawDesignFinding } from "./design-review-block.js";
/** `over_limit`: a well-formed citation left out because the finding already holds five (design and code citations are kept before source items). Set by the reader, never by the packet check. */
export declare const CITATION_DROP_REASONS: readonly ["source_not_in_packet", "source_digest_mismatch", "code_not_allowed", "over_limit"];
export type CitationDropReason = (typeof CITATION_DROP_REASONS)[number];
export interface DroppedCitation {
    rawId: string;
    role: ReviewerRole;
    reason: CitationDropReason;
    citation: DesignCitation;
}
export interface DroppedFinding {
    rawId: string;
    role: ReviewerRole;
    severity: RawDesignFinding["severity"];
    section: RawDesignFinding["section"];
    reason: "no_valid_citation";
}
/** The packets of a round: each reviewer's items, by role. A role that is missing here has no packet, and none of its source or code citations is accepted. */
export type ReviewerPackets = ReadonlyMap<ReviewerRole, readonly CitablePacketItem[]> | Partial<Record<ReviewerRole, readonly CitablePacketItem[]>>;
/** The pinned base commit of each repository the round may read, by the name section 8 uses. */
export type PinnedCommits = Readonly<Record<string, string>>;
/** Why a citation is not acceptable for this packet, or undefined when it is. */
export declare function citationProblem(citation: DesignCitation, items: readonly CitablePacketItem[], pins?: PinnedCommits): CitationDropReason | undefined;
export interface CitationFilterResult {
    /** The reviewers' findings with only acceptable citations, in the order given. A finding with none left is not here. */
    findings: RawDesignFinding[];
    droppedCitations: DroppedCitation[];
    droppedFindings: DroppedFinding[];
}
/** Keeps each finding's citations that match the packet of the reviewer that wrote it, and drops the findings that are left with none. */
export declare function filterReviewerCitations(raw: readonly RawDesignFinding[], packets: ReviewerPackets, pins?: PinnedCommits): CitationFilterResult;
export interface ResolveCitationResult {
    resolutions: DesignResolutionDraft[];
    questions: DesignQuestion[];
    droppedCitations: number;
    /** Findings the planner "contested" whose evidence is left with no design or code citation after the check. The caller refuses those contests (a source alone cannot argue a finding away). */
    uncontestable: string[];
}
/**
 * The planner's resolve evidence and question evidence, checked like a reviewer's citations. `items` is every item any reviewer of the round was given (the planner reads the same design and sources);
 * `pins` are the round's pinned commits. A failing citation is dropped; the planner's text is kept.
 */
export declare function checkResolveCitations(input: {
    resolutions: readonly DesignResolutionDraft[];
    questions: readonly DesignQuestion[];
    items: readonly CitablePacketItem[];
    pins?: PinnedCommits;
}): ResolveCitationResult;
