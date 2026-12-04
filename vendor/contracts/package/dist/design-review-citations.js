import { codeCitationInPacket, plainPath } from "./design-review-citation-links.js";
// The browser-safe part of the citation rules (link path, "not checked" words, the packet match) lives in design-review-citation-links.ts; it is re-exported here so the Node entry keeps one place to import from.
export { CODE_CITATION_UNCHECKED, codeCitationInPacket, codeCitationLinkPath } from "./design-review-citation-links.js";
/** `over_limit`: a well-formed citation left out because the finding already holds five (design and code citations are kept before source items). Set by the reader, never by the packet check. */
export const CITATION_DROP_REASONS = ["source_not_in_packet", "source_digest_mismatch", "code_not_allowed", "over_limit"];
function itemsOf(packets, role) {
    const found = packets instanceof Map ? packets.get(role) : packets[role];
    return found ?? [];
}
/** Why a citation is not acceptable for this packet, or undefined when it is. */
export function citationProblem(citation, items, pins = {}) {
    if (citation.kind === "design")
        return undefined;
    if (citation.kind === "source") {
        const sameRef = items.filter((item) => item.ref === citation.ref);
        if (sameRef.length === 0)
            return "source_not_in_packet";
        return sameRef.some((item) => item.digest === citation.digest) ? undefined : "source_digest_mismatch";
    }
    // The schema already holds the commit to 7 to 64 lowercase hex characters; it is checked again here for a citation that did not come through the schema (a pin is 40 at most).
    if (!/^[a-f0-9]{7,40}$/u.test(citation.commit))
        return "code_not_allowed";
    if (codeCitationInPacket(citation, items))
        return undefined;
    const pin = Object.hasOwn(pins, citation.repo) ? pins[citation.repo] : undefined;
    return pin !== undefined && pin.startsWith(citation.commit) && plainPath(citation.path) ? undefined : "code_not_allowed";
}
/** Keeps each finding's citations that match the packet of the reviewer that wrote it, and drops the findings that are left with none. */
export function filterReviewerCitations(raw, packets, pins = {}) {
    const findings = [];
    const droppedCitations = [];
    const droppedFindings = [];
    for (const finding of raw) {
        const items = itemsOf(packets, finding.role);
        const kept = [];
        for (const citation of finding.citations) {
            const problem = citationProblem(citation, items, pins);
            if (problem === undefined)
                kept.push(citation);
            else
                droppedCitations.push({ rawId: finding.rawId, role: finding.role, reason: problem, citation });
        }
        if (kept.length === 0)
            droppedFindings.push({ rawId: finding.rawId, role: finding.role, severity: finding.severity, section: finding.section, reason: "no_valid_citation" });
        else
            findings.push({ ...finding, citations: kept });
    }
    return { findings, droppedCitations, droppedFindings };
}
/**
 * The planner's resolve evidence and question evidence, checked like a reviewer's citations. `items` is every item any reviewer of the round was given (the planner reads the same design and sources);
 * `pins` are the round's pinned commits. A failing citation is dropped; the planner's text is kept.
 */
export function checkResolveCitations(input) {
    let dropped = 0;
    const keep = (citations) => citations.filter((citation) => {
        const ok = citationProblem(citation, input.items, input.pins) === undefined;
        if (!ok)
            dropped += 1;
        return ok;
    });
    const uncontestable = [];
    const resolutions = input.resolutions.map((resolution) => {
        if (resolution.evidence === undefined)
            return resolution;
        const rest = { findingId: resolution.findingId, action: resolution.action, note: resolution.note, ...(resolution.questionId === undefined ? {} : { questionId: resolution.questionId }) };
        const kept = keep(resolution.evidence);
        if (resolution.action === "contested" && !kept.some((citation) => citation.kind !== "source"))
            uncontestable.push(resolution.findingId);
        return kept.length === 0 ? rest : { ...rest, evidence: kept };
    });
    const questions = input.questions.map((question) => ({ ...question, evidence: keep(question.evidence) }));
    return { resolutions, questions, droppedCitations: dropped, uncontestable };
}
