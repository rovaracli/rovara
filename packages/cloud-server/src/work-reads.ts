import { ENGINE_WORD, engineText } from "./engine-text.js";
import { parseTaskMoneyV1 } from "./task-money.js";
import { DeveloperTaskViewSchema, QUEUED_PLAIN, queuedLine } from "@agentx/contracts/web";
// The Work page's reads (the split inbox, DEC 223): the person's tasks and, for the one task they select, its plan, proof index, events and plan comments.
// List detail comes from Code's list; a running row without a run uses Code's existing task reader as the signed-in person. Selected-task reads each use their matching Code reader,
// kept to the fields the page draws. Code decides who may read a task; required-read refusals reach the app as Code worded them, while an optional run-read refusal omits progress. Nothing here
// writes, and nothing is invented: a field Code did not send is left out.
import { CodeError } from "./code-client.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";
import { TASK_READ_CONCURRENCY, cachedTaskList, mapLimit } from "./task-list-cache.js";

/** Code's task view, version 2. */
const TASK_VIEW = { "x-agentx-task-view": "2" };
/** How many tasks the list answers, and how many events or comments one task answers. A bound on every read. */
export const WORK_TASKS_MAX = 100;
/** Code's own most events per read (DEVELOPER_EVENTS_MAX in packages/contracts/src/developer-tasks.ts; Code answers 400 to a larger limit). Code's events
 * read has no cursor, so this is the newest page Code gives; tests pin it to the contract's value (cloud-server takes no dependency on contracts). */
export const EVENTS_MAX = 50;
const TEXT_MAX = 2000;
/** The most per-requirement results the proof index passes on (the count itself is always Code's `total`). */
export const PROOF_REQUIREMENTS_MAX = 200;

/**
 * Code API 1.24: the evidence index's `requirements` ({ total, proven, results }), counted by Code from the same table as the pull request description. Passed on as Code sent it, never recounted here. Read loosely: an
 * unknown member is dropped, a malformed result row is left out, and a count that is not two whole numbers with proven no more than total is left out whole (an older Code sends none, and the page then says what it said before).
 */
function proofRequirements(value: unknown): { requirements?: { total: number; proven: number; results: Array<Record<string, string>> } } {
  if (!isRecord(value)) return {};
  const total = num(value["total"]), proven = num(value["proven"]);
  if (total === undefined || proven === undefined || !Number.isInteger(total) || !Number.isInteger(proven) || proven < 0 || proven > total) return {};
  const results = list(value["results"], PROOF_REQUIREMENTS_MAX).filter(isRecord).flatMap((row) => {
    const id = text(row["id"], 40), result = text(row["result"], 40), basis = text(row["basis"], 40);
    return id === undefined || result === undefined ? [] : [{ id, result, ...(basis === undefined ? {} : { basis }) }];
  });
  return { requirements: { total, proven, results } };
}

/** What Code 1.36's checks read (`GET /v1/dev/tasks/{t}/checks`) says about a check that gave no verdict on the change: why it could not run (Code's words after "couldn't run: "), or that it was already failing. */
interface CheckWhy { couldntRun?: string; alreadyFailing?: true }
const COULDNT_RUN_PREFIX = /^couldn['\u2019]t run:\s*/iu;
/**
 * Best effort and read-only: a Code that does not serve the read (older, not served yet, or the person may not see the checks) leaves the proof index as it was. Keyed by the check's label, which is how both reads name a check.
 * A row whose state is `unverified` is "couldn't run" (its `reason` is Code's sentence "couldn't run: <why>", shown without the prefix); `known_failing` is "already failing before this change". No other row is touched.
 */
async function checkReasons(client: RouteContext["client"], session: RouteContext["session"], taskId: string): Promise<{ reasons: Map<string, CheckWhy>; gates: ReviewGate[] }> {
  const found = new Map<string, CheckWhy>();
  let answer: unknown;
  try { answer = await client.json<unknown>(session, `/v1/dev/tasks/${encodeURIComponent(taskId)}/checks`); } catch { return { reasons: found, gates: [] }; }
  const checks = isRecord(answer) && isRecord(answer["checks"]) ? answer["checks"] : undefined;
  for (const row of list(checks?.["rows"], 200).filter(isRecord)) {
    const label = text(row["label"], 300)?.trim(), state = text(row["state"], 40), reason = text(row["reason"], 200)?.replace(COULDNT_RUN_PREFIX, "").trim();
    if (label === undefined || label === "" || found.has(label)) continue;
    if (state === "unverified") found.set(label, { couldntRun: reason === undefined || reason === "" ? "no reason was recorded" : reason });
    else if (state === "known_failing") found.set(label, { alreadyFailing: true });
  }
  return { reasons: found, gates: reviewGatesOf(checks?.["reviews"]) };
}

/** A review that cannot block (Code's "no silent weak gate", the review row's `gate`): which review, the model, the rating, and Code's sentence (what to change), as sent. */
export interface ReviewGate { role: "code" | "security"; model: string; rating: string; line: string }
function reviewGatesOf(reviews: unknown): ReviewGate[] {
  return list(reviews, 4).filter(isRecord).flatMap((row) => {
    const gate = row["gate"], role = row["role"];
    if ((role !== "code" && role !== "security") || !isRecord(gate)) return [];
    const model = text(gate["model"], 120), rating = text(gate["rating"], 20), line = text(gate["line"], 300);
    return model === undefined || rating === undefined || line === undefined ? [] : [{ role, model, rating, line }];
  });
}

/** How many failing tests the proof index passes on (Code's own limit, TE-A6). The rest are counted, never dropped silently. */
export const PROOF_FAILURES_MAX = 10;
/** How many of the person's newest sessions the list matches to tasks (a bound on the store read, like Home's). */
const SESSIONS_LOOKED_AT = 200;
/** How many involved tasks one read asks Code for (Code's own page bound is 50). The first page only: the list says nothing about more. */
const INVOLVED_PAGE = 50;
/** Code's answers for "not deployed yet" (an older Code has no involved list, or does not know the query): the page shows nothing extra and no error. */
const INVOLVED_NOT_YET: ReadonlySet<number> = new Set([400, 404, 501]);
const TASK_ID = "([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})";

/** Code's list page (DEVELOPER_TASK_LIST_MAX). The Work page reads ONE page per request and passes Code's cursor on as `next` for "Show more": following it here made every Work read wait for a second slow page (about 20 s on beta, 2026-12-04). */
export const LIST_PAGE = 50;
/** The longest cursor Cloud passes to Code or back to the app. */
const CURSOR_MAX = 2_000;
/** A closed or cancelled task needs no stage: the list says what it is from its status alone. */
const NO_DETAIL: ReadonlySet<string> = new Set(["CLOSED", "CANCELLED"]);
/**
 * The fields `GET /v1/dev/tasks?detail=1` adds to a row (Code #1045, contracts DeveloperTaskListDetailSchema). `view` and `startedFrom` count too: a list asked for without cost (`money=0`, U1) has no `costUsd` or `runLimitUsd`, and a
 * page of tasks with no workflow or pull request would otherwise read as a Code that serves no detail (every open row "unread").
 */
const DETAIL_FIELDS = ["workflow", "pullRequests", "costUsd", "runLimitUsd", "money", "view", "startedFrom"] as const;
/** Code's pull request states on a list row (the workflow's own, upper case) in the task view's words (lower case), which the app reads. UNKNOWN says nothing. */
const PULL_STATE: Readonly<Record<string, string>> = Object.freeze({ OPEN: "open", CLOSED: "closed", MERGED: "merged" });

/**
 * One row of Code's detailed list as Code's task view would say the same parts: the pull requests in the view's words, the cost as `spent.usd`, the limit as `runLimit.limitUsd`.
 * The rest of the row is passed on as it is, Code #1057's `round` (Understand's current round) and `outcome` (the workflow's) included; `workTask` checks them.
 */
export function detailedRow(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const { costUsd, runLimitUsd, pullRequests, ...rest } = raw;
  return {
    ...rest,
    ...(Array.isArray(pullRequests) ? { pullRequests: pullRequests.filter(isRecord).map((pull) => { const { state, ...other } = pull; return { ...other, ...(typeof state === "string" && PULL_STATE[state] !== undefined ? { state: PULL_STATE[state] } : {}) }; }) } : {}),
    ...(num(costUsd) === undefined ? {} : { spent: { usd: costUsd } }),
    ...(num(runLimitUsd) === undefined ? {} : { runLimit: { limitUsd: runLimitUsd } }),
  };
}

/**
 * The person's own tasks, newest first, from Code's detailed list (`GET /v1/dev/tasks?detail=1`, Code #1045): each row with its workflow stage, pull requests, cost and run limit,
 * so no task is read one by one. Up to `pages` pages of `only.limit` rows (LIST_PAGE when it is not given; every caller asks for one), starting after `cursor` when it is given; `next` is Code's cursor when it says there are more.
 * `served` is false when no row carries any detail at all (a Code without the detail list answers its plain rows). Each page read is shared per person for a few seconds, or for `ttlMs` when the caller asks for longer (Home, Live and the overview: task-list-cache.ts).
 */
export async function detailedTasks(client: RouteContext["client"], session: RouteContext["session"], pages: number, max: number, from?: string, ttlMs?: number, only: { project?: string; money?: boolean; limit?: number } = {}): Promise<{ rows: unknown[]; served: boolean; next?: string }> {
  const rows: unknown[] = [];
  let cursor = from;
  let next: string | undefined;
  for (let page = 0; page < pages && rows.length < max; page += 1) {
    // U1 (the front door). `project` is Code's own list filter: a project page asks for that project's tasks alone, so Code reads the detail of those rows and no others. `money: false` is Code's `money=0`: the rows come without their
    // cost and limit, which Code reads from the whole cost ledger for every row (about 3,500 table reads and 16 MB for one page of 50 on beta, 12-13), and which Today and the Work list never draw.
    const query = new URLSearchParams({ detail: "1", limit: String(only.limit ?? LIST_PAGE), ...(only.project === undefined ? {} : { project: only.project }), ...(only.money === false ? { money: "0" } : {}), ...(cursor === undefined ? {} : { cursor }) });
    const path = `/v1/dev/tasks?${query.toString()}`;
    const answer = await cachedTaskList(client, session, path, () => client.json<{ tasks?: unknown[]; nextCursor?: unknown }>(session, path, { headers: TASK_VIEW }), ttlMs);
    rows.push(...list(answer.tasks, max - rows.length));
    cursor = typeof answer.nextCursor === "string" && answer.nextCursor !== "" && answer.nextCursor.length <= CURSOR_MAX ? answer.nextCursor : undefined;
    next = cursor;
    if (cursor === undefined) break;
  }
  return { rows: rows.map(detailedRow), served: rows.some((row) => isRecord(row) && DETAIL_FIELDS.some((field) => row[field] !== undefined)), ...(next === undefined ? {} : { next }) };
}

const ok = (body: unknown): RouteAnswer => ({ status: 200, body });
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, max = TEXT_MAX): string | undefined => (typeof value === "string" ? value.slice(0, max) : undefined);
const num = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : undefined);
const bool = (value: unknown): boolean | undefined => (typeof value === "boolean" ? value : undefined);
/** An object holding only the entries whose value is defined. */
const some = (entries: Record<string, unknown>): Record<string, unknown> => Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined));
const list = (value: unknown, max: number): unknown[] => (Array.isArray(value) ? value.slice(0, max) : []);

/** Code's question ids (q1 to q3) and option ids (a to d), as the answers route takes them (answers.ts). */
const QUESTION_ID = /^q[1-3]$/u, OPTION_ID = /^[a-d]$/u;
/** Code's workflow outcomes (WorkflowSnapshotShapeSchema's `outcome`); any other word is left out. */
const OUTCOMES: ReadonlySet<string> = new Set(["PASSED", "SKIPPED", "CHANGES_REQUESTED", "REJECTED", "MERGED", "CLOSED", "ANSWERED"]);

/**
 * Understand's current round on a detailed list row (Code #1057, DeveloperTaskListRoundSchema): `{ round, questions: [{ id, text, options?, recommended?, answered }] }`, one to three questions.
 * Code gives it only to someone its own task read would show the task. Anything not in that shape is no round at all (never part of one): the page then sends the person to the task's own page.
 */
export function roundOf(raw: unknown): Record<string, unknown> | undefined {
  if (!isRecord(raw)) return undefined;
  const round = num(raw["round"]);
  if (round === undefined || !Number.isInteger(round) || round < 1 || round > 1_000_000 || !Array.isArray(raw["questions"])) return undefined;
  const sent = raw["questions"] as unknown[];
  if (sent.length < 1 || sent.length > 3) return undefined;
  const questions: Array<Record<string, unknown>> = [];
  for (const question of sent) {
    if (!isRecord(question)) return undefined;
    const id = question["id"], words = question["text"], answered = question["answered"], options = question["options"], recommended = question["recommended"];
    if (typeof id !== "string" || !QUESTION_ID.test(id) || typeof words !== "string" || words.length < 1 || words.length > 300 || typeof answered !== "boolean") return undefined;
    let kept: Array<{ id: string; label: string }> | undefined;
    if (options !== undefined) {
      if (!Array.isArray(options) || options.length < 2 || options.length > 4) return undefined;
      kept = [];
      for (const option of options as unknown[]) {
        if (!isRecord(option) || typeof option["id"] !== "string" || !OPTION_ID.test(option["id"]) || typeof option["label"] !== "string" || option["label"].length < 1 || option["label"].length > 80) return undefined;
        kept.push({ id: option["id"], label: option["label"] });
      }
    }
    if (recommended !== undefined && (typeof recommended !== "string" || kept === undefined || !kept.some((option) => option.id === recommended))) return undefined;
    questions.push(some({ id, text: words, options: kept, recommended, answered }));
  }
  if (new Set(questions.map((question) => question["id"])).size !== questions.length) return undefined;
  return { round, questions };
}

/** The most tasks one queue block names (Code's `PLACE_HOLDERS_MAX`). */
const QUEUE_HOLDERS_MAX = 20;
const SESSION_ID = /^ses_[0-9a-z]{20}$/u;
type QueueHolder = { taskId: string; sessionId?: string; title: string; needsPerson: boolean };

/**
 * The block of a task that waits for a place. Code's list row carries `queue` as `{ position, reason, words, holders }`; its task read carries `queue` as `{ position, words, aheadOf, holding }` with the cause and the holders as the
 * top-level `queueReason` and `queueHolders`. Read only for a whole-number place in line from 1; `reason` only when it has the shape of Code's cause words (a cause Code adds later is passed on), `words` as sent (plain text, capped),
 * and each holder only with its id, a title and whether it waits on a person. A Code that sends no cause or holders (an older one) leaves them out, and the readers below fall back on the words or the status line.
 */
function queueBlockOf(raw: Record<string, unknown>): { position: number; reason?: string; words?: string; holders: QueueHolder[] } | undefined {
  const queue = isRecord(raw["queue"]) ? raw["queue"] : undefined;
  const position = queue?.["position"];
  if (queue === undefined || typeof position !== "number" || !Number.isInteger(position) || position < 1) return undefined;
  const cause = queue["reason"] ?? raw["queueReason"];
  const reason = typeof cause === "string" && ENGINE_WORD.test(cause) ? cause : undefined;
  const served = list(queue["holders"] ?? raw["queueHolders"] ?? queue["holding"], QUEUE_HOLDERS_MAX).filter(isRecord);
  const holders = served.flatMap((holder): QueueHolder[] => {
    const taskId = text(holder["taskId"], 100), title = text(holder["title"], 320), sessionId = text(holder["sessionId"], 100);
    // The link is only ever to a session id of the shape Code gives a task (`ses_` and 20 hex digits); anything else leaves the holder without a link.
    return taskId === undefined || taskId === "" || title === undefined || typeof holder["needsPerson"] !== "boolean" ? [] : [{ taskId, ...(sessionId !== undefined && SESSION_ID.test(sessionId) ? { sessionId } : {}), title, needsPerson: holder["needsPerson"] }];
  });
  const words = engineText(queue["words"], 200);
  return { position, ...(reason === undefined ? {} : { reason }), ...(words === undefined ? {} : { words }), holders };
}

/** The place in line a row carries (its `queue.position`), for ordering the waiting tasks; absent on every other row. */
function queuePositionOf(raw: Record<string, unknown>): number | undefined {
  return queueBlockOf(raw)?.position;
}

/**
 * What the list says of a task that waits in its person's line: Code's own sentence (`queue.words`, as sent: the place in line, why, and what to do) when the row carries it, else the place in line in Cloud's words (a block with no sentence), else the
 * reason Code's status line gives (an older Code, whose list row carries no block). Only a task Code says is queued reads so; every other row has none.
 */
function queueLineOf(raw: Record<string, unknown>): string | undefined {
  const block = queueBlockOf(raw);
  if (block !== undefined) return block.words ?? queuedLine(block.position);
  const view = isRecord(raw["statusView"]) ? raw["statusView"] : undefined;
  if (view?.["state"] !== "queued") return undefined;
  const reason = text(view["reason"], 200);
  return reason === undefined || reason.trim() === "" ? QUEUED_PLAIN : "Queued: " + reason;
}

/** What the row says when the limit was lowered while the task waited, for a reader who may not see the task's money. */
const LIMIT_LOWERED_PLAIN = "Limit lowered while it waited";
/**
 * Code's short card line for a task that started from the line under a limit lowered while it waited ("Limit lowered to $X while it waited"), shown as Code sent it (plain text, capped). Code sends it with the amount only to a reader who
 * may see the task's money (the row's `money` is then present), and without one to everyone else; a line that still names an amount on a row with no `money` reads as the plain line, never the amount.
 */
function loweredWordsOf(raw: Record<string, unknown>, mayShowMoney: boolean): string | undefined {
  const lowered = isRecord(raw["limitLoweredWhileQueued"]) ? raw["limitLoweredWhileQueued"] : undefined;
  const words = lowered === undefined ? undefined : engineText(lowered["cardWords"], 200);
  if (words === undefined) return undefined;
  return !mayShowMoney && /[$\d]/u.test(words) ? LIMIT_LOWERED_PLAIN : words;
}

/** One task as the list draws it: the workflow's stage and state, the pull requests, what it has cost and its limit, and (Code #1057) Understand's current round and the workflow's outcome. */
export function workTask(raw: unknown): Record<string, unknown> | undefined {
  if (!isRecord(raw) || typeof raw["taskId"] !== "string" || typeof raw["title"] !== "string" || typeof raw["project"] !== "string") return undefined;
  const workflow = isRecord(raw["workflow"]) ? raw["workflow"] : undefined;
  const runResult = DeveloperTaskViewSchema.shape.run.safeParse(raw["run"]);
  const spent = isRecord(raw["spent"]) ? raw["spent"] : undefined, limit = isRecord(raw["runLimit"]) ? raw["runLimit"] : undefined;
  return some({
    // ONE-PLAN 1210: Code's task view for the row (its status word, headline and action for this person), passed on as sent; the app reads it tolerantly and works out none of its own.
    view: isRecord(raw["view"]) ? raw["view"] : undefined,
    taskId: raw["taskId"], title: raw["title"].slice(0, 300), project: raw["project"].slice(0, 200), status: text(raw["status"], 40), shared: raw["shared"] === true ? true : undefined,
    workflow: workflow === undefined ? undefined : some({
      stage: text(workflow["stage"], 40), state: text(workflow["state"], 40), revision: num(workflow["revision"]), path: text(workflow["path"], 40), outcome: text(workflow["outcome"], 40), blockReason: text(workflow["blockReason"], 500),
      // K0b: the round of Understand's questions (Code's workflow.intent.rounds), so an answer names the round it answers.
      round: isRecord(workflow["intent"]) ? num(workflow["intent"]["rounds"]) : undefined,
      // PLAN-CARD-ABSENT: whether a plan document exists, when the answer lists the workflow's artifacts (a list summary does not): "no plan yet" is then known, not guessed from the stage.
      planWritten: Array.isArray(workflow["artifacts"]) ? list(workflow["artifacts"], 200).filter(isRecord).some((artifact) => artifact["type"] === "plan") : undefined,
      // A summary omits the definition and program, so it cannot prove the built-in order either. Reuse the no-completion marker for any unconfirmed order.
      programmed: workflow["program"] !== undefined || workflow["definitionId"] !== "agentx-task-to-pr" ? true : undefined,
    }),
    startupReason: DeveloperTaskViewSchema.shape.startupReason.safeParse(raw["startupReason"]).data,
    queueLine: queueLineOf(raw),
    queuePosition: queuePositionOf(raw),
    queueReason: queueBlockOf(raw)?.reason,
    queueHolders: ((holders) => (holders === undefined || holders.length === 0 ? undefined : holders))(queueBlockOf(raw)?.holders),
    startedFrom: engineText(raw["startedFrom"], 40),
    limitLoweredWords: loweredWordsOf(raw, parseTaskMoneyV1(raw["money"])?.taskId === raw["taskId"]),
    // Served pull request tracking that says a check is failing on an open pull request: the page does not count Checks and review as finished.
    failedChecks: list(raw["mergeTracking"], 32).filter(isRecord).some((tracked) => tracked["state"] === "open" && (tracked["ci"] === "failing" || (Array.isArray(tracked["failingChecks"]) && tracked["failingChecks"].length > 0))) ? true : undefined,
    operations: raw["operations"],
    failure: raw["failure"],
    pullRequests: list(raw["pullRequests"], 10).filter(isRecord).map((pull) => some({ repository: text(pull["repository"], 200), number: num(pull["number"]), url: text(pull["url"], 500), state: text(pull["state"], 40) })),
    money: ((money) => money?.taskId === raw["taskId"] ? money : undefined)(parseTaskMoneyV1(raw["money"])),
    spent: spent === undefined ? undefined : some({ usd: num(spent["usd"]) }),
    runLimit: limit === undefined ? undefined : some({ limitUsd: num(limit["limitUsd"]) }),
    createdAt: text(raw["createdAt"], 40), updatedAt: text(raw["updatedAt"], 40),
    round: roundOf(raw["round"]),
    outcome: typeof raw["outcome"] === "string" && OUTCOMES.has(raw["outcome"]) ? raw["outcome"] : undefined,
    run: runResult.success ? runResult.data : undefined,
  });
}

/** A running task's existing task reader is the source for its verified run; never infer it from list status or event prose. */
async function runningTaskRun(client: RouteContext["client"], session: RouteContext["session"], taskId: string): Promise<unknown> {
  if (!new RegExp(`^${TASK_ID}$`, "u").test(taskId)) return undefined;
  try {
    const answer = await client.json<{ task?: unknown }>(session, `/v1/dev/tasks/${encodeURIComponent(taskId)}?events=0`, { headers: TASK_VIEW });
    if (!isRecord(answer.task) || answer.task["taskId"] !== taskId || answer.task["status"] !== "RUNNING") return undefined;
    const run = DeveloperTaskViewSchema.shape.run.safeParse(answer.task["run"]);
    return run.success ? run.data : undefined;
  } catch {
    // The list remains useful when a task read is refused or unavailable; no progress is shown without this fresh, task-bound answer.
    return undefined;
  }
}

/** Code's claim ids ("1", "1.1", "2.3.1") and decision/option ids, as its plan contract has them (workflow-plan-document.ts); anything else is left out. */
const PLAN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$/u;
const planId = (value: unknown): string | undefined => (typeof value === "string" && PLAN_ID.test(value) ? value : undefined);
const PLAN_CLAIMS_SHOWN = 50;

/**
 * One top-level claim of Code's plan as a requirement: its sub-claims are its criteria (a claim with none is its own one criterion). A claim's text is the criterion's "then"; Code
 * has no "when". `under` maps every claim id in it (the deeper ones Code allows too) to the criterion the screen shows it beside: itself, the sub-claim it is under, or, for the
 * top-level claim, its first criterion.
 */
function requirementOf(claim: Record<string, unknown>): { requirement: Record<string, unknown>; under: Array<[string, string]> } | undefined {
  const id = planId(claim["id"]), title = text(claim["text"], 300);
  if (id === undefined || title === undefined) return undefined;
  const under: Array<[string, string]> = [];
  const descendants = (node: Record<string, unknown>, criterion: string, depth: number): void => {
    if (depth > 3) return;
    for (const child of list(node["children"], PLAN_CLAIMS_SHOWN).filter(isRecord)) {
      const childId = planId(child["id"]);
      if (childId !== undefined) under.push([childId, criterion]);
      descendants(child, criterion, depth + 1);
    }
  };
  const children = list(claim["children"], PLAN_CLAIMS_SHOWN).filter(isRecord).flatMap((child) => {
    const childId = planId(child["id"]), then = text(child["text"], 300);
    if (childId === undefined || then === undefined) return [];
    under.push([childId, childId]);
    descendants(child, childId, 3);
    return [{ id: childId, when: "", then, taskIds: [] }];
  });
  const criteria = children.length > 0 ? children : [{ id, when: "", then: title, taskIds: [] }];
  under.push([id, criteria[0]!.id]);
  return { requirement: { id, title, criteria }, under };
}

/** A short list of plain lines (a plan's files or risks), or nothing when there are none. */
function lines(value: unknown, max: number, each: number): string[] | undefined {
  const found = list(value, max).flatMap((item) => { const words = text(item, each)?.trim(); return words === undefined || words === "" ? [] : [words]; });
  return found.length === 0 ? undefined : found;
}
const CITED_SHOWN = 30;
/** The code the claims cite as "path:start-end", once each, depth first (the cited text itself is not sent: only where to look). */
function citedCode(claims: unknown, found: string[] = []): string[] | undefined {
  for (const claim of list(claims, PLAN_CLAIMS_SHOWN).filter(isRecord)) {
    for (const item of list(claim["evidence"], 3).filter(isRecord)) {
      const path = item["kind"] === "code" ? text(item["path"], 300) : undefined, start = num(item["startLine"]), end = num(item["endLine"]);
      if (path === undefined || start === undefined) continue;
      const place = path + ":" + String(start) + (end !== undefined && end !== start ? "-" + String(end) : "");
      if (!found.includes(place) && found.length < CITED_SHOWN) found.push(place);
    }
    citedCode(claim["children"], found);
  }
  return found.length === 0 ? undefined : found;
}


const DESIGN_SHOWN = { changes: 20, interfaces: 12, alternatives: 4, risks: 12, covers: 40 } as const;
/** The words of one design row, or nothing when it has none. */
const designWords = (row: Record<string, unknown>, key: string, max: number): string | undefined => { const words = text(row[key], max)?.trim(); return words === undefined || words === "" ? undefined : words; };
/**
 * The design a design document carries (Code API 1.26, `content.design`: approach, changes, interfaces, alternatives, risks, covers), kept leniently: a row without its main words is left out, a member
 * that is not the shape is left out, and a design with neither an approach nor a change is no design (never an error). Paths are passed as Code sent them; the page shows them repository-relative.
 * A cover is `{ requirementId, how }` (a bare id is read too).
 */
export function workDesign(value: unknown): Record<string, unknown> | undefined {
  if (!isRecord(value)) return undefined;
  const rows = (member: unknown, max: number, main: string, second: string, secondMax: number): Array<Record<string, unknown>> | undefined => {
    const found = list(member, max).filter(isRecord).flatMap((row) => { const first = designWords(row, main, 300); return first === undefined ? [] : [some({ [main]: first, [second]: designWords(row, second, secondMax) })]; });
    return found.length === 0 ? undefined : found;
  };
  const changes = list(value["changes"], DESIGN_SHOWN.changes).filter(isRecord).flatMap((row) => { const area = designWords(row, "area", 300), change = designWords(row, "change", 600); return area === undefined || change === undefined ? [] : [some({ area, change, why: designWords(row, "why", 600) })]; });
  const approach = designWords(value, "approach", 1500);
  if (approach === undefined && changes.length === 0) return undefined;
  const covers = list(value["covers"], DESIGN_SHOWN.covers).flatMap((entry) => {
    const id = planId(typeof entry === "string" ? entry : isRecord(entry) ? entry["requirementId"] : undefined);
    return id === undefined ? [] : [some({ requirementId: id, how: isRecord(entry) ? designWords(entry, "how", 400) : undefined })];
  });
  return some({
    approach, changes, covers,
    interfaces: rows(value["interfaces"], DESIGN_SHOWN.interfaces, "what", "change", 600),
    alternatives: rows(value["alternatives"], DESIGN_SHOWN.alternatives, "option", "whyNot", 600),
    risks: rows(value["risks"], DESIGN_SHOWN.risks, "risk", "mitigation", 600),
  });
}

const CHECKS_SHOWN = 20, STEPS_SHOWN = 8;
/**
 * The checks the plan says it will run, as Code's plan summary words them (`summary.checks`: what each does, which claims it proves, what it should do on the unchanged code). A claim is named "claim 2";
 * anything else it proves ("Not changing 1") is kept as the words Code used. Only text is passed on, never a command's arguments or folder.
 */
function plannedChecks(value: unknown): Array<Record<string, unknown>> | undefined {
  const found = list(value, CHECKS_SHOWN).filter(isRecord).flatMap((check) => {
    const label = text(check["label"], 300);
    if (label === undefined) return [];
    const proves = list(check["proves"], 20).flatMap((item) => { const words = text(item, 80); return words === undefined ? [] : [words]; });
    const claims = proves.flatMap((words) => { const id = /^claim (.+)$/u.exec(words)?.[1]; return id !== undefined && planId(id) !== undefined ? [id] : []; });
    return [some({
      id: text(check["checkId"], 80), label, does: builtinWords(check), direction: text(check["direction"], 200), builtin: bool(check["builtin"]),
      claims: claims.length === 0 ? undefined : claims, other: ((rest) => (rest.length === 0 ? undefined : rest))(proves.filter((words) => !/^claim (.+)$/u.test(words))),
    })];
  });
  return found.length === 0 ? undefined : found;
}
/** What a check does, in Code's words; a built-in file check (Code wrote its script) says only that it checks the file, never the script. */
function builtinWords(check: Record<string, unknown>): string | undefined {
  return check["builtin"] === true ? text(check["does"], 200)?.replace(/\bsh -c\b.*$/su, "").trim() || undefined : text(check["does"], 200);
}
/** The plan's ordered work breakdown, one title and short description each. */
function plannedSteps(value: unknown): Array<Record<string, unknown>> | undefined {
  if (!isRecord(value)) return undefined;
  const found = list(value["items"], STEPS_SHOWN).filter(isRecord).flatMap((item) => { const title = text(item["title"], 120); return title === undefined ? [] : [some({ title, description: text(item["description"], 400) })]; });
  return found.length === 0 ? undefined : found;
}
/**
 * The plan as the spec screen draws it, from Code's answer to `GET /v1/dev/tasks/{t}/plan` (PLANFULLDOC, `aws/task-plan-document.ts`): `{ plan: { taskId, document, version, sha256, approved,
 * current, versions, content, summary } }`. The headline is the plan's title; the checks are the summary's check labels; the requirements are the plan's claims (sub-claims as criteria); the
 * questions are the plan's decisions with their options and Code's recommended one. Code's plan names no estimate, run limit or task status, so none is shown. A field Code did not send is left out.
 */
export function workPlan(raw: unknown): Record<string, unknown> {
  const plan = isRecord(raw) && isRecord(raw["plan"]) ? raw["plan"] : {};
  const content = isRecord(plan["content"]) ? plan["content"] : undefined;
  const read = content === undefined ? undefined : list(content["claims"], PLAN_CLAIMS_SHOWN).filter(isRecord).flatMap((claim) => { const one = requirementOf(claim); return one === undefined ? [] : [one]; });
  const requirements = read?.map((one) => one.requirement);
  // A decision may name any claim (a parent, or one deeper than a criterion); the screen asks it beside the criterion that claim is shown under.
  const criterionOf = new Map<string, string>();
  for (const one of read ?? []) for (const [claim, criterion] of one.under) if (!criterionOf.has(claim)) criterionOf.set(claim, criterion);
  const summary = isRecord(plan["summary"]) ? plan["summary"] : undefined;
  const checks = summary === undefined ? undefined : list(summary["checks"], 20).filter(isRecord).flatMap((check) => { const label = text(check["label"], 300); return label === undefined ? [] : [label]; });
  const versions = list(plan["versions"], 50).flatMap((version) => (typeof version === "number" && Number.isInteger(version) && version > 0 ? [version] : []));
  return some({
    taskId: text(plan["taskId"], 80), document: text(plan["document"], 40), version: num(plan["version"]), approved: bool(plan["approved"]), current: bool(plan["current"]),
    summary: content === undefined && summary === undefined ? undefined : some({ headline: content === undefined ? undefined : text(content["title"], 300), checks: checks ?? [] }),
    // The versions of this document Code keeps (so the panel can offer v1 beside v2), the checks the plan will run in Code's own plain words with the claims each proves, and the plan's ordered steps.
    versions: versions.length === 0 ? undefined : versions,
    checkPlan: summary === undefined ? undefined : plannedChecks(summary["checks"]),
    steps: content === undefined ? undefined : plannedSteps(content["workBreakdown"]),
    requirements,
    // What the plan says it leaves alone ("Not changing"), one sentence each, so the plan panels can show it beside the claims.
    notChanging: ((items) => (items.length === 0 ? undefined : items))(content === undefined ? [] : list(content["notChanging"], 20).flatMap((item) => { const words = text(item, 300); return words === undefined ? [] : [words]; })),
    // What a design or a plan says about the work, for the card and the plan panel (G1204-94): the files it changes, what could go wrong, and the code its claims point at.
    files: content === undefined ? undefined : lines(content["filesChanged"], 50, 300),
    risks: content === undefined ? undefined : lines(content["risks"], 10, 200),
    cited: content === undefined ? undefined : citedCode(content["claims"]),
    // The design a design document carries (Code API 1.26): read as sent, never required.
    design: content === undefined ? undefined : workDesign(content["design"]),
    questions: content === undefined ? undefined : list(content["decisions"], 20).filter(isRecord).flatMap((decision) => {
      const questionId = planId(decision["id"]), question = text(decision["question"], 300);
      if (questionId === undefined || question === undefined) return [];
      const options = list(decision["options"], 4).filter(isRecord).flatMap((option) => { const optionId = planId(option["id"]), label = text(option["label"], 80); return optionId === undefined || label === undefined ? [] : [{ optionId, label }]; });
      const recommended = planId(decision["recommended"]);
      return [some({ questionId, text: question, options, criterionId: ((claim) => (claim === undefined ? undefined : criterionOf.get(claim)))(planId(decision["claimId"])), defaultOptionId: options.some((option) => option.optionId === recommended) ? recommended : undefined })];
    }),
  });
}

const WORK_READS: Route[] = [
  {
    // GET /v1/app/sessions (contract v0 `tasks.list`): the person's tasks, newest first, for the Work page's list.
    // Code's detailed list (`?detail=1`, Code #1045) gives each row its workflow stage, pull requests, cost and run limit, one page of 50 per request (`next` and `?cursor=` for more). A running row
    // without its optional run then uses Code's task reader. A Code without list detail answers plain rows: an open row is marked `detail: "unread"` (never called finished).
    method: "GET", path: /^\/sessions$/u,
    answer: async ({ client, session, work, query }) => {
      // One page per request (no automatic cursor-following): `?cursor=` asks for the page after `next`, which the app sends for "Show more".
      const from = query.get("cursor") ?? undefined;
      if (from !== undefined && (from === "" || from.length > CURSOR_MAX)) return { status: 400, body: { error: { code: "CONFIG_INVALID", message: "cursor: not a cursor this list gave." } } };
      // `?limit=` (Today asks for the 20 rows it can show; 12-14 beta: Code spends about 150 ms a row, so 50 rows took 7-8 s): a whole number from 1 to LIST_PAGE, else 400. Without it the page is LIST_PAGE rows, as before.
      const asked = query.get("limit"), limit = asked === null ? LIST_PAGE : /^[1-9][0-9]{0,2}$/u.test(asked) ? Number(asked) : 0;
      if (limit < 1 || limit > LIST_PAGE) return { status: 400, body: { error: { code: "CONFIG_INVALID", message: `limit: a whole number from 1 to ${String(LIST_PAGE)}.` } } };
      const { rows, served, next } = await detailedTasks(client, session, 1, limit, from, undefined, { money: false, ...(asked === null ? {} : { limit }) });
      // A SUCCEEDED row that carries no detail at all (no workflow, pull request, cost or limit, nor Code's own task view) may be a task between steps whose detail Code could not read: never "Finished".
      // U1: this list asks for no cost (`money=0`), so Code's view is what tells a read row from a bare one; without it every SUCCEEDED task with no workflow or pull request would read as unread.
      const bare = (view: Record<string, unknown>) => view["status"] === "SUCCEEDED" && ["workflow", "pullRequests", "spent", "runLimit", "view"].every((key) => view[key] === undefined || (Array.isArray(view[key]) && (view[key] as unknown[]).length === 0));
      const views = rows.flatMap((task) => { const view = workTask(task); return view === undefined ? [] : [NO_DETAIL.has(String(view["status"])) || (served && !bare(view)) ? view : { ...view, detail: "unread" }]; });
      // The detailed list does not promise a run. Reuse Code's existing authenticated task reader for running rows only; it re-checks this same person's access.
      // At most TASK_READ_CONCURRENCY reads are out at once; results keep the list's order.
      // A Code that sends the task view (any row carries one) says what each task is doing in the list itself: then no row is read a second time, with or without a view (Today's
      // speed, PLAN.md 7.4). Only an older Code, whose rows carry no view at all, gets the run read below, as before.
      const viewing = views.some((view) => view["view"] !== undefined);
      const withRuns = viewing ? views : await mapLimit(views, TASK_READ_CONCURRENCY, async (view) => {
        if (view["status"] !== "RUNNING" || view["run"] !== undefined) return view;
        const run = await runningTaskRun(client, session, String(view["taskId"]));
        return run === undefined ? view : { ...view, run };
      });
      // The tasks the person started in Cloud carry Cloud's session id: the task page's steer, stop and comment routes are the session's. A task started elsewhere has none.
      // A session store that cannot be read costs the page those links, never the list.
      const sessions = new Map<string, string>();
      try { for (const record of (await work.startedBy(session.access.developerId)).slice(0, SESSIONS_LOOKED_AT)) if (!sessions.has(record.taskId)) sessions.set(record.taskId, record.sessionId); } catch { /* the list still answers */ }
      return ok({ tasks: withRuns.map((view) => ({ ...view, ...(sessions.has(view["taskId"] as string) ? { sessionId: sessions.get(view["taskId"] as string) } : {}) })), ...(next === undefined ? {} : { next }) });
    },
  },
  {
    // GET /v1/app/involved: the tasks the person was ADDED to (a co-owner, commenter or viewer on someone else's task), for the Work list's "Involved" group and Home. One call to Code,
    // `GET /v1/dev/tasks?involved=1`, as the signed-in person: Code lists only the person's own rows and re-checks each task against its live access, so Cloud takes no id, company or
    // person from the browser and adds no reach of its own. Only an answer that says it is the involved list (`involved: true`) counts: an older Code answers the ordinary list to this
    // query, and those tasks (the person's own) must never show as involved. Code's 400, 404 and 501 (not deployed yet) show nothing and no error; any other refusal reaches the page as Code worded it.
    method: "GET", path: /^\/involved$/u,
    answer: async ({ client, session }) => {
      try {
        const answer = await client.json<{ involved?: unknown; tasks?: unknown[] }>(session, `/v1/dev/tasks?involved=1&limit=${String(INVOLVED_PAGE)}`, { headers: TASK_VIEW });
        if (!isRecord(answer) || answer["involved"] !== true) return ok({ tasks: [] });
        // Code's list rows carry no workflow: such a row is marked unread, so a task between steps is never shown as finished (its own page reads the stage).
        return ok({ tasks: list(answer["tasks"], WORK_TASKS_MAX).flatMap((task) => { const view = workTask(task); return view === undefined ? [] : [view["workflow"] === undefined ? { ...view, detail: "unread" } : view]; }) });
      } catch (error) {
        if (error instanceof CodeError && INVOLVED_NOT_YET.has(error.status)) return ok({ tasks: [] });
        throw error;
      }
    },
  },
  {
    // GET /v1/app/tasks/{t}/documents/{document} (contract v0 `tasks.plan`): one stored version of a plan document, with its structured spec.
    method: "GET", path: new RegExp(`^/tasks/${TASK_ID}/documents/(requirements|design|plan)$`, "iu"),
    answer: async ({ client, session, params, query }) => {
      const version = Number(query.get("version"));
      const forward = new URLSearchParams({ document: params[1]! });
      if (Number.isInteger(version) && version > 0) forward.set("version", String(version));
      return ok(workPlan(await client.json<unknown>(session, `/v1/dev/tasks/${encodeURIComponent(params[0]!)}/plan?${forward.toString()}`)));
    },
  },
  {
    // GET /v1/app/tasks/{t}/evidence (contract v0 `tasks.evidence.list`): the proof index, one item per check and the criteria it speaks to, and (TE-A6) the failing tests with the change that
    // likely broke each, at most ten (plain text as Code worded it; the page draws it as text). Code's refusal, its 404 and 501 included, reaches the page as Code worded it.
    method: "GET", path: new RegExp(`^/tasks/${TASK_ID}/evidence$`, "iu"),
    answer: async ({ client, session, params }) => {
      const [answer, { reasons, gates }] = await Promise.all([
        client.json<{ taskId?: unknown; items?: unknown[]; failures?: unknown[]; failuresNotListed?: unknown; requirements?: unknown }>(session, `/v1/dev/tasks/${encodeURIComponent(params[0]!)}/evidence`),
        checkReasons(client, session, params[0]!),
      ]);
      const failures = Array.isArray(answer.failures) ? answer.failures.filter(isRecord).flatMap((row) => {
        const check = text(row["check"], 200), test = text(row["test"], 300), cause = text(row["cause"], 500);
        return check === undefined || test === undefined || cause === undefined ? [] : [{ check, test, cause }];
      }) : [];
      const shown = failures.slice(0, PROOF_FAILURES_MAX);
      const sent = num(answer.failuresNotListed);
      const notListed = (sent !== undefined && Number.isInteger(sent) && sent > 0 ? Math.min(sent, 100_000) : 0) + (failures.length - shown.length);
      return ok({
        taskId: text(answer.taskId, 80) ?? params[0],
        items: list(answer.items, 200).filter(isRecord).map((item) => {
          const title = text(item["title"], 300), why = title === undefined ? undefined : reasons.get(title.trim());
          return some({
            id: text(item["id"], 40), sha256: text(item["sha256"], 80), title, kind: text(item["kind"], 60), verdict: text(item["verdict"], 20),
            criterionIds: list(item["criterionIds"], 50).flatMap((id) => (typeof id === "string" ? [id.slice(0, 40)] : [])),
            commit: text(item["commit"], 80), stale: bool(item["stale"]), passed: num(item["passed"]), total: num(item["total"]), bar: num(item["bar"]),
            // Code 1.36 (the checks read): a check that could not run says why, one that failed before the change too says so. Passed on as Code worded them, joined by the check's label.
            couldntRun: why?.couldntRun, alreadyFailing: why?.alreadyFailing === true ? true : undefined,
          });
        }),
        ...(shown.length === 0 ? {} : { failures: shown }),
        ...(notListed === 0 ? {} : { failuresNotListed: notListed }),
        ...proofRequirements(answer.requirements),
        ...(gates.length === 0 ? {} : { reviewGates: gates }),
      });
    },
  },
  {
    // GET /v1/app/tasks/{t}/events (contract v0 `tasks.events`): what the task did, newest the page can hold, for the build activity.
    method: "GET", path: new RegExp(`^/tasks/${TASK_ID}/events$`, "iu"),
    answer: async ({ client, session, params }) => {
      const answer = await client.json<{ events?: unknown[] }>(session, `/v1/dev/tasks/${encodeURIComponent(params[0]!)}/events?limit=${String(EVENTS_MAX)}`);
      return ok({
        events: list(answer.events, EVENTS_MAX).filter(isRecord).map((event) => some({
          seq: num(event["seq"]), at: text(event["at"], 40), kind: text(event["kind"], 40), text: text(event["text"]), taskItemId: text(event["taskItemId"], 40), attempt: num(event["attempt"]),
        })),
      });
    },
  },
];

export { WORK_READS };
