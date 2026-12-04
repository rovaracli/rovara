import { z } from "zod";
import { type ModelReply } from "./model-family-common.js";
import { type BeforeTaskOrigin } from "./model-reply-provenance.js";
import { type ServedModelFamily } from "./model-served-family.js";
export declare const MODEL_REPLY_SET_VERSION = 1;
export declare const MODEL_REPLY_SET_MAX_REPLIES = 2000;
export declare const MODEL_REPLY_SET_MAX_BYTES: number;
export declare const MODEL_REPLY_PROMPT_CONTAINS_MAX_CHARS = 512;
export declare const MODEL_REPLY_SEQUENCE_MAX = 10000;
export declare const ModelReplyResponseSchema: z.ZodObject<{
    text: z.ZodString;
    toolCalls: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        args: z.ZodCustom<Record<string, unknown>, Record<string, unknown>>;
    }, z.core.$strict>>>;
    finish: z.ZodEnum<{
        length: "length";
        other: "other";
        stop: "stop";
        safety: "safety";
        tool_calls: "tool_calls";
    }>;
    usage: z.ZodOptional<z.ZodObject<{
        inputTokens: z.ZodNumber;
        outputTokens: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelReplyResponse = z.infer<typeof ModelReplyResponseSchema>;
export declare const ModelReplyMatchSchema: z.ZodObject<{
    model: z.ZodOptional<z.ZodString>;
    operation: z.ZodOptional<z.ZodEnum<{
        [x: string]: string;
    }>>;
    promptSha256: z.ZodOptional<z.ZodString>;
    promptContains: z.ZodOptional<z.ZodString>;
    sequence: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type ModelReplyMatch = z.infer<typeof ModelReplyMatchSchema>;
/** The FILE form: no provenance, no origin. */
export declare const ModelReplySetFileSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    family: z.ZodEnum<{
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>;
    replies: z.ZodArray<z.ZodType<{
        id: string;
        match: {
            model?: string | undefined;
            operation?: string | undefined;
            promptSha256?: string | undefined;
            promptContains?: string | undefined;
            sequence?: number | undefined;
        };
        response: {
            text: string;
            finish: "length" | "other" | "stop" | "safety" | "tool_calls";
            toolCalls?: {
                name: string;
                args: Record<string, unknown>;
            }[] | undefined;
            usage?: {
                inputTokens: number;
                outputTokens: number;
            } | undefined;
        };
    }, unknown, z.core.$ZodTypeInternals<{
        id: string;
        match: {
            model?: string | undefined;
            operation?: string | undefined;
            promptSha256?: string | undefined;
            promptContains?: string | undefined;
            sequence?: number | undefined;
        };
        response: {
            text: string;
            finish: "length" | "other" | "stop" | "safety" | "tool_calls";
            toolCalls?: {
                name: string;
                args: Record<string, unknown>;
            }[] | undefined;
            usage?: {
                inputTokens: number;
                outputTokens: number;
            } | undefined;
        };
    }, unknown>>>;
}, z.core.$strict>;
/** The RESOLVED form: every reply has the provenance the worker decided. */
export declare const ModelReplySetSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    family: z.ZodEnum<{
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>;
    replies: z.ZodArray<z.ZodType<{
        id: string;
        match: {
            model?: string | undefined;
            operation?: string | undefined;
            promptSha256?: string | undefined;
            promptContains?: string | undefined;
            sequence?: number | undefined;
        };
        response: {
            text: string;
            finish: "length" | "other" | "stop" | "safety" | "tool_calls";
            toolCalls?: {
                name: string;
                args: Record<string, unknown>;
            }[] | undefined;
            usage?: {
                inputTokens: number;
                outputTokens: number;
            } | undefined;
        };
        provenance: "before_task" | "independent" | "task_made";
        origin?: "customer_written" | "setup_agent_from_fakes" | "real_recording_capped" | "prompt_and_expected_shape" | "repo_file_at_base" | undefined;
    }, unknown, z.core.$ZodTypeInternals<{
        id: string;
        match: {
            model?: string | undefined;
            operation?: string | undefined;
            promptSha256?: string | undefined;
            promptContains?: string | undefined;
            sequence?: number | undefined;
        };
        response: {
            text: string;
            finish: "length" | "other" | "stop" | "safety" | "tool_calls";
            toolCalls?: {
                name: string;
                args: Record<string, unknown>;
            }[] | undefined;
            usage?: {
                inputTokens: number;
                outputTokens: number;
            } | undefined;
        };
        provenance: "before_task" | "independent" | "task_made";
        origin?: "customer_written" | "setup_agent_from_fakes" | "real_recording_capped" | "prompt_and_expected_shape" | "repo_file_at_base" | undefined;
    }, unknown>>>;
}, z.core.$strict>;
export type ModelReplySetFile = z.infer<typeof ModelReplySetFileSchema>;
export type ModelReplySet = z.infer<typeof ModelReplySetSchema>;
export type ModelReplyFileEntry = ModelReplySetFile["replies"][number];
export type ModelReplyEntry = ModelReplySet["replies"][number];
/** The canonical digest of a reply set (either form): SHA-256 over a fixed domain prefix and the canonical JSON (keys in alphabetical order; the reply ORDER is content, because the first match wins). */
export declare function modelReplySetDigest(set: ModelReplySetFile | ModelReplySet): string;
/** The SHA-256 (hex) of a reply's response in canonical JSON: what the ledger records instead of the reply text. */
export declare function modelReplyContentSha256(reply: Pick<ModelReplyEntry, "response">): string;
export type ParsedReplySetFile = {
    ok: true;
    set: ModelReplySetFile;
    digest: string;
} | {
    ok: false;
    reason: string;
};
export type ParsedReplySet = {
    ok: true;
    set: ModelReplySet;
    digest: string;
} | {
    ok: false;
    reason: string;
};
/** The strict parse of a repo file's bytes: size cap, JSON, then the FILE schema. Fixed words on failure; never throws. */
export declare function parseModelReplySetFileBytes(bytes: Uint8Array): ParsedReplySetFile;
/**
 * The strict parse of the helper's file (the resolved form, written by the worker). A reply that says `independent` is refused: bytes can carry any provenance, and `independent` is accepted only from the Rovara-side
 * channel (`createRovaraIndependentDecision`), never from a file.
 */
export declare function parseModelReplySetBytes(bytes: Uint8Array): ParsedReplySet;
/** What the worker decided for one reply: the provenance, and the content hash of the reply it decided about (`modelReplyEntrySha256`). A decision whose hash is not the stamped reply's is `task_made`. */
export interface ReplyProvenanceDecision {
    readonly provenance: "before_task" | "task_made";
    /** Required for `before_task`; ignored otherwise. */
    readonly origin?: BeforeTaskOrigin | undefined;
    readonly contentSha256: string;
}
declare const INDEPENDENT_BRAND: unique symbol;
/** An `independent` decision. Only `createRovaraIndependentDecision` makes one: the stamp accepts nothing else (a plain object, a copy or a spread of one is `task_made`). */
export interface IndependentReplyDecision {
    readonly provenance: "independent";
    readonly contentSha256: string;
    readonly [INDEPENDENT_BRAND]: true;
}
/**
 * The ONLY way to make an `independent` decision, for the Rovara-side channel that delivers the independent reply agent's replies (a separate delivery, never a file in the sandbox). The caller states which reply
 * content (`modelReplyEntrySha256`) it is for. Nothing in Part A calls this; the worker's code path for a Rovara-side delivery is Part B or later. A sandbox-writable value can never become one: the object is
 * registered in a module-private set, so a copy or a look-alike is not accepted.
 */
export declare function createRovaraIndependentDecision(contentSha256: string): IndependentReplyDecision;
/** The SHA-256 (hex) of a reply's `{id, match, response}` in canonical JSON: what a provenance decision is bound to, so an edit of any of the three changes it. */
export declare function modelReplyEntrySha256(reply: Pick<ModelReplyFileEntry, "id" | "match" | "response">): string;
/**
 * The resolved set for a file set and the worker's decisions (reply id to decision). A reply is `before_task` only when a decision for its id says so, names a known origin AND carries this reply's content hash;
 * `independent` only when the decision came from `createRovaraIndependentDecision` for this reply's content. Everything else (no decision, another hash, an unknown value, a look-alike object) is `task_made`: fail
 * closed. The file's order is kept: `decideFromBase` returns the file in the base commit's order.
 */
export declare function stampReplyProvenance(file: ModelReplySetFile, decisions: ReadonlyMap<string, ReplyProvenanceDecision | IndependentReplyDecision>): ModelReplySet;
export interface DecidedFromBase {
    /** The file to stamp: base replies in BASE order (an edited one in place of its base reply, a deleted one restored), then the candidate's other replies in the candidate's order. */
    readonly file: ModelReplySetFile;
    readonly decisions: Map<string, ReplyProvenanceDecision>;
}
/**
 * Provenance from the task's BASE COMMIT, by content (pure; the worker reads the two files, Part B). A candidate reply is `before_task` only if the base file has a reply with the same `{id, match, response}` (the same
 * canonical hash). An edited reply (same id, other content) is `task_made` and takes its base reply's place; a reply the base does not have is `task_made` and goes after the base replies; a base reply the candidate
 * deleted or renamed away is restored from the base as `before_task`, so reordering, deleting or renaming base replies cannot change which `before_task` reply wins. With no base file, or a base of another family,
 * every reply is `task_made`. `origin` is what the worker knows about how the base reply got into the project's set.
 */
export declare function decideFromBase(base: ModelReplySetFile | undefined, candidate: ModelReplySetFile, origin: BeforeTaskOrigin): DecidedFromBase;
export interface ModelCallFacts {
    readonly model: string | undefined;
    readonly operation: string;
    /** The prompt text of the request, or undefined when it could not be read. */
    readonly promptText: string | undefined;
}
export interface ReplySelection {
    readonly reply: ModelReplyEntry | undefined;
    /** The counts after this call: the number of calls that matched each reply's other criteria. A new map; the one passed in is not changed. */
    readonly nextCounts: Map<string, number>;
}
/**
 * The reply for a call: the FIRST reply (in the set's order) whose criteria all hold. `model` and `operation` are exact; `promptContains` is a literal, case-sensitive substring of the prompt text and never a regex;
 * `promptSha256` is the SHA-256 of the prompt text (a criterion on the prompt never matches a call whose prompt could not be read); `sequence` n selects the nth call that matches that reply's OTHER criteria, so the
 * counts advance for every reply whose other criteria matched, chosen or not. No match gives `reply: undefined` (unmatched). A set of another family than `family` matches nothing.
 */
export declare function selectModelReply(set: ModelReplySet | undefined, call: ModelCallFacts, counts: ReadonlyMap<string, number>, family?: ServedModelFamily): ReplySelection;
/** The `ModelReply` F0a's builders render for a reply's response. */
export declare function modelReplyOf(reply: Pick<ModelReplyEntry, "response">): ModelReply;
export {};
