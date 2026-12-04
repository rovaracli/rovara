export declare const PLAN_UNREADABLE_CATEGORIES: readonly ["e2e-shape", "checks-shape", "claims-shape", "too-long", "wrong-e2e-version", "work-breakdown", "other"];
export type PlanUnreadableCategory = (typeof PLAN_UNREADABLE_CATEGORIES)[number];
/** What the owner is told when a plan could not be read: one fixed sentence per category, never the validator's words. */
export declare const PLAN_UNREADABLE_SENTENCES: Readonly<Record<PlanUnreadableCategory, string>>;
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
/** The reasons a try failed, in plain words, most telling first. Empty when nothing was wrong. */
export declare function planTryReasons(problems: PlanTryProblems): string[];
/** The line the activity feed says when the planner is asked once more: the reason, and that this is the one more try. */
export declare const planAskedAgainLine: (problems: PlanTryProblems) => string;
/** The line the activity feed says when that one more try failed too: the reason, and that Rovara stops asking the agent in this step. */
export declare const planGaveUpLine: (problems: PlanTryProblems) => string;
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
        readonly label: "Line is exactly in README";
        readonly cwd: "repo";
        readonly executable: "grep";
        readonly args: readonly ["-qxF", "<the exact new line>", "README.md"];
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
 * What the planner is told, beyond the validator's own problem lines, when its answer did not read: which part of the plan was wrong, and a minimal valid example of that part. Fixed words and fixed examples only
 * (never the model's own text), and empty when the problems say nothing about a known part. It is only ever added to the repair message: the format check itself is not touched.
 */
export declare function planRepairGuidance(errors: readonly string[]): string;
/** `planRepairGuidance` as the end of a repair message: a blank line and the guidance, or nothing when there is none. */
export declare function planRepairSuffix(errors: readonly string[]): string;
