import { z } from "zod";
/** The fixed causes. `exited` is the catch-all: the command ended with a failing code and wrote no readable result. */
export declare const EVAL_RUN_FAILURE_CODES: readonly ["missing_package", "missing_file", "command_not_found", "install_failed", "install_timed_out", "run_timed_out", "blocked_connection", "exited"];
export type EvalRunFailureCode = (typeof EVAL_RUN_FAILURE_CODES)[number];
/** The phase the cause was seen in: the project's install step (network allowed to package registries only) or the sealed eval run. */
export declare const EVAL_RUN_FAILURE_PHASES: readonly ["install", "run"];
/** The most output characters kept after redaction (the last 4 KB the sandbox read). */
export declare const EVAL_RUN_TAIL_MAX_CHARS = 4096;
/** One name: a module, package, file or command. A plain word shape only; anything else is dropped and the sentence says no name. */
export declare const EVAL_RUN_FAILURE_NAME: RegExp;
/**
 * TH1: what a sealed eval tried to reach besides the model helper. FIXED words only: a kind, a database port, and a host NAME (a plain dotted or single-label name, at most 45 characters, never an address, a path, a query or a
 * credential). At most 3 items, so the sentence stays short; `more` says a longer list was cut. A database is named by its port alone (its host is the project's own private name).
 */
export declare const EVAL_BLOCKED_REACH_MAX_ITEMS = 3;
export declare const EVAL_BLOCKED_HOST_MAX_CHARS = 45;
/** A lower-case host name: letters, digits and hyphens in labels of 1 to 45 characters, never all digits at the end (so never an IPv4 address). */
export declare const EVAL_BLOCKED_HOST: RegExp;
export declare const EvalBlockedReachSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"database">;
        port: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"service">;
        host: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "kind">>;
    more: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type EvalBlockedReach = z.infer<typeof EvalBlockedReachSchema>;
export declare const EvalRunDiagnosticSchema: z.ZodObject<{
    code: z.ZodEnum<{
        missing_package: "missing_package";
        missing_file: "missing_file";
        command_not_found: "command_not_found";
        install_failed: "install_failed";
        install_timed_out: "install_timed_out";
        run_timed_out: "run_timed_out";
        blocked_connection: "blocked_connection";
        exited: "exited";
    }>;
    phase: z.ZodEnum<{
        run: "run";
        install: "install";
    }>;
    name: z.ZodOptional<z.ZodString>;
    exitCode: z.ZodOptional<z.ZodNumber>;
    blocked: z.ZodOptional<z.ZodObject<{
        items: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"database">;
            port: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"service">;
            host: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "kind">>;
        more: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    tail: z.ZodString;
}, z.core.$strict>;
export type EvalRunDiagnostic = z.infer<typeof EvalRunDiagnosticSchema>;
/**
 * The fixed sentence for a cause, WITHOUT the "Not run: " lead. `named: false` is the public wording (counts-only views carry no name). A name is quoted only when it matches the allow-list shape.
 */
export declare function evalRunFailureSentence(diagnostic: Pick<EvalRunDiagnostic, "code" | "exitCode" | "name"> & {
    blocked?: EvalBlockedReach | undefined;
}, options?: {
    named?: boolean;
}): string;
/**
 * TH1: the fixed clause for a blocked connection, WITHOUT the "Not run: " lead and WITHOUT a final full stop (callers add them): "your eval tried to reach a database (port 5432) and an outside service
 * (api.example.com). Rovara's sealed check can't reach those yet". `named: false` (the public view) says the kinds only: no port, no host. Anything that is not a valid list gets the kind-less sentence. Never
 * echoes free text: a port is an integer and a host passed the allow-list shape (and is made inert).
 */
export declare function evalBlockedReachClause(blocked: EvalBlockedReach | undefined, named?: boolean): string;
