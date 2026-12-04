import { z } from "zod";
export declare const FAILURE_CAUSES_ARTIFACT = "failure-causes.json";
export declare const FAILURE_CAUSES_FILE_MAX_BYTES: number;
/** The most checks one file carries causes for (a pack has at most 64 checks). */
export declare const FAILURE_CAUSES_CHECKS_MAX = 64;
/** The most failing tests a pull request block or a task page lists in all; the rest are counted. */
export declare const FAILURE_CAUSES_LISTED_MAX = 10;
export declare const FailureCauseSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"change">;
    paths: z.ZodArray<z.ZodString>;
    pathsCount: z.ZodNumber;
    commit: z.ZodOptional<z.ZodString>;
    basis: z.ZodArray<z.ZodEnum<{
        named_in_failure: "named_in_failure";
        own_test_file: "own_test_file";
    }>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"unknown">;
    reason: z.ZodEnum<{
        no_failure_details: "no_failure_details";
        no_changed_file_named: "no_changed_file_named";
        weak_evidence: "weak_evidence";
        several_changes: "several_changes";
    }>;
}, z.core.$strict>], "kind">;
export type FailureCauseWire = z.infer<typeof FailureCauseSchema>;
/** One failing test and the cause found for it. At most `failuresMax` in a check: past that the worker writes none (the check keeps its per-check line). */
export declare const FailureCausesSchema: z.ZodArray<z.ZodObject<{
    testId: z.ZodString;
    cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"change">;
        paths: z.ZodArray<z.ZodString>;
        pathsCount: z.ZodNumber;
        commit: z.ZodOptional<z.ZodString>;
        basis: z.ZodArray<z.ZodEnum<{
            named_in_failure: "named_in_failure";
            own_test_file: "own_test_file";
        }>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"unknown">;
        reason: z.ZodEnum<{
            no_failure_details: "no_failure_details";
            no_changed_file_named: "no_changed_file_named";
            weak_evidence: "weak_evidence";
            several_changes: "several_changes";
        }>;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>>;
export type FailureCauses = z.infer<typeof FailureCausesSchema>;
/** The file the worker writes. Bound to the digest of the code the checks ran on; the broker ignores a file for any other code. */
export declare const FailureCausesFileSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    checks: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        causes: z.ZodArray<z.ZodObject<{
            testId: z.ZodString;
            cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"change">;
                paths: z.ZodArray<z.ZodString>;
                pathsCount: z.ZodNumber;
                commit: z.ZodOptional<z.ZodString>;
                basis: z.ZodArray<z.ZodEnum<{
                    named_in_failure: "named_in_failure";
                    own_test_file: "own_test_file";
                }>>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"unknown">;
                reason: z.ZodEnum<{
                    no_failure_details: "no_failure_details";
                    no_changed_file_named: "no_changed_file_named";
                    weak_evidence: "weak_evidence";
                    several_changes: "several_changes";
                }>;
            }, z.core.$strict>], "kind">;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type FailureCausesFile = z.infer<typeof FailureCausesFileSchema>;
/**
 * The part of a pull request line for one failing test, from a cause: the test id and then the change that most likely broke it, or "unknown" and why. `inert` makes every repository-written word safe (the renderer's own
 * `inertEvidenceText`); the commit is shown as its first 7 characters. The words are fixed here.
 */
export declare function failureCauseWords(cause: FailureCauseWire, inert: (text: string, max: number) => string): string;
