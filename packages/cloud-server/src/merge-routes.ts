// Owner DEC 254zzz94: the in-Rovara Merge button for a finished task, passed to Rovara Code as the signed-in person with their own token (the Rovara website's own sign-in client, which Code
// recognises as the web app: DEC 254zzz91).
//
//   GET  /v1/app/sessions/{id}/merge   -> Code GET  /v1/app/tasks/{taskId}/merge   { mayMerge, ready, message?, reason?, risk?, heads?, pullRequests }
//   POST /v1/app/sessions/{id}/merge   { requestId, expectedHeads?, risk? } -> Code POST /v1/app/tasks/{taskId}/merge   { status: "MERGED", pullRequests }
//   (DEC 254zzz104: the heads and risk level the person was shown go back with the press, so Code merges only what they saw.)
//   PR-SYNC-2: the readiness read also carries `branch`: the one status line of each open pull request about keeping it up to date, and whether "Update now" is offered (Code's fixed words, shown as they come); and
//   POST /v1/app/sessions/{id}/merge/update { expectedHeads } -> Code POST /v1/app/tasks/{taskId}/merge/update { status: "UPDATE_REQUESTED", pullRequests }: asks Rovara to bring the branch up to date at once. Code decides who may and what holds it.
//   G1204-168 (row 9): the readiness read also carries `draft`: why each open draft pull request is still a draft, in Code's words, the head the reason was read for, and whether "Mark ready for review" is offered (or why not); and
//   POST /v1/app/sessions/{id}/merge/ready { expectedHeads } -> Code POST /v1/app/tasks/{taskId}/merge/ready { status: "MARKED_READY", pullRequests }: takes the named draft pull requests out of draft. It never merges. Code decides who may.
//
// Rules:
//   - The task id is Cloud's own session record's, never the request's. A session this Cloud does not hold is "not found" and Code is not asked.
//   - Code decides everything: who may merge (owner, co-owner, project admin, company admin), the website-only rule, Rovara's checks, GitHub's mergeable state, one merge at a time and the
//     request id. Cloud adds no rule that could widen it. The press sends a request id (a UUID) and, optionally, the heads and risk level it was shown, each checked; any other field, a malformed body or a query is refused without asking Code.
//   - Code's answers are rebuilt field by field and checked (an answer that does not read is refused whole). Code's refusals are its own fixed words; they reach the app only as a bounded, single-line
//     sentence under Code's error code, and anything else reads as Cloud's fixed words. Code's unknown-route 404 (a Code without the route) reads "not available on this Rovara yet".
import { CodeError } from "./code-client.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

const REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const SESSION_PATH = /^\/sessions\/(ses_[0-9a-z]{20})\/merge$/u;
const UPDATE_PATH = /^\/sessions\/(ses_[0-9a-z]{20})\/merge\/update$/u;
const READY_PATH = /^\/sessions\/(ses_[0-9a-z]{20})\/merge\/ready$/u;
const REPOSITORY = /^[A-Za-z0-9._/-]{1,200}$/u;
const MAX_PULLS = 32;
const SHA = /^[a-f0-9]{40}$/u;
const RISKS = new Set(["low", "medium", "high"]);

/** The heads a person was shown: exactly repository, number and a 40-hex head each. Throws `Unreadable` for anything else. */
function headsOf(value: unknown): Array<{ repositoryId: string; number: number; headSha: string }> {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_PULLS) throw new Unreadable();
  return value.map((head: unknown) => {
    if (!plain(head) || Object.keys(head).length !== 3) throw new Unreadable();
    const { repositoryId, number } = pullOf({ repositoryId: head["repositoryId"], number: head["number"] }, false);
    const headSha = head["headSha"];
    if (typeof headSha !== "string" || !SHA.test(headSha)) throw new Unreadable();
    return { repositoryId, number, headSha };
  });
}

export const MERGE_WORDS = {
  sessionNotFound: "That session doesn't exist, or you can't see it.",
  invalid: "Send a request id and, if you were shown them, the heads and the risk level; nothing else.",
  invalidUpdate: "Send the heads you were shown, and nothing else.",
  invalidReady: "Send the heads you were shown, and nothing else.",
  notYet: "Merging from Rovara isn't available on this Rovara yet. Merge the pull request on GitHub.",
  updateNotYet: "Update now isn't available on this Rovara yet. Update the branch on GitHub.",
  readyNotYet: "Mark ready for review isn't available on this Rovara yet. Mark the pull request ready on GitHub.",
  unreadable: "Rovara answered Merge in an unexpected way. Reload this page.",
  /** An answer Cloud cannot read as Code's own refusal (a fault, a timeout): it does not say what GitHub did, so the words never say "nothing was merged". */
  failed: "We couldn't confirm the result yet; checking GitHub. Reload this page in a moment.",
} as const;

const answer = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
const plain = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
class Unreadable extends Error {}
const need = <T>(ok: boolean, value: T): T => { if (!ok) throw new Unreadable(); return value; };

/** One pull request as Code lists it: repository, number and (for the readiness read) a github.com link. */
function pullOf(value: unknown, withUrl: boolean): { repositoryId: string; number: number; url?: string } {
  need(plain(value), value);
  const pull = value as Record<string, unknown>;
  const repositoryId = need(typeof pull["repositoryId"] === "string" && REPOSITORY.test(pull["repositoryId"]), pull["repositoryId"]) as string;
  const number = need(typeof pull["number"] === "number" && Number.isSafeInteger(pull["number"]) && pull["number"] > 0, pull["number"]) as number;
  if (!withUrl) return { repositoryId, number };
  const raw = pull["url"];
  need(typeof raw === "string" && raw.length <= 2048, raw);
  let url: URL;
  try { url = new URL(raw as string); } catch { throw new Unreadable(); }
  need(url.protocol === "https:" && url.hostname === "github.com" && url.username === "" && url.password === "", raw);
  return { repositoryId, number, url: url.toString() };
}

function pullsOf(value: unknown, withUrl: boolean): Array<{ repositoryId: string; number: number; url?: string }> {
  if (!Array.isArray(value) || value.length > MAX_PULLS) throw new Unreadable();
  return value.map((pull) => pullOf(pull, withUrl));
}

/** PR-SYNC-2: one pull request's status line as Code words it (fixed words; a name from the repository is cleaned by Code), and whether "Update now" is offered beside it. */
export interface BranchLine { repositoryId: string; number: number; headSha?: string; kind: string; text: string; updateNow: boolean }

/**
 * The status lines of a readiness answer, rebuilt. They are advice for the page, not authority (Code decides what an Update now press does), so a line that does not read is left out, and a list that does not read is left out whole:
 * never a reason to refuse the readiness answer (a newer Code may say more than this Cloud reads).
 */
function branchLinesOf(value: unknown): BranchLine[] | undefined {
  if (!Array.isArray(value) || value.length > MAX_PULLS) return undefined;
  const lines: BranchLine[] = [];
  for (const entry of value) {
    if (!plain(entry)) continue;
    const { repositoryId, number, kind, text, updateNow, headSha } = entry;
    if (typeof repositoryId !== "string" || !REPOSITORY.test(repositoryId) || typeof number !== "number" || !Number.isSafeInteger(number) || number <= 0) continue;
    if (typeof kind !== "string" || !/^[a-z_]{1,40}$/u.test(kind) || typeof updateNow !== "boolean") continue;
    const words = sentence(text);
    if (words === undefined) continue;
    // The head the line was read for (a press names it); absent or not a head: the line is shown without one and the page says why it has no button.
    lines.push({ repositoryId, number, ...(typeof headSha === "string" && SHA.test(headSha) ? { headSha } : {}), kind, text: words, updateNow });
  }
  return lines;
}

/** G1204-168: why one open draft pull request is still a draft, as Code words it, the head that reason was read for, and whether "Mark ready for review" is offered beside it (or why not). */
export interface DraftLine { repositoryId: string; number: number; headSha: string; code: string; words: string; canMarkReady: boolean; whyNot?: string }

/**
 * The draft lines of a readiness answer, rebuilt. Like the status lines they are advice for the page (Code decides what a press does), so a line that does not read is left out, a list that does not read is left out whole,
 * and neither is ever a reason to refuse the readiness answer. A line needs the head it was read for: the press names it.
 */
function draftLinesOf(value: unknown): DraftLine[] | undefined {
  if (!Array.isArray(value) || value.length > MAX_PULLS) return undefined;
  const lines: DraftLine[] = [];
  for (const entry of value) {
    if (!plain(entry)) continue;
    const { repositoryId, number, headSha, code, words, canMarkReady, whyNot } = entry;
    if (typeof repositoryId !== "string" || !REPOSITORY.test(repositoryId) || typeof number !== "number" || !Number.isSafeInteger(number) || number <= 0) continue;
    if (typeof headSha !== "string" || !SHA.test(headSha) || typeof code !== "string" || !/^[a-z_]{1,60}$/u.test(code) || typeof canMarkReady !== "boolean") continue;
    const said = sentence(words);
    if (said === undefined) continue;
    const why = whyNot === undefined ? undefined : sentence(whyNot);
    lines.push({ repositoryId, number, headSha, code, words: said, canMarkReady, ...(why === undefined ? {} : { whyNot: why }) });
  }
  return lines;
}

/** Code's readiness answer, rebuilt: exactly mayMerge, ready, an optional sentence, the pull requests, and (PR-SYNC-2) the status lines. A press that may not happen is never `ready`. */
export function mergeReadinessAnswer(value: unknown): { mayMerge: boolean; ready: boolean; message?: string; reason?: "ci_unreadable"; risk?: string; heads?: Array<{ repositoryId: string; number: number; headSha: string }>; pullRequests: Array<{ repositoryId: string; number: number; url?: string }>; branch?: BranchLine[]; draft?: DraftLine[] } {
  need(plain(value), value);
  const f = value as Record<string, unknown>;
  const mayMerge = need(typeof f["mayMerge"] === "boolean", f["mayMerge"]) as boolean;
  const ready = need(typeof f["ready"] === "boolean" && (mayMerge || f["ready"] === false), f["ready"]) as boolean;
  const message = f["message"] === undefined ? undefined : need(sentence(f["message"]) !== undefined, f["message"]) as string;
  // MARK-READY: Code says `ci_unreadable` only for the refusal that a missing Checks permission explains; the page shows that help only then. A word this Cloud does not know is left out.
  const reason = f["reason"] === "ci_unreadable" ? "ci_unreadable" as const : undefined;
  // T2 (DECOUPLE plan 9.10): a risk word Cloud does not know (a newer Code adds a level) is left out, not a reason the readiness answer is refused whole. The press needs the risk the person saw
  // (Code's merge body requires it), so an answer without one is not offered in the app: the page falls back to the GitHub path (`pressBound`), which is "unknown shows no action". A risk that is not a word is still unreadable.
  const risk = f["risk"] === undefined ? undefined : need(typeof f["risk"] === "string" && f["risk"].length >= 1 && f["risk"].length <= 64, f["risk"]) as string;
  const knownRisk = risk !== undefined && RISKS.has(risk) ? risk : undefined;
  const heads = f["heads"] === undefined || (Array.isArray(f["heads"]) && f["heads"].length === 0) ? undefined : headsOf(f["heads"]);
  const branch = branchLinesOf(f["branch"]);
  const draft = draftLinesOf(f["draft"]);
  return { mayMerge, ready, ...(message === undefined ? {} : { message }), ...(reason === undefined ? {} : { reason }), ...(knownRisk === undefined ? {} : { risk: knownRisk }), ...(heads === undefined ? {} : { heads }), pullRequests: pullsOf(f["pullRequests"], true), ...(branch === undefined || branch.length === 0 ? {} : { branch }), ...(draft === undefined || draft.length === 0 ? {} : { draft }) };
}

/** Code's answer to "Mark ready for review", rebuilt. */
export function mergeReadyAnswer(value: unknown): { status: "MARKED_READY"; pullRequests: Array<{ repositoryId: string; number: number }> } {
  need(plain(value) && value["status"] === "MARKED_READY", value);
  return { status: "MARKED_READY", pullRequests: pullsOf((value as Record<string, unknown>)["pullRequests"], false) };
}

/** Code's answer to "Update now", rebuilt. */
export function mergeUpdateAnswer(value: unknown): { status: "UPDATE_REQUESTED"; pullRequests: Array<{ repositoryId: string; number: number }> } {
  need(plain(value) && value["status"] === "UPDATE_REQUESTED", value);
  return { status: "UPDATE_REQUESTED", pullRequests: pullsOf((value as Record<string, unknown>)["pullRequests"], false) };
}

/** Code's merged answer, rebuilt. */
export function mergeDoneAnswer(value: unknown): { status: "MERGED"; pullRequests: Array<{ repositoryId: string; number: number }> } {
  need(plain(value) && value["status"] === "MERGED", value);
  return { status: "MERGED", pullRequests: pullsOf((value as Record<string, unknown>)["pullRequests"], false) };
}

/** The longest sentence passed on; a longer one (a half merge naming many repositories) is cut, never dropped, so the person still reads what merged. */
const SENTENCE_MAX = 600;
/** A sentence of Code's own fixed words: one printable line, cut to SENTENCE_MAX. Anything with a control character or markup is not passed on. */
function sentence(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0 || [...value].some((ch) => ch.charCodeAt(0) < 0x20 || ch.charCodeAt(0) === 0x7f || ch === "<" || ch === ">")) return undefined;
  return value.length <= SENTENCE_MAX ? value : value.slice(0, SENTENCE_MAX - 1) + "…";
}

/** The error codes Code's merge route answers with, and the HTTP status each keeps. */
const CODE_REFUSALS: Record<string, number> = { MERGE_NOT_READY: 409, IDEMPOTENCY_CONFLICT: 409, FORBIDDEN: 403, TASK_NOT_FOUND: 404, CONFIG_INVALID: 400, RUNTIME_UNAVAILABLE: 503 };

/** "Update now" can start a paid step (the Retry of a conflict Rovara asked about), so Code's spending stops pass through in Code's own words (402), never as "checking GitHub". */
const UPDATE_REFUSALS: Record<string, number> = { ...CODE_REFUSALS, BUDGET_EXCEEDED: 402, ORG_BUDGET_EXCEEDED: 402, PROJECT_BUDGET_EXCEEDED: 402, AGENT_BUDGET_EXCEEDED: 402, MACHINE_TIME_EXCEEDED: 402 };

/** Code's refusal: its own fixed sentence under its own code for the codes this route answers with; Code's unknown-route 404 reads "not available yet"; anything else is Cloud's fixed words. */
export function mergeRefusal(error: CodeError, refusals: Record<string, number> = CODE_REFUSALS, notYet: string = MERGE_WORDS.notYet): RouteAnswer {
  const body = plain(error.body) && plain(error.body["error"]) ? error.body["error"] : undefined;
  const code = typeof body?.["code"] === "string" ? body["code"] : undefined;
  const message = sentence(body?.["message"]);
  if (error.status === 404 && code === "NOT_FOUND") return answer(501, "NOT_ON_CODE_YET", message === undefined || message === "route not found" ? notYet : message);
  if (code !== undefined && refusals[code] === error.status && message !== undefined) return answer(error.status, code, message);
  return answer(503, "MERGE_FAILED", MERGE_WORDS.failed);
}

async function forward(context: RouteContext, method: "GET" | "POST"): Promise<RouteAnswer> {
  if ([...context.query.keys()].length > 0) return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalid);
  let press: { requestId: string; expectedHeads?: Array<{ repositoryId: string; number: number; headSha: string }>; risk?: string } | undefined;
  if (method === "POST") {
    const body = context.body;
    if (!plain(body) || typeof body["requestId"] !== "string" || !REQUEST_ID.test(body["requestId"]) || Object.keys(body).some((key) => key !== "requestId" && key !== "expectedHeads" && key !== "risk")) return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalid);
    const risk = body["risk"];
    if (risk !== undefined && (typeof risk !== "string" || !RISKS.has(risk))) return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalid);
    let expectedHeads: Array<{ repositoryId: string; number: number; headSha: string }> | undefined;
    try { expectedHeads = body["expectedHeads"] === undefined ? undefined : headsOf(body["expectedHeads"]); } catch { return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalid); }
    press = { requestId: body["requestId"], ...(expectedHeads === undefined ? {} : { expectedHeads }), ...(typeof risk === "string" ? { risk } : {}) };
  }
  const record = await context.work.get(context.params[0]!);
  if (record === undefined) return answer(404, "SESSION_NOT_FOUND", MERGE_WORDS.sessionNotFound);
  const path = `/v1/app/tasks/${encodeURIComponent(record.taskId)}/merge`;
  let value: unknown;
  try {
    value = await context.client.json<unknown>(context.session, path, method === "GET" ? { method: "GET" } : { method: "POST", body: press });
  } catch (error) {
    if (error instanceof CodeError) return mergeRefusal(error);
    throw error;
  }
  try {
    const body = method === "GET" ? mergeReadinessAnswer(value) : mergeDoneAnswer(value);
    console.log(JSON.stringify({ event: "cloud.merge", action: method === "GET" ? "read" : "merged" }));
    return { status: 200, body };
  } catch (error) {
    if (error instanceof Unreadable) return answer(502, "INVALID_RESPONSE", MERGE_WORDS.unreadable);
    throw error;
  }
}

/** "Update now": the heads the person was shown, exactly; Code decides who may, and refuses a head that moved. */
async function forwardUpdate(context: RouteContext): Promise<RouteAnswer> {
  if ([...context.query.keys()].length > 0) return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalidUpdate);
  const body = context.body;
  if (!plain(body) || Object.keys(body).some((key) => key !== "expectedHeads")) return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalidUpdate);
  let expectedHeads: Array<{ repositoryId: string; number: number; headSha: string }>;
  try { expectedHeads = headsOf(body["expectedHeads"]); } catch { return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalidUpdate); }
  const record = await context.work.get(context.params[0]!);
  if (record === undefined) return answer(404, "SESSION_NOT_FOUND", MERGE_WORDS.sessionNotFound);
  let value: unknown;
  try {
    value = await context.client.json<unknown>(context.session, `/v1/app/tasks/${encodeURIComponent(record.taskId)}/merge/update`, { method: "POST", body: { expectedHeads } });
  } catch (error) {
    if (error instanceof CodeError) return mergeRefusal(error, UPDATE_REFUSALS, MERGE_WORDS.updateNotYet);
    throw error;
  }
  try {
    const result = mergeUpdateAnswer(value);
    console.log(JSON.stringify({ event: "cloud.merge", action: "update_requested" }));
    return { status: 200, body: result };
  } catch (error) {
    if (error instanceof Unreadable) return answer(502, "INVALID_RESPONSE", MERGE_WORDS.unreadable);
    throw error;
  }
}

/** "Mark ready for review": the heads the person was shown, exactly; Code decides who may, and refuses a head that moved or a draft it did not offer. It never merges. */
async function forwardReady(context: RouteContext): Promise<RouteAnswer> {
  if ([...context.query.keys()].length > 0) return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalidReady);
  const body = context.body;
  if (!plain(body) || Object.keys(body).some((key) => key !== "expectedHeads")) return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalidReady);
  let expectedHeads: Array<{ repositoryId: string; number: number; headSha: string }>;
  try { expectedHeads = headsOf(body["expectedHeads"]); } catch { return answer(400, "CONFIG_INVALID", MERGE_WORDS.invalidReady); }
  const record = await context.work.get(context.params[0]!);
  if (record === undefined) return answer(404, "SESSION_NOT_FOUND", MERGE_WORDS.sessionNotFound);
  let value: unknown;
  try {
    value = await context.client.json<unknown>(context.session, `/v1/app/tasks/${encodeURIComponent(record.taskId)}/merge/ready`, { method: "POST", body: { expectedHeads } });
  } catch (error) {
    if (error instanceof CodeError) return mergeRefusal(error, CODE_REFUSALS, MERGE_WORDS.readyNotYet);
    throw error;
  }
  try {
    const result = mergeReadyAnswer(value);
    console.log(JSON.stringify({ event: "cloud.merge", action: "marked_ready" }));
    return { status: 200, body: result };
  } catch (error) {
    if (error instanceof Unreadable) return answer(502, "INVALID_RESPONSE", MERGE_WORDS.unreadable);
    throw error;
  }
}

export const MERGE_ROUTES: Route[] = [
  { method: "GET", path: SESSION_PATH, answer: async (context) => forward(context, "GET") },
  { method: "POST", path: SESSION_PATH, answer: async (context) => forward(context, "POST") },
  { method: "POST", path: UPDATE_PATH, answer: async (context) => forwardUpdate(context) },
  { method: "POST", path: READY_PATH, answer: async (context) => forwardReady(context) },
];
