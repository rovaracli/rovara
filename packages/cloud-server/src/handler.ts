// Rovara Cloud's server for its web app: sign-in through Rovara Code, the session cookie, and the app's API
// (/v1/web/*, the browser's name for /v1/app/*) answered by the route table, and the plan approval page (/v1/app/approve/*, approve.ts).
// Framework-neutral: a local HTTP server
// and a Lambda both pass a CloudRequest and send back the CloudResponse.
import { networkBucket } from "./public-access.js";
import { bindJourney, identifyFunnel, observeRoute, withFunnel, type FunnelOptions } from "./funnel.js";
import { renameInSessions } from "./rename.js";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { CloudAuditStore } from "./audit-log.js";
import { isCodeOutcomeUnknown, isSignInBusy, SERVER_READ_CALL_MS, CodeError, SignInEnded, codeOutcomeUnknown, codeWritesSent, codeWritesAnswered, slackWorkspaceHint, type CodeClient } from "./code-client.js";
import { APPROVAL_PATH, approvalRoute, page, signInPage } from "./approve.js";
import { LocalPresenceBoard, type PresenceBoard } from "./presence.js";
import { POLICY_HOOK_PATH } from "./policy-hook.js";
import { COMPANY_ROUTES, type CompanyBackend } from "./company-routes.js";
import { PRODUCT_AI_ROUTES, type ProductAiBackend } from "./product-ai-routes.js";
import { LEARNING_AI_ROUTES } from "./learning-ai-routes.js";
import { AGENT_AI_ROUTES } from "./agent-ai-routes.js";
import { MODEL_SOURCES_ROUTES } from "./model-sources-routes.js";
import { SPEND_ROUTES } from "./spend-routes.js";
import { AI_ALLOWANCE_ROUTES } from "./ai-allowance-routes.js";
import { SPEND_LIMIT_ROUTES } from "./spend-limits-routes.js";
import { BEDROCK_BYO_ROUTES } from "./bedrock-byo-routes.js";
import { ROUTES, type OrgView, type Route, type RouteAnswer } from "./routes.js";
import type { CodeSession, SessionStore } from "./sessions.js";
import { StoreConflict, companyScopedWork, type WorkSessionStore } from "./work-sessions.js";
import { companyOf } from "./company-caller.js";
import { JOIN_UNUSABLE, inviteTokenHash, linkToken, maskedEmail, openSecret, sealSecret, signedInEmailOf, ticketKey, usableInvite } from "./onboarding-routes.js";
import { refusalProblem, signInProblemPage } from "./sign-in-problems.js";
import { createGithubLink } from "./github-link.js";
import { GITHUB_APP_PATHS, GITHUB_CALLBACK_PATH, GITHUB_DISCONNECT_PATH, GITHUB_CONNECT_COOKIE, createGithubConnect, type GithubAnswer } from "./github-connect.js";
import { connectCookieName } from "./connect-flow.js";
import { SLACK_CALLBACK_PATH, createSlackConnect } from "./slack-connect.js";
import { LINEAR_CALLBACK_PATH, createLinearConnect } from "./linear-connect.js";
import { createLinearLink } from "./linear-link.js";
import { createSlackPersonLink } from "./slack-person-link.js";
import { createPeopleConfirm } from "./people-confirm.js";
import { createSignInLinks } from "./sign-in-links.js";
import { createIdentityLink } from "./identity-link.js";
import { createAccountSecurity } from "./account-security.js";
import { createJoinRequests } from "./join-requests.js";
import { createLessonsSlackSwitch } from "./lessons-slack-switch.js";

export interface CloudRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  /** Header names in lower case. */
  headers: Record<string, string | undefined>;
  body?: string;
}

/** `cookies`: further Set-Cookie lines beside `headers["set-cookie"]` (the headers hold one value per name); the servers send every one. */
export interface CloudResponse { status: number; headers: Record<string, string>; body: string; cookies?: string[]; /** `body` is the base64 of the bytes (a picture); the servers send the decoded bytes. */ isBase64Encoded?: true }

export interface CloudHandlerOptions {
  funnel?: FunnelOptions;
  publicSignupKey?: string;
  client: CodeClient;
  store: SessionStore;
  org: OrgView;
  /** The path Code sends the browser back to after sign-in: the path of the client's redirect URI. */
  callbackPath: string;
  /** Adds `Secure` to the cookie; off only on a loopback address. */
  secureCookies: boolean;
  /** Cloud's sessions (phase 2). */
  work: WorkSessionStore;
  /** The address the app is served at, for session links (such as http://127.0.0.1:8787). */
  origin: string;
  /** Who is looking at each session now; this server's memory by default. */
  presence?: PresenceBoard;
  routes?: Route[];
  /** Cloud's company data: adds the company routes (company-routes.ts). Absent: those routes answer 501, as before. */
  company?: CompanyBackend;
  /** Cloud's own audit records (plan v3.2 7.5): read by `GET /v1/app/company/audit`, written by routes that change something at company level and by the policy hook. */
  audit?: CloudAuditStore;
  /** The project's product AI settings over the gateway's write-only key store: adds those routes (product-ai-routes.ts). Absent: 501, as before. */
  productAi?: ProductAiBackend;
  /** Lane H: the policy hook's answering route (`createPolicyHookRoute`), served at `POLICY_HOOK_PATH`. Absent: that path is not Cloud's, as before. */
  policyHook?: (request: CloudRequest) => Promise<CloudResponse>;
  now?: () => Date;
  log?: (event: Record<string, unknown>) => void;
}

const COOKIE = "rovara_cloud_session";
/**
 * The join ticket's cookie (onboarding-routes.ts): opaque, single use, ten minutes, HttpOnly, and `__Host-` prefixed where cookies are Secure (see `hostPrefixed`); Path=/ because the prefix requires it. `<ticket>.<key>`: the
 * ticket names the kept join; the key opens the invite secret sealed in it (DEC 254h), so the store alone can't.
 */
const JOIN_COOKIE = "rovara_cloud_join";
/**
 * Cookie names. Where cookies are Secure (every deployed address) they take the `__Host-` prefix: the browser then accepts them only from this exact host, over HTTPS, with
 * Path=/ and no Domain, so a sibling subdomain can never plant or replace one (cookie tossing). A browser refuses `__Host-` without Secure, so a plain-http loopback address
 * (the e2e and local runs, `secureCookies: false`) keeps the bare name. Both cookies are therefore Path=/: the prefix does not allow a narrower path.
 */
const hostPrefixed = (secure: boolean, name: string) => (secure ? `__Host-${name}` : name);
const JOIN_TICKET = /^([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{43})$/u;
/**
 * SIGNIN-BIND: the browser that started a sign-in, for the sign-in callback. `GET /v1/auth/browser/authorize` (plain, join, account chooser, sign in again in a window) sets this cookie
 * holding a digest of the `state` it sends to Code, and the callback completes only when it comes back with the cookie that matches its own `state` (constant-time compare). A callback
 * link carried to another browser (login CSRF: the attacker finishes the provider step as themselves and sends the victim the address) has no such cookie, so it is refused and never
 * signs that browser in as someone else. HttpOnly, SameSite=Lax (the provider's redirect back is a top-level GET, which Lax sends), cleared once the callback used it.
 * One cookie per sign-in (the name ends in a short digest of its state), so a second sign-in in another tab does not undo the first; at most SIGN_IN_BINDS_KEPT at once.
 * It lives twice the sign-in's ten minutes, so a sign-in left too long still reaches the pending check and reads "timeout", not "failed".
 * A digest of the state, not a stored nonce: the attacker knows their own nonce as well as their own state, so a nonce adds nothing; the guard is that no one else can set
 * this cookie in the victim's browser (`__Host-`, HttpOnly, no route that writes a cookie from request input).
 */
const SIGN_IN_BIND_COOKIE = "rovara_cloud_signin_";
const signInBindValue = (state: string) => createHash("sha256").update(`signin-bind.${state}`).digest("base64url");
const signInBindSuffix = (state: string) => createHash("sha256").update(`signin-bind-name.${state}`).digest("base64url").slice(0, 12);
const SIGN_IN_BIND_MAX_AGE_S = 20 * 60;
/** Sign-ins under way in one browser at once (tabs); starting one more drops the oldest cookies. */
const SIGN_IN_BINDS_KEPT = 3;
/** Where a join that can't go on lands: the join page's one sentence. */
const JOIN_UNUSABLE_PAGE = "/app/join?unusable=1";
/** A join Code refused because the person already belongs to another company (one company per person, for now). */
const JOIN_ELSEWHERE_PAGE = "/app/join?problem=elsewhere";
/** The join page's lookup: the invite link's token in, the company's name and a join ticket out. */
export const JOIN_PATH = "/v1/auth/browser/join";
/** AUTH-P1 (item 18): what went wrong with the last sign-in of this browser's join (the join ticket's cookie names it): the company, the invited address masked, the address signed in with. */
export const JOIN_PROBLEM_PATH = "/v1/auth/browser/join/problem";
/** A join ticket starts at most this many sign-ins in its ten minutes ("Sign in another way" keeps the ticket, so a wrong try is not the end of the invite; a loop is). */
export const JOIN_TICKET_TRIES = 6;
/** L4-SIGNIN: which sign-in buttons to show (Code's own configuration, two booleans). Public: the sign-in page asks before anyone is signed in. */
export const SIGN_IN_OFFER_PATH = "/v1/auth/browser/methods";
const SIGN_IN_TTL_MS = 10 * 60_000;

/** Only an app path may be returned to after sign-in, as the app's own returnPath allows. */
export function returnPath(value: string | null): string {
  // The same rule as the browser host's (packages/web/src/browser-host.ts returnPath): an app path only, and no encoded dot, slash or backslash and no "." segment, so a
  // browser that decodes or normalises the address can never turn it into another path (`/app/%2e%2e/...`) or another host.
  return value !== null && /^\/app(?:\/[A-Za-z0-9._~%/-]*)?(?:\?[A-Za-z0-9._~%=&-]*)?$/u.test(value) && !value.includes("..") && !value.includes("//") && !/%2e|%2f|%5c/iu.test(value)
    && !value.split("?", 1)[0]!.split("/").includes(".") ? value : "/app";
}

const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function json(status: number, body: unknown, headers: Record<string, string> = {}): CloudResponse {
  return { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers }, body: JSON.stringify(body) };
}
/** An answer that took this long is logged with its route's shape (`cloud.slow_route`). */
export const SLOW_ROUTE_MS = 500;
/** The path segments after which a route takes a name or id (a person, a secret, a connection, a page, an answer, a task), never a fixed word. */
const NAMED_AFTER = new Set(["members", "secrets", "connections", "pages", "answers", "tasks", "environment"]);
/** The fixed words a route path is made of (lowercase words and hyphens). Anything else in a path is a name or an id. */
const ROUTE_WORD = /^[a-z][a-z-]{0,39}$/u;
const ENVIRONMENT_WORDS = new Set(["scan", "session"]);
/**
 * A request path as a route shape: the project's name and every segment that is not one of a route's fixed words (an id, a person, an email, a secret's name) are left out, so a log line names the route and nothing of the person's.
 * `/org/members/<person>/role` is `/org/members/:id/role`; `/projects/<p>/environment/scan` keeps its word.
 */
export const routeShape = (apiPath: string): string => apiPath.replace(/^\/projects\/[^/]+/u, "/projects/:project").split("/")
  .map((segment, at, all) => {
    if (at === 0 || segment === ":project") return segment;
    const after = all[at - 1] ?? "";
    const named = NAMED_AFTER.has(after) && !(after === "environment" && ENVIRONMENT_WORDS.has(segment));
    return !named && ROUTE_WORD.test(segment) ? segment : ":id";
  }).join("/").slice(0, 120);

/** How many times a request runs when another server changed what it read meanwhile (StoreConflict, a refresh done elsewhere). */
const REQUEST_ATTEMPTS = 3;

/** Code's task page path, as the app's links name it (packages/ui/src/screens/project/learning-text.ts taskPageHref). */
export const CODE_TASK_PAGE = /^\/review\/[A-Za-z0-9_-]{1,100}\/task$/u;

function text(status: number, body: string, headers: Record<string, string> = {}): CloudResponse {
  return { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", ...headers }, body };
}
/** A request body as JSON; `null` (never a valid GitHub connect body) when it doesn't parse. */
const parsedBody = (body: string | undefined): unknown => {
  if (body === undefined || body === "") return undefined;
  try { return JSON.parse(body) as unknown; } catch { return null; }
};
const signInAgain = () => json(401, { error: { code: "AUTH_REQUIRED", message: "Your Rovara sign-in ended. Sign in again." } });

/** The handler; it answers undefined for a path that is not Cloud's (the app's pages and assets). */
export function createCloudHandler(options: CloudHandlerOptions): (request: CloudRequest) => Promise<CloudResponse | undefined> {
  const routes = options.routes ?? [...ROUTES, ...(options.company === undefined ? [] : [...COMPANY_ROUTES, ...AGENT_AI_ROUTES, ...MODEL_SOURCES_ROUTES, ...SPEND_LIMIT_ROUTES, ...SPEND_ROUTES, ...AI_ALLOWANCE_ROUTES]), ...(options.productAi === undefined ? [] : [...PRODUCT_AI_ROUTES, ...LEARNING_AI_ROUTES, ...BEDROCK_BYO_ROUTES])];
  const now = options.now ?? (() => new Date());
  const log = options.log ?? ((event) => { console.log(JSON.stringify(event)); });
  const presence = options.presence ?? new LocalPresenceBoard();
  // Every refresh goes through the store: one server at a time, and the new tokens saved before the retried call.
  options.client.useRefreshGuard(options.store);
  const cookie = (value: string, maxAge?: number) =>
    `${COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/${options.secureCookies ? "; Secure" : ""}${maxAge === undefined ? "" : `; Max-Age=${String(maxAge)}`}`;
  const sessionId = (request: CloudRequest) =>
    (request.headers.cookie ?? "").split(";").map((part) => part.trim().split("=")).find(([name]) => name === COOKIE)?.[1];

  const joinCookieName = hostPrefixed(options.secureCookies, JOIN_COOKIE), signInBindPrefix = hostPrefixed(options.secureCookies, SIGN_IN_BIND_COOKIE);
  const signInBindName = (state: string) => `${signInBindPrefix}${signInBindSuffix(state)}`;
  const joinCookie = (value: string, maxAge: number) =>
    `${joinCookieName}=${value}; HttpOnly; SameSite=Lax; Path=/${options.secureCookies ? "; Secure" : ""}; Max-Age=${String(maxAge)}`;
  const signInBindCookie = (name: string, value: string, maxAge: number) =>
    `${name}=${value}; HttpOnly; SameSite=Lax; Path=/${options.secureCookies ? "; Secure" : ""}; Max-Age=${String(maxAge)}`;
  const cookieNamed = (request: CloudRequest, name: string) =>
    (request.headers.cookie ?? "").split(";").map((part) => part.trim().split("=")).find(([key]) => key === name)?.[1];
  /** True only when this request carries the cookie of the browser that started the sign-in `state` (constant-time compare). */
  const startedHere = (request: CloudRequest, state: string) => state !== "" && sameText(cookieNamed(request, signInBindName(state)) ?? "", signInBindValue(state));
  /**
   * The answer that sends the browser on to Code for the sign-in `state`: its own binding cookie, and (when this browser already holds SIGN_IN_BINDS_KEPT or more) the oldest
   * others expired. A browser sends cookies of one path oldest first (RFC 6265 5.4), so the last ones in the header are the newest.
   */
  const toSignIn = (request: CloudRequest, url: string, state: string): CloudResponse => {
    const held = [...new Set((request.headers.cookie ?? "").split(";").map((part) => part.trim().split("=")[0] ?? "")
      .filter((name) => name.startsWith(signInBindPrefix) && /^[A-Za-z0-9_-]{12}$/u.test(name.slice(signInBindPrefix.length)) && name !== signInBindName(state)))];
    const dropped = held.slice(0, Math.max(0, held.length - (SIGN_IN_BINDS_KEPT - 1))).map((name) => signInBindCookie(name, "", 0));
    return { ...text(302, "", { location: url, "set-cookie": signInBindCookie(signInBindName(state), signInBindValue(state), SIGN_IN_BIND_MAX_AGE_S) }), ...(dropped.length === 0 ? {} : { cookies: dropped }) };
  };
  const unusable = (status = 404) => json(status, { error: { code: "INVITE_UNUSABLE", message: JOIN_UNUSABLE } });
  const appOrigin = new URL(options.origin).origin;
  // Guided onboarding PR 2: Connect GitHub (github-connect.ts).
  // L4-GH: the person's own GitHub account link; its return comes through the same callback (the cookie's binding names the flow).
  const githubLink = createGithubLink({ client: options.client, store: options.store, now, log, secureCookies: options.secureCookies });
  const github = createGithubConnect({ client: options.client, store: options.store, now, log, secureCookies: options.secureCookies, link: githubLink, ...(options.company === undefined ? {} : { companies: options.company.store, allowanceMicros: options.company.rovaraAiAllowanceMicros }) });
  // Guided onboarding PR 11: Add to Slack, the channel picker, Connect Linear and the team pick (slack-connect.ts, linear-connect.ts).
  const slack = createSlackConnect({ client: options.client, store: options.store, now, log, secureCookies: options.secureCookies, origin: options.origin });
  // The person's own Linear account link and the admin's list of who linked (linear-link.ts); its return comes through the Connect Linear callback (the cookie's binding names the flow).
  const linearLink = createLinearLink({ client: options.client, store: options.store, now, log, secureCookies: options.secureCookies, redirectUri: `${new URL(options.origin).origin}${LINEAR_CALLBACK_PATH}` });
  const linear = createLinearConnect({ client: options.client, store: options.store, now, log, secureCookies: options.secureCookies, origin: options.origin, link: linearLink });
  // The person's own Slack account link, its confirm page and the admin's "People linked" for Slack (slack-person-link.ts); the People confirm page (people-confirm.ts). No round trip, so no cookie binding.
  const slackPersonLink = createSlackPersonLink({ client: options.client, log });
  const peopleConfirm = createPeopleConfirm({ client: options.client, log });
  // DEC 254w: Connected sign-ins (sign-in-links.ts). Its return arrives at the registered sign-in callback, so the callback below asks `isReturn` first.
  const signInLinks = createSignInLinks({ client: options.client, store: options.store, now, log, expiredCookie: cookie("", 0) });
  // AUTH-IDENTITY / AUTH-SESSIONS / AUTH-JOIN (identity-link.ts, account-security.ts, join-requests.ts): the link offer (its return also arrives at the registered callback), the person's sessions and
  // sign-in alerts, and who can join a company. Their writes have passed the session CSRF check below before they are routed.
  const identityLink = createIdentityLink({ client: options.client, store: options.store, now, log, expiredCookie: cookie("", 0) });
  const accountSecurity = createAccountSecurity({ client: options.client, store: options.store, log, expiredCookie: cookie("", 0) });
  const joinRequests = createJoinRequests({ client: options.client, store: options.store, log, expiredCookie: cookie("", 0) });
  // L4-SRC-SL: the person's own "Don't learn from my Slack messages" switch (lessons-slack-switch.ts).
  const lessonsSlackSwitch = createLessonsSlackSwitch({ client: options.client, log });

  /**
   * The join page's lookup (onboarding-routes.ts): same origin only (a page elsewhere can't start a join for someone), JSON, small. A usable
   * invite answers the company's name and keeps a single-use join ticket, in an HttpOnly cookie, for "Sign in to join".
   */
  async function joinLookup(request: CloudRequest): Promise<CloudResponse> {
    if (request.headers.origin !== appOrigin || !(request.headers["content-type"] ?? "").startsWith("application/json") || (request.body ?? "").length > 256) return unusable(403);
    let body: unknown;
    try { body = JSON.parse(request.body ?? ""); } catch { return unusable(); }
    const token = body !== null && typeof body === "object" && !Array.isArray(body) && Object.keys(body).length === 1 ? linkToken((body as { invite?: unknown }).invite) : undefined;
    const invite = token === undefined ? undefined : await usableInvite(options.company?.store, inviteTokenHash(token), now().getTime());
    if (invite === undefined) return unusable();
    const ticket = randomBytes(32).toString("base64url"), key = ticketKey();
    // Code's secret rides in the ticket sealed under the cookie's key: the store never holds it readable, and it is never logged.
    await options.store.putPending(`join.${ticket}`, {
      verifier: "", returnTo: "/app", at: now().getTime(), invite: invite.tokenHash, joinTicket: true, ...(invite.codeSecret === true ? { sealedSecret: sealSecret(token!, key, ticket) } : {}),
    });
    return json(200, { companyName: invite.companyName ?? "your company" }, { "set-cookie": joinCookie(`${ticket}.${key}`, SIGN_IN_TTL_MS / 1000) });
  }

  /**
   * "Sign in to join": the ticket from the cookie, the invite checked again, and Code's sign-in with the invite's company.
   * AUTH-P1 (item 18): the ticket SURVIVES the sign-in it starts, so a refused one (the wrong email, an account with none verified) is not the end of the invite: "Sign in another way" starts
   * another from the same ticket. It still lives only ten minutes from the link's lookup, only in the browser whose cookie holds its key, for at most JOIN_TICKET_TRIES sign-ins, and it ends the
   * moment the invite is taken. It carries no authority of its own: Code takes a person in only on the invite's secret AND a verified email that equals the invited one, every time.
   */
  async function joinSignIn(request: CloudRequest): Promise<CloudResponse> {
    const [, ticket, key] = JOIN_TICKET.exec(cookieNamed(request, joinCookieName) ?? "") ?? [];
    const clear = joinCookie("", 0);
    const kept = ticket !== undefined ? await options.store.takePending(`join.${ticket}`) : undefined;
    const fresh = kept !== undefined && kept.joinTicket === true && kept.invite !== undefined && now().getTime() - kept.at <= SIGN_IN_TTL_MS && (kept.tries ?? 0) < JOIN_TICKET_TRIES;
    const invite = fresh ? await usableInvite(options.company?.store, kept.invite!, now().getTime()) : undefined;
    // An invite whose link is Code's secret joins only with that secret, opened from the ticket and matching the invite's hash.
    const secret = invite?.codeSecret === true ? openSecret(kept!.sealedSecret, key!, ticket!) : undefined;
    if (invite === undefined || (invite.codeSecret === true && (secret === undefined || inviteTokenHash(secret) !== invite.tokenHash))) {
      return text(302, "", { location: JOIN_UNUSABLE_PAGE, "set-cookie": clear });
    }
    // The ticket stays for the next try, counted, and with the last refusal forgotten (a new sign-in is under way).
    const next = { ...kept!, tries: (kept!.tries ?? 0) + 1 };
    delete next.joinProblem;
    await options.store.putPending(`join.${ticket!}`, next);
    // L4-SIGNIN: the browser's remembered Slack workspace is a hint only (Code re-checks it and passes it to Slack alone), as are the method a button named and GitHub's account chooser (re-checked by
    // startSignIn); the invite is checked as before.
    const slackTeam = slackWorkspaceHint(request.query.get("slack_team"));
    const method = request.query.get("method");
    const { url, state, pending } = options.client.startSignIn("/app", now().getTime(), {
      company: invite.companyId, invite: invite.tokenHash, ...(secret === undefined ? {} : { inviteSecret: secret }), ...(slackTeam === undefined ? {} : { slackTeam }),
      ...(method === "slack" || method === "github" ? { method } : {}),
      ...(request.query.get("prompt") === "select_account" && request.query.getAll("prompt").length === 1 ? { prompt: "select_account" } : {}),
    });
    await options.store.putPending(state, bindJourney({ ...pending, ticket: ticket! }));
    return toSignIn(request, url, state);
  }

  /**
   * What the join page says after Code refused a sign-in over the invited email: the company, the invited address masked, and the address that signed in. Only for the browser whose cookie
   * holds the ticket, and only while the ticket and its invite live. Nothing else leaves; never the token or the invited address whole.
   */
  async function joinProblem(request: CloudRequest): Promise<CloudResponse> {
    const none = () => json(404, { error: { code: "INVITE_UNUSABLE", message: JOIN_UNUSABLE } });
    const [, ticket] = JOIN_TICKET.exec(cookieNamed(request, joinCookieName) ?? "") ?? [];
    const kept = ticket !== undefined ? await options.store.takePending(`join.${ticket}`) : undefined;
    if (kept === undefined || kept.joinTicket !== true || kept.invite === undefined || now().getTime() - kept.at > SIGN_IN_TTL_MS) return none();
    await options.store.putPending(`join.${ticket!}`, kept);
    const invite = await usableInvite(options.company?.store, kept.invite, now().getTime());
    if (invite === undefined || kept.joinProblem === undefined) return none();
    return json(200, {
      kind: kept.joinProblem.kind, companyName: invite.companyName ?? "your company", invitedEmail: maskedEmail(invite.email),
      ...(kept.joinProblem.signedInEmail === undefined ? {} : { signedInEmail: kept.joinProblem.signedInEmail }),
    });
  }

  /** Keeps what Code refused (and who signed in) on the join ticket the sign-in came from. A ticket that is gone or spent is left alone: the page then has only the fixed words. */
  async function noteJoinProblem(ticket: string | undefined, kind: "mismatch" | "unverified" | "elsewhere", signedInEmail: string | undefined): Promise<void> {
    if (ticket === undefined) return;
    const kept = await options.store.takePending(`join.${ticket}`);
    if (kept === undefined || kept.joinTicket !== true) return;
    await options.store.putPending(`join.${ticket}`, { ...kept, joinProblem: { kind, ...(signedInEmail === undefined ? {} : { signedInEmail }) } });
  }

  /**
   * After a join's sign-in: the invite is marked taken only when Code put the person in the invite's company AND says this sign-in joined by
   * an invite (`joinedByInvite`, DEC 254h). Where the person lands.
   */
  async function finishJoin(inviteHash: string, access: NonNullable<Parameters<typeof companyOf>[0]>, developerId: string): Promise<string> {
    const invite = await usableInvite(options.company?.store, inviteHash, now().getTime());
    if (invite === undefined || companyOf(access)?.companyId !== invite.companyId || access.joinedByInvite !== true) {
      log({ event: "cloud.invite_join_refused", developerId });
      return JOIN_UNUSABLE_PAGE;
    }
    try {
      await options.company!.store.updateInvite({ ...invite, state: "accepted", revision: invite.revision + 1, acceptedAt: now().toISOString(), acceptedBy: developerId }, { revision: invite.revision, state: "pending" });
      log({ event: "cloud.invite_accepted", inviteId: invite.inviteId, companyId: invite.companyId, developerId });
    } catch {
      // Code already admitted the person; the invite stays pending until it expires. Fixed words only.
      log({ event: "cloud.invite_accept_failed", inviteId: invite.inviteId });
    }
    return "/app?joined=1";
  }

  /** Callback writes can commit without an answer. Never redirect that result to a failure/start-again page. */
  async function callbackAnswer(run: () => Promise<{ location: string; setCookie?: string }>, clearCookie?: string): Promise<CloudResponse> {
    const headers = { "referrer-policy": "no-referrer", "cache-control": "no-store" };
    try {
      const back = await run();
      return text(302, "", { ...headers, location: back.location, ...(back.setCookie === undefined ? {} : { "set-cookie": back.setCookie }) });
    } catch (error) {
      if (!isCodeOutcomeUnknown(error)) throw error;
      return json(error.status, error.body, { ...headers, ...(clearCookie === undefined ? {} : { "set-cookie": clearCookie }) });
    }
  }

  const dispatch = async (request: CloudRequest): Promise<CloudResponse | undefined> => {
    const { method, path } = request;
    if (path === POLICY_HOOK_PATH && options.policyHook !== undefined) return options.policyHook(request);
    if (path === GITHUB_CALLBACK_PATH && method === "GET") {
      return callbackAnswer(() => github.callback(request.query, cookieNamed(request, GITHUB_CONNECT_COOKIE), sessionId(request)),
        `${GITHUB_CONNECT_COOKIE}=; HttpOnly; SameSite=Lax; Path=/api/connect/github${options.secureCookies ? "; Secure" : ""}; Max-Age=0`);
    }
    if (path === SLACK_CALLBACK_PATH && method === "GET") {
      return callbackAnswer(() => slack.callback(request.query, cookieNamed(request, connectCookieName("slack")), sessionId(request)),
        `${connectCookieName("slack")}=; HttpOnly; SameSite=Lax; Path=/api/connect/slack${options.secureCookies ? "; Secure" : ""}; Max-Age=0`);
    }
    if (path === LINEAR_CALLBACK_PATH && method === "GET") {
      return callbackAnswer(() => linear.callback(request.query, cookieNamed(request, connectCookieName("linear")), sessionId(request)),
        `${connectCookieName("linear")}=; HttpOnly; SameSite=Lax; Path=/api/connect/linear${options.secureCookies ? "; Secure" : ""}; Max-Age=0`);
    }
    if (path === JOIN_PATH && method === "POST") return joinLookup(request);
    if (path === JOIN_PROBLEM_PATH && method === "GET") return joinProblem(request);
    if (path === SIGN_IN_OFFER_PATH && method === "GET") return json(200, await options.client.signInOffer());
    if (path === "/v1/auth/browser/authorize" && method === "GET" && request.query.get("join") === "1") return joinSignIn(request);
    if (path === "/v1/auth/browser/authorize" && method === "GET") {
      // L4-SIGNIN: `method` (the page's own "Sign in with Slack" / "Sign in with GitHub" button) and `slack_team` (the workspace the browser remembers) are passed on
      // only when they have exactly the allowed shape; Code checks them again, and nothing here or at the callback trusts either to say who signed in.
      const method = request.query.get("method");
      const slackTeam = slackWorkspaceHint(request.query.get("slack_team"));
      const { url, state, pending } = options.client.startSignIn(returnPath(request.query.get("return_to")), now().getTime(), {
        ...(method === "slack" || method === "github" ? { method } : {}), ...(slackTeam === undefined ? {} : { slackTeam }),
        ...(request.query.get("prompt") === "select_account" && request.query.getAll("prompt").length === 1 ? { prompt: "select_account" } : {}),
      });
      await options.store.putPending(state, bindJourney(pending));
      return toSignIn(request, url, state);
    }
    if (path === options.callbackPath && method === "GET" && identityLink.isReturn(request.query)) {
      // The link offer's proof coming back: the code in this address is used here and never shown to a page (identity-link.ts). It goes on only for the browser whose sign-in started it.
      return callbackAnswer(() => identityLink.callback(request.query, sessionId(request)));
    }
    if (path === options.callbackPath && method === "GET" && signInLinks.isReturn(request.query)) {
      // A connected sign-in's return, never a sign-in: it goes on only for the browser whose sign-in started it.
      // The request URL carried link_code: neither a redirect nor an unknown answer may cache or forward it.
      return callbackAnswer(() => signInLinks.callback(request.query, sessionId(request)));
    }
    if (path === options.callbackPath && method === "GET") {
      const state = request.query.get("state") ?? "";
      // SIGNIN-BIND: only the browser that started this sign-in may finish it. Checked before the sign-in is taken, so a stray request can't spend it.
      if (!startedHere(request, state)) return text(302, "", { location: signInProblemPage("failed"), "cache-control": "no-store", "referrer-policy": "no-referrer" });
      // A join ticket is never a sign-in under way.
      const pending = state.startsWith("join.") || state.startsWith("github.") || state.startsWith("connect.") || state.startsWith("link.") || state.startsWith("idlink.") ? undefined : await options.store.takePending(state);
      if (pending === undefined || pending.joinTicket === true || pending.github !== undefined || pending.connect !== undefined || pending.link !== undefined || pending.identityLink !== undefined || now().getTime() - pending.at > SIGN_IN_TTL_MS) return text(302, "", { location: signInProblemPage("timeout"), "cache-control": "no-store", "referrer-policy": "no-referrer" });
      const refused = request.query.get("error");
      // The discriminator is accepted only for Code's fixed access_denied response and a live pending invite.
      // It selects explanatory copy only; authorization still requires a fresh lookup and a successful Code join.
      const inviteError = request.query.getAll("invite_error");
      if (refused === "access_denied" && pending.invite !== undefined && inviteError.length === 1 && (inviteError[0] === "mismatch" || inviteError[0] === "unverified" || inviteError[0] === "elsewhere")) {
        // The refusal is kept on the join ticket this sign-in came from (the page reads it through JOIN_PROBLEM_PATH), with the address that signed in (Code names it on a mismatch only); the ticket stays so
        // "Sign in another way" can try again. Never in the address or the log. Only the browser that started the sign-in gets here (the callback's cookie check above), so a sign-in link carried to another
        // browser can never write that browser's person (their verified email) onto someone else's ticket.
        if (pending.ticket !== undefined) await noteJoinProblem(pending.ticket, inviteError[0], inviteError[0] === "mismatch" ? signedInEmailOf(request.query.get("signed_in_email")) : undefined);
        // "elsewhere": the invited person already belongs to another company (a newer Code says so; today's Code words it as "not invited", the generic page below).
        return text(302, "", { location: inviteError[0] === "elsewhere" ? JOIN_ELSEWHERE_PAGE : `/app/join?email=${inviteError[0]}`, "cache-control": "no-store", "referrer-policy": "no-referrer" });
      }
      // Other errors (including duplicate, forged or unknown discriminators) remain generic and never reach page copy.
      // A join Code refused because the person is in another company says so; any other join refusal is the one "can't be used" page.
      if (refused !== null && pending.invite !== undefined) return text(302, "", { location: /already a member of another company/iu.test(request.query.get("error_description") ?? "") ? JOIN_ELSEWHERE_PAGE : JOIN_UNUSABLE_PAGE });
      // A refused sign-in is the app's sign-in page, with the reason in the app's words (cancelled is not "no longer a member").
      if (refused !== null) return text(302, "", { location: signInProblemPage(refusalProblem(request.query), returnPath(pending.returnTo)), "cache-control": "no-store", "referrer-policy": "no-referrer" });
      try {
        const signedIn = await options.client.finishSignIn(request.query.get("code") ?? "", pending);
        const id = randomBytes(32).toString("base64url");
        await options.store.create(id, {
          accessToken: signedIn.accessToken, ...(signedIn.refreshToken === undefined ? {} : { refreshToken: signedIn.refreshToken }),
          access: signedIn.access, csrf: randomBytes(32).toString("base64url"), signedInAt: now().toISOString(),
        });
        identifyFunnel(signedIn.access, pending);
        log({ event: "cloud.signed_in", developerId: signedIn.access.developerId, projects: signedIn.access.projects.length });
        // Rovara-cloud#39: a name changed since this person's sessions were written (chosen in Code, or a provider's) reaches them now. Best effort.
        try {
          const renamedSessions = await renameInSessions(options.work, signedIn.access.developerId, signedIn.access.displayName);
          if (renamedSessions > 0) log({ event: "cloud.sessions_renamed", developerId: signedIn.access.developerId, sessions: renamedSessions });
        } catch (error) {
          log({ event: "cloud.sessions_rename_failed", developerId: signedIn.access.developerId, error: error instanceof Error ? error.name : "unknown" });
        }
        const landing = pending.invite === undefined ? pending.returnTo : await finishJoin(pending.invite, signedIn.access, signedIn.access.developerId);
        // The invite is taken (or this sign-in's join failed after Code admitted the person): the join ticket has done its work either way.
        if (pending.ticket !== undefined && landing === "/app?joined=1") await options.store.takePending(`join.${pending.ticket}`);
        return text(302, "", { location: landing, "set-cookie": cookie(id) });
      } catch (error) {
        // Code's access check stayed throttled: busy, not failed. Nothing was signed in.
        if (isSignInBusy(error)) return text(302, "", { location: signInProblemPage("busy", returnPath(pending.returnTo)), "cache-control": "no-store", "referrer-policy": "no-referrer" });
        if (error instanceof CodeError) return text(302, "", { location: signInProblemPage("failed", returnPath(pending.returnTo)), "cache-control": "no-store", "referrer-policy": "no-referrer" });
        throw error;
      }
    }
    // Rovara-cloud#314: after the sign-out POST, the browser comes here and goes on through Code's end-session, which ends the sign-in provider's own
    // session, and back to the signed-out page. Without it, the next Sign in found Cognito's session and signed the same person straight back in.
    // It reads no session and takes no input: the address it sends the browser to is fixed.
    if (path === "/v1/auth/browser/end-session" && method === "GET") {
      // `reason=switch` (the person chose "Use another sign-in method") is the only other word; anything else is "ended".
      return text(302, "", { location: options.client.endSessionUrl(`${appOrigin}/app/signed-out?reason=${request.query.get("reason") === "switch" ? "switch" : "ended"}`), "cache-control": "no-store", "referrer-policy": "no-referrer" });
    }
    if (path === "/v1/auth/browser/sign-out" && method === "POST") {
      const id = sessionId(request);
      const session = id === undefined ? undefined : await options.store.get(id);
      // A live sign-in with a wrong or missing CSRF value is refused and kept: the cookie is not cleared, so a page that guessed wrong (or a forged request) neither signs the person out nor
      // makes their browser forget it. No sign-in at all (no cookie, an unknown or ended one) is already signed out: 204 and the cookie is cleared, as before.
      if (id !== undefined && session !== undefined && !sameText(request.headers["x-rovara-csrf"] ?? "", session.csrf)) {
        return json(403, { error: { code: "CSRF_INVALID", message: "Refresh the page and try again." } });
      }
      if (id !== undefined && session !== undefined) {
        await options.store.delete(id);
        options.client.forgetAccess(session);
        // The sign-in ends at Code too, so the tokens are no use to anyone who copied them.
        const revoked = await options.client.revoke(session);
        log({ event: revoked ? "cloud.signed_out" : "cloud.revoke_failed", developerId: session.access.developerId });
      }
      return text(204, "", { "set-cookie": cookie("", 0) });
    }
    const approval = APPROVAL_PATH.exec(path);
    if (approval !== null && (method === "GET" || method === "POST")) {
      // A page the browser opens directly, so a missing sign-in answers a page, not JSON.
      const id = sessionId(request);
      const session = id === undefined ? undefined : await options.store.get(id);
      if (id === undefined || session === undefined) return signInPage();
      const form = method === "POST" && (request.headers["content-type"] ?? "").startsWith("application/x-www-form-urlencoded") ? new URLSearchParams(request.body ?? "") : undefined;
      const answeredBefore = codeWritesAnswered(session);
      const unknownApproval = () => page(503, "Decision outcome unknown", `<h1>Decision outcome unknown</h1><p>The decision's outcome is unknown. Check the session before trying again.</p><p><a href="/s/${approval[1]!}">Check the session</a></p>`);
      try {
        const answer = await approvalRoute({ client: options.client, session, work: companyScopedWork(options.work, () => companyOf(session.access)?.companyId), origin: options.origin }, approval[1]!, method, request.headers, form);
        if (session.changed === true) {
          delete session.changed;
          await options.store.save(id, session);
        }
        if (codeWritesAnswered(session) !== answeredBefore && answer.status >= 400 && answer.status < 500) return unknownApproval();
        if (method === "POST" && answer.status === 303) log({ event: "cloud.plan_decided", sessionId: approval[1], decision: form?.get("decision") });
        return answer;
      } catch (error) {
        if (codeWritesAnswered(session) !== answeredBefore) return unknownApproval();
        if (error instanceof SignInEnded) {
          await options.store.delete(id);
          options.client.forgetAccess(session);
          return signInPage();
        }
        throw error;
      }
    }
    // Code's own task page (`/review/<task>/task`), which the app links to where Cloud has no page of its own, such as a lesson's
    // source task. It lives on Code, so the browser goes there; Code asks the person to sign in to it if they haven't.
    if (CODE_TASK_PAGE.test(path) && (method === "GET" || method === "HEAD")) return text(302, "", { location: `${options.client.baseUrl}${path}` });
    if (!path.startsWith("/v1/web/")) return undefined;

    const id = sessionId(request);
    let session = id === undefined ? undefined : await options.store.get(id);
    if (id === undefined || session === undefined) return json(401, { error: { code: "AUTH_REQUIRED", message: "Sign in to continue." } });
    if (method !== "GET" && method !== "HEAD" && !sameText(request.headers["x-rovara-csrf"] ?? "", session.csrf)) {
      return json(403, { error: { code: "CSRF_INVALID", message: "Refresh the page and try again." } });
    }
    identifyFunnel(session.access);
    const apiPath = path.slice("/v1/web".length);
    // DEC 285: after Code answered a write, no local record/projection/save failure
    // may say the action was refused. Keep this evidence for the final session save too.
    let writeAnswered = false;
    async function afterForward<T extends RouteAnswer>(using: CodeSession, call: () => Promise<T>): Promise<T> {
      const before = codeWritesAnswered(using);
      try {
        const answer = await call();
        if (codeWritesAnswered(using) !== before && answer.status >= 400 && answer.status < 500) throw codeOutcomeUnknown();
        return answer;
      } finally {
        writeAnswered ||= codeWritesAnswered(using) !== before;
      }
    }
    // Guided onboarding PR 2: the GitHub connect routes need this sign-in's cookie (the binding and the kept outcome are keyed by it).
    const githubCall: (() => Promise<GithubAnswer>) | undefined =
      method === "POST" && apiPath === GITHUB_APP_PATHS.start ? () => github.start(session!, id, parsedBody(request.body))
        : method === "POST" && apiPath === GITHUB_APP_PATHS.result ? () => github.result(session!, id)
          : method === "POST" && apiPath === GITHUB_APP_PATHS.choose ? () => github.choose(session!, id, parsedBody(request.body))
            : method === "GET" && apiPath === GITHUB_APP_PATHS.connections ? () => github.connections(session!)
              // Guided onboarding PR 12b: disconnect one of the company's GitHub accounts (company owner only).
              : method === "DELETE" && GITHUB_DISCONNECT_PATH.test(apiPath) ? () => github.disconnect(session!, GITHUB_DISCONNECT_PATH.exec(apiPath)![1]!, parsedBody(request.body)) : undefined;
    // Guided onboarding PR 11: Slack and Linear (the start and result routes need this sign-in's cookie, as GitHub's).
    const connectRoute = githubCall === undefined ? slack.route(method, apiPath, request.query) ?? linear.route(method, apiPath) ?? linearLink.route(method, apiPath) ?? slackPersonLink.route(method, apiPath) ?? peopleConfirm.route(method, apiPath) ?? signInLinks.route(method, apiPath) ?? identityLink.route(method, apiPath) ?? accountSecurity.route(method, apiPath) ?? joinRequests.route(method, apiPath) ?? lessonsSlackSwitch.route(method, apiPath) ?? githubLink.route(method, apiPath) : undefined;
    const connectCall = githubCall ?? (connectRoute === undefined ? undefined : () => connectRoute(session!, id, parsedBody(request.body)));
    if (connectCall !== undefined) {
      try {
        let answer: GithubAnswer;
        const writesBefore = codeWritesSent(session);
        try {
          answer = await afterForward(session, connectCall);
        } catch (error) {
          // Another server refreshed this sign-in first (its refresh token was used once): run once more on what the store holds, as the route loop does.
          if (writeAnswered) throw codeOutcomeUnknown();
          if (!(error instanceof SignInEnded)) throw error;
          if (codeWritesSent(session) !== writesBefore) throw codeOutcomeUnknown();
          const stored = await options.store.get(id);
          if (stored === undefined || stored.refreshToken === session.refreshToken) throw error;
          session = stored;
          answer = await afterForward(session, connectCall);
        }
        if (session.changed === true) {
          delete session.changed;
          await options.store.save(id, session);
        }
        return json(answer.status, answer.body, answer.setCookie === undefined ? {} : { "set-cookie": answer.setCookie });
      } catch (error) {
        if (writeAnswered) { const unknown = codeOutcomeUnknown(); return json(unknown.status, unknown.body); }
        if (error instanceof SignInEnded) {
          await options.store.delete(id);
          options.client.forgetAccess(session);
          return signInAgain();
        }
        if (isCodeOutcomeUnknown(error)) return json(error.status, error.body);
        throw error;
      }
    }
    for (const route of routes) {
      if (route.method !== method) continue;
      const match = route.path.exec(apiPath);
      if (match === null) continue;
      const startRequestRead = method === "GET" && /^\/task-start-requests(?:\/|$)/u.test(apiPath);
      const disconnectPreview = method === "POST" && apiPath === "/github/disconnect-preview";
      const serverReadDeadline = startRequestRead || disconnectPreview ? Date.now() + SERVER_READ_CALL_MS : undefined;
      if (startRequestRead && request.body !== undefined && request.body !== "") return json(400, { error: { code: "CONFIG_INVALID", message: "That start request is invalid." } });
      let body: unknown;
      try {
        body = request.body === undefined || request.body === "" ? undefined : JSON.parse(request.body);
      } catch {
        return json(400, { error: { code: "CONFIG_INVALID", message: disconnectPreview ? "That disconnect preview is invalid." : "The request body isn't valid JSON." } });
      }
      try {
        let answer: RouteAnswer | undefined;
        const routeStarted = Date.now();
        // Another server may change a session between a route's read and its write (StoreConflict), or refresh this sign-in's
        // tokens first: Code's refresh tokens work once, so this server's refresh then fails. Either way the request runs
        // again on what the store holds now, a few times at most.
        for (let attempt = 1; answer === undefined; attempt += 1) {
          const using = session;
          const writesBefore = codeWritesSent(using);
          try {
            answer = await afterForward(using, () => route.answer({
              method: route.method,
              ...(apiPath === "/companies" ? { network: networkBucket(request.headers["x-rovara-viewer-ip"], options.publicSignupKey) } : {}),
              ...(serverReadDeadline === undefined ? {} : { serverReadDeadline }),
              client: options.client, session: using, params: match.slice(1).map((part) => decodeURIComponent(part)), query: request.query, body, org: options.org, now,
              // Cloud's sessions as the person's company sees them, by the company Code named in its latest access check for this sign-in (kept
              // with the stored sign-in). Not asked afresh on every session route: a person is in one company, a change of company is a new
              // sign-in, and every route that shows or changes a session's data asks Code for its task first (Code checks the company live).
              work: companyScopedWork(options.work, () => companyOf(using.access)?.companyId), origin: options.origin, presence, ...(options.audit === undefined ? {} : { audit: options.audit }), ...(options.company === undefined ? {} : { company: options.company }),
              ...(options.productAi === undefined ? {} : { productAi: options.productAi }),
              log,
            }));
          } catch (error) {
            if (writeAnswered) throw codeOutcomeUnknown();
            // A local-only conflict can be retried. Once Code received a write, re-entering
            // the route can send it twice or turn a later refusal into a false no-write answer.
            if ((error instanceof StoreConflict || error instanceof SignInEnded) && codeWritesSent(using) !== writesBefore) throw codeOutcomeUnknown();
            if (attempt >= REQUEST_ATTEMPTS) throw error;
            if (error instanceof StoreConflict) continue;
            if (!(error instanceof SignInEnded)) throw error;
            const stored = await options.store.get(id);
            if (stored === undefined || stored.refreshToken === using.refreshToken) throw error;
            session = stored;
          }
        }
        // U1 (the front door): which route is slow was not in any log (a Lambda report names no path). One fixed-shape line per answer that took half a second or more: the route's shape (no ids, no project name), its status and its milliseconds.
        const tookMs = Date.now() - routeStarted;
        if (tookMs >= SLOW_ROUTE_MS) log({ event: "cloud.slow_route", method, path: routeShape(apiPath), status: answer.status, ms: tookMs });
        const retried = /^\/sessions\/(ses_[0-9a-z]{20})\/retry$/u.exec(apiPath);
        if (method === "POST" && retried !== null && answer.status === 200) log({ event: "cloud.reviews_retried", sessionId: retried[1] });
        if (session.changed === true) {
          delete session.changed;
          await options.store.save(id, session);
        }
        // A file (an evidence picture): fixed headers the route chose, never Code's own, and never JSON.
        if (answer.file !== undefined) return { status: answer.status, headers: { "cache-control": "no-store", ...answer.file.headers, "content-type": answer.file.contentType }, body: Buffer.from(answer.file.bytes).toString("base64"), isBase64Encoded: true };
        observeRoute(method, apiPath, body, answer);
        return json(answer.status, answer.body, answer.headers);
      } catch (error) {
        // A final session-save error is after the same write boundary.
        if (writeAnswered) { const unknown = codeOutcomeUnknown(); return json(unknown.status, unknown.body); }
        if (error instanceof SignInEnded) {
          await options.store.delete(id);
          options.client.forgetAccess(session);
          return signInAgain();
        }
        if (error instanceof CodeError) observeRoute(method, apiPath, body, { status: error.status, body: {} });
        // Code's own refusal (403, 404, 409 …) reaches the app as Code worded it.
        if (error instanceof CodeError) return json(error.status, error.body ?? { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara Code didn't answer." } });
        throw error;
      }
    }
    log({ event: "cloud.route_not_on_code", method, path: `/v1/app${apiPath}` });
    return json(501, { error: { code: "NOT_ON_CODE_YET", message: `/v1/app${apiPath} isn't connected to Rovara Code yet.` } });
  };
  return async (request) => {
    const answer = await withFunnel(options.funnel, request, appOrigin, options.secureCookies, now().getTime(), () => dispatch(request));
    // SIGNIN-BIND: the sign-in's cookie is spent by the callback it matched (and only then: a request that didn't match leaves another sign-in's cookie alone).
    if (answer === undefined || request.method !== "GET" || request.path !== options.callbackPath) return answer;
    const state = request.query.get("state") ?? "";
    if (!startedHere(request, state)) return answer;
    const spent = signInBindCookie(signInBindName(state), "", 0);
    return answer.headers["set-cookie"] === undefined ? { ...answer, headers: { ...answer.headers, "set-cookie": spent } } : { ...answer, cookies: [...(answer.cookies ?? []), spent] };
  };
}
