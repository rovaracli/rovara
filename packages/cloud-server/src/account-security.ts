// AUTH-SESSIONS (design 1209 C8, C11; items #24, #25), Cloud's half: "Where you're signed in" and the sign-in alerts on the Account page. Rovara Code owns every rule; Cloud passes the
// calls through as the signed-in person and shows only its own fixed words.
//
//   GET    /v1/app/me/sessions                        { sessions: [{ ref, kind, method, device?, createdAt, lastSeenAt, expiresAt, current }] }
//   DELETE /v1/app/me/sessions/{ref}                  end one: { revoked: true, current }
//   POST   /v1/app/me/sessions/revoke-others {}       end every session but this one: { revoked: true }
//   POST   /v1/app/me/sessions/revoke-all {}          sign out everywhere (this one too): { revoked: true }
//   GET    /v1/app/me/sign-in-alerts                  { alerts: [{ id, kind, method, by, at, expiresAt }] }
//   POST   /v1/app/me/sign-in-alerts/{id}/not-me {}   "This wasn't me": removes an added method and signs out everywhere: { removed?, signedOut: true }
//   POST   /v1/app/me/sign-in-alerts/{id}/dismiss {}  "That was me": { dismissed: true }
//
// CSRF, twice: (1) the browser's write has already passed the handler's own session check (x-rovara-csrf against Cloud's session) before it reaches here; (2) Code wants its OWN value in the
// same header on every write. Code's value belongs to Code's session and is answered by its two reads (`csrf`). The browser never sees it: Cloud's server reads it fresh, as the person, just
// before each write, and sends it. A write whose value Code does not accept is refused before anything changes, so nothing was written.
// Refs and ids are checked here first (a handle that is not one is the same "not found" as another person's, and Code is not asked). Code's sentences never pass through: Cloud shows its own,
// chosen by Code's status and by Code's two fixed sentences it matches exactly ("forbidden" on an added method's alert, and the CSRF refusal).
import { isCodeOutcomeUnknown, CodeError, type CodeClient } from "./code-client.js";
import { codeRefusal, connectRefusal, isObject, type ConnectAnswer } from "./connect-flow.js";
import type { CodeSession, SessionStore } from "./sessions.js";

export const SECURITY_WORDS = Object.freeze({
  signedOut: "Sign in to continue.",
  notFound: "That session or alert was not found.",
  /** Code's own sentence for "That was me" from a sign-in that uses the new method, matched exactly; the alert stays open. */
  otherSignIn: "Confirm this from a sign-in that does not use the new method.",
  /** Code's refusal of its own CSRF value. */
  codeCsrf: "That request could not be checked. Reload the page and try again.",
  webOnly: "Your sessions are managed in the Rovara web app.",
  notOnCode: "Sessions and sign-in alerts aren't available on this Rovara yet.",
  unavailable: "Rovara could not finish this just now. Try again in a moment.",
  invalid: "That request is not one Rovara understands.",
});

const CODE = "/v1/dev/me";
const REF = /^[a-f0-9]{32}$/u;
const ALERT_ID = /^sal_[A-Za-z0-9_-]{43}$/u;
const CSRF = /^[a-f0-9]{64}$/u;
const METHOD_WORD = /^[a-z][a-z0-9_-]{0,31}$/u;
const KINDS = ["browser", "web", "cli"] as const;
const SESSIONS_MAX = 100;
const ALERTS_MAX = 100;
const instant = (value: unknown): value is string => typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));
const DEVICE = /^[^\p{Cc}\p{Cf}]{1,80}$/u;

type Session = { ref: string; kind: (typeof KINDS)[number]; method: string; device?: string; createdAt: string; lastSeenAt: string; expiresAt: string; current: boolean };
type Alert = { id: string; kind: "added" | "removed"; method: string; by: "self" | "admin"; at: string; expiresAt: string };

function sessionsOf(body: unknown): { sessions: Session[]; csrf: string } | undefined {
  if (!isObject(body) || !Array.isArray(body.sessions) || body.sessions.length > SESSIONS_MAX || typeof body.csrf !== "string" || !CSRF.test(body.csrf)) return undefined;
  const sessions: Session[] = [];
  for (const row of body.sessions as unknown[]) {
    if (!isObject(row) || typeof row.ref !== "string" || !REF.test(row.ref) || !(KINDS as readonly unknown[]).includes(row.kind) || typeof row.method !== "string" || !METHOD_WORD.test(row.method)
      || !instant(row.createdAt) || !instant(row.lastSeenAt) || !instant(row.expiresAt) || typeof row.current !== "boolean") return undefined;
    if (row.device !== undefined && (typeof row.device !== "string" || !DEVICE.test(row.device))) return undefined;
    sessions.push({ ref: row.ref, kind: row.kind as Session["kind"], method: row.method, ...(typeof row.device === "string" ? { device: row.device } : {}), createdAt: row.createdAt, lastSeenAt: row.lastSeenAt, expiresAt: row.expiresAt, current: row.current });
  }
  return { sessions, csrf: body.csrf };
}

function alertsOf(body: unknown): { alerts: Alert[]; csrf: string } | undefined {
  if (!isObject(body) || !Array.isArray(body.alerts) || body.alerts.length > ALERTS_MAX || typeof body.csrf !== "string" || !CSRF.test(body.csrf)) return undefined;
  const alerts: Alert[] = [];
  for (const row of body.alerts as unknown[]) {
    if (!isObject(row) || typeof row.id !== "string" || !ALERT_ID.test(row.id) || (row.kind !== "added" && row.kind !== "removed") || typeof row.method !== "string" || !METHOD_WORD.test(row.method)
      || (row.by !== "self" && row.by !== "admin") || !instant(row.at) || !instant(row.expiresAt)) return undefined;
    alerts.push({ id: row.id, kind: row.kind, method: row.method, by: row.by, at: row.at, expiresAt: row.expiresAt });
  }
  return { alerts, csrf: body.csrf };
}

export interface AccountSecurityDeps {
  client: CodeClient;
  store: SessionStore;
  log: (event: Record<string, unknown>) => void;
  /** The Set-Cookie value that expires Cloud's own session cookie (handler.ts). */
  expiredCookie: string;
}

function refusalOf(error: CodeError): ConnectAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  const { message } = codeRefusal(error.body);
  if (error.status === 401) return connectRefusal(401, "AUTH_REQUIRED", SECURITY_WORDS.signedOut);
  if (error.status === 403) {
    if (message === SECURITY_WORDS.otherSignIn) return connectRefusal(403, "FORBIDDEN", SECURITY_WORDS.otherSignIn);
    if (message === SECURITY_WORDS.codeCsrf) return connectRefusal(403, "CSRF_INVALID", SECURITY_WORDS.codeCsrf);
    if (message === SECURITY_WORDS.webOnly) return connectRefusal(403, "FORBIDDEN", SECURITY_WORDS.webOnly);
    return connectRefusal(403, "FORBIDDEN", SECURITY_WORDS.webOnly);
  }
  if (error.status === 400) return connectRefusal(400, "CONFIG_INVALID", SECURITY_WORDS.invalid);
  if (error.status === 404) {
    // Code's own "not found" (a session or alert that is not this person's, spent or expired, all the same words); any other 404 is a Code without these routes.
    if (message === SECURITY_WORDS.notFound) return connectRefusal(404, "NOT_FOUND", SECURITY_WORDS.notFound);
    return connectRefusal(501, "NOT_ON_CODE_YET", SECURITY_WORDS.notOnCode);
  }
  if (error.status === 405 || error.status === 501) return connectRefusal(501, "NOT_ON_CODE_YET", SECURITY_WORDS.notOnCode);
  return connectRefusal(503, "RUNTIME_UNAVAILABLE", SECURITY_WORDS.unavailable);
}

export function createAccountSecurity(deps: AccountSecurityDeps) {
  const unreadable = (session: CodeSession, what: string) => {
    deps.log({ event: "cloud.account_security_unreadable", what, developerId: session.access.developerId });
    return connectRefusal(503, "RUNTIME_UNAVAILABLE", SECURITY_WORDS.unavailable);
  };
  const noBody = (body: unknown) => body === undefined || (isObject(body) && Object.keys(body).length === 0);

  async function ask(session: CodeSession, path: string, init: { method: string; body?: unknown; headers?: Record<string, string> }): Promise<{ ok: true; answer: unknown } | { ok: false; refusal: ConnectAnswer }> {
    try {
      return { ok: true, answer: await deps.client.json<unknown>(session, path, init) };
    } catch (error) {
      if (!(error instanceof CodeError)) throw error;
      return { ok: false, refusal: refusalOf(error) };
    }
  }

  /** Code's own CSRF value for this session, read fresh from the list the write belongs to. */
  async function csrfFrom(session: CodeSession, read: "sessions" | "alerts"): Promise<{ ok: true; csrf: string } | { ok: false; refusal: ConnectAnswer }> {
    const asked = await ask(session, read === "sessions" ? `${CODE}/sessions` : `${CODE}/sign-in-alerts`, { method: "GET" });
    if (!asked.ok) return asked;
    const parsed = read === "sessions" ? sessionsOf(asked.answer) : alertsOf(asked.answer);
    return parsed === undefined ? { ok: false, refusal: unreadable(session, "csrf") } : { ok: true, csrf: parsed.csrf };
  }

  /** A write as the person: Code's CSRF value read first, then the call carrying it. */
  async function write(session: CodeSession, read: "sessions" | "alerts", method: string, path: string): Promise<{ ok: true; answer: unknown } | { ok: false; refusal: ConnectAnswer }> {
    const csrf = await csrfFrom(session, read);
    if (!csrf.ok) return csrf;
    return ask(session, path, { method, body: {}, headers: { "x-rovara-csrf": csrf.csrf } });
  }

  /** Code ended this very sign-in: Cloud keeps no record of it and the browser drops its cookie. */
  async function endedHere(session: CodeSession, sessionCookie: string) {
    await deps.store.delete(sessionCookie);
    deps.client.forgetAccess(session);
    return deps.expiredCookie;
  }

  const routes = {
    async listSessions(session: CodeSession): Promise<ConnectAnswer> {
      const asked = await ask(session, `${CODE}/sessions`, { method: "GET" });
      if (!asked.ok) return asked.refusal;
      const parsed = sessionsOf(asked.answer);
      if (parsed === undefined) return unreadable(session, "sessions");
      return { status: 200, body: { sessions: parsed.sessions } };
    },

    async endOne(session: CodeSession, sessionCookie: string, ref: string, body: unknown): Promise<ConnectAnswer> {
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", SECURITY_WORDS.invalid);
      // A handle that is not one names no session of anyone: the same answer as another person's, and Code is not asked.
      if (!REF.test(ref)) return connectRefusal(404, "NOT_FOUND", SECURITY_WORDS.notFound);
      const done = await write(session, "sessions", "DELETE", `${CODE}/sessions/${ref}`);
      if (!done.ok) return done.refusal;
      if (!isObject(done.answer) || done.answer.revoked !== true || typeof done.answer.current !== "boolean") return unreadable(session, "end_one");
      deps.log({ event: "cloud.session_ended", developerId: session.access.developerId, current: done.answer.current });
      return { status: 200, body: { revoked: true, current: done.answer.current }, ...(done.answer.current ? { setCookie: await endedHere(session, sessionCookie) } : {}) };
    },

    async endOthers(session: CodeSession, body: unknown): Promise<ConnectAnswer> {
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", SECURITY_WORDS.invalid);
      const done = await write(session, "sessions", "POST", `${CODE}/sessions/revoke-others`);
      if (!done.ok) return done.refusal;
      if (!isObject(done.answer) || done.answer.revoked !== true) return unreadable(session, "revoke_others");
      deps.log({ event: "cloud.sessions_ended_others", developerId: session.access.developerId });
      return { status: 200, body: { revoked: true } };
    },

    async endAll(session: CodeSession, sessionCookie: string, body: unknown): Promise<ConnectAnswer> {
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", SECURITY_WORDS.invalid);
      const done = await write(session, "sessions", "POST", `${CODE}/sessions/revoke-all`);
      if (!done.ok) return done.refusal;
      if (!isObject(done.answer) || done.answer.revoked !== true) return unreadable(session, "revoke_all");
      deps.log({ event: "cloud.sessions_ended_all", developerId: session.access.developerId });
      return { status: 200, body: { revoked: true }, setCookie: await endedHere(session, sessionCookie) };
    },

    async listAlerts(session: CodeSession): Promise<ConnectAnswer> {
      const asked = await ask(session, `${CODE}/sign-in-alerts`, { method: "GET" });
      if (!asked.ok) return asked.refusal;
      const parsed = alertsOf(asked.answer);
      if (parsed === undefined) return unreadable(session, "alerts");
      return { status: 200, body: { alerts: parsed.alerts } };
    },

    async notMe(session: CodeSession, sessionCookie: string, id: string, body: unknown): Promise<ConnectAnswer> {
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", SECURITY_WORDS.invalid);
      if (!ALERT_ID.test(id)) return connectRefusal(404, "NOT_FOUND", SECURITY_WORDS.notFound);
      const done = await write(session, "alerts", "POST", `${CODE}/sign-in-alerts/${id}/not-me`);
      if (!done.ok) return done.refusal;
      const removed = isObject(done.answer) ? done.answer.removed : undefined;
      if (!isObject(done.answer) || done.answer.signedOut !== true || (removed !== undefined && (typeof removed !== "string" || !METHOD_WORD.test(removed)))) return unreadable(session, "not_me");
      deps.log({ event: "cloud.sign_in_alert_not_me", developerId: session.access.developerId });
      // Code signed the person out everywhere, this sign-in too.
      return { status: 200, body: { signedOut: true, ...(typeof removed === "string" ? { removed } : {}) }, setCookie: await endedHere(session, sessionCookie) };
    },

    async dismiss(session: CodeSession, id: string, body: unknown): Promise<ConnectAnswer> {
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", SECURITY_WORDS.invalid);
      if (!ALERT_ID.test(id)) return connectRefusal(404, "NOT_FOUND", SECURITY_WORDS.notFound);
      const done = await write(session, "alerts", "POST", `${CODE}/sign-in-alerts/${id}/dismiss`);
      if (!done.ok) return done.refusal;
      if (!isObject(done.answer) || done.answer.dismissed !== true) return unreadable(session, "dismiss");
      deps.log({ event: "cloud.sign_in_alert_dismissed", developerId: session.access.developerId });
      return { status: 200, body: { dismissed: true } };
    },
  };

  return {
    /** The app routes this module answers (paths after /v1/web), or undefined. */
    route(method: string, apiPath: string): ((session: CodeSession, sessionCookie: string, body: unknown) => Promise<ConnectAnswer>) | undefined {
      if (method === "GET" && apiPath === "/me/sessions") return (session) => routes.listSessions(session);
      if (method === "POST" && apiPath === "/me/sessions/revoke-others") return (session, _id, body) => routes.endOthers(session, body);
      if (method === "POST" && apiPath === "/me/sessions/revoke-all") return (session, id, body) => routes.endAll(session, id, body);
      const one = /^\/me\/sessions\/([^/]{1,64})$/u.exec(apiPath);
      if (method === "DELETE" && one !== null) return (session, id, body) => routes.endOne(session, id, one[1]!, body);
      if (method === "GET" && apiPath === "/me/sign-in-alerts") return (session) => routes.listAlerts(session);
      const alert = /^\/me\/sign-in-alerts\/([^/]{1,64})\/(not-me|dismiss)$/u.exec(apiPath);
      if (method === "POST" && alert !== null) return alert[2] === "not-me" ? (session, id, body) => routes.notMe(session, id, alert[1]!, body) : (session, _id, body) => routes.dismiss(session, alert[1]!, body);
      return undefined;
    },
  };
}

export type AccountSecurity = ReturnType<typeof createAccountSecurity>;
