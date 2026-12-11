/** `pass` and `fail` are verdicts; `not_run` is "could not check" (the app did not start, the page did not load, the run ran out of time); `needs_sign_in` is "could not check" for one reason the executor could see: a signed-out visit was sent to another page (a login page) or met a login form, so what the page lacks says nothing about the change. Never page text. */
export declare const BROWSER_EVIDENCE_ASSERTION_RESULTS: readonly ["pass", "fail", "not_run", "needs_sign_in"];
export type BrowserEvidenceAssertionResult = (typeof BROWSER_EVIDENCE_ASSERTION_RESULTS)[number];
