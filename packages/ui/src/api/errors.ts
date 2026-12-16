import { ApiErrorResponseReaderSchema } from "@agentx/contracts/web";
import { isConfirmUrl, safeExternalUrl } from "../text/links.js";
export class ApiError extends Error {
 constructor(readonly status: number, readonly code: string, message: string, readonly signInUrl?: string, readonly confirmUrl?: string, /** Lane C's process-model refusal (409 `{code, stage, fixHref}`): the stage and the page that fixes it. */ readonly refusal?: { stage: string; fixHref?: string }, /** L4-T4: a fixed machine word beside the sentence (Cloud's `error.reason`), for a page that names the step that fixes it. */ readonly reason?: string, /** B3 (Code #2231): the typed stop a refusal carries (`error.stop.limit`, the stop reason's kind), read as a machine word only. */ readonly stop?: { limit: string }) { super(message);this.name = "ApiError"; }
}
// The actual dispatched write route, kept only in memory for refusal classification.
export const actionErrorRoutes = new WeakMap<ApiError, string>();
function safeSignInUrl(value: string | undefined, origin: string): string | undefined {
 if (value === undefined || /[\p{Cc}\p{Cf}\\]|%2e|%2f|%5c/iu.test(value.split("?", 1)[0]!)) return undefined;
 try { const url = new URL(value, origin);return safeExternalUrl(url.href) !== undefined && url.origin === new URL(origin).origin && /^\/v1\/auth\/(?:browser\/authorize|decide\/(?:start|identify))$/.test(url.pathname) && !url.hash ? url.href : undefined; } catch { return undefined; }
}
/**
 * What a person reads for Cloud's 501 NOT_ON_CODE_YET when its message names a raw route (walkthrough 2026-11-17 item 10: the handler's fallback,
 * "/v1/app/... isn't connected to Rovara Code yet."). A route's own fixed sentence ("Connecting GitHub isn't available yet.") is kept: it names its subject.
 */
export const NOT_AVAILABLE_YET = "Not available yet.";
/** A refusal's typed stop (`error.stop: { limit }`, Code #2231): only its kind, by shape; anything else is no stop. */
const stopOf = (raw: unknown): { limit: string } | undefined => {
 const limit = raw !== null && typeof raw === "object" && !Array.isArray(raw) ? (raw as { limit?: unknown }).limit : undefined;
 return typeof limit === "string" && /^[a-z][a-z0-9_]{0,39}$/u.test(limit) ? { limit } : undefined;
};
export function apiError(status: number, body: unknown, origin: string): ApiError {
 const parsed = ApiErrorResponseReaderSchema.safeParse(body);
 if (parsed.success) {
  const error = parsed.data.error;
  // A refusal Code worded for the person (`said`, e.g. "The admins were reminded less than an hour ago. You can remind them again at 14:05 UTC.") is the sentence shown; the plain `message` is the fallback.
  const said = (error as { said?: unknown }).said, shown = typeof said === "string" && said.trim() !== "" ? said.trim() : error.message;
  const stage = (error as { stage?: unknown }).stage, fixHref = (error as { fixHref?: unknown }).fixHref, reason = (error as { reason?: unknown }).reason;
  const stop = stopOf((error as { stop?: unknown }).stop);
  return new ApiError(status, /^[A-Z][A-Z0-9_]{0,79}$/.test(error.code) ? error.code : "REQUEST_FAILED", error.code === "NOT_ON_CODE_YET" && error.message.includes("/v1/") ? NOT_AVAILABLE_YET : shown.slice(0, 2000), safeSignInUrl(error.signInUrl, origin), error.confirmUrl !== undefined && isConfirmUrl(error.confirmUrl, origin) ? error.confirmUrl : undefined, typeof stage === "string" && /^[a-z_]{2,40}$/.test(stage) ? { stage, ...(typeof fixHref === "string" ? { fixHref } : {}) } : undefined, typeof reason === "string" && /^[a-z][a-z_]{1,40}$/.test(reason) ? reason : undefined, stop);
 }
 return new ApiError(status, "REQUEST_FAILED", status === 401 ? "Sign in to continue." : status === 404 ? "This item wasn't found, or you no longer have access." : "Rovara couldn't complete this request. Try again shortly.");
}
/**
 * Whether a 429 is Cloud's own throttle answer (error.code TOO_MANY_REQUESTS: the busy words, or an answers rate limit). Cloud already waited and asked Code again before it said so, so the browser asking
 * again only multiplies the calls (one members read became about 16 Code calls). A raw gateway 429 (`{"message":"Too Many Requests"}` or no body) carries no such code and is the only throttle worth one more try.
 */
export function isServerThrottleAnswer(status: number, body: unknown, origin: string): boolean {
 return status === 429 && apiError(status, body, origin).code === "TOO_MANY_REQUESTS";
}
