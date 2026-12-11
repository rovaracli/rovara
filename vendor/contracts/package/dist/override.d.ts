/** The fewest and the most characters of the reason a person types. Fewer is refused; more is refused (never cut, so the line on the record is exactly what the person typed). */
export declare const OVERRIDE_REASON_MIN = 10;
export declare const OVERRIDE_REASON_MAX = 400;
/** The longest name the lines print. */
export declare const OVERRIDE_NAME_MAX = 60;
/** The two overrides. */
export declare const OVERRIDE_KINDS: readonly ["plan_check", "login_bypass"];
export type OverrideKind = (typeof OVERRIDE_KINDS)[number];
/** A reason as the record keeps it: one line, no control characters, trimmed. Undefined when it is shorter or longer than the limits. */
export declare function overrideReasonOf(text: string | undefined): string | undefined;
/** A person's name as an override line may print it: one line, cut, "a team member" when there is none. */
export declare function overrideNameOf(name: string | undefined): string;
/** The line on the decision record, the task's audit and the pull request when the plan check's blocking problems were gone past. */
export declare const approvedAnywayLine: (name: string | undefined, reason: string) => string;
/** The line on the audit and the pull request when the login-bypass hold was released. */
export declare const holdReleasedLine: (name: string | undefined, reason: string) => string;
/** The words a person reads on the form of each override (fixed words; the findings and problems are data, shown after them). */
export declare const OVERRIDE_WORDS: {
    readonly reasonLabel: `Why go past this? (at least ${string} characters; your name and this reason go on the record)`;
    readonly planConfirmTitle: "Approve anyway";
    readonly planConfirmButton: "Approve anyway";
    readonly planConfirmLines: readonly ["The plan check found problems that would stop the build.", "Approving anyway puts your name and your reason on the task, in the audit and on the pull request."];
    readonly holdConfirmTitle: "Release the hold";
    readonly holdConfirmButton: "Release the hold";
    readonly holdConfirmLines: readonly ["Rovara held this build because of a way to skip sign-in.", "Releasing the hold puts your name and your reason on the task, in the audit and on the pull request."];
    readonly holdUncheckedLine: "Rovara could not read this change to check it for a way to skip sign-in.";
    /** The line a surface that cannot take a typed reason (Slack) shows where the move is on the task page. */
    readonly onPage: "To go past this, open the task page: it needs a reason you type there.";
    readonly holdOnPage: "To release the hold, open the task page: it needs a reason you type there.";
    readonly planProblemsTick: (count: number) => string;
    readonly holdFindingsTick: (count: number) => string;
    readonly holdUncheckedTick: "I know Rovara could not check this change";
    /** The value the hold's tick sends for a hold with no findings (the change could not be read). */
    readonly holdUncheckedValue: "unchecked";
};
/** Refusal words. */
export declare const OVERRIDE_REFUSALS: {
    readonly reasonShort: `give a reason of at least ${string} characters`;
    readonly reasonLong: `keep the reason to ${string} characters or fewer`;
    readonly countWrong: "say how many you saw: the number must match what the card showed";
    readonly changed: "what you were shown has changed; open the task again and look at it";
};
/** A decision's override, as the approval gate takes it (the plan check's blocking problems): the reason, how many problems the person saw, and the digest of the list they saw. */
export interface PlanCheckOverride {
    reason: string;
    problemCount: number;
    problemsDigest: string;
}
