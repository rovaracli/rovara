// Cloud's company data (migration plan v3.2, 2.2 and 2.4, decision 17): per company, its settings and rules, a settings change waiting
// for a second admin, its profile (name, plan) and its invites; and the policy hook's install allow-list (which Code installs may ask
// about which companies). Members, company roles and pre-approved emails live in Code; Cloud never keeps a member list.
//
// Every record carries its company, every read checks it, and nothing is ever addressed by an id alone across companies: an invite's
// bearer token finds the invite, and the route then checks the invite's company against the person's. `LocalCompanyStore` (memory) and
// `DynamoCompanyStore` (company-dynamo.ts) meet the same tests (tests/unit/company-store.test.ts).
import type { PublicAccess } from "./public-access.js";
import { POLICY_HOOK_PATTERNS, type CompanyRules, type CompanyRulesReader, type PolicyHookInstalls, type PublicJwk } from "./policy-hook.js";
import { COMPANY_MONTHLY_DEFAULT_USD_MICROS, defaultCompanySettings, hookRulesOf, plainObject, validateCompanySettings, type CompanyBudgets, type CompanySettings } from "./company-settings.js";

export const COMPANY_ID = POLICY_HOOK_PATTERNS.OrgId;

/** A write that lost to another (a version, a revision or a state changed since it was read; a request id already used). */
export class CompanyStoreConflict extends Error {
  constructor(readonly what: string) {
    super(`${what} changed since it was read`);
  }
}

/**
 * `createdAt` (AI-ALLOWANCE 1214): when Cloud first saved the company's settings (its set-up time), written once with the first save and kept by every later save, never added to an item saved without it.
 * The model gateway reads it when a company has no Rovara AI allowance item: one at or after the install's cutoff is held to the install's default allowance (fail closed); none means a company set up before it.
 */
export interface StoredSettings { companyId: string; settings: unknown; version: number; updatedAt?: string; updatedBy?: string; createdAt?: string }
export interface PendingSettingsChange {
  companyId: string;
  changeId: string;
  /** The whole document the change would write. */
  settings: CompanySettings;
  /** The settings version it was proposed on: it applies only on that version. */
  baseVersion: number;
  proposedBy: string;
  proposedAt: string;
  expiresAt: string;
}
export interface CompanyProfile { companyId: string; name: string; plan: string; version: number; updatedAt?: string; updatedBy?: string }
/** `unconfirmed`: stored, Code not yet told. `revoking`: Code is being told to drop it. Only `pending` invites can be accepted. */
export type InviteState = "unconfirmed" | "pending" | "revoking" | "accepted" | "revoked";
export interface InviteRecord {
  companyId: string;
  inviteId: string;
  requestId: string;
  role: "admin" | "member";
  /** Lower case. Code is told it is pre-approved; the app only ever sees it masked. */
  email: string;
  /** sha256 (hex) of the bearer token in the invite link; the token itself is never stored. */
  tokenHash: string;
  /**
   * True when the link's token is Code's single-use invite secret (DEC 254h; `tokenHash` is its SHA-256): the join sends it to Code's sign-in.
   * Absent: Cloud's own token, from a Code that mints no secret (the join sends only the company, and Code checks the email).
   */
  codeSecret?: true;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  state: InviteState;
  revision: number;
  revokedAt?: string;
  acceptedAt?: string;
  acceptedBy?: string;
  /** The company's name when the invite was made, for the join page ("Join <company> on Rovara"). An older invite has none. */
  companyName?: string;
}
/** A Code install the policy hook answers: its pinned public keys (at most two, for rotation) and the companies it may ask about. */
/**
 * DEC 240: which AI the company's agents use ("AI for your agents"). The model gateway reads the same item (model-gateway agent-ai.ts):
 * "rovara" is Rovara's AI (charged per use), "anthropic_key" the company's own Anthropic key, "bedrock_byo" its own Bedrock (DEC 238),
 * "openai_key" / "openrouter_key" its own OpenAI / OpenRouter key (DEC 254t, only where the kind is switched on). No saved choice: the
 * gateway's company-key mode as before.
 */
export const AGENT_AI_SOURCES = ["rovara", "anthropic_key", "bedrock_byo", "openai_key", "openrouter_key", "custom_endpoint"] as const;
export type AgentAiSource = (typeof AGENT_AI_SOURCES)[number];
/**
 * `fallback` (DEC 254zzz84(4)): the company's saved order after its first choice (`source`), e.g. its own key first, then Rovara's AI. The gateway admits a call on
 * the first of them that can take it (model-gateway server.ts). Absent or empty: the first choice alone, exactly as before (the row then carries no `fallback`).
 */
export interface AgentAiChoice { companyId: string; source: AgentAiSource; version: number; updatedAt: string; updatedBy: string; fallback?: AgentAiSource[] }
export const validAgentAiSource = (value: unknown): value is AgentAiSource => typeof value === "string" && (AGENT_AI_SOURCES as readonly string[]).includes(value);
/** The most sources after the first choice (the gateway's AGENT_AI_FALLBACK_MAX; a contract test holds them equal). */
export const AGENT_AI_FALLBACK_MAX = 5;
/** A fallback list: distinct known sources, not the first choice, at most AGENT_AI_FALLBACK_MAX (the gateway's validFallback). */
export function validAgentAiFallback(value: unknown, source: AgentAiSource): value is AgentAiSource[] {
  if (!Array.isArray(value) || value.length > AGENT_AI_FALLBACK_MAX) return false;
  const seen = new Set<string>([source]);
  for (const entry of value) { if (!validAgentAiSource(entry) || seen.has(entry)) return false; seen.add(entry); }
  return true;
}
/**
 * DEC 254t (a): the company AI source kinds the code supports (the contracts' SOURCE_KINDS_AT_LAUNCH and the gateway's AI_SOURCE_KINDS;
 * a contract test holds them equal). CLOUD_AI_SOURCE_KINDS names the kinds this install's owner switched on after each real-key check
 * passed. Absent or empty: none.
 */
export const AI_SOURCE_KINDS = ["anthropic", "openai", "openrouter", "bedrock", "endpoint"] as const;
export type AiSourceKind = (typeof AI_SOURCE_KINDS)[number];
/** The agent source each kind is chosen as (the gateway's AGENT_SOURCE_OF_KIND). */
export const AGENT_SOURCE_OF_KIND: Readonly<Record<AiSourceKind, string>> = Object.freeze({ anthropic: "anthropic_key", openai: "openai_key", openrouter: "openrouter_key", bedrock: "bedrock_byo", endpoint: "custom_endpoint" });
/** The sources that were live before the switch (DEC 236, DEC 238): choosable as before, switch or no switch (the gateway's PRE_SWITCH_AGENT_SOURCES). */
export const PRE_SWITCH_AGENT_SOURCES: readonly string[] = ["anthropic_key", "bedrock_byo"];
/** The pre-switch sources that stay live only on an install that names no kinds (the gateway's PRE_SWITCH_ONLY_WITHOUT_KINDS: DEC 254zzz520 covers the product route, not the agents). */
export const PRE_SWITCH_ONLY_WITHOUT_KINDS: readonly string[] = ["bedrock_byo"];
/** CLOUD_AI_SOURCE_KINDS: comma-separated supported kinds, no spaces, no repeats; absent or empty is none; anything else throws (fixed words). */
export function parseAiSourceKinds(value: string | undefined): Set<AiSourceKind> {
  if (value === undefined || value === "") return new Set();
  const kinds = value.split(",");
  if (kinds.length > AI_SOURCE_KINDS.length || new Set(kinds).size !== kinds.length || !kinds.every((kind) => (AI_SOURCE_KINDS as readonly string[]).includes(kind))) throw new Error("invalid AI source kinds");
  return new Set(kinds as AiSourceKind[]);
}
/** Whether an agent source is switched on for this install: Rovara's AI and the pre-switch sources always; any other only when its kind is on. */
export function agentSourceSwitchedOn(source: string, switchedOn: ReadonlySet<string>): boolean {
  if (source === "rovara" || (PRE_SWITCH_AGENT_SOURCES.includes(source) && (switchedOn.size === 0 || !PRE_SWITCH_ONLY_WITHOUT_KINDS.includes(source)))) return true;
  const kind = AI_SOURCE_KINDS.find((k) => AGENT_SOURCE_OF_KIND[k] === source);
  return kind !== undefined && switchedOn.has(kind);
}

/** DEC 254zzz525: the old DEC 254zzz279 backfill wrote `bedrock_byo` ("backfill:..." as the writer) for companies that only had a role. That row is not a choice the company made: every read treats it as no choice (the row and its version stay, so a later save still matches). The gateway holds the same rule (agent-ai.ts backfilledBedrockChoice). */
export const BACKFILL_UPDATED_BY = /^backfill:/u;
export function explicitAgentChoice(choice: AgentAiChoice | undefined): AgentAiChoice | undefined {
  return choice !== undefined && choice.source === "bedrock_byo" && BACKFILL_UPDATED_BY.test(choice.updatedBy) ? undefined : choice;
}
/** R-1 / DEC 254zzz279, narrowed by DEC 254zzz525: saved choices win; otherwise own Anthropic, else Rovara AI. A connected own Bedrock role never becomes the default (own Bedrock only when explicitly chosen). Unknown connections are never guessed. Exemption affects billing only. */
export type EffectiveAgentSource = { source: AgentAiSource | null; isDefault: boolean };
export function effectiveAgentSource(input: { saved: AgentAiSource | undefined; exempt: boolean; keyConnected: boolean | null }): EffectiveAgentSource {
  if (input.saved !== undefined) return { source: input.saved, isDefault: false };
  if (input.keyConnected === null) return { source: null, isDefault: false };
  if (input.keyConnected) return { source: "anthropic_key", isDefault: true };
  return { source: "rovara", isDefault: true };
}
export const ROVARA_AI_EXEMPT_MAX = 10;
const EXEMPT_COMPANY = /^org_[0-9a-z]{20}$/u;
/** CLOUD_ROVARA_AI_EXEMPT (the same ids as the gateway's GATEWAY_ROVARA_AI_EXEMPT): company ids, comma-separated, at most ten, no repeats. Absent or empty: none. Anything else throws (fixed words, the value never repeated). */
export function parseRovaraAiExempt(value: string | undefined): Set<string> {
  if (value === undefined || value === "") return new Set();
  const ids = value.split(",").map((id) => id.trim());
  if (ids.length > ROVARA_AI_EXEMPT_MAX || ids.some((id) => !EXEMPT_COMPANY.test(id)) || new Set(ids).size !== ids.length) throw new Error("invalid rovara ai exempt companies");
  return new Set(ids);
}

/**
 * Lead 3 B1 (DEC 254t b): a monthly limit of its own for one project or one person, over the company default (`settings.budgets`). One item
 * per override in the Companies table (`SPEND_LIMIT#PROJECT#<project>` / `SPEND_LIMIT#PERSON#<developer id>` under the company); the model
 * gateway reads the same item on every call (model-gateway company-caps.ts; deploy.ts GATEWAY_COMPANY_SPEND_LIMITS; a contract test holds the
 * two together). Amounts are whole micro-dollars, never null (no override is how a company default applies).
 */

/**
 * What a limit can be about (`scope`): the id's format, which the routes check against Code (a project Code knows, a person it lists in the company)
 * and the gateway checks against its token's own formats. `idSource` is the pattern without anchors (the route paths are built from it).
 */
/** What the two gateway-enforced kinds allow without an override, in micro-dollars (model-gateway upkeep-cap.ts and answers-route.ts hold the same numbers; a contract test keeps them equal). */
export const UPKEEP_DEFAULT_MONTH_MICROS = 25_000_000;
export const ANSWERS_DEFAULT_MONTH_MICROS = 20_000_000;
export const SPEND_LIMIT_SCOPES = {
  project: { idSource: "[a-z][a-z0-9-]{0,62}", id: /^[a-z][a-z0-9-]{0,62}$/u },
  person: { idSource: "[a-f0-9]{64}", id: /^[a-f0-9]{64}$/u },
  // A limit about the company itself (L4-E: the answers limit): its id is the company's own, and the routes accept no other.
  company: { idSource: "org_[0-9a-z]{20}", id: /^org_[0-9a-z]{20}$/u },
} as const;
export type SpendLimitScope = keyof typeof SPEND_LIMIT_SCOPES;

/** One kind of limit. Everything a kind needs on Cloud's side is here; the gateway's own table (deploy.ts GATEWAY_COMPANY_SPEND_LIMITS) repeats `kind`, `scope` and `sortPrefix`. */
export interface SpendLimitKindDef {
  /** The name stored in the item's `kind` and used in audit subjects. */
  kind: string;
  scope: SpendLimitScope;
  /** The item's sort key is this followed by the id. No kind's prefix may begin with another's (a test walks the table). */
  sortPrefix: string;
  /** The members of `GET /org/spend-limits` that list this kind's items and give its bound, and the path segment `PUT /org/spend-limits/<segment>/<id>` takes. */
  listKey: string;
  segment: string;
  /** The most overrides of this kind a company may keep. */
  max: number;
  /** What applies when there is no override: the company default for this kind (null: no limit). */
  defaultOf(budgets: CompanyBudgets): number | null;
}
/**
 * THE table of limit kinds. The key builder, the validation, the store, the routes and the page's rows all come from it. To add a kind: one entry here, one in the
 * gateway's table (its deploy.ts, in Rovara Code), and the point there that enforces it (docs/gateway-client.md, "Changing a format"). tests/unit/spend-limits-routes.test.ts and
 * tests/contract/spend-limits-contract.test.ts walk every entry.
 */
export const SPEND_LIMIT_KINDS = [
  { kind: "project_month", scope: "project", sortPrefix: "SPEND_LIMIT#PROJECT#", listKey: "projects", segment: "projects", max: 200, defaultOf: (budgets) => budgets.projectMonthlyUsdMicros },
  { kind: "person_month", scope: "person", sortPrefix: "SPEND_LIMIT#PERSON#", listKey: "people", segment: "people", max: 200, defaultOf: (budgets) => budgets.memberMonthlyUsdMicros },
  // Lead 4 L4-E (DEC 254z(2)): a project's monthly cap on nightly upkeep AI, default $25. $0 = no upkeep spend. Enforced by the gateway (upkeep-cap.ts), which can only tighten the project and company caps.
  { kind: "upkeep_month", scope: "project", sortPrefix: "SPEND_LIMIT#UPKEEP#", listKey: "upkeep", segment: "upkeep", max: 200, defaultOf: () => UPKEEP_DEFAULT_MONTH_MICROS },
  // Lead 4 L4-E (DEC 254z-amend2): the company's monthly limit on answers (hosted Ask, smart Just answer) on its own AI key, default $20 (a placeholder). One item per company. Enforced by the gateway's answers route.
  { kind: "answers_month", scope: "company", sortPrefix: "SPEND_LIMIT#ANSWERS#", listKey: "answers", segment: "answers", max: 1, defaultOf: () => ANSWERS_DEFAULT_MONTH_MICROS },
] as const satisfies readonly SpendLimitKindDef[];
export type SpendLimitKind = (typeof SPEND_LIMIT_KINDS)[number]["kind"];
const KIND_DEFS: readonly SpendLimitKindDef[] = SPEND_LIMIT_KINDS;
/** The table's entry for a kind. */
export const spendLimitDef = (kind: SpendLimitKind): SpendLimitKindDef => KIND_DEFS.find((def) => def.kind === kind)!;
export interface SpendLimit { companyId: string; kind: SpendLimitKind; id: string; monthlyUsdMicros: number; version: number; updatedAt: string; updatedBy: string }
/** The sort-key prefix and the id format of each kind (from the table). */
export const SPEND_LIMIT_SORT_PREFIX = Object.freeze(Object.fromEntries(KIND_DEFS.map((def) => [def.kind, def.sortPrefix]))) as Readonly<Record<SpendLimitKind, string>>;
export const SPEND_LIMIT_ID = Object.freeze(Object.fromEntries(KIND_DEFS.map((def) => [def.kind, SPEND_LIMIT_SCOPES[def.scope].id]))) as Readonly<Record<SpendLimitKind, RegExp>>;
/** Overrides a company may keep of each kind; a read lists at most this many (and says when there were more). */
export const SPEND_LIMITS_MAX = Object.freeze(Object.fromEntries(KIND_DEFS.map((def) => [def.kind, def.max]))) as Readonly<Record<SpendLimitKind, number>>;
/** The company's overrides by kind, and whether any kind had more than its bound. */
export interface SpendLimitList { limits: Record<SpendLimitKind, SpendLimit[]>; partial: boolean }
/** The most one override may be: the backend's own ceiling for a budget ($1,000,000), as the gateway reads it. */
export const SPEND_LIMIT_MICROS_MAX = 1_000_000_000_000;
/** What a write was decided against: the override as read (its version and amount; none = absent) and the settings version the default came from. */
export interface SpendLimitBasis { override: { version: number; monthlyUsdMicros: number } | undefined; settingsVersion: number }
export const validSpendLimit = (value: unknown, companyId: string, kind: SpendLimitKind, id: string): value is SpendLimit => {
  const v = value as Partial<SpendLimit> | null | undefined;
  return v !== null && typeof v === "object" && v.companyId === companyId && v.kind === kind && v.id === id
    && typeof v.monthlyUsdMicros === "number" && Number.isSafeInteger(v.monthlyUsdMicros) && v.monthlyUsdMicros >= 0 && v.monthlyUsdMicros <= SPEND_LIMIT_MICROS_MAX
    && typeof v.version === "number" && Number.isSafeInteger(v.version) && v.version >= 1 && typeof v.updatedAt === "string" && typeof v.updatedBy === "string";
};

export interface HookInstall { issuer: string; keys: PublicJwk[]; companyIds: string[]; updatedAt: string }

/** confirmInvite's arguments: one unconfirmed invite and itself, pending, under its new token hash (nothing else may move). */
export function sameInvite(unconfirmed: InviteRecord, confirmed: InviteRecord): void {
  if (unconfirmed.state !== "unconfirmed" || confirmed.state !== "pending" || confirmed.companyId !== unconfirmed.companyId || confirmed.inviteId !== unconfirmed.inviteId
    || confirmed.requestId !== unconfirmed.requestId || !/^[a-f0-9]{64}$/u.test(confirmed.tokenHash)) throw new Error("confirmInvite takes one unconfirmed invite and itself, pending");
}

export const PENDING_CHANGE_DAYS = 7;
export const INVITE_DAYS = 7;
/** Invites a company may have open (unconfirmed, pending or revoking, not expired) at once. */
export const OPEN_INVITES_MAX = 100;
/** Invite records read per company list; more and the list says it is partial. */
export const INVITES_READ_MAX = 2_000;
export const HOOK_INSTALL_COMPANIES_MAX = 500;

/** The providers a project connects, as the product key store names them (`gemini` is Google AI Studio). */
export const KEY_TEST_PROVIDERS = ["gemini", "vertex", "bedrock", "anthropic", "openai", "openrouter", "endpoint"] as const;
export type KeyTestProvider = (typeof KEY_TEST_PROVIDERS)[number];
/** What the last key test of one provider on one project said: `accepted` (the key was saved) or `refused` (nothing was saved). A test that could not be completed leaves no record. */
export interface KeyTest { at: number; result: "accepted" | "refused" }
export const validKeyTest = (value: unknown): value is KeyTest => typeof value === "object" && value !== null && Number.isSafeInteger((value as KeyTest).at) && (value as KeyTest).at >= 0 && ((value as KeyTest).result === "accepted" || (value as KeyTest).result === "refused");
export const KEY_TEST_PROJECT = /^[a-z][a-z0-9-]{0,62}$/u;

export interface CompanyStore {
  readonly publicAccess?: PublicAccess;
  /** The last key test of each provider on a project (AI-SETTINGS-BUILD-1202), by provider. Rows that do not read as this company's are left out. */
  keyTests(companyId: string, project: string): Promise<Partial<Record<KeyTestProvider, KeyTest>>>;
  /** Records the last key test of one provider on a project: one write, replacing the earlier one. */
  putKeyTest(companyId: string, project: string, provider: KeyTestProvider, test: KeyTest): Promise<void>;
  /** The company's saved settings as stored (the caller validates), or undefined when none were saved. */
  settings(companyId: string): Promise<StoredSettings | undefined>;
  /** Saves settings at `expectedVersion + 1`; `expectedVersion` 0 means none saved yet. Throws CompanyStoreConflict. */
  putSettings(companyId: string, settings: CompanySettings, expectedVersion: number, by: string, at: string): Promise<number>;
  /** The change waiting for a second admin, unless it expired. */
  pendingChange(companyId: string, nowMs: number): Promise<PendingSettingsChange | undefined>;
  /** Throws CompanyStoreConflict when a live change is already waiting. */
  proposeChange(change: PendingSettingsChange, nowMs: number): Promise<void>;
  /** Drops the waiting change if it is still `changeId`. False when it isn't. */
  dropChange(companyId: string, changeId: string): Promise<boolean>;
  /** In one write: drops the waiting change (still `change.changeId`) and saves its settings at `baseVersion + 1`. Throws CompanyStoreConflict. */
  applyChange(change: PendingSettingsChange, by: string, at: string): Promise<number>;
  profile(companyId: string): Promise<CompanyProfile | undefined>;
  /** Saves at `expectedVersion + 1` (0: none saved yet). Throws CompanyStoreConflict. */
  putProfile(profile: Omit<CompanyProfile, "version">, expectedVersion: number): Promise<number>;
  /** Stores a new invite with its request id and token. Throws CompanyStoreConflict when the request id (or invite id) was used. */
  createInvite(invite: InviteRecord): Promise<void>;
  invite(companyId: string, inviteId: string): Promise<InviteRecord | undefined>;
  inviteByRequest(companyId: string, requestId: string): Promise<InviteRecord | undefined>;
  /** The invite a token's hash names, with its company: the caller checks that company. */
  inviteByToken(tokenHash: string): Promise<InviteRecord | undefined>;
  /** The company's invites, newest first; `partial` when there were more than INVITES_READ_MAX. */
  invites(companyId: string): Promise<{ invites: InviteRecord[]; partial: boolean }>;
  /** Writes `next` if the stored invite still has `expected` revision and state. Throws CompanyStoreConflict. */
  updateInvite(next: InviteRecord, expected: { revision: number; state: InviteState }): Promise<void>;
  /**
   * Makes an unconfirmed invite usable under the link token Code minted (DEC 254h), in one write: `confirmed` (the same invite, now pending, its
   * `tokenHash` the new token's) replaces `unconfirmed` and the token row moves to the new hash. Throws CompanyStoreConflict when the stored
   * invite isn't `unconfirmed` at its revision, or another invite holds the new hash.
   */
  confirmInvite(unconfirmed: InviteRecord, confirmed: InviteRecord): Promise<void>;
  /** Removes an unconfirmed invite (Code never took it), with its request id and token. */
  removeInvite(invite: InviteRecord): Promise<void>;
  /** The company's agent AI choice (DEC 240), or undefined when none was saved or the row does not read as this company's. */
  agentAi(companyId: string): Promise<AgentAiChoice | undefined>;
  /** Saves the choice at `expectedVersion + 1` (0: none saved yet). Throws CompanyStoreConflict. */
  putAgentAi(choice: Omit<AgentAiChoice, "version">, expectedVersion: number): Promise<number>;
  /** AI-ALLOWANCE 1214: the company's one-time Rovara AI allowance, or undefined when it has none (every company made before it). An item that does not read as this company's THROWS (an outage, never "none"). */
  rovaraAiAllowance(companyId: string): Promise<RovaraAiAllowance | undefined>;
  /** Saves the allowance at version 1 only when the company has none: true when it wrote, false when one was already there (never overwritten). Only company creation calls this; no app route writes the item. */
  createRovaraAiAllowance(allowance: Omit<RovaraAiAllowance, "version">): Promise<boolean>;
  /** One override, or undefined when none is saved. An item that does not read as exactly this company's, kind's and id's THROWS (an outage, never "none saved"). */
  spendLimit(companyId: string, kind: SpendLimitKind, id: string): Promise<SpendLimit | undefined>;
  /** The company's overrides, each kind at most SPEND_LIMITS_MAX (`partial` when there were more). Throws when any item does not read. */
  spendLimits(companyId: string): Promise<SpendLimitList>;
  /**
   * Saves the override at `basis.override.version + 1` (version 1 when there is none), only while it is still exactly `basis.override` AND the
   * company settings are still at `basis.settingsVersion` (the default the change was judged against). Throws CompanyStoreConflict.
   */
  putSpendLimit(limit: Omit<SpendLimit, "version">, basis: SpendLimitBasis): Promise<number>;
  /** Removes the override, under the same two conditions. `basis.override` must be present. Throws CompanyStoreConflict. */
  removeSpendLimit(companyId: string, kind: SpendLimitKind, id: string, basis: SpendLimitBasis): Promise<void>;
  hookInstall(issuer: string): Promise<HookInstall | undefined>;
  /** An install operator's change (no app route writes this). Throws on an install that does not read. */
  putHookInstall(install: HookInstall): Promise<void>;
  removeHookInstall(issuer: string): Promise<void>;
  /**
   * The company's trial (L2-8), or undefined when it has none. Throws for a company id that does not read; a row that is not this company's
   * or does not name a GitHub account reads as none.
   */
  trial(companyId: string): Promise<CompanyTrial | undefined>;
  /**
   * The one-trial-per-GitHub-account rule (`github=trial_used`; guided onboarding PR 2, L2-8): unlocks the company's trial for the GitHub
   * account, and claims that account for this company, in ONE write: both happen or neither. "unlocked" (now), "held" (this company already
   * holds its trial from this account: nothing changes), "already" (this company's trial came from another account: the company claims
   * nothing more), "used" (another company holds this account's trial, or the claim does not read: no trial, nothing written). The GitHub
   * user id is Code's checked answer (the claim's `githubUser.id`), never anything the browser sent.
   */
  unlockTrial(githubUserId: number, companyId: string, at: string): Promise<TrialUnlock>;
}

/**
 * AI-ALLOWANCE 1214 (owner decisions 12-14): a new company's ONE-TIME total of Rovara's own AI, in micro-dollars, never reset. `COMPANY#<org>` / `ROVARA_AI_ALLOWANCE` in the Companies table; the model gateway reads it on every
 * call Rovara bills to the company and holds that call to the allowance (Rovara Code's company-caps.ts `allowanceOfItem` holds the same rule). Cloud writes it once, when the company is created; only the operator tool
 * (rovara-ai-allowance-operator.ts, no route) changes it. A company with no item has no allowance.
 */
export interface RovaraAiAllowance { companyId: string; allowanceUsdMicros: number; version: number; updatedAt: string; updatedBy: string }
export const ROVARA_AI_ALLOWANCE_SORT_KEY = "ROVARA_AI_ALLOWANCE";
/** The backend's ceiling for one amount: $1,000,000 in micro-dollars (the gateway's GATEWAY_COMPANY_BUDGET_MAX). */
export const ROVARA_AI_ALLOWANCE_MAX_MICROS = 1_000_000_000_000;
/** Whether an amount is one an allowance may hold: whole micro-dollars from 0 to the ceiling. */
export const validAllowanceMicros = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= ROVARA_AI_ALLOWANCE_MAX_MICROS;
/** A stored item as an allowance: undefined for no item, null for one that does not read as this company's (the gateway refuses such a company's Rovara AI calls). */
export function allowanceOfItem(item: Record<string, unknown> | undefined, companyId: string): RovaraAiAllowance | null | undefined {
  if (item === undefined) return undefined;
  const { allowanceUsdMicros, version, updatedAt, updatedBy } = item;
  if (item["companyId"] !== companyId || !validAllowanceMicros(allowanceUsdMicros) || typeof version !== "number" || !Number.isSafeInteger(version) || version < 1) return null;
  return { companyId, allowanceUsdMicros, version, updatedAt: typeof updatedAt === "string" ? updatedAt : "", updatedBy: typeof updatedBy === "string" ? updatedBy : "" };
}
/** The install's default for new companies: CLOUD_ROVARA_AI_ALLOWANCE_USD, whole dollars (default 50); `off` saves none. Anything else throws at start, with fixed words. */
export function rovaraAiAllowanceDefault(value: string | undefined): number | undefined {
  if (value === undefined || value === "") return 50_000_000;
  if (value === "off") return undefined;
  if (!/^[0-9]{1,7}$/u.test(value) || !validAllowanceMicros(Number(value) * 1_000_000)) throw new Error("CLOUD_ROVARA_AI_ALLOWANCE_USD: give whole dollars from 0 to 1000000, or off");
  return Number(value) * 1_000_000;
}
/** Who the default is recorded as. */
export const DEFAULT_ALLOWANCE_BY = "system:new-company-default";
/** How many times the default allowance is asked to be saved: once, and once again after a failure. */
export const ALLOWANCE_SAVE_ATTEMPTS = 2;
/**
 * Saves the install's default allowance for a company just created (never for one that has an item: it is not overwritten). Logs one line with the company id only. A failure is tried once more; a second failure is logged at
 * ERROR level (`cloud.company_ai_allowance_failed`, for an alarm) and returns false: the company is made either way, and the model gateway still holds it to the install's default (its settings carry a set-up time at or after
 * the cutoff: company-caps.ts CompanyRovaraAllowance). `amountMicros` undefined (the install's default is off): nothing is saved.
 */
export async function saveDefaultRovaraAiAllowance(store: CompanyStore, companyId: string, amountMicros: number | undefined, now: Date): Promise<boolean> {
  if (amountMicros === undefined || !COMPANY_ID.test(companyId) || !validAllowanceMicros(amountMicros)) return false;
  for (let attempt = 1; attempt <= ALLOWANCE_SAVE_ATTEMPTS; attempt++) {
    try {
      const wrote = await store.createRovaraAiAllowance({ companyId, allowanceUsdMicros: amountMicros, updatedAt: now.toISOString(), updatedBy: DEFAULT_ALLOWANCE_BY });
      if (wrote) console.log(JSON.stringify({ event: "cloud.company_ai_allowance_saved", companyId }));
      return wrote;
    } catch {
      if (attempt === ALLOWANCE_SAVE_ATTEMPTS) console.error(JSON.stringify({ level: "error", event: "cloud.company_ai_allowance_failed", companyId }));
    }
  }
  return false;
}

/** A company's trial: unlocked by one GitHub account (L2-8). */
export interface CompanyTrial { companyId: string; githubUserId: number; unlockedAt: string }
export type TrialUnlock = "unlocked" | "held" | "already" | "used";
/** A GitHub user id as GitHub numbers them. */
export const validGithubUserId = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;

const isoTime = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/u.test(value) && Number.isFinite(Date.parse(value));
const B64URL = /^[A-Za-z0-9_-]+$/u;

/** Whether a stored or given install reads: an https issuer, one or two RSA keys of 2048 bits or more, and its companies. */
export function validHookInstall(value: unknown): value is HookInstall {
  if (!plainObject(value) || Object.keys(value).sort().join(",") !== "companyIds,issuer,keys,updatedAt") return false;
  const { issuer, keys, companyIds, updatedAt } = value;
  if (typeof issuer !== "string" || !POLICY_HOOK_PATTERNS.Issuer.test(issuer) || !isoTime(updatedAt)) return false;
  if (!Array.isArray(keys) || keys.length < 1 || keys.length > 2) return false;
  const kids = new Set<string>();
  for (const key of keys) {
    if (!plainObject(key) || !Object.keys(key).every((name) => ["kty", "n", "e", "kid", "alg", "use"].includes(name))) return false;
    if (key["kty"] !== "RSA" || typeof key["kid"] !== "string" || !POLICY_HOOK_PATTERNS.Kid.test(key["kid"]) || kids.has(key["kid"])) return false;
    // 2048 bits is 256 bytes, 342 base64url characters.
    if (typeof key["n"] !== "string" || !B64URL.test(key["n"]) || key["n"].length < 342 || key["n"].length > 1366 || typeof key["e"] !== "string" || !B64URL.test(key["e"]) || key["e"].length > 8) return false;
    if ((key["alg"] !== undefined && key["alg"] !== "RS256") || (key["use"] !== undefined && key["use"] !== "sig")) return false;
    kids.add(key["kid"]);
  }
  if (!Array.isArray(companyIds) || companyIds.length < 1 || companyIds.length > HOOK_INSTALL_COMPANIES_MAX) return false;
  return companyIds.every((id) => typeof id === "string" && COMPANY_ID.test(id)) && new Set(companyIds).size === companyIds.length;
}

/**
 * Gives a company the default monthly limit ($500, owner decision 4) when it has none, so the gateway (which refuses a company with no limit) serves its AI calls.
 * "None" is exactly two states: no saved row at all (created at version 0), or a saved row whose monthly limit is unset (null; the gateway refuses that the same way), written
 * at the row's own version. Any number already saved, including 0, is never touched, and neither is a row that does not read. Every write is conditional on the version just read, so
 * two runs at once change one row once (the loser's write conflicts and is dropped). Logs one line with the company id only, when it wrote. A failure is logged and returns false:
 * the caller goes on with what it had before.
 */
export async function saveDefaultCompanyLimit(store: CompanyStore, companyId: string, by: string, now: Date): Promise<boolean> {
  if (!COMPANY_ID.test(companyId)) return false;
  try {
    const stored = await store.settings(companyId);
    let settings: CompanySettings, version = 0;
    if (stored === undefined) settings = defaultCompanySettings();
    else {
      const read = stored.companyId === companyId ? validateCompanySettings(stored.settings) : undefined;
      if (read === undefined || !read.ok || read.settings.budgets.companyMonthlyUsdMicros !== null) return false;
      settings = read.settings;
      version = stored.version;
    }
    settings.budgets = { ...settings.budgets, companyMonthlyUsdMicros: COMPANY_MONTHLY_DEFAULT_USD_MICROS };
    if (!validateCompanySettings(settings).ok) return false;
    await store.putSettings(companyId, settings, version, by, now.toISOString());
    console.log(JSON.stringify({ event: "cloud.company_default_limit_saved", companyId }));
    return true;
  } catch (error) {
    if (!(error instanceof CompanyStoreConflict)) console.log(JSON.stringify({ event: "cloud.company_default_limit_failed", companyId }));
    return false;
  }
}
/** Who the lazy backfill is recorded as. */
export const DEFAULT_LIMIT_BACKFILL_BY = "system:default-company-limit";

/** The settings a company works under: saved and readable, the defaults when none were saved, undefined when the saved row does not read. */
export async function companySettings(store: CompanyStore, companyId: string): Promise<{ settings: CompanySettings; version: number; updatedAt?: string; updatedBy?: string } | undefined> {
  const stored = await store.settings(companyId);
  if (stored === undefined) return { settings: defaultCompanySettings(), version: 0 };
  if (stored.companyId !== companyId) return undefined;
  const read = validateCompanySettings(stored.settings);
  if (!read.ok) return undefined;
  return { settings: read.settings, version: stored.version, ...(stored.updatedAt === undefined ? {} : { updatedAt: stored.updatedAt }), ...(stored.updatedBy === undefined ? {} : { updatedBy: stored.updatedBy }) };
}

/**
 * Like `companySettings`, but a company with no monthly limit (no saved row, or a row whose limit is unset: one made before the $500 default was saved at creation) first gets the default, then reads it back.
 * It is used where every company passes sooner or later (the policy hook's question at each action, and the Work page's budget read), so an existing company is backfilled the
 * first time it works, with no one running anything by hand. Only a missing limit is ever filled; if the save fails the company works under the unsaved defaults as before.
 */
export async function ensureCompanySettings(store: CompanyStore, companyId: string): Promise<{ settings: CompanySettings; version: number; updatedAt?: string; updatedBy?: string } | undefined> {
  await saveDefaultCompanyLimit(store, companyId, DEFAULT_LIMIT_BACKFILL_BY, new Date());
  return companySettings(store, companyId);
}

/**
 * The policy hook's rules reader over the store. The hook asks only about a company on the asking install's allow-list, so a company
 * with no saved settings answers the defaults; a saved row that does not read answers undefined, which the hook turns into a refusal.
 */
export class StoreCompanyRules implements CompanyRulesReader {
  constructor(private readonly store: CompanyStore) {}
  async read(companyId: string): Promise<CompanyRules | undefined> {
    if (!COMPANY_ID.test(companyId)) return undefined;
    const current = await ensureCompanySettings(this.store, companyId);
    return current === undefined ? undefined : hookRulesOf(current.settings);
  }
}

/** The policy hook's install allow-list over the store. An install that does not read is unknown, so every question from it is refused. */
export class StoreHookInstalls implements PolicyHookInstalls {
  constructor(private readonly store: CompanyStore) {}
  async keysFor(issuer: string): Promise<{ keys: readonly PublicJwk[]; companyIds: readonly string[] } | undefined> {
    const install = await this.store.hookInstall(issuer);
    if (install === undefined || !validHookInstall(install) || install.issuer !== issuer) return undefined;
    return { keys: install.keys, companyIds: install.companyIds };
  }
}

const copy = <T>(value: T): T => structuredClone(value);
const liveChange = (change: PendingSettingsChange | undefined, nowMs: number) => (change !== undefined && Date.parse(change.expiresAt) > nowMs ? change : undefined);

/** Company data in this server's memory (tests, `cloud:local`). */
export class LocalCompanyStore implements CompanyStore {
  private readonly settingsOf = new Map<string, StoredSettings>();
  private readonly pendingOf = new Map<string, PendingSettingsChange>();
  private readonly profiles = new Map<string, CompanyProfile>();
  private readonly invitesOf = new Map<string, Map<string, InviteRecord>>();
  private readonly requests = new Map<string, string>();
  private readonly tokens = new Map<string, { companyId: string; inviteId: string }>();
  private readonly installs = new Map<string, HookInstall>();
  private readonly agentAiOf = new Map<string, AgentAiChoice>();
  private readonly allowanceOf = new Map<string, Record<string, unknown>>();
  private readonly githubTrials = new Map<number, string>();
  private readonly trials = new Map<string, CompanyTrial>();
  private readonly keyTestsOf = new Map<string, KeyTest>();

  async keyTests(companyId: string, project: string) {
    const out: Partial<Record<KeyTestProvider, KeyTest>> = {};
    for (const provider of KEY_TEST_PROVIDERS) { const test = this.keyTestsOf.get(`${companyId}\u0000${project}\u0000${provider}`); if (test !== undefined) out[provider] = { ...test }; }
    return out;
  }

  async putKeyTest(companyId: string, project: string, provider: KeyTestProvider, test: KeyTest) {
    if (!COMPANY_ID.test(companyId) || !KEY_TEST_PROJECT.test(project) || !(KEY_TEST_PROVIDERS as readonly string[]).includes(provider) || !validKeyTest(test)) throw new Error("invalid key test");
    this.keyTestsOf.set(`${companyId}\u0000${project}\u0000${provider}`, { at: test.at, result: test.result });
  }

  async trial(companyId: string) {
    if (!COMPANY_ID.test(companyId)) throw new Error("the company id does not read");
    const trial = this.trials.get(companyId);
    return trial === undefined ? undefined : copy(trial);
  }

  /** Both maps are checked and written with no await between, so this is one step: a racing call sees all of it or none of it. */
  async unlockTrial(githubUserId: number, companyId: string, at: string): Promise<TrialUnlock> {
    if (!validGithubUserId(githubUserId) || !COMPANY_ID.test(companyId)) throw new Error("the GitHub trial unlock does not read");
    const own = this.trials.get(companyId);
    if (own !== undefined) return own.githubUserId === githubUserId ? "held" : "already";
    const holder = this.githubTrials.get(githubUserId);
    if (holder !== undefined && holder !== companyId) return "used";
    this.githubTrials.set(githubUserId, companyId);
    this.trials.set(companyId, { companyId, githubUserId, unlockedAt: at });
    return "unlocked";
  }

  private readonly spendLimitsOf = new Map<string, SpendLimit>();
  /** Rows a test or operator damaged by hand (see `corruptSpendLimit`): they read as an outage, as a damaged item does in DynamoDB. */
  private readonly spendLimitDamaged = new Set<string>();

  private static limitKey(companyId: string, kind: SpendLimitKind, id: string) { return `${companyId}\u0000${kind}\u0000${id}`; }

  /** Tests only: makes one stored override unreadable. */
  corruptSpendLimit(companyId: string, kind: SpendLimitKind, id: string) { this.spendLimitDamaged.add(LocalCompanyStore.limitKey(companyId, kind, id)); }

  async spendLimit(companyId: string, kind: SpendLimitKind, id: string) {
    const key = LocalCompanyStore.limitKey(companyId, kind, id);
    const stored = this.spendLimitsOf.get(key);
    if (stored === undefined) return undefined;
    if (this.spendLimitDamaged.has(key) || !validSpendLimit(stored, companyId, kind, id)) throw new Error("spend limit unreadable");
    return copy(stored);
  }

  async spendLimits(companyId: string): Promise<SpendLimitList> {
    const found: SpendLimit[] = [];
    for (const [key, stored] of this.spendLimitsOf) {
      const [owner, kind, id] = key.split("\u0000") as [string, SpendLimitKind, string];
      if (owner !== companyId) continue;
      if (this.spendLimitDamaged.has(key) || !validSpendLimit(stored, companyId, kind, id)) throw new Error("spend limit unreadable");
      found.push(copy(stored));
    }
    const limits = {} as Record<SpendLimitKind, SpendLimit[]>;
    let partial = false;
    for (const def of KIND_DEFS) {
      const of = found.filter((l) => l.kind === def.kind).sort((a, b) => a.id.localeCompare(b.id));
      limits[def.kind as SpendLimitKind] = of.slice(0, def.max);
      if (of.length > def.max) partial = true;
    }
    return { limits, partial };
  }

  private spendBasisHolds(companyId: string, key: string, basis: SpendLimitBasis) {
    const stored = this.spendLimitsOf.get(key);
    const same = basis.override === undefined ? stored === undefined : stored !== undefined && stored.version === basis.override.version && stored.monthlyUsdMicros === basis.override.monthlyUsdMicros;
    return same && (this.settingsOf.get(companyId)?.version ?? 0) === basis.settingsVersion;
  }

  async putSpendLimit(limit: Omit<SpendLimit, "version">, basis: SpendLimitBasis) {
    const key = LocalCompanyStore.limitKey(limit.companyId, limit.kind, limit.id);
    if (!this.spendBasisHolds(limit.companyId, key, basis)) throw new CompanyStoreConflict("spend limit");
    const version = (basis.override?.version ?? 0) + 1;
    this.spendLimitsOf.set(key, { ...copy(limit), version });
    this.spendLimitDamaged.delete(key);
    return version;
  }

  async removeSpendLimit(companyId: string, kind: SpendLimitKind, id: string, basis: SpendLimitBasis) {
    const key = LocalCompanyStore.limitKey(companyId, kind, id);
    if (basis.override === undefined || !this.spendBasisHolds(companyId, key, basis)) throw new CompanyStoreConflict("spend limit");
    this.spendLimitsOf.delete(key);
    this.spendLimitDamaged.delete(key);
  }

  async agentAi(companyId: string) { const choice = this.agentAiOf.get(companyId); return choice === undefined ? undefined : copy(choice); }

  async rovaraAiAllowance(companyId: string) {
    const read = allowanceOfItem(this.allowanceOf.get(companyId), companyId);
    if (read === null) throw new Error("rovara ai allowance unreadable");
    return read;
  }

  async createRovaraAiAllowance(allowance: Omit<RovaraAiAllowance, "version">) {
    if (!validAllowanceMicros(allowance.allowanceUsdMicros)) throw new Error("invalid rovara ai allowance");
    if (this.allowanceOf.has(allowance.companyId)) return false;
    this.allowanceOf.set(allowance.companyId, { ...copy(allowance), version: 1 });
    return true;
  }

  /** The operator tool's write, for tests and `cloud:local` (the deployed tool writes DynamoDB itself, with its audit record). */
  setRovaraAiAllowanceItem(companyId: string, item: Record<string, unknown> | undefined) { if (item === undefined) this.allowanceOf.delete(companyId); else this.allowanceOf.set(companyId, copy(item)); }

  async putAgentAi(choice: Omit<AgentAiChoice, "version">, expectedVersion: number) {
    if (choice.fallback !== undefined && !validAgentAiFallback(choice.fallback, choice.source)) throw new Error("invalid agent ai fallback");
    if ((this.agentAiOf.get(choice.companyId)?.version ?? 0) !== expectedVersion) throw new CompanyStoreConflict("agent ai");
    const { fallback, ...rest } = copy(choice);
    this.agentAiOf.set(choice.companyId, { ...rest, ...(fallback === undefined || fallback.length === 0 ? {} : { fallback }), version: expectedVersion + 1 });
    return expectedVersion + 1;
  }

  async settings(companyId: string) { const stored = this.settingsOf.get(companyId); return stored === undefined ? undefined : copy(stored); }

  async putSettings(companyId: string, settings: CompanySettings, expectedVersion: number, by: string, at: string) {
    if ((this.settingsOf.get(companyId)?.version ?? 0) !== expectedVersion) throw new CompanyStoreConflict("settings");
    const createdAt = expectedVersion === 0 ? at : this.settingsOf.get(companyId)?.createdAt;
    this.settingsOf.set(companyId, { companyId, settings: copy(settings), version: expectedVersion + 1, updatedAt: at, updatedBy: by, ...(createdAt === undefined ? {} : { createdAt }) });
    return expectedVersion + 1;
  }

  async pendingChange(companyId: string, nowMs: number) { const change = liveChange(this.pendingOf.get(companyId), nowMs); return change === undefined ? undefined : copy(change); }

  async proposeChange(change: PendingSettingsChange, nowMs: number) {
    if (liveChange(this.pendingOf.get(change.companyId), nowMs) !== undefined) throw new CompanyStoreConflict("pending change");
    this.pendingOf.set(change.companyId, copy(change));
  }

  async dropChange(companyId: string, changeId: string) {
    if (this.pendingOf.get(companyId)?.changeId !== changeId) return false;
    this.pendingOf.delete(companyId);
    return true;
  }

  async applyChange(change: PendingSettingsChange, by: string, at: string) {
    if (this.pendingOf.get(change.companyId)?.changeId !== change.changeId || (this.settingsOf.get(change.companyId)?.version ?? 0) !== change.baseVersion) throw new CompanyStoreConflict("settings");
    this.pendingOf.delete(change.companyId);
    const createdAt = change.baseVersion === 0 ? at : this.settingsOf.get(change.companyId)?.createdAt;
    this.settingsOf.set(change.companyId, { companyId: change.companyId, settings: copy(change.settings), version: change.baseVersion + 1, updatedAt: at, updatedBy: by, ...(createdAt === undefined ? {} : { createdAt }) });
    return change.baseVersion + 1;
  }

  async profile(companyId: string) { const profile = this.profiles.get(companyId); return profile === undefined ? undefined : copy(profile); }

  async putProfile(profile: Omit<CompanyProfile, "version">, expectedVersion: number) {
    if ((this.profiles.get(profile.companyId)?.version ?? 0) !== expectedVersion) throw new CompanyStoreConflict("profile");
    this.profiles.set(profile.companyId, { ...copy(profile), version: expectedVersion + 1 });
    return expectedVersion + 1;
  }

  async createInvite(invite: InviteRecord) {
    const requestKey = `${invite.companyId}\u0000${invite.requestId}`;
    const company = this.invitesOf.get(invite.companyId) ?? new Map<string, InviteRecord>();
    if (this.requests.has(requestKey) || company.has(invite.inviteId) || this.tokens.has(invite.tokenHash)) throw new CompanyStoreConflict("invite request");
    company.set(invite.inviteId, copy(invite));
    this.invitesOf.set(invite.companyId, company);
    this.requests.set(requestKey, invite.inviteId);
    this.tokens.set(invite.tokenHash, { companyId: invite.companyId, inviteId: invite.inviteId });
  }

  async invite(companyId: string, inviteId: string) { const invite = this.invitesOf.get(companyId)?.get(inviteId); return invite === undefined ? undefined : copy(invite); }

  async inviteByRequest(companyId: string, requestId: string) {
    const inviteId = this.requests.get(`${companyId}\u0000${requestId}`);
    return inviteId === undefined ? undefined : this.invite(companyId, inviteId);
  }

  async inviteByToken(tokenHash: string) {
    const found = this.tokens.get(tokenHash);
    return found === undefined ? undefined : this.invite(found.companyId, found.inviteId);
  }

  async invites(companyId: string) {
    const all = [...(this.invitesOf.get(companyId)?.values() ?? [])].sort((a, b) => (a.createdAt === b.createdAt ? b.inviteId.localeCompare(a.inviteId) : b.createdAt.localeCompare(a.createdAt)));
    return { invites: all.slice(0, INVITES_READ_MAX).map(copy), partial: all.length > INVITES_READ_MAX };
  }

  async updateInvite(next: InviteRecord, expected: { revision: number; state: InviteState }) {
    const company = this.invitesOf.get(next.companyId);
    const stored = company?.get(next.inviteId);
    if (company === undefined || stored === undefined || stored.revision !== expected.revision || stored.state !== expected.state) throw new CompanyStoreConflict("invite");
    company.set(next.inviteId, copy(next));
  }

  async confirmInvite(unconfirmed: InviteRecord, confirmed: InviteRecord) {
    sameInvite(unconfirmed, confirmed);
    const company = this.invitesOf.get(unconfirmed.companyId);
    const stored = company?.get(unconfirmed.inviteId);
    if (company === undefined || stored === undefined || stored.revision !== unconfirmed.revision || stored.state !== "unconfirmed" || stored.tokenHash !== unconfirmed.tokenHash) throw new CompanyStoreConflict("invite");
    if (confirmed.tokenHash !== unconfirmed.tokenHash && this.tokens.has(confirmed.tokenHash)) throw new CompanyStoreConflict("invite token");
    company.set(confirmed.inviteId, copy(confirmed));
    this.tokens.delete(unconfirmed.tokenHash);
    this.tokens.set(confirmed.tokenHash, { companyId: confirmed.companyId, inviteId: confirmed.inviteId });
  }

  async removeInvite(invite: InviteRecord) {
    const stored = this.invitesOf.get(invite.companyId)?.get(invite.inviteId);
    if (stored === undefined || stored.state !== "unconfirmed") return;
    this.invitesOf.get(invite.companyId)!.delete(invite.inviteId);
    this.requests.delete(`${invite.companyId}\u0000${invite.requestId}`);
    this.tokens.delete(invite.tokenHash);
  }

  async hookInstall(issuer: string) { const install = this.installs.get(issuer); return install === undefined ? undefined : copy(install); }

  async putHookInstall(install: HookInstall) {
    if (!validHookInstall(install)) throw new Error("the install does not read");
    this.installs.set(install.issuer, copy(install));
  }

  async removeHookInstall(issuer: string) { this.installs.delete(issuer); }
}
