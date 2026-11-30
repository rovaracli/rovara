// Guided onboarding PR 9 (design section 1 "Project setup checklist"; DEC 254j, 254k, 254l, 254n item 3, 254o c): the project checklist's read and its "Set up
// later" change, answered from Rovara Code as the signed-in person, with their own token.
//
//   GET  /v1/app/projects/{p}/setup-status              -> Code GET  /v1/dev/client/projects/{p}/setup-status          (#841; any member of the company)
//   PUT  /v1/app/projects/{p}/setup-status/skips        -> Code PUT  /v1/dev/client/projects/{p}/setup-status/skips    (#841; owner/admin or project admin)
//   The setup run itself (start, stop, confirm, discard, decide, host-decide, the run read, eval-none) is not here any more: the Setup tab that called it was removed (owner 2026-11-29).
//   The run's journal moved to Get ready's own read (`environment/session/journal`, environment-routes.ts); the old `setup-agent/journal` route is gone from Cloud (SETUP-AGENT-REMOVAL).
//   SETUP-AGENT-REMOVAL slice 0: Code's checklist still derives its setup row from the OLD setup run, which Get ready never writes, so a project set up by Get ready read "unchecked" forever. The setup row
//   (and the first task's `canStart`) now also follow Get ready's saved Environment (`GET /v1/dev/projects/{p}/environment`): every repository saved ("set_up") means ready. A read that fails changes nothing.
//
// Rules:
//   - Code decides who may read and change (its live company role and project grant). Cloud adds no rule that could widen that; it only refuses earlier:
//     a person Code names no company for gets NOT_IN_COMPANY, a malformed project name "project not found", a malformed body or query 400, without asking Code.
//   - The browser never names a company. The project name goes only into Code's path; a body is rebuilt from its checked fields only (strict).
//   - Code's checklist answer is rebuilt field by field (bounded strings, known words, this project only); anything else is "couldn't be read". Code's setup-run answers
//     (Code's core SetupAgentView and journal, for a person Code allowed) are passed on whole, only as a plain object whose status is a known word, `canManage` a
//     boolean and the journal's lists within Code's bounds; the app reads every field it uses with its own SetupAgentView/SetupJournalReply readers.
//   - Code's refusals reach the app as Cloud's fixed sentences (SETUP_CHECKLIST_WORDS, the same as @agentx/contracts), never Code's or the browser's text. Until Code
//     serves a route, its fixed unknown-route 404 reads "isn't available on this Rovara yet" (501 NOT_ON_CODE_YET).
// cloud-server takes no package dependency, so the shapes are checked here by hand against Code's contract (project-setup-status.ts on #841, setup-run-routes.ts on #844).
import { EnvironmentViewReaderSchema } from "@agentx/contracts";
import { isCodeOutcomeUnknown, CodeError, SignInEnded } from "./code-client.js";
import { agentAiConnected } from "./agent-ai-presence.js";
import { companyCaller, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

export const SETUP_CHECKLIST_WORDS = Object.freeze({
  notFound: "project not found",
  skipNotAllowed: "Only company owners and admins, or this project's admins, can set a row aside.",
  runNotAllowed: "Only company owners and admins, or this project's admins, can run the project's setup.",
  invalid: "the request is not valid",
  stale: "The project changed. Look again, then try once more.",
  busy: "A setup run is already going for this project. Wait for it to finish, or stop it first.",
  runUnavailable: "Setting a project up with Rovara isn't available for this company yet.",
  notYet: "The setup checklist isn't available on this Rovara yet.",
  runNotYet: "Setting up with Rovara isn't available on this Rovara yet.",
  unavailable: "The project's setup couldn't be read just now. Try again.",
});
const W = SETUP_CHECKLIST_WORDS;
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const SETUP_CHECKLIST_ANSWERS = Object.freeze({
  notFound: answer(404, "NOT_FOUND", W.notFound),
  skipNotAllowed: answer(403, "FORBIDDEN", W.skipNotAllowed),
  runNotAllowed: answer(403, "FORBIDDEN", W.runNotAllowed),
  invalid: answer(400, "CONFIG_INVALID", W.invalid),
  stale: answer(409, "CHANGE_STALE", W.stale),
  busy: answer(409, "WORKSPACE_BUSY", W.busy),
  runUnavailable: answer(503, "SETUP_RUN_NOT_AVAILABLE", W.runUnavailable),
  notYet: answer(501, "NOT_ON_CODE_YET", W.notYet),
  runNotYet: answer(501, "NOT_ON_CODE_YET", W.runNotYet),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", W.unavailable),
});
const A = SETUP_CHECKLIST_ANSWERS;

/** Code's project names (AGENTX_NAME_PATTERN; a company-named project's id is the name plus a short suffix, which fits). */
const PROJECT_NAME = /^[a-z][a-z0-9-]{0,62}$/u;
const CONTROL = /[\p{Cc}\p{Cf}]/u;
const ROW_STATES = ["done", "needs_you", "running", "optional", "skipped", "failed"] as const;
const ROWS = ["repos", "setupRun", "evalConfirm", "aiAndSpend", "slackChannel", "linear", "invites", "firstTask"] as const;
const SKIPPABLE = ["slackChannel", "linear", "invites"] as const;
const REPOSITORY_ACCESS = ["transferred", "removed"] as const;
const RUN_STATUSES = ["none", "running", "ready", "failed"] as const;
/** L4-T2 (Code's SETUP_APPROVALS and SETUP_CHECK_STATUSES). */
const APPROVALS = ["none", "candidate", "checking", "approved"] as const;
/** L4-T2c (Code's SETUP_NEWER_PROPOSALS): a newer proposal beside an approved setup. */
const NEWER_PROPOSALS = ["needs_you", "checking", "rejected"] as const;
const CHECK_STATUSES = ["unchecked", "outdated", "checking", "failed", "ready"] as const;
const MODEL_CALLS = ["possible", "none", "unknown"] as const;
/** The rows that must be done before the first task (the same list Code's progress uses). */
const REQUIRED_ROWS = ["repos", "setupRun", "evalConfirm", "aiAndSpend", "firstTask"] as const;
/** Code's eval row report (project-setup-status.ts): `no_evals` is a person's "this project runs no evals" for the latest finished setup run (L2-5 c). */
const EVAL_REPORTS = ["none", "reported", "confirmed", "no_evals"] as const;

type Plain = Record<string, unknown>;
const plain = (value: unknown): value is Plain => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const whole = (value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const oneOf = <T extends string>(value: unknown, words: readonly T[]): value is T => typeof value === "string" && (words as readonly string[]).includes(value);
/** A bounded, one-line string with no control or format characters. */
const text = (value: unknown, max: number, min = 1): value is string => typeof value === "string" && value.length >= min && value.length <= max && !CONTROL.test(value);
/** One line of a failed command's output, as Code's journal keeps it: like `text`, but a TAB is part of real output (Code allows it), so it is kept; any other control or format character is still refused. */
const outputLine = (value: unknown, max: number): value is string => typeof value === "string" && value.length <= max && !CONTROL.test(value.replaceAll("\t", " "));

/** Not a readable answer: the whole read is refused, never a part of it. */
class Unreadable extends Error {}
function need<T>(ok: boolean, value: T): T { if (!ok) throw new Unreadable(); return value; }
const optional = <T>(value: unknown, check: (one: unknown) => boolean, key: string): Record<string, T> => (value === undefined ? {} : { [key]: need(check(value), value as T) });

function setupRunRow(row: Plain): Plain {
  // L4-T2: the approval is part of the row; an answer without it is not one this Cloud can read (land with Code's change).
  need(oneOf(row["state"], ROW_STATES) && oneOf(row["status"], RUN_STATUSES) && oneOf(row["approval"], APPROVALS), undefined);
  // L4-T2c: a newer proposal is only ever beside an approved setup, and is one of Code's three words; an answer without it (an older Code) reads as none.
  need(row["newerProposal"] === undefined || (row["approval"] === "approved" && oneOf(row["newerProposal"], NEWER_PROPOSALS)), undefined);
  const found = row["commandsFound"], failed = row["failedCommand"], check = row["check"];
  return {
    state: row["state"], status: row["status"], approval: row["approval"],
    ...(check === undefined ? {} : { check: need(plain(check) && oneOf(check["status"], CHECK_STATUSES) && (check["failedStep"] === undefined || text(check["failedStep"], 300)), { status: (check as Plain)["status"], ...((check as Plain)["failedStep"] === undefined ? {} : { failedStep: (check as Plain)["failedStep"] }) }) }),
    ...optional<string>(row["approvedAt"], (one) => text(one, 40), "approvedAt"),
    ...(row["newerProposal"] === undefined ? {} : { newerProposal: row["newerProposal"] }),
    ...optional<string>(row["startedAt"], (one) => text(one, 40), "startedAt"),
    ...optional<number>(row["elapsedMs"], (one) => whole(one), "elapsedMs"),
    ...optional<number>(row["costCents"], (one) => whole(one), "costCents"),
    ...optional<number>(row["commandsRun"], (one) => whole(one), "commandsRun"),
    ...(found === undefined ? {} : { commandsFound: need(plain(found) && whole(found["setup"]) && whole(found["tests"]), { setup: (found as Plain)["setup"], tests: (found as Plain)["tests"] }) }),
    ...optional<string>(row["testOutcome"], (one) => oneOf(one, ["passed", "failed", "unknown"]), "testOutcome"),
    ...optional<boolean>(row["partial"], (one) => typeof one === "boolean", "partial"),
    ...optional<string>(row["stop"], (one) => text(one, 60), "stop"),
    ...optional<string>(row["failure"], (one) => text(one, 1_000), "failure"),
    ...(failed === undefined ? {} : {
      failedCommand: need(plain(failed) && whole(failed["n"], 1) && text(failed["command"], 2_000) && (failed["exitCode"] === null || whole(failed["exitCode"], -1, 255)) && typeof failed["timedOut"] === "boolean"
        && Array.isArray(failed["lastLines"]) && failed["lastLines"].length <= 20 && failed["lastLines"].every((line) => outputLine(line, 300)),
      { n: (failed as Plain)["n"], command: (failed as Plain)["command"], exitCode: (failed as Plain)["exitCode"], timedOut: (failed as Plain)["timedOut"], lastLines: [...((failed as Plain)["lastLines"] as string[])] }),
    }),
  };
}

/** Code's checklist for THIS project, rebuilt from its known fields only; throws Unreadable on anything off. */
export function checklistAnswer(value: unknown, project: string): Plain {
  need(plain(value) && value["project"] === project, undefined);
  const v = value as Plain;
  const rows = Object.fromEntries(ROWS.map((name) => [name, need(plain(v[name]) && oneOf((v[name])["state"], ROW_STATES), v[name] as Plain)])) as Record<(typeof ROWS)[number], Plain>;
  const viewer = v["viewer"] as Plain, progress = v["progress"] as Plain;
  need(plain(viewer) && (viewer["companyRole"] === null || oneOf(viewer["companyRole"], ["owner", "admin", "member"])) && typeof viewer["projectAdmin"] === "boolean" && typeof viewer["canSkip"] === "boolean", undefined);
  need(plain(progress) && whole(progress["done"]) && whole(progress["total"], 1, ROWS.length) && whole(progress["done"], 0, progress["total"]) && whole(progress["percent"], 0, 100)
    && (progress["nextRequired"] === null || oneOf(progress["nextRequired"], ROWS)), undefined);
  const repos = rows.repos, evalRow = rows.evalConfirm, ai = rows.aiAndSpend, slack = rows.slackChannel, linear = rows.linear, first = rows.firstTask;
  need(whole(repos["count"], 0, 32) && Array.isArray(repos["items"]) && repos["items"].length <= 32 && repos["items"].every((item) => plain(item) && text(item["name"], 128) && text(item["defaultBranch"], 256) && (item["fullName"] === undefined || text(item["fullName"], 256)) && (item["access"] === undefined || oneOf(item["access"], REPOSITORY_ACCESS))), undefined);
  const noEvals = evalRow["noEvals"];
  need(oneOf(evalRow["report"], EVAL_REPORTS) && (noEvals === undefined || (plain(noEvals) && text(noEvals["confirmedAt"], 40))) && (evalRow["blockedBy"] === undefined || evalRow["blockedBy"] === "setupRun")
    && (evalRow["suites"] === undefined || (Array.isArray(evalRow["suites"]) && evalRow["suites"].length <= 4 && evalRow["suites"].every((suite) => plain(suite) && text(suite["selection"], 512) && whole(suite["questions"]))))
    && (evalRow["confirmedSelection"] === undefined || text(evalRow["confirmedSelection"], 512)), undefined);
  need((ai["modelCall"] === undefined || oneOf(ai["modelCall"], MODEL_CALLS)) && oneOf(ai["source"], ["project", "company", "default"]) && typeof ai["companyModelSaved"] === "boolean" && (ai["modelBudgetUsd"] === null || (typeof ai["modelBudgetUsd"] === "number" && Number.isFinite(ai["modelBudgetUsd"]) && ai["modelBudgetUsd"] >= 0)), undefined);
  need(Array.isArray(slack["channels"]) && slack["channels"].length <= 32 && slack["channels"].every((one) => plain(one) && text(one["channelId"], 64) && (one["name"] === undefined || text(one["name"], 200)) && (one["isPrivate"] === undefined || typeof one["isPrivate"] === "boolean")), undefined);
  const team = linear["team"];
  need(team === null || (plain(team) && text(team["id"], 100) && (team["name"] === undefined || text(team["name"], 200))), undefined);
  need(typeof first["hasTask"] === "boolean" && typeof first["canStart"] === "boolean", undefined);
  return {
    project,
    viewer: { companyRole: viewer["companyRole"], projectAdmin: viewer["projectAdmin"], canSkip: viewer["canSkip"] },
    progress: { done: progress["done"], total: progress["total"], percent: progress["percent"], nextRequired: progress["nextRequired"] },
    repos: { state: repos["state"], count: repos["count"], items: (repos["items"] as Plain[]).map((item) => ({ name: item["name"], ...(item["fullName"] === undefined ? {} : { fullName: item["fullName"] }), defaultBranch: item["defaultBranch"], ...(item["access"] === undefined ? {} : { access: item["access"] }) })) },
    setupRun: setupRunRow(rows.setupRun),
    evalConfirm: {
      state: evalRow["state"], report: evalRow["report"], ...(evalRow["blockedBy"] === undefined ? {} : { blockedBy: "setupRun" }),
      ...(evalRow["suites"] === undefined ? {} : { suites: (evalRow["suites"] as Plain[]).map((suite) => ({ selection: suite["selection"], questions: suite["questions"] })) }),
      ...(evalRow["confirmedSelection"] === undefined ? {} : { confirmedSelection: evalRow["confirmedSelection"] }),
      ...(evalRow["noEvals"] === undefined ? {} : { noEvals: { confirmedAt: (evalRow["noEvals"] as Plain)["confirmedAt"] } }),
    },
    aiAndSpend: { state: ai["state"], source: ai["source"], companyModelSaved: ai["companyModelSaved"], modelBudgetUsd: ai["modelBudgetUsd"], ...(ai["modelCall"] === undefined ? {} : { modelCall: ai["modelCall"] }) },
    slackChannel: { state: slack["state"], channels: (slack["channels"] as Plain[]).map((one) => ({ channelId: one["channelId"], ...(one["name"] === undefined ? {} : { name: one["name"] }), ...(one["isPrivate"] === undefined ? {} : { isPrivate: one["isPrivate"] }) })) },
    linear: { state: linear["state"], team: team === null ? null : { id: (team as Plain)["id"], ...((team as Plain)["name"] === undefined ? {} : { name: (team as Plain)["name"] }) } },
    invites: { state: rows.invites["state"] },
    firstTask: { state: first["state"], hasTask: first["hasTask"], canStart: first["canStart"] },
  };
}

/** The progress counts and the next required row, over the rows as they now stand. */
function recounted(next: Plain): Plain {
  const progress = next["progress"] as Plain;
  const done = ROWS.filter((row) => { const state = (next[row] as Plain)["state"]; return state === "done" || state === "skipped"; }).length;
  const total = progress["total"] as number;
  return { ...next, progress: { done, total, percent: Math.round((100 * done) / total), nextRequired: REQUIRED_ROWS.find((row) => (next[row] as Plain)["state"] !== "done") ?? null } };
}

/**
 * L4-T2 (G6): the AI row is done only while the company can run a model call. Cloud knows that (the same one yes/no the wiki's controls use: `agentAiConnected`, from the company's saved choice and its key store); Code
 * has no gateway to ask. Only a definite "no" changes anything: the AI row becomes needs_you with `modelCall: "none"`, the first task cannot start, and the progress counts and the next required row follow from it.
 * Every other row is as Code sent it. Unknown (null) and yes leave Code's answer exactly as it is.
 */
export function withModelCallFact(answer: Plain, connected: boolean | null): Plain {
  const ai = answer["aiAndSpend"] as Plain, first = answer["firstTask"] as Plain;
  if (connected !== false || ai["state"] !== "done") return answer;
  return recounted({ ...answer, aiAndSpend: { ...ai, state: "needs_you", modelCall: "none" }, firstTask: { ...first, canStart: false } });
}

/** Get ready's saved Environment says the project is ready: it has repositories and every one is saved (`set_up`). An answer that does not read, or no repository, is not ready. */
export function environmentReady(value: unknown): boolean {
  const view = EnvironmentViewReaderSchema.safeParse(value);
  return view.success && view.data.repos.length > 0 && view.data.repos.every((repo) => repo.state === "set_up");
}

/**
 * SETUP-AGENT-REMOVAL slice 0: Code's setup row follows the old setup run, which Get ready never writes, so a project Get ready set up read "unchecked" and its first task could not start. When the saved Environment is
 * ready (a definite yes), the setup row is done (approved, check ready) and the first task can start once the AI row is done; the old eval row no longer holds it back (Get ready does not write an eval report).
 * Unknown (null) and no leave Code's answer exactly as it is. Apply BEFORE `withModelCallFact`, so a company with no AI still cannot start.
 */
export function withEnvironmentFact(answer: Plain, ready: boolean | null): Plain {
  if (ready !== true) return answer;
  const run = answer["setupRun"] as Plain, ai = answer["aiAndSpend"] as Plain, first = answer["firstTask"] as Plain;
  const check = run["check"] as Plain | undefined;
  const alreadyReady = run["state"] === "done" && run["approval"] === "approved" && check?.["status"] === "ready";
  return recounted({
    ...answer,
    setupRun: alreadyReady ? run : { state: "done", status: "ready", approval: "approved", check: { status: "ready" } },
    firstTask: { ...first, canStart: first["canStart"] === true || ai["state"] === "done" },
  });
}

/** Get ready's saved Environment for this project, read as the signed-in person: ready, not ready, or null (it could not be read: nothing is known). An ended sign-in still reaches the handler. */
export async function readEnvironmentReady(context: RouteContext, project: string): Promise<boolean | null> {
  try {
    const view = await context.client.json<unknown>(context.session, `/v1/dev/projects/${encodeURIComponent(project)}/environment`);
    return EnvironmentViewReaderSchema.safeParse(view).success ? environmentReady(view) : null;
  } catch (error) {
    if (error instanceof SignInEnded) throw error;
    return null;
  }
}

/** The browser's skip change, strictly: `{row, skipped}` and nothing else. */
export function skipBody(value: unknown): { row: (typeof SKIPPABLE)[number]; skipped: boolean } | undefined {
  if (!plain(value) || Object.keys(value).length !== 2 || !oneOf(value["row"], SKIPPABLE) || typeof value["skipped"] !== "boolean") return undefined;
  return { row: value["row"], skipped: value["skipped"] };
}

type Kind = "checklist" | "skip" | "run";
/** Code's refusal in Cloud's fixed words. Only Code's exact unknown-route 404 means "not on Code yet"; any other 404 is "project not found". */
export function setupRefusal(kind: Kind, error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  const body = plain(error.body) && plain(error.body["error"]) ? error.body["error"] : undefined;
  if (error.status === 404) return body?.["code"] === "NOT_FOUND" && body["message"] === "route not found" ? (kind === "run" ? A.runNotYet : A.notYet) : A.notFound;
  if (error.status === 403) return kind === "run" ? A.runNotAllowed : kind === "skip" ? A.skipNotAllowed : A.unavailable;
  if (error.status === 400) return A.invalid;
  if (error.status === 409) return kind === "run" && body?.["code"] === "WORKSPACE_BUSY" ? A.busy : A.stale;
  if (error.status === 503 && kind === "run" && body?.["message"] === W.runUnavailable) return A.runUnavailable;
  return A.unavailable;
}

type Got = { value: unknown } | { refusal: RouteAnswer };
async function fromCode(context: RouteContext, kind: Kind, path: string, init: { method?: string; body?: unknown } = {}): Promise<Got> {
  try {
    return { value: await context.client.json<unknown>(context.session, path, init) };
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (error instanceof CodeError) return { refusal: setupRefusal(kind, error) };
    throw error;
  }
}

/** The project in the path, after Code's access check names the person's company now; or the route's refusal. */
async function scope(context: RouteContext): Promise<{ project: string; companyId: string } | { refusal: RouteAnswer }> {
  const project = context.params[0];
  if (project === undefined || !PROJECT_NAME.test(project)) return { refusal: A.notFound };
  let who: Awaited<ReturnType<typeof companyCaller>>;
  try {
    who = await companyCaller(context);
  } catch (error) {
    if (isCodeOutcomeUnknown(error)) return { refusal: { status: error.status, body: error.body } };
    if (error instanceof CodeError) return { refusal: A.unavailable };
    throw error;
  }
  return refused(who) ? { refusal: who } : { project, companyId: who.companyId };
}

const statusPath = (project: string) => `/v1/dev/client/projects/${encodeURIComponent(project)}/setup-status`;

/** What the project overview and the lists say about the project's setup: Code's REAL checklist, never a fixed word. Ready only for an approved setup whose check on a fresh machine is ready; a check going (the approved
 *  setup's, or a candidate's) is checking; an approved setup whose check failed or went stale says so; everything else (no setup yet, a proposal nobody used, a run that failed) is unchecked, which is "needs attention". */
export function setupStatusOf(checklist: Plain): { status: "unchecked" | "checking" | "ready" | "failed" | "outdated"; failedStep?: string } {
  const run = checklist["setupRun"] as Plain, check = run["check"] as Plain | undefined;
  if (run["approval"] === "approved" && check !== undefined) {
    if (check["status"] === "ready" && run["state"] === "done") return { status: "ready" };
    if (check["status"] === "checking") return { status: "checking" };
    if (check["status"] === "failed") return { status: "failed", ...(typeof check["failedStep"] === "string" ? { failedStep: check["failedStep"] } : {}) };
    if (check["status"] === "outdated") return { status: "outdated" };
    return { status: "unchecked" };
  }
  return run["approval"] === "checking" ? { status: "checking" } : { status: "unchecked" };
}
/** The project's setup as the overview, the project's detail and the lists show it, from Code's checklist read as the signed-in person. A read that fails or does not read is "unknown" (nothing is known: never "ready", and not "needs attention" either). An ended sign-in still reaches the handler. */
export async function projectSetupStatusOf(context: RouteContext, project: string): Promise<{ status: "unchecked" | "checking" | "ready" | "failed" | "outdated" | "unknown"; failedStep?: string }> {
  if (!PROJECT_NAME.test(project)) return { status: "unknown" };
  try {
    const checklist = checklistAnswer(await context.client.json<unknown>(context.session, statusPath(project)), project);
    return setupStatusOf(withEnvironmentFact(checklist, await readEnvironmentReady(context, project)));
  } catch (error) {
    // Only an ended sign-in goes on (the handler signs the person out); any other failure of this extra read (Code's refusal, an answer that does not read, a connection that failed) is "unchecked", never a failed page.
    if (error instanceof SignInEnded) throw error;
    return { status: "unknown" };
  }
}

const statusRoute: Route = {
  method: "GET", path: /^\/projects\/([^/]+)\/setup-status$/u,
  answer: async (context) => {
    const at = await scope(context);
    if ("refusal" in at) return at.refusal;
    const got = await fromCode(context, "checklist", statusPath(at.project));
    if ("refusal" in got) return got.refusal;
    let rebuilt: Plain;
    try { rebuilt = checklistAnswer(got.value, at.project); } catch (error) { if (error instanceof Unreadable) return A.unavailable; throw error; }
    // The company is Code's live access check's, never the browser's. A read that throws is "cannot tell" (null), which changes nothing.
    const connected = await agentAiConnected(context, at.companyId).catch(() => null);
    return { status: 200, body: withModelCallFact(withEnvironmentFact(rebuilt, await readEnvironmentReady(context, at.project)), connected) };
  },
};

const skipRoute: Route = {
  method: "PUT", path: /^\/projects\/([^/]+)\/setup-status\/skips$/u,
  answer: async (context) => {
    const at = await scope(context);
    if ("refusal" in at) return at.refusal;
    const given = skipBody(context.body);
    if (given === undefined) return A.invalid;
    const got = await fromCode(context, "skip", `${statusPath(at.project)}/skips`, { method: "PUT", body: given });
    if ("refusal" in got) return got.refusal;
    const v = got.value;
    if (!plain(v) || v["project"] !== at.project || v["row"] !== given.row || v["skipped"] !== given.skipped || !Array.isArray(v["skippedRows"]) || v["skippedRows"].length > SKIPPABLE.length
      || !v["skippedRows"].every((row) => oneOf(row, SKIPPABLE))) return A.unavailable;
    return { status: 200, body: { project: at.project, row: given.row, skipped: given.skipped, skippedRows: [...(v["skippedRows"] as string[])] } };
  },
};

export const SETUP_CHECKLIST_ROUTES: Route[] = [statusRoute, skipRoute];
