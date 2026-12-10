export declare const PLAN_UNREADABLE_CATEGORIES: readonly ["e2e-shape", "checks-shape", "claims-shape", "too-long", "wrong-e2e-version", "work-breakdown", "other"];
export type PlanUnreadableCategory = (typeof PLAN_UNREADABLE_CATEGORIES)[number];
/** What the owner is told when a plan could not be read: one fixed sentence per category, never the validator's words. */
export declare const PLAN_UNREADABLE_SENTENCES: Readonly<Record<PlanUnreadableCategory, string>>;
/** The category a task's stored unreadable-plan record names: its own when it is one this release knows, else worked out from the stored problems. */
export declare function storedPlanUnreadableCategory(stored: {
    category?: string | undefined;
    errors?: readonly string[] | undefined;
}): PlanUnreadableCategory;
/**
 * The one sentence that says why a plan could not be used, in fixed words: what Slack, Linear and the web card all say first (the stop record's `reason` is this sentence). `name` is the document ("plan", "coding plan"); with no category
 * the sentence says only that it could not be read. `autoRetried`: Rovara already asked once more by itself and got the same problem.
 */
export declare function planUnreadableWords(input: {
    name: string;
    category?: PlanUnreadableCategory | undefined;
    autoRetried?: boolean | undefined;
}): string;
/** What a person can do about an unreadable plan, after the sentence above. */
export declare const PLAN_UNREADABLE_NEXT = "Choose Retry planning (it gets the problems found), or Close.";
/**
 * The category of an unreadable plan, from the fixed field words the validator puts at the start of each problem (its
 * `<subject>: <field> <problem>` form) and from the broker's own fixed sentences (too long, version not offered, ordered work, the task graph's checks), never from the model's own text. Several categories: the most telling one wins.
 */
export declare function planUnreadableCategory(errors: readonly string[]): PlanUnreadableCategory;
/** What was wrong with a planner's answer, as the worker found it on one try. */
export interface PlanTryProblems {
    /** The reader's problems with the answer's shape (empty when it read). */
    readErrors: readonly string[];
    /** How many places the plan cites code that does not match the files. */
    citationIssues: number;
    /** The answer is longer than the limit. */
    tooLong: boolean;
}
/** The reason when a design had no `design` member and nothing else was wrong (said in its own words: the answer's format was fine). */
export declare const PLAN_DESIGN_MISSING_REASON = "the design had no design section (the approach and the changes)";
/** The line the activity feed says when the one more try still gave no `design` member: the design is kept in the older form, and the agent is not asked again. */
export declare const PLAN_DESIGN_KEPT_OLD_LINE = "The design still has no design section. It is kept in the older form (the requirements with how they work), and the agent is not asked again.";
/** The reasons a try failed, in plain words, most telling first. Empty when nothing was wrong. */
export declare function planTryReasons(problems: PlanTryProblems): string[];
/** The line the activity feed says when the planner is asked once more: the reason, and that this is the one more try. */
export declare const planAskedAgainLine: (problems: PlanTryProblems) => string;
/** The line the activity feed says when that one more try failed too: the reason, and that Rovara stops asking the agent in this step. */
export declare const planGaveUpLine: (problems: PlanTryProblems) => string;
/** The line the activity feed says when the one more try worked: that Rovara fixed the plan (its format, when the format was what was wrong) and went on. Said once, only after a try that really worked. */
export declare const planFixedLine: (problems: PlanTryProblems) => string;
/** The line for the end of the one more try: that it worked (`planFixedLine`, of the first try's problems), or that it failed too (`planGaveUpLine`, of the second try's). */
export declare const planSecondTryLine: (first: PlanTryProblems, second: PlanTryProblems) => string;
/** A minimal valid `claims`, `notChanging`, `risks` and `decisions`, shown to a planner whose claims or decisions did not read (a test reads it back with the plan reader, so it cannot drift from the format). */
export declare const PLAN_REPAIR_CLAIMS_EXAMPLE: {
    readonly why: readonly [{
        readonly text: "Append a line to the end of README.md";
        readonly author: "the person who asked";
    }];
    readonly claims: readonly [{
        readonly id: "1";
        readonly text: "README.md ends with the new line";
        readonly children: readonly [{
            readonly id: "1.1";
            readonly text: "Nothing else in README.md changes";
        }];
    }];
    readonly notChanging: readonly ["Every other line of README.md"];
    readonly risks: readonly ["None"];
    readonly decisions: readonly [{
        readonly id: "d1";
        readonly claimId: "1";
        readonly question: "Add a blank line before the new line?";
        readonly options: readonly [{
            readonly id: "no-blank-line";
            readonly label: "No blank line";
            readonly consequence: "The new line follows the last line directly";
        }, {
            readonly id: "blank-line";
            readonly label: "A blank line first";
            readonly consequence: "The new line is set apart from the text above";
        }];
        readonly recommended: "no-blank-line";
    }];
};
/** A minimal valid `checks` member: a file check, and a program with its arguments (a whole script is ONE argument). */
export declare const PLAN_REPAIR_CHECKS_EXAMPLE: {
    readonly checks: readonly [{
        readonly label: "README has the new line";
        readonly kind: "file-contains";
        readonly cwd: "repo";
        readonly path: "README.md";
        readonly text: "<the exact new line>";
        readonly proves: readonly ["1"];
        readonly expectOnBase: "fail";
    }, {
        readonly label: "README ends with the new line";
        readonly kind: "file-ends-with";
        readonly cwd: "repo";
        readonly path: "README.md";
        readonly text: "<the exact new line>";
        readonly proves: readonly ["1"];
        readonly expectOnBase: "fail";
    }, {
        readonly label: "The new test passes";
        readonly cwd: "repo";
        readonly executable: "npm";
        readonly args: readonly ["test", "--", "<the test file you add or update>"];
        readonly proves: readonly ["1"];
        readonly expectOnBase: "fail";
    }];
    readonly none_reason: null;
};
/** A minimal valid `e2e` intent (version 1); a plan with nothing to run in a browser or against an API leaves `e2e` out altogether. */
export declare const PLAN_REPAIR_E2E_EXAMPLE: {
    readonly schemaVersion: 1;
    readonly requestedTargetIds: readonly ["web"];
    readonly accountContextRefs: readonly [];
    readonly semanticExportDeltas: readonly [];
    readonly scenarios: readonly [{
        readonly scenarioId: "s1";
        readonly requirementId: "1";
        readonly requestedTargetIds: readonly ["web"];
        readonly required: true;
        readonly accountProfileId: "rovara-anonymous";
        readonly minimumEvidence: "runtime";
        readonly requiredRealComponentIds: readonly [];
        readonly steps: readonly [{
            readonly kind: "navigate";
            readonly path: "/";
        }];
        readonly assertions: readonly [{
            readonly kind: "visible";
            readonly testId: "home";
            readonly equals: true;
        }];
    }];
};
/**
 * One line for each field a problem names (the first six, in the order found): `Field \`e2e.scenarios[].steps\`: expected a list of step objects ...`. The field comes from the validator's own field words
 * (its `<subject>: <field> <problem>` form) and is looked up in a fixed table, so only Rovara's words are said, and a field it does not know says nothing.
 */
export declare function planRepairFieldLines(errors: readonly string[]): string[];
/**
 * What the planner is told, beyond the validator's own problem lines, when its answer did not read: which part of the plan was wrong, and a minimal valid example of that part. Fixed words and fixed examples only
 * (never the model's own text), and empty when the problems say nothing about a known part. It is only ever added to the repair message: the format check itself is not touched.
 */
export declare function planRepairGuidance(errors: readonly string[]): string;
/** `planRepairGuidance` as the end of a repair message: a blank line and the guidance, or nothing when there is none. */
export declare function planRepairSuffix(errors: readonly string[]): string;
