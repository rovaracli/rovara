// BV9 calibration (beta only): the signed-in page asks Rovara Code to write a short-lived calibration token, as the signed-in person. No button or screen here: this is only the route.
//
//   POST /v1/app/company/vision-cal/token { companyId } (the browser's POST /v1/web/company/vision-cal/token) -> Code POST /v1/dev/company/vision-cal/token { companyId }   { written, expiresAt }
//
// Rules:
//   - POST only, this exact path. The session, the CSRF header and the same-origin check are the handler's, before any route runs. Nothing of the browser's request but the checked `{ companyId }` is forwarded (no query, no other field).
//   - Code decides who may (a live owner or admin of the one beta test company) and whether this Rovara serves it at all. Cloud adds no role check of its own.
//   - The answer is rebuilt as `{ written, expiresAt }` and nothing else (Code's own request id is dropped). A token is never part of an answer, a log line or an error: Code's words never pass through.
//   - Code answers 404 where it does not serve the route (production, no beta wiring): Cloud passes the 404 through, in fixed words.
import { CodeError, isCodeOutcomeUnknown } from "./code-client.js";
import { COMPANY_ID } from "./company-store.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

export const VISION_CAL_TOKEN_CODE_PATH = "/v1/dev/company/vision-cal/token";

export const VISION_CAL_TOKEN_WORDS = Object.freeze({
  invalid: "That request isn't in the shape this page sends.",
  notAllowed: "Only an owner or admin of the test company can do this.",
  notFound: "This isn't available here.",
  unavailable: "The calibration token couldn't be written just now. Try again.",
});
const W = VISION_CAL_TOKEN_WORDS;
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const VISION_CAL_TOKEN_ANSWERS = Object.freeze({
  invalid: answer(400, "CONFIG_INVALID", W.invalid),
  notAllowed: answer(403, "FORBIDDEN", W.notAllowed),
  notFound: answer(404, "NOT_FOUND", W.notFound),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", W.unavailable),
});
const A = VISION_CAL_TOKEN_ANSWERS;
const REQUEST_ID_MAX = 200;

/** The browser's body as Code's body: exactly `{ companyId }` with a company id that reads, or undefined. */
export function visionCalTokenBody(body: unknown): { companyId: string } | undefined {
  if (body === null || typeof body !== "object" || Array.isArray(body) || Object.getPrototypeOf(body) !== Object.prototype) return undefined;
  const keys = Object.keys(body);
  const { companyId } = body as { companyId?: unknown };
  return keys.length === 1 && typeof companyId === "string" && COMPANY_ID.test(companyId) ? { companyId } : undefined;
}

/** Code's answer as exactly `{ written: true, expiresAt }` (its own `requestId` is dropped), or undefined when it does not read. */
export function visionCalTokenView(value: unknown): { written: true; expiresAt: string } | undefined {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return undefined;
  const { written, expiresAt, requestId } = value as { written?: unknown; expiresAt?: unknown; requestId?: unknown };
  if (requestId !== undefined && !(typeof requestId === "string" && requestId.length <= REQUEST_ID_MAX)) return undefined;
  if (written !== true || typeof expiresAt !== "string" || expiresAt.length > 40 || !Number.isFinite(Date.parse(expiresAt))) return undefined;
  return { written, expiresAt };
}

async function write(context: RouteContext): Promise<RouteAnswer> {
  if ([...context.query.keys()].length > 0) return A.invalid;
  const body = visionCalTokenBody(context.body);
  if (body === undefined) return A.invalid;
  let value: unknown;
  try {
    value = await context.client.json<unknown>(context.session, VISION_CAL_TOKEN_CODE_PATH, { method: "POST", body });
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (!(error instanceof CodeError)) throw error;
    if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
    return error.status === 404 ? A.notFound : error.status === 403 ? A.notAllowed : error.status === 400 ? A.invalid : A.unavailable;
  }
  const view = visionCalTokenView(value);
  return view === undefined ? A.unavailable : { status: 200, body: view };
}

export const VISION_CAL_TOKEN_ROUTES: Route[] = [
  { method: "POST", path: /^\/company\/vision-cal\/token$/u, answer: write },
];
