import type { AuthSessionKind } from "./project-profile.js";
import { pageAssertionsNameTheClaim, type PageAssertion } from "./page-checks.js";
/** The id of one assertion of the plan's page checks: `pc1.1`, `pc2.3`. */
export declare const SIGNED_IN_ASSERTION_ID: RegExp;
/** The three results of one assertion on one side: `not_run` is "could not check". */
export declare const SIGNED_IN_ASSERTION_RESULTS: readonly ["pass", "fail", "not_run"];
export type SignedInAssertionResult = (typeof SIGNED_IN_ASSERTION_RESULTS)[number];
/** One assertion of the plan: data only. */
export type SignedInPageAssertion = PageAssertion;
/** A positive assertion says something IS there (`visible`, `text`); a negative one (`hidden`) says it is not. */
export declare const isPositiveSignedInAssertion: (assertion: Pick<SignedInPageAssertion, "kind">) => boolean;
/** Rung 2's naming rule (G8). */
export declare const assertionsNameTheClaimLike: typeof pageAssertionsNameTheClaim;
/** How the app keeps a session: R3-1's `app.auth.sessionKind` of the profile. */
export type SignedInAuthKind = AuthSessionKind;
/**
 * The session path R3-2 runs for what the auth scan found, or null when none can be run (a hosted provider is rung 4's sentence; a memory store cannot be minted and needs the app's own sign-up).
 *   a  the app's own seeded accounts, signed in through its own form.
 *   b  the app's own sign-up in the sandbox (R3-4 supplies the driver).
 *   c  a session Rovara mints with the run's secret (R3-3 supplies one helper per stack).
 */
export declare function signedInSessionPathFor(input: {
    sessionKind: SignedInAuthKind;
    hasSecretEnv: boolean;
    hasSignUp: boolean;
    hasSeededAccounts: boolean;
}): "a" | "b" | "c" | null;
