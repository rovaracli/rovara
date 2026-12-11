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
