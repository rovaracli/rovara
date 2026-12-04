// Words the engine (Rovara Code) sends for a person to read are SHOWN, not checked against a copy of Code's wording. Cloud keeps no list of Code's sentences or end words for display:
// it checks only the shape and the safety of the text (a string, no control or format character, a length cap), so a Code wording change can never blank a page.
// The text is plain text: it is returned as a JSON string and the website draws it as text (React escapes it; nothing is ever put into HTML here), so markup in it is inert.

/** The longest sentence of Code's that is passed on; a longer one is cut at this length with an ellipsis (never refused). */
export const ENGINE_TEXT_MAX = 400;
const UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/** Code's sentence as plain display text: one line (new lines become spaces), no control or format character, trimmed, cut to `max` characters. undefined when nothing readable is left or it is not a string. */
export function engineText(value: unknown, max: number = ENGINE_TEXT_MAX): string | undefined {
  if (typeof value !== "string") return undefined;
  const clean = value.replace(/[\r\n\t\u2028\u2029]+/gu, " ").replace(UNSAFE, "").replace(/ {2,}/gu, " ").trim();
  if (clean === "") return undefined;
  const characters = [...clean];
  return characters.length <= max ? clean : `${characters.slice(0, max - 1).join("").trimEnd()}…`;
}

/** A machine word of Code's (an end word, a state): only its SHAPE is read, never its membership of a list. */
export const ENGINE_WORD = /^[a-z][a-z0-9_]{0,39}$/u;
/** A machine code of Code's refusal (FORBIDDEN, BUDGET_EXCEEDED): shape only. */
export const ENGINE_CODE = /^[A-Z][A-Z0-9_]{0,63}$/u;

/** The statuses of Code's refusals whose own sentence is shown. Kept as Cloud's own fixed words on purpose: a 404 (it must not tell one company's thing from another's), a 401 (a sign-in matter) and a 5xx other than 503 (it may carry an internal fault). */
export const ENGINE_REFUSAL_STATUSES: ReadonlySet<number> = new Set([400, 402, 403, 409, 429, 503]);
/** Codes that make the website sign the person out, ask them to confirm again, or reread a session token: Code's word for one of these is never passed on as the answer's code (Cloud's own fixed words answer instead). */
const ENGINE_RESERVED_CODES: ReadonlySet<string> = new Set(["AUTH_REQUIRED", "REAUTH_REQUIRED", "STEP_UP_REQUIRED", "CSRF_STALE", "CSRF_INVALID"]);
type Plain = Record<string, unknown>;
const isPlain = (value: unknown): value is Plain => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;

/** Code's refusal body as `{ code, message }` when it reads: the raw code and message, nothing else of it is kept. */
export function codeSaid(body: unknown): { code?: string; message?: string } {
  const failure = isPlain(body) && isPlain(body["error"]) ? body["error"] : undefined;
  return { ...(typeof failure?.["code"] === "string" ? { code: failure["code"] } : {}), ...(typeof failure?.["message"] === "string" ? { message: failure["message"] } : {}) };
}

/**
 * Code's own sentence as the refusal answer: its status (one of ENGINE_REFUSAL_STATUSES), its code (by shape) and its sentence as plain text (engine-text above). undefined when Code sent no readable sentence or a status
 * that stays Cloud's own fixed words; the caller then answers with its fixed words. Never an echo of the browser's input.
 */
export function engineRefusal(error: { status: number; body: unknown }): { status: number; body: { error: { code: string; message: string } } } | undefined {
  const { code, message } = codeSaid(error.body);
  const said = engineText(message);
  if (said === undefined || code === undefined || !ENGINE_CODE.test(code) || ENGINE_RESERVED_CODES.has(code) || !ENGINE_REFUSAL_STATUSES.has(error.status)) return undefined;
  return { status: error.status, body: { error: { code, message: said } } };
}
