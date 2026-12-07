// Guided onboarding PR 15 (DEC 254l item 7, DEC 254n item 1): the "AI and spending" step's routes that Rovara Code answers, as the signed-in person
// with their own token.
//
//   GET /v1/app/org/engine-model               -> Code GET /v1/dev/company/engine-model (any member)        {model, source, offered, preselect, canChange}
//   PUT /v1/app/org/engine-model {model}       -> Code PUT /v1/dev/company/engine-model (owner or admin)    the same answer
//   GET /v1/app/projects/{p}/spend-limits      -> Code GET /v1/dev/projects/{p}/settings                    {project, revision, perTask, canChange}
//   PUT /v1/app/projects/{p}/spend-limits      -> Code GET, then PUT /v1/dev/projects/{p}/settings           {expectedRevision, perTaskUsd: number | null}
//
// The company's monthly limit and "Rovara's AI or your own provider" are NOT here: the step saves them through Cloud's own routes (PUT /org/settings,
// PUT /org/agent-ai), so their existing authorization (company owner or admin from Code's access answer, the company's decision rules)
// and their audit records apply unchanged.
//
// Rules:
//   - The browser never names a company. Code takes the company from the person's live membership; nothing a request carries (query, header, body)
//     reaches Code except the checked body members below. The project name goes only into Code's path.
//   - Cloud refuses first where it can tell (no company; a change by a plain member), so Code is not asked. Code then decides itself (live role,
//     the gateway's live offered list, the project's administrator). Cloud adds no rule that could widen Code's.
//   - Code's answers are checked (shape) before they reach the app; anything else is "couldn't be read". Code's refusals reach the app as the fixed
//     sentences below (AI_SPEND_WORDS), never Code's or the browser's text.
//   - A project's per-task limit is Code's per-project cost setting `model_budget_usd` (US dollars a task; absent: the company's limit applies, "Same as
//     company"). Cloud reads the project's settings as the person and writes back the same overrides with only that member changed, naming the
//     revision it read; a revision that moved since the browser read it is refused before anything is written.
import { KEEP_GOING_OWNER_MULTIPLE, ceilingChangeDetails, keepGoingMoreUsd, taskCeilingUsd } from "@agentx/contracts";
import { recordCloudAction } from "./audit-log.js";
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { companySettings } from "./company-store.js";
import { taskDefaultMicrosOf } from "./company-settings.js";
import { engineRefusal } from "./engine-text.js";
import { modelDisplayName } from "./agent-models-routes.js";
import { companyCaller, isCompanyAdmin, isProjectAdministrator, refused, type CompanyCaller } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

export const AI_SPEND_WORDS = Object.freeze({
  notAdmin: "Only a company owner or admin can change the company's AI model.",
  invalid: "Pick a model from the list.",
  notYet: "Choosing the company's AI model isn't available on this Rovara yet.",
  unavailable: "The company's AI model couldn't be read or saved just now. Try again.",
  projectNotFound: "project not found",
  projectNotAllowed: "Only this project's admins can change its spending limits.",
  projectInvalid: "The per-task limit must be an amount in dollars, like 5 or 12.50, up to 1,000,000. Or choose Same as company.",
  projectStale: "This project's settings changed since you opened them. Refresh and try again.",
  projectUnavailable: "The project's spending limits couldn't be read or saved just now. Try again.",
});
const W = AI_SPEND_WORDS;
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const AI_SPEND_ANSWERS = Object.freeze({
  notAdmin: answer(403, "FORBIDDEN", W.notAdmin),
  invalid: answer(400, "CONFIG_INVALID", W.invalid),
  notYet: answer(501, "NOT_ON_CODE_YET", W.notYet),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", W.unavailable),
  projectNotFound: answer(404, "NOT_FOUND", W.projectNotFound),
  projectNotAllowed: answer(403, "FORBIDDEN", W.projectNotAllowed),
  projectInvalid: answer(400, "CONFIG_INVALID", W.projectInvalid),
  projectStale: answer(409, "CONFLICT", W.projectStale),
  projectUnavailable: answer(503, "RUNTIME_UNAVAILABLE", W.projectUnavailable),
});
const A = AI_SPEND_ANSWERS;

/** Code's own sentences this module recognises (Code #835 company-engine-model-routes.ts, M4a project-settings.ts). Matched exactly; never shown. */

export const ENGINE_MODEL_CODE_PATH = "/v1/dev/company/engine-model";
const settingsPath = (project: string) => `/v1/dev/projects/${encodeURIComponent(project)}/settings`;
/** The per-task model budget among Code's project cost settings (Code's POLICY_FIELDS `model_budget_usd`, US dollars). */
export const PER_TASK_FIELD = "model_budget_usd";
/** The most a per-task limit may be, in US dollars (as the company budgets allow: $1,000,000). */
export const PER_TASK_USD_MAX = 1_000_000;
/** The gateway's model ids (Code's AGENT_MODEL_NAME). */
const MODEL_ID = /^(?:[A-Za-z0-9][A-Za-z0-9._:-]{0,127}|[a-z0-9][a-z0-9._-]{0,62}\/[a-z0-9][a-z0-9._-]{0,62}(?::[a-z0-9][a-z0-9._-]{0,31})?)$/u;
/** Code's project names (AGENTX_NAME_PATTERN). */
const PROJECT_NAME = /^[a-z][a-z0-9-]{0,62}$/u;
/** The longest offered list Cloud passes on; a longer one is not Code's answer. */
const OFFERED_MAX = 512;
const BODY_BYTES_MAX = 1_024;

type Plain = Record<string, unknown>;
const plain = (value: unknown): value is Plain => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const exactly = (value: Plain, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
const whole = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const tooLarge = (body: unknown) => Buffer.byteLength(JSON.stringify(body) ?? "", "utf8") > BODY_BYTES_MAX;
/** A dollar amount the per-task limit may hold: 0 to PER_TASK_USD_MAX, at most two decimals. */
const dollars = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= PER_TASK_USD_MAX && Math.abs(Math.round(value * 100) - value * 100) < 1e-6;

export interface EngineModelAnswer { model: string | null; /** Batch 1205E: the friendly names Code sends next to model ids (`displayName` for `model`, `displayNames` for any listed id); a model without one shows by its id. */ displayNames?: Record<string, string>; source: "company" | "install"; offered: string[]; preselect: string; /** Code, when the company chose no model and its sources cannot run the install default: that default, which `model` replaces. */ defaultNotOffered?: string }
/** Code's engine-model view, strictly (Code's CompanyEngineModelViewSchema): undefined when anything is off. */
export function engineModelView(value: unknown): EngineModelAnswer | undefined {
  // The friendly-name keys are optional (a newer Code sends them): taken out before the exact-keys check, so an older Code and a newer one both read.
  if (!plain(value)) return undefined;
  const { displayName, displayNames: namesOf, ...core } = value;
  if (!exactly(core, Object.hasOwn(core, "defaultNotOffered") ? ["model", "source", "defaultNotOffered", "offered", "preselect"] : ["model", "source", "offered", "preselect"])) return undefined;
  const { model, source, offered, preselect, defaultNotOffered } = core;
  if (defaultNotOffered !== undefined && !(typeof defaultNotOffered === "string" && MODEL_ID.test(defaultNotOffered) && source === "install")) return undefined;
  if (!(model === null || (typeof model === "string" && MODEL_ID.test(model)))) return undefined;
  if (source !== "company" && source !== "install") return undefined;
  if (!Array.isArray(offered) || offered.length === 0 || offered.length > OFFERED_MAX || !offered.every((id) => typeof id === "string" && MODEL_ID.test(id)) || new Set(offered).size !== offered.length) return undefined;
  if (typeof preselect !== "string" || !offered.includes(preselect)) return undefined;
  // Code preselects the company's model when it is offered, else the gateway's first.
  if (preselect !== (model !== null && offered.includes(model) ? model : offered[0])) return undefined;
  const displayNames: Record<string, string> = {};
  if (typeof model === "string" && modelDisplayName(displayName) !== undefined) displayNames[model] = displayName as string;
  if (plain(namesOf)) for (const [id, shown] of Object.entries(namesOf).slice(0, OFFERED_MAX + 2)) if (MODEL_ID.test(id) && modelDisplayName(shown) !== undefined) displayNames[id] = shown as string;
  return { model, source, ...(defaultNotOffered === undefined ? {} : { defaultNotOffered }), offered: (offered as string[]).slice(), preselect, ...(Object.keys(displayNames).length === 0 ? {} : { displayNames }) };
}

/** Code's refusal of the engine-model routes, in Cloud's fixed words. Code answers this path's 404 only when it doesn't serve it (no gateway, or not on Code yet): "not available yet". */
export function engineModelRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (error.status === 404) return A.notYet;
  // Code's own sentence for its 400/403/503 refusals (a model that is not offered, the model list could not be read) is shown as sent, with Code's status; a 403 stays a 403.
  const shown = engineRefusal(error);
  if (shown !== undefined) return shown;
  if (error.status === 403) return A.notAdmin;
  if (error.status === 400) return A.invalid;
  return A.unavailable;
}

/** Code's refusal of the project settings routes, in Cloud's fixed words. Any 404 is "project not found", whoever asks. */
export function projectSettingsRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (error.status === 404) return A.projectNotFound;
  // A 409 is a stale write: Cloud's fixed words and code (the page reloads on it). Code's own sentence for its 400/403/503 refusals (above the company's limit, not allowed, invalid) is shown as sent, with Code's status.
  if (error.status === 409) return A.projectStale;
  const shown = engineRefusal(error);
  if (shown !== undefined) return shown;
  if (error.status === 403) return A.projectNotAllowed;
  if (error.status === 400) return A.projectInvalid;
  return A.projectUnavailable;
}

type Got = { value: unknown } | { refusal: RouteAnswer };
/** A call to Code as the person. Anything but Code's own refusal (an ended sign-in, an outage) reaches the handler. */
async function askCode(context: RouteContext, path: string, init: { method: string; body?: unknown }, refusal: (error: CodeError) => RouteAnswer): Promise<Got> {
  try {
    return { value: await context.client.json<unknown>(context.session, path, init) };
  } catch (error) {
    if (error instanceof CodeError) return { refusal: refusal(error) };
    throw error;
  }
}

/** A company owner or admin (Code's company role, never its install administrator flag). */
const companyAdmin = (who: CompanyCaller) => isCompanyAdmin(who.companyRole);
/** The project's administrator by Code's access answer made now ("administrator" access). */
const projectAdmin = isProjectAdministrator;

// ---- The company's AI model ----

async function readEngineModel(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  const got = await askCode(context, ENGINE_MODEL_CODE_PATH, { method: "GET" }, engineModelRefusal);
  if ("refusal" in got) return got.refusal;
  const view = engineModelView(got.value);
  return view === undefined ? A.unavailable : { status: 200, body: { ...view, canChange: companyAdmin(who) } };
}

async function changeEngineModel(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  // The role first (as Code does): a plain member learns nothing more, and Code is not asked.
  if (!companyAdmin(who)) return A.notAdmin;
  const body = context.body;
  if (tooLarge(body) || !plain(body) || !exactly(body, ["model"])) return A.invalid;
  const model = body["model"];
  if (!(model === null || (typeof model === "string" && MODEL_ID.test(model)))) return A.invalid;
  const got = await askCode(context, ENGINE_MODEL_CODE_PATH, { method: "PUT", body: { model } }, engineModelRefusal);
  if ("refusal" in got) return got.refusal;
  const view = engineModelView(got.value);
  // Saved at Code, but its answer doesn't read: the page reads the model again.
  return view === undefined ? A.unavailable : { status: 200, body: { ...view, canChange: true } };
}

// ---- A project's per-task limit ----

interface ProjectSettings { revision: number; overrides: Plain; perTaskUsd: number | null | undefined; appliedUsd: number | null | undefined }
/** Code's project settings view, as much as this step needs, strictly: undefined when the revision, the overrides or the per-task member don't read. */
export function projectSettingsOf(value: unknown): ProjectSettings | undefined {
  if (!plain(value) || !whole(value["revision"], 0, Number.MAX_SAFE_INTEGER - 1) || !plain(value["overrides"])) return undefined;
  const overrides = value["overrides"];
  const own = overrides[PER_TASK_FIELD];
  if (Object.hasOwn(overrides, PER_TASK_FIELD) && !(own === null || (typeof own === "number" && Number.isFinite(own) && own >= 0))) return undefined;
  const values = plain(value["values"]) ? value["values"] : undefined;
  const entry = values !== undefined && plain(values[PER_TASK_FIELD]) ? values[PER_TASK_FIELD] : undefined;
  const applied = entry?.["value"];
  return {
    revision: value["revision"], overrides: { ...overrides }, perTaskUsd: Object.hasOwn(overrides, PER_TASK_FIELD) ? own as number | null : undefined,
    appliedUsd: applied === null || (typeof applied === "number" && Number.isFinite(applied) && applied >= 0) ? applied : undefined,
  };
}

/** The company's default task limit and hard cap per task in dollars: each null when none is saved or it cannot be read (Code's bootstrap then stands, and no cap is said: never a guess). */
interface CompanyTaskLimits { defaultUsd: number | null; hardCapUsd: number | null }
async function companyTaskLimits(context: RouteContext, companyId: string): Promise<CompanyTaskLimits> {
  try {
    const stored = context.company === undefined ? undefined : await companySettings(context.company.store, companyId);
    if (stored === undefined) return { defaultUsd: null, hardCapUsd: null };
    const micros = taskDefaultMicrosOf(stored.settings.budgets), cap = stored.settings.budgets.taskUsdMicros;
    return { defaultUsd: micros === null ? null : micros / 1_000_000, hardCapUsd: cap === null ? null : cap / 1_000_000 };
  } catch { return { defaultUsd: null, hardCapUsd: null }; }
}

/**
 * What a task of this project starts with and what "Keep going" adds (owner decisions 2026-12-06): the project's own limit, else the company's default, else the bootstrap (Code's `taskCeilingUsd`, the one rule; the
 * project's figure is the one Code resolved when it sent one). `ownerUpToUsd` is where the task's own owner may go; beyond it only a company owner, a company admin or the project's administrator. `hardCapUsd` is the company's
 * hard cap per task when it has one: a raise never goes past it (the card offers only the room left).
 */
function ceilingOf(settings: ProjectSettings, company: CompanyTaskLimits) {
  const own = settings.perTaskUsd === undefined ? undefined : settings.perTaskUsd, companyUsd = company.defaultUsd;
  const usd = taskCeilingUsd({ projectUsd: own ?? null, companyUsd });
  const source = typeof own === "number" && own > 0 ? "project" : companyUsd !== null && companyUsd > 0 ? "company" : "bootstrap";
  return { usd, source, keepGoingStepUsd: keepGoingMoreUsd(usd), ownerUpToUsd: usd * KEEP_GOING_OWNER_MULTIPLE, ...(company.hardCapUsd === null ? {} : { hardCapUsd: company.hardCapUsd }) };
}

/** What the app shows: "Same as company" when the project sets no per-task limit of its own, else its amount (null: it asked for no limit of its own). */
function projectView(project: string, settings: ProjectSettings, canChange: boolean, company: CompanyTaskLimits) {
  return {
    project, revision: settings.revision, ceiling: ceilingOf(settings, company),
    perTask: settings.perTaskUsd === undefined ? { sameAsCompany: true, usd: null } : { sameAsCompany: false, usd: settings.perTaskUsd },
    ...(settings.appliedUsd === undefined ? {} : { appliedUsd: settings.appliedUsd }),
    canChange,
  };
}

async function readSpendLimits(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  const project = context.params[0]!;
  if (!PROJECT_NAME.test(project)) return A.projectNotFound;
  const got = await askCode(context, settingsPath(project), { method: "GET" }, projectSettingsRefusal);
  if ("refusal" in got) return got.refusal;
  const settings = projectSettingsOf(got.value);
  // Code lets the project's administrator change its settings, and a live company owner or admin change its per-task limit (project-settings.ts, L2-5 b: COMPANY_ADMIN_BUDGET_ONLY).
  // This page changes only that limit, so both are offered the change; Code still decides on every write.
  return settings === undefined ? A.projectUnavailable : { status: 200, body: projectView(project, settings, projectAdmin(who, project) || companyAdmin(who), await companyTaskLimits(context, who.companyId)) };
}

async function changeSpendLimits(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  const project = context.params[0]!;
  if (!PROJECT_NAME.test(project)) return A.projectNotFound;
  // A company owner or admin, or the project's admin, may ask; Code decides (the project's administrator, or a company owner or admin for the per-task limit only).
  if (!companyAdmin(who) && !projectAdmin(who, project)) return A.projectNotAllowed;
  const body = context.body;
  if (tooLarge(body) || !plain(body) || !exactly(body, ["expectedRevision", "perTaskUsd"]) || !whole(body["expectedRevision"], 0, Number.MAX_SAFE_INTEGER - 1)) return A.projectInvalid;
  const perTask = body["perTaskUsd"];
  if (perTask !== null && !dollars(perTask)) return A.projectInvalid;
  const read = await askCode(context, settingsPath(project), { method: "GET" }, projectSettingsRefusal);
  if ("refusal" in read) return read.refusal;
  const current = projectSettingsOf(read.value);
  if (current === undefined) return A.projectUnavailable;
  if (current.revision !== body["expectedRevision"]) return A.projectStale;
  // Only the per-task member changes: null is "Same as company" (no limit of the project's own), a number is the project's own limit.
  const overrides: Plain = { ...current.overrides };
  if (perTask === null) delete overrides[PER_TASK_FIELD];
  else overrides[PER_TASK_FIELD] = perTask;
  // Nothing to change: answered without a write, but only to the project's administrator (a company owner or admin still goes to Code, which checks them live).
  if (current.perTaskUsd === (perTask === null ? undefined : perTask) && projectAdmin(who, project)) return { status: 200, body: projectView(project, current, true, await companyTaskLimits(context, who.companyId)) };
  const wrote = await askCode(context, settingsPath(project), { method: "PUT", body: { expectedRevision: current.revision, overrides } }, projectSettingsRefusal);
  if ("refusal" in wrote) return wrote.refusal;
  const after = projectSettingsOf(wrote.value);
  if (after === undefined) return A.projectUnavailable;
  // The change is audited with the figure before and after (Code's `ceilingChangeDetails`), beside Code's own record of the settings change.
  if (context.audit !== undefined && current.perTaskUsd !== after.perTaskUsd) {
    const details = ceilingChangeDetails({ scope: "project", project, beforeUsd: current.perTaskUsd ?? null, afterUsd: after.perTaskUsd ?? null });
    try {
      await recordCloudAction(context.audit, { companyId: who.companyId, actor: { developerId: who.developerId, name: who.name, type: "person" }, action: "company.task_limit.changed", via: "web", subject: `task_limit:project:${project}`, project, detail: `scope=project beforeUsd=${String(details["beforeUsd"])} afterUsd=${String(details["afterUsd"])}` }, context.now);
    } catch { console.log(JSON.stringify({ event: "cloud.audit_failed", action: "company.task_limit.changed", companyId: who.companyId })); }
  }
  return { status: 200, body: projectView(project, after, true, await companyTaskLimits(context, who.companyId)) };
}

const PROJECT = "([A-Za-z0-9][A-Za-z0-9._-]{0,99})";
/** Added to the route table (routes.ts): Code answers them, so they need no company backend in Cloud. */
export const AI_SPEND_ROUTES: Route[] = [
  { method: "GET", path: /^\/org\/engine-model$/u, answer: readEngineModel },
  { method: "PUT", path: /^\/org\/engine-model$/u, answer: changeEngineModel },
  { method: "GET", path: new RegExp(`^\\/projects\\/${PROJECT}\\/spend-limits$`, "u"), answer: readSpendLimits },
  { method: "PUT", path: new RegExp(`^\\/projects\\/${PROJECT}\\/spend-limits$`, "u"), answer: changeSpendLimits },
];
