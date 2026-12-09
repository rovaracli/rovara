// The pretend Rovara Code's auth wave 2 routes (design 1209): the identity-link offer (Code PR #2031), joining a company (#2028) and a person's sessions and sign-in alerts (#2029).
// Kept in its own file so fake-code.ts only gets a small hook. It keeps Code's rules that matter to Cloud's screens: every session write needs Code's OWN csrf value (the reads return it,
// derived from the bearer token, so each session has a different one); a ref or alert that is not the caller's is "not found"; a finished link ends the person's sessions; an approver
// must be a company owner or admin; a link code works once, with the verifier whose S256 challenge was sent at the start.
// Controls (a spec's stand-in for what happens elsewhere): POST /__fake/auth-p2.
import { createHash, randomBytes } from "node:crypto";
import type { Person } from "./fake-code.js";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const s256 = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");
const COMPANY_ID = /^org_[0-9a-z]{20}$/u;
const iso = (ms: number) => new Date(ms).toISOString();
const refuse = (status: number, code: string, message: string) => ({ status, body: { error: { code, message } } });
const WORDS = {
  codeCsrf: "That request could not be checked. Reload the page and try again.",
  notFound: "That session or alert was not found.",
  otherSignIn: "Confirm this from a sign-in that does not use the new method.",
  linkRefused: "That sign-in can't be connected to an account.",
  notAllowed: "Only a company owner or admin can see or decide who may join.",
  notFoundRequest: "That request isn't there any more.",
  alreadyDecided: "Someone already answered this request.",
  tooMany: "You already have 3 requests waiting. Cancel one, or wait for an answer, before you ask again.",
} as const;

export interface AuthP2Deps {
  now(): number;
  /** Ends every sign-in (access and refresh token) of the person. */
  endSessions(developerId: string): void;
  /** The person is in a company now (joined or approved). */
  joinCompany(developerId: string): void;
  isCompanyless(developerId: string): boolean;
  /** The person's company role as Code names it: owner for an administrator, member otherwise. */
  isAdmin(person: Person): boolean;
  /** Who the people are, for the admin's waiting list (a person who asked to join). */
  person(developerId: string): Person | undefined;
  companyId(person: Person): string;
  companyName(person: Person): string;
}

interface Link { challenge: string; state: string; code: string; returnTo: string; method: string; developerId: string; finished: boolean }
interface OwnRequest { companyId: string; companyName: string; personId: string; status: "pending" | "approved" | "declined" | "cancelled" | "expired"; requestedAt: number }
interface Alert { id: string; kind: "added" | "removed"; method: string; by: "self" | "admin"; at: number; refuseWasMe: boolean }
interface SessionRow { ref: string; kind: "browser" | "cli"; method: string; device: string; createdAt: number; current: boolean }

export function createAuthP2Fake(deps: AuthP2Deps) {
  const offers = new Map<string, { state: "none" | "offered" | "started" | "proved" | "declined"; signedInWith: string; existingMethods: string[] }>();
  const links = new Map<string, Link>();
  const found = new Map<string, Array<{ companyId: string; companyName: string; status: "can_request" | "can_join" | "pending" | "wait"; askAgainAt?: string }>>();
  const requests: OwnRequest[] = [];
  const waiting = new Map<string, Array<{ personId: string; name: string; email?: string; requestedAt: number }>>();
  const policies = new Map<string, { policy: "invite_only" | "request" | "auto_join"; policyIsDefault: boolean; discoverable: boolean; slackConnected: boolean }>();
  const sessions = new Map<string, SessionRow[]>();
  const alerts = new Map<string, Alert[]>();
  const decisions: string[] = [];
  const csrfOf = (token: string) => sha256(`fake-code-csrf:${token}`);
  const policyOf = (companyId: string) => policies.get(companyId) ?? { policy: "request" as const, policyIsDefault: true, discoverable: true, slackConnected: true };
  const sessionsOf = (person: Person) => {
    let rows = sessions.get(person.developerId);
    if (rows === undefined) {
      rows = [
        { ref: sha256(`${person.developerId}:web`).slice(0, 32), kind: "browser", method: "slack", device: "Chrome on macOS", createdAt: deps.now() - 3_600_000, current: true },
        { ref: sha256(`${person.developerId}:cli`).slice(0, 32), kind: "cli", method: "github", device: "Command line", createdAt: deps.now() - 86_400_000, current: false },
      ];
      sessions.set(person.developerId, rows);
    }
    return rows;
  };
  const view = (companyId: string) => ({ ...policyOf(companyId), pendingCount: (waiting.get(companyId) ?? []).length, requests: (waiting.get(companyId) ?? []).map((row) => ({ personId: row.personId, name: row.name, ...(row.email === undefined ? {} : { email: row.email }), method: "Slack", signal: "In your Slack workspace", requestedAt: iso(row.requestedAt), expiresAt: iso(row.requestedAt + 14 * 86_400_000) })) });
  const ownView = (request: OwnRequest) => ({ companyId: request.companyId, companyName: request.companyName, status: request.status, requestedAt: iso(request.requestedAt), expiresAt: iso(request.requestedAt + 14 * 86_400_000), adminCount: 2 });

  return {
    handles: (pathname: string) => /^\/v1\/dev\/(?:me\/(?:identity-link|sessions|sign-in-alerts)|join|company\/join)(?:\/|$)/u.test(pathname),
    decisions,

    answer(method: string, pathname: string, who: Person, token: string, body: Record<string, unknown>, headers: Record<string, string | string[] | undefined>): { status?: number; body: unknown } | undefined {
      const csrfHeader = headers["x-rovara-csrf"];
      const csrfOk = csrfHeader === csrfOf(token);
      // ---- the link offer
      if (pathname === "/v1/dev/me/identity-link" && method === "GET") {
        const offer = offers.get(who.developerId);
        return { body: offer === undefined || offer.state === "none" ? { state: "none" } : { state: offer.state, offer: { signedInWith: offer.signedInWith, existingMethods: offer.existingMethods } } };
      }
      if (pathname === "/v1/dev/me/identity-link/start" && method === "POST") {
        const offer = offers.get(who.developerId);
        if (offer === undefined || (offer.state !== "offered" && offer.state !== "started") || !offer.existingMethods.includes(String(body.method))) return refuse(403, "FORBIDDEN", WORDS.linkRefused);
        if (typeof body.challenge !== "string" || !/^[A-Za-z0-9_-]{43}$/u.test(body.challenge) || typeof body.state !== "string" || typeof body.returnTo !== "string") return refuse(400, "CONFIG_INVALID", "bad start");
        const linkId = `idl_${randomBytes(32).toString("base64url")}`;
        links.set(linkId, { challenge: body.challenge, state: body.state, code: `idc_${randomBytes(32).toString("base64url")}`, returnTo: body.returnTo, method: String(body.method), developerId: who.developerId, finished: false });
        offer.state = "started";
        return { body: { authorizeUrl: body.method === "slack" ? `https://slack.com/openid/connect/authorize?link=${linkId}` : `https://github.com/login/oauth/authorize?link=${linkId}`, linkId, expiresInSeconds: 600 } };
      }
      if (pathname === "/v1/dev/me/identity-link/finish" && method === "POST") {
        const link = links.get(String(body.linkId));
        if (link === undefined || link.finished || link.developerId !== who.developerId || link.code !== body.linkCode || typeof body.verifier !== "string" || s256(body.verifier) !== link.challenge) return refuse(403, "FORBIDDEN", WORDS.linkRefused);
        link.finished = true;
        const offer = offers.get(who.developerId);
        if (offer !== undefined) offer.state = "proved";
        deps.endSessions(who.developerId);
        return { body: { method: link.method, signInAgain: true } };
      }
      if (pathname === "/v1/dev/me/identity-link/decline" && method === "POST") {
        const offer = offers.get(who.developerId);
        if (offer !== undefined) offer.state = "declined";
        return { body: {} };
      }
      // ---- sessions and sign-in alerts (a write needs Code's own csrf value)
      if (pathname === "/v1/dev/me/sessions" && method === "GET") {
        return { body: { csrf: csrfOf(token), sessions: sessionsOf(who).map((row) => ({ ref: row.ref, kind: row.kind, method: row.method, device: row.device, createdAt: iso(row.createdAt), lastSeenAt: iso(deps.now()), expiresAt: iso(row.createdAt + 30 * 86_400_000), current: row.current })) } };
      }
      if (pathname === "/v1/dev/me/sign-in-alerts" && method === "GET") {
        return { body: { csrf: csrfOf(token), alerts: (alerts.get(who.developerId) ?? []).map((row) => ({ id: row.id, kind: row.kind, method: row.method, by: row.by, at: iso(row.at), expiresAt: iso(row.at + 7 * 86_400_000) })) } };
      }
      if (pathname.startsWith("/v1/dev/me/sessions/") || pathname.startsWith("/v1/dev/me/sign-in-alerts/")) {
        if (!csrfOk) return refuse(403, "FORBIDDEN", WORDS.codeCsrf);
        const mine = sessionsOf(who);
        if (pathname === "/v1/dev/me/sessions/revoke-others" && method === "POST") { sessions.set(who.developerId, mine.filter((row) => row.current)); return { body: { revoked: true } }; }
        if (pathname === "/v1/dev/me/sessions/revoke-all" && method === "POST") { sessions.set(who.developerId, []); deps.endSessions(who.developerId); return { body: { revoked: true } }; }
        const one = /^\/v1\/dev\/me\/sessions\/([a-f0-9]{32})$/u.exec(pathname);
        if (one !== null && method === "DELETE") {
          const row = mine.find((entry) => entry.ref === one[1]);
          if (row === undefined) return refuse(404, "NOT_FOUND", WORDS.notFound);
          sessions.set(who.developerId, mine.filter((entry) => entry !== row));
          if (row.current) deps.endSessions(who.developerId);
          return { body: { revoked: true, current: row.current } };
        }
        const alert = /^\/v1\/dev\/me\/sign-in-alerts\/(sal_[A-Za-z0-9_-]{43})\/(not-me|dismiss)$/u.exec(pathname);
        if (alert !== null && method === "POST") {
          const list = alerts.get(who.developerId) ?? [], row = list.find((entry) => entry.id === alert[1]);
          if (row === undefined) return refuse(404, "NOT_FOUND", WORDS.notFound);
          if (alert[2] === "dismiss") {
            if (row.refuseWasMe) return refuse(403, "FORBIDDEN", WORDS.otherSignIn);
            alerts.set(who.developerId, list.filter((entry) => entry !== row));
            return { body: { dismissed: true } };
          }
          alerts.set(who.developerId, list.filter((entry) => entry !== row));
          sessions.set(who.developerId, []);
          deps.endSessions(who.developerId);
          return { body: { removed: row.method, signedOut: true } };
        }
        return undefined;
      }
      // ---- joining, as a person with no company
      if (pathname === "/v1/dev/join/found" && method === "GET") return { body: { companies: found.get(who.developerId) ?? [] } };
      if (pathname === "/v1/dev/join" && method === "POST") {
        const wanted = typeof body.companyId === "string" && COMPANY_ID.test(body.companyId) ? (found.get(who.developerId) ?? []).find((entry) => entry.companyId === body.companyId) : undefined;
        if (wanted === undefined || (wanted.status !== "can_request" && wanted.status !== "can_join")) return refuse(404, "NOT_FOUND", "We couldn't find that company for you.");
        if (wanted.status === "can_join") { deps.joinCompany(who.developerId); return { body: { outcome: "joined", companyId: wanted.companyId, companyName: wanted.companyName, role: "member" } }; }
        if (requests.filter((entry) => entry.personId === who.developerId && entry.status === "pending").length >= 3) return refuse(429, "TOO_MANY_REQUESTS", WORDS.tooMany);
        const request: OwnRequest = { companyId: wanted.companyId, companyName: wanted.companyName, personId: who.developerId, status: "pending", requestedAt: deps.now() };
        requests.push(request);
        wanted.status = "pending";
        const list = waiting.get(wanted.companyId) ?? [];
        list.push({ personId: who.developerId, name: who.name, email: who.email, requestedAt: request.requestedAt });
        waiting.set(wanted.companyId, list);
        return { body: { outcome: "requested", request: ownView(request) } };
      }
      if (pathname === "/v1/dev/join/requests" && method === "GET") return { body: { requests: requests.filter((entry) => entry.personId === who.developerId).map(ownView) } };
      const cancel = /^\/v1\/dev\/join\/requests\/(org_[0-9a-z]{20})$/u.exec(pathname);
      if (cancel !== null && method === "DELETE") {
        const request = requests.find((entry) => entry.personId === who.developerId && entry.companyId === cancel[1] && entry.status === "pending");
        if (request === undefined) return refuse(404, "NOT_FOUND", WORDS.notFoundRequest);
        request.status = "cancelled";
        waiting.set(request.companyId, (waiting.get(request.companyId) ?? []).filter((row) => row.personId !== who.developerId));
        return { body: { cancelled: true } };
      }
      // ---- joining, as a company owner or admin
      if (pathname.startsWith("/v1/dev/company/join")) {
        if (deps.isCompanyless(who.developerId) || !deps.isAdmin(who)) return refuse(403, "FORBIDDEN", WORDS.notAllowed);
        const companyId = deps.companyId(who);
        if (pathname === "/v1/dev/company/join" && method === "GET") return { body: view(companyId) };
        if (pathname === "/v1/dev/company/join/policy" && method === "PUT") {
          const before = policyOf(companyId);
          policies.set(companyId, { ...before, policyIsDefault: false, ...(body.policy === undefined ? {} : { policy: body.policy as typeof before.policy }), ...(typeof body.discoverable === "boolean" ? { discoverable: body.discoverable } : {}) });
          return { body: view(companyId) };
        }
        const decide = /^\/v1\/dev\/company\/join\/requests\/([a-f0-9]{64})\/(approve|decline)$/u.exec(pathname);
        if (decide !== null && method === "POST") {
          const list = waiting.get(companyId) ?? [], row = list.find((entry) => entry.personId === decide[1]);
          if (row === undefined) return refuse(409, "CHANGE_STALE", WORDS.alreadyDecided);
          if (row.personId === who.developerId) return refuse(403, "FORBIDDEN", "You can't approve or decline your own request.");
          waiting.set(companyId, list.filter((entry) => entry !== row));
          const request = requests.find((entry) => entry.personId === row.personId && entry.companyId === companyId && entry.status === "pending");
          const approved = decide[2] === "approve";
          if (request !== undefined) request.status = approved ? "approved" : "declined";
          decisions.push(`${decide[2]!} ${row.personId}`);
          if (approved) deps.joinCompany(row.personId);
          return { body: { decided: approved ? "approved" : "declined" } };
        }
      }
      return undefined;
    },

    /** POST /__fake/auth-p2: a spec's stand-in for what happens elsewhere. */
    control(payload: Record<string, unknown>, current: Person): unknown {
      if (payload.reset === true) { offers.clear(); links.clear(); found.clear(); requests.length = 0; waiting.clear(); policies.clear(); sessions.clear(); alerts.clear(); decisions.length = 0; }
      const out: Record<string, unknown> = {};
      const who = typeof payload.person === "string" ? deps.person(payload.person) ?? current : current;
      if (typeof payload.offer === "object" && payload.offer !== null) {
        const offer = payload.offer as { state?: string; signedInWith?: string; existingMethods?: string[] };
        offers.set(who.developerId, { state: (offer.state ?? "offered") as "offered", signedInWith: offer.signedInWith ?? "slack", existingMethods: offer.existingMethods ?? ["github"] });
      }
      if (Array.isArray(payload.found)) {
        found.set(who.developerId, (payload.found as Array<{ companyName?: string; status?: string; companyId?: string }>).map((entry, index) => ({
          companyId: entry.companyId ?? (index === 0 ? deps.companyId(deps.person("priya") ?? who) : `org_${String(index + 1).padStart(20, "c")}`), companyName: entry.companyName ?? "Example Co", status: (entry.status ?? "can_request") as "can_request",
        })));
      }
      if (Array.isArray(payload.waiting)) {
        const company = deps.companyId(who);
        waiting.set(company, (payload.waiting as Array<{ name: string; email?: string }>).map((entry, index) => ({ personId: sha256(`waiting:${entry.name}:${String(index)}`), name: entry.name, ...(entry.email === undefined ? {} : { email: entry.email }), requestedAt: deps.now() - 3_600_000 })));
        out.waiting = (waiting.get(company) ?? []).map((row) => ({ personId: row.personId, name: row.name }));
      }
      if (typeof payload.policy === "object" && payload.policy !== null) policies.set(deps.companyId(who), { ...policyOf(deps.companyId(who)), ...(payload.policy) });
      if (Array.isArray(payload.alerts)) {
        const made = (payload.alerts as Array<{ kind?: "added" | "removed"; method?: string; by?: "self" | "admin"; refuseWasMe?: boolean }>).map((entry, index) => ({
          id: `sal_${createHash("sha256").update(`alert:${who.developerId}:${String(index)}:${String(deps.now())}`).digest("base64url")}`, kind: entry.kind ?? "added", method: entry.method ?? "slack", by: entry.by ?? "self", at: deps.now() - 600_000, refuseWasMe: entry.refuseWasMe === true,
        }));
        alerts.set(who.developerId, made);
        out.alerts = made.map((row) => row.id);
      }
      if (payload.sessions === "reset") sessions.delete(who.developerId);
      if (payload.endSessions === true) deps.endSessions(who.developerId);
      if (typeof payload.linkReturn === "string") {
        const link = links.get(payload.linkReturn);
        if (link === undefined) return { error: "no such link" };
        out.linkReturn = { redirectUri: link.returnTo, state: link.state, linkId: payload.linkReturn, code: link.code };
      }
      out.decisions = [...decisions];
      out.requests = requests.map((entry) => ({ companyId: entry.companyId, status: entry.status, personId: entry.personId }));
      return out;
    },
  };
}
