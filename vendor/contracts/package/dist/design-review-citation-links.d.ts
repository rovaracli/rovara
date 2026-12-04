import type { DesignCitation } from "./design-review.js";
/** The parts of a packet item that a citation is checked against. */
export interface CitablePacketItem {
    kind: string;
    ref: string;
    commitOrFetchedAt: string;
    digest: string;
}
/** The path rules of the code host's reader: relative, no empty, dot or dot-dot segment, no backslash, no hidden characters. */
export declare function plainPath(path: string): boolean;
/**
 * The path of a link to a code citation: each segment is URL-encoded on its own, so `%2e%2e` becomes `%252e%252e` and cannot be read back as `..`, and a `?` or `#` stays part of the name.
 * Undefined when the citation's path or commit is not plain (a link is never built from one). The card shows such a citation as "not checked" (`CODE_CITATION_UNCHECKED`) unless it matched a packet item.
 */
export declare function codeCitationLinkPath(citation: Extract<DesignCitation, {
    kind: "code";
}>): string | undefined;
/** The words on the card after a code citation that did not match an item a reviewer was given: the path is the reviewer's claim about the pinned commit, not something Rovara looked up. */
export declare const CODE_CITATION_UNCHECKED = "path at the pinned commit, not checked";
/** Whether a code citation matches a repository file the reviewer was GIVEN (same repo, path and commit prefix), as opposed to a path at the pin that nobody opened. */
export declare function codeCitationInPacket(citation: Extract<DesignCitation, {
    kind: "code";
}>, items: readonly CitablePacketItem[]): boolean;
