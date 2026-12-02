// The project's product AI settings (B7): Cloud's `/v1/app/projects/:name/product-ai` routes. The key is write-only: the page sends it once
// and never reads it back (Cloud answers only "connected" and when). Readers are total over untrusted data: a field that is not the shape is
// absent, and a body that is not an object is unreadable.
export const productAiPath = (project: string) => `/v1/app/projects/${encodeURIComponent(project)}/product-ai`;
export const PROJECT_NAME = /^[a-z][a-z0-9-]{0,62}$/u;
export interface ProductAiRead {
  project: string; revision: number;
  key: { connected: boolean; connectedAt?: number; updatedAt?: number; refusedAt?: number };
  removedUntil?: number;
  /** The project's Vertex AI federation setup: never a secret (there is none: Google trusts Rovara's AWS role for this company). */
  vertex: { connected: boolean; connectedAt?: number; updatedAt?: number; refusedAt?: number; projectId?: string; location?: string; serviceAccount?: string };
  vertexRemovedUntil?: number;
  /** What Rovara knows for the Vertex guide (L4-T4): its AWS account and federation role name, and this company's id. Absent: this install does not know them yet. */
  vertexSetup?: { awsAccountId: string; roleName: string; companyId: string };
  /** AI-STORES V3-5: the project's own Anthropic, OpenAI and OpenRouter keys and its own OpenAI-compatible address (nothing secret: the address is never shown). */
  providers: Record<ProjectKeyedProvider, ProviderStatus>;
  /** Only a company admin connects or replaces the project's own address. */
  canConnectEndpoint: boolean;
  /** The project's own AWS Bedrock role (never the company's). */
  bedrock: { connected: boolean; connectedAt?: number; refusedAt?: number; /** When the gateway last checked the role (Cloud's own record, older than `tests`). */ checkedAt?: number; roleArn?: string; region?: string; models: Array<{ name: string; id: string; state: string }> };
  bedrockRemovedUntil?: number;
  /** The gateway's stop for this project: absent where Cloud doesn't read it, `null` when nothing is stopped, `unknown` when it couldn't be read. */
  paused?: ProjectPause | null;
  /** The two limit lines in Cloud's words: this project's month, and the company ceiling for app AI (`reached` null: Cloud can't read the spend, so it says nothing about reaching it). */
  projectLimit?: { message: string };
  companyLimit?: { message: string; reached: boolean | null };
  evalBudget: { calls: number; costMicros: number };
  /** The last key test of each provider (AI-SETTINGS-BUILD-1202), when Cloud has recorded one: `gemini` is Google AI Studio. Absent for a provider means no test is recorded for it. */
  tests: Partial<Record<TestedProvider, KeyTest>>;
  /** state: "current" counts at the stage hold now; "stale" (over 15 minutes) and "withdrawn" (the approver's membership changed) must be approved again. */
  evalApproval?: { selection: string; inputsDigest: string; maxCalls: number; maxCostMicros: number; model?: string; approvedAt: number; approvedByYou: boolean; state: "current" | "stale" | "withdrawn" };
}
export const TESTED_PROVIDERS = ["gemini", "vertex", "bedrock", "anthropic", "openai", "openrouter", "endpoint"] as const;
export type TestedProvider = typeof TESTED_PROVIDERS[number];
export interface KeyTest { at: number; result: "accepted" | "refused" }
export const PROJECT_KEYED_PROVIDERS = ["anthropic", "openai", "openrouter", "endpoint"] as const;
export type ProjectKeyedProvider = typeof PROJECT_KEYED_PROVIDERS[number];
export interface ProviderStatus { connected: boolean; connectedAt?: number; updatedAt?: number; refusedAt?: number; removedUntil?: number }
export type ProjectPause = { unknown: true } | { source: string; scope: "project" | "company"; since?: number; message: string };
/** How long an approval counts at the stage hold (the gateway's EVAL_APPROVAL_FRESH_MS). */
export const EVAL_APPROVAL_COUNTS_MINUTES = 15;
/** The Vertex AI form's fields, as Cloud checks them. */
export const VERTEX_FORM = Object.freeze({
  projectId: /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/u,
  location: /^(?:global|[a-z]{2,15}-[a-z]{2,15}[0-9]{1,2})$/u,
  audience: /^\/\/iam\.googleapis\.com\/projects\/[0-9]{1,20}\/locations\/global\/workloadIdentityPools\/[a-z0-9-]{4,32}\/providers\/[a-z0-9-]{4,32}$/u,
  serviceAccount: /^(?:[a-z][a-z0-9-]{4,28}[a-z0-9]@[a-z][a-z0-9-]{4,28}[a-z0-9]\.iam\.gserviceaccount\.com|[0-9]{1,20}-compute@developer\.gserviceaccount\.com)$/u,
});
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const whole = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const opt = <K extends string, V>(key: K, value: V | undefined): { [P in K]?: V } => (value === undefined ? {} : ({ [key]: value } as { [P in K]?: V }));
const VERTEX_SETUP = Object.freeze({ awsAccountId: /^[0-9]{12}$/u, roleName: /^[\w+=,.@-]{1,64}$/u, companyId: /^org_[a-z0-9]{20}$/u });
/** All three values or none: a half-known setup would print a command that trusts the wrong thing. */
export function readVertexSetup(value: unknown): ProductAiRead["vertexSetup"] {
  if (!isRecord(value)) return undefined;
  const { awsAccountId, roleName, companyId } = value;
  return typeof awsAccountId === "string" && VERTEX_SETUP.awsAccountId.test(awsAccountId) && typeof roleName === "string" && VERTEX_SETUP.roleName.test(roleName) && typeof companyId === "string" && VERTEX_SETUP.companyId.test(companyId)
    ? { awsAccountId, roleName, companyId } : undefined;
}
function readProviderStatus(value: unknown): ProviderStatus {
  const a = isRecord(value) ? value : {};
  return { connected: a["connected"] === true, ...opt("connectedAt", whole(a["connectedAt"]) ? a["connectedAt"] : undefined), ...opt("updatedAt", whole(a["updatedAt"]) ? a["updatedAt"] : undefined), ...opt("refusedAt", whole(a["refusedAt"]) ? a["refusedAt"] : undefined), ...opt("removedUntil", whole(a["removedUntil"]) ? a["removedUntil"] : undefined) };
}
function readTests(value: unknown): ProductAiRead["tests"] {
  const out: ProductAiRead["tests"] = {};
  if (!isRecord(value)) return out;
  for (const provider of TESTED_PROVIDERS) {
    const t = value[provider];
    if (isRecord(t) && whole(t["at"]) && (t["result"] === "accepted" || t["result"] === "refused")) out[provider] = { at: t["at"], result: t["result"] };
  }
  return out;
}
function readPause(value: unknown): ProjectPause | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  if (value["unknown"] === true) return { unknown: true };
  // Any other shape is unknown, never "nothing is stopped".
  return typeof value["message"] === "string" && value["message"].length <= 400 && typeof value["source"] === "string" && (value["scope"] === "project" || value["scope"] === "company")
    ? { source: value["source"], scope: value["scope"], ...opt("since", whole(value["since"]) ? value["since"] : undefined), message: value["message"] } : { unknown: true };
}
const limitText = (v: unknown): string | undefined => (isRecord(v) && typeof v["message"] === "string" && v["message"].length > 0 && v["message"].length <= 300 ? v["message"] : undefined);
function readLimitWords(v: unknown): { message: string } | undefined { const message = limitText(v); return message === undefined ? undefined : { message }; }
function readCompanyLimit(v: unknown): ProductAiRead["companyLimit"] {
  const message = limitText(v);
  return message === undefined || !isRecord(v) ? undefined : { message, reached: v["reached"] === true ? true : v["reached"] === false ? false : null };
}
function readBedrock(value: unknown): ProductAiRead["bedrock"] {
  const b = isRecord(value) ? value : {};
  const models = (Array.isArray(b["models"]) ? b["models"] : []).filter(isRecord).filter(m => typeof m["name"] === "string" && typeof m["id"] === "string" && typeof m["state"] === "string").map(m => ({ name: m["name"] as string, id: m["id"] as string, state: m["state"] as string }));
  return { connected: b["connected"] === true, ...opt("connectedAt", whole(b["connectedAt"]) ? b["connectedAt"] : undefined), ...opt("refusedAt", whole(b["refusedAt"]) ? b["refusedAt"] : undefined), ...opt("checkedAt", whole(b["checkedAt"]) ? b["checkedAt"] : undefined), ...opt("roleArn", typeof b["roleArn"] === "string" && b["roleArn"].length <= 2048 ? b["roleArn"] : undefined), ...opt("region", typeof b["region"] === "string" && /^[a-z0-9-]{1,32}$/u.test(b["region"]) ? b["region"] : undefined), models };
}
export function readProductAi(body: unknown): ProductAiRead {
  if (!isRecord(body) || typeof body["project"] !== "string" || !whole(body["revision"]) || !isRecord(body["key"])) throw new Error("not product AI settings");
  const key = body["key"], budget = isRecord(body["evalBudget"]) ? body["evalBudget"] : {}, a = isRecord(body["evalApproval"]) ? body["evalApproval"] : undefined;
  const approval = a !== undefined && typeof a["selection"] === "string" && typeof a["inputsDigest"] === "string" && whole(a["maxCalls"]) && whole(a["maxCostMicros"]) && whole(a["approvedAt"])
    ? { selection: a["selection"], inputsDigest: a["inputsDigest"], maxCalls: a["maxCalls"], maxCostMicros: a["maxCostMicros"], ...opt("model", typeof a["model"] === "string" ? a["model"] : undefined), approvedAt: a["approvedAt"], approvedByYou: a["approvedByYou"] === true,
      // Only "current" is taken as counting; anything else (or nothing) reads as needing approval again.
      state: a["state"] === "current" ? "current" as const : a["state"] === "withdrawn" ? "withdrawn" as const : "stale" as const }
    : undefined;
  const v = isRecord(body["vertex"]) ? body["vertex"] : {};
  const text = (value: unknown, pattern: RegExp) => (typeof value === "string" && pattern.test(value) ? value : undefined);
  return {
    project: body["project"], revision: body["revision"],
    key: { connected: key["connected"] === true, ...opt("connectedAt", whole(key["connectedAt"]) ? key["connectedAt"] : undefined), ...opt("updatedAt", whole(key["updatedAt"]) ? key["updatedAt"] : undefined), ...opt("refusedAt", whole(key["refusedAt"]) ? key["refusedAt"] : undefined) },
    ...opt("removedUntil", whole(body["removedUntil"]) ? body["removedUntil"] : undefined),
    providers: Object.fromEntries(PROJECT_KEYED_PROVIDERS.map(provider => [provider, readProviderStatus(isRecord(body["providers"]) ? body["providers"][provider] : undefined)])) as Record<ProjectKeyedProvider, ProviderStatus>,
    canConnectEndpoint: body["canConnectEndpoint"] === true,
    bedrock: readBedrock(body["bedrock"]),
    ...opt("bedrockRemovedUntil", whole(body["bedrockRemovedUntil"]) ? body["bedrockRemovedUntil"] : undefined),
    ...opt("paused", "paused" in body ? readPause(body["paused"]) : undefined),
    ...opt("projectLimit", readLimitWords(body["projectLimit"])),
    ...opt("companyLimit", readCompanyLimit(body["companyLimit"])),
    vertex: {
      connected: v["connected"] === true, ...opt("connectedAt", whole(v["connectedAt"]) ? v["connectedAt"] : undefined), ...opt("updatedAt", whole(v["updatedAt"]) ? v["updatedAt"] : undefined), ...opt("refusedAt", whole(v["refusedAt"]) ? v["refusedAt"] : undefined),
      ...opt("projectId", text(v["projectId"], VERTEX_FORM.projectId)), ...opt("location", text(v["location"], VERTEX_FORM.location)), ...opt("serviceAccount", text(v["serviceAccount"], VERTEX_FORM.serviceAccount)),
    },
    ...opt("vertexRemovedUntil", whole(body["vertexRemovedUntil"]) ? body["vertexRemovedUntil"] : undefined),
    ...opt("vertexSetup", readVertexSetup(body["vertexSetup"])),
    tests: readTests(body["tests"]),
    evalBudget: { calls: whole(budget["calls"]) ? budget["calls"] : 400, costMicros: whole(budget["costMicros"]) ? budget["costMicros"] : 4_000_000 },
    ...opt("evalApproval", approval),
  };
}
/** Dollars as typed ("4", "4.50") to micro-dollars; undefined when it does not read. */
export function usdToMicros(text: string): number | undefined {
  const m = /^\s*(\d{1,7})(?:\.(\d{1,6}))?\s*$/u.exec(text);
  return m === null ? undefined : Number(m[1]) * 1_000_000 + Number((m[2] ?? "").padEnd(6, "0"));
}

/** The endpoint form's models, one per line: `name = provider/catalog-model` or `name = $input / $output` (dollars per million tokens). Undefined when a line doesn't read. */
export function parseProjectEndpointModels(text: string): Array<{ name: string; catalog: { provider: string; modelId: string } } | { name: string; price: { inputMicrosPerMTok: number; outputMicrosPerMTok: number } }> | undefined {
  const lines = text.split("\n").map(line => line.trim()).filter(line => line !== "");
  if (lines.length < 1 || lines.length > 20) return undefined;
  const models: NonNullable<ReturnType<typeof parseProjectEndpointModels>> = [];
  for (const line of lines) {
    const at = line.indexOf("="), name = line.slice(0, at).trim(), rest = line.slice(at + 1).trim();
    if (at < 1 || name === "" || rest === "") return undefined;
    const priced = /^\$\s*(\d{1,4}(?:\.\d{1,6})?)\s*\/\s*\$?\s*(\d{1,4}(?:\.\d{1,6})?)$/u.exec(rest);
    if (priced !== null) {
      const input = usdToMicros(priced[1]!), output = usdToMicros(priced[2]!);
      if (input === undefined || output === undefined || input === 0 || output === 0) return undefined;
      models.push({ name, price: { inputMicrosPerMTok: input, outputMicrosPerMTok: output } });
      continue;
    }
    // A line that starts with $ is a price: one that does not read as `$in / $out` is not a catalog model.
    if (rest.startsWith("$")) return undefined;
    const slash = rest.indexOf("/");
    if (slash < 1 || slash === rest.length - 1) return undefined;
    models.push({ name, catalog: { provider: rest.slice(0, slash), modelId: rest.slice(slash + 1) } });
  }
  return models;
}
