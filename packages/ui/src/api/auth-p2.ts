// Auth wave 2 (design 1209): the link offer (S4), joining a company (S3 "found for you", S7 "request sent", S14 People: joining) and Account, Security (sessions and sign-in alerts).
// Every reader is total over untrusted data and rebuilds the value field by field; every sentence shown comes from this file, never from the server or a provider. A refusal's own
// sentence (ApiError.message) is Cloud's fixed words (cloud-server identity-link.ts, join-requests.ts, account-security.ts) and is shown as it is.
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const instant = (value: unknown): value is string => typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));
const COMPANY_ID = /^org_[0-9a-z]{20}$/u;
const PERSON_ID = /^[a-f0-9]{64}$/u;
const METHOD = /^[a-z][a-z0-9_-]{0,31}$/u;
const text = (value: unknown, max: number): string | undefined => typeof value === "string" && value.trim() !== "" && Array.from(value).length <= max && !/[\p{Cc}\p{Cf}]/u.test(value) ? value : undefined;

const NAMES: Record<string, string> = { slack: "Slack", github: "GitHub", oidc: "Organization sign-in", cloud: "Rovara sign-in", saml: "SAML sign-in" };
/** A method's name for the page: a fixed word, "another sign-in" for any method this app doesn't know. */
export const methodLabel = (method: string): string => (Object.hasOwn(NAMES, method) ? NAMES[method]! : "Another sign-in");

// ---- S4: the link offer
export const IDENTITY_LINK_PATH = "/v1/app/me/identity-link";
export const IDENTITY_LINK_START_PATH = IDENTITY_LINK_PATH + "/start";
export const IDENTITY_LINK_DECLINE_PATH = IDENTITY_LINK_PATH + "/decline";
export const IDENTITY_LINK_PAGE = "/app/link-account";
export type IdentityLinkState = "none" | "offered" | "started" | "proved" | "declined";
export interface IdentityLinkStatus { state: IdentityLinkState; offer?: { signedInWith: string; existingMethods: string[] } }
export function readIdentityLink(body: unknown): IdentityLinkStatus {
  if (!isRecord(body) || !(["none", "offered", "started", "proved", "declined"] as unknown[]).includes(body["state"])) throw new Error("not a link status");
  const state = body["state"] as IdentityLinkState, offer = body["offer"];
  if (offer === undefined) return { state };
  if (!isRecord(offer) || typeof offer["signedInWith"] !== "string" || !METHOD.test(offer["signedInWith"]) || !Array.isArray(offer["existingMethods"]) || offer["existingMethods"].length > 5) throw new Error("not an offer");
  const existing = offer["existingMethods"].map((method: unknown) => { if (typeof method !== "string" || !METHOD.test(method)) throw new Error("not a method"); return method; });
  return { state, offer: { signedInWith: offer["signedInWith"], existingMethods: existing } };
}
const PROVIDER_HOSTS: Record<string, string> = { slack: "slack.com", github: "github.com" };
/** The provider's page Cloud answered for a link start: https on the method's own host, or nothing. */
export function readIdentityStart(body: unknown, method: string): { authorizeUrl: string } {
  const value = isRecord(body) ? body["authorizeUrl"] : undefined;
  try {
    const url = new URL(typeof value === "string" ? value : "");
    if (url.protocol === "https:" && url.hostname === PROVIDER_HOSTS[method] && url.username === "" && url.password === "" && url.port === "" && url.hash === "") return { authorizeUrl: url.toString() };
  } catch { /* falls through */ }
  throw new Error("not a provider address");
}
/** The landing words (`?linked=<method>` or `?link=<word>`), as one fixed sentence. Anything else is nothing. */
export function identityLinkNotice(linked: string | null, link: string | null): { tone: "ok" | "bad"; text: string } | undefined {
  if (linked === "slack" || linked === "github") return { tone: "ok", text: `${methodLabel(linked)} is connected. Sign in again and you'll land in your account.` };
  if (link === "cancelled") return { tone: "bad", text: "Connecting was cancelled. Nothing changed." };
  if (link === "refused") return { tone: "bad", text: "That sign-in can't be connected to an account." };
  if (link === "unknown") return { tone: "bad", text: "We couldn't tell whether that worked. Sign in again to check." };
  if (link === "failed") return { tone: "bad", text: "That couldn't be connected. Try again." };
  return undefined;
}

// ---- S3 / S7 / S14: joining
export const JOIN_FOUND_PATH = "/v1/app/join/found";
export const JOIN_PATH = "/v1/app/join";
export const JOIN_REQUESTS_PATH = "/v1/app/join/requests";
export const joinRequestPath = (companyId: string) => JOIN_REQUESTS_PATH + "/" + encodeURIComponent(companyId);
export const JOIN_SIGN_IN_AGAIN_PATH = "/v1/app/join/sign-in-again";
export const COMPANY_JOIN_PATH = "/v1/app/company/join";
export const COMPANY_JOIN_POLICY_PATH = COMPANY_JOIN_PATH + "/policy";
export const companyJoinDecisionPath = (personId: string, decision: "approve" | "decline") => `${COMPANY_JOIN_PATH}/requests/${encodeURIComponent(personId)}/${decision}`;
export const JOIN_REQUEST_PAGE = "/app/join-request";
export const PEOPLE_JOINING_PAGE = "/app/admin/people/joining";

export interface FoundCompany { companyId: string; companyName: string; status: "can_request" | "can_join" | "pending" | "wait"; askAgainAt?: string }
export function readFound(body: unknown): { companies: FoundCompany[] } {
  if (!isRecord(body) || !Array.isArray(body["companies"]) || body["companies"].length > 10) throw new Error("not found-for-you");
  return { companies: body["companies"].map((raw: unknown): FoundCompany => {
    if (!isRecord(raw) || typeof raw["companyId"] !== "string" || !COMPANY_ID.test(raw["companyId"]) || !(["can_request", "can_join", "pending", "wait"] as unknown[]).includes(raw["status"])) throw new Error("not a company");
    const name = text(raw["companyName"], 80), again = raw["askAgainAt"];
    if (name === undefined || (again !== undefined && !instant(again))) throw new Error("not a company");
    return { companyId: raw["companyId"], companyName: name, status: raw["status"] as FoundCompany["status"], ...(again === undefined ? {} : { askAgainAt: again }) };
  }) };
}

export interface OwnJoinRequest { companyId: string; companyName: string; status: "pending" | "approved" | "declined" | "cancelled" | "expired"; requestedAt: string; expiresAt: string; askAgainAt?: string; adminCount: number }
export function readOwnRequest(raw: unknown): OwnJoinRequest {
  if (!isRecord(raw) || typeof raw["companyId"] !== "string" || !COMPANY_ID.test(raw["companyId"]) || !(["pending", "approved", "declined", "cancelled", "expired"] as unknown[]).includes(raw["status"])
    || !instant(raw["requestedAt"]) || !instant(raw["expiresAt"]) || (raw["askAgainAt"] !== undefined && !instant(raw["askAgainAt"])) || typeof raw["adminCount"] !== "number" || !Number.isInteger(raw["adminCount"]) || raw["adminCount"] < 0) throw new Error("not a request");
  const name = text(raw["companyName"], 80);
  if (name === undefined) throw new Error("not a request");
  return { companyId: raw["companyId"], companyName: name, status: raw["status"] as OwnJoinRequest["status"], requestedAt: raw["requestedAt"], expiresAt: raw["expiresAt"], ...(raw["askAgainAt"] === undefined ? {} : { askAgainAt: raw["askAgainAt"] }), adminCount: raw["adminCount"] };
}
export function readOwnRequests(body: unknown): { requests: OwnJoinRequest[] } {
  if (!isRecord(body) || !Array.isArray(body["requests"]) || body["requests"].length > 10) throw new Error("not requests");
  return { requests: body["requests"].map(readOwnRequest) };
}
export type JoinAnswer = { outcome: "requested"; request: OwnJoinRequest } | { outcome: "joined"; companyName: string };
export function readJoinAnswer(body: unknown): JoinAnswer {
  if (isRecord(body) && body["outcome"] === "requested") return { outcome: "requested", request: readOwnRequest(body["request"]) };
  if (isRecord(body) && body["outcome"] === "joined" && typeof body["companyId"] === "string" && COMPANY_ID.test(body["companyId"]) && body["role"] === "member") {
    const name = text(body["companyName"], 80);
    if (name !== undefined) return { outcome: "joined", companyName: name };
  }
  throw new Error("not a join answer");
}
export const readCancelled = (body: unknown): true => { if (isRecord(body) && body["cancelled"] === true) return true; throw new Error("not cancelled"); };
export const readEnded = (body: unknown): true => { if (isRecord(body) && body["ended"] === true) return true; throw new Error("not ended"); };

export const JOIN_POLICIES = ["invite_only", "request", "auto_join"] as const;
export type JoinPolicy = (typeof JOIN_POLICIES)[number];
export const JOIN_POLICY_LABELS: Record<JoinPolicy, { label: string; detail: string }> = {
  invite_only: { label: "Invite only", detail: "People join only with an invite from an owner or admin." },
  request: { label: "Ask to join", detail: "People in your Slack workspace can ask to join. An owner or admin approves each request." },
  auto_join: { label: "Join automatically", detail: "People in your Slack workspace join as members without asking." },
};
export interface WaitingRequest { personId: string; name: string; email?: string; requestedAt: string; expiresAt: string }
export interface CompanyJoinView { policy: JoinPolicy; policyIsDefault: boolean; discoverable: boolean; slackConnected: boolean; pendingCount: number; requests: WaitingRequest[] }
export function readCompanyJoin(body: unknown): CompanyJoinView {
  if (!isRecord(body) || !(JOIN_POLICIES as readonly unknown[]).includes(body["policy"]) || typeof body["policyIsDefault"] !== "boolean" || typeof body["discoverable"] !== "boolean" || typeof body["slackConnected"] !== "boolean"
    || typeof body["pendingCount"] !== "number" || !Number.isInteger(body["pendingCount"]) || body["pendingCount"] < 0 || !Array.isArray(body["requests"]) || body["requests"].length > 100) throw new Error("not a join view");
  const requests = body["requests"].map((raw: unknown): WaitingRequest => {
    if (!isRecord(raw) || typeof raw["personId"] !== "string" || !PERSON_ID.test(raw["personId"]) || !instant(raw["requestedAt"]) || !instant(raw["expiresAt"])) throw new Error("not a request");
    const name = text(raw["name"], 200), email = raw["email"] === undefined ? undefined : text(raw["email"], 320);
    if (name === undefined || (raw["email"] !== undefined && email === undefined)) throw new Error("not a request");
    return { personId: raw["personId"], name, ...(email === undefined ? {} : { email }), requestedAt: raw["requestedAt"], expiresAt: raw["expiresAt"] };
  });
  return { policy: body["policy"] as JoinPolicy, policyIsDefault: body["policyIsDefault"], discoverable: body["discoverable"], slackConnected: body["slackConnected"], pendingCount: body["pendingCount"], requests };
}
export const readDecided = (body: unknown): "approved" | "declined" => {
  if (isRecord(body) && (body["decided"] === "approved" || body["decided"] === "declined")) return body["decided"];
  throw new Error("not decided");
};

// ---- Account, Security
export const MY_SESSIONS_PATH = "/v1/app/me/sessions";
export const mySessionPath = (ref: string) => MY_SESSIONS_PATH + "/" + encodeURIComponent(ref);
export const SESSIONS_REVOKE_OTHERS_PATH = MY_SESSIONS_PATH + "/revoke-others";
export const SESSIONS_REVOKE_ALL_PATH = MY_SESSIONS_PATH + "/revoke-all";
export const SIGN_IN_ALERTS_PATH = "/v1/app/me/sign-in-alerts";
export const signInAlertPath = (id: string, action: "not-me" | "dismiss") => `${SIGN_IN_ALERTS_PATH}/${encodeURIComponent(id)}/${action}`;
export const SECURITY_PAGE = "/app/account/security";
export interface PersonSession { ref: string; kind: "browser" | "web" | "cli"; method: string; device?: string; createdAt: string; lastSeenAt: string; expiresAt: string; current: boolean }
export function readSessions(body: unknown): { sessions: PersonSession[] } {
  if (!isRecord(body) || !Array.isArray(body["sessions"]) || body["sessions"].length > 100) throw new Error("not sessions");
  return { sessions: body["sessions"].map((raw: unknown): PersonSession => {
    if (!isRecord(raw) || typeof raw["ref"] !== "string" || !/^[a-f0-9]{32}$/u.test(raw["ref"]) || !(["browser", "web", "cli"] as unknown[]).includes(raw["kind"]) || typeof raw["method"] !== "string" || !METHOD.test(raw["method"])
      || !instant(raw["createdAt"]) || !instant(raw["lastSeenAt"]) || !instant(raw["expiresAt"]) || typeof raw["current"] !== "boolean") throw new Error("not a session");
    const device = raw["device"] === undefined ? undefined : text(raw["device"], 80);
    if (raw["device"] !== undefined && device === undefined) throw new Error("not a session");
    return { ref: raw["ref"], kind: raw["kind"] as PersonSession["kind"], method: raw["method"], ...(device === undefined ? {} : { device }), createdAt: raw["createdAt"], lastSeenAt: raw["lastSeenAt"], expiresAt: raw["expiresAt"], current: raw["current"] };
  }) };
}
export interface SignInAlert { id: string; kind: "added" | "removed"; method: string; by: "self" | "admin"; at: string; expiresAt: string }
export function readAlerts(body: unknown): { alerts: SignInAlert[] } {
  if (!isRecord(body) || !Array.isArray(body["alerts"]) || body["alerts"].length > 100) throw new Error("not alerts");
  return { alerts: body["alerts"].map((raw: unknown): SignInAlert => {
    if (!isRecord(raw) || typeof raw["id"] !== "string" || !/^sal_[A-Za-z0-9_-]{43}$/u.test(raw["id"]) || (raw["kind"] !== "added" && raw["kind"] !== "removed") || typeof raw["method"] !== "string" || !METHOD.test(raw["method"])
      || (raw["by"] !== "self" && raw["by"] !== "admin") || !instant(raw["at"]) || !instant(raw["expiresAt"])) throw new Error("not an alert");
    return { id: raw["id"], kind: raw["kind"], method: raw["method"], by: raw["by"], at: raw["at"], expiresAt: raw["expiresAt"] };
  }) };
}
export const readRevoked = (body: unknown): { current: boolean } => {
  if (isRecord(body) && body["revoked"] === true) return { current: body["current"] === true };
  throw new Error("not revoked");
};
export const readNotMe = (body: unknown): { removed?: string } => {
  if (isRecord(body) && body["signedOut"] === true) return typeof body["removed"] === "string" && METHOD.test(body["removed"]) ? { removed: body["removed"] } : {};
  throw new Error("not signed out");
};
export const readDismissed = (body: unknown): true => { if (isRecord(body) && body["dismissed"] === true) return true; throw new Error("not dismissed"); };
/** What an alert says, in the app's words. */
export function alertSentence(alert: SignInAlert): string {
  const name = methodLabel(alert.method), who = alert.by === "admin" ? "A company admin" : "Someone signed in to your account and";
  if (alert.by === "admin") return alert.kind === "added" ? `${who} added ${name} as a way to sign in to your account.` : `${who} removed ${name} from the ways you can sign in.`;
  return alert.kind === "added" ? `${who} added ${name} as a way to sign in.` : `${who} removed ${name} from the ways you can sign in.`;
}
