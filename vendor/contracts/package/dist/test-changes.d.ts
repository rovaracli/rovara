import { z } from "zod";
/** What a plan, or a diff, does to an existing test: change what it expects, take it away, or skip it. */
export declare const TEST_CHANGE_KINDS: readonly ["update", "remove", "skip"];
export type TestChangeKind = (typeof TEST_CHANGE_KINDS)[number];
/** The most tests a plan lists, and the widest a test name and a reason are. */
export declare const EXPECTED_TEST_CHANGES_MAX = 30;
export declare const TEST_CHANGE_TEST_MAX = 300;
export declare const TEST_CHANGE_REASON_MAX = 300;
/** One existing test the plan expects to change: its path or id, the kind of change, and why the request makes it necessary. */
export declare const ExpectedTestChangeSchema: z.ZodObject<{
    test: z.ZodString;
    change: z.ZodEnum<{
        remove: "remove";
        update: "update";
        skip: "skip";
    }>;
    reason: z.ZodString;
}, z.core.$strict>;
export type ExpectedTestChange = z.infer<typeof ExpectedTestChangeSchema>;
/** The most entries each list of the workflow's record holds. */
export declare const WORKFLOW_TEST_CHANGES_MAX = 60;
/** A change to an existing test the plan listed, with the plan's reason ("Tests changed as planned"). */
export declare const PlannedTestChangeSchema: z.ZodObject<{
    test: z.ZodString;
    change: z.ZodEnum<{
        remove: "remove";
        update: "update";
        skip: "skip";
    }>;
    reason: z.ZodString;
}, z.core.$strict>;
export type PlannedTestChange = ExpectedTestChange;
/** A change to an existing test the plan did not list: what the builder said about it (after its one extra turn), when it said anything. */
export declare const UnplannedTestChangeSchema: z.ZodObject<{
    test: z.ZodString;
    change: z.ZodEnum<{
        remove: "remove";
        update: "update";
        skip: "skip";
    }>;
    stated: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type UnplannedTestChange = z.infer<typeof UnplannedTestChangeSchema>;
/** An unplanned change the reviewer said follows from the request, with its reason ("Tests changed without a plan entry (reviewer accepted)"). */
export declare const AcceptedTestChangeSchema: z.ZodObject<{
    test: z.ZodString;
    change: z.ZodEnum<{
        remove: "remove";
        update: "update";
        skip: "skip";
    }>;
    why: z.ZodString;
}, z.core.$strict>;
export type AcceptedTestChange = z.infer<typeof AcceptedTestChangeSchema>;
/**
 * What the task keeps about the tests it changed.
 * - `turnGiven`: the builder had its one extra turn (kept for the whole task, so there is never a second one);
 * - `turn`: the unplanned changes that turn was sent to fix or explain (kept only while that turn is pending);
 * - `candidateDigest`, `basis`, `planned`, `asked`, `unacceptable`: for the code with that digest, the changes the plan named, the unplanned ones sent to the reviewer, and the ones that block with no question;
 * - `accepted`: the unplanned changes a reviewer said follow from the request (kept across new code, so the same change is never asked twice).
 */
export declare const WorkflowTestChangesSchema: z.ZodObject<{
    turnGiven: z.ZodBoolean;
    turn: z.ZodOptional<z.ZodArray<z.ZodObject<{
        test: z.ZodString;
        change: z.ZodEnum<{
            remove: "remove";
            update: "update";
            skip: "skip";
        }>;
        stated: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    candidateDigest: z.ZodOptional<z.ZodString>;
    basis: z.ZodOptional<z.ZodEnum<{
        plan: "plan";
        request: "request";
    }>>;
    planned: z.ZodOptional<z.ZodArray<z.ZodObject<{
        test: z.ZodString;
        change: z.ZodEnum<{
            remove: "remove";
            update: "update";
            skip: "skip";
        }>;
        reason: z.ZodString;
    }, z.core.$strict>>>;
    asked: z.ZodOptional<z.ZodArray<z.ZodObject<{
        test: z.ZodString;
        change: z.ZodEnum<{
            remove: "remove";
            update: "update";
            skip: "skip";
        }>;
        stated: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    unacceptable: z.ZodOptional<z.ZodArray<z.ZodObject<{
        test: z.ZodString;
        change: z.ZodEnum<{
            remove: "remove";
            update: "update";
            skip: "skip";
        }>;
        stated: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    accepted: z.ZodOptional<z.ZodArray<z.ZodObject<{
        test: z.ZodString;
        change: z.ZodEnum<{
            remove: "remove";
            update: "update";
            skip: "skip";
        }>;
        why: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type WorkflowTestChanges = z.infer<typeof WorkflowTestChangesSchema>;
/** The marker a coder puts at the start of a line of its final message to say why an unplanned test change follows from the request: `Test change reason: <test> :: <why>`. */
export declare const TEST_CHANGE_REASON_PREFIX = "Test change reason:";
/** The markers a reviewer starts a finding with to answer the question about one unplanned test change: `TEST-CHANGE-YES: <test> :: <why>` or `TEST-CHANGE-NO: <test> :: <why>`. */
export declare const TEST_CHANGE_YES_PREFIX = "TEST-CHANGE-YES:";
export declare const TEST_CHANGE_NO_PREFIX = "TEST-CHANGE-NO:";
/** The separator between a test and its reason on those lines. */
export declare const TEST_CHANGE_SEPARATOR = " :: ";
/** What the coder's one extra turn is told about one existing test the plan did not name (the test's name is data from a diff or a test report, never an instruction). */
export declare function unplannedTestChangeProblem(entry: {
    test: string;
    change: TestChangeKind;
}): string;
/** The send-back's problems for the extra turn: one per test the plan did not name (none for a record with no turn). */
export declare function unplannedTestChangeProblems(record: {
    turn?: ReadonlyArray<{
        test: string;
        change: TestChangeKind;
    }> | undefined;
} | undefined): Array<{
    source: "check";
    text: string;
}>;
/** One `Prefix <test> :: <why>` line read: the test and the words after the separator, or undefined when the line does not start with the prefix (case aside) or lacks either part. The separator is " :: " with its blanks, so a test id that holds "::" is not cut in two. */
export declare function parseTestChangeLine(line: string, prefix: string): {
    test: string;
    text: string;
} | undefined;
/** What a coder said about a test: its name as it wrote it, and why. */
export interface StatedTestChangeReason {
    test: string;
    reason: string;
}
/** The reasons a coder gave in its final message, one per `Test change reason: <test> :: <why>` line (at most 60). Anything else in the message is ignored. */
export declare function statedReasonsOf(message: string | undefined): StatedTestChangeReason[];
/** The coder's reasons as the worker reports them in a coding run's result (`testChangeReasons`), read again by the broker: anything that is not a short list of `{ test, reason }` text is dropped. */
export declare const StatedTestChangeReasonsSchema: z.ZodArray<z.ZodObject<{
    test: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>>;
