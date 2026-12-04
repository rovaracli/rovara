import { z } from "zod";
import type { ApprovalAnswer, ApprovalRequirement, ApprovalRisk, ApprovalSignInRule, Principal } from "./ports/policy.js";
export declare const APPROVAL_SIGN_IN_WINDOW_MIN_SECONDS = 60;
export declare const APPROVAL_SIGN_IN_WINDOW_MAX_SECONDS = 86400;
/** A sign-in time this far ahead of the clock is not believed (clock skew between machines). */
export declare const APPROVAL_SIGN_IN_SKEW_SECONDS = 120;
export declare const ApprovalSignInSettingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    mode: z.ZodLiteral<"window">;
    seconds: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    mode: z.ZodLiteral<"any-active">;
}, z.core.$strict>], "mode">;
export type ApprovalSignInSetting = z.infer<typeof ApprovalSignInSettingSchema>;
type SameShape<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
export declare const APPROVAL_SIGN_IN_SHAPES_MATCH: SameShape<ApprovalSignInSetting, ApprovalSignInRule>;
export type ApprovalSignInVerdict = {
    ok: true;
} | {
    ok: false;
    reason: "invalid_rule" | "no_company_sign_in" | "no_sign_in_time" | "sign_in_too_old" | "sign_in_in_future";
};
/**
 * Whether an approver's sign-in satisfies a rule. The rule is checked first (a plug-in's rule is data): seconds must be a whole number within the limits, else the answer is `invalid_rule`.
 * Every mode needs a readable sign-in time that is not in the future: it is the proof that an interactive sign-in exists. A window fails closed on a missing, unreadable or future time, and on one older than the window.
 * `any-active` (decision 62: trust any active company sign-in) also needs `context.companySignIn`, the identity adapter's own `capabilities.companySignIn`, read by the caller from the adapter and never from a request; without it
 * the answer is `no_company_sign_in`, so a plug-in cannot switch freshness off for a company that has no sign-in of its own.
 */
export declare function checkApprovalSignIn(rule: ApprovalSignInRule, approver: Pick<Principal, "authTime">, nowMs: number, context: {
    companySignIn: boolean;
}): ApprovalSignInVerdict;
/** A scoped rule as a plug-in may state it (`ApprovalRequirement.signInRules`). Empty lists are refused: "no method" is not a way to say "every method". */
export declare const ApprovalSignInScopeSchema: z.ZodObject<{
    outcomes: z.ZodArray<z.ZodEnum<{
        approve: "approve";
        reject: "reject";
        request_changes: "request_changes";
    }>>;
    risks: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>>>;
    methods: z.ZodOptional<z.ZodArray<z.ZodString>>;
    rule: z.ZodDiscriminatedUnion<[z.ZodObject<{
        mode: z.ZodLiteral<"window">;
        seconds: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        mode: z.ZodLiteral<"any-active">;
    }, z.core.$strict>], "mode">;
}, z.core.$strict>;
/** One answer, as the rules are matched against it. A risk that is not one of the three names (absent, `critical`, `HIGH`) counts as high, and an outcome that is not one of the three as a rejection (fail closed). */
export interface ApprovalSignInAt {
    outcome: ApprovalAnswer;
    risk: ApprovalRisk | undefined;
    method: string;
}
export type ApprovalSignInRules = {
    ok: true;
    rules: ApprovalSignInRule[];
} | {
    ok: false;
    reason: "invalid_rule";
};
/**
 * The sign-in rules that apply to one answer: `signIn` for a high-risk approval and for every rejection (its meaning before decision 211, unchanged), then each scoped rule whose answers, risks and methods all
 * cover this one. A plug-in's rules are data: when any scoped rule cannot be read the answer is `invalid_rule`, whatever answer it was about, and the caller refuses. Rules only ever add.
 */
export declare function signInRulesFor(requirement: Pick<ApprovalRequirement, "signIn" | "signInRules">, at: ApprovalSignInAt): ApprovalSignInRules;
/** Whether an approver's sign-in satisfies EVERY rule that applies to this answer (`signInRulesFor`, then `checkApprovalSignIn` for each). The first rule that fails gives the reason. */
export declare function checkApprovalSignInFor(requirement: Pick<ApprovalRequirement, "signIn" | "signInRules">, at: ApprovalSignInAt, approver: Pick<Principal, "authTime">, nowMs: number, context: {
    companySignIn: boolean;
}): ApprovalSignInVerdict;
export {};
