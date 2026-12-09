// A sign-in that did not finish is a page, never plain text: the callback sends the browser to the app's own sign-in page (`/app/sign-in?reason=<code>`) with one of these
// fixed codes, and that page says it in the app's words. Nothing Code or a provider wrote is passed on: Code's words are only classified here, by fixed phrases.

/** The reasons the sign-in page knows (packages/ui/src/screens/signed-out/SignedOutRoute.tsx reasonDetails). */
export const SIGN_IN_PROBLEMS = ["cancelled", "timeout", "busy", "failed", "removed", "turned_off", "own_sign_in", "refused"] as const;
export type SignInProblem = (typeof SIGN_IN_PROBLEMS)[number];

/** Code's refusal for a person whose own company signs in another way, as it words it today (packages/broker developer/server.ts COMPANY_OWN_SIGNIN). */
const OWN_SIGN_IN = /your company signs in with its own sign-in/iu;
const TURNED_OFF = /turned off by an administrator/iu;
const REMOVED = /access ended by a company admin/iu;
const CANCELLED = /\bcancel+ed\b/iu;
/** Fields a newer Code may use to say "cancelled" on its own (the Code side of the sign-in redesign): any of them, exactly that word. */
const DETAIL_FIELDS = ["error_detail", "error_code", "detail", "reason"] as const;

/**
 * Why Code (or the provider, through Code) refused a sign-in. Both shapes are read: the one Code sends today (`error=access_denied` with a fixed sentence in
 * `error_description`: "the sign-in was cancelled at Slack; ...") and a distinct detail (`error=cancelled`, or one of DETAIL_FIELDS saying `cancelled`). The description is
 * only matched against fixed phrases and is never shown.
 */
export function refusalProblem(query: URLSearchParams): SignInProblem {
  const error = query.get("error") ?? "";
  if (error === "cancelled" || DETAIL_FIELDS.some((field) => query.getAll(field).length === 1 && query.get(field) === "cancelled")) return "cancelled";
  const described = query.getAll("error_description").length === 1 ? query.get("error_description") ?? "" : "";
  if (described.length > 0 && described.length <= 400) {
    if (CANCELLED.test(described)) return "cancelled";
    if (OWN_SIGN_IN.test(described)) return "own_sign_in";
    if (TURNED_OFF.test(described)) return "turned_off";
    if (REMOVED.test(described)) return "removed";
  }
  return error === "access_denied" ? "refused" : "failed";
}

/** The sign-in page's address for a problem, with the page to come back to (an app path, already checked by the caller). */
export function signInProblemPage(problem: SignInProblem, returnTo?: string): string {
  const params = new URLSearchParams({ reason: problem });
  if (returnTo !== undefined && returnTo !== "/app") params.set("return_to", returnTo);
  return `/app/sign-in?${params.toString()}`;
}
