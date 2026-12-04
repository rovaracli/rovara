import { z } from "zod";
import { type ReviewerPacketItemSchema, type ReviewerRole } from "./design-review.js";
export type PacketItemKind = z.infer<typeof ReviewerPacketItemSchema>["kind"];
export type ReviewerPacketItem = z.infer<typeof ReviewerPacketItemSchema>;
export declare const PACKET_DIGEST_VERSION = 1;
/**
 * The frames the packet puts material in. The prompts' rule 3 names every one of them, so the model is told about exactly the frames it will meet:
 * "source-file" holds every item (the design, the requirements, repository files, meta repository files and MCP items), "source-result" is the inner block of an MCP item, and
 * "request-information" holds the request (comprehension only).
 */
export declare const PACKET_FRAME_TAGS: readonly ["source-file", "source-result", "request-information"];
export type PacketFrameTag = (typeof PACKET_FRAME_TAGS)[number];
/** The SHA-256 of a prompt's id, version and text, as 64 hex characters. The one formula: the packet digest and the run record (`ReviewerRun.promptDigest`) both use it. */
export declare function promptDigest(prompt: {
    readonly id: string;
    readonly version: number;
    readonly text: string;
}): string;
/** One document the reviewer is given, as the broker read it. */
export interface PacketDocument {
    kind: PacketItemKind;
    ref: string;
    /** A commit sha for repository items, the fetch time for an MCP item, the artifact's revision for the design and the requirements. */
    commitOrFetchedAt: string;
    /** The text as read. The worker sends `renderPacketDocument(document)`. */
    text: string;
}
export interface PacketDelivery {
    role: ReviewerRole;
    /** The registered prompt of the role (id, version, text). Its digest is `promptDigest`, the one formula the run record uses too. */
    rolePrompt: {
        id: string;
        version: number;
        text: string;
    };
    documents: readonly PacketDocument[];
    /** Comprehension only. */
    request?: string | undefined;
}
/** What a worker fetches from the broker for one reviewer (the broker's packet, without its bookkeeping). Strict and bounded: the worker refuses anything else. */
export declare const PACKET_DELIVERY_BYTES_MAX = 2000000;
export declare const PacketDeliverySchema: z.ZodObject<{
    role: z.ZodEnum<{
        comprehension: "comprehension";
        critic: "critic";
        codebase: "codebase";
        zoom_out: "zoom_out";
        critic_b: "critic_b";
    }>;
    rolePrompt: z.ZodObject<{
        id: z.ZodString;
        version: z.ZodNumber;
        text: z.ZodString;
    }, z.core.$strict>;
    documents: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            design: "design";
            requirements: "requirements";
            repo_file: "repo_file";
            meta_repo_file: "meta_repo_file";
            mcp_item: "mcp_item";
        }>;
        ref: z.ZodString;
        commitOrFetchedAt: z.ZodString;
        text: z.ZodString;
    }, z.core.$strict>>;
    request: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * What a frame-like tag reads as once it is normalised: the text after an angle bracket, folded with NFKC (fullwidth letters and slashes, ligatures), lower-cased, stripped of spaces and invisible
 * characters, with slash look-alikes read as `/`. Returns the frame name when the text starts a frame tag, whatever the spelling. Names that are spelled with letters from other scripts are not folded
 * (that would need a confusables table); the frame is closed by its own tag only, and the digest and frame attributes are what the citation check reads.
 */
export declare function frameTagNameAt(afterBracket: string): PacketFrameTag | undefined;
/**
 * Every opening or closing tag of a frame, in any spelling that normalises to one (case, spaces, a slash set apart, fullwidth or look-alike brackets, slashes and letters), loses its angle bracket
 * (written `&lt;`; `options.frames` limits which frames count), so material cannot close its own frame or open a forged one. `options.keep` names frames whose REAL ASCII tags must stay as they are (an MCP item is framed by the context-tools route
 * with `source-result`); a look-alike spelling of a kept frame is still defused, because the real one never uses it.
 */
export declare function defuseFrameTags(text: string, options?: {
    keep?: readonly PacketFrameTag[];
    frames?: readonly PacketFrameTag[];
}): string;
/** The text as the reviewer reads it: invisible characters (bidi, zero width, control) removed, then every frame-like tag defused. The packet digest stays the digest of the text as READ. */
export declare function neutralizePacketText(text: string, options?: {
    keepSourceResult?: boolean;
}): string;
/**
 * The text of a document as it goes in the reviewer's message: inside a labelled data block. The opening tag shows exactly what a citation must carry and the citation check compares:
 * the item's packet `ref` (an MCP item as `sourceId:itemRef`), `at` (the commit, or the fetch time) and `digest` (SHA-256 of the text as read). An MCP item is already framed by the
 * context-tools route (`frameResult`) and stays framed inside this block. A frame-like tag in the text is defused (`neutralizePacketText`), so the text cannot end its own frame.
 */
export declare function renderPacketDocument(document: PacketDocument): string;
/** The request text, labelled as information (comprehension only). */
export declare function renderPacketRequest(text: string): string;
export declare function itemOf(document: PacketDocument): ReviewerPacketItem;
/**
 * The packet digest: SHA-256 of the canonical JSON of the role, the role prompt's id, version and digest, every item's record, and the request's digest (comprehension only).
 * It is computed from the text a delivery really carries, so a worker that recomputes it from what it sends gets the broker's digest only if it sends the broker's packet.
 */
export declare function packetDigestOf(delivery: PacketDelivery): string;
/**
 * The first request of a reviewer session, exactly: the system message is the role prompt (it ends at the material marker) and the one user message holds the request information
 * (comprehension only) and every document, each rendered by `renderPacketDocument`. The worker sends these two strings and nothing else.
 */
export declare function reviewerMessagesOf(delivery: PacketDelivery): {
    system: string;
    user: string;
};
