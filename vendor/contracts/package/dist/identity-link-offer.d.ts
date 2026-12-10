import { z } from "zod";
import { type DeveloperSignInMethod } from "./developer-web.js";
import type { SignInAlertRef } from "./person-security.js";
/** How long a started identity link may take, start to finish (seconds): ten minutes (design C5), single use. */
export declare const IDENTITY_LINK_SECONDS = 600;
/** How many links one companyless session may start (a rate limit; a decline or a finished link ends the session's offer). */
export declare const IDENTITY_LINK_STARTS_MAX = 5;
/** The id of a started identity link (`idl_` and 43 base64url characters: also the OAuth state) and the one-time code its callback hands the browser (`idc_`). */
export declare const IdentityLinkIdSchema: z.ZodString;
export declare const IdentityLinkCodeSchema: z.ZodString;
export declare const IdentityLinkStartBodySchema: z.ZodObject<{
    method: z.ZodEnum<{
        slack: "slack";
        github: "github";
        saml: "saml";
        cloud: "cloud";
        oidc: "oidc";
    }>;
    challenge: z.ZodString;
    returnTo: z.ZodString;
    state: z.ZodString;
}, z.core.$strict>;
export type IdentityLinkStartBody = z.infer<typeof IdentityLinkStartBodySchema>;
export declare const IdentityLinkFinishBodySchema: z.ZodObject<{
    linkId: z.ZodString;
    linkCode: z.ZodString;
    verifier: z.ZodString;
}, z.core.$strict>;
export type IdentityLinkFinishBody = z.infer<typeof IdentityLinkFinishBodySchema>;
/** Status: the caller's live companyless session asks whether it is offered a link, and where a started one stands. */
export declare const IdentityLinkStatusRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"identity-link-status">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
}, z.core.$strict>;
export type IdentityLinkStatusRequest = z.infer<typeof IdentityLinkStatusRequestSchema>;
/** Start: prove `method` (one of the person's existing methods the offer named); the answer is where to send the browser. */
export declare const IdentityLinkStartRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"identity-link-start">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    method: z.ZodEnum<{
        slack: "slack";
        github: "github";
        saml: "saml";
        cloud: "cloud";
        oidc: "oidc";
    }>;
    challenge: z.ZodString;
    returnTo: z.ZodString;
    state: z.ZodString;
}, z.core.$strict>;
export type IdentityLinkStartRequest = z.infer<typeof IdentityLinkStartRequestSchema>;
/** Finish: the SAME session, with the browser's one-time code and the web app's verifier, adopts the caller's identity onto the person it proved. */
export declare const IdentityLinkFinishRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"identity-link-finish">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    linkId: z.ZodString;
    linkCode: z.ZodString;
    verifier: z.ZodString;
}, z.core.$strict>;
export type IdentityLinkFinishRequest = z.infer<typeof IdentityLinkFinishRequestSchema>;
/** Decline ("No, keep these separate"): ends this session's offer and voids any link it started. */
export declare const IdentityLinkDeclineRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"identity-link-decline">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
}, z.core.$strict>;
export type IdentityLinkDeclineRequest = z.infer<typeof IdentityLinkDeclineRequestSchema>;
/**
 * Where the caller's offer stands. `none`: no offer (no match, or the session is not a companyless one). `offered`: shown. `started`: a link was started and its proof has not come back.
 * `proved`: the proof came back, finish is next. `declined`: the person said no for this session.
 */
export type IdentityLinkState = "none" | "offered" | "started" | "proved" | "declined";
/** What the offer shows: the method the person signed in with, and the methods the existing account signs in with (names only: never a company, a person, a role or an email). */
export interface IdentityLinkOffer {
    signedInWith: DeveloperSignInMethod;
    existingMethods: DeveloperSignInMethod[];
}
export type IdentityLinkRefusal = {
    ok: false;
    error: "refused" | "signed_out" | "not_set_up" | "invalid_request" | "unavailable";
    message: string;
};
export type IdentityLinkStatusResponse = {
    ok: true;
    state: IdentityLinkState;
    offer?: IdentityLinkOffer;
    linkId?: string;
} | IdentityLinkRefusal;
export type IdentityLinkStartResponse = {
    ok: true;
    authorizeUrl: string;
    linkId: string;
    expiresInSeconds: number;
} | IdentityLinkRefusal;
/**
 * Finish's answer. The caller's session is over once it succeeds (its record now points at the person): the app signs in again with the same method and lands in the person's company. `alert` (AUTH-SESSIONS) is the
 * "a sign-in method was added" alert written to the person in the same transaction; it goes no further than the broker, which tells the person and drops it from the web app's answer.
 */
export type IdentityLinkFinishResponse = {
    ok: true;
    method: DeveloperSignInMethod;
    signInAgain: true;
    alert?: SignInAlertRef;
} | IdentityLinkRefusal;
export type IdentityLinkDeclineResponse = {
    ok: true;
} | IdentityLinkRefusal;
/** Fixed words, never echoing anything a request or a provider sent. `refused` is the ONE answer for every reason a link cannot be made, so it never says which. */
export declare const IDENTITY_LINK_TEXT: {
    readonly refused: "That sign-in can't be connected to an account.";
    readonly signedOut: "Your Rovara sign-in has ended. Sign in again.";
    readonly notSetUp: "Connecting sign-ins is not set up on this install.";
    readonly invalid: "That request is not one Rovara understands.";
    readonly unavailable: "Rovara could not finish this just now. Try again in a moment.";
};
