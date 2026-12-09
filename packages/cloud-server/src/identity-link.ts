// AUTH-IDENTITY (design 1209, S4 "Is this you?"), Cloud's half. A person signs in with one method and has no company; Rovara Code may find that their verified email belongs to an
// existing person who signs in another way, and offers to connect the two. Code owns every rule (the match, the proof, the single-use link, the adoption); Cloud carries the browser
// through the provider and back, and shows only method names (never a company, a person, a role or an email).
//
//   GET  /v1/app/me/identity-link             Code's status as the person: { state: none|offered|started|proved|declined, offer?: { signedInWith, existingMethods[] } }
//   POST /v1/app/me/identity-link/start {method}   Cloud's server makes the PKCE verifier and the state, asks Code to start, keeps the pending proof for THIS browser's sign-in,
//                                             and answers { authorizeUrl } (the provider's page; the browser never sees verifier, state or link id)
//   GET  <the registered sign-in callback>    the provider's return through Code, carrying `state` and `link_id` + `link_code` (or `link_error`): an identity-link return, never a sign-in
//   POST /v1/app/me/identity-link/decline {}  "No, keep these separate"
//
// Rules (the review reads these first):
//   - The return is answered on the server and never shown to a page: the request that carries `link_code` is consumed here and answered with a redirect to a clean address, so the code is
//     never in the browser's address bar, history or a page's script. (The page still strips `link_*` and `state` from its own address at once, in case anything ever lands there.)
//   - The pending proof is keyed by a hash of THIS sign-in's cookie, so only the browser that started it can finish it. It is taken (deleted) before anything else is checked, so it works
//     once whatever happens next. `state` must equal the stored one (constant time) and `link_id` must equal Code's; the code is used only after both.
//   - `link_error` never reaches Code's finish. Code's words never pass through: every refusal is one of Cloud's fixed sentences.
//   - After a finish Code has ended the person's company-less session: Cloud drops its record and cookie, and the page says "sign in again" (the person then lands in their company).
//   - Every write reaches here only after the handler's own session CSRF check (x-rovara-csrf), as every other write.
import { createHash, randomBytes } from "node:crypto";
import { isCodeOutcomeUnknown, CodeError, SignInEnded, type CodeClient } from "./code-client.js";
import { isObject, oneValue, sameDigest, sha256, connectRefusal, type ConnectAnswer } from "./connect-flow.js";
import { isLinkMethod, providerUrl, type LinkMethod } from "./sign-in-links.js";
import { sessionKey, type CodeSession, type SessionStore } from "./sessions.js";

/** How long a started proof may take (Code keeps it for ten minutes as well). */
export const IDENTITY_LINK_TTL_MS = 10 * 60_000;
/** Where a return lands: the link-offer page, with one fixed word. */
export const IDENTITY_LINK_LANDING = "/app/link-account";
export const IDENTITY_LINK_FAILURES = ["cancelled", "refused", "failed", "unknown"] as const;
export type IdentityLinkFailure = (typeof IDENTITY_LINK_FAILURES)[number];
/** The states Code reports. */
export const IDENTITY_LINK_STATES = ["none", "offered", "started", "proved", "declined"] as const;

const CODE_PATH = "/v1/dev/me/identity-link";
/** The returned `state` of an identity-link return starts with this, so the callback can tell it from a connected sign-in's (never trusted for anything else). */
export const IDENTITY_STATE_PREFIX = "il_";

/** Cloud's fixed sentences, and the ones Code answers with (matched, never passed on). */
export const IDENTITY_LINK_WORDS = Object.freeze({
  refused: "That sign-in can't be connected to an account.",
  signedOut: "Sign in to continue.",
  notOnCode: "Connecting a sign-in to an existing account isn't available yet.",
  unavailable: "Connecting sign-ins could not be reached just now. Try again in a moment.",
  invalid: "That can't be done here.",
});

/** A started proof kept for the browser's sign-in (inside PendingSignIn): hashes and ids, plus the verifier (sealed where the store seals). */
export interface IdentityLinkPending {
  method: LinkMethod;
  developerId: string;
  /** sha256 of the state the browser's return must carry. */
  stateHash: string;
  /** Code's id of the started link: the return's `link_id` must equal it. */
  linkId: string;
}

const STATE = /^il_[A-Za-z0-9_-]{16,125}$/u;
const LINK_ID = /^idl_[A-Za-z0-9_-]{43}$/u;
const LINK_CODE = /^idc_[A-Za-z0-9_-]{43}$/u;
const METHOD_WORD = /^[a-z][a-z0-9_-]{0,31}$/u;
const METHODS_MAX = 5;

/** The pending proof's key: derived from this sign-in's cookie, so only the same browser sign-in finds it. */
export const identityLinkPendingKey = (sessionCookie: string) => `idlink.${sha256(`rovara-identity-link:${sessionKey(sessionCookie)}`)}`;

export interface IdentityLinkDeps {
  client: CodeClient;
  store: SessionStore;
  now: () => Date;
  log: (event: Record<string, unknown>) => void;
  /** The Set-Cookie value that expires Cloud's own session cookie (handler.ts). */
  expiredCookie: string;
}

/** Code's status, rebuilt field by field: undefined when anything does not read. Method names only. */
function statusOf(body: unknown): { state: (typeof IDENTITY_LINK_STATES)[number]; offer?: { signedInWith: string; existingMethods: string[] } } | undefined {
  if (!isObject(body) || typeof body.state !== "string" || !(IDENTITY_LINK_STATES as readonly string[]).includes(body.state)) return undefined;
  const state = body.state as (typeof IDENTITY_LINK_STATES)[number];
  if (body.offer === undefined) return { state };
  const offer = body.offer;
  if (!isObject(offer) || typeof offer.signedInWith !== "string" || !METHOD_WORD.test(offer.signedInWith) || !Array.isArray(offer.existingMethods) || offer.existingMethods.length > METHODS_MAX) return undefined;
  const existing: string[] = [];
  for (const method of offer.existingMethods as unknown[]) {
    if (typeof method !== "string" || !METHOD_WORD.test(method)) return undefined;
    existing.push(method);
  }
  return { state, offer: { signedInWith: offer.signedInWith, existingMethods: existing } };
}

function refusalOf(error: CodeError): ConnectAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (error.status === 401) return connectRefusal(401, "AUTH_REQUIRED", IDENTITY_LINK_WORDS.signedOut);
  if (error.status === 403) return connectRefusal(403, "FORBIDDEN", IDENTITY_LINK_WORDS.refused);
  if (error.status === 400) return connectRefusal(400, "CONFIG_INVALID", IDENTITY_LINK_WORDS.invalid);
  if (error.status === 404 || error.status === 405 || error.status === 501) return connectRefusal(501, "NOT_ON_CODE_YET", IDENTITY_LINK_WORDS.notOnCode);
  return connectRefusal(503, "RUNTIME_UNAVAILABLE", IDENTITY_LINK_WORDS.unavailable);
}

export function createIdentityLink(deps: IdentityLinkDeps) {
  const nowMs = () => deps.now().getTime();
  const unreadable = (session: CodeSession, what: string) => {
    deps.log({ event: "cloud.identity_link_unreadable", what, developerId: session.access.developerId });
    return connectRefusal(503, "RUNTIME_UNAVAILABLE", IDENTITY_LINK_WORDS.unavailable);
  };
  const landing = (query: string) => `${IDENTITY_LINK_LANDING}?${query}`;

  async function ask(session: CodeSession, path: string, init: { method: string; body?: unknown }): Promise<{ ok: true; answer: unknown } | { ok: false; refusal: ConnectAnswer }> {
    try {
      return { ok: true, answer: await deps.client.json<unknown>(session, path, init) };
    } catch (error) {
      if (!(error instanceof CodeError)) throw error;
      return { ok: false, refusal: refusalOf(error) };
    }
  }

  /** Code ended this company-less session when the link finished: Cloud keeps no record of it and the browser drops its cookie. */
  async function endOwn(session: CodeSession, sessionCookie: string) {
    await deps.store.delete(sessionCookie);
    deps.client.forgetAccess(session);
  }

  const routes = {
    /** GET /v1/app/me/identity-link */
    async status(session: CodeSession): Promise<ConnectAnswer> {
      const asked = await ask(session, CODE_PATH, { method: "GET" });
      if (!asked.ok) return asked.refusal;
      const read = statusOf(asked.answer);
      if (read === undefined) return unreadable(session, "status");
      return { status: 200, body: read };
    },

    /** POST /v1/app/me/identity-link/start { method } */
    async start(session: CodeSession, sessionCookie: string, body: unknown): Promise<ConnectAnswer> {
      if (!isObject(body) || Object.keys(body).length !== 1 || !isLinkMethod(body.method)) return connectRefusal(400, "CONFIG_INVALID", IDENTITY_LINK_WORDS.invalid);
      const method = body.method;
      const verifier = randomBytes(32).toString("base64url");
      const state = `${IDENTITY_STATE_PREFIX}${randomBytes(24).toString("base64url")}`;
      const asked = await ask(session, `${CODE_PATH}/start`, {
        method: "POST",
        body: { method, challenge: createHash("sha256").update(verifier).digest("base64url"), returnTo: deps.client.redirectUri, state },
      });
      if (!asked.ok) return asked.refusal;
      const answer = asked.answer;
      const authorizeUrl = isObject(answer) ? providerUrl(method, answer.authorizeUrl) : undefined;
      const linkId = isObject(answer) && typeof answer.linkId === "string" && LINK_ID.test(answer.linkId) ? answer.linkId : undefined;
      if (authorizeUrl === undefined || linkId === undefined) return unreadable(session, "start");
      await deps.store.putPending(identityLinkPendingKey(sessionCookie), {
        verifier, returnTo: IDENTITY_LINK_LANDING, at: nowMs(), identityLink: { method, developerId: session.access.developerId, stateHash: sha256(state), linkId },
      });
      deps.log({ event: "cloud.identity_link_started", developerId: session.access.developerId, method });
      return { status: 200, body: { authorizeUrl } };
    },

    /** POST /v1/app/me/identity-link/decline {} */
    async decline(session: CodeSession, sessionCookie: string, body: unknown): Promise<ConnectAnswer> {
      if (body !== undefined && !(isObject(body) && Object.keys(body).length === 0)) return connectRefusal(400, "CONFIG_INVALID", IDENTITY_LINK_WORDS.invalid);
      const asked = await ask(session, `${CODE_PATH}/decline`, { method: "POST", body: {} });
      if (!asked.ok) return asked.refusal;
      // A started proof of this browser is void with the offer.
      await deps.store.takePending(identityLinkPendingKey(sessionCookie));
      deps.log({ event: "cloud.identity_link_declined", developerId: session.access.developerId });
      return { status: 200, body: {} };
    },
  };

  return {
    /** True when a callback request is an identity-link return: it carries a `link_*` word and a `state` of our own prefix. Never read as a sign-in. */
    isReturn(query: URLSearchParams): boolean {
      const hasLink = query.has("link_id") || query.has("link_code") || query.has("link_error");
      const states = query.getAll("state");
      return hasLink && states.length >= 1 && states.every((state) => state.startsWith(IDENTITY_STATE_PREFIX));
    },

    /**
     * The provider's return through Code. Where it lands is always the link-offer page with one fixed word. Code's finish is asked only when: this browser's sign-in has a pending proof
     * (taken now, so it is used once whatever happens next), it is fresh and the same person's, the return's `state` and `link_id` are the stored ones, and the return carries `link_id` +
     * `link_code` and no `link_error`. The code is never in the address the browser lands on.
     */
    async callback(query: URLSearchParams, sessionCookie: string | undefined): Promise<{ location: string; setCookie?: string }> {
      const refuse = (reason: string, word: IdentityLinkFailure = "failed") => {
        deps.log({ event: "cloud.identity_link_refused", reason });
        return { location: landing(`link=${word}`) };
      };
      if (sessionCookie === undefined) return refuse("no_session");
      const kept = await deps.store.takePending(identityLinkPendingKey(sessionCookie));
      const link = kept?.identityLink;
      if (kept === undefined || link === undefined || !isLinkMethod(link.method) || nowMs() - kept.at > IDENTITY_LINK_TTL_MS || nowMs() < kept.at) return refuse("no_pending");
      const session = await deps.store.get(sessionCookie);
      if (session === undefined || session.access.developerId !== link.developerId) return refuse("session");
      const states = query.getAll("state");
      const state = states.length === 1 ? states[0]! : undefined;
      // The state is checked before the code is looked at: a wrong state never gets as far as Code.
      if (state === undefined || !STATE.test(state) || !sameDigest(link.stateHash, sha256(state))) return refuse("state");
      const error = oneValue(query, "link_error"), id = oneValue(query, "link_id"), code = oneValue(query, "link_code");
      if (error === null || id === null || code === null) return refuse("query");
      if (error !== undefined) {
        // A cancelled, refused or failed proof: one fixed word, and Code's finish is never asked.
        if (id !== undefined || code !== undefined) return refuse("query");
        return refuse("link_error", error === "cancelled" || error === "refused" ? error : "failed");
      }
      if (id === undefined || code === undefined || !LINK_ID.test(id) || !LINK_CODE.test(code) || id !== link.linkId) return refuse("link_id");
      const finish = (who: CodeSession) => deps.client.json<unknown>(who, `${CODE_PATH}/finish`, { method: "POST", body: { linkId: id, linkCode: code, verifier: kept.verifier } });
      try {
        let answer: unknown;
        try {
          answer = await finish(session);
        } catch (failure) {
          // Another server refreshed this sign-in first (its refresh token worked once): Code answered 401 before reading anything, so one more try on what the store holds is safe.
          if (!(failure instanceof SignInEnded)) throw failure;
          const stored = await deps.store.get(sessionCookie);
          if (stored === undefined || stored.refreshToken === session.refreshToken || stored.access.developerId !== link.developerId) throw failure;
          answer = await finish(stored);
        }
        if (!isObject(answer) || answer.signInAgain !== true || typeof answer.method !== "string" || !METHOD_WORD.test(answer.method)) return refuse("finish_unreadable");
        deps.log({ event: "cloud.identity_linked", developerId: link.developerId, method: answer.method });
        await endOwn(session, sessionCookie);
        return { location: landing(`linked=${answer.method}`), setCookie: deps.expiredCookie };
      } catch (failure) {
        if (failure instanceof SignInEnded) {
          await deps.store.delete(sessionCookie);
          return refuse("signed_out");
        }
        // Code may have linked and not answered: never a page at an address that carries the code. The person signs in again to find out.
        if (isCodeOutcomeUnknown(failure)) { await endOwn(session, sessionCookie); return { location: landing("link=unknown"), setCookie: deps.expiredCookie }; }
        if (failure instanceof CodeError) return refuse(`code_${String(failure.status)}`, failure.status === 403 ? "refused" : "failed");
        throw failure;
      }
    },

    /** The app routes this module answers (paths after /v1/web), or undefined. */
    route(method: string, apiPath: string): ((session: CodeSession, sessionCookie: string, body: unknown) => Promise<ConnectAnswer>) | undefined {
      if (method === "GET" && apiPath === "/me/identity-link") return (session) => routes.status(session);
      if (method === "POST" && apiPath === "/me/identity-link/start") return (session, id, body) => routes.start(session, id, body);
      if (method === "POST" && apiPath === "/me/identity-link/decline") return (session, id, body) => routes.decline(session, id, body);
      return undefined;
    },
  };
}

export type IdentityLink = ReturnType<typeof createIdentityLink>;
