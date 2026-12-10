import { z } from "zod";
import { LinkableSignInMethodSchema } from "./sign-in-links.js";
/** What a session is: the review-page cookie sign-in (`browser`), the web app's own sign-in (`web`), or the Rovara CLI's (`cli`). */
export declare const PERSON_SESSION_KINDS: readonly ["browser", "web", "cli"];
export declare const PersonSessionKindSchema: z.ZodEnum<{
    web: "web";
    browser: "browser";
    cli: "cli";
}>;
export type PersonSessionKind = z.infer<typeof PersonSessionKindSchema>;
/**
 * The handle of one session in a list: 32 lower-case hex characters, a digest of the session id. The session id itself is a login credential (the browser's cookie), so it never leaves the sign-in server;
 * the handle is only meaningful in the list of the person who owns the session.
 */
export declare const SessionRefSchema: z.ZodString;
export declare const PersonSessionViewSchema: z.ZodObject<{
    ref: z.ZodString;
    kind: z.ZodEnum<{
        web: "web";
        browser: "browser";
        cli: "cli";
    }>;
    method: z.ZodEnum<{
        slack: "slack";
        github: "github";
        saml: "saml";
        cloud: "cloud";
        oidc: "oidc";
    }>;
    device: z.ZodOptional<z.ZodString>;
    createdAt: z.ZodISODateTime;
    lastSeenAt: z.ZodISODateTime;
    expiresAt: z.ZodISODateTime;
    current: z.ZodBoolean;
}, z.core.$strict>;
export type PersonSessionView = z.infer<typeof PersonSessionViewSchema>;
/** A write on the person's sessions carries the session's CSRF value (the list answers it) in this header; a missing or wrong one is refused with 403. */
export declare const PERSON_CSRF_HEADER = "x-rovara-csrf";
export declare const CsrfValueSchema: z.ZodString;
export declare const SIGN_IN_ALERT_KINDS: readonly ["added", "removed"];
export declare const SignInAlertKindSchema: z.ZodEnum<{
    removed: "removed";
    added: "added";
}>;
export type SignInAlertKind = z.infer<typeof SignInAlertKindSchema>;
/** An alert's id: `sal_` and 43 base64url characters (256 random bits). It names one alert of one person and is single use; it is not a credential (using it needs the person's own live sign-in). */
export declare const SignInAlertIdSchema: z.ZodString;
export declare const SignInAlertViewSchema: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodEnum<{
        removed: "removed";
        added: "added";
    }>;
    method: z.ZodEnum<{
        slack: "slack";
        github: "github";
    }>;
    by: z.ZodEnum<{
        admin: "admin";
        self: "self";
    }>;
    at: z.ZodISODateTime;
    expiresAt: z.ZodISODateTime;
}, z.core.$strict>;
export type SignInAlertView = z.infer<typeof SignInAlertViewSchema>;
/** What a sign-in change tells its caller, so the broker can send the Slack message: the alert is already written (in the change's own transaction). */
export declare const SignInAlertRefSchema: z.ZodObject<{
    id: z.ZodString;
    personId: z.ZodString;
    kind: z.ZodEnum<{
        removed: "removed";
        added: "added";
    }>;
    method: z.ZodEnum<{
        slack: "slack";
        github: "github";
    }>;
    by: z.ZodEnum<{
        admin: "admin";
        self: "self";
    }>;
}, z.core.$strict>;
export type SignInAlertRef = z.infer<typeof SignInAlertRefSchema>;
/** How long an alert waits to be answered (seconds). */
export declare const SIGN_IN_ALERT_SECONDS: number;
export declare const PersonSessionsListRequestSchema: z.ZodObject<{
    developerId: z.ZodString;
    sessionId: z.ZodString;
    kind: z.ZodLiteral<"person-sessions-list">;
}, z.core.$strict>;
export type PersonSessionsListRequest = z.infer<typeof PersonSessionsListRequestSchema>;
export declare const PersonSessionRevokeRequestSchema: z.ZodObject<{
    ref: z.ZodString;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    kind: z.ZodLiteral<"person-session-revoke">;
}, z.core.$strict>;
export type PersonSessionRevokeRequest = z.infer<typeof PersonSessionRevokeRequestSchema>;
/** Ends every session of the caller except the one named in the request (the caller's own current session). */
export declare const PersonSessionsRevokeOthersRequestSchema: z.ZodObject<{
    developerId: z.ZodString;
    sessionId: z.ZodString;
    kind: z.ZodLiteral<"person-sessions-revoke-others">;
}, z.core.$strict>;
export type PersonSessionsRevokeOthersRequest = z.infer<typeof PersonSessionsRevokeOthersRequestSchema>;
/** Sign out everywhere: every session of the caller ends, the current one too. */
export declare const PersonSessionsEndAllRequestSchema: z.ZodObject<{
    developerId: z.ZodString;
    sessionId: z.ZodString;
    kind: z.ZodLiteral<"person-sessions-end-all">;
}, z.core.$strict>;
export type PersonSessionsEndAllRequest = z.infer<typeof PersonSessionsEndAllRequestSchema>;
export declare const SignInAlertsListRequestSchema: z.ZodObject<{
    developerId: z.ZodString;
    sessionId: z.ZodString;
    kind: z.ZodLiteral<"sign-in-alerts-list">;
}, z.core.$strict>;
export type SignInAlertsListRequest = z.infer<typeof SignInAlertsListRequestSchema>;
/** `not_me`: remove the method (when it was added) and sign out everywhere. `dismiss`: "that was me". Either spends the alert. */
export declare const SignInAlertResolveRequestSchema: z.ZodObject<{
    alertId: z.ZodString;
    action: z.ZodEnum<{
        dismiss: "dismiss";
        not_me: "not_me";
    }>;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    kind: z.ZodLiteral<"sign-in-alert-resolve">;
}, z.core.$strict>;
export type SignInAlertResolveRequest = z.infer<typeof SignInAlertResolveRequestSchema>;
/** Every request above, and every answer. */
export type PersonSecurityRequest = PersonSessionsListRequest | PersonSessionRevokeRequest | PersonSessionsRevokeOthersRequest | PersonSessionsEndAllRequest | SignInAlertsListRequest | SignInAlertResolveRequest;
/**
 * `signed_out`: the caller's session is not live. `not_found`: no such session or alert of THIS person (another person's, an expired or spent one: the same answer).
 * `forbidden`: "That was me" on an added method, from a session signed in WITH that method (whoever added it could otherwise hide the alert): the person confirms from another sign-in.
 */
export type PersonSecurityRefusal = {
    ok: false;
    error: "signed_out" | "not_found" | "forbidden" | "not_set_up" | "invalid_request" | "unavailable";
    message: string;
};
export type PersonSessionsListResponse = {
    ok: true;
    sessions: PersonSessionView[];
    csrf: string;
} | PersonSecurityRefusal;
export type PersonSessionRevokeResponse = {
    ok: true;
    current: boolean;
} | PersonSecurityRefusal;
export type PersonSessionsRevokeOthersResponse = {
    ok: true;
} | PersonSecurityRefusal;
export type PersonSessionsEndAllResponse = {
    ok: true;
} | PersonSecurityRefusal;
export type SignInAlertsListResponse = {
    ok: true;
    alerts: SignInAlertView[];
    csrf: string;
} | PersonSecurityRefusal;
export type SignInAlertResolveResponse = {
    ok: true;
    removed?: LinkableSignInMethodRemoved;
    signedOut: boolean;
} | PersonSecurityRefusal;
type LinkableSignInMethodRemoved = z.infer<typeof LinkableSignInMethodSchema>;
export type PersonSecurityAnswer = PersonSessionsListResponse | PersonSessionRevokeResponse | PersonSessionsRevokeOthersResponse | PersonSessionsEndAllResponse | SignInAlertsListResponse | SignInAlertResolveResponse;
/** Fixed words, never echoing anything a request carried. */
export declare const PERSON_SECURITY_TEXT: {
    readonly signedOut: "Your Rovara sign-in has ended. Sign in again.";
    readonly notFound: "That session or alert was not found.";
    readonly notSetUp: "Sessions are not set up on this install.";
    readonly invalid: "That request is not one Rovara understands.";
    readonly unavailable: "Rovara could not finish this just now. Try again in a moment.";
    readonly csrf: "That request could not be checked. Reload the page and try again.";
    readonly webOnly: "Your sessions are managed in the Rovara web app.";
    readonly otherSignIn: "Confirm this from a sign-in that does not use the new method.";
};
export {};
