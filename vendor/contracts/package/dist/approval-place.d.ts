import { z } from "zod";
/** A sign-in time this far ahead of the clock is not believed (clock skew between machines). The same number as `APPROVAL_SIGN_IN_SKEW_SECONDS`; this file stands alone so a copy of it can sit beside code that has no other file of Code's (a test keeps the two equal). */
export declare const RECENT_SIGN_IN_SKEW_SECONDS = 120;
export declare const RECENT_SIGN_IN_DEFAULT_SECONDS = 86400;
export declare const RECENT_SIGN_IN_MIN_SECONDS = 3600;
export declare const RECENT_SIGN_IN_MAX_SECONDS = 604800;
export declare const RecentSignInSettingSchema: z.ZodObject<{
    seconds: z.ZodNumber;
}, z.core.$strict>;
export type RecentSignInSetting = z.infer<typeof RecentSignInSettingSchema>;
/** What a company has when it chose nothing: 24 hours. */
export declare const DEFAULT_RECENT_SIGN_IN_SETTING: RecentSignInSetting;
export type RecentSignInChangeKind = "same" | "shorten" | "lengthen";
export type RecentSignInChangeCheck = {
    ok: true;
    setting: RecentSignInSetting;
    change: RecentSignInChangeKind;
    needsSecondAdmin: boolean;
} | {
    ok: false;
    reason: "invalid";
};
/**
 * Whether a company may move its window from `current` to `proposed`, and what that takes. A value outside 1 hour to 7 days, a fraction, or an unknown field is `invalid`. Shortening (and the same value) takes effect at once;
 * lengthening is the less-safe direction and needs a second admin to confirm (decision 83). `current` is read the way the store reads it: anything unreadable is the default window, so a damaged row cannot be used to
 * lengthen without a second admin.
 */
export declare function checkRecentSignInChange(current: unknown, proposed: unknown): RecentSignInChangeCheck;
export declare const APPROVAL_PLACE_RISKS: readonly ["low", "medium", "high"];
export type ApprovalPlaceRisk = (typeof APPROVAL_PLACE_RISKS)[number];
/** `not_now` is a chat's one-tap dismissal. It is listed so a surface can ask about it and be told it is never a decision. */
export declare const APPROVAL_PLACE_ANSWERS: readonly ["approve", "request_changes", "reject", "not_now"];
export type ApprovalPlaceAnswer = (typeof APPROVAL_PLACE_ANSWERS)[number];
/** Where the answer came from. `browser`: a live signed-in browser session. `chat`: a press or a reply in a chat. `tracker-comment` and `code-host-comment`: a comment command. `tool`: an AI tool (MCP), the CLI or an API token. */
export declare const APPROVAL_PLACES: readonly ["browser", "chat", "tracker-comment", "code-host-comment", "tool"];
export type ApprovalPlace = (typeof APPROVAL_PLACES)[number];
/** What is being decided. `plan` is a coding plan, `design` a design, `product` a low-risk product-level question (decision 36), `merge` a merge (whose own rules stay in the merge). */
export declare const APPROVAL_DECISION_KINDS: readonly ["plan", "design", "product", "merge"];
export type ApprovalDecisionKind = (typeof APPROVAL_DECISION_KINDS)[number];
/** The decider's standing on the task and its project. `owner` covers the task's owner and `co-owner` its co-owners. `none` is anyone else. */
export declare const APPROVAL_DECIDER_ROLES: readonly ["owner", "co-owner", "maintainer", "contributor", "collaborator", "viewer", "none"];
export type ApprovalDeciderRole = (typeof APPROVAL_DECIDER_ROLES)[number];
export interface ApprovalPlaceInput {
    kind: ApprovalDecisionKind;
    risk: ApprovalPlaceRisk;
    answer: ApprovalPlaceAnswer;
    place: ApprovalPlace;
    decider: {
        role: ApprovalDeciderRole;
        /** Outside places only: the outside account maps to a Rovara person of this company. For `browser` and `tool` the authenticated session or token is the link and this is not read. */
        linked: boolean;
        /** The person's last interactive Rovara sign-in (ISO time), when the identity adapter knows. Read for a medium approval from an outside place. */
        authTime?: string | undefined;
    };
    settings: {
        /** The company's window. Read only for a medium approval from an outside place. */
        recentSignIn: RecentSignInSetting;
        /** The project's switch for collaborators' low-risk product approvals (default on). */
        collaboratorApprovals: boolean;
    };
    /**
     * A high-risk approval and every rejection also need the sign-in rule the caller applies (decision 62; an approvers plug-in may state one, none built in does). The caller decides it with its own rule and passes the result; true only when this person satisfied it for this
     * decision just now.
     */
    freshSignIn: boolean;
    nowMs: number;
}
export type ApprovalPlaceReason = "ok" | "dismissal" | "invalid_input" | "invalid_setting" | "not_linked" | "role_not_allowed" | "collaborator_approvals_off" | "high_risk_browser_only" | "reject_browser_only" | "tool_low_risk_only" | "fresh_sign_in_required" | "no_sign_in_time" | "sign_in_too_old" | "sign_in_in_future";
/** What the person could still do. A surface turns these into its own words ("Open in Rovara", a link prompt). */
export type ApprovalPlaceNeed = "link_account" | "sign_in_recently" | "open_in_rovara" | "fresh_sign_in" | "ask_maintainer";
export interface ApprovalPlaceVerdict {
    /** True only when this answer may be recorded as the person's decision from this place. */
    allowed: boolean;
    reason: ApprovalPlaceReason;
    /** Everything unmet that the person could fix, in the order to do it. Empty when allowed, and for a dismissal. */
    needs: readonly ApprovalPlaceNeed[];
    /** `dismissal`: hide the card for this person and decide nothing (never a rejection). `decision`: record it. `refused`: do neither. */
    effect: "decision" | "dismissal" | "refused";
    /** True when the decider is not the task's owner or a co-owner: tell the owner who decided (decision 36, Q7). */
    notifyOwner: boolean;
}
export declare const isOutsideApprovalPlace: (place: ApprovalPlace) => boolean;
/**
 * Whether this answer may be taken from this place. See the file header for the rules. Never throws: anything it cannot read is refused, and `allowed` is true only on the paths below that say so.
 */
export declare function approvalPlaceDecision(input: ApprovalPlaceInput): ApprovalPlaceVerdict;
