import { z } from "zod";
import { type GeneralFakeReason } from "./general-fakes.js";
import { type OpenApiFake, type SerializedOpenApiFake } from "./openapi-fake.js";
/** What every answer of a Rovara-made fake carries, as a response header: the answer is "Made by Rovara", never change proof. Also on the fixed "cannot answer" answers. */
export declare const GENERAL_FAKE_ANSWER_HEADER = "x-rovara-label";
export declare const GENERAL_FAKE_ANSWER_LABEL = "madeByRovara";
/** The one answer of a call the fake cannot serve (no body of the customer's is echoed). */
export declare const GENERAL_FAKE_CANNOT_ANSWER_BODY: string;
/** The port the helper serves on (not privileged: the helper's container takes no sysctl and no capability). */
export declare const GENERAL_FAKES_HELPER_PORT = 8080;
/** Where the launcher mounts the run's directory (read-only) and the helper's own tmpfs (the summary file). Fixed: the program takes no path argument. */
export declare const GENERAL_FAKES_RUN_DIR = "/rovara/fakes";
export declare const GENERAL_FAKES_SET_PATH = "/rovara/fakes/set.json";
export declare const GENERAL_FAKES_LEDGER_DIR = "/rovara/ledger";
export declare const GENERAL_FAKES_SUMMARY_PATH = "/rovara/ledger/summary.json";
/** The most bytes a set file may weigh, and the most calls a summary counts exactly (past it the summary says "saturated" and the worker marks every check). */
export declare const GENERAL_FAKES_SET_MAX_BYTES: number;
export declare const GENERAL_FAKES_SUMMARY_MAX_COUNT = 100000;
export declare const GENERAL_FAKES_SUMMARY_MAX_BYTES: number;
declare const NOT_BUILT_REASONS: readonly ["no_spec", "spec_unreadable", "spec_ambiguous"];
export type GeneralFakeNotBuiltReason = (typeof NOT_BUILT_REASONS)[number];
export declare const GeneralFakesSetSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    services: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        status: z.ZodLiteral<"built">;
        fake: z.ZodCustom<SerializedOpenApiFake, SerializedOpenApiFake>;
    }, z.core.$strict>, z.ZodObject<{
        status: z.ZodLiteral<"not_built">;
        reason: z.ZodEnum<{
            no_spec: "no_spec";
            spec_unreadable: "spec_unreadable";
            spec_ambiguous: "spec_ambiguous";
        }>;
    }, z.core.$strict>]>>;
}, z.core.$strict>;
export type GeneralFakesSet = z.infer<typeof GeneralFakesSetSchema>;
export type GeneralFakeServiceFake = {
    readonly status: "built";
    readonly fake: OpenApiFake;
} | {
    readonly status: "not_built";
    readonly reason: GeneralFakeReason;
};
export declare const sha256HexOfBytes: (bytes: Uint8Array) => string;
/** The bytes of a set for these fakes (JSON, no extra whitespace) and their digest. Undefined when a fake cannot be stored or the set would be past its size limit: the caller then starts no helper. */
export declare function buildGeneralFakesSetBytes(input: {
    workspaceId: string;
    operationId: string;
    fakes: readonly GeneralFakeServiceFake[];
}): {
    bytes: Uint8Array;
    digest: string;
} | undefined;
/**
 * The fakes of a set's bytes, or undefined. The bytes must hash to `expected.digest` (the digest the worker pinned in the helper's arguments), parse as a set, and be bound to `expected.workspaceId` and
 * `expected.operationId`. Anything else (too big, another digest, another company or task, a fake that does not revive) is refused as a whole.
 */
export declare function parseGeneralFakesSetBytes(bytes: Uint8Array, expected: {
    digest: string;
    workspaceId: string;
    operationId: string;
}): GeneralFakeServiceFake[] | undefined;
/**
 * What the helper says it did, and nothing else: counts. `trusted: false` carries no counts (a summary that could not be read says nothing). `served` are calls a fake answered; `cannotAnswer` are calls it
 * answered with its fixed "cannot answer"; `foreign` are connections from any address but the one sandbox it serves (closed unanswered); `unrouted` are requests for a path no service answers (a fixed 404); `refused` are requests it refused before answering (too large).
 * `saturated` means a counter reached its limit, so the counts are lower bounds: the worker then marks every check of the round.
 */
export declare const GeneralFakesSummarySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    trusted: z.ZodLiteral<false>;
}, z.core.$strict>, z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    trusted: z.ZodLiteral<true>;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    digest: z.ZodString;
    served: z.ZodNumber;
    cannotAnswer: z.ZodObject<{
        no_spec: z.ZodNumber;
        spec_unreadable: z.ZodNumber;
        spec_ambiguous: z.ZodNumber;
        operation_unknown: z.ZodNumber;
        operation_unsupported: z.ZodNumber;
    }, z.core.$strict>;
    foreign: z.ZodNumber;
    unrouted: z.ZodNumber;
    refused: z.ZodNumber;
    saturated: z.ZodBoolean;
}, z.core.$strict>], "trusted">;
export type GeneralFakesSummary = z.infer<typeof GeneralFakesSummarySchema>;
export type TrustedGeneralFakesSummary = Extract<GeneralFakesSummary, {
    trusted: true;
}>;
export declare const UNTRUSTED_GENERAL_FAKES_SUMMARY: GeneralFakesSummary;
/** The reasons a call can be counted under, in the order the worker blames them: `start_failed` is the worker's own and is never in a summary. */
export declare const GENERAL_FAKES_COUNTED_REASONS: ("no_spec" | "spec_unreadable" | "spec_ambiguous" | "operation_unsupported" | "operation_unknown")[];
/** The summary one printed line holds, or undefined (an empty line, extra text, a count past its bound, a field that is not known). Never "no calls". */
export declare function parseGeneralFakesSummaryText(text: string): GeneralFakesSummary | undefined;
/** The limits a set is held to, for tests and for the helper's own message-free refusals. */
export declare const GENERAL_FAKES_SET_LIMITS: {
    readonly bytes: number;
    readonly services: 8;
    readonly operations: 256;
};
export {};
