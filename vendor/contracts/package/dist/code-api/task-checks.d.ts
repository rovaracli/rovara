import { z } from "zod";
/**
 * One check. `state`: not_run, running, passed, flaky, failed, unverified (could not be verified), out_of_date (ran on other code than the current), known_failing; read it as a string. `proves` names the plan claims it proves
 * (`1`, `1.1`); `what` is what the check does, in plain words. `before` and `after` are the result on the unchanged and the changed code (passed, failed, timed_out, or absent).
 */
export declare const CheckRowWireSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    proves: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
    what: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    before: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    after: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    ranOn: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        commit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        at: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    failures: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        test: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        cause: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    failuresNotListed: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    output: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    screenshots: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    retention: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
/** A review row. `role`: code or security. `state`: not_run, running, passed, findings, unfinished. */
export declare const ReviewRowWireSchema: z.ZodObject<{
    role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    findings: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        file: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        line: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        severity: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        accepted: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    }, z.core.$loose>>>>;
}, z.core.$loose>;
export declare const TaskChecksReadSchema: z.ZodObject<{
    checks: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        taskId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        candidateDigest: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        ranOn: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            commit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            at: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        acceptance: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            claimId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            checkIds: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        }, z.core.$loose>>>>;
        rows: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            proves: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            what: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            before: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            after: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            ranOn: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                commit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                at: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            failures: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                test: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                cause: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            failuresNotListed: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            output: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            screenshots: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            retention: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        reviews: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            findings: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                file: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                line: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                severity: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                accepted: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>>;
        securityScan: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            tool: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            counts: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodNumber>>>;
            items: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
        }, z.core.$loose>>>;
        notTested: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type TaskChecksRead = z.infer<typeof TaskChecksReadSchema>;
export declare const TASK_CHECKS_EXAMPLE: {
    readonly checks: {
        readonly taskId: "11111111-1111-4111-8111-111111111111";
        readonly candidateDigest: string;
        readonly ranOn: {
            readonly commit: string;
            readonly at: "2026-11-15T10:20:00.000Z";
        };
        readonly acceptance: readonly [{
            readonly claimId: "1";
            readonly text: "Add GET /health";
            readonly checkIds: readonly ["unit"];
        }];
        readonly rows: readonly [{
            readonly id: "unit";
            readonly label: "Unit tests";
            readonly kind: "test";
            readonly state: "failed";
            readonly proves: readonly ["1", "1.1"];
            readonly what: "Runs the unit tests of the service";
            readonly before: "passed";
            readonly after: "failed";
            readonly failures: readonly [{
                readonly test: "health.test.ts::answers 200";
                readonly cause: "the change to src/health.ts";
            }];
            readonly output: {
                readonly kind: "output";
                readonly href: string;
            };
            readonly retention: "kept";
        }];
        readonly reviews: readonly [{
            readonly role: "code";
            readonly state: "passed";
            readonly findings: readonly [];
        }, {
            readonly role: "security";
            readonly state: "findings";
            readonly findings: readonly [{
                readonly file: "src/health.ts";
                readonly line: 4;
                readonly severity: "medium";
                readonly text: "The version is public";
                readonly accepted: false;
            }];
        }];
        readonly notTested: readonly ["The deploy script"];
    };
};
