// Onboarding (DEC 253z, 254a; designs-2026-10-30/cloud-per-person-company-onboarding.md, journeys A and B): a person with no company creates
// one with an operator's invite code, or joins one from an invite link.
//
// Create: `POST /v1/app/companies` { name, inviteCode } goes to Code's `POST /v1/dev/company` as the person (their own token). Code checks the
// invite code (single use, expiring) and makes the person the company's owner; Cloud answers Code's outcome in fixed words. Cloud then renews the
// person's sign-in, which Code moves into the new company (Code API 1.42), so there is no second sign-in; against a Code that does not, the answer
// says `signInAgain` and the app signs the person in again. Until Code serves the route, it answers "not available yet".
//
// Join: the invite link carries only an opaque token, in its fragment. The join page posts it to `POST /v1/auth/browser/join` (same origin
// only, no sign-in needed): Cloud looks the invite up server-side, answers the company's name and keeps a single-use join ticket in a
// short-lived HttpOnly cookie. "Sign in to join" then opens `/v1/auth/browser/authorize?join=1`, where Cloud takes the ticket, checks the
// invite again and sends `company=<the invite's company>` to Code's sign-in itself. Code still checks the verified email against its
// pre-approval. Nothing the browser sends names a company. Any failure is the one sentence JOIN_UNUSABLE.
//
// Code's invite secret (DEC 254h): when the link carries Code's single-use secret (the invite's `codeSecret`), the lookup seals the secret
// into the join ticket under a key only the ticket's cookie holds (`<ticket>.<key>`), so the pending-sign-in store never keeps it readable.
// "Sign in to join" opens it and sends `company=<id>&invite=<secret>` to Code's authorize: the only URL after the link that carries it. Cloud
// marks the invite accepted only when Code's access answer puts the person in the invite's company AND says `joinedByInvite: true`.
import { isPublicCompany, PUBLIC_ALLOWANCE } from "./public-access.js";
import { recordFunnel } from "./funnel.js";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { companyOf } from "./company-caller.js";
import { publicSetup } from "./public-setup.js";
import { COMPANY_ID, rovaraAiAllowanceDefault, saveDefaultCompanyLimit, saveDefaultRovaraAiAllowance, type CompanyStore, type InviteRecord } from "./company-store.js";
import type { Route, RouteAnswer } from "./routes.js";

export const JOIN_UNUSABLE = "This invite can't be used. Ask your company admin for a new one.";
/** The address as the app may show it: the first letter, then stars, then the domain (`a***@acme.example`). The invite record keeps the whole address; the browser never gets it. */
export const maskedEmail = (email: string): string => { const at = email.lastIndexOf("@"); return `${email.slice(0, 1)}***${email.slice(at)}`.slice(0, 260); };
/** An email Code names on a join refusal (the verified email of that sign-in): a plain address and nothing else, or it is dropped. */
export function signedInEmailOf(value: string | null): string | undefined {
  return value !== null && value.length <= 254 && /^[^\s@<>"'`\\]{1,64}@[A-Za-z0-9.-]{1,190}$/u.test(value) && !/[\p{Cc}\p{Cf}]/u.test(value) ? value : undefined;
}
export const COMPANY_CREATE_PATH = "/v1/dev/company";
const refusal = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
export const CREATE_WORDS = Object.freeze({
  invalid: refusal(400, "CONFIG_INVALID", "Give a company name of 1 to 80 characters and the access code you were given."),
  badCode: refusal(403, "FORBIDDEN", "This access code can't be used. Ask the Rovara team for a new one."),
  already: refusal(409, "CONFLICT", "You're already in a company."),
  tooMany: refusal(429, "RATE_LIMITED", "Too many tries. Wait an hour and try again."),
  notYet: refusal(501, "NOT_ON_CODE_YET", "Creating a company isn't available yet."),
  failed: refusal(503, "RUNTIME_UNAVAILABLE", "Your company couldn't be created right now. Try again in a moment."),
});

/**
 * The token an invite link carries: Code's invite secret (URL-safe, at least 128 bits, Code's fixed prefix) or Cloud's own 43-character token
 * from a Code that mints none. The same pattern as @agentx/contracts INVITE_LINK_TOKEN (a test keeps them equal).
 */
export const LINK_TOKEN = /^[A-Za-z0-9_-]{22,128}$/u;
const INVITE_CODE = /^[A-Za-z0-9_-]{8,128}$/u;
const NAME_UNSAFE = /[\p{Cc}\p{Cf}]/u;
export const inviteTokenHash = (token: string) => createHash("sha256").update(token, "utf8").digest("hex");

/** The invite a link's token names, when it can still be used: pending, not expired, for a company id that reads. */
export async function usableInvite(store: CompanyStore | undefined, tokenHashHex: string, nowMs: number): Promise<InviteRecord | undefined> {
  if (store === undefined || !/^[a-f0-9]{64}$/u.test(tokenHashHex)) return undefined;
  const invite = await store.inviteByToken(tokenHashHex);
  if (invite === undefined || invite.tokenHash !== tokenHashHex || invite.state !== "pending" || !COMPANY_ID.test(invite.companyId)) return undefined;
  return Date.parse(invite.expiresAt) > nowMs ? invite : undefined;
}

/** A link token as the join page sends it, or undefined. */
export const linkToken = (value: unknown): string | undefined => (typeof value === "string" && LINK_TOKEN.test(value) ? value : undefined);

/** A fresh key for sealing an invite secret into a join ticket (32 bytes, base64url: the cookie's second half). */
export const ticketKey = () => randomBytes(32).toString("base64url");
const TICKET_KEY = /^[A-Za-z0-9_-]{43}$/u;

/** The invite secret sealed under the ticket's cookie key, bound to the ticket: base64url(iv | tag | ciphertext). */
export function sealSecret(secret: string, key: string, ticket: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(key, "base64url"), iv);
  cipher.setAAD(Buffer.from(`rovara-join-ticket:${ticket}`, "utf8"));
  const sealed = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString("base64url");
}

/** The secret sealSecret kept, or undefined when the key, the ticket or the sealed value don't match (never a throw). */
export function openSecret(sealed: unknown, key: string, ticket: string): string | undefined {
  if (typeof sealed !== "string" || sealed.length > 400 || !TICKET_KEY.test(key)) return undefined;
  try {
    const raw = Buffer.from(sealed, "base64url");
    if (raw.length < 29) return undefined;
    const decipher = createDecipheriv("aes-256-gcm", Buffer.from(key, "base64url"), raw.subarray(0, 12));
    decipher.setAAD(Buffer.from(`rovara-join-ticket:${ticket}`, "utf8"));
    decipher.setAuthTag(raw.subarray(12, 28));
    return linkToken(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8"));
  } catch {
    return undefined;
  }
}

type Context = Parameters<Route["answer"]>[0];
const signupOpen = (context: Context) => process.env.ROVARA_PUBLIC_SIGNUP === "on" &&
  process.env.ROVARA_PUBLIC_GRANTS === "on" && context.company?.store.publicAccess !== undefined &&
  (context.company.rovaraAiAllowanceMicros === undefined || context.company.rovaraAiAllowanceMicros === PUBLIC_ALLOWANCE);
const paused = refusal(503, "SIGNUP_PAUSED", "Solo signups are paused. Your invitation or access code still works.");
const verifyGithub = refusal(403, "GITHUB_REQUIRED", "Sign in again with a verified primary GitHub email to create a solo workspace.");
const keysOnly = (body: Record<string, unknown>, allowed: string[]) => Object.keys(body).every(key => allowed.includes(key));

async function eligibility(context: Context): Promise<RouteAnswer> {
  const reply = (state: string) => ({ status: 200, body: { state } });
  const access = await context.client.access(context.session, { cache: false });
  const member = companyOf(access);
  if (member !== undefined) return reply("member");
  if (process.env.ROVARA_PUBLIC_SIGNUP !== "on") return reply("closed");
  const controls = context.company?.store.publicAccess;
  if (!signupOpen(context) || !controls) return reply("paused");
  if (access.signInMethod !== "github" || access.githubSignup !== true) return reply("verify");
  const status = await controls.status(undefined, context.now());
  return reply(status === "pending" ? "eligible" : status);
}

async function funding(context: Context): Promise<RouteAnswer> {
  const member = companyOf(await context.client.access(context.session, { cache: false }));
  if (!member || !isPublicCompany(member.companyId)) return { status: 200, body: { state: "legacy" } };
  const { state, ownKey } = await publicSetup(context, member.companyId);
  return { status: 200, body: { state, ownKey } };
}

// A lost create reply can leave the old companyless token behind a committed membership.
// Refresh only after a submit. Never repeat the write, infer a grant or report an unconfirmed creation.
async function recoverMembership(context: Context, developerId: string) {
  try {
    if (await context.client.renew(context.session) !== "ok") return false;
    const fresh = await context.client.access(context.session, { cache: false });
    return fresh.developerId === developerId && companyOf(fresh) !== undefined;
  } catch { return false; }
}

async function createCompany(context: Context): Promise<RouteAnswer> {
  const body = context.body as Record<string, unknown> | undefined;
  if (body === null || typeof body !== "object" || Array.isArray(body)) return CREATE_WORDS.invalid;
  const github = body["mode"] === "github";
  const rawName = body["name"], inviteCode = body["inviteCode"], requestId = body["requestId"];
  if (typeof rawName !== "string" || rawName.length > 400) return CREATE_WORDS.invalid;
  if (github) {
    if (!keysOnly(body, ["mode", "name", "requestId"]) || typeof requestId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(requestId))
      return refusal(400, "CONFIG_INVALID", "Check your workspace name and try again.");
  } else if (!keysOnly(body, ["name", "inviteCode"]) || typeof inviteCode !== "string" || !INVITE_CODE.test(inviteCode)) return CREATE_WORDS.invalid;
  const name = rawName.replace(/\s+/gu, " ").trim().normalize("NFC");
  if (name.length === 0 || Array.from(name).length > 80 || NAME_UNSAFE.test(name)) return CREATE_WORDS.invalid;
  const access = await context.client.access(context.session, { cache: false });
  if (companyOf(access) !== undefined) return CREATE_WORDS.already;
  if (github) {
    const controls = context.company?.store.publicAccess;
    if (!signupOpen(context) || !controls || !context.network) return paused;
    if (access.signInMethod !== "github" || access.githubSignup !== true) return verifyGithub;
    const gate = await controls.network(context.network, access.developerId, String(requestId), context.session.signedInAt, context.now());
    if (gate === "limited") return CREATE_WORDS.tooMany;
    if (gate === "challenge") return refusal(403, "VERIFY_NETWORK", "Please confirm your GitHub sign-in before continuing.");
    if (await controls.status(undefined, context.now()) !== "pending") return paused;
  }
  let answer: unknown;
  try {
    answer = await context.client.json<unknown>(context.session, COMPANY_CREATE_PATH, { method: "POST", body: github ? { mode: "github", name, requestId } : { name, inviteCode } });
  } catch (error) {
    if (github && error instanceof CodeError && (error.status === 409 || error.status >= 500)) {
      const member = await recoverMembership(context, access.developerId);
      if (member && !isCodeOutcomeUnknown(error)) return CREATE_WORDS.already;
    }
    if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
    if (!(error instanceof CodeError)) throw error;
    // Code's own words never pass through: each outcome has Cloud's fixed answer.
    if (error.status === 403) return github ? verifyGithub : CREATE_WORDS.badCode;
    if (error.status === 409) return CREATE_WORDS.already;
    if (error.status === 429) return CREATE_WORDS.tooMany;
    if (error.status === 404 || error.status === 405 || error.status === 501) return CREATE_WORDS.notYet;
    return CREATE_WORDS.failed;
  }
  const made = companyOf({ ...access, ...(answer !== null && typeof answer === "object" ? answer as Record<string, unknown> : {}) });
  if (made === undefined || made.companyRole !== "owner") return CREATE_WORDS.failed;
  if (github && !made.companyId.startsWith("org_plg1")) return CREATE_WORDS.failed;
  recordFunnel("workspace_created", { company: made.companyId, outcome: github ? "public" : "code" });
  console.log(JSON.stringify({ event: "cloud.company_created", companyId: made.companyId, developerId: access.developerId }));
  if (context.company !== undefined) {
    await saveDefaultCompanyLimit(context.company.store, made.companyId, access.developerId, context.now());
    // AI-ALLOWANCE 1214: a new company's one-time Rovara AI allowance (the install's default). Only here: a company made before this has none, and nothing backfills one.
    const allowance = context.company.rovaraAiAllowanceMicros === undefined ? rovaraAiAllowanceDefault(undefined) : context.company.rovaraAiAllowanceMicros ?? undefined;
    if (!isPublicCompany(made.companyId)) await saveDefaultRovaraAiAllowance(context.company.store, made.companyId, allowance, context.now());
  }
  // The sign-in Cloud holds was made with no company. Code moves such a sign-in into the person's new company when it renews it (Code API 1.42), so renew it now and read the access
  // check again: the person goes on with no second sign-in. A Code that does not (an older one ends the sign-in at the renewal), a busy or failed renewal, or an answer that still
  // names no company is the old way: the app signs the person in again, and the new sign-in carries the company.
  if (await carriesCompany(context, made.companyId)) return { status: 201, body: { companyId: made.companyId } };
  return { status: 201, body: { companyId: made.companyId, signInAgain: true } };
}

/** Whether this sign-in, once Code renewed it, names the company just made (and nothing else). Any failure is "no": the person signs in again. Never throws. */
async function carriesCompany(context: Parameters<Route["answer"]>[0], companyId: string): Promise<boolean> {
  try {
    if (await context.client.renew(context.session) !== "ok") return false;
    return companyOf(await context.client.access(context.session, { cache: false }))?.companyId === companyId;
  } catch {
    return false;
  }
}

export const ONBOARDING_ROUTES: Route[] = [
  { method: "GET", path: /^\/companies\/eligibility$/u, answer: eligibility },
  { method: "GET", path: /^\/companies\/funding$/u, answer: funding },
  { method: "POST", path: /^\/companies$/u, answer: createCompany },
];
