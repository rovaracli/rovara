import { z } from "zod";
import type { SignInAlertRef } from "./person-security.js";
/**
 * The methods a person may connect as a second sign-in. Today Slack and GitHub; a later method (Google) is added here and given a provider, and
 * nothing else in the link flow names a method.
 */
export declare const LINKABLE_SIGN_IN_METHODS: readonly ["slack", "github"];
export declare const LinkableSignInMethodSchema: z.ZodEnum<{
    slack: "slack";
    github: "github";
}>;
export type LinkableSignInMethod = z.infer<typeof LinkableSignInMethodSchema>;
/** How long a started link may take, start to finish (seconds): short, and single use. */
export declare const SIGN_IN_LINK_SECONDS = 300;
/** The id of a started link (`lnk_` and 43 base64url characters) and the one-time code its callback hands the browser. */
export declare const SignInLinkIdSchema: z.ZodString;
export declare const SignInLinkCodeSchema: z.ZodString;
export declare const SignInLinkStartBodySchema: z.ZodObject<{
    method: z.ZodEnum<{
        slack: "slack";
        github: "github";
    }>;
    challenge: z.ZodString;
    returnTo: z.ZodString;
    state: z.ZodString;
}, z.core.$strict>;
export type SignInLinkStartBody = z.infer<typeof SignInLinkStartBodySchema>;
export declare const SignInLinkFinishBodySchema: z.ZodObject<{
    linkId: z.ZodString;
    linkCode: z.ZodString;
    verifier: z.ZodString;
}, z.core.$strict>;
export type SignInLinkFinishBody = z.infer<typeof SignInLinkFinishBodySchema>;
/** Start: the caller's live web-app session asks to connect `method`; the answer is where to send the browser. */
export declare const SignInLinkStartRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"sign-in-link-start">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    method: z.ZodEnum<{
        slack: "slack";
        github: "github";
    }>;
    challenge: z.ZodString;
    returnTo: z.ZodString;
    state: z.ZodString;
}, z.core.$strict>;
export type SignInLinkStartRequest = z.infer<typeof SignInLinkStartRequestSchema>;
/** Finish: the SAME session, with the browser's one-time code and the web app's verifier, attaches the proved identity to the caller's person. */
export declare const SignInLinkFinishRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"sign-in-link-finish">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    linkId: z.ZodString;
    linkCode: z.ZodString;
    verifier: z.ZodString;
}, z.core.$strict>;
export type SignInLinkFinishRequest = z.infer<typeof SignInLinkFinishRequestSchema>;
/** The connected sign-ins of `personDeveloperId` (the caller's own, or, for a company owner or admin, a person of their company). A live session is enough. */
export declare const SignInLinksListRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"sign-in-links-list">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    personDeveloperId: z.ZodString;
}, z.core.$strict>;
export type SignInLinksListRequest = z.infer<typeof SignInLinksListRequestSchema>;
/** Unlink one connected method of `personDeveloperId`: the person themselves or a company owner or admin. The first method can never be removed. */
export declare const SignInUnlinkRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"sign-in-unlink">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    personDeveloperId: z.ZodString;
    method: z.ZodEnum<{
        slack: "slack";
        github: "github";
    }>;
}, z.core.$strict>;
export type SignInUnlinkRequest = z.infer<typeof SignInUnlinkRequestSchema>;
/** One sign-in method of a person: `primary` is the method the person first signed in with (never removable). */
export declare const ConnectedSignInSchema: z.ZodObject<{
    method: z.ZodEnum<{
        slack: "slack";
        github: "github";
        saml: "saml";
        cloud: "cloud";
        oidc: "oidc";
    }>;
    primary: z.ZodBoolean;
    linkedAt: z.ZodOptional<z.ZodISODateTime>;
}, z.core.$strict>;
export type ConnectedSignIn = z.infer<typeof ConnectedSignInSchema>;
/**
 * The refusals. `refused` is the ONE answer for every reason a link cannot be made (already linked to someone, a workspace that proves nothing,
 * the company's own sign-in, a revoked person, a used, expired or foreign link): the words never say which.
 * `signed_out`: the caller's session is not live. `forbidden`: not the person and not their company's owner or admin. `last_method`: the method
 * is the person's first (or only) one. `not_found`: no such connected method. `not_set_up`: linking is off on this install.
 */
export type SignInLinkRefusal = {
    ok: false;
    error: "refused" | "signed_out" | "forbidden" | "last_method" | "not_found" | "not_set_up" | "invalid_request" | "unavailable";
    message: string;
};
export type SignInLinkStartResponse = {
    ok: true;
    authorizeUrl: string;
    linkId: string;
} | SignInLinkRefusal;
/**
 * Finish's answer. `slack` (a Slack sign-in only): the Slack account the person just connected, for the broker's second step (the same account becomes their company channel link, aws/slack-person-link.ts afterSlackSignIn). `teamId` is
 * absent for the install's own workspace (the broker knows it). It goes no further than the broker: the route answers `{ method }` and the link's state.
 */
export type SignInLinkFinishResponse = {
    ok: true;
    method: LinkableSignInMethod;
    slack?: {
        userId: string;
        teamId?: string;
    };
    alert?: SignInAlertRef;
} | SignInLinkRefusal;
export type SignInLinksListResponse = {
    ok: true;
    signIns: ConnectedSignIn[];
} | SignInLinkRefusal;
/** `alert` (AUTH-SESSIONS): the alert the change wrote in its own transaction, so the broker can tell the person on Slack (it goes no further than the broker). */
export type SignInUnlinkResponse = {
    ok: true;
    alert?: SignInAlertRef;
} | SignInLinkRefusal;
/** Fixed words, never echoing anything a request or a provider sent. */
export declare const SIGN_IN_LINK_TEXT: {
    readonly refused: "That sign-in can't be connected to your account.";
    readonly signedOut: "Your Rovara sign-in has ended. Sign in again.";
    readonly forbidden: "Only the person or a company owner or admin can change this person's sign-ins.";
    readonly lastMethod: "This is the first way this person signs in, so it can't be removed.";
    readonly notFound: "That sign-in is not connected.";
    readonly notSetUp: "Connecting sign-ins is not set up on this install.";
    readonly invalid: "That request is not one Rovara understands.";
    readonly unavailable: "Rovara could not finish this just now. Try again in a moment.";
};
