// Rovara Cloud as a sign-in client of a Rovara Code install (Code specs 063, 065, 066): it signs people in through
// Code with PKCE and its own secret, then calls Code's API as the signed-in person with their token. Every call that
// answers 401 refreshes the token once; only GET/HEAD may be sent again.
import { createHash, randomBytes } from "node:crypto";
import type { SecretReader } from "./client-secret.js";
import type { CodeSession, RefreshGuard } from "./sessions.js";
import type { GithubPending } from "./github-connect.js";
import type { ConnectPending } from "./connect-flow.js";
import type { LinkPending } from "./sign-in-links.js";
import type { IdentityLinkPending } from "./identity-link.js";
import { ACCESS_TTL_MS, TASK_LIST_LONG_TTL_MS, TaskListCache, taskListKey } from "./task-list-cache.js";

/** L4-SIGNIN: a Slack workspace id as Slack names one (a "T", then 6 to 15 capital letters or digits). The one shape the hint may have, here, in Code and in the browser. */
const SLACK_WORKSPACE_HINT = /^T[A-Z0-9]{6,15}$/u;
export const slackWorkspaceHint = (value: unknown): string | undefined => (typeof value === "string" && SLACK_WORKSPACE_HINT.test(value) ? value : undefined);

export interface CodeClientOptions {
  /** The Code install's API, such as https://abc.execute-api.us-east-1.amazonaws.com. */
  baseUrl: string;
  clientId: string;
  /** The secret itself (this computer), or a reader that fetches it when needed (deployed: Secrets Manager). */
  clientSecret: string | SecretReader;
  /** Where Code sends the person back after sign-in: exactly a registered redirect URL, or a loopback one. */
  redirectUri: string;
  /** What Cloud asks to do as the person (spec 065); Code keeps only what the registration allows. */
  scopes: string;
  fetch?: typeof fetch;
  /** How long a read waits before its one retry after Code (or the gateway in front of it) answered 429, in milliseconds. Default 300 to 800, so calls made together do not retry together. */
  busyBackoffMs?: () => number;
  /** The most second tries after a 429 this client (one per Lambda instance) makes together: a bucket of `capacity` that refills `perSecond` each second. Beyond it a throttled read is answered "busy" at once, so a burst does not double. Default: BUSY_RETRY_BUDGET. */
  busyRetryBudget?: { capacity: number; perSecond: number };
  /** How long Code's access answer is kept per login, in milliseconds. Default ACCESS_TTL_MS; 0 asks Code every time (tests that change a person's company or role between two calls). */
  accessKeptMs?: number;
  /** How long Home's, Live's and the overview's task reads are kept per login, in milliseconds. Default TASK_LIST_LONG_TTL_MS; 0 reads Code every time (tests that change a task between two reads). */
  screenReadsKeptMs?: number;
}
/** The default shared allowance of second tries after a gateway 429, per client: about 8 at once, then 2 a second (a burst of 165 calls with 15% throttled asks again for 8, not 25). */
export const BUSY_RETRY_BUDGET = { capacity: 8, perSecond: 2 } as const;
/** The wait before a throttled read's one second try when no wait is injected: 300 ms plus up to 1.2 s at random (calls throttled together do not come back together). */
const busyWaitMs = (): number => 300 + Math.floor(Math.random() * 1200);

/** Who the person is and what they can use (Code's access check, spec 063 FR-004). */
export interface CodeAccess {
  developerId: string;
  displayName: string;
  /** True once the person chose their own name in Code (PrepLabsAI/Rovara#634). An older Code leaves it out. */
  nameChosen?: boolean;
  /** Install administrator (Code's own meaning). Never the company role: company-caller.ts reads `companyRole` for that. */
  administrator: boolean;
  /** The person's company (the isolation boundary, plan 2.4), from live membership (Code PR #820). Absent: Code names no company, and Cloud refuses company routes. */
  companyId?: string;
  /** The person's role in that company (Code PR #820). */
  companyRole?: string;
  /** The company's own name, when Code keeps one. */
  companyName?: string;
  /** True only when this session's sign-in spent an invite secret or a pre-approval for the session's company (Code PR #826). */
  joinedByInvite?: boolean;
  /** L4-SIGNIN: the Slack workspace id of this person's own Slack sign-in (Code's record), for the browser's "last workspace" hint. Absent on a sign-in that was not Slack's, or an older Code. */
  slackTeamId?: string;
  /** AUTH-P1 (Code API 1.42): how THIS sign-in signed in, the verified email of the identity that did, and (a Slack sign-in) its workspace's name, for the "Signed in as" strip. All optional: an older Code leaves them out. */
  githubSignup?: boolean;
  signInMethod?: "slack" | "github" | "oidc";
  signInEmail?: string;
  slackTeamName?: string;
  projects: Array<{ name: string; access: string }>;
  notices: string[];
}

/** A failed call to Code, carrying Code's own status and error body so the route can pass them on. */
export class CodeError extends Error {
  constructor(readonly status: number, readonly body: unknown) {
    super(`Rovara Code answered ${String(status)}`);
  }
}

/** Internal dispatch history, never stored with the session. The handler must not re-enter a route after a Code write. */
const mayResendCodeCall = (method: string, path: string): boolean => method === "GET" || method === "HEAD" || (method === "POST" && path.split("?", 1)[0] === "/v1/dev/access");
/**
 * The owner moves of a task that Code answers once per request id (`send-back`, `review-findings`, `review`: a repeat with the same id answers what the first one did and writes nothing; the same id with other words is
 * refused). A 401 on one of them is the sign-in refusing the call before Code looks at it, so after a successful token refresh the SAME call, with the SAME request id, is sent once more. Every other write is never
 * resent (the id alone is not enough where permission is checked before the receipt: `code-client-no-blind-resend.test.ts`). Beta 2026-11-30: a press on an expired access token answered "outcome unknown"
 * though nothing had been sent, and the person pressed again.
 */
const RESENDS_ON_REQUEST_ID = /^\/v1\/dev\/tasks\/[0-9a-f-]{36}\/workflow\/(?:send-back|review-findings|review)$/u;
const UUID_REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
export function mayResendOnRequestId(method: string, path: string, body: unknown): boolean {
  if (method !== "POST" || !RESENDS_ON_REQUEST_ID.test(path.split("?", 1)[0]!)) return false;
  const id = body !== null && typeof body === "object" ? (body as { requestId?: unknown }).requestId : undefined;
  return typeof id === "string" && UUID_REQUEST_ID.test(id);
}
const isRead = (method: string | undefined): boolean => (method ?? "GET").toUpperCase() === "GET";
/**
 * Whether a throttled call is waited out and asked once more, and worded as "busy" when it stays throttled: a read, and Code's access check, which is a POST
 * that only reads (the one that comes first on every member, project and task read). Beta 2026-12-08: it was left out, so one gateway 429 on it failed the whole page with the gateway's raw text.
 */
const asksAgainWhenBusy = (method: string | undefined, path: string): boolean => isRead(method) || mayResendCodeCall((method ?? "GET").toUpperCase(), path);
/** What a read that stayed throttled says: the same words whatever Code or the gateway said, never "couldn't load". */
const BUSY_BODY = { error: { code: "TOO_MANY_REQUESTS", message: "Rovara is busy for a moment. Try again shortly." } };
/** What a new sign-in says when Code's access check stayed throttled: busy, try signing in again; never "refused" (beta 2026-12-08). */
export const SIGN_IN_BUSY_WORDS = "Rovara is busy for a moment. Try signing in again shortly.";
const SIGN_IN_BUSY_BODY = { error: { code: "TOO_MANY_REQUESTS", message: SIGN_IN_BUSY_WORDS } };
/** Whether finishSignIn ended busy (its own answer only, never another 429 met later in the callback). */
export const isSignInBusy = (error: unknown): boolean => error instanceof CodeError && error.status === 429 && error.body === SIGN_IN_BUSY_BODY;
/** Whether a 429 body is the gateway's throttle (`{ "message": "Too Many Requests" }`, or nothing) and not a refusal Code worded itself (`error` or `code`): only the first is "busy, ask again". */
const gatewayThrottle = (body: unknown): boolean => body === undefined || body === null || typeof body !== "object" || (!("error" in body) && !("code" in body));
/** The longest Retry-After a read's one retry waits out: a longer one is not waited out inside a page load, and the read is answered "busy" at once. */
const BUSY_RETRY_AFTER_MAX_MS = 2_000;
/** A Retry-After header in milliseconds from `now` (delta seconds, or an HTTP date), or undefined when there is none or it is not one of those. */
export function retryAfterMs(value: string | null, now: number): number | undefined {
  const text = value?.trim() ?? "";
  if (/^\d{1,9}$/u.test(text)) return Number(text) * 1_000;
  const at = /^[A-Za-z]{3}, /u.test(text) ? Date.parse(text) : Number.NaN;
  return Number.isNaN(at) ? undefined : Math.max(0, at - now);
}
const writesSent = new WeakMap<CodeSession, number>();
export const codeWritesSent = (session: CodeSession): number => writesSent.get(session) ?? 0;
/** Internal evidence only: a dispatched write answered 2xx, before its body is decoded.
 * A later local failure or Code read cannot turn that answer into a pre-apply refusal.
 * Includes 202 and unreadable bodies conservatively; never persisted or sent to the browser.
 */
const writesAnswered = new WeakMap<CodeSession, number>();
export const codeWritesAnswered = (session: CodeSession): number => writesAnswered.get(session) ?? 0;
/**
 * E2E-C alarm 1 (beta 2026-12-16): Code's access check (asked before every page) failed with its own internal words ("company read limit exceeded", a 400) and every page showed them as a
 * crash. A failure of the access check that is not a refusal of the person (401, 403) and not the busy answer (429) is Cloud's own retryable 503 in plain words, with the existing public
 * code (no new code or field); Code's status and error code go to the log, never to the page. Still a CodeError, so every route that already handles Code's failures keeps doing so.
 */
export const ACCESS_CHECK_UNAVAILABLE_WORDS = "Rovara couldn't check your access just now. Try again in a moment.";
export class AccessCheckUnavailable extends CodeError {
  constructor() { super(503, { error: { code: "RUNTIME_UNAVAILABLE", message: ACCESS_CHECK_UNAVAILABLE_WORDS } }); }
}
export const isAccessCheckUnavailable = (error: unknown): error is AccessCheckUnavailable => error instanceof AccessCheckUnavailable;
const errorCodeOf = (body: unknown): unknown => body !== null && typeof body === "object" ? (body as { error?: { code?: unknown } }).error?.code : undefined;
/**
 * Whether a failed access check is shown as Cloud's own retryable answer: anything but a refusal of the person (401, 403), Code not serving the route (404, 501: routes word that
 * "not connected"), the busy answer (429), or a 503 RUNTIME_UNAVAILABLE, which is already retryable and plain (Code's "could not reach AWS", Cloud's own "your sign-in is being
 * renewed") and keeps its words.
 */
const KEPT_ACCESS_CHECK_STATUSES: ReadonlySet<number> = new Set([401, 403, 404, 429, 501]);
const accessCheckFailureIsUnavailable = (error: CodeError): boolean =>
  error.status >= 400 && !KEPT_ACCESS_CHECK_STATUSES.has(error.status) && !(error.status === 503 && errorCodeOf(error.body) === "RUNTIME_UNAVAILABLE");
const accessCheckUnavailable = (error: CodeError): AccessCheckUnavailable => {
  const code = errorCodeOf(error.body);
  console.log(JSON.stringify({ event: "cloud.access_check_unavailable", status: error.status, code: typeof code === "string" && /^[A-Z_]{1,64}$/u.test(code) ? code : undefined }));
  return new AccessCheckUnavailable();
};
/** Internal classification: adapters must not turn this locally generated result into a Code refusal. */
class CodeOutcomeUnknown extends CodeError { readonly outcomeUnknown = true; }
/** A write Code accepted (a 2xx) without a body: the outcome is still "unknown" to a route that needs Code's answer, but a route whose next read shows the result (the task view's action door) may say "done" and read again. */
class CodeAnsweredWithoutBody extends CodeOutcomeUnknown { readonly answeredOk = true; }
export const isCodeAnsweredWithoutBody = (error: unknown): boolean => error instanceof CodeAnsweredWithoutBody;
export const isCodeOutcomeUnknown = (error: unknown): error is CodeOutcomeUnknown => error instanceof CodeOutcomeUnknown;
/** Existing web unknown-outcome shape: no new public code or field, and no claim that the write was refused. */
export const codeOutcomeUnknown = (): CodeError => new CodeOutcomeUnknown(503, {
  error: { code: "RUNTIME_UNAVAILABLE", message: "The request's outcome is unknown. Check its status before trying again." },
});

/**
 * Code's deployed broker adds its own HTTP trace id to every `/v1/dev/*` object answer (`aws/broker.ts` json(): `{ ...value, requestId }`). It is trace
 * metadata, never part of the answer, so it is set aside here once, before any route checks the answer strictly (an exact-keys check would refuse every
 * answer otherwise). Only a plain object's top-level string `requestId` on a `/v1/dev/` path is removed; nothing else is touched.
 */
export function withoutTraceId(path: string, body: unknown, method = "GET"): unknown {
  if (method.toUpperCase() === "POST" && path === "/v1/dev/company/connections/impact") return body;
  // This exact GET carries the original domain ID, not a broker trace.
  if (method.toUpperCase() === "GET" && /^\/v1\/dev\/tasks\/start-requests\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(path)) return body;
  if (!path.startsWith("/v1/dev/") || body === null || typeof body !== "object" || Array.isArray(body) || Object.getPrototypeOf(body) !== Object.prototype) return body;
  const value = body as Record<string, unknown>;
  if (typeof value["requestId"] !== "string") return body;
  const { requestId: _trace, ...rest } = value;
  void _trace;
  return rest;
}

/** The person's sign-in has ended (no refresh possible): Cloud signs them out. */
export class SignInEnded extends Error {
  constructor() {
    super("the Rovara sign-in ended");
  }
}

export interface PendingSignIn {
  /** Optional consented journey digest, kept inside the sealed pending record only. */
  funnelJourney?: string;
  verifier: string;
  returnTo: string;
  at: number;
  /** A join from an invite link (onboarding-routes.ts): the invite's token hash. On a join ticket, and on the sign-in it starts. */
  invite?: string;
  /** True on a join ticket (kept by the join page's lookup), never on a sign-in under way: the callback refuses a ticket. */
  joinTicket?: true;
  /**
   * On a join ticket for an invite whose link carries Code's invite secret (DEC 254h): that secret, sealed (AES-256-GCM) under a key only the
   * ticket's cookie holds, so no store ever keeps it readable. Never on a sign-in under way.
   */
  sealedSecret?: string;
  /**
   * AUTH-P1 (item 18): on a join ticket, how many sign-ins it has started (`joinSignIn` counts them), and, once Code refused one over the invited email, what the refusal was and which
   * verified email the person signed in with (never the invited address: the invite record holds it). On the sign-in a join starts: the ticket it belongs to, so a refusal lands on that ticket.
   */
  tries?: number;
  joinProblem?: { kind: "mismatch" | "unverified" | "elsewhere"; signedInEmail?: string };
  ticket?: string;
  /** Guided onboarding PR 2 (github-connect.ts): a GitHub connect's cookie binding or its result, never a sign-in; the sign-in callback refuses it. */
  github?: GithubPending;
  /** Guided onboarding PR 11 (connect-flow.ts): a Slack or Linear connect's cookie binding or its result, never a sign-in; the sign-in callback refuses it. */
  connect?: ConnectPending;
  /** DEC 254w (sign-in-links.ts): a connected sign-in's pending link, kept under a key derived from the browser's sign-in cookie; never a sign-in under way, the callback refuses it. */
  link?: LinkPending;
  /** AUTH-IDENTITY (identity-link.ts): the "Is this you?" offer's started proof, kept under a key derived from the browser's sign-in cookie; never a sign-in under way, the callback refuses it. */
  identityLink?: IdentityLinkPending;
}

/** How long a call to Code's token or revoke endpoint may take: well inside a refresh's hold on the session. */
const TOKEN_CALL_MS = 10_000;
/** The sign-in page's offer: how long an answer is kept, and how long Code gets to give it (a slow Code must not hold the page). */
const OFFER_TTL_MS = 30_000;
const OFFER_CALL_MS = 3_000;

/** Shared server-read response ceiling, including the bounded access recheck. */
export const SERVER_READ_MAX_BYTES = 256 * 1024;
/** One server read, including a refresh and final body decode. */
export const SERVER_READ_CALL_MS = 25_000;

export class CodeResponseTooLarge extends Error {
  constructor() { super("Rovara Code's response exceeded the receipt limit"); }
}

export class CodeResponseDeadline extends Error {
  constructor() { super("Rovara Code's response exceeded the receipt deadline"); }
}

function remaining(deadline: number): number {
  const value = deadline - Date.now();
  if (value <= 0) throw new CodeResponseDeadline();
  return value;
}

async function beforeDeadline<T>(work: Promise<T>, deadline: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new CodeResponseDeadline()), remaining(deadline));
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function boundedBytes(response: Response, deadline: number, maxBytes: number): Promise<Uint8Array> {
  if (response.body === null) throw new SyntaxError("Missing response body");
  const declared = response.headers.get("content-length");
  if (declared !== null && /^\d+$/u.test(declared) && Number(declared) > maxBytes) {
    void response.body.cancel().catch(() => undefined);
    throw new CodeResponseTooLarge();
  }
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await beforeDeadline(reader.read(), deadline);
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        void reader.cancel().catch(() => undefined);
        throw new CodeResponseTooLarge();
      }
      chunks.push(value);
    }
  } catch (error) {
    void reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    try { reader.releaseLock(); } catch { /* Cancellation may still be resolving a stalled read. */ }
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}

async function boundedJson(response: Response, deadline: number, maxBytes: number): Promise<unknown> {
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await boundedBytes(response, deadline, maxBytes))) as unknown;
}

export class CodeClient {
  private readonly base: string;
  private readonly fetchImpl: typeof fetch;
  /** One refresh at a time per session: calls made together that all get a 401 share it, so a rotated refresh token is used once. */
  private readonly refreshing = new WeakMap<CodeSession, Promise<"ok" | "ended" | "busy">>();
  private guard: RefreshGuard | undefined;
  /** The short per-person memory of Code's task list (task-list-cache.ts). Every write made through `json` clears it. */
  readonly taskLists = new TaskListCache();
  /** The short per-login memory of Code's access answer (`access`). Every write made through `json` clears it, and so does a sign-out. */
  private readonly accessAnswers: TaskListCache;
  /** How long Home's, Live's and the overview's task list and whole-task reads are kept (CodeClientOptions.screenReadsKeptMs). */
  readonly screenReadsKeptMs: number;
  private retryTokens: number;
  private retryAt = Date.now();
  /** Counts each write sent through `json` and each one that ended: a live access check that was out while a write was sent or answered does not keep its (possibly older) answer. */
  private writeEvents = 0;

  constructor(private readonly options: CodeClientOptions) {
    this.base = options.baseUrl.replace(/\/+$/u, "");
    this.fetchImpl = options.fetch ?? fetch;
    this.retryTokens = (options.busyRetryBudget ?? BUSY_RETRY_BUDGET).capacity;
    this.accessAnswers = new TaskListCache(undefined, options.accessKeptMs ?? ACCESS_TTL_MS);
    this.screenReadsKeptMs = options.screenReadsKeptMs ?? TASK_LIST_LONG_TTL_MS;
  }

  /** Takes one second try from the shared allowance; false when it is spent (the read is then answered busy without being sent again). */
  private takeRetry(): boolean {
    const budget = this.options.busyRetryBudget ?? BUSY_RETRY_BUDGET, now = Date.now();
    this.retryTokens = Math.min(budget.capacity, this.retryTokens + Math.max(0, now - this.retryAt) / 1000 * budget.perSecond);
    this.retryAt = now;
    if (this.retryTokens < 1) return false;
    this.retryTokens -= 1;
    return true;
  }

  /**
   * Refreshes go through the session store: one server at a time refreshes a session, and the new tokens are saved before
   * the call is retried (createCloudHandler sets this to its store).
   */
  useRefreshGuard(guard: RefreshGuard): void {
    this.guard = guard;
  }

  /** Ends the person's sign-in at Code (sign-out): Code's revoke endpoint with the refresh token. False when Code didn't confirm. */
  async revoke(session: CodeSession): Promise<boolean> {
    const token = session.refreshToken ?? session.accessToken;
    try {
      const response = await this.fetchImpl(`${this.base}/v1/auth/revoke`, {
        method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", authorization: await this.basic() },
        body: new URLSearchParams({ token, token_type_hint: session.refreshToken === undefined ? "access_token" : "refresh_token" }),
        signal: AbortSignal.timeout(TOKEN_CALL_MS),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  private async basic(): Promise<string> {
    const secret = typeof this.options.clientSecret === "string" ? this.options.clientSecret : await this.options.clientSecret();
    return `Basic ${Buffer.from(`${this.options.clientId}:${secret}`).toString("base64")}`;
  }

  /**
   * Rovara-cloud#314: Code's end-session address (OpenID Connect RP-Initiated Logout) for a browser that has just signed out of Cloud. Code ends the
   * sign-in provider's own session (Cognito's), so the next sign-in shows its login form, then sends the browser to `postLogoutRedirectUri`, which
   * must be on the origin of one of this client's registered redirect URLs.
   */
  endSessionUrl(postLogoutRedirectUri: string): string {
    const url = new URL(`${this.base}/v1/auth/end-session`);
    url.search = new URLSearchParams({ client_id: this.options.clientId, post_logout_redirect_uri: postLogoutRedirectUri }).toString();
    return url.toString();
  }

  /** The registered redirect URL Code sends the browser back to (a sign-in's, and a connected sign-in's `returnTo`). */
  get redirectUri(): string {
    return this.options.redirectUri;
  }

  /** Code's API address, with no trailing slash: where its own pages live, such as a task's page. */
  get baseUrl(): string {
    return this.base;
  }

  /**
   * Step 1 of sign-in: the URL to send the browser to, and what to keep until it comes back.
   */
  startSignIn(returnTo: string, now: number, options: { company?: string; invite?: string; inviteSecret?: string; slackTeam?: string; method?: string; prompt?: string } = {}): { url: string; state: string; pending: PendingSignIn } {
    const verifier = randomBytes(32).toString("base64url");
    const state = randomBytes(24).toString("base64url");
    const url = new URL(`${this.base}/v1/auth/authorize`);
    url.search = new URLSearchParams({
      response_type: "code", client_id: this.options.clientId, redirect_uri: this.options.redirectUri, state, scope: this.options.scopes,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
      // A join: the company the invite names, chosen by Cloud's server (never the browser). Code still checks the email's pre-approval.
      ...(options.company === undefined ? {} : { company: options.company }),
      // DEC 254h: Code's single-use invite secret, from Cloud's server (the join ticket), with the invite's company. Code checks it is live,
      // bound to that company and unspent, and spends it with the membership. Only on Code's own authorize URL; never kept on the sign-in.
      ...(options.company === undefined || options.inviteSecret === undefined ? {} : { invite: options.inviteSecret }),
      // L4-SIGNIN: the Slack workspace the browser remembers, as Slack's `team` hint (Code passes it on to Slack only), and the method a button already named.
      // Both are re-checked here (a workspace id, or exactly slack or github), whatever the browser sent; Code checks them again, and the callback never reads either.
      ...(slackWorkspaceHint(options.slackTeam) === undefined ? {} : { slack_team: options.slackTeam! }),
      ...(options.method === "slack" || options.method === "github" ? { method: options.method } : {}),
      // GitHub's account chooser, after "Use another sign-in method" / "Sign in with GitHub instead": only the one value, and only with GitHub (Code sends it to GitHub alone).
      ...(options.method === "github" && options.prompt === "select_account" ? { prompt: "select_account" } : {}),
    }).toString();
    return { url: url.toString(), state, pending: { verifier, returnTo, at: now, ...(options.invite === undefined ? {} : { invite: options.invite }) } };
  }

  /**
   * L4-SIGNIN: which sign-in buttons the sign-in page may show: what Code's own sign-in configuration (its public discovery document) says is on. Only two
   * booleans leave; anything that does not read, or Code not answering, is "none", and the page then shows its one plain Sign in button.
   */
  async signInOffer(): Promise<{ slack: boolean; github: boolean }> {
    // One answer per half minute for everyone (and one call at a time): the page asks before anyone is signed in, so each hit must not become a call to Code.
    const nowMs = Date.now();
    if (this.offer !== undefined && nowMs - this.offer.at < OFFER_TTL_MS) return this.offer.answer;
    this.offerPending ??= this.readOffer().then((answer) => { this.offer = { at: Date.now(), answer }; return answer; }).finally(() => { this.offerPending = undefined; });
    return this.offerPending;
  }

  private offer: { at: number; answer: { slack: boolean; github: boolean } } | undefined;
  private offerPending: Promise<{ slack: boolean; github: boolean }> | undefined;

  private async readOffer(): Promise<{ slack: boolean; github: boolean }> {
    const none = { slack: false, github: false };
    try {
      const response = await this.fetchImpl(`${this.base}/v1/auth/.well-known/agentx-configuration`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(OFFER_CALL_MS) });
      if (!response.ok) return none;
      const methods = (await response.json() as { methods?: unknown } | null)?.methods;
      if (methods === null || typeof methods !== "object") return none;
      const { slack, github } = methods as { slack?: unknown; github?: unknown };
      return { slack: slack === true, github: github !== null && typeof github === "object" };
    } catch {
      return none;
    }
  }

  /** Step 2: the code Code sent back, exchanged for the person's tokens, and who they are. */
  async finishSignIn(code: string, pending: PendingSignIn): Promise<{ accessToken: string; refreshToken?: string; access: CodeAccess }> {
    const tokens = await this.token({ grant_type: "authorization_code", code, code_verifier: pending.verifier, redirect_uri: this.options.redirectUri });
    if (tokens === undefined) throw new CodeError(502, { error: { code: "SIGN_IN_FAILED", message: "Rovara Code didn't issue a token." } });
    const access = await this.accessWith(tokens.accessToken);
    // Still throttled after the one bounded wait: busy, not refused. Nothing about the person is known, so nothing is signed in (handler.ts says so in plain words).
    if (access === "busy") throw new CodeError(429, SIGN_IN_BUSY_BODY);
    if (access === undefined) throw new CodeError(502, { error: { code: "SIGN_IN_FAILED", message: "Rovara Code's access check refused the new sign-in." } });
    return { ...tokens, access };
  }

  /**
   * The access check as the person; refreshes the session's token when it has expired.
   * Always live (Code is asked now, never a kept answer, and never joins a read already under way) unless `cache: true`, which only a PAGE READ (a GET route: `accessOptionsFor`) passes. Every action (POST, PUT, PATCH, DELETE:
   * approve, merge, spend, settings, invites, role changes ...) is live, so a person removed a moment ago is refused at once whatever is kept.
   * A page read may use the answer kept per login (the person, their company and the login itself: task-list-cache.ts `taskListKey`) for ACCESS_TTL_MS at most, and page reads made together share one read: on beta it was a quarter of the calls made to Code, about 600 ms each.
   * A live check puts its own answer in place of the kept one, and a live check that is denied (a refusal, or no company) or answers a different company or role clears it, so the next page read sees what the action saw.
   * Never kept: an answer that names no company, a failed read, a session that does not name its company and person. A write made through this client and a sign-out clear it too.
   */
  async access(session: CodeSession, options: { cache?: boolean } = {}): Promise<CodeAccess> {
    const key = taskListKey(session, "/v1/dev/access");
    const read = async () => {
      try { return await this.json<CodeAccess>(session, "/v1/dev/access", { method: "POST", body: {} }); }
      catch (error) { throw error instanceof CodeError && !isCodeOutcomeUnknown(error) && !isAccessCheckUnavailable(error) && accessCheckFailureIsUnavailable(error) ? accessCheckUnavailable(error) : error; }
    };
    let access: CodeAccess;
    if (key === undefined) access = await read();
    else if (options.cache === true) {
      access = await this.accessAnswers.read(key, read);
      if (typeof access?.companyId !== "string" || access.companyId === "") this.accessAnswers.forget(key);
    } else {
      const writesBefore = this.writeEvents;
      try { access = await read(); } catch (error) { this.accessAnswers.forget(key);throw error; }
      // A write sent while this check was out may have changed the person's membership or role: the answer is used once, never kept.
      if (typeof access?.companyId === "string" && access.companyId !== "" && writesBefore === this.writeEvents) this.accessAnswers.put(key, structuredClone(access)); else this.accessAnswers.forget(key);
    }
    const before = session.access as CodeAccess | undefined;
    // The stored sign-in keeps the company Code names now (company-caller.ts reads it for Cloud's own session records), so it is saved when it moved.
    if (before?.companyId !== access.companyId || before?.companyRole !== access.companyRole) session.changed = true;
    session.access = access;
    return access;
  }

  /** Forgets this login's kept access answer (sign-out, an ended sign-in). */
  forgetAccess(session: CodeSession): void {
    const key = taskListKey(session, "/v1/dev/access");
    if (key !== undefined) this.accessAnswers.forget(key);
  }

  /** A JSON call to Code as the person. Throws CodeError for Code's refusals and SignInEnded when no refresh is possible. */
  async json<T>(session: CodeSession, path: string, init: { method?: string; body?: unknown; headers?: Record<string, string>; expectedStatus?: 200; boundedRead?: { deadlineMs: number; maxBytes: number }; onResponse?: (response: { status: number; headers: Headers }) => void } = {}): Promise<T> {
    if (mayResendCodeCall((init.method ?? "GET").toUpperCase(), path)) return this.exchange<T>(session, path, init);
    // A write: no list answer taken before it may be shown after it, so the memory is cleared before it is sent and again once it has answered (or failed, its outcome then unknown).
    this.taskLists.invalidate();
    this.accessAnswers.invalidate();
    this.writeEvents += 1;
    try { return await this.exchange<T>(session, path, init); } finally { this.taskLists.invalidate();this.accessAnswers.invalidate();this.writeEvents += 1; }
  }

  /**
   * A read of one file from Code as the person (an evidence picture): the bytes, bounded in size and in time, with the content type Code named. Code's refusal (a JSON body, any non-2xx status) throws CodeError as `json` does.
   * Only for reads: it never sends a body and never asks again after a 429 beyond what `call` already does for a GET.
   */
  async bytes(session: CodeSession, path: string, init: { maxBytes: number; deadlineMs: number; headers?: Record<string, string> }): Promise<{ bytes: Uint8Array; contentType: string | undefined }> {
    const deadline = Date.now() + init.deadlineMs;
    const response = await this.call(session, path, { ...(init.headers === undefined ? {} : { headers: init.headers }) }, deadline);
    if (!response.ok) {
      let body: unknown;
      try { body = await boundedJson(response, deadline, SERVER_READ_MAX_BYTES); } catch { body = undefined; }
      throw new CodeError(response.status, body);
    }
    return { bytes: await boundedBytes(response, deadline, init.maxBytes), contentType: response.headers.get("content-type") ?? undefined };
  }

  private async exchange<T>(session: CodeSession, path: string, init: { method?: string; body?: unknown; headers?: Record<string, string>; expectedStatus?: 200; boundedRead?: { deadlineMs: number; maxBytes: number }; onResponse?: (response: { status: number; headers: Headers }) => void }): Promise<T> {
    const deadline = init.boundedRead === undefined ? undefined : Date.now() + init.boundedRead.deadlineMs;
    const response = await this.call(session, path, init, deadline);
    // A caller that needs a header of Code's answer (the view route's ETag) is told it before the body is read, for a refusal and a 304 as well as a 200.
    init.onResponse?.({ status: response.status, headers: response.headers });
    let body: unknown;
    if (deadline !== undefined) {
      try { body = await boundedJson(response, deadline, init.boundedRead!.maxBytes); }
      catch (error) {
        if (error instanceof CodeResponseTooLarge || error instanceof CodeResponseDeadline) throw error;
        body = undefined;
      }
    } else {
      body = await response.json().catch(() => undefined);
    }
    // Even an adapter that ignores a write's body cannot turn an unreadable
    // successful response into a confirmed action. The write is never replayed.
    if (response.ok && body === undefined && !mayResendCodeCall((init.method ?? "GET").toUpperCase(), path)) throw new CodeAnsweredWithoutBody(503, codeOutcomeUnknown().body);
    if (init.expectedStatus !== undefined && response.status !== init.expectedStatus) throw new CodeError(response.status, body);
    if (response.status === 429 && asksAgainWhenBusy(init.method, path) && gatewayThrottle(body)) throw new CodeError(429, BUSY_BODY);
    if (!response.ok) throw new CodeError(response.status, body);
    return withoutTraceId(path, body, init.method) as T;
  }

  /**
   * The one bounded wait for a gateway 429, shared by every call that may be asked again (`call`, the sign-in's access check and the 401 standing check).
   * Busy, not broken: API Gateway's throttle in front of Code asked for a moment. The call waits a little and is asked once more; a second 429 reaches the caller as it came. A 429 Code worded itself is its own refusal, shown as sent and not asked again.
   * A Retry-After the gateway sent is honoured: never asked sooner, and not asked again at all when it is longer than BUSY_RETRY_AFTER_MAX_MS.
   * The caller decides whether the call may be sent twice (`asksAgainWhenBusy`); this only decides whether to wait.
   */
  private async askAgainWhenBusy(first: Response, again: () => Promise<Response>, deadline?: number, budgeted = false): Promise<Response> {
    if (first.status !== 429 || !gatewayThrottle(await first.clone().json().catch(() => undefined))) return first;
    const asked = retryAfterMs(first.headers.get("retry-after"), Date.now());
    const wait = Math.max((this.options.busyBackoffMs ?? busyWaitMs)(), asked ?? 0);
    if ((asked !== undefined && asked > BUSY_RETRY_AFTER_MAX_MS) || (deadline !== undefined && deadline - Date.now() <= wait + 1_000)) return first;
    // The allowance is shared by every call this instance makes: a burst of throttled reads asks again for a few of them, not all (a sign-in's own checks are not counted).
    if (budgeted && !this.takeRetry()) return first;
    await first.body?.cancel().catch(() => undefined);
    await new Promise<void>((resolve) => { setTimeout(resolve, wait); });
    const second = again();
    return deadline === undefined ? await second : await beforeDeadline(second, deadline);
  }

  private async call(session: CodeSession, path: string, init: { method?: string; body?: unknown; headers?: Record<string, string>; expectedStatus?: 200; boundedRead?: { deadlineMs: number; maxBytes: number }; onResponse?: (response: { status: number; headers: Headers }) => void }, deadline?: number): Promise<Response> {
    const method = (init.method ?? "GET").toUpperCase();
    // A request id alone is insufficient: Code's receipt lookup may follow a permission check.
    // No write replay is enabled: the verified receipt candidates check permission first.
    // Code's access POST only reads sign-in/membership; it is safe to retry and is not a dispatched write.
    const mayResend = mayResendCodeCall(method, path);
    const send = (token: string) => this.fetchImpl(`${this.base}${path}`, {
      method: init.method ?? "GET",
      headers: { ...init.headers, authorization: `Bearer ${token}`, ...(init.body === undefined ? {} : { "content-type": "application/json" }) },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      ...(deadline === undefined ? {} : { signal: AbortSignal.timeout(remaining(deadline)), redirect: "error" }),
    });
    const used = session.accessToken;
    if (!mayResend) writesSent.set(session, codeWritesSent(session) + 1);
    const firstWork = send(used);
    let first = deadline === undefined ? await firstWork : await beforeDeadline(firstWork, deadline);
    if (asksAgainWhenBusy(method, path)) first = await this.askAgainWhenBusy(first, () => send(used), deadline, true);
    if (!mayResend && first.ok) writesAnswered.set(session, codeWritesAnswered(session) + 1);
    if (first.status !== 401) return first;
    try {
      // Another call may already have refreshed the token while this one was out.
      if (session.accessToken === used) {
        let pending = this.refreshing.get(session);
        if (pending === undefined) {
          pending = this.refresh(session).finally(() => { this.refreshing.delete(session); });
          this.refreshing.set(session, pending);
        }
        const outcome = deadline === undefined ? await pending : await beforeDeadline(pending, deadline);
        if (outcome === "busy") throw new CodeError(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "Your Rovara sign-in is being renewed. Try again in a moment." } });
        if (outcome !== "ok") throw new SignInEnded();
      }
    } catch (error) {
      // A failed/ended refresh cannot establish whether an already dispatched write committed,
      // nor may SignInEnded escape and trigger a caller's session-recovery resend.
      if (!mayResend) throw codeOutcomeUnknown();
      throw error;
    }
    const sameIdAgain = mayResendOnRequestId(method, path, init.body);
    if (!mayResend && !sameIdAgain) throw codeOutcomeUnknown();
    if (sameIdAgain) writesSent.set(session, codeWritesSent(session) + 1);
    const secondWork = send(session.accessToken);
    const second = deadline === undefined ? await secondWork : await beforeDeadline(secondWork, deadline);
    if (sameIdAgain && second.ok) writesAnswered.set(session, codeWritesAnswered(session) + 1);
    if (second.status === 401) {
      // A 401 on a fresh token can come from Code's gateway for a path Code doesn't serve (a legacy install has no /v1/app/*).
      // Only Code's own access check refusing the sign-in ends it; otherwise the path is answered as not on Code yet.
      if (path !== "/v1/dev/access") {
        const check = await this.accessStanding(session.accessToken, deadline);
        // MEMBERSHIP-READ-FAILS-SAFE: Code's own access check failing to ANSWER (a 5xx, a throttle, a timeout status) says nothing about the person: the read is retryable, the sign-in is kept
        // and nothing is signed out. Only the check's own refusal (a 401) ends it.
        // A write sent again after a refresh has been sent twice: whatever this second 401 turns out to be, the person is told the outcome is unknown, never "not available" (nothing was written: a 401 comes before the handlers).
        if (check === "unavailable") throw sameIdAgain ? codeOutcomeUnknown() : new CodeError(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara Code didn't answer just now. Try again in a moment." } });
        if (check === "ok") throw sameIdAgain ? codeOutcomeUnknown() : new CodeError(501, { error: { code: "NOT_ON_CODE_YET", message: "This isn't available on this Rovara Code yet." } });
      }
      throw new SignInEnded();
    }
    return second;
  }

  /**
   * Asks Code for new tokens on this sign-in now, the same renewal a 401 starts (one at a time per sign-in, the guard's rules, the new tokens saved before this answers).
   * Used after a change Code applies at the refresh, such as a company made for a person who signed in with none: "ok" means this session now holds Code's new tokens,
   * "ended" that Code ended the sign-in (the guard has removed it), "busy" that nothing was decided. A Code that did not answer throws, as a refresh does.
   */
  async renew(session: CodeSession): Promise<"ok" | "ended" | "busy"> {
    let pending = this.refreshing.get(session);
    if (pending === undefined) {
      pending = this.refresh(session).finally(() => { this.refreshing.delete(session); });
      this.refreshing.set(session, pending);
    }
    return pending;
  }

  /**
   * A new access token from the session's refresh token. With a guard (always, under createCloudHandler): only after the
   * store let this server refresh, and the new tokens are saved before this answers.
   */
  private async refresh(session: CodeSession): Promise<"ok" | "ended" | "busy"> {
    const guard = this.guard;
    if (session.refreshToken === undefined && guard === undefined) return "ended";
    // The secret is read before the hold on the session is taken, so a slow read never runs into the hold's time.
    const authorization = await this.basic();
    if (guard !== undefined) {
      const start = await guard.beginRefresh(session);
      if (start === "refreshed") return "ok";
      if (start !== "refresh") return start;
    }
    let answer: Awaited<ReturnType<CodeClient["tokenAnswer"]>>;
    try {
      answer = session.refreshToken === undefined ? { kind: "refused" } : await this.tokenAnswer({ grant_type: "refresh_token", refresh_token: session.refreshToken }, authorization);
    } catch (error) {
      // Code didn't answer: not an ended sign-in. Let the next caller try again.
      await guard?.abandonRefresh(session);
      throw error;
    }
    if (answer.kind === "failed") {
      // Code is down, rate-limiting or refused Cloud's secret: the sign-in itself is fine, so keep it.
      await guard?.abandonRefresh(session);
      throw new CodeError(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara Code didn't renew your sign-in. Try again in a moment." } });
    }
    if (answer.kind === "ok") {
      session.accessToken = answer.tokens.accessToken;
      if (answer.tokens.refreshToken !== undefined) session.refreshToken = answer.tokens.refreshToken;
    }
    if (guard !== undefined) {
      let kept: boolean;
      try {
        kept = await guard.finishRefresh(session, answer.kind === "ok");
      } catch (error) {
        // The new tokens couldn't be saved: end them at Code rather than leave live tokens nobody holds.
        if (answer.kind === "ok") await this.revoke(session);
        throw error;
      }
      if (!kept && answer.kind === "ok") await this.revoke(session);
      return kept ? "ok" : "ended";
    }
    if (answer.kind !== "ok") return "ended";
    session.changed = true;
    return "ok";
  }

  private async token(form: Record<string, string>, authorization?: string): Promise<{ accessToken: string; refreshToken?: string } | undefined> {
    const answer = await this.tokenAnswer(form, authorization);
    return answer.kind === "ok" ? answer.tokens : undefined;
  }

  /** Code's token endpoint. "refused" only for invalid_grant (the grant is dead); any other failure is "failed" and ends nothing. */
  private async tokenAnswer(form: Record<string, string>, authorization?: string): Promise<{ kind: "ok"; tokens: { accessToken: string; refreshToken?: string } } | { kind: "refused" } | { kind: "failed" }> {
    const response = await this.fetchImpl(`${this.base}/v1/auth/token`, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        authorization: authorization ?? await this.basic(),
      },
      body: new URLSearchParams(form),
      signal: AbortSignal.timeout(TOKEN_CALL_MS),
    });
    const body = await response.json().catch(() => ({})) as { access_token?: unknown; refresh_token?: unknown; error?: unknown };
    if (response.ok && typeof body.access_token === "string") {
      return { kind: "ok", tokens: { accessToken: body.access_token, ...(typeof body.refresh_token === "string" ? { refreshToken: body.refresh_token } : {}) } };
    }
    return response.status === 400 && body.error === "invalid_grant" ? { kind: "refused" } : { kind: "failed" };
  }

  /** Code's access check as a bare token, with the one bounded 429 wait every other call that may be asked again has (beta 2026-12-08: one gateway 429 on it ended a sign-in). */
  private async accessResponse(accessToken: string, deadline?: number): Promise<Response> {
    const send = () => this.fetchImpl(`${this.base}/v1/dev/access`, {
      method: "POST", headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" }, body: "{}",
      ...(deadline === undefined ? {} : { signal: AbortSignal.timeout(remaining(deadline)) }),
    });
    const first = send();
    return await this.askAgainWhenBusy(deadline === undefined ? await first : await beforeDeadline(first, deadline), send, deadline);
  }

  /**
   * Whether Code's access check still lets this token in, for the 401-after-refresh decision: "ok" (it answered 2xx), "unavailable" (it could not answer: a 5xx, 408 or 429, so nothing is
   * known about the person), or "refused" (any other answer, 401 first: the sign-in is over). A transport failure is not caught here (it propagates, as it always did).
   */
  private async accessStanding(accessToken: string, deadline?: number): Promise<"ok" | "unavailable" | "refused"> {
    const response = await this.accessResponse(accessToken, deadline);
    if (response.ok) return "ok";
    return response.status >= 500 || response.status === 408 || response.status === 429 ? "unavailable" : "refused";
  }

  /** The person's access on a new sign-in: their access, "busy" when the gateway's throttle still answered after the one bounded wait (never access), or undefined for any other refusal. */
  private async accessWith(accessToken: string, deadline?: number): Promise<CodeAccess | "busy" | undefined> {
    const response = await this.accessResponse(accessToken, deadline);
    if (response.status === 429 && gatewayThrottle(await response.clone().json().catch(() => undefined))) return "busy";
    if (!response.ok) return undefined;
    return deadline === undefined
      ? await response.json() as CodeAccess
      : await boundedJson(response, deadline, SERVER_READ_MAX_BYTES) as CodeAccess;
  }
}
