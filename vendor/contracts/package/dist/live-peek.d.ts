import { z } from "zod";
/** The most bytes of patch text a peek returns, in all (the Ask context takes at most this much of a patch). */
export declare const PEEK_PATCH_MAX_BYTES = 32768;
/**
 * A peek has no callback: the worker never calls the broker for it. The invocation schema still requires a 32-character capability, so the broker puts this fixed filler there. It is not a capability
 * (no route accepts it), so a peek hands the worker no authority.
 */
export declare const PEEK_NO_CALLBACK_CAPABILITY: string;
/** The most changed files (and untracked names) a peek lists. */
export declare const PEEK_FILES_MAX = 200;
export declare const PeekPayloadSchema: z.ZodObject<{
    maxPatchBytes: z.ZodNumber;
}, z.core.$strict>;
export type PeekPayload = z.infer<typeof PeekPayloadSchema>;
export declare const PeekAnswerSchema: z.ZodObject<{
    accepted: z.ZodLiteral<true>;
    outcome: z.ZodEnum<{
        unavailable: "unavailable";
        peeked: "peeked";
    }>;
    files: z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        path: z.ZodString;
        additions: z.ZodNumber;
        deletions: z.ZodNumber;
        binary: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    untracked: z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        path: z.ZodString;
    }, z.core.$strict>>;
    patch: z.ZodString;
    patchTruncated: z.ZodBoolean;
    filesTruncated: z.ZodBoolean;
}, z.core.$strict>;
export type PeekAnswer = z.infer<typeof PeekAnswerSchema>;
/**
 * What the broker sends the dispatcher Lambda (direct invoke, never through the queue). The invocation is the broker-built `peek` worker invocation (strict, validated by `WorkerInvocationSchema`
 * in the dispatcher); it is not repeated in this file so that this file stays free of protocol.ts.
 */
export declare const DISPATCHER_PEEK_EVENT_KIND: "task-peek";
export interface DispatcherPeekEvent {
    kind: typeof DISPATCHER_PEEK_EVENT_KIND;
    invocation: unknown;
}
export declare function isDispatcherPeekEvent(value: unknown): value is DispatcherPeekEvent;
/** Why the dispatcher gave no peek. Every one is final for this Ask: the caller uses the pull request's diff instead. */
export declare const PEEK_REFUSALS: readonly ["not_running", "no_worker", "old_worker", "stale", "invalid", "unavailable"];
export declare const DispatcherPeekReplySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"peeked">;
    answer: z.ZodObject<{
        accepted: z.ZodLiteral<true>;
        outcome: z.ZodEnum<{
            unavailable: "unavailable";
            peeked: "peeked";
        }>;
        files: z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            path: z.ZodString;
            additions: z.ZodNumber;
            deletions: z.ZodNumber;
            binary: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        untracked: z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            path: z.ZodString;
        }, z.core.$strict>>;
        patch: z.ZodString;
        patchTruncated: z.ZodBoolean;
        filesTruncated: z.ZodBoolean;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodEnum<{
        invalid: "invalid";
        unavailable: "unavailable";
        old_worker: "old_worker";
        stale: "stale";
        not_running: "not_running";
        no_worker: "no_worker";
    }>;
}, z.core.$strict>], "outcome">;
export type DispatcherPeekReply = z.infer<typeof DispatcherPeekReplySchema>;
