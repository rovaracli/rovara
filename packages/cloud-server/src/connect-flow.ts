// Guided onboarding PR 11: the browser binding of an "Add to Slack" or "Connect Linear" round trip, the same way as Connect GitHub (github-connect.ts, PR 2).
// Rovara Code owns the state, the code exchange and the binding; Cloud only carries the person through it, bound to their browser and their Cloud sign-in.
//
//   - Start sets `rovara_cloud_<provider>` (HttpOnly, Secure, SameSite=Lax, Path=/api/connect/<provider>, ten minutes) to 32 random bytes of its own (the
//     "binder"). Cloud keeps only HASHES in its sealed, single-use pending store (sessions.ts; PENDING# rows): the row is keyed by sha256 of the binder and
//     holds sha256 of Code's state, sha256 of this sign-in's cookie key, the person's id and the app page to come back to.
//   - The callback takes that row (once, whatever happens next) and goes on only when the state's hash and the sign-in's hash match (constant-time) and the
//     person is the same; it always clears the cookie.
//   - The outcome stays server-side, sealed, under a key derived from this sign-in's cookie; never in a URL or a log. The landing URL carries one fixed word.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { SignInEnded, type CodeClient } from "./code-client.js";
import { companyOf, isCompanyAdmin, type CompanyMembership } from "./company-caller.js";
import { sessionKey, type CodeSession, type SessionStore } from "./sessions.js";

export type ConnectProvider = "slack" | "linear";
export const CONNECT_TTL_MS = 10 * 60_000;
/** Where a connect comes back to when its start named no page. */
export const CONNECT_DEFAULT_BACK = "/app/onboard";

/** A pending-store row of a Slack or Linear connect: the cookie binding ("state") or the callback's outcome ("result"). Hashes, ids and fixed words only. */
export interface ConnectPending {
  provider: ConnectProvider;
  kind: "state" | "result";
  /** kind state only. `link`: the person's own account link (linear-link.ts), whose return the callback hands to that module; absent: the company's connect. */
  flow?: "link";
  /** sha256 of this sign-in's cookie key. */
  session: string;
  developerId: string;
  /** kind state: sha256 of Code's state. */
  stateHash?: string;
  /** The app page the callback lands on (checked by connectBack at start). */
  back: string;
  /** kind result: the checked outcome (names and flags only, never a token or a state). */
  result?: Record<string, unknown>;
}

/** Cookie values, Code's states: 32 random bytes, base64url. */
export const CONNECT_SECRET = /^[A-Za-z0-9_-]{43}$/u;
const BACK_SEGMENT = /^[A-Za-z0-9_~-][A-Za-z0-9._~-]{0,99}$/u;

/**
 * The app page a connect may come back to: `/app` and up to four plain segments, no query, no escapes, no dot segments. Anything else is undefined (the start
 * refuses it). The page is never a company; the browser can only pick where in its own app it lands.
 */
export function connectBack(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 300 || !value.startsWith("/app")) return undefined;
  const segments = value.split("/").slice(1);
  if (segments[0] !== "app" || segments.length > 5) return undefined;
  return segments.slice(1).every((segment) => BACK_SEGMENT.test(segment) && segment !== "." && segment !== "..") ? value : undefined;
}

export const sha256 = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");
/** Equal-length hex digests compared in constant time. */
export function sameDigest(a: string | undefined, b: string): boolean {
  if (typeof a !== "string" || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}
export const connectCookieName = (provider: ConnectProvider) => `rovara_cloud_${provider}`;
export const connectCookiePath = (provider: ConnectProvider) => `/api/connect/${provider}`;
export const connectCallbackPath = (provider: ConnectProvider) => `${connectCookiePath(provider)}/callback`;
/** The pending-store key of a cookie binder: a hash, so the stored key can't be turned back into the cookie. */
export const connectStateKey = (provider: ConnectProvider, binder: string) => `connect.${provider}.state.${sha256(`rovara-${provider}-connect-binder:${binder}`)}`;
/** The pending-store key of this sign-in's outcome: derived from the sign-in's cookie, so only that browser's sign-in reads it. */
export const connectResultKey = (provider: ConnectProvider, sessionCookie: string) => `connect.${provider}.result.${sha256(`rovara-${provider}-connect-result:${sessionKey(sessionCookie)}`)}`;
const sessionBinding = (provider: ConnectProvider, sessionCookie: string) => sha256(`rovara-${provider}-connect-session:${sessionKey(sessionCookie)}`);

export interface ConnectFlowDeps {
  provider: ConnectProvider;
  store: SessionStore;
  now: () => Date;
  secureCookies: boolean;
}

/** What the callback found: the person's sign-in and the binding's page, or why it refused (a reason word for the log only). */
export type Bound = { ok: true; session: CodeSession; sessionCookie: string; back: string; state: string; flow?: "link" } | { ok: false; reason: "no_binding" | "session" | "state"; flow?: "link" };

export function createConnectFlow(deps: ConnectFlowDeps) {
  const { provider } = deps;
  const nowMs = () => deps.now().getTime();
  const cookie = (value: string, maxAge: number) =>
    `${connectCookieName(provider)}=${value}; HttpOnly; SameSite=Lax; Path=${connectCookiePath(provider)}${deps.secureCookies ? "; Secure" : ""}; Max-Age=${String(maxAge)}`;
  return {
    clearCookie: cookie("", 0),
    landing: (back: string, word: string) => `${back}?${provider}=${word}`,

    /** Binds Code's state to this browser and this sign-in; answers the cookie to set. `flow: "link"` marks the person's own account link (same cookie, same callback). */
    async bind(session: CodeSession, sessionCookie: string, state: string, back: string, flow?: "link"): Promise<string> {
      const binder = randomBytes(32).toString("base64url");
      await deps.store.putPending(connectStateKey(provider, binder), {
        verifier: "", returnTo: back, at: nowMs(),
        connect: { provider, kind: "state", ...(flow === undefined ? {} : { flow }), session: sessionBinding(provider, sessionCookie), developerId: session.access.developerId, stateHash: sha256(state), back },
      });
      return cookie(binder, CONNECT_TTL_MS / 1000);
    },

    /**
     * The callback's check: the cookie's binding is taken (once, whatever happens next) and must be fresh, this provider's, this sign-in's and this person's,
     * and name exactly the state in the query (one value).
     */
    async take(query: URLSearchParams, cookieBinder: string | undefined, sessionCookie: string | undefined): Promise<Bound> {
      if (cookieBinder === undefined || !CONNECT_SECRET.test(cookieBinder)) return { ok: false, reason: "no_binding" };
      const kept = await deps.store.takePending(connectStateKey(provider, cookieBinder));
      const binding = kept?.connect;
      if (kept === undefined || binding === undefined || binding.provider !== provider || binding.kind !== "state" || nowMs() - kept.at > CONNECT_TTL_MS
        || connectBack(binding.back) === undefined) return { ok: false, reason: "no_binding" };
      // The binding is known here, so a refusal below can still say which flow it was (a link lands on the Account page, not on onboarding).
      const flow = binding.flow === "link" ? { flow: "link" as const } : {};
      const session = sessionCookie === undefined ? undefined : await deps.store.get(sessionCookie);
      if (session === undefined || sessionCookie === undefined || !sameDigest(binding.session, sessionBinding(provider, sessionCookie)) || session.access.developerId !== binding.developerId) {
        return { ok: false, reason: "session", ...flow };
      }
      const states = query.getAll("state");
      const state = states.length === 1 ? states[0]! : undefined;
      if (state === undefined || !CONNECT_SECRET.test(state) || binding.stateHash === undefined || !sameDigest(binding.stateHash, sha256(state))) return { ok: false, reason: "state", ...flow };
      return { ok: true, session, sessionCookie, back: binding.back, state, ...flow };
    },

    /** Keeps an outcome for this sign-in (sealed, single use, ten minutes from `at`). */
    async keep(sessionCookie: string, developerId: string, back: string, result: Record<string, unknown>, at = nowMs()): Promise<void> {
      await deps.store.putPending(connectResultKey(provider, sessionCookie), {
        verifier: "", returnTo: back, at, connect: { provider, kind: "result", session: sessionBinding(provider, sessionCookie), developerId, back, result },
      });
    },

    /** Takes this sign-in's kept outcome, when it is this provider's, this sign-in's, this person's and fresh. */
    async takeResult(session: CodeSession, sessionCookie: string): Promise<{ result: Record<string, unknown>; at: number; back: string } | undefined> {
      const kept = await deps.store.takePending(connectResultKey(provider, sessionCookie));
      const found = kept?.connect;
      if (kept === undefined || found === undefined || found.provider !== provider || found.kind !== "result" || found.result === undefined
        || !sameDigest(found.session, sessionBinding(provider, sessionCookie)) || found.developerId !== session.access.developerId || nowMs() - kept.at > CONNECT_TTL_MS) return undefined;
      return { result: found.result, at: kept.at, back: found.back };
    },
  };
}

export type ConnectFlow = ReturnType<typeof createConnectFlow>;

/** One query value: undefined when absent, null when repeated. */
export function oneValue(query: URLSearchParams, name: string): string | undefined | null {
  const all = query.getAll(name);
  return all.length === 0 ? undefined : all.length === 1 ? all[0]! : null;
}

/** A Code refusal's `error.code` and `error.message`, when they are strings (for matching against fixed words only; never passed on). */
export function codeRefusal(body: unknown): { code?: string; message?: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return {};
  const error = (body as { error?: unknown }).error;
  if (typeof error !== "object" || error === null) return {};
  const { code, message } = error as { code?: unknown; message?: unknown };
  return { ...(typeof code === "string" ? { code } : {}), ...(typeof message === "string" ? { message } : {}) };
}

/** A display name Code sent (a workspace, channel or team name): 1-200 characters, no control or format characters; undefined otherwise. */
export function displayName(value: unknown, max = 200): string | undefined {
  return typeof value === "string" && value.length > 0 && Array.from(value).length <= max && !/[\p{Cc}\p{Cf}]/u.test(value) ? value : undefined;
}

/** What Code says about a connected app that has not approved the permissions Rovara asks for now (Slack, Linear or GitHub), every field optional so an older Code and a newer one both read. */
export interface ReapproveFacts { needsReapproval?: true; reapprove?: string; missing?: string[]; reapproveUrl?: string }
/** The most permission names one app lists, and the longest sentence or name kept (anything longer or with control characters is dropped, never cut). */
export const MISSING_MAX = 12;
const MISSING_NAME_MAX = 80, REAPPROVE_SENTENCE_MAX = 300;
/** Only an https address on github.com, with no sign-in, no fragment and no control characters: the page where a GitHub organization owner approves the new permissions. */
export function githubSettingsUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0 || value.length > 500 || /[\p{Cc}\p{Cf}\\\s]/u.test(value) || value.includes("#")) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "github.com" && url.username === "" && url.password === "" && url.href === value ? value : undefined;
  } catch { return undefined; }
}
/**
 * Code's optional re-approve facts on a connected Slack workspace, Linear connection or GitHub status: `reapprove` (a plain sentence), `missing` (human permission names) and, for GitHub, `reapproveUrl`.
 * Cloud keeps `needsReapproval: true` too, which the banner has used since 1205D. Each part is checked on its own and a part that is not as promised is dropped, so an older Code (none of them), a newer
 * one, and a malformed one all read; a flag is set only by a non-empty sentence or a non-empty list of names (never by an empty string or an empty list).
 */
export function reapproveOf(row: Record<string, unknown>, options: { url?: boolean } = {}): ReapproveFacts {
  const sentence = displayName(row.reapprove, REAPPROVE_SENTENCE_MAX);
  const names = Array.isArray(row.missing) ? (row.missing as unknown[]).slice(0, MISSING_MAX).map((name) => displayName(name, MISSING_NAME_MAX)).filter((name): name is string => name !== undefined) : [];
  const url = options.url === true ? githubSettingsUrl(row.reapproveUrl) : undefined;
  const flagged = typeof row.reapprove === "string" && row.reapprove.length > 0 || names.length > 0;
  return { ...(flagged ? { needsReapproval: true as const } : {}), ...(sentence === undefined ? {} : { reapprove: sentence }), ...(names.length === 0 ? {} : { missing: names }), ...(url !== undefined && flagged ? { reapproveUrl: url } : {}) };
}

/** Every key of Code's re-approve facts: all of them stay in an answer only for an owner or admin. */
export const REAPPROVE_KEYS = ["needsReapproval", "reapprove", "missing", "reapproveUrl"] as const;
/**
 * Who is told: the re-approve facts (`needsReapproval`, `reapprove`, `missing`, `reapproveUrl`) stay in a status answer only for a person who is a company owner or admin NOW (Code's access check, asked now, with the person's own token). The status
 * itself stays readable by any member; this one flag is for the people who can fix it. A person with no company, a member, or an access check that does not read gets the answer without it (never
 * the flag by default). `flagged` names the object that carries it in the answer's body; the check is made only when it is there, so an ordinary read costs nothing more.
 */
export async function reapprovalForAdminsOnly(client: CodeClient, session: CodeSession, answer: ConnectAnswer, flagged: (body: Record<string, unknown>) => unknown): Promise<ConnectAnswer> {
  if (answer.status !== 200 || !isObject(answer.body)) return answer;
  const holder = flagged(answer.body);
  if (!isObject(holder) || !REAPPROVE_KEYS.some((key) => key in holder)) return answer;
  let role: CompanyMembership["companyRole"] | undefined;
  try { role = (await liveMembership(client, session))?.companyRole; } catch (error) { if (error instanceof SignInEnded) throw error; role = undefined; }
  if (!isCompanyAdmin(role)) for (const key of REAPPROVE_KEYS) delete holder[key];
  return answer;
}

export const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

// ---- Shared by the Slack and Linear routes ------------------------------------------------------------------------------------------------------------------

export interface ConnectAnswer { status: number; body: unknown; setCookie?: string }
export const connectRefusal = (status: number, code: string, message: string): ConnectAnswer => ({ status, body: { error: { code, message } } });
export const NOT_IN_COMPANY_WORDS = "You're not in a company yet.";

/** The live company and role of the person (Code's access check, asked now), or undefined. */
export async function liveMembership(client: CodeClient, session: CodeSession): Promise<CompanyMembership | undefined> {
  return companyOf(await client.access(session));
}

/**
 * A consent start's own check before Code is asked (Code checks it again): the person is a company OWNER or ADMIN now (Code's access check, asked now). A member's crafted start (the banner's
 * Re-approve or Reconnect button, or Company settings, Connections) is refused here with the same words Code's refusal gives, and Code is never asked to mint a state for them.
 */
export async function companyAdminOnly(client: CodeClient, session: CodeSession, adminOnly: string): Promise<ConnectAnswer | undefined> {
  const membership = await liveMembership(client, session);
  if (membership === undefined) return connectRefusal(403, "NO_COMPANY", NOT_IN_COMPANY_WORDS);
  if (!isCompanyAdmin(membership.companyRole)) return connectRefusal(403, "FORBIDDEN", adminOnly);
  return undefined;
}

/** A disconnect's own check before Code is asked (Code checks it again): the person is an OWNER of their company now (Code's access check, asked now). */
export async function companyOwnerOnly(client: CodeClient, session: CodeSession, ownerOnly: string): Promise<ConnectAnswer | undefined> {
  const membership = await liveMembership(client, session);
  if (membership === undefined) return connectRefusal(403, "NO_COMPANY", NOT_IN_COMPANY_WORDS);
  if (membership.companyRole !== "owner") return connectRefusal(403, "FORBIDDEN", ownerOnly);
  return undefined;
}

/**
 * Code's call as the bound person at a callback. When another server refreshed this sign-in first, Code answered 401 before reading anything, so asking once more
 * as the stored sign-in (still the same person) is safe.
 */
export async function askAsBound(client: CodeClient, store: SessionStore, bound: { session: CodeSession; sessionCookie: string }, path: string, body: unknown): Promise<{ answer: unknown; session: CodeSession }> {
  try {
    return { answer: await client.json<unknown>(bound.session, path, { method: "POST", body }), session: bound.session };
  } catch (error) {
    if (!(error instanceof SignInEnded)) throw error;
    const stored = await store.get(bound.sessionCookie);
    if (stored === undefined || stored.refreshToken === bound.session.refreshToken || stored.access.developerId !== bound.session.access.developerId) throw error;
    return { answer: await client.json<unknown>(stored, path, { method: "POST", body }), session: stored };
  }
}

/** Code's project names (AGENTX_NAME_PATTERN). */
export const PROJECT_NAME = /^[a-z][a-z0-9-]{0,62}$/u;
/** A start's body: `{}` or `{ back }` naming an app page (connectBack); undefined when it is anything else. */
export function startBody(body: unknown): { back: string } | undefined {
  if (body === undefined) return { back: CONNECT_DEFAULT_BACK };
  if (!isObject(body)) return undefined;
  const keys = Object.keys(body);
  if (keys.length === 0) return { back: CONNECT_DEFAULT_BACK };
  if (keys.length !== 1 || keys[0] !== "back") return undefined;
  const back = connectBack(body.back);
  return back === undefined ? undefined : { back };
}
