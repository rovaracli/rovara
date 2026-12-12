// The company's design review setting (owner 2026-12-11: design review is on by default for large or high-risk tasks; a company owner or admin may forbid it), passed to Rovara Code as the signed-in person, with their own token.
//
//   GET  /v1/app/org/design-review   -> Code GET  /v1/app/org/design-review   { revision, allowed, lock, unreadable }   (company owner or admin; a company that never saved it reads allowed, at revision 0)
//   POST /v1/app/org/design-review   -> Code POST /v1/app/org/design-review   { action: "allow", expectedRevision, allowed } | { action: "save", expectedRevision, lock }   (company owner or admin)
//
// Rules (as agent-guardrails-routes.ts):
//   - The browser never names a company. Code takes it from the person's live membership; the role is Code's access check now. Cloud refuses a plain member first (Code is not asked); Code decides again.
//   - A change is checked against the contract's own `DesignReviewCompanyBodySchema` and forwarded rebuilt. `approve` and `cancel` are refused here: Code applies a change at once and has no second admin step on this route. Any query is refused.
//   - Code's answer must read as the contract's state; anything else is "couldn't be read". `unreadable` (the stored setting does not read) is passed on so the page offers nothing to change.
//   - Code's refusals reach the app as Cloud's fixed words, never Code's text and never an echo of the browser's input: nobody's name or text is in an answer, and the logs say only the action. The audit entry is Code's, written with the change.
import { DesignReviewCompanyAnswerReaderSchema, DesignReviewCompanyBodySchema, DesignReviewCompanyStateReaderSchema } from "@agentx/contracts";
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

export const DESIGN_REVIEW_COMPANY_CODE_PATH = "/v1/app/org/design-review";
const BODY_BYTES_MAX = 4_096;

export const DESIGN_REVIEW_COMPANY_WORDS = Object.freeze({
  notAdmin: "Only a company owner or admin can see or change whether design review is allowed.",
  invalid: "That isn't a change design review can make.",
  stale: "This changed since you opened it. Reload it and try again.",
  notYet: "Design review settings aren't available on this Rovara yet.",
  unavailable: "Design review couldn't be read or saved just now. Nothing was changed. Try again in a moment.",
});
const W = DESIGN_REVIEW_COMPANY_WORDS;
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const DESIGN_REVIEW_COMPANY_ANSWERS = Object.freeze({
  notAdmin: answer(403, "FORBIDDEN", W.notAdmin),
  invalid: answer(400, "CONFIG_INVALID", W.invalid),
  stale: answer(409, "CHANGE_STALE", W.stale),
  notYet: answer(501, "NOT_ON_CODE_YET", W.notYet),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", W.unavailable),
});
const A = DESIGN_REVIEW_COMPANY_ANSWERS;

/** The browser's change as Code's body, or undefined when it is not one this setting takes (an extra field, `approve`, `cancel`, a body too large). */
export function designReviewCompanyBody(body: unknown): { action: "allow"; expectedRevision: number; allowed: boolean } | { action: "save"; expectedRevision: number; lock: Record<string, unknown> } | undefined {
  if (body === null || typeof body !== "object" || Array.isArray(body) || Buffer.byteLength(JSON.stringify(body) ?? "", "utf8") > BODY_BYTES_MAX) return undefined;
  const parsed = DesignReviewCompanyBodySchema.safeParse(body);
  if (!parsed.success || (parsed.data.action !== "allow" && parsed.data.action !== "save")) return undefined;
  return parsed.data;
}

/** Code's state rebuilt from its members. `canChange` is the role Cloud just read. `status` is Code's `applied` after a change (a change that waits for a second admin says so). */
export function designReviewCompanyView(value: unknown, withStatus: boolean): Record<string, unknown> | undefined {
  const read = (withStatus ? DesignReviewCompanyAnswerReaderSchema : DesignReviewCompanyStateReaderSchema).safeParse(value);
  if (!read.success) return undefined;
  const state = read.data as { revision: number; allowed: boolean; lock: Record<string, unknown>; unreadable: boolean; status?: string };
  return { ...(withStatus && state.status !== undefined ? { status: state.status } : {}), revision: state.revision, allowed: state.allowed, lock: state.lock, unreadable: state.unreadable };
}

/** Code's refusal in Cloud's fixed words. A 404 (a Code that does not serve the route yet) reads "not available yet". */
export function designReviewCompanyRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (error.status === 403) return A.notAdmin;
  if (error.status === 404) return A.notYet;
  if (error.status === 400) return A.invalid;
  if (error.status === 409) return A.stale;
  return A.unavailable;
}

async function forward(context: RouteContext, init: { method?: string; body?: unknown } = {}): Promise<RouteAnswer> {
  let got: unknown;
  try {
    got = await context.client.json<unknown>(context.session, DESIGN_REVIEW_COMPANY_CODE_PATH, init);
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (error instanceof CodeError) return designReviewCompanyRefusal(error);
    throw error;
  }
  const view = designReviewCompanyView(got, init.method === "POST");
  return view === undefined ? A.unavailable : { status: 200, body: { ...view, canChange: true } };
}

/** The caller, a company owner or admin from Code's access check now; or the refusal. A query of any kind is refused first. */
async function admin(context: RouteContext): Promise<RouteAnswer | undefined> {
  if ([...context.query.keys()].length > 0) return A.invalid;
  let who: Awaited<ReturnType<typeof companyCaller>>;
  try { who = await companyCaller(context); } catch (error) {
    if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
    if (error instanceof CodeError) return A.unavailable;
    throw error;
  }
  if (refused(who)) return who;
  return isCompanyAdmin(who.companyRole) ? undefined : A.notAdmin;
}

export const DESIGN_REVIEW_COMPANY_ROUTES: Route[] = [
  { method: "GET", path: /^\/org\/design-review$/u, answer: async (context) => (await admin(context)) ?? forward(context) },
  {
    method: "POST", path: /^\/org\/design-review$/u,
    answer: async (context) => {
      // The role first (as Code does): a plain member learns nothing more, and Code is not asked.
      const stopped = await admin(context);
      if (stopped !== undefined) return stopped;
      const change = designReviewCompanyBody(context.body);
      if (change === undefined) return A.invalid;
      const out = await forward(context, { method: "POST", body: change });
      if (out.status === 200) console.log(JSON.stringify({ event: "cloud.design_review_company", action: change.action }));
      return out;
    },
  },
];
