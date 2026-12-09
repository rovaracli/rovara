// AUTH-JOIN (design 1209 S3 "found for you", S7 "request sent", S14 People: joining; item #23), Cloud's half. Who can join a company, and asking to join. Rovara Code owns every rule
// (the policy, the Slack proof, the request, the limits, the approval); Cloud passes the calls through as the signed-in person and shows only its own fixed words.
//
// A person with no company:
//   GET    /v1/app/join/found                          { companies: [{ companyId, companyName, status, askAgainAt? }] } (empty is an answer)
//   POST   /v1/app/join { companyId }                  { outcome: "requested", request } or { outcome: "joined", companyId, companyName, role: "member" }
//   GET    /v1/app/join/requests                       { requests: [{ companyId, companyName, status, requestedAt, expiresAt, askAgainAt?, adminCount }] }
//   DELETE /v1/app/join/requests/{companyId}           { cancelled: true }
//   POST   /v1/app/join/sign-in-again {}               ends THIS sign-in (it names no company) so the person signs in again and lands in the company they joined
// A company owner or admin:
//   GET    /v1/app/company/join                        { policy, policyIsDefault, discoverable, slackConnected, pendingCount, requests: [{ personId, name, email?, method, signal, requestedAt, expiresAt }] }
//   PUT    /v1/app/company/join/policy { policy?, discoverable? }   the same view
//   POST   /v1/app/company/join/requests/{personId}/approve | decline {}   { decided }
//
// Rules: the browser names no person, no company (beyond the one it is asking to join, which Code checks against the person's own Slack standing) and no role. Cloud checks the caller is a
// company owner or admin (Code's access check, asked now) BEFORE asking Code for the admin routes, so a member's crafted call never reaches Code; Code checks again. Every write has passed
// the handler's own session CSRF check first. A joined person (auto-join) must sign in again so the session names the company: Cloud ends this sign-in in the same answer.
// Code's sentences never pass through except exactly the fixed ones in JOIN_WORDS, matched by value.
import { isCodeOutcomeUnknown, CodeError, type CodeClient } from "./code-client.js";
import { codeRefusal, connectRefusal, displayName, isObject, liveMembership, type ConnectAnswer } from "./connect-flow.js";
import { isCompanyAdmin } from "./company-caller.js";
import type { CodeSession, SessionStore } from "./sessions.js";

export const JOIN_POLICIES = ["invite_only", "request", "auto_join"] as const;
export type JoinPolicy = (typeof JOIN_POLICIES)[number];

/** Code's fixed refusal sentences (packages/code-api/src/company-join.ts JOIN_WORDS), the only Code words Cloud passes on, and Cloud's own. */
export const JOIN_WORDS = Object.freeze({
  notAllowed: "Only a company owner or admin can see or decide who may join.",
  notFound: "We couldn't find that company for you.",
  notFoundRequest: "That request isn't there any more.",
  alreadyInCompany: "You're already in a company. For now a person can be in one company. Ask an admin to remove you before joining another.",
  endedMembership: "Your access to a company was ended by an admin. For now a person can be in one company, so this account can't join another. Ask Rovara to help.",
  tooManyOpen: "You already have 3 requests waiting. Cancel one, or wait for an answer, before you ask again.",
  tooFast: "You're asking too quickly. Try again in a little while.",
  askAgainLater: "You asked this company recently. You can ask again later.",
  invalid: "The request wasn't in the shape Rovara expects.",
  ownRequest: "You can't approve or decline your own request.",
  alreadyDecided: "Someone already answered this request.",
  requesterGone: "This person's Rovara sign-in is no longer active, so they can't be added. The request has been closed.",
  expired: "This request has expired. Ask the person to ask again.",
  noLongerInSlack: "This person is no longer a full member of your Slack workspace, so they can't be added this way. Invite them by email instead.",
  slackUnreachable: "Rovara couldn't check this person's Slack membership just now. Nothing was changed. Try again in a moment.",
  joinOff: "This company isn't taking requests to join right now.",
  unavailable: "Rovara couldn't read or save that just now. Nothing was changed. Try again in a moment.",
  webOnly: "Asking to join is done in the Rovara web app.",
});
const KNOWN = new Set<string>(Object.values(JOIN_WORDS));
export const JOIN_CLOUD_WORDS = Object.freeze({
  signedOut: "Sign in to continue.",
  notOnCode: "Asking to join isn't available on this Rovara yet.",
  noCompany: "You're not in a company yet.",
  forbidden: "That isn't allowed.",
});

const CODE_JOIN = "/v1/dev/join";
const CODE_ADMIN = "/v1/dev/company/join";
const COMPANY_ID = /^org_[0-9a-z]{20}$/u;
const PERSON_ID = /^[a-f0-9]{64}$/u;
const COMPANIES_MAX = 10;
const REQUESTS_MAX = 10;
const ADMIN_REQUESTS_MAX = 100;
const FOUND_STATUS = ["can_request", "can_join", "pending", "wait"] as const;
const OWN_STATUS = ["pending", "approved", "declined", "cancelled", "expired"] as const;
const instant = (value: unknown): value is string => typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));
const optionalInstant = (value: unknown): value is string | undefined => value === undefined || instant(value);

type OwnRequest = { companyId: string; companyName: string; status: (typeof OWN_STATUS)[number]; requestedAt: string; expiresAt: string; askAgainAt?: string; adminCount: number };

function ownRequest(row: unknown): OwnRequest | undefined {
  if (!isObject(row) || typeof row.companyId !== "string" || !COMPANY_ID.test(row.companyId)) return undefined;
  const name = displayName(row.companyName, 80);
  if (name === undefined || !(OWN_STATUS as readonly unknown[]).includes(row.status) || !instant(row.requestedAt) || !instant(row.expiresAt) || !optionalInstant(row.askAgainAt)
    || typeof row.adminCount !== "number" || !Number.isInteger(row.adminCount) || row.adminCount < 0 || row.adminCount > 1000) return undefined;
  return { companyId: row.companyId, companyName: name, status: row.status as OwnRequest["status"], requestedAt: row.requestedAt, expiresAt: row.expiresAt, ...(row.askAgainAt === undefined ? {} : { askAgainAt: row.askAgainAt }), adminCount: row.adminCount };
}

function foundOf(body: unknown): { companies: Array<{ companyId: string; companyName: string; status: (typeof FOUND_STATUS)[number]; askAgainAt?: string }> } | undefined {
  if (!isObject(body) || !Array.isArray(body.companies) || body.companies.length > COMPANIES_MAX) return undefined;
  const companies: Array<{ companyId: string; companyName: string; status: (typeof FOUND_STATUS)[number]; askAgainAt?: string }> = [];
  for (const row of body.companies as unknown[]) {
    if (!isObject(row) || typeof row.companyId !== "string" || !COMPANY_ID.test(row.companyId) || !(FOUND_STATUS as readonly unknown[]).includes(row.status) || !optionalInstant(row.askAgainAt)) return undefined;
    const name = displayName(row.companyName, 80);
    if (name === undefined) return undefined;
    companies.push({ companyId: row.companyId, companyName: name, status: row.status as (typeof FOUND_STATUS)[number], ...(row.askAgainAt === undefined ? {} : { askAgainAt: row.askAgainAt }) });
  }
  return { companies };
}

function requestsOf(body: unknown): { requests: OwnRequest[] } | undefined {
  if (!isObject(body) || !Array.isArray(body.requests) || body.requests.length > REQUESTS_MAX) return undefined;
  const requests: OwnRequest[] = [];
  for (const row of body.requests as unknown[]) {
    const read = ownRequest(row);
    if (read === undefined) return undefined;
    requests.push(read);
  }
  return { requests };
}

type AdminRequest = { personId: string; name: string; email?: string; method: "Slack"; signal: "In your Slack workspace"; requestedAt: string; expiresAt: string };
type AdminView = { policy: JoinPolicy; policyIsDefault: boolean; discoverable: boolean; slackConnected: boolean; pendingCount: number; requests: AdminRequest[] };

function adminViewOf(body: unknown): AdminView | undefined {
  if (!isObject(body) || !(JOIN_POLICIES as readonly unknown[]).includes(body.policy) || typeof body.policyIsDefault !== "boolean" || typeof body.discoverable !== "boolean" || typeof body.slackConnected !== "boolean"
    || typeof body.pendingCount !== "number" || !Number.isInteger(body.pendingCount) || body.pendingCount < 0 || body.pendingCount > 1000 || !Array.isArray(body.requests) || body.requests.length > ADMIN_REQUESTS_MAX) return undefined;
  const requests: AdminRequest[] = [];
  for (const row of body.requests as unknown[]) {
    if (!isObject(row) || typeof row.personId !== "string" || !PERSON_ID.test(row.personId) || row.method !== "Slack" || row.signal !== "In your Slack workspace" || !instant(row.requestedAt) || !instant(row.expiresAt)) return undefined;
    const name = displayName(row.name, 200);
    if (name === undefined) return undefined;
    const email = row.email === undefined ? undefined : typeof row.email === "string" && row.email.length <= 320 && !/[\p{Cc}\p{Cf}\s]/u.test(row.email) ? row.email : null;
    if (email === null) return undefined;
    requests.push({ personId: row.personId, name, ...(email === undefined ? {} : { email }), method: "Slack", signal: "In your Slack workspace", requestedAt: row.requestedAt, expiresAt: row.expiresAt });
  }
  return { policy: body.policy as JoinPolicy, policyIsDefault: body.policyIsDefault, discoverable: body.discoverable, slackConnected: body.slackConnected, pendingCount: body.pendingCount, requests };
}

export interface JoinRequestsDeps {
  client: CodeClient;
  store: SessionStore;
  log: (event: Record<string, unknown>) => void;
  /** The Set-Cookie value that expires Cloud's own session cookie (handler.ts). */
  expiredCookie: string;
}

/** Code's refusal in Cloud's words: a Code sentence only when it is exactly one of the fixed ones above, else words chosen by status. */
function refusalOf(error: CodeError): ConnectAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  const { code, message } = codeRefusal(error.body);
  const known = message !== undefined && KNOWN.has(message) ? message : undefined;
  if (error.status === 401) return connectRefusal(401, "AUTH_REQUIRED", JOIN_CLOUD_WORDS.signedOut);
  if (error.status === 429) return connectRefusal(429, "TOO_MANY_REQUESTS", known ?? JOIN_WORDS.tooFast);
  if (error.status === 403) return connectRefusal(403, "FORBIDDEN", known ?? JOIN_WORDS.notAllowed);
  if (error.status === 409) return connectRefusal(409, code === "ALREADY_IN_ORG" ? "ALREADY_IN_ORG" : "CHANGE_STALE", known ?? (code === "ALREADY_IN_ORG" ? JOIN_WORDS.alreadyInCompany : JOIN_WORDS.alreadyDecided));
  if (error.status === 400) return connectRefusal(400, "CONFIG_INVALID", JOIN_WORDS.invalid);
  if (error.status === 404 && known !== undefined) return connectRefusal(404, "NOT_FOUND", known);
  if (error.status === 404 || error.status === 405 || error.status === 501) return connectRefusal(501, "NOT_ON_CODE_YET", JOIN_CLOUD_WORDS.notOnCode);
  return connectRefusal(503, "RUNTIME_UNAVAILABLE", known ?? JOIN_WORDS.unavailable);
}

export function createJoinRequests(deps: JoinRequestsDeps) {
  const unreadable = (session: CodeSession, what: string) => {
    deps.log({ event: "cloud.join_unreadable", what, developerId: session.access.developerId });
    return connectRefusal(503, "RUNTIME_UNAVAILABLE", JOIN_WORDS.unavailable);
  };
  const noBody = (body: unknown) => body === undefined || (isObject(body) && Object.keys(body).length === 0);

  async function ask(session: CodeSession, path: string, init: { method: string; body?: unknown }): Promise<{ ok: true; answer: unknown } | { ok: false; refusal: ConnectAnswer }> {
    try {
      return { ok: true, answer: await deps.client.json<unknown>(session, path, init) };
    } catch (error) {
      if (!(error instanceof CodeError)) throw error;
      return { ok: false, refusal: refusalOf(error) };
    }
  }

  /** An owner or admin of the person's company right now (Code's access check, asked now); otherwise the refusal, and Code's admin route is never asked. */
  async function adminOnly(session: CodeSession): Promise<ConnectAnswer | undefined> {
    const membership = await liveMembership(deps.client, session);
    if (membership === undefined) return connectRefusal(403, "NO_COMPANY", JOIN_CLOUD_WORDS.noCompany);
    if (!isCompanyAdmin(membership.companyRole)) return connectRefusal(403, "FORBIDDEN", JOIN_WORDS.notAllowed);
    return undefined;
  }

  /** This sign-in names no company: Code is told to end it, Cloud drops its record, and the browser's cookie expires. */
  async function endThisSignIn(session: CodeSession, sessionCookie: string): Promise<string> {
    await deps.store.delete(sessionCookie);
    deps.client.forgetAccess(session);
    await deps.client.revoke(session);
    return deps.expiredCookie;
  }

  const routes = {
    async found(session: CodeSession): Promise<ConnectAnswer> {
      const asked = await ask(session, `${CODE_JOIN}/found`, { method: "GET" });
      if (!asked.ok) return asked.refusal;
      const read = foundOf(asked.answer);
      return read === undefined ? unreadable(session, "found") : { status: 200, body: read };
    },

    async join(session: CodeSession, sessionCookie: string, body: unknown): Promise<ConnectAnswer> {
      if (!isObject(body) || Object.keys(body).length !== 1 || typeof body.companyId !== "string" || !COMPANY_ID.test(body.companyId)) return connectRefusal(400, "CONFIG_INVALID", JOIN_WORDS.invalid);
      const asked = await ask(session, CODE_JOIN, { method: "POST", body: { companyId: body.companyId } });
      if (!asked.ok) return asked.refusal;
      const answer = asked.answer;
      if (isObject(answer) && answer.outcome === "requested") {
        const request = ownRequest(answer.request);
        if (request === undefined) return unreadable(session, "join_requested");
        deps.log({ event: "cloud.join_requested", developerId: session.access.developerId });
        return { status: 200, body: { outcome: "requested", request } };
      }
      if (isObject(answer) && answer.outcome === "joined" && typeof answer.companyId === "string" && COMPANY_ID.test(answer.companyId) && answer.role === "member") {
        const name = displayName(answer.companyName, 80);
        if (name === undefined) return unreadable(session, "join_joined");
        deps.log({ event: "cloud.joined_auto", developerId: session.access.developerId });
        // The person is in the company now; this sign-in names none, so it ends and the person signs in again.
        return { status: 200, body: { outcome: "joined", companyId: answer.companyId, companyName: name, role: "member" }, setCookie: await endThisSignIn(session, sessionCookie) };
      }
      return unreadable(session, "join");
    },

    async requests(session: CodeSession): Promise<ConnectAnswer> {
      const asked = await ask(session, `${CODE_JOIN}/requests`, { method: "GET" });
      if (!asked.ok) return asked.refusal;
      const read = requestsOf(asked.answer);
      return read === undefined ? unreadable(session, "requests") : { status: 200, body: read };
    },

    async cancel(session: CodeSession, companyId: string, body: unknown): Promise<ConnectAnswer> {
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", JOIN_WORDS.invalid);
      if (!COMPANY_ID.test(companyId)) return connectRefusal(404, "NOT_FOUND", JOIN_WORDS.notFoundRequest);
      const asked = await ask(session, `${CODE_JOIN}/requests/${companyId}`, { method: "DELETE" });
      if (!asked.ok) return asked.refusal;
      if (!isObject(asked.answer) || asked.answer.cancelled !== true) return unreadable(session, "cancel");
      deps.log({ event: "cloud.join_cancelled", developerId: session.access.developerId });
      return { status: 200, body: { cancelled: true } };
    },

    async signInAgain(session: CodeSession, sessionCookie: string, body: unknown): Promise<ConnectAnswer> {
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", JOIN_WORDS.invalid);
      // Only a sign-in that names no company ends this way (what the sign-in itself recorded, not Code's answer now: after an approval Code names the company, and this sign-in must still end so the next one names it).
      const named = (session.access as { companyId?: unknown }).companyId;
      if (typeof named === "string" && named !== "") return connectRefusal(403, "FORBIDDEN", JOIN_CLOUD_WORDS.forbidden);
      return { status: 200, body: { ended: true }, setCookie: await endThisSignIn(session, sessionCookie) };
    },

    async adminView(session: CodeSession): Promise<ConnectAnswer> {
      const refused = await adminOnly(session);
      if (refused !== undefined) return refused;
      const asked = await ask(session, CODE_ADMIN, { method: "GET" });
      if (!asked.ok) return asked.refusal;
      const read = adminViewOf(asked.answer);
      return read === undefined ? unreadable(session, "admin_view") : { status: 200, body: read };
    },

    async savePolicy(session: CodeSession, body: unknown): Promise<ConnectAnswer> {
      const keys = isObject(body) ? Object.keys(body) : [];
      const valid = isObject(body) && keys.length >= 1 && keys.every((key) => key === "policy" || key === "discoverable")
        && (body.policy === undefined || (JOIN_POLICIES as readonly unknown[]).includes(body.policy)) && (body.discoverable === undefined || typeof body.discoverable === "boolean");
      if (!valid) return connectRefusal(400, "CONFIG_INVALID", JOIN_WORDS.invalid);
      const refused = await adminOnly(session);
      if (refused !== undefined) return refused;
      const send = { ...(body.policy === undefined ? {} : { policy: body.policy }), ...(body.discoverable === undefined ? {} : { discoverable: body.discoverable }) };
      const asked = await ask(session, `${CODE_ADMIN}/policy`, { method: "PUT", body: send });
      if (!asked.ok) return asked.refusal;
      const read = adminViewOf(asked.answer);
      if (read === undefined) return unreadable(session, "save_policy");
      deps.log({ event: "cloud.join_policy_set", developerId: session.access.developerId });
      return { status: 200, body: read };
    },

    async decide(session: CodeSession, personId: string, decision: "approve" | "decline", body: unknown): Promise<ConnectAnswer> {
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", JOIN_WORDS.invalid);
      if (!PERSON_ID.test(personId)) return connectRefusal(404, "NOT_FOUND", JOIN_WORDS.notFoundRequest);
      const refused = await adminOnly(session);
      if (refused !== undefined) return refused;
      const asked = await ask(session, `${CODE_ADMIN}/requests/${personId}/${decision}`, { method: "POST", body: {} });
      if (!asked.ok) return asked.refusal;
      const expected = decision === "approve" ? "approved" : "declined";
      if (!isObject(asked.answer) || asked.answer.decided !== expected) return unreadable(session, "decide");
      deps.log({ event: decision === "approve" ? "cloud.join_approved" : "cloud.join_declined", developerId: session.access.developerId });
      return { status: 200, body: { decided: expected } };
    },
  };

  return {
    /** The app routes this module answers (paths after /v1/web), or undefined. */
    route(method: string, apiPath: string): ((session: CodeSession, sessionCookie: string, body: unknown) => Promise<ConnectAnswer>) | undefined {
      if (method === "GET" && apiPath === "/join/found") return (session) => routes.found(session);
      if (method === "POST" && apiPath === "/join") return (session, id, body) => routes.join(session, id, body);
      if (method === "GET" && apiPath === "/join/requests") return (session) => routes.requests(session);
      if (method === "POST" && apiPath === "/join/sign-in-again") return (session, id, body) => routes.signInAgain(session, id, body);
      const cancel = /^\/join\/requests\/([^/]{1,64})$/u.exec(apiPath);
      if (method === "DELETE" && cancel !== null) return (session, _id, body) => routes.cancel(session, cancel[1]!, body);
      if (method === "GET" && apiPath === "/company/join") return (session) => routes.adminView(session);
      if (method === "PUT" && apiPath === "/company/join/policy") return (session, _id, body) => routes.savePolicy(session, body);
      const decide = /^\/company\/join\/requests\/([^/]{1,80})\/(approve|decline)$/u.exec(apiPath);
      if (method === "POST" && decide !== null) return (session, _id, body) => routes.decide(session, decide[1]!, decide[2] as "approve" | "decline", body);
      return undefined;
    },
  };
}

export type JoinRequests = ReturnType<typeof createJoinRequests>;
