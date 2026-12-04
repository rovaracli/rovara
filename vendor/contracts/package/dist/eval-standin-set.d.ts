import { z } from "zod";
import { type EvalStandInBookEntry, type EvalStandInCounts, type EvalStandInPlan } from "./eval-standin-engine.js";
/** Fixed places inside the helper's container: the worker mounts the run directory read-only at `EVAL_STAND_IN_RUN_DIR`; the helper keeps its own summary on a tmpfs. */
export declare const EVAL_STAND_IN_RUN_DIR = "/rovara/standin";
export declare const EVAL_STAND_IN_SET_PATH = "/rovara/standin/set.json";
export declare const EVAL_STAND_IN_LEDGER_DIR = "/rovara/ledger";
export declare const EVAL_STAND_IN_SUMMARY_PATH = "/rovara/ledger/summary.json";
/** The plain and the TLS port the helper serves: the standard ones, because a vendor URL names no other. The helper binds them as a non-root user with no capability through one namespaced sysctl on its own container (net.ipv4.ip_unprivileged_port_start=0, see eval-standin-hosted.ts). */
export declare const EVAL_STAND_IN_HTTP_PORT = 80;
export declare const EVAL_STAND_IN_TLS_PORT = 443;
export declare const EVAL_STAND_IN_SET_MAX_BYTES: number;
export declare const EVAL_STAND_IN_SUMMARY_MAX_BYTES: number;
export declare const EVAL_STAND_IN_GAP_NAMES_MAX = 16;
export declare const EVAL_STAND_IN_NEW_HOSTS_MAX = 16;
declare const RecordedSchema: z.ZodObject<{
    method: z.ZodEnum<{
        GET: "GET";
        POST: "POST";
        PUT: "PUT";
        PATCH: "PATCH";
        DELETE: "DELETE";
        HEAD: "HEAD";
        OPTIONS: "OPTIONS";
    }>;
    host: z.ZodString;
    path: z.ZodString;
    query: z.ZodString;
    status: z.ZodNumber;
    contentType: z.ZodString;
    body: z.ZodString;
}, z.core.$strict>;
export type EvalStandInRecorded = z.infer<typeof RecordedSchema>;
export declare const EvalStandInSetSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    plan: z.ZodArray<z.ZodUnknown>;
    recorded: z.ZodArray<z.ZodObject<{
        method: z.ZodEnum<{
            GET: "GET";
            POST: "POST";
            PUT: "PUT";
            PATCH: "PATCH";
            DELETE: "DELETE";
            HEAD: "HEAD";
            OPTIONS: "OPTIONS";
        }>;
        host: z.ZodString;
        path: z.ZodString;
        query: z.ZodString;
        status: z.ZodNumber;
        contentType: z.ZodString;
        body: z.ZodString;
    }, z.core.$strict>>;
    book: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        status: z.ZodNumber;
        contentType: z.ZodString;
        body: z.ZodString;
        cls: z.ZodEnum<{
            recorded: "recorded";
            generated: "generated";
            generated_no_contract: "generated_no_contract";
            new_connection: "new_connection";
        }>;
    }, z.core.$strict>>;
    ca: z.ZodObject<{
        certPem: z.ZodString;
        keyPem: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export interface EvalStandInSetContent {
    readonly workspaceId: string;
    readonly operationId: string;
    readonly plan: EvalStandInPlan;
    readonly recorded: readonly EvalStandInRecorded[];
    readonly book: readonly EvalStandInBookEntry[];
    readonly ca: {
        readonly certPem: string;
        readonly keyPem: string;
    };
}
export type ParsedEvalStandInSet = EvalStandInSetContent;
/** The bytes of a set and their digest. Undefined when anything cannot be stored or the set would be past its limit: the caller then starts no helper (the eval runs exactly as it did). */
export declare function buildEvalStandInSetBytes(input: EvalStandInSetContent): {
    bytes: Uint8Array;
    digest: string;
} | undefined;
/** The content of a set's bytes, or undefined: the bytes must hash to the pinned digest, parse, and be bound to this company and task; the plan is checked again. Anything else is refused as a whole. */
export declare function parseEvalStandInSetBytes(bytes: Uint8Array, expected: {
    digest: string;
    workspaceId: string;
    operationId: string;
}): ParsedEvalStandInSet | undefined;
declare const GapName: z.ZodObject<{
    method: z.ZodString;
    host: z.ZodString;
    path: z.ZodString;
    cls: z.ZodEnum<{
        generated: "generated";
        generated_no_contract: "generated_no_contract";
        new_connection: "new_connection";
    }>;
}, z.core.$strict>;
export type EvalStandInGapName = z.infer<typeof GapName>;
/**
 * What the helper says it did: counts, the answers it made (for the book), and a few names. `trusted: false` carries nothing (a summary that could not be read says nothing: the worker then treats the run as one that
 * hit gaps). `foreign` are connections from any address but the one box it serves (closed unanswered); `refused` are requests refused before an answer (too large, unparsed). `tlsFailed` are TLS handshakes a client abandoned
 * (most often a client that does not trust the run's certificate authority, or one that pins a certificate: Rovara cannot stand in for those, and the PR says so).
 */
export declare const EvalStandInSummarySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    trusted: z.ZodLiteral<false>;
}, z.core.$strict>, z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    trusted: z.ZodLiteral<true>;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    digest: z.ZodString;
    counts: z.ZodObject<{
        recorded: z.ZodNumber;
        generated: z.ZodNumber;
        generatedNoContract: z.ZodNumber;
        newConnections: z.ZodNumber;
        served: z.ZodNumber;
        gapCalls: z.ZodNumber;
        saturated: z.ZodBoolean;
    }, z.core.$strict>;
    foreign: z.ZodNumber;
    refused: z.ZodNumber;
    tlsFailed: z.ZodNumber;
    additions: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        status: z.ZodNumber;
        contentType: z.ZodString;
        body: z.ZodString;
        cls: z.ZodEnum<{
            recorded: "recorded";
            generated: "generated";
            generated_no_contract: "generated_no_contract";
            new_connection: "new_connection";
        }>;
    }, z.core.$strict>>;
    gaps: z.ZodArray<z.ZodObject<{
        method: z.ZodString;
        host: z.ZodString;
        path: z.ZodString;
        cls: z.ZodEnum<{
            generated: "generated";
            generated_no_contract: "generated_no_contract";
            new_connection: "new_connection";
        }>;
    }, z.core.$strict>>;
    newHosts: z.ZodArray<z.ZodString>;
    telemetry: z.ZodOptional<z.ZodArray<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>>;
}, z.core.$strict>], "trusted">;
export type EvalStandInSummary = z.infer<typeof EvalStandInSummarySchema>;
export type TrustedEvalStandInSummary = Extract<EvalStandInSummary, {
    trusted: true;
}>;
export declare const UNTRUSTED_EVAL_STAND_IN_SUMMARY: EvalStandInSummary;
/** The summary one printed line holds, or undefined (an empty line, extra text, a count past its bound, a field that is not known). */
export declare function parseEvalStandInSummaryText(text: string): EvalStandInSummary | undefined;
/** A path with every long or number-heavy segment replaced by `{id}`: a name for the PR, never a value. */
export declare function evalStandInPathName(path: string): string;
/** What the eval result and its evidence carry for stand-ins: numbers and one flag, no host, path or body. `notCompared` are the questions dropped from both sides because of a gap. */
export declare const EVAL_STAND_IN_RAN_AGAINST_ENGINES: readonly ["Postgres", "MySQL", "Redis", "MongoDB"];
export declare const EvalStandInResultSchema: z.ZodObject<{
    recorded: z.ZodNumber;
    generated: z.ZodNumber;
    generatedNoContract: z.ZodNumber;
    newConnections: z.ZodNumber;
    notCompared: z.ZodNumber;
    saturated: z.ZodBoolean;
    telemetry: z.ZodOptional<z.ZodArray<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>>;
    ranAgainst: z.ZodOptional<z.ZodObject<{
        databases: z.ZodArray<z.ZodEnum<{
            Postgres: "Postgres";
            MySQL: "MySQL";
            Redis: "Redis";
            MongoDB: "MongoDB";
        }>>;
        hosts: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvalStandInResult = z.infer<typeof EvalStandInResultSchema>;
/** What one sandbox run reports of its stand-ins (the worker's own, never the repository's): whether it hit a gap, the round's counts, the fixed telemetry entries answered, the planned outside hosts and the databases stood in (by engine). */
export interface EvalStandInRunReport {
    readonly hitGap: boolean;
    readonly counts: EvalStandInCounts;
    readonly telemetry?: readonly string[] | undefined;
    readonly hosts?: readonly string[] | undefined;
    readonly databases?: readonly (typeof EVAL_STAND_IN_RAN_AGAINST_ENGINES)[number][] | undefined;
}
/** The engine a started service's port belongs to (the same ports the dry run reads). */
export declare function evalStandInEngineOfPort(port: number): (typeof EVAL_STAND_IN_RAN_AGAINST_ENGINES)[number] | undefined;
export declare function evalStandInResultOf(counts: EvalStandInCounts, notCompared: number, extras?: {
    telemetry?: readonly string[];
    ranAgainst?: {
        databases: readonly (typeof EVAL_STAND_IN_RAN_AGAINST_ENGINES)[number][];
        hosts: readonly string[];
    };
}): EvalStandInResult;
/** Whether a result has anything worth a line on the PR. */
export declare const evalStandInHasWords: (result: EvalStandInResult) => boolean;
/**
 * L4-EINT (E9, DEC 254zzz71): the fixed words beside the eval line. "Ran against stand-ins for Postgres and api.tiktok.com." / "3 answers were made up; both runs got the same answers." / "2 questions were not compared: ..." /
 * "Telemetry calls answered with OK: sentry.io." Names are the fixed engine words, planned host names in the strict shape and entries of the fixed telemetry list; numbers are bounded. A line is absent when it has nothing to say.
 */
export declare function evalStandInLines(result: EvalStandInResult): string[];
/** The one sentence form of `evalStandInLines` (the result's own notice). */
export declare function evalStandInLine(result: EvalStandInResult): string;
export {};
