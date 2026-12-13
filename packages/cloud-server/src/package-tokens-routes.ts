// PKG-TOKEN-UI (owner 2026-11-29): the company's private package token, passed to Rovara Code as the signed-in person, with their own token.
//
//   GET    /v1/app/company/package-registries   -> Code GET    { registries: [one status line per host] }
//   PUT    /v1/app/company/package-registries   { requestId, expectedRevision, host, scopes, token[, format, url, username] } -> Code PUT     (connect or replace; Code checks the token with GitHub first, for GitHub's hosts)
//   DELETE /v1/app/company/package-registries   { requestId, expectedRevision, host[, format] }                -> Code DELETE  (remove; Code keeps the secret 7 days)
//   PRIVATE-REGISTRIES (owner 2026-12-12): the same route holds Maven and Python registries. `format` and `url` (the registry's https address) come together; `username` (write-only, like the token) only with them. Code holds every address and scope to its rules again.
//
// Rules:
//   - Only a company owner or administrator reaches it. Cloud asks Code who the person is and their role NOW; anyone else gets one fixed 403 and Code is not asked. Code decides again on its live membership.
//   - The browser sends exactly the form's fields. Nothing else is forwarded (no company, person, role or query); an extra field, a malformed body or any query is refused in fixed words without asking Code.
//   - The answer is rebuilt from the known status fields. A token, a secret version or any other member of Code's answer is never passed on.
//   - Code's refusal WORDS reach the page as Code gave them, chosen by the error's `code` (never by matching a sentence). They are shown only when they carry no token: text that repeats the token that was sent,
//     or looks like a GitHub token, is replaced by Cloud's fixed words. Any other code, status or body reads as "couldn't be read or changed just now". An unknown route reads "not on this Rovara yet" (501).
//   - The token is in the PUT body to Code and nowhere else: not in an answer, a log line, a URL or an error. The log says who did what (saved or removed, by their id), never what the person wrote.
import { CodeError, isCodeOutcomeUnknown } from "./code-client.js";
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

const CODE_PATH = "/v1/app/company/package-registries";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const SCOPE = /^@[a-z0-9][a-z0-9._~-]{0,213}$/u;
/** A Maven groupId prefix and a Python package name (any spelling: Code normalizes it); Code holds each to its own format again. */
const MAVEN_GROUP = /^[A-Za-z0-9][A-Za-z0-9_-]{0,62}(?:\.[A-Za-z0-9][A-Za-z0-9_-]{0,62}){0,9}$/u;
const PYTHON_NAME = /^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/u;
const USERNAME = /^[A-Za-z0-9._~@-]{1,128}$/u;
const FORMATS: readonly string[] = ["maven", "pypi"];
const scopeFits = (format: string | undefined, scope: string): boolean => (format === "maven" ? MAVEN_GROUP.test(scope) && scope.length <= 200 : format === "pypi" ? PYTHON_NAME.test(scope) && scope.length <= 100 : SCOPE.test(scope));
const PRINTABLE = /^[\x21-\x7e]+$/u;
const TOKEN_MIN = 16, TOKEN_MAX = 8_192, SCOPES_MAX = 8, REVISION_MAX = 1_000_000, MESSAGE_MAX = 600;
/** Text that looks like a GitHub token (classic, OAuth, fine-grained and the other prefixes) or an npm access token (`npm_`). */
const TOKEN_SHAPED = /\bgh[pousr]_[A-Za-z0-9]{6,}|github_pat_[A-Za-z0-9_]{6,}|\bnpm_[A-Za-z0-9]{6,}|\bpypi-[A-Za-z0-9_-]{16,}/u;
const CONTROL = /[\p{Cc}\p{Cf}]/u;

/** Cloud's fixed words; the app's contract holds the same (packages/contracts/src/app-package-tokens.ts), and a test keeps them equal. */
export const PACKAGE_TOKEN_WORDS = Object.freeze({
  notAdmin: "Only a company owner or admin can see or change the company's package token.",
  invalid: "That request isn't in the shape this page sends.",
  notYet: "Private package tokens aren't available on this Rovara yet.",
  unavailable: "The company's package token couldn't be read or changed just now. Try again.",
});
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const PACKAGE_TOKEN_ANSWERS = Object.freeze({
  notAdmin: answer(403, "FORBIDDEN", PACKAGE_TOKEN_WORDS.notAdmin),
  invalid: answer(400, "CONFIG_INVALID", PACKAGE_TOKEN_WORDS.invalid),
  notYet: answer(501, "NOT_ON_CODE_YET", PACKAGE_TOKEN_WORDS.notYet),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", PACKAGE_TOKEN_WORDS.unavailable),
});
/** The codes whose words Code wrote for a person. Any other code reads as "unavailable". */
const WORDS_FROM_CODE: ReadonlySet<string> = new Set(["CONFIG_INVALID", "CHANGE_STALE", "FORBIDDEN", "NOT_FOUND", "RUNTIME_UNAVAILABLE", "AUDIT_UNAVAILABLE"]);

type Plain = Record<string, unknown>;
const plain = (value: unknown): value is Plain => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const revision = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= REVISION_MAX;
const host = (value: unknown): value is string => typeof value === "string" && value.length >= 1 && value.length <= 253;
const iso = (value: unknown): value is string => typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));

export interface PackageTokenPut { requestId: string; expectedRevision: number; host: string; scopes: string[]; token: string; format?: string; url?: string; username?: string }
export interface PackageTokenDelete { requestId: string; expectedRevision: number; host: string; format?: string }

const PUT_KEYS = ["requestId", "expectedRevision", "host", "scopes", "token"] as const;
const OPTIONAL_PUT_KEYS = ["format", "url", "username"] as const;
const url = (value: unknown): value is string => typeof value === "string" && value.length >= 1 && value.length <= 512 && !CONTROL.test(value);

/** The connect body, rebuilt (exactly the form's fields: the five of an npm registry, and for Maven and Python also `format`, `url` and optionally `username`), or undefined. */
export function packageTokenPutBody(body: unknown): PackageTokenPut | undefined {
  if (!plain(body) || !PUT_KEYS.every((key) => Object.hasOwn(body, key)) || Object.keys(body).some((key) => !(PUT_KEYS as readonly string[]).includes(key) && !(OPTIONAL_PUT_KEYS as readonly string[]).includes(key))) return undefined;
  const { requestId, expectedRevision, host: where, scopes, token, format, url: address, username } = body;
  if (typeof requestId !== "string" || !UUID.test(requestId) || !revision(expectedRevision) || !host(where)) return undefined;
  // `format` and `url` come together (a Maven or Python registry); a user name only with them.
  if ((format === undefined) !== (address === undefined) || (format !== undefined && !(typeof format === "string" && FORMATS.includes(format))) || (address !== undefined && !url(address)) || (username !== undefined && (format === undefined || typeof username !== "string" || !USERNAME.test(username)))) return undefined;
  const kind = format;
  if (!Array.isArray(scopes) || scopes.length < 1 || scopes.length > SCOPES_MAX || !scopes.every((scope) => typeof scope === "string" && scopeFits(kind, scope)) || new Set(scopes).size !== scopes.length) return undefined;
  if (typeof token !== "string" || token.length < TOKEN_MIN || token.length > TOKEN_MAX || !PRINTABLE.test(token)) return undefined;
  return { requestId, expectedRevision, host: where, scopes: [...(scopes as string[])], token, ...(kind === undefined ? {} : { format: kind, url: address as string }), ...(username === undefined ? {} : { username: username }) };
}

/** The remove body, rebuilt, or undefined. */
export function packageTokenDeleteBody(body: unknown): PackageTokenDelete | undefined {
  if (!plain(body) || !["requestId", "expectedRevision", "host"].every((key) => Object.hasOwn(body, key)) || Object.keys(body).some((key) => !["requestId", "expectedRevision", "host", "format"].includes(key))) return undefined;
  const { requestId, expectedRevision, host: where, format } = body;
  if (typeof requestId !== "string" || !UUID.test(requestId) || !revision(expectedRevision) || !host(where) || (format !== undefined && !(typeof format === "string" && FORMATS.includes(format)))) return undefined;
  return { requestId, expectedRevision, host: where, ...(format === undefined ? {} : { format: format }) };
}

type Status = { host: string; format?: string; url?: string; needsAllow?: true; state: "not_set" | "set" | "being_removed"; revision: number; scopes: string[]; setAt?: string; setBy?: string; removedAt?: string };

/** One status line rebuilt from Code's, or undefined when anything is off (a set token with no scopes, a not-set line with scopes, an unreadable field). */
export function packageTokenStatus(value: unknown): Status | undefined {
  if (!plain(value)) return undefined;
  const { host: where, state, revision: rev, scopes, setAt, setBy, removedAt, format, url: address, needsAllow } = value;
  if (!host(where) || (state !== "not_set" && state !== "set" && state !== "being_removed") || !revision(rev)) return undefined;
  if ((format !== undefined && !(format === "npm" || (typeof format === "string" && FORMATS.includes(format)))) || (address !== undefined && !url(address)) || (needsAllow !== undefined && typeof needsAllow !== "boolean")) return undefined;
  if (!Array.isArray(scopes) || scopes.length > SCOPES_MAX || !scopes.every((scope) => typeof scope === "string" && scopeFits(format === "npm" ? undefined : format, scope))) return undefined;
  if ((state === "set" && scopes.length === 0) || (state === "not_set" && scopes.length > 0)) return undefined;
  if ((setAt !== undefined && !iso(setAt)) || (removedAt !== undefined && !iso(removedAt)) || (setBy !== undefined && !(typeof setBy === "string" && setBy.length >= 1 && setBy.length <= 128 && !CONTROL.test(setBy)))) return undefined;
  return { host: where, ...(format === undefined ? {} : { format: format }), ...(address === undefined ? {} : { url: address }), ...(needsAllow === true ? { needsAllow: true as const } : {}), state, revision: rev, scopes: [...(scopes as string[])], ...(setAt === undefined ? {} : { setAt: setAt }), ...(setBy === undefined ? {} : { setBy: setBy }), ...(removedAt === undefined ? {} : { removedAt: removedAt }) };
}

/** Code's list, rebuilt, or undefined. The GitHub host must be in it (Code lists every host it supports). */
export function packageTokensAnswer(value: unknown): { registries: Status[] } | undefined {
  if (!plain(value) || !Array.isArray(value["registries"]) || value["registries"].length < 1 || value["registries"].length > 16) return undefined;
  const registries: Status[] = [];
  for (const line of value["registries"]) { const one = packageTokenStatus(line); if (one === undefined) return undefined; registries.push(one); }
  return { registries };
}

/** Code's refusal for the page: its own words when they are safe to show (by the error's code), else Cloud's fixed words. `sentToken` is the token of a connect, so words that repeat it never pass. */
export function packageTokensRefusal(error: CodeError, method: string, sentToken?: string): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  // Code's unknown-route 404 (an older Rovara), or the 501 Cloud's own client makes when a legacy Code has no /v1/app routes at all. A delete's own 404 is "no token is set": Code's words, by the same rule below.
  if ((error.status === 404 && method !== "DELETE") || error.status === 501) return PACKAGE_TOKEN_ANSWERS.notYet;
  const body = error.body;
  const inner = plain(body) && plain(body["error"]) ? body["error"] : undefined;
  const code = inner?.["code"], message = inner?.["message"];
  if (error.status < 400 || error.status > 599 || typeof code !== "string" || !WORDS_FROM_CODE.has(code) || typeof message !== "string") return PACKAGE_TOKEN_ANSWERS.unavailable;
  const safe = message.length >= 1 && message.length <= MESSAGE_MAX && !CONTROL.test(message) && !TOKEN_SHAPED.test(message) && (sentToken === undefined || !message.includes(sentToken));
  return safe ? answer(error.status, code, message) : PACKAGE_TOKEN_ANSWERS.unavailable;
}

/** A refusal, or (for an owner or admin) the person's id for the log. */
async function authorised(context: RouteContext): Promise<{ refusal: RouteAnswer } | { developerId: string }> {
  if ([...context.query.keys()].length > 0) return { refusal: PACKAGE_TOKEN_ANSWERS.invalid };
  let who: Awaited<ReturnType<typeof companyCaller>>;
  try {
    who = await companyCaller(context);
  } catch (error) {
    if (isCodeOutcomeUnknown(error)) return { refusal: { status: error.status, body: error.body } };
    if (error instanceof CodeError) return { refusal: PACKAGE_TOKEN_ANSWERS.unavailable };
    throw error;
  }
  if (refused(who)) return { refusal: who };
  return isCompanyAdmin(who.companyRole) ? { developerId: who.developerId } : { refusal: PACKAGE_TOKEN_ANSWERS.notAdmin };
}

type Asked = { ok: true; value: unknown } | { ok: false; refusal: RouteAnswer };
async function ask(context: RouteContext, method: "GET" | "PUT" | "DELETE", body?: PackageTokenPut | PackageTokenDelete): Promise<Asked> {
  const sentToken = body !== undefined && "token" in body ? body.token : undefined;
  try {
    return { ok: true, value: await context.client.json<unknown>(context.session, CODE_PATH, { method, ...(body === undefined ? {} : { body }) }) };
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (error instanceof CodeError) return { ok: false, refusal: packageTokensRefusal(error, method, sentToken) };
    throw error;
  }
}

async function forward(context: RouteContext, method: "GET" | "PUT" | "DELETE", body?: PackageTokenPut | PackageTokenDelete): Promise<RouteAnswer> {
  const got = await ask(context, method, body);
  if (!got.ok) return got.refusal;
  if (method === "GET") { const view = packageTokensAnswer(got.value); return view === undefined ? PACKAGE_TOKEN_ANSWERS.unavailable : { status: 200, body: view }; }
  const line = packageTokenStatus(got.value);
  return line === undefined ? PACKAGE_TOKEN_ANSWERS.unavailable : { status: 200, body: line };
}

/** Who and what was done: the person's id and the action, never the host, scopes or body. */
const logged = (context: RouteContext, action: "saved" | "removed", developerId: string): void => { (context.log ?? ((event) => { console.log(JSON.stringify(event)); }))({ event: "cloud.package_token", action, developerId }); };

export const PACKAGE_TOKEN_ROUTES: Route[] = [
  { method: "GET", path: /^\/company\/package-registries$/u, answer: async (context) => { const who = await authorised(context); return "refusal" in who ? who.refusal : forward(context, "GET"); } },
  {
    method: "PUT", path: /^\/company\/package-registries$/u,
    answer: async (context) => {
      const who = await authorised(context);
      if ("refusal" in who) return who.refusal;
      const sent = packageTokenPutBody(context.body);
      if (sent === undefined) return PACKAGE_TOKEN_ANSWERS.invalid;
      const out = await forward(context, "PUT", sent);
      if (out.status === 200) logged(context, "saved", who.developerId);
      return out;
    },
  },
  {
    method: "DELETE", path: /^\/company\/package-registries$/u,
    answer: async (context) => {
      const who = await authorised(context);
      if ("refusal" in who) return who.refusal;
      const sent = packageTokenDeleteBody(context.body);
      if (sent === undefined) return PACKAGE_TOKEN_ANSWERS.invalid;
      const out = await forward(context, "DELETE", sent);
      if (out.status === 200) logged(context, "removed", who.developerId);
      return out;
    },
  },
];
