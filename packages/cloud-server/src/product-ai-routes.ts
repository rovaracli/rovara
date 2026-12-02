// The project's product AI settings (B7; docs/gateway-client.md): the customer's own AI Studio key for the
// calls their tests make, the project's eval budget per stage run, and the approved eval spend the gateway's stage hold reads.
//
//   GET    /projects/:name/product-ai                 what is set (never the key: no answer, log or audit record carries it)
//   PUT    /projects/:name/product-ai/key             {requestId, expectedRevision, provider?, key}: connect, or rotate when one is connected. `provider` is one of
//                                                     gemini (the default: an older page sends none), anthropic, openai, openrouter (AI-STORES V3-5: the project's OWN key)
//   DELETE /projects/:name/product-ai/key             {requestId, expectedRevision, provider?}: remove (7-day recovery window in the store)
//   PUT    /projects/:name/product-ai/endpoint        {requestId, expectedRevision, baseUrl, key, models: [{name, catalog | price}]}: the project's own OpenAI-compatible
//                                                     address (LiteLLM and others). COMPANY ADMINS ONLY: the app's prompts go to that host. Public https, port 443; each model is
//                                                     priced by a catalog model or a price typed per million tokens; no price, no call.
//   DELETE /projects/:name/product-ai/endpoint        {requestId, expectedRevision}: remove (a project maintainer may remove it)
//   PUT    /projects/:name/product-ai/eval-budget     {requestId, expectedRevision, calls, costMicros}
//   PUT    /projects/:name/product-ai/eval-approval   {requestId, expectedRevision, approval: {...} | null}
//   PUT    /projects/:name/product-ai/vertex          {requestId, expectedRevision, projectId, location, audience, serviceAccount | null}:
//                                                     test and save a Vertex AI federation setup (PRODUCT-VERTEX-CLOUD-CONNECT). The store
//                                                     asks the model gateway to run the connection test (service-call.ts: a token for this
//                                                     company, and the canary company refused) before it seals; nothing is saved otherwise.
//   DELETE /projects/:name/product-ai/vertex          {requestId, expectedRevision}
//   PUT    /projects/:name/product-ai/bedrock         {requestId, expectedRevision, roleArn, region, models, allowGlobal, productModels?}: the project's OWN
//                                                     Bedrock role for its tests' calls (DEC 238 slice 2), tested by the gateway like the company's
//   DELETE /projects/:name/product-ai/bedrock         {requestId, expectedRevision}: remove the project's role (a project never borrows the company's Bedrock: AI-STORES D1)
//   POST   /projects/:name/product-ai/bedrock/setup   {region, models, allowGlobal, productModels?}: the CloudShell command that creates the role
//
// Eval approvals (PRODUCT-EVAL-APPROVER-REREAD): an approval counts at the gateway's stage hold for 15 minutes from the role check
// made here, and Cloud withdraws a person's approvals when it changes their membership (withdrawForMember, below).
//
// Who: the project's admin (Code's access check made now: the project's access is "administrator") or a company admin; anyone
// else is refused, and a project the person can't see is not found. Every write goes through the
// app's signed-write path (CSRF in handler.ts, the body hash at CloudFront). The store is the gateway's write-only product key
// store (scripts/cloud-lambda.ts wires ProductKeyStore over the gateway's product key table and KMS keys); it seals the key in
// one transaction with its own receipt and audit row, and Cloud records its own audit record after the change is saved.
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import { recordCloudAction, type CloudAuditAction } from "./audit-log.js";
import { PRODUCT_DEFAULT_CAPS } from "@preplabsai/rovara-gateway-client/product-keys";
import { COMPANY_ID, companySettings, type KeyTest, type KeyTestProvider } from "./company-store.js";
import { keyCheckUnavailableWords, keyRefusedWords, runNoted } from "./key-check-note.js";
import { vertexFormOf, vertexKeyText, vertexSetupOf } from "./vertex-form.js";
import { KEY_WHITESPACE_WORDS, wrongProviderKey } from "./learning-ai-routes.js";
import { BEDROCK_ANSWERS, BEDROCK_ROLE_ARN, BEDROCK_WORDS, choiceKeys, choiceOf, connectionKey, type BedrockBackend } from "./bedrock-byo-routes.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

/** The store's error codes (product-keys.ts ProductKeyErrorCode), answered in this module's own fixed words. */
export type ProductAiErrorCode = "invalid" | "stale" | "not_found" | "in_recovery" | "forbidden" | "unavailable" | "too_open" | "refused" | "aws_too_open" | "aws_refused" | "role_in_use";
export interface ProductAiActor { id: string; role: "company_admin" | "project_maintainer" }
export interface ProductAiChange { iss: string; cid: string; owner: string; requestId: string; expectedRevision: number; actor: ProductAiActor }
type Change = ProductAiChange;
/** The view the store answers (ProductKeysView): never a key. */
export interface ProductAiView {
  revision: number; owner: string;
  sources: Array<{ sourceId: string; provider: string; hasKey: boolean; available: boolean; connectedAt: number; updatedAt: number; warning?: { status: number; at: number }; vertex?: { scheme: string; projectId: string; location: string; serviceAccount?: string }; bedrock?: { roleArn: string; region: string; models: Record<string, string>; allowGlobal: boolean; productModels?: readonly string[]; checks: Record<string, string>; checkedAt: number } }>;
  removed: Array<{ sourceId: string; provider: string; recoverUntil: number }>;
  caps?: { taskMicros: number; projectMonthMicros: number };
  /** The company ceiling for app AI, when an admin set one (the `_company` document). */
  ceiling?: { taskMicros?: number; projectMonthMicros?: number; companyMonthMicros?: number };
  evalBudget?: { calls: number; costMicros: number };
  evalApproval?: { selection: string; inputsDigest: string; maxCalls: number; maxCostMicros: number; model?: string; approver: { personId: string; provider: string }; role: string; approvedAt: number };
  evalApprovalState?: "current" | "stale" | "withdrawn";
}
/** What the routes need from ProductKeyStore (structural: cloud-server does not depend on the gateway package). */
export interface ProductAiStore {
  view(iss: string, cid: string, owner: string): Promise<ProductAiView>;
  connect(change: Change & { sourceId: string; provider: "gemini" | "vertex" | "anthropic" | "openai" | "bedrock" | "openrouter" | "endpoint"; key: string }): Promise<ProductAiView>;
  rotate(change: Change & { sourceId: string; key: string }): Promise<ProductAiView>;
  remove(change: Change & { sourceId: string }): Promise<ProductAiView>;
  /** Runs the Bedrock connection test again for the saved connection and records the result (product-keys.ts recheckBedrock). */
  recheckBedrock(change: Change & { sourceId: string }): Promise<ProductAiView>;
  /** Restores a removed source inside its 7-day window (product-keys.ts recover). */
  recover(change: Change & { sourceId: string }): Promise<ProductAiView>;
  setEvalBudget(change: Change & { budget: { calls: number; costMicros: number } }): Promise<ProductAiView>;
  setEvalApproval(change: Change & { approval: { selection: string; inputsDigest: string; maxCalls: number; maxCostMicros: number; model?: string } | null; provider: string; roleCheckedAt?: number }): Promise<ProductAiView>;
  /** Every eval approval this person made up to now stops counting (product-keys.ts withdrawApprovals). Throws when not saved. */
  withdrawApprovals(iss: string, cid: string, personId: string): Promise<void>;
}
export interface ProductAiBackend {
  store: ProductAiStore;
  /** The Code install's token issuer (`<ROVARA_CODE_URL>/v1/auth`): the key rows are bound to it, as the gateway reads them. */
  issuer: string;
  /** The company's own Bedrock (bedrock-byo-routes.ts, DEC 238): absent when the gateway's set-up call or the template is not configured. */
  bedrock?: BedrockBackend;
  /** Rovara's Vertex federation role (the gateway's GATEWAY_VERTEX_FEDERATION_ROLE, Rovara Code's infra/lib/model-gateway.ts output VertexFederationRoleArn). With it the Vertex form's guide is filled with Rovara's AWS account and role name; without it the guide shows placeholders. */
  vertexFederationRoleArn?: string;
  /** The gateway's stop rows for one project (read only; gateway-meter-read.ts): absent where the meter isn't read, then the page says nothing about a pause. */
  stops?: { projectStops(companyId: string, project: string): Promise<ProjectStop[]>; /** The product meter's company-month spend, where that table is configured (gateway-meter-read.ts); throws when it isn't or can't be read. */ productCompanyMonth?(companyId: string, month: string): Promise<{ spentMicros: number } | undefined> };
}
/** A stop the gateway latched after a call cost more than its hold: `project` stops that project only; `company` is an older company-wide row (it stops every project). */
export interface ProjectStop { source: "openrouter" | "bedrock_byo"; scope: "project" | "company"; stoppedAt?: number }

/** The project's one AI Studio source (one per provider per project, so the route never has to guess). */
export const PRODUCT_AI_SOURCE_ID = "src_gemini";
/** The project's one Vertex AI source. */
export const PRODUCT_AI_VERTEX_SOURCE_ID = "src_vertex";
/** Approvals are recorded with this approver provider: the approver is a person of this Code install. */
export const PRODUCT_AI_APPROVER_PROVIDER = "rovara-code";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const BODY_BYTES_MAX = 4_096;
const ENDPOINT_BODY_BYTES_MAX = 20_480;
/** The token-key providers a project connects (AI-STORES V3-5); each is one source per project, `src_<provider>`. Vertex, Bedrock and the address have their own forms. */
export const PROJECT_KEY_PROVIDERS = ["gemini", "anthropic", "openai", "openrouter"] as const;
type ProjectKeyProvider = typeof PROJECT_KEY_PROVIDERS[number];
const keySource = (provider: ProjectKeyProvider): string => `src_${provider}`;
/** The one address source of a project. */
export const PRODUCT_AI_ENDPOINT_SOURCE_ID = "src_endpoint";

const ok = (body: unknown): RouteAnswer => ({ status: 200, body });
/** `reason` (L4-T4) is a fixed machine word beside the sentence, so the page can name the setup step that fixes a Vertex refusal without reading words. */
const refusal = (status: number, code: string, message: string, reason?: string): RouteAnswer => ({ status, body: { error: { code, message, ...(reason === undefined ? {} : { reason }) } } });
const WORDS = Object.freeze({
  off: refusal(501, "NOT_ON_CODE_YET", "Product AI settings aren't set up on this Cloud."),
  notFound: refusal(404, "PROJECT_NOT_FOUND", "That project doesn't exist, or you can't use it."),
  forbidden: refusal(403, "FORBIDDEN", "Only the project's admin or a company admin can change its product AI settings."),
  invalid: refusal(400, "CONFIG_INVALID", "These product AI settings are not valid."),
  tooLarge: refusal(413, "CONFIG_INVALID", "The request is too large."),
  stale: refusal(409, "CONFLICT", "Product AI settings changed. Refresh and try again."),
  noKey: refusal(404, "NOT_FOUND", "No product AI key is connected to this project."),
  inRecovery: refusal(409, "CONFLICT", "This key was removed less than 7 days ago. Ask an installation administrator to recover it."),
  keyRefused: refusal(400, "CONFIG_INVALID", "The provider refused this key.", "key_refused"),
  memberId: refusal(400, "CONFIG_INVALID", "Name the person by their member id."),
  memberForbidden: refusal(403, "FORBIDDEN", "Only the project's admin or a company admin can change its members."),
  vertexInvalid: refusal(400, "CONFIG_INVALID", "These product AI settings are not valid.", "vertex_invalid"),
  vertexRefused: refusal(400, "CONFIG_INVALID", "Google refused this Vertex AI setup: check the project, the workload identity provider and the service account.", "vertex_refused"),
  vertexTooOpen: refusal(400, "CONFIG_INVALID", "This Vertex AI setup lets other Rovara companies through. Add the attribute condition for your company, then try again.", "vertex_too_open"),
  vertexUnavailable: refusal(503, "RUNTIME_UNAVAILABLE", "The Vertex AI connection test is unavailable right now. Nothing was saved. Try again.", "vertex_unavailable"),
  unavailable: refusal(503, "RUNTIME_UNAVAILABLE", "Product AI settings are unavailable right now. Try again."),
  endpointAdminOnly: refusal(403, "FORBIDDEN", "Only a company admin can connect a project's own OpenAI-compatible address: the app's prompts are sent to it."),
  endpointInvalid: refusal(400, "CONFIG_INVALID", "This address can't be used. It needs a public https address on port 443, a key, and 1 to 20 models, each with a catalog model or a price per million tokens."),
});
/** One sentence per store code: a code never borrows another's (KEY-REFUSED-1201: five codes all said "The provider refused this key."). */
export const ANSWER_OF: Record<ProductAiErrorCode, RouteAnswer> = {
  invalid: WORDS.invalid, stale: WORDS.stale, not_found: WORDS.noKey, in_recovery: WORDS.inRecovery, forbidden: WORDS.forbidden,
  unavailable: WORDS.unavailable, too_open: WORDS.vertexTooOpen, refused: WORDS.keyRefused,
  aws_too_open: BEDROCK_WORDS.tooOpen, aws_refused: BEDROCK_WORDS.refused, role_in_use: BEDROCK_WORDS.inUse,
};
const record = (v: unknown): Record<string, unknown> | undefined => v !== null && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : undefined;
const whole = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

interface Who { backend: ProductAiBackend; companyId: string; developerId: string; name: string; role: ProductAiActor["role"]; project: string; /** When Code's access check began (an approval counts from then). */ checkedAt: number }

/** The person, their company and their role in this project, from Code's access check made now. A RouteAnswer when refused. */
async function who(context: RouteContext): Promise<Who | RouteAnswer> {
  const backend = context.productAi;
  if (backend === undefined) return WORDS.off;
  const project = context.params[0] ?? "";
  if (!/^[a-z][a-z0-9-]{0,62}$/u.test(project)) return WORDS.notFound;
  const checkedAt = context.now().getTime();
  const caller = await companyCaller(context);
  if (refused(caller)) return caller;
  const { access, companyId } = caller;
  const mine = access.projects.find((each) => each.name === project);
  // A company owner or admin (Code's company role, never its install administrator flag), else the project's maintainer.
  const companyAdmin = isCompanyAdmin(caller.companyRole);
  const role = companyAdmin ? "company_admin" : mine?.access === "administrator" ? "project_maintainer" : undefined;
  // A project the person can't see is not found; one they see but don't administer is refused.
  if (mine === undefined && !companyAdmin) return WORDS.notFound;
  if (role === undefined) return WORDS.forbidden;
  if (!/^[a-f0-9]{64}$/u.test(access.developerId)) return WORDS.forbidden;
  return { backend, companyId, developerId: access.developerId, name: access.displayName, role, project, checkedAt };
}

/** The store's answer, without anything the app has no use for (the approver's person id is shown as "you" or not). */
function view(v: ProductAiView, w: Who, stops?: ProjectStop[] | null, limits?: AppAiLimits, tests?: Partial<Record<KeyTestProvider, KeyTest>>) {
  const gemini = v.sources.find((s) => s.provider === "gemini");
  const vertex = v.sources.find((s) => s.provider === "vertex");
  return {
    project: w.project, revision: v.revision, canChange: true,
    key: gemini === undefined ? { connected: false } : { connected: gemini.hasKey && gemini.available, connectedAt: gemini.connectedAt, updatedAt: gemini.updatedAt, ...(gemini.warning === undefined ? {} : { refusedAt: gemini.warning.at }) },
    removedUntil: v.removed.find((r) => r.provider === "gemini")?.recoverUntil ?? null,
    // AI-STORES V3-5: the project's own Anthropic, OpenAI and OpenRouter keys and its own address (nothing secret in any of them: the address is never shown).
    providers: Object.fromEntries((["anthropic", "openai", "openrouter", "endpoint"] as const).map((provider) => [provider, providerView(v, provider)])),
    canConnectEndpoint: w.role === "company_admin",
    ...(stops === undefined ? {} : { paused: pausedWords(stops) }),
    ...(limits === undefined ? {} : { projectLimit: limits.project, companyLimit: limits.company }),
    // The last key test of each provider (AI-SETTINGS-BUILD-1202). Absent where Cloud has none recorded or can't read them: the page then says nothing about a test.
    ...(tests === undefined ? {} : { tests }),
    vertex: vertex?.vertex === undefined ? { connected: false } : {
      connected: vertex.hasKey && vertex.available, connectedAt: vertex.connectedAt, updatedAt: vertex.updatedAt, ...(vertex.warning === undefined ? {} : { refusedAt: vertex.warning.at }),
      projectId: vertex.vertex.projectId, location: vertex.vertex.location, ...(vertex.vertex.serviceAccount === undefined ? {} : { serviceAccount: vertex.vertex.serviceAccount }),
    },
    vertexRemovedUntil: v.removed.find((r) => r.provider === "vertex")?.recoverUntil ?? null,
    vertexSetup: vertexSetupOf(w.backend.vertexFederationRoleArn, w.companyId),
    bedrock: bedrockView(v),
    bedrockRemovedUntil: v.removed.find((r) => r.provider === "bedrock")?.recoverUntil ?? null,
    evalBudget: v.evalBudget ?? null,
    evalApproval: v.evalApproval === undefined ? null : {
      selection: v.evalApproval.selection, inputsDigest: v.evalApproval.inputsDigest, maxCalls: v.evalApproval.maxCalls, maxCostMicros: v.evalApproval.maxCostMicros,
      ...(v.evalApproval.model === undefined ? {} : { model: v.evalApproval.model }), approvedAt: v.evalApproval.approvedAt, approvedByYou: v.evalApproval.approver.personId === w.developerId,
      // Not told: not counted (fail closed). "stale" and "withdrawn" both mean: approve again.
      state: v.evalApprovalState ?? "stale",
    },
  };
}

function providerView(v: ProductAiView, provider: string) {
  const source = v.sources.find((s) => s.provider === provider);
  const removedUntil = v.removed.find((r) => r.provider === provider)?.recoverUntil ?? null;
  return source === undefined ? { connected: false, removedUntil } : { connected: source.hasKey && source.available, connectedAt: source.connectedAt, updatedAt: source.updatedAt, ...(source.warning === undefined ? {} : { refusedAt: source.warning.at }), removedUntil };
}

/** Dollars as a person says them: "$50", "$12.50". */
export const dollarsOf = (micros: number): string => {
  const d = micros / 1_000_000;
  return `$${Number.isInteger(d) ? d.toLocaleString("en-US") : d.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
export interface AppAiLimits {
  /** This project's month: its own caps, or the default ($50) while nobody changed it. */
  project: { monthlyUsdMicros: number; isDefault: boolean; message: string };
  /** The company ceiling for app AI, only when an admin typed one in. `reached` is null when Cloud can't read the product meter (never "not reached" by guess). */
  company: { monthlyUsdMicros: number | null; reached: boolean | null; message: string };
}
/** The words for the two limits (design section 4). `ceilingMicros`: the admin's company ceiling for app AI; `codingMonthMicros`: the company's coding month, which the gateway also takes the smaller of. */
export function limitWords(input: { projectMonthMicros: number | undefined; ceilingMicros: number | undefined; codingMonthMicros: number | null; spentMicros: number | "unknown" }): AppAiLimits {
  const month = input.projectMonthMicros ?? PRODUCT_DEFAULT_CAPS.projectMonthMicros, isDefault = month === PRODUCT_DEFAULT_CAPS.projectMonthMicros;
  const project = { monthlyUsdMicros: month, isDefault, message: isDefault ? `This project: ${dollarsOf(month)} a month unless you change it.` : `This project: ${dollarsOf(month)} a month.` };
  if (input.ceilingMicros === undefined) return { project, company: { monthlyUsdMicros: null, reached: false, message: "Company limit for app AI: none set." } };
  // The gateway stops the company at the smaller of the ceiling and the company's coding month.
  const cap = input.codingMonthMicros === null ? input.ceilingMicros : Math.min(input.ceilingMicros, input.codingMonthMicros);
  const reached = input.spentMicros === "unknown" ? null : input.spentMicros >= cap;
  const message = reached === true
    ? `Your company's monthly AI limit (${dollarsOf(cap)}) is reached. Every project is paused until an admin raises it or the month ends.`
    : `Company limit for app AI: ${dollarsOf(cap)} a month.`;
  return { project, company: { monthlyUsdMicros: cap, reached, message } };
}
const monthOf = (at: Date): string => `${String(at.getUTCFullYear())}-${String(at.getUTCMonth() + 1).padStart(2, "0")}`;
/** Reads what the two limit lines need: the project's caps, the company ceiling (the `_company` document), the coding month, and the product meter's spend where Cloud can read it. null: not readable (the page then says nothing about a limit). */
async function readLimits(context: RouteContext, w: Who, project: ProductAiView): Promise<AppAiLimits | null> {
  try {
    const company = await w.backend.store.view(w.backend.issuer, w.companyId, "_company");
    const ceilingMicros = company.ceiling?.companyMonthMicros;
    let codingMonthMicros: number | null = null;
    if (context.company !== undefined) {
      const current = await companySettings(context.company.store, w.companyId).catch(() => undefined);
      codingMonthMicros = current?.settings.budgets.companyMonthlyUsdMicros ?? null;
    }
    let spentMicros: number | "unknown" = 0;
    if (ceilingMicros !== undefined) {
      const stops = w.backend.stops;
      spentMicros = stops?.productCompanyMonth === undefined
        ? "unknown"
        : await stops.productCompanyMonth(w.companyId, monthOf(context.now())).then((row) => row?.spentMicros ?? 0, () => "unknown" as const);
    }
    return limitWords({ projectMonthMicros: project.caps?.projectMonthMicros, ceilingMicros, codingMonthMicros, spentMicros });
  } catch { return null; }
}

const SOURCE_NAMES = { openrouter: "OpenRouter", bedrock_byo: "your AWS Bedrock role" } as const;
/** What a stop says (AI-STORES V3-5, design section 4): null when nothing is stopped, `unknown` when the meter couldn't be read (never "all clear" from a failed read). */
export function pausedWords(stops: ProjectStop[] | null): { source: string; scope: "project" | "company"; since?: number; message: string } | { unknown: true } | null {
  if (stops === null) return { unknown: true };
  // A project's own stop first: it is the one a person can act on.
  const stop = stops.find((s) => s.scope === "project") ?? stops[0];
  if (stop === undefined) return null;
  // Both sources stopped at once: say so, so clearing one does not look like the end of it.
  const others = [...new Set(stops.filter((s) => s.source !== stop.source).map((s) => SOURCE_NAMES[s.source]))];
  const message = stop.scope === "project"
    ? `AI is paused for this project. One call cost more than expected on ${SOURCE_NAMES[stop.source]}. Other projects are not affected.${others.length === 0 ? "" : ` It is also paused on ${others.join(" and ")}.`}`
    : `AI on ${SOURCE_NAMES[stop.source]} is paused for every project by an older stop. Rovara support clears it.`;
  return { source: stop.source, scope: stop.scope, ...(stop.stoppedAt === undefined ? {} : { since: stop.stoppedAt }), message };
}

/** The project's Bedrock source (DEC 238 slice 2): its own role, never the company's (AI-STORES D1). Nothing secret is in it. */
function bedrockView(v: ProductAiView) {
  const b = v.sources.find((s) => s.provider === "bedrock");
  if (b === undefined) return { connected: false };
  const connected = b.available && b.hasKey;
  if (b.bedrock === undefined) return { connected: false };
  return {
    connected, connectedAt: b.connectedAt, updatedAt: b.updatedAt, ...(b.warning === undefined ? {} : { refusedAt: b.warning.at }),
    roleArn: b.bedrock.roleArn, region: b.bedrock.region, allowGlobal: b.bedrock.allowGlobal, checkedAt: b.bedrock.checkedAt,
    models: Object.entries(b.bedrock.models).map(([name, id]) => ({ name, id, state: b.bedrock!.checks[id] ?? "unavailable" })),
    productModels: (b.bedrock.productModels ?? []).map((id) => ({ id, state: b.bedrock!.checks[id] ?? "unavailable" })),
  };
}

/** Reads the write's envelope: a request id (replay-safe in the store) and the revision the person saw. */
function envelope(context: RouteContext, keys: readonly string[], optional: readonly string[] = [], maxBytes = BODY_BYTES_MAX): { body: Record<string, unknown>; requestId: string; expectedRevision: number } | RouteAnswer {
  if (Buffer.byteLength(JSON.stringify(context.body) ?? "", "utf8") > maxBytes) return WORDS.tooLarge;
  const body = record(context.body);
  if (body === undefined || !keys.concat(["requestId", "expectedRevision"]).every((k) => Object.hasOwn(body, k)) || !Object.keys(body).every((k) => k === "requestId" || k === "expectedRevision" || keys.includes(k) || optional.includes(k))) return WORDS.invalid;
  if (typeof body.requestId !== "string" || !UUID.test(body.requestId) || !whole(body.expectedRevision)) return WORDS.invalid;
  return { body, requestId: body.requestId, expectedRevision: body.expectedRevision };
}

/** The store's codes that mean a key test ran and said no (role_in_use is a refusal before any test, and "unavailable" is a test that could not be done: neither is recorded). */
const TEST_REFUSED: readonly string[] = ["refused", "too_open", "aws_refused", "aws_too_open"];
/** Records what a key test said for a provider on a project: what the AI for this app page shows as "last tested". Never fails the change: a line that could not be saved is logged and left out. */
async function recordTest(context: RouteContext, w: Who, provider: KeyTestProvider, result: KeyTest["result"]): Promise<void> {
  const store = context.company?.store;
  if (store === undefined) return;
  try { await store.putKeyTest(w.companyId, w.project, provider, { at: context.now().getTime(), result }); }
  catch { console.log(JSON.stringify({ event: "cloud.key_test_record_failed", companyId: w.companyId, provider })); }
}
type TestNote = (result: KeyTest["result"]) => Promise<void>;
async function guarded(w: Who, run: () => Promise<ProductAiView>, answers: Partial<Record<ProductAiErrorCode, RouteAnswer>> = {}, tested?: TestNote): Promise<ProductAiView | RouteAnswer> {
  const done = await runNoted(run);
  if ("value" in done) { await tested?.("accepted"); return done.value; }
  // The store's errors carry a fixed code; anything else is an outage. Never the error's text.
  const code = (done.error as { code?: unknown } | null)?.code;
  if (typeof code === "string" && TEST_REFUSED.includes(code)) await tested?.("refused");
  if (typeof code === "string" && Object.hasOwn(answers, code)) return answers[code as ProductAiErrorCode]!;
  // A key test that could not be done says whether Rovara could not reach the provider or the provider answered with an error (so beta shows which).
  const said = code === "unavailable" ? keyCheckUnavailableWords(done.note) : undefined;
  if (said !== undefined) { console.log(JSON.stringify({ event: "cloud.key_check_unavailable", companyId: w.companyId, provider: done.note.provider, kind: done.note.kind, ...(done.note.status === undefined ? {} : { status: done.note.status }) })); return refusal(503, "RUNTIME_UNAVAILABLE", said.message, said.reason); }
  // A key the provider rejected says which provider and what it answered (a 401 is a wrong key, a 403 a key that may not call it).
  const refusedWords = code === "refused" ? keyRefusedWords(done.note) : undefined;
  if (refusedWords !== undefined) return refusal(400, "CONFIG_INVALID", refusedWords.message, refusedWords.reason);
  return typeof code === "string" && Object.hasOwn(ANSWER_OF, code) ? ANSWER_OF[code as ProductAiErrorCode] : WORDS.unavailable;
}
async function audited(context: RouteContext, w: Who, action: CloudAuditAction, provider?: string): Promise<void> {
  if (context.audit === undefined) return;
  try {
    await recordCloudAction(context.audit, { companyId: w.companyId, actor: { developerId: w.developerId, name: w.name, type: "person" }, action, via: "web", subject: `project:${w.project}${provider === undefined || provider === "gemini" ? "" : `:${provider}`}`, project: w.project }, context.now);
  } catch { console.log(JSON.stringify({ event: "cloud.audit_failed", action, companyId: w.companyId })); }
}
const changeOf = (w: Who, e: { requestId: string; expectedRevision: number }): Change => ({ iss: w.backend.issuer, cid: w.companyId, owner: w.project, requestId: e.requestId, expectedRevision: e.expectedRevision, actor: { id: w.developerId, role: w.role } });

async function readProductAi(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const v = await guarded(w, () => w.backend.store.view(w.backend.issuer, w.companyId, w.project));
  if ("status" in v) return v;
  const reader = w.backend.stops;
  // A stop that can't be read is said to be unknown, never "nothing is stopped".
  const stops = reader === undefined ? undefined : await reader.projectStops(w.companyId, w.project).catch(() => null);
  const limits = await readLimits(context, w, v);
  const tests = await context.company?.store.keyTests(w.companyId, w.project).catch(() => undefined);
  return ok(view(v, w, stops, limits ?? undefined, tests));
}

/** The provider a key write names: gemini when it names none (an older page), else one of the project's token-key providers. */
function keyProvider(body: Record<string, unknown>): ProjectKeyProvider | undefined {
  if (body.provider === undefined) return "gemini";
  return PROJECT_KEY_PROVIDERS.find((p) => p === body.provider);
}

async function putKey(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const e = envelope(context, ["key"], ["provider"]);
  if ("status" in e) return e;
  const provider = keyProvider(e.body);
  const key = e.body.key;
  if (provider === undefined || typeof key !== "string") return WORDS.invalid;
  // A pasted console command or a key with spaces: say why, as the company page does.
  if (/\s/u.test(key)) return refusal(400, "CONFIG_INVALID", KEY_WHITESPACE_WORDS);
  if (!/^[\x21-\x7e]{8,512}$/u.test(key)) return WORDS.invalid;
  // A key that plainly belongs to another provider is refused before anything is sent to a provider or saved.
  const wrong = wrongProviderKey(provider, key, PROJECT_KEY_PROVIDERS);
  if (wrong !== undefined) return wrong;
  const sourceId = keySource(provider);
  const current = await guarded(w, () => w.backend.store.view(w.backend.issuer, w.companyId, w.project));
  if ("status" in current) return current;
  const connected = current.sources.some((s) => s.sourceId === sourceId && s.hasKey);
  const v = await guarded(w, () => connected
    ? w.backend.store.rotate({ ...changeOf(w, e), sourceId, key })
    : w.backend.store.connect({ ...changeOf(w, e), sourceId, provider, key }), {}, result => recordTest(context, w, provider, result));
  if ("status" in v) return v;
  await audited(context, w, connected ? "product_ai.key.rotated" : "product_ai.key.connected", provider);
  return ok(view(v, w));
}

async function removeKey(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const e = envelope(context, [], ["provider"]);
  if ("status" in e) return e;
  const provider = keyProvider(e.body);
  if (provider === undefined) return WORDS.invalid;
  const v = await guarded(w, () => w.backend.store.remove({ ...changeOf(w, e), sourceId: keySource(provider) }));
  if ("status" in v) return v;
  await audited(context, w, "product_ai.key.removed", provider);
  return ok(view(v, w));
}

/** The address form's models: each a name and exactly one of a catalog model or a typed price (the store checks every field again). */
function endpointText(body: Record<string, unknown>): string | undefined {
  if (typeof body.baseUrl !== "string" || typeof body.key !== "string" || !Array.isArray(body.models) || body.models.length < 1 || body.models.length > 20) return undefined;
  const models: unknown[] = [];
  for (const each of body.models) {
    const m = record(each);
    if (m === undefined || typeof m.name !== "string") return undefined;
    const price = record(m.price), catalog = record(m.catalog);
    if ((price === undefined) === (catalog === undefined)) return undefined;
    models.push(price === undefined ? { name: m.name, catalog } : { name: m.name, price: { inputMicrosPerMTok: price.inputMicrosPerMTok, outputMicrosPerMTok: price.outputMicrosPerMTok } });
  }
  return JSON.stringify({ scheme: "openai_compatible", baseUrl: body.baseUrl, key: body.key, models });
}

async function putEndpoint(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  // The app's prompts go to this host: a company admin alone connects or replaces it (the store enforces the same rule).
  if (w.role !== "company_admin") return WORDS.endpointAdminOnly;
  // 20 models with long names, an address and a key: the sealed connection itself may be 16 KiB, so this route reads that much of the body.
  const e = envelope(context, ["baseUrl", "key", "models"], [], ENDPOINT_BODY_BYTES_MAX);
  if ("status" in e) return e;
  const text = endpointText(e.body);
  if (text === undefined) return WORDS.endpointInvalid;
  const current = await guarded(w, () => w.backend.store.view(w.backend.issuer, w.companyId, w.project));
  if ("status" in current) return current;
  const connected = current.sources.some((s) => s.sourceId === PRODUCT_AI_ENDPOINT_SOURCE_ID && s.hasKey);
  const v = await guarded(w, () => connected
    ? w.backend.store.rotate({ ...changeOf(w, e), sourceId: PRODUCT_AI_ENDPOINT_SOURCE_ID, key: text })
    : w.backend.store.connect({ ...changeOf(w, e), sourceId: PRODUCT_AI_ENDPOINT_SOURCE_ID, provider: "endpoint", key: text }), { invalid: WORDS.endpointInvalid, forbidden: WORDS.endpointAdminOnly }, result => recordTest(context, w, "endpoint", result));
  if ("status" in v) return v;
  await audited(context, w, connected ? "product_ai.endpoint.rotated" : "product_ai.endpoint.connected", "endpoint");
  return ok(view(v, w));
}

async function removeEndpoint(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const e = envelope(context, []);
  if ("status" in e) return e;
  const v = await guarded(w, () => w.backend.store.remove({ ...changeOf(w, e), sourceId: PRODUCT_AI_ENDPOINT_SOURCE_ID }));
  if ("status" in v) return v;
  await audited(context, w, "product_ai.endpoint.removed", "endpoint");
  return ok(view(v, w));
}

/** Configuration uses whole USD micros. Actual eval holds also reread the company cap, including after it is lowered. */
async function evalBudgetRefusal(context: RouteContext, companyId: string, amount: number): Promise<RouteAnswer | undefined> {
  if (context.company === undefined) return WORDS.unavailable;
  try {
    const current = await companySettings(context.company.store, companyId);
    if (current === undefined) return WORDS.unavailable;
    const cap = current.settings.budgets.companyMonthlyUsdMicros;
    // null retains settings' "no cap of this kind" configuration meaning; the gateway refuses calls until a monthly cap is set.
    if (cap !== null && amount > cap) return refusal(400, "CONFIG_INVALID", "The eval budget can't be more than the company's monthly AI budget.");
    return undefined;
  } catch { return WORDS.unavailable; }
}

async function putEvalBudget(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const e = envelope(context, ["calls", "costMicros"]);
  if ("status" in e) return e;
  const { calls, costMicros } = e.body;
  if (!whole(calls) || !whole(costMicros) || calls < 1 || costMicros < 1) return WORDS.invalid;
  const budgetRefusal = await evalBudgetRefusal(context, w.companyId, costMicros);
  if (budgetRefusal !== undefined) return budgetRefusal;
  const v = await guarded(w, () => w.backend.store.setEvalBudget({ ...changeOf(w, e), budget: { calls, costMicros } }));
  if ("status" in v) return v;
  await audited(context, w, "product_ai.eval_budget.changed");
  return ok(view(v, w));
}

async function putEvalApproval(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const e = envelope(context, ["approval"]);
  if ("status" in e) return e;
  const raw = e.body.approval;
  let approval: { selection: string; inputsDigest: string; maxCalls: number; maxCostMicros: number; model?: string } | null = null;
  if (raw !== null) {
    const a = record(raw);
    const keys = a === undefined ? [] : Object.keys(a);
    if (a === undefined || !["selection", "inputsDigest", "maxCalls", "maxCostMicros"].every((k) => keys.includes(k)) || !keys.every((k) => ["selection", "inputsDigest", "maxCalls", "maxCostMicros", "model"].includes(k))) return WORDS.invalid;
    if (typeof a.selection !== "string" || typeof a.inputsDigest !== "string" || !whole(a.maxCalls) || !whole(a.maxCostMicros) || (a.model !== undefined && typeof a.model !== "string")) return WORDS.invalid;
    approval = { selection: a.selection, inputsDigest: a.inputsDigest, maxCalls: a.maxCalls, maxCostMicros: a.maxCostMicros, ...(typeof a.model === "string" ? { model: a.model } : {}) };
    const budgetRefusal = await evalBudgetRefusal(context, w.companyId, approval.maxCostMicros);
    if (budgetRefusal !== undefined) return budgetRefusal;
  }
  // The store checks every field again (lengths, digest, model id) and records the approver as this person.
  const v = await guarded(w, () => w.backend.store.setEvalApproval({ ...changeOf(w, e), approval, provider: PRODUCT_AI_APPROVER_PROVIDER, ...(approval === null ? {} : { roleCheckedAt: w.checkedAt }) }));
  if ("status" in v) return v;
  await audited(context, w, approval === null ? "product_ai.eval_approval.withdrawn" : "product_ai.eval_approval.recorded");
  return ok(view(v, w));
}

const VERTEX_ANSWERS: Partial<Record<ProductAiErrorCode, RouteAnswer>> = { refused: WORDS.vertexRefused, too_open: WORDS.vertexTooOpen, unavailable: WORDS.vertexUnavailable };

async function putVertex(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const e = envelope(context, ["projectId", "location", "audience", "serviceAccount"]);
  if ("status" in e) return e;
  const form = vertexFormOf(e.body);
  if (form === undefined) return WORDS.vertexInvalid;
  // The store parses this again (product-vertex-credential.ts), asks the gateway to test it for this company, and seals it.
  const key = vertexKeyText(form);
  const current = await guarded(w, () => w.backend.store.view(w.backend.issuer, w.companyId, w.project));
  if ("status" in current) return current;
  const connected = current.sources.some((s) => s.sourceId === PRODUCT_AI_VERTEX_SOURCE_ID && s.hasKey);
  const v = await guarded(w, () => connected
    ? w.backend.store.rotate({ ...changeOf(w, e), sourceId: PRODUCT_AI_VERTEX_SOURCE_ID, key })
    : w.backend.store.connect({ ...changeOf(w, e), sourceId: PRODUCT_AI_VERTEX_SOURCE_ID, provider: "vertex", key }), VERTEX_ANSWERS, result => recordTest(context, w, "vertex", result));
  if ("status" in v) return v;
  await audited(context, w, connected ? "product_ai.vertex.rotated" : "product_ai.vertex.connected");
  return ok(view(v, w));
}

async function removeVertex(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const e = envelope(context, []);
  if ("status" in e) return e;
  const v = await guarded(w, () => w.backend.store.remove({ ...changeOf(w, e), sourceId: PRODUCT_AI_VERTEX_SOURCE_ID }));
  if ("status" in v) return v;
  await audited(context, w, "product_ai.vertex.removed");
  return ok(view(v, w));
}

/** The project's one Bedrock source (the store keeps one source per provider per project). */
export const PRODUCT_AI_BEDROCK_SOURCE_ID = "src_bedrock";
const bedrockOff = (w: Who): RouteAnswer | undefined => (w.backend.bedrock === undefined ? BEDROCK_WORDS.off : undefined);

async function putBedrockOwn(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const off = bedrockOff(w); if (off !== undefined) return off;
  const e = envelope(context, ["roleArn", "region", "models", "allowGlobal"], ["productModels"]);
  if ("status" in e) return e;
  const choice = choiceOf(e.body);
  if (choice === undefined || typeof e.body.roleArn !== "string" || !BEDROCK_ROLE_ARN.test(e.body.roleArn)) return BEDROCK_WORDS.invalid;
  const key = connectionKey(e.body.roleArn, choice);
  const current = await guarded(w, () => w.backend.store.view(w.backend.issuer, w.companyId, w.project), BEDROCK_ANSWERS);
  if ("status" in current) return current;
  const connected = current.sources.some((s) => s.sourceId === PRODUCT_AI_BEDROCK_SOURCE_ID && s.hasKey);
  // The store parses it again, asks the gateway to test it for THIS company (canaries included), refuses a role another company or
  // source holds, and seals it.
  const v = await guarded(w, () => connected
    ? w.backend.store.rotate({ ...changeOf(w, e), sourceId: PRODUCT_AI_BEDROCK_SOURCE_ID, key })
    : w.backend.store.connect({ ...changeOf(w, e), sourceId: PRODUCT_AI_BEDROCK_SOURCE_ID, provider: "bedrock", key }), BEDROCK_ANSWERS, result => recordTest(context, w, "bedrock", result));
  if ("status" in v) return v;
  await audited(context, w, connected ? "product_ai.bedrock.rotated" : "product_ai.bedrock.connected");
  return ok(view(v, w));
}

async function removeBedrockSource(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const off = bedrockOff(w); if (off !== undefined) return off;
  const e = envelope(context, []);
  if ("status" in e) return e;
  const v = await guarded(w, () => w.backend.store.remove({ ...changeOf(w, e), sourceId: PRODUCT_AI_BEDROCK_SOURCE_ID }), BEDROCK_ANSWERS);
  if ("status" in v) return v;
  await audited(context, w, "product_ai.bedrock.removed");
  return ok(view(v, w));
}

/** The one CloudShell command that creates the role (the company's external id and Rovara's broker role come from the gateway). */
async function postBedrockSetup(context: RouteContext): Promise<RouteAnswer> {
  const w = await who(context);
  if ("status" in w) return w;
  const bedrock = w.backend.bedrock;
  if (bedrock === undefined) return BEDROCK_WORDS.off;
  if (Buffer.byteLength(JSON.stringify(context.body) ?? "", "utf8") > BODY_BYTES_MAX) return WORDS.tooLarge;
  const body = record(context.body);
  const choice = body === undefined || !choiceKeys(body, ["region", "models", "allowGlobal"]) ? undefined : choiceOf(body);
  if (choice === undefined) return BEDROCK_WORDS.invalid;
  const setup = await bedrock.setup(w.companyId).catch(() => undefined);
  if (setup === undefined) return BEDROCK_WORDS.unavailable;
  let made;
  try { made = bedrock.command(setup, w.companyId, { ...choice, project: w.project }); } catch { return BEDROCK_WORDS.invalid; }
  return ok({ ...setup, companyId: w.companyId, ...made });
}

/** What a member change does after Code made it: withdraw again (an approval whose role check raced the change) and audit. */
export interface MemberWithdrawal { after(): Promise<void> }
const NOTHING_TO_WITHDRAW: MemberWithdrawal = { after: async () => undefined };

/**
 * PRODUCT-EVAL-APPROVER-REREAD: Cloud is about to change this person's membership or role (a project member change, an invite
 * accepted). Every eval approval they made stops counting first. A RouteAnswer when the change must not be made: the caller
 * may not make it (`project`: only that project's admin or a company admin may change its members, checked with Code BEFORE
 * anything is withdrawn), the person is not named by a member id, or the withdrawal could not be saved (503, fail closed: a
 * person whose membership changes never keeps an approval the gateway would honour). Otherwise `after()`, to run once Code
 * made the change: it withdraws again (closing the window between this withdrawal and Code's change) and records the audit.
 * Without product AI settings there is nothing to withdraw.
 */
export async function withdrawForMember(context: RouteContext, personId: string, scope: { project: string } | { companyId: string }): Promise<RouteAnswer | MemberWithdrawal> {
  const backend = context.productAi;
  if (backend === undefined) return NOTHING_TO_WITHDRAW;
  let companyId: string;
  if ("companyId" in scope) companyId = scope.companyId;
  else {
    const caller = await companyCaller(context);
    // No company: the member change is refused here rather than made without the withdrawal it needs.
    if (refused(caller)) return caller;
    companyId = caller.companyId;
    // Only someone who may change the project's members withdraws anyone's approvals (never a side effect of a refused change).
    const mine = caller.access.projects.find((each) => each.name === scope.project);
    if (!isCompanyAdmin(caller.companyRole) && mine?.access !== "administrator") return WORDS.memberForbidden;
  }
  // Approvals name people by their 64-hex member id: a change naming anyone another way can't be matched, so it is not made.
  if (typeof personId !== "string" || !/^[a-f0-9]{64}$/u.test(personId)) return WORDS.memberId;
  if (!COMPANY_ID.test(companyId)) return WORDS.unavailable;
  const withdraw = async () => { await backend.store.withdrawApprovals(backend.issuer, companyId, personId); };
  try { await withdraw(); }
  catch { console.log(JSON.stringify({ event: "cloud.eval_approvals_withdraw_failed", companyId })); return WORDS.unavailable; }
  return {
    after: async () => {
      try { await withdraw(); } catch { console.log(JSON.stringify({ event: "cloud.eval_approvals_withdraw_failed", companyId, after: true })); }
      if (context.audit === undefined) return;
      try {
        await recordCloudAction(context.audit, { companyId, actor: { developerId: context.session.access.developerId, name: context.session.access.displayName, type: "person" }, action: "product_ai.eval_approvals.withdrawn_for_member", via: "web", subject: `person:${personId}` }, context.now);
      } catch { console.log(JSON.stringify({ event: "cloud.audit_failed", action: "product_ai.eval_approvals.withdrawn_for_member", companyId })); }
    },
  };
}

const PROJECT_PATH = "\\/projects\\/([a-z][a-z0-9-]{0,62})\\/product-ai";
/** Added to the route table when the handler has a product AI backend. */
export const PRODUCT_AI_ROUTES: Route[] = [
  { method: "GET", path: new RegExp(`^${PROJECT_PATH}$`, "u"), answer: readProductAi },
  { method: "PUT", path: new RegExp(`^${PROJECT_PATH}\\/key$`, "u"), answer: putKey },
  { method: "DELETE", path: new RegExp(`^${PROJECT_PATH}\\/key$`, "u"), answer: removeKey },
  { method: "PUT", path: new RegExp(`^${PROJECT_PATH}\\/endpoint$`, "u"), answer: putEndpoint },
  { method: "DELETE", path: new RegExp(`^${PROJECT_PATH}\\/endpoint$`, "u"), answer: removeEndpoint },
  { method: "PUT", path: new RegExp(`^${PROJECT_PATH}\\/eval-budget$`, "u"), answer: putEvalBudget },
  { method: "PUT", path: new RegExp(`^${PROJECT_PATH}\\/eval-approval$`, "u"), answer: putEvalApproval },
  { method: "PUT", path: new RegExp(`^${PROJECT_PATH}\\/vertex$`, "u"), answer: putVertex },
  { method: "DELETE", path: new RegExp(`^${PROJECT_PATH}\\/vertex$`, "u"), answer: removeVertex },
  { method: "PUT", path: new RegExp(`^${PROJECT_PATH}\\/bedrock$`, "u"), answer: putBedrockOwn },
  { method: "DELETE", path: new RegExp(`^${PROJECT_PATH}\\/bedrock$`, "u"), answer: removeBedrockSource },
  { method: "POST", path: new RegExp(`^${PROJECT_PATH}\\/bedrock\\/setup$`, "u"), answer: postBedrockSetup },
];
