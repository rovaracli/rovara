// "Connect your Linear account" on a person's own Account page, Cloud's half, and the company admin's list of who linked. A signed-in person links the Linear account that is theirs to THEMSELVES,
// so a ticket that account labels `rovara` or assigns to Rovara can start work as them (without a link such a ticket just waits). Rovara Code owns every rule (the person, the company, the
// single-use state, what Linear proved, first link wins, one account per person, the workspace the company is connected to); Cloud carries the browser through Linear and shows Code's answers in
// its own fixed words. Cloud stores nothing about the link. The routes are Code's linear-account-link-routes.ts, passed through as the person, with this web app's own sign-in (Code only
// serves the person's own routes to the web app's own client).
//
//   GET    /v1/app/me/linear                       Code's read as the person: { connected, linked, display?, linkedAt? } (`connected`: the company has a connected Linear workspace)
//   POST   /v1/app/me/linear/link                  Code's start as the person, the cookie binding (the SAME cookie and callback as Connect Linear: the pending row says `flow: "link"`),
//                                                  and Linear's consent address (the person as themselves, scope `read`): { authorizeUrl }
//   GET    /api/connect/linear/callback            where Linear sends the person back (the redirect URL in Code's Linear app secret); linear-connect.ts checks the binding and hands a LINK
//                                                  return to `finish`, which spends the state and the code at Code's claim as the person
//   DELETE /v1/app/me/linear                       Code's unlink as the person
//   GET    /v1/app/company/linear/people           company owner or admin: who linked (Code decides who may ask)
//   DELETE /v1/app/company/linear/people/{person}  company owner or admin: remove one member's link
//
// Rules: the browser names nothing (no person, no company, no account, no state, no code): Code reads the person and company from the sign-in, and the account is Linear's own answer for the
// code. The state is bound to this browser (cookie) and this sign-in (hash) and is taken once whatever happens next; the browser never sees the state or the code after Linear sends it
// back. Code's words never pass through: a Code sentence is shown only as one of Cloud's own fixed ones, chosen by status and code. The landing URL carries one fixed word
// (`?linear_link=<word>`); no query value is echoed into a page, a URL or a log.
import { isCodeOutcomeUnknown, CodeError, SignInEnded, type CodeClient } from "./code-client.js";
import { CONNECT_SECRET, askAsBound, codeRefusal, connectRefusal, createConnectFlow, displayName, isObject, type ConnectAnswer } from "./connect-flow.js";
import { LINEAR_WORDS } from "./linear-connect.js";
import type { CodeSession, SessionStore } from "./sessions.js";

/** Where a return of the person's own Linear link lands: the Account page. */
export const LINEAR_LINK_LANDING = "/app/account";
/** The one word the landing carries. */
export const LINEAR_LINK_OUTCOMES = ["linked", "cancelled", "start_again", "taken", "exists", "other_workspace", "not_connected", "not_set_up", "not_available", "unavailable"] as const;
export type LinearLinkOutcome = (typeof LINEAR_LINK_OUTCOMES)[number];
const CODE_ME = "/v1/dev/me/tracker-accounts/linear";
const CODE_PEOPLE = "/v1/dev/company/linear/people";
const PEOPLE_MAX = 500;

/** Code's fixed sentences (Code's linear-account-link-routes.ts), and Cloud's own. Cloud shows only these. */
export const LINEAR_LINK_WORDS = Object.freeze({
  startAgain: "Start again from Rovara.",
  taken: "This Linear account is already linked to another member of your company.",
  exists: "You already have a Linear account linked. Unlink it first.",
  otherWorkspace: "That Linear account is in a different workspace than your company's. Sign in to your company's Linear workspace and try again.",
  notConnected: "Your company hasn't connected Linear yet.",
  needsReconnect: "Your company's Linear connection needs reconnecting. A company owner or admin can do that in Company settings, Connections.",
  notSetUp: "Linking your Linear account isn't set up on this Rovara yet. Ask the Rovara team.",
  notAvailable: "Linking your Linear account isn't available yet.",
  unavailable: "Your Linear account could not be linked just now. Start again from Rovara.",
  readUnavailable: "Your Linear link could not be read just now; try again.",
  unlinkUnavailable: "Your Linear account could not be unlinked just now; try again.",
  webOnly: "Linking your Linear account is done in the Rovara web app.",
  noDetails: "Linking your Linear account takes no details.",
  signedOut: "Sign in to continue.",
  adminOnly: "Only a company owner or admin can see or remove Linear links.",
  peopleUnavailable: "The company's Linear links could not be read just now; try again.",
  removeUnavailable: "That Linear link could not be removed just now; try again.",
  personNotFound: "That person isn't in this company's list.",
});

/** Code's own sentences that Cloud matches against (never passes on). */
const CODE_WORDS = Object.freeze({
  notSetUp: "Connecting your Linear account isn't set up on this Rovara yet. Ask the Rovara team.",
  webOnly: "Connecting your Linear account is done in the Rovara web app.",
});
const PERSON_ID = /^[a-f0-9]{64}$/u;
const LINEAR_CLIENT_ID = /^[A-Za-z0-9]{1,64}$/u;
const CHALLENGE = CONNECT_SECRET;
const AUTHORIZE_KEYS = ["actor", "client_id", "code_challenge", "code_challenge_method", "prompt", "redirect_uri", "response_type", "scope", "state"];
const NO_CODE_YET = (status: number) => status === 404 || status === 405 || status === 501;
const LINEAR_CODE = /^[A-Za-z0-9._~-]{1,512}$/u;

export interface LinearLinkDeps {
  client: CodeClient;
  store: SessionStore;
  now: () => Date;
  log: (event: Record<string, unknown>) => void;
  secureCookies: boolean;
  /** The app's own origin: Linear must send the person back to `<origin>/api/connect/linear/callback` (the company's connection's own callback). */
  redirectUri: string;
}

const validInstant = (value: unknown): value is string => typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));

/** Linear's consent address from Code, checked: the person as themselves (`actor=user`), scope `read`, PKCE S256, exactly Code's state and this Cloud's callback. Undefined when anything does not read. */
function linkAnswer(body: unknown, redirectUri: string): { state: string; authorizeUrl: string; expiresAt: string } | undefined {
  if (!isObject(body)) return undefined;
  const { state, authorizeUrl, expiresAt } = body;
  if (typeof state !== "string" || !CONNECT_SECRET.test(state) || typeof authorizeUrl !== "string" || authorizeUrl.length > 2048 || !validInstant(expiresAt)) return undefined;
  try {
    const url = new URL(authorizeUrl);
    if (url.origin !== "https://linear.app" || url.pathname !== "/oauth/authorize" || url.username !== "" || url.password !== "" || url.hash !== "") return undefined;
    const q = url.searchParams;
    if ([...q.keys()].sort().join(",") !== AUTHORIZE_KEYS.join(",")) return undefined;
    if (q.get("state") !== state || q.get("redirect_uri") !== redirectUri || q.get("response_type") !== "code" || q.get("actor") !== "user" || q.get("scope") !== "read" || q.get("prompt") !== "consent"
      || q.get("code_challenge_method") !== "S256" || !CHALLENGE.test(q.get("code_challenge")!) || !LINEAR_CLIENT_ID.test(q.get("client_id")!)) return undefined;
    const clean = new URL("https://linear.app/oauth/authorize");
    for (const key of AUTHORIZE_KEYS) clean.searchParams.set(key, q.get(key)!);
    return { state, authorizeUrl: clean.toString(), expiresAt };
  } catch {
    return undefined;
  }
}

export function createLinearLink(deps: LinearLinkDeps) {
  const flow = createConnectFlow({ provider: "linear", store: deps.store, now: deps.now, secureCookies: deps.secureCookies });
  const landing = (word: LinearLinkOutcome) => `${LINEAR_LINK_LANDING}?linear_link=${word}`;
  const unreadable = (session: CodeSession, what: string, words: string = LINEAR_LINK_WORDS.unavailable) => {
    deps.log({ event: "cloud.linear_link_unreadable", what, developerId: session.access.developerId });
    return connectRefusal(503, "RUNTIME_UNAVAILABLE", words);
  };

  type Operation = "read" | "start" | "unlink" | "people" | "remove";
  /** Code's refusal in Cloud's fixed words, by status and code. */
  function refusalOf(error: CodeError, operation: Operation): ConnectAnswer {
    if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
    const { code, message } = codeRefusal(error.body);
    if (error.status === 401) return connectRefusal(401, "AUTH_REQUIRED", LINEAR_LINK_WORDS.signedOut);
    if (operation === "people" || operation === "remove") {
      if (error.status === 403) return connectRefusal(403, "FORBIDDEN", LINEAR_LINK_WORDS.adminOnly);
      if (error.status === 404 && operation === "remove" && message === "not found" && code === "NOT_FOUND") return connectRefusal(404, "NOT_FOUND", LINEAR_LINK_WORDS.personNotFound);
      if (NO_CODE_YET(error.status)) return connectRefusal(501, "NOT_ON_CODE_YET", LINEAR_LINK_WORDS.notAvailable);
      return connectRefusal(503, "RUNTIME_UNAVAILABLE", operation === "people" ? LINEAR_LINK_WORDS.peopleUnavailable : LINEAR_LINK_WORDS.removeUnavailable);
    }
    if (error.status === 403) return connectRefusal(403, "FORBIDDEN", message === CODE_WORDS.webOnly ? LINEAR_LINK_WORDS.webOnly : LINEAR_LINK_WORDS.startAgain);
    if (error.status === 409 && code === "LINEAR_NOT_CONNECTED") return connectRefusal(409, "LINEAR_NOT_CONNECTED", message === LINEAR_WORDS.needsReconnect ? LINEAR_LINK_WORDS.needsReconnect : LINEAR_LINK_WORDS.notConnected);
    if (NO_CODE_YET(error.status)) return connectRefusal(501, "NOT_ON_CODE_YET", LINEAR_LINK_WORDS.notAvailable);
    if (error.status === 503 && operation === "start" && message === CODE_WORDS.notSetUp) return connectRefusal(503, "RUNTIME_UNAVAILABLE", LINEAR_LINK_WORDS.notSetUp);
    return connectRefusal(503, "RUNTIME_UNAVAILABLE", operation === "read" ? LINEAR_LINK_WORDS.readUnavailable : operation === "unlink" ? LINEAR_LINK_WORDS.unlinkUnavailable : LINEAR_LINK_WORDS.unavailable);
  }

  async function ask(session: CodeSession, operation: Operation, init: { method: string; body?: unknown }, path: string): Promise<{ ok: true; answer: unknown } | { ok: false; refusal: ConnectAnswer }> {
    try {
      return { ok: true, answer: await deps.client.json<unknown>(session, path, init) };
    } catch (error) {
      if (!(error instanceof CodeError)) throw error;
      return { ok: false, refusal: refusalOf(error, operation) };
    }
  }
  const noBody = (body: unknown) => body === undefined || (isObject(body) && Object.keys(body).length === 0);

  const routes = {
    /** GET /v1/app/me/linear */
    async read(session: CodeSession): Promise<ConnectAnswer> {
      const asked = await ask(session, "read", { method: "GET" }, CODE_ME);
      if (!asked.ok) return asked.refusal;
      const a = asked.answer;
      if (!isObject(a) || typeof a.connected !== "boolean" || typeof a.linked !== "boolean") return unreadable(session, "read", LINEAR_LINK_WORDS.readUnavailable);
      if (!a.linked) return { status: 200, body: { connected: a.connected, linked: false } };
      const display = displayName(a.display);
      if (display === undefined) return unreadable(session, "read", LINEAR_LINK_WORDS.readUnavailable);
      return { status: 200, body: { connected: a.connected, linked: true, display, ...(validInstant(a.linkedAt) ? { linkedAt: a.linkedAt } : {}) } };
    },

    /** POST /v1/app/me/linear/link: Code's start as the person, the cookie binding for the link flow, and Linear's consent address. */
    async start(session: CodeSession, sessionCookie: string, body: unknown): Promise<ConnectAnswer> {
      // The browser sends nothing: no company, no person, no account, no return address.
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", LINEAR_LINK_WORDS.noDetails);
      const asked = await ask(session, "start", { method: "POST", body: {} }, `${CODE_ME}/link`);
      if (!asked.ok) return asked.refusal;
      const checked = linkAnswer(asked.answer, deps.redirectUri);
      if (checked === undefined) return unreadable(session, "start");
      const setCookie = await flow.bind(session, sessionCookie, checked.state, LINEAR_LINK_LANDING, "link");
      deps.log({ event: "cloud.linear_link_started", developerId: session.access.developerId });
      return { status: 200, body: { authorizeUrl: checked.authorizeUrl, expiresAt: checked.expiresAt }, setCookie };
    },

    /** DELETE /v1/app/me/linear */
    async unlink(session: CodeSession, body: unknown): Promise<ConnectAnswer> {
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", LINEAR_LINK_WORDS.noDetails);
      const asked = await ask(session, "unlink", { method: "DELETE" }, CODE_ME);
      if (!asked.ok) return asked.refusal;
      if (!isObject(asked.answer) || typeof asked.answer.unlinked !== "boolean") return unreadable(session, "unlink", LINEAR_LINK_WORDS.unlinkUnavailable);
      deps.log({ event: "cloud.linear_unlinked", developerId: session.access.developerId });
      return { status: 200, body: { unlinked: asked.answer.unlinked } };
    },

    /** GET /v1/app/company/linear/people: Code checks the person is a company owner or admin. */
    async people(session: CodeSession): Promise<ConnectAnswer> {
      const asked = await ask(session, "people", { method: "GET" }, CODE_PEOPLE);
      if (!asked.ok) return asked.refusal;
      const a = asked.answer;
      if (!isObject(a) || typeof a.connected !== "boolean" || !Array.isArray(a.people) || a.people.length > PEOPLE_MAX) return unreadable(session, "people", LINEAR_LINK_WORDS.peopleUnavailable);
      const people = [];
      for (const row of a.people as unknown[]) {
        const display = isObject(row) ? displayName(row.display) : undefined;
        if (!isObject(row) || typeof row.personId !== "string" || !PERSON_ID.test(row.personId) || display === undefined || !validInstant(row.linkedAt)) return unreadable(session, "people", LINEAR_LINK_WORDS.peopleUnavailable);
        const name = displayName(row.name);
        people.push({ personId: row.personId, ...(name === undefined ? {} : { name }), display, linkedAt: row.linkedAt });
      }
      return { status: 200, body: { connected: a.connected, people } };
    },

    /** DELETE /v1/app/company/linear/people/{person}: Code checks the person is a company owner or admin, removes the link and writes an audit row naming them. */
    async remove(session: CodeSession, person: string, body: unknown): Promise<ConnectAnswer> {
      if (!PERSON_ID.test(person)) return connectRefusal(404, "NOT_FOUND", LINEAR_LINK_WORDS.personNotFound);
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", LINEAR_LINK_WORDS.noDetails);
      const asked = await ask(session, "remove", { method: "DELETE" }, `${CODE_PEOPLE}/${person}`);
      if (!asked.ok) return asked.refusal;
      if (!isObject(asked.answer) || typeof asked.answer.unlinked !== "boolean") return unreadable(session, "remove", LINEAR_LINK_WORDS.removeUnavailable);
      deps.log({ event: "cloud.linear_link_removed_by_admin", developerId: session.access.developerId });
      return { status: 200, body: { unlinked: asked.answer.unlinked } };
    },
  };

  return {
    /** The landing of a refusal before the claim (the binding, the sign-in or the state did not check): the Account page says "Start again". */
    refusedLanding: (reason: string, developerId?: string): { location: string } => {
      deps.log({ event: "cloud.linear_link_refused", reason, ...(developerId === undefined ? {} : { developerId }) });
      return { location: landing("start_again") };
    },

    /**
     * Linear's return of a LINK flow (linear-connect.ts has already taken the cookie binding once, checked it is fresh, this sign-in's and this person's, and that the state's hash matches).
     * Code's claim is asked as the person, with the state and the code only; where the person lands is always the Account page with one fixed word.
     */
    async finish(bound: { session: CodeSession; sessionCookie: string; state: string }, query: { code: string | undefined | null; error: string | undefined | null }): Promise<{ location: string }> {
      const { session } = bound;
      const refuse = (reason: string, word: LinearLinkOutcome = "start_again") => {
        deps.log({ event: "cloud.linear_link_refused", reason, developerId: session.access.developerId });
        return { location: landing(word) };
      };
      // Exactly one of `code` and `error`, each once. Linear's `error=access_denied` is the person pressing Cancel; asks Code nothing.
      if (query.code === null || query.error === null || (query.code === undefined) === (query.error === undefined)) return refuse("query");
      if (query.error !== undefined) return query.error === "access_denied" ? refuse("cancelled", "cancelled") : refuse("query");
      if (query.code === undefined || !LINEAR_CODE.test(query.code)) return refuse("query");
      try {
        const done = await askAsBound(deps.client, deps.store, bound, `${CODE_ME}/link/claim`, { state: bound.state, code: query.code });
        const current = done.session;
        const a = done.answer;
        const account = isObject(a) && isObject(a.account) ? displayName(a.account.display) : undefined;
        if (!isObject(a) || a.status !== "linked" || typeof a.alreadyLinked !== "boolean" || account === undefined) return refuse("claim_unreadable", "unavailable");
        if (current.changed === true) {
          delete current.changed;
          await deps.store.save(bound.sessionCookie, current);
        }
        deps.log({ event: "cloud.linear_linked", developerId: session.access.developerId, alreadyLinked: a.alreadyLinked });
        return { location: landing("linked") };
      } catch (error) {
        if (error instanceof SignInEnded) {
          await deps.store.delete(bound.sessionCookie);
          return refuse("signed_out");
        }
        if (isCodeOutcomeUnknown(error)) throw error;
        if (!(error instanceof CodeError)) throw error;
        const { code, message } = codeRefusal(error.body);
        deps.log({ event: "cloud.linear_link_claim_refused", developerId: session.access.developerId, status: error.status });
        if (error.status === 403) return { location: landing("start_again") };
        if (error.status === 409) {
          const word: LinearLinkOutcome = code === "EXTERNAL_ACCOUNT_LINK_EXISTS" ? "exists" : code === "EXTERNAL_ACCOUNT_TAKEN" ? "taken" : code === "EXTERNAL_ACCOUNT_OTHER_WORKSPACE" ? "other_workspace"
            : code === "LINEAR_NOT_CONNECTED" ? "not_connected" : "unavailable";
          return { location: landing(word) };
        }
        if (NO_CODE_YET(error.status)) return { location: landing("not_available") };
        if (error.status === 503 && message === CODE_WORDS.notSetUp) return { location: landing("not_set_up") };
        return { location: landing("unavailable") };
      }
    },

    /** The app routes this module answers (paths after /v1/web), or undefined. */
    route(method: string, apiPath: string): ((session: CodeSession, sessionCookie: string, body: unknown) => Promise<ConnectAnswer>) | undefined {
      if (apiPath === "/me/linear" && method === "GET") return (session) => routes.read(session);
      if (apiPath === "/me/linear" && method === "DELETE") return (session, _id, body) => routes.unlink(session, body);
      if (apiPath === "/me/linear/link" && method === "POST") return (session, id, body) => routes.start(session, id, body);
      if (apiPath === "/company/linear/people" && method === "GET") return (session) => routes.people(session);
      const person = /^\/company\/linear\/people\/([^/]{1,200})$/u.exec(apiPath)?.[1];
      if (person !== undefined && method === "DELETE") return (session, _id, body) => routes.remove(session, person, body);
      return undefined;
    },
  };
}

export type LinearLink = ReturnType<typeof createLinearLink>;
