import { STATUS_LABEL, mergeTaskMoney, parseTaskMoneyV1, parseTaskRowView, queuedLine, type OneTaskView, type TaskMoneyV1, type TaskRowView } from "@agentx/contracts/web";
// The Work page's read layer (Hybrid 1, the split inbox, DEC 223): contract v0 shapes (code-contract-v0.ts) turned into what the list, the step rail,
// the spec, the build activity and the proof table draw. Nothing here is invented: a field Code did not send is absent, and what the page says about a
// task is worked out from the workflow's stage and state, the pending decision card and the proof index, in fixed words.
import { useCallback, useMemo, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProofItem, TaskView } from "@agentx/contracts/code-contract-v0";
import { useAppHost } from "../host.js";
import { createReadClient } from "./read-client.js";
import { ApiError } from "./errors.js";
import type { ReadDecision } from "./decisions.js";
import { nextWords } from "../text/task-words.js";
import { startedFromText } from "./started-from.js";
import { allPullsMerged, taskMerged } from "./task-merged.js";
import { endedWords } from "./ended-words.js";
import { GETTING_READY_WORDS, MACHINE_START_WORDS } from "../text/machine-start.js";

export type Tone = "wait" | "run" | "ok" | "bad" | "idle";
export type Group = "you" | "run" | "others" | "stopped" | "done" | "involved";
/** `closed`: the task was closed before it reached a pull request, and nothing says how far it got, so no step is marked. */
export type Step = "request" | "spec" | "build" | "proof" | "pull_request" | "merged" | "closed";
/** The stage of the task the pane shows (the five steps; a merged task shows its pull request, a closed one its request). */
export type Stage = "request" | "spec" | "build" | "proof" | "pull_request";
export const STEPS: ReadonlyArray<{ step: Exclude<Step, "merged">; label: string }> = [
 { step: "request", label: "Request" }, { step: "spec", label: "Spec" }, { step: "build", label: "Build" }, { step: "proof", label: "Proof" }, { step: "pull_request", label: "Pull request" },
];
export const GROUPS: ReadonlyArray<{ group: Group; label: string }> = [
 { group: "you", label: STATUS_LABEL.needs_you }, { group: "run", label: STATUS_LABEL.working }, { group: "others", label: STATUS_LABEL.waiting }, { group: "stopped", label: STATUS_LABEL.stopped }, { group: "done", label: `${STATUS_LABEL.done} this week` },
 { group: "involved", label: "Involved" },
];
const DAY_MS = 864e5;
/** A stopped task nobody has picked up for this long leaves "Needs you" for "Ended earlier" (it no longer claims the person's attention); past the second limit it leaves the list (its address still opens it). */
export const STOPPED_TO_EARLIER_DAYS = 7, STOPPED_DROPPED_DAYS = 30;

// ---- Readers (runtime checks: an answer that is not the shape is "unreadable", never half drawn) ----
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);
const num = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : undefined);
const bool = (value: unknown): boolean | undefined => (typeof value === "boolean" ? value : undefined);
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
const records = (value: unknown): Array<Record<string, unknown>> => (Array.isArray(value) ? value.filter(isRecord) : []);

/** A task that holds one of the person's places, as Code names it to a task that waits. */
export interface QueueHolder { taskId: string; sessionId?: string | undefined; title: string; needsPerson: boolean }
export interface ReadTask {
 /** ONE-PLAN 1210: Code's task view for this row, when Code sends one (read tolerantly). While it is here the row says its status word, headline and action and works out none of its own. */
 view?: TaskRowView | undefined;
 /** L4-U5: the one evidence line when Rovara re-checked the project's setup for this task (Code's fixed words); absent when there was no drift. */
 setupRecheck?: string | undefined;
 money?: TaskMoneyV1 | undefined;
 /** The task waits in its person's line (Code 1.21), in Code's words with its place ("Queued: starts when one of your tasks finishes (2nd in line)"). Absent on every other task. */
 queueLine?: string | undefined;
 /** Its place in line (1 starts next), for ordering the waiting tasks. */
 queuePosition?: number | undefined;
 /** Why it waits, as Code names it (`all_need_you`, `some_running`, `company_full`, `waiting`); absent from an older Code. The page branches on `company_full` alone (an admin can raise the company's limit in Settings). */
 queueReason?: string | undefined;
 /** The tasks that hold the person's places (Code's `queue.holders`), those that wait on a person first. Absent from an older Code and for a reader who may not see them. */
 queueHolders?: readonly QueueHolder[] | undefined;
 /** Where the task came from, in Code's words (`startedFrom`: "Slack", "the web app", "the CLI"); plain text, capped. Absent when Code does not say. The page says "Started from ...". */
 startedFrom?: string | undefined;
 /** The task started from the line under a limit lowered while it waited: Code's short line, as the project card shows it ("Limit lowered to $2.50 while it waited"; without the amount for a reader who may not see money). Absent on every other task. */
 limitLoweredWords?: string | undefined;
 taskId: string; title: string; project: string; status: TaskView["status"] | undefined;
 workflow: { stage?: string; state?: string; revision?: number; path?: string; outcome?: string; blockReason?: string; round?: number } | undefined;
 pullRequests: Array<{ repository?: string; number?: number; url?: string; state?: string }>;
 spentUsd: number | undefined; runLimitUsd: number | undefined; createdAt: string; updatedAt: string;
 /** Whether the task lives in a Slack thread (Code's `shared` on a list row, or a share with a thread on the task view): Code's sentences about "the thread" are said only for such a task (text/task-words.ts). */
 hasThread: boolean;
 /** Rovara Cloud's session for the task (`ses_...`) when the person started it in Cloud: the steer, stop and comment routes are the session's. */
 sessionId: string | undefined;
 /** The list could not read this task's own view (its stage, pull requests and cost): the row says nothing it cannot know, and never "Finished". */
 detailUnread?: true;
 /** Understand's current round on the list row (Code #1057, through Cloud): its questions, each with whether this round's answers cover it. Absent when Code gave none. */
 round?: ReadRound;
 /** How the workflow ended (Code #1057's `outcome` on the list row), one of OUTCOME_WORDS' keys. */
 outcome?: string;
}
export interface ReadRoundQuestion { id: string; text: string; options?: ReadonlyArray<{ id: string; label: string }>; recommended?: string; answered: boolean }
export interface ReadRound { round: number; questions: readonly ReadRoundQuestion[] }
/** The workflow's outcomes as a short status label (Code's WorkflowSnapshot `outcome`); any other word shows no label. */
/** What the Work list says of a task that ended Answered (nothing was built, so nothing "finished"). */
export const ANSWERED_ROW_WORDS = "Answered. No code changed.";
export const OUTCOME_WORDS: Readonly<Record<string, string>> = Object.freeze({ PASSED: "Passed", SKIPPED: "Skipped", CHANGES_REQUESTED: "Changes requested", REJECTED: "Rejected", MERGED: "Merged", CLOSED: "Closed", ANSWERED: "Answered" });
const QUESTION_ID = /^q[1-3]$/u, OPTION_ID = /^[a-d]$/u;
/** A round as Cloud passes it on; anything not in that shape is no round (the row then sends the person to the task's page). */
export function readRound(raw: unknown): ReadRound | undefined {
 if (!isRecord(raw) || !Array.isArray(raw["questions"])) return undefined;
 const round = num(raw["round"]), sent = raw["questions"] as unknown[];
 if (round === undefined || !Number.isInteger(round) || round < 1 || sent.length < 1 || sent.length > 3) return undefined;
 const questions: ReadRoundQuestion[] = [];
 for (const question of sent) {
  if (!isRecord(question)) return undefined;
  const id = str(question["id"]), text = str(question["text"]), answered = bool(question["answered"]), recommended = question["recommended"];
  if (id === undefined || !QUESTION_ID.test(id) || text === undefined || text.length === 0 || text.length > 300 || answered === undefined) return undefined;
  let options: Array<{ id: string; label: string }> | undefined;
  if (question["options"] !== undefined) {
   if (!Array.isArray(question["options"]) || question["options"].length < 2 || question["options"].length > 4) return undefined;
   options = [];
   for (const option of question["options"] as unknown[]) { const optionId = isRecord(option) ? str(option["id"]) : undefined, label = isRecord(option) ? str(option["label"]) : undefined;if (optionId === undefined || !OPTION_ID.test(optionId) || label === undefined || label.length === 0 || label.length > 80) return undefined;options.push({ id: optionId, label }); }
  }
  if (recommended !== undefined && (typeof recommended !== "string" || !(options ?? []).some(option => option.id === recommended))) return undefined;
  questions.push({ id, text, ...(options === undefined ? {} : { options }), ...(typeof recommended === "string" ? { recommended } : {}), answered });
 }
 return new Set(questions.map(question => question.id)).size === questions.length ? { round, questions } : undefined;
}
/** Statuses of a task that has ended: nothing on it waits for answers, whatever its row still carries. */
const ENDED: ReadonlySet<string> = new Set(["CLOSED", "CANCELLED", "FAILED", "INTERRUPTED"]);
/**
 * The round a list row can answer inline: Understand waits (stage UNDERSTAND, state WAITING) on a task that has not ended, a question is still unanswered, and the row names the
 * workflow revision it read (the answers route checks it and the round). Undefined otherwise.
 */
export function openRoundOf(task: Pick<ReadTask, "round" | "workflow" | "status">): { round: number; revision: number; questions: readonly ReadRoundQuestion[] } | undefined {
 const round = task.round, revision = task.workflow?.revision;
 if (round === undefined || revision === undefined || task.workflow?.stage !== "UNDERSTAND" || task.workflow.state !== "WAITING" || (task.status !== undefined && ENDED.has(task.status))) return undefined;
 if (!round.questions.some(question => !question.answered)) return undefined;
 return { round: round.round, revision, questions: round.questions };
}
/** Understand waits on the person but the row carries no round to answer (an older Code, or one that would not show it): the task's own page asks them. */
export const asksOnItsPage = (task: Pick<ReadTask, "round" | "workflow" | "status">): boolean => task.round === undefined && task.workflow?.stage === "UNDERSTAND" && task.workflow.state === "WAITING" && !(task.status !== undefined && ENDED.has(task.status));
/** Why a waiting task waits: Code's own machine word, from the served row (`queueReason`) or the task read's `queue.reason`. Only its shape is read. */
function queueReasonOf(raw: Record<string, unknown>): string | undefined {
 const served = str(raw["queueReason"]) ?? (isRecord(raw["queue"]) ? str(raw["queue"]["reason"]) : undefined);
 return served !== undefined && /^[a-z][a-z0-9_]{0,39}$/u.test(served) ? served : undefined;
}
/** The tasks that hold the person's places: the served row's `queueHolders`, or the task read's `queue.holding`. A holder without an id, a title and whether it waits on a person is left out. */
function queueHoldersOf(raw: Record<string, unknown>): readonly QueueHolder[] | undefined {
 const served = Array.isArray(raw["queueHolders"]) ? raw["queueHolders"] : isRecord(raw["queue"]) && Array.isArray(raw["queue"]["holders"]) ? raw["queue"]["holders"] : isRecord(raw["queue"]) && Array.isArray(raw["queue"]["holding"]) ? raw["queue"]["holding"] : undefined;
 if (served === undefined) return undefined;
 const holders = served.slice(0, 20).filter(isRecord).flatMap((holder): QueueHolder[] => {
  const taskId = str(holder["taskId"]), title = str(holder["title"]), sessionId = str(holder["sessionId"]);
  return taskId === undefined || taskId === "" || title === undefined || typeof holder["needsPerson"] !== "boolean" ? [] : [{ taskId, ...(sessionId !== undefined && /^ses_[0-9a-z]{20}$/u.test(sessionId) ? { sessionId } : {}), title, needsPerson: holder["needsPerson"] }];
 });
 return holders.length === 0 ? undefined : holders;
}
/** Whether the row is one of the person's own tasks: a task they are only involved in is another person's, and a queued task's holders are its owner's alone. */
export const isOwnRow = (row: { group: Group }): boolean => row.group !== "involved";
/** Whether the task waits for a place in its person's line: Code's queue block says so (its place in line), whatever the task's status; an older Code that sends no block says it only through a STARTING task's queue line. */
export const waitsInLine = (task: Pick<ReadTask, "queueLine" | "queuePosition" | "status">): boolean => task.queuePosition !== undefined || (task.queueLine !== undefined && task.status === "STARTING");
/** The line a waiting task's row says: the list's own (`queueLine`) or one made from the task view's place in line. Undefined for a task that is not waiting. */
function queueLineOf(raw: Record<string, unknown>): string | undefined {
 const served = str(raw["queueLine"]);
 if (served !== undefined && served.length > 0 && served.length <= 300 && !/[\p{Cc}\p{Cf}]/u.test(served)) return served;
 const queue = isRecord(raw["queue"]) ? raw["queue"] : undefined, position = queue === undefined ? undefined : num(queue["position"]);
 if (position === undefined || !Number.isInteger(position) || position < 1) return undefined;
 const words = queue === undefined ? undefined : str(queue["words"]);
 return words !== undefined && words.trim().length > 0 && words.length <= 200 && !/[\p{Cc}\p{Cf}]/u.test(words) ? words : queuedLine(position);
}
export function readTask(raw: unknown): ReadTask | undefined {
 if (!isRecord(raw)) return undefined;
 const taskId = str(raw["taskId"]), title = str(raw["title"]), project = str(raw["project"]), updatedAt = str(raw["updatedAt"]);
 if (taskId === undefined || title === undefined || project === undefined || updatedAt === undefined || Number.isNaN(Date.parse(updatedAt))) return undefined;
 const workflow = isRecord(raw["workflow"]) ? raw["workflow"] : undefined;
 const spent = isRecord(raw["spent"]) ? num(raw["spent"]["usd"]) : undefined, limit = isRecord(raw["runLimit"]) ? num(raw["runLimit"]["limitUsd"]) : undefined;
 return {
  ...(raw["detail"] === "unread" ? { detailUnread: true as const } : {}),
  ...opt("setupRecheck", ((line) => (line !== undefined && line.length > 0 && line.length <= 600 && !/[\p{Cc}\p{Cf}]/u.test(line) ? line : undefined))(str(raw["setupRecheck"]))),
  hasThread: bool(raw["shared"]) === true || (isRecord(raw["share"]) && (str(raw["share"]["threadUrl"]) !== undefined || str(raw["share"]["threadTs"]) !== undefined)),
  money: ((money) => money?.taskId === taskId ? money : undefined)(parseTaskMoneyV1(raw["money"])),
  ...opt("queueLine", queueLineOf(raw)),
  ...opt("queueReason", queueReasonOf(raw)),
  ...opt("queueHolders", queueHoldersOf(raw)),
  ...opt("startedFrom", startedFromText(raw["startedFrom"])),
 ...opt("limitLoweredWords", ((words) => (words !== undefined && words.length > 0 && words.length <= 200 && !/[\p{Cc}\p{Cf}]/u.test(words) ? words : undefined))(str(raw["limitLoweredWords"]))),
  ...opt("queuePosition", ((position) => (position !== undefined && Number.isInteger(position) && position >= 1 ? position : undefined))(num(raw["queuePosition"]) ?? (isRecord(raw["queue"]) ? num(raw["queue"]["position"]) : undefined))),
  // W1211-01/02/09: a list row carries Code's ROW view (the core: status, headline, action, stop, wait), never the whole task page's view; read with the page's schema every row lost its view.
  ...opt("view", parseTaskRowView(raw["view"])),
  taskId, sessionId: str(raw["sessionId"]), title, project, status: str(raw["status"]) as ReadTask["status"] | undefined,
  workflow: workflow === undefined ? undefined : { ...opt("stage", str(workflow["stage"])), ...opt("state", str(workflow["state"])), ...opt("revision", num(workflow["revision"])), ...opt("path", str(workflow["path"])), ...opt("outcome", str(workflow["outcome"])), ...opt("blockReason", str(workflow["blockReason"])), ...opt("round", num(workflow["round"])) },
  pullRequests: records(raw["pullRequests"]).map(pull => ({ ...opt("repository", str(pull["repository"])), ...opt("number", num(pull["number"])), ...opt("url", str(pull["url"])), ...opt("state", str(pull["state"])) })),
  spentUsd: spent, runLimitUsd: limit, createdAt: str(raw["createdAt"]) ?? updatedAt, updatedAt,
  ...opt("round", readRound(raw["round"])),
  ...opt("outcome", ((outcome) => (outcome !== undefined && OUTCOME_WORDS[outcome] !== undefined ? outcome : undefined))(str(raw["outcome"]))),
 };
}
function opt<K extends string, V>(key: K, value: V | undefined): { [P in K]?: V } { return value === undefined ? {} : { [key]: value } as { [P in K]?: V }; }

export function readTaskList(body: unknown): ReadTask[] {
 if (!isRecord(body) || !Array.isArray(body["tasks"])) throw new Error("not a task list");
 return body["tasks"].flatMap(raw => { const task = readTask(raw); return task === undefined ? [] : [task]; });
}
/** One page of the Work list: its tasks, and Cloud's opaque cursor (`next`) when Code has more. */
export interface ReadTaskPage { tasks: ReadTask[]; next: string | undefined }
export function readTaskPage(body: unknown): ReadTaskPage {
 const tasks = readTaskList(body), next = isRecord(body) ? body["next"] : undefined;
 return { tasks, next: typeof next === "string" && next !== "" && next.length <= 2_000 ? next : undefined };
}

export interface ReadCriterion { id: string; when: string; then: string; taskIds: string[] }
export interface ReadRequirement { id: string; title: string; criteria: ReadCriterion[] }
export interface ReadSpecTask { id: string; title: string; status: "todo" | "running" | "done" | "blocked"; criterionIds: string[] }
export interface ReadQuestion { questionId: string; text: string; options: Array<{ optionId: string; label: string }>; criterionId: string | undefined; defaultOptionId: string | undefined }
export interface ReadPlan {
 version: number | undefined; approved: boolean | undefined; headline: string | undefined; checks: string[]; estimate: string | undefined; runLimitUsd: number | undefined;
 requirements: ReadRequirement[]; tasks: ReadSpecTask[]; questions: ReadQuestion[];
 /** What the plan says it leaves alone ("Not changing"), one sentence each; absent when Code's plan names none. */
 notChanging?: string[] | undefined;
 /** The files the plan or design says it changes, what could go wrong, and the code its claims point at ("path:10-24"); each absent when Code's document names none. */
 files?: string[] | undefined;
 risks?: string[] | undefined;
 cited?: string[] | undefined;
}
const TASK_STATES = ["todo", "running", "done", "blocked"] as const;
export function readPlan(body: unknown): ReadPlan {
 if (!isRecord(body)) throw new Error("not a plan");
 const summary = isRecord(body["summary"]) ? body["summary"] : {};
 return {
  notChanging: ((items) => (items.length === 0 ? undefined : items))(strings(body["notChanging"])),
  files: ((items) => (items.length === 0 ? undefined : items))(strings(body["files"])),
  risks: ((items) => (items.length === 0 ? undefined : items))(strings(body["risks"])),
  cited: ((items) => (items.length === 0 ? undefined : items))(strings(body["cited"])),
  version: num(body["version"]), approved: bool(body["approved"]), headline: str(summary["headline"]), checks: strings(summary["checks"]), estimate: str(body["estimate"]), runLimitUsd: num(body["runLimitUsd"]),
  requirements: records(body["requirements"]).flatMap(requirement => {
   const id = str(requirement["id"]), title = str(requirement["title"]);
   if (id === undefined || title === undefined) return [];
   return [{ id, title, criteria: records(requirement["criteria"]).flatMap(criterion => { const cid = str(criterion["id"]), when = str(criterion["when"]), then = str(criterion["then"]);return cid === undefined || when === undefined || then === undefined ? [] : [{ id: cid, when, then, taskIds: strings(criterion["taskIds"]) }]; }) }];
  }),
  tasks: records(body["tasks"]).flatMap(task => { const id = str(task["id"]), title = str(task["title"]), status = TASK_STATES.find(state => state === task["status"]);return id === undefined || title === undefined || status === undefined ? [] : [{ id, title, status, criterionIds: strings(task["criterionIds"]) }]; }),
  questions: records(body["questions"]).flatMap(question => {
   const questionId = str(question["questionId"]), text = str(question["text"]);
   if (questionId === undefined || text === undefined) return [];
   return [{ questionId, text, options: records(question["options"]).flatMap(option => { const optionId = str(option["optionId"]), label = str(option["label"]);return optionId === undefined || label === undefined ? [] : [{ optionId, label }]; }), criterionId: str(question["criterionId"]), defaultOptionId: str(question["defaultOptionId"]) }];
  }),
 };
}

/** One item of the proof index. `id` is the item's key: Code's item id, or its stored output's digest when Code sends no id (made unique with `#n` when repeated). `sha256` is there only when Code kept the check's output. */
export interface ReadProofItem { id: string; sha256: string | undefined; title: string; kind: string; verdict: ProofItem["verdict"]; criterionIds: string[]; commit: string | undefined; stale: boolean; passed: number | undefined; total: number | undefined; bar: number | undefined; /** Code 1.36: why the check could not run, in Code's words ("needs secret NAME"); the check gave no verdict on the change. */ couldntRun?: string | undefined; /** Code 1.36: the check failed before the change too. */ alreadyFailing?: true | undefined }
export function readProof(body: unknown): ReadProofItem[] {
 if (!isRecord(body) || !Array.isArray(body["items"])) throw new Error("not a proof index");
 const seen = new Map<string, number>();
 return records(body["items"]).flatMap(item => {
  const sha256 = str(item["sha256"]), id = str(item["id"]) ?? sha256, title = str(item["title"]), kind = str(item["kind"]);
  const verdict = (["pass", "fail", "unknown"] as const).find(value => value === item["verdict"]);
  if (id === undefined || title === undefined || kind === undefined || verdict === undefined) return [];
  // Every item is kept (an older Code may send two checks with the same output digest); a repeated key gets a suffix so each still has its own.
  const repeat = seen.get(id) ?? 0;
  seen.set(id, repeat + 1);
  return [{ id: repeat === 0 ? id : `${id}#${String(repeat)}`, sha256, title, kind, verdict, criterionIds: strings(item["criterionIds"]), commit: str(item["commit"]), stale: item["stale"] === true, passed: num(item["passed"]), total: num(item["total"]), bar: num(item["bar"]), ...opt("couldntRun", ((why) => (why !== undefined && why.trim() !== "" && why.length <= 200 && !/[\p{Cc}\p{Cf}]/u.test(why) ? why.trim() : undefined))(str(item["couldntRun"]))), ...(item["alreadyFailing"] === true ? { alreadyFailing: true as const } : {}) }];
 });
}

/** The most failing tests the Proof tab lists (Code's own limit); the rest are counted. */
export const PROOF_FAILURES_SHOWN = 10;
/** One failing test as Code words it: its check, the test, and the change that likely broke it or "unknown (...)". Plain text only. */
export interface ReadProofFailure { check: string; test: string; cause: string }
/** The proof index: its items, and (TE-A6) the failing tests with their likely causes, at most ten, with how many more there are. A Code without the failures sends none. */
export interface ReadProofIndex { items: ReadProofItem[]; failures: ReadProofFailure[]; failuresNotListed: number; requirements?: ReadProofRequirements; reviewGates?: ReadReviewGate[] }
/** Code API 1.24: how many requirements Rovara's checks proved, counted by Code from the same table as the pull request description. Shown as sent, never recounted here; absent from an older Code. */
export interface ReadProofRequirements { total: number; proven: number; results: ReadRequirementResult[] }
/** One requirement's result as Code's table words it: `proven`, `passed` (passed its checks, not proven), `failed`, `partly_tested`, `not_tested`. `basis: "file_content"` marks one proven by reading the file. */
export interface ReadRequirementResult { id: string; result: string; basis?: string; /** Code's words for the requirement, and why it is not proven (the record's own reason), when sent. */ title?: string; reason?: string }
export function readProofRequirements(body: unknown): ReadProofRequirements | undefined {
 const sent = isRecord(body) ? body["requirements"] : undefined;
 if (!isRecord(sent)) return undefined;
 const total = num(sent["total"]), proven = num(sent["proven"]);
 if (total === undefined || proven === undefined || !Number.isInteger(total) || !Number.isInteger(proven) || proven < 0 || proven > total) return undefined;
 // Each requirement's result as Code sent it; a row with no id or result is left out (the page then says how many are not listed).
 const results = records(sent["results"]).flatMap(row => { const id = str(row["id"]), result = str(row["result"]), basis = str(row["basis"]), title = str(row["title"])?.trim(), reason = str(row["reason"])?.trim(); return id === undefined || result === undefined ? [] : [{ id: id.slice(0, 40), result: result.slice(0, 40), ...(basis === undefined ? {} : { basis: basis.slice(0, 40) }), ...(title === undefined || title === "" ? {} : { title: title.slice(0, 500) }), ...(reason === undefined || reason === "" ? {} : { reason: reason.slice(0, 300) }) }]; });
 return { total, proven, results };
}
/** A review that is not rated to block (Code: no silent weak gate): its role, the model, the rating, and Code's own sentence with what to change. Shown as sent; a row missing a part is left out. */
export interface ReadReviewGate { role: "code" | "security"; model: string; rating: string; line: string }
export function readReviewGates(body: unknown): ReadReviewGate[] {
 const sent = isRecord(body) && Array.isArray(body["reviewGates"]) ? records(body["reviewGates"]) : [];
 return sent.slice(0, 4).flatMap(row => { const role = row["role"], model = str(row["model"]), rating = str(row["rating"]), line = str(row["line"]); return (role !== "code" && role !== "security") || model === undefined || rating === undefined || line === undefined ? [] : [{ role, model: model.slice(0, 120), rating: rating.slice(0, 20), line: line.slice(0, 300) }]; });
}
export function readProofIndex(body: unknown): ReadProofIndex {
 const items = readProof(body), raw = isRecord(body) && Array.isArray(body["failures"]) ? records(body["failures"]) : [];
 const failures = raw.flatMap(row => { const check = str(row["check"]), test = str(row["test"]), cause = str(row["cause"]);return check === undefined || test === undefined || cause === undefined ? [] : [{ check: check.slice(0, 200), test: test.slice(0, 300), cause: cause.slice(0, 500) }]; });
 const sent = isRecord(body) ? num(body["failuresNotListed"]) : undefined;
 const shown = failures.slice(0, PROOF_FAILURES_SHOWN);
 // What Code did not list, plus anything past the limit here: the rest is always counted, never dropped silently.
 const notListed = (sent !== undefined && Number.isInteger(sent) && sent > 0 ? Math.min(sent, 100_000) : 0) + (failures.length - shown.length);
 const requirements = readProofRequirements(body), reviewGates = readReviewGates(body);
 return { items, failures: shown, failuresNotListed: notListed, ...(requirements === undefined ? {} : { requirements }), ...(reviewGates.length === 0 ? {} : { reviewGates }) };
}

export interface ReadEvent { seq: number; at: string; kind: string; text: string | undefined; taskItemId: string | undefined; attempt: number | undefined }
export function readEvents(body: unknown): ReadEvent[] {
 if (!isRecord(body) || !Array.isArray(body["events"])) throw new Error("not an event list");
 return records(body["events"]).flatMap((event, index) => { const at = str(event["at"]), kind = str(event["kind"]);return at === undefined || kind === undefined ? [] : [{ seq: num(event["seq"]) ?? index, at, kind, text: str(event["text"]), taskItemId: str(event["taskItemId"]), attempt: num(event["attempt"]) }]; });
}

export interface ReadComment { commentId: string; author: string; text: string; at: string; resolved: boolean; anchor: string | undefined; replyTo: string | undefined }
export function readComments(body: unknown): ReadComment[] {
 if (!isRecord(body) || !Array.isArray(body["comments"])) throw new Error("not a comment list");
 return records(body["comments"]).flatMap(comment => {
  const commentId = str(comment["commentId"]), text = str(comment["text"]), at = str(comment["at"]), author = isRecord(comment["author"]) ? str(comment["author"]["name"]) : undefined;
  return commentId === undefined || text === undefined || at === undefined ? [] : [{ commentId, author: author ?? "Someone", text, at, resolved: comment["resolved"] === true, anchor: str(comment["anchor"]), replyTo: str(comment["replyTo"]) }];
 });
}

// ---- What a task is (the row) ----
const STAGE_STEP: Record<string, Step> = {
 UNDERSTAND: "request", PLAN: "spec", PLAN_CRITIQUE: "spec", PLAN_REVIEW: "spec", IMPLEMENT: "build", VERIFY: "proof", REVIEW: "proof", PULL_REQUEST: "pull_request", WAIT_FOR_MERGE: "pull_request", MERGED: "merged",
};
const STAGE_WORDS: Record<string, string> = {
 UNDERSTAND: "Reading the request", PLAN: "Writing the plan", PLAN_CRITIQUE: "Checking the plan", PLAN_REVIEW: "Plan ready for review", IMPLEMENT: "Building", VERIFY: "Checking the change", REVIEW: "Reviewing the change", PULL_REQUEST: "Opening the pull request", WAIT_FOR_MERGE: "Pull request open",
};
/** A Quick task has no spec: it writes a plan from the request, so its stages are worded as a plan and its work as "working". */
const QUICK_STAGE_WORDS: Record<string, string> = { PLAN: "Working on the plan", PLAN_CRITIQUE: "Checking the plan", PLAN_REVIEW: "Plan ready for review" };
const stageLine = (stage: string, quick: boolean): string | undefined => (quick ? QUICK_STAGE_WORDS[stage] : undefined) ?? STAGE_WORDS[stage];
/** The card kinds that approve a spec (the plan, its requirements or its design). */
const SPEC_KINDS: ReadonlySet<string> = new Set(["approve_plan", "approve_requirements", "approve_design"]);
export interface WorkRow {
 id: string; title: string; project: string; path: "Quick spec" | "Full spec" | undefined; step: Step; tone: Tone; group: Group;
 /** What the person is asked ("Approve the plan", "Merge"); only on "Needs you" rows. */
 need: string | undefined; line: string; updatedAt: string; age: string; waitingSince: string; stale: boolean; minutes: number | undefined;
 decision: ReadDecision | undefined; task: ReadTask;
}
export function ageLabel(iso: string, now: Date): string {
 const minutes = Math.max(0, Math.round((now.getTime() - Date.parse(iso)) / 6e4));
 return minutes < 60 ? String(minutes) + "m" : minutes < 1440 ? String(Math.round(minutes / 60)) + "h" : String(Math.round(minutes / 1440)) + "d";
}
export function stepOf(task: ReadTask): Step {
 const stage = task.workflow?.stage;
 if (stage !== undefined && STAGE_STEP[stage] !== undefined) return STAGE_STEP[stage];
 if (allPullsMerged(task.pullRequests)) return "merged";
 if (task.pullRequests.length > 0) return "pull_request";
 // A closed task keeps no record of the step it stopped at (its stage reads CLOSED), so no step is marked.
 if (stage === "CLOSED" || task.status === "CLOSED") return "closed";
 return task.status === "SUCCEEDED" ? "proof" : "build";
}
const isOpen = (task: ReadTask): boolean => task.workflow !== undefined && task.workflow.state !== "COMPLETE" && (task.status === "RUNNING" || task.status === "SUCCEEDED" || task.status === undefined);
/** What the row says for a task that is starting and not queued: its machine is booting or preparing. */
/** What a merge card's row says. The list does not read whether the pull request still waits on another person's approval (the task page does), so it says what is true either way: the pull request is open (G1204-64). */
const MERGE_NEED = "Pull request open";
export function needWords(decision: ReadDecision, path: WorkRow["path"]): string {
 const kind = decision.card.kind;
 if (SPEC_KINDS.has(kind)) return path === "Quick spec" ? "Approve quick plan" : kind === "approve_requirements" ? "Approve the requirements" : kind === "approve_design" ? "Approve the design" : "Approve the plan";
 return ({ merge: MERGE_NEED, answer_question: "Question", choose_checks: "Check failed twice", approve_spend: "Spend request" } as Record<string, string>)[kind] ?? "Decide";
}
export { endedWords } from "./ended-words.js";
/** A pull request that is still open: the task is done on Rovara's side and waits for a person to review and merge it. */
const pullOpen = (task: ReadTask): boolean => task.pullRequests.some(pull => { const state = (pull.state ?? "").toLowerCase();return state !== "merged" && state !== "closed"; });
export function workRow(task: ReadTask, decision: ReadDecision | undefined, now: Date): WorkRow {
 const path: WorkRow["path"] = task.workflow?.path === "QUICK" ? "Quick spec" : task.workflow?.path === "STANDARD" ? "Full spec" : undefined, step = stepOf(task), stage = task.workflow?.stage, state = task.workflow?.state, quick = path === "Quick spec";
 const base = { id: task.taskId, title: task.title, project: task.project, path, step, updatedAt: task.updatedAt, age: ageLabel(task.updatedAt, now), task, decision, minutes: decision?.card.next.minutes };
 const waitingSince = decision?.card.createdAt ?? task.updatedAt, stale = now.getTime() - Date.parse(waitingSince) >= DAY_MS;
 // ONE-PLAN 1210 (P1): a row that carries Code's task view says the view's word, headline and action, and nothing of its own. The group is only where the view's status word is listed.
 if (task.view !== undefined) return viewRow(task.view, base, now);
 if (decision !== undefined) {
  const kind = decision.card.kind;
  return { ...base, group: "you", tone: kind === "merge" ? "ok" : kind === "choose_checks" || kind === "approve_spend" ? "bad" : "wait", need: needWords(decision, path), line: nextWords(decision.card.next.text), waitingSince, stale };
 }
 const none = { need: undefined, waitingSince, stale: false };
 // Understand asked the person questions (Code #1057's round on the row, one still unanswered): the row asks for them, and the list answers them inline.
 if (openRoundOf(task) !== undefined) return { ...base, group: "you", tone: "wait", need: "Answer questions", line: STAGE_WORDS["UNDERSTAND"]!, waitingSince, stale: now.getTime() - Date.parse(waitingSince) >= DAY_MS };
 if (taskMerged(task)) return { ...base, ...none, group: "done", tone: "ok", line: "Merged" };
 if (task.status === "CLOSED" || task.status === "CANCELLED") return { ...base, ...none, group: "done", tone: "idle", line: task.status === "CLOSED" ? "Closed" : "Stopped" };
 // Code's queue block says the task waits for a place (a new start, or a run resumed after a pause): it waits, whatever step its workflow shows. Nothing runs and nothing is spent.
 if (task.queuePosition !== undefined && task.queueLine !== undefined && task.status !== "FAILED" && task.status !== "INTERRUPTED") return { ...base, ...none, group: "run", tone: "idle", line: task.queueLine };
 if (task.status === "FAILED" || task.status === "INTERRUPTED" || state === "BLOCKED") {
  const waited = now.getTime() - Date.parse(waitingSince), ended = endedWords(task);
  // Stopped for a week with nobody acting on it: it no longer asks for the person's attention. "Ended earlier" says how long, and Close or Continue are on its page.
  if (waited >= STOPPED_TO_EARLIER_DAYS * DAY_MS) return { ...base, ...none, group: "stopped", tone: "bad", line: ended.word + " " + ageLabel(waitingSince, now) + " ago" };
  return { ...base, group: "you", tone: "bad", need: ended.word, line: ended.line, waitingSince, stale: waited >= DAY_MS };
 }
 if (state === "WAITING" && stage === "PLAN_REVIEW") return { ...base, group: "you", tone: "wait", need: "Review plan", line: stageLine("PLAN_REVIEW", quick)!, waitingSince, stale: now.getTime() - Date.parse(waitingSince) >= DAY_MS };
 // A task whose pull request is open waits for a person to review and merge it: it needs the person, and Home and Inbox list it the same way.
 if (state === "WAITING" && stage === "WAIT_FOR_MERGE" && pullOpen(task)) return { ...base, group: "you", tone: "ok", need: "Review the pull request", line: "Pull request open", waitingSince, stale: now.getTime() - Date.parse(waitingSince) >= DAY_MS };
 if (state === "WAITING") return { ...base, ...none, group: "others", tone: "idle", line: stage === undefined ? "Waiting" : stageLine(stage, quick) ?? "Waiting" };
 // A task Rovara answered without changing code is "Answered", never "Finished" (Code outcome ANSWERED on the old shape: status SUCCEEDED; or its own ANSWERED status).
 if (task.outcome === "ANSWERED" || task.workflow?.outcome === "ANSWERED" || (task.status as string | undefined) === "ANSWERED") return { ...base, ...none, group: "done", tone: "ok", line: ANSWERED_ROW_WORDS };
 // A task whose own view the list could not read may be waiting between steps: it is not called finished.
 if (task.workflow === undefined && task.status === "SUCCEEDED" && task.detailUnread === true) return { ...base, ...none, group: "run", tone: "idle", line: "Open it to see its step" };
 if (state === "COMPLETE" || (task.workflow === undefined && task.status === "SUCCEEDED")) return { ...base, ...none, group: "done", tone: "ok", line: "Finished" };
 // Waiting in the person's line (Code 1.21): nothing runs yet and nothing is spent; the row says where it stands.
 if (waitsInLine(task) && task.queueLine !== undefined) return { ...base, ...none, group: "run", tone: "idle", line: task.queueLine };
 // STARTING with no queue line is not a wait in line: the machine is booting or preparing the workspace. "In the queue" is only said with the served queue line above.
 if (task.status === "STARTING") return { ...base, ...none, group: "run", tone: "idle", line: GETTING_READY_WORDS };
 return { ...base, ...none, group: "run", tone: isOpen(task) || task.status === "RUNNING" ? "run" : "idle", line: stage === undefined ? "Working" : stageLine(stage, quick) ?? "Working" };
}
/**
 * What a "Needs you" row asks of the person, most urgent first (G1204-97, -107): 0 is work that is held until they act (a decision, a question, a plan to review, a task that stopped), 1 is a pull request that is
 * open for review or merge (nothing of Rovara's waits on it, and a teammate may be the one to act).
 */
const urgency = (row: WorkRow): number => (row.tone === "ok" ? 1 : 0);
/** Rows in the order the list shows them: "Needs you" puts work that is held until the person acts first, then the pull requests open for review; within each, the one that started waiting most recently comes first (an old test task never sits above today's). */
export function sortRows(rows: readonly WorkRow[]): WorkRow[] {
 const newest = (a: WorkRow, b: WorkRow) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
 return [...rows].sort((a, b) => {
  if (a.group !== b.group) return GROUPS.findIndex(entry => entry.group === a.group) - GROUPS.findIndex(entry => entry.group === b.group);
  if (a.group !== "you") return newest(a, b);
  if (urgency(a) !== urgency(b)) return urgency(a) - urgency(b);
  return Date.parse(b.waitingSince) - Date.parse(a.waitingSince) || newest(a, b);
 });
}
/** The list: every task as a row, ordered; finished work only from the last week, stopped work only from the last month. */
export function workRows(tasks: readonly ReadTask[], decisions: readonly ReadDecision[], now: Date): WorkRow[] {
 const pending = decisions.filter(decision => decision.card.status === "pending");
 return sortRows(tasks.map(task => workRow(task, pending.find(decision => decision.card.taskId === task.taskId), now)).filter(row => row.group === "stopped" ? now.getTime() - Date.parse(row.waitingSince) < STOPPED_DROPPED_DAYS * DAY_MS : row.group !== "done" || now.getTime() - Date.parse(row.updatedAt) < 7 * DAY_MS));
}
/**
 * The tasks the person was added to, as rows of their own "Involved" group (web task channel K4). They are someone else's tasks, so no decision card is paired with them and none of them
 * asks the person for anything: a stopped or waiting task reads as what it is, in its line. Finished work only from the last week and anything else only from the last month; newest first.
 */
export function involvedRows(tasks: readonly ReadTask[], now: Date): WorkRow[] {
 return tasks.flatMap(task => {
  const row = workRow(task, undefined, now), idle = now.getTime() - Date.parse(row.updatedAt);
  // A row whose step the list could not read (it may be finished) leaves after a week, like finished work.
  if (idle >= STOPPED_DROPPED_DAYS * DAY_MS || ((row.group === "done" || task.detailUnread === true) && idle >= 7 * DAY_MS)) return [];
  return [{ ...row, group: "involved" as const, need: undefined, stale: false, line: row.group === "you" && row.tone === "bad" ? (row.need === "Failed" ? "Failed" : "Stopped") : row.need === "Review the pull request" ? "Pull request open" : row.task.queueLine !== undefined && row.line === row.task.queueLine ? row.line.replace("one of your tasks finishes", "a place frees up") : row.line }];
 }).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}
/** The row to select after a decision: the next one that needs you after this one, else the first, else nothing. */
export function nextNeedsYou(rows: readonly WorkRow[], decidedId: string): string | undefined {
 const need = rows.filter(row => row.group === "you"), at = need.findIndex(row => row.id === decidedId);
 const after = need.slice(at + 1).find(row => row.id !== decidedId) ?? need.find(row => row.id !== decidedId);
 return after?.id;
}
/** The stage a step shows: each step its own, a merged task its pull request, a closed one its request. */
export function stageOf(step: Step): Stage { return step === "merged" ? "pull_request" : step === "closed" ? "request" : step; }

// ---- What a task's proof says (one row per acceptance criterion) ----
export type ProofState = "not_run" | "running" | "partly" | "pass" | "fail" | "stale";
export interface ProofRowModel { criterion: ReadCriterion; items: ReadProofItem[]; state: ProofState }
/** A criterion is proven when every check that speaks to it passed on the current code; "running" when a plan task that builds it is running and nothing has been checked yet. */
export function proofRows(requirements: readonly ReadRequirement[], items: readonly ReadProofItem[], tasks: readonly ReadSpecTask[]): ProofRowModel[] {
 return requirements.flatMap(requirement => requirement.criteria).map(criterion => {
  const mine = items.filter(item => item.criterionIds.includes(criterion.id));
  let state: ProofState;
  if (mine.length === 0) state = tasks.some(task => task.status === "running" && (task.criterionIds.includes(criterion.id) || criterion.taskIds.includes(task.id))) ? "running" : "not_run";
  else if (mine.some(item => item.verdict === "fail")) state = "fail";
  else if (mine.some(item => item.stale)) state = "stale";
  else if (mine.every(item => item.verdict === "pass")) state = "pass";
  else state = "partly";
  return { criterion, items: mine, state };
 });
}
export function provenCount(rows: readonly ProofRowModel[]): [number, number] { return [rows.filter(row => row.state === "pass").length, rows.length]; }

// ---- Hooks ----
export function useWorkReads() {
 const host = useAppHost();
 return useMemo(() => {
  const api = createReadClient(host);
  const taskPath = (id: string) => "/v1/app/tasks/" + encodeURIComponent(id);
  return {
   /** The person's newest tasks for a one-off lookup (a task action looking one up by id): the first page and, when Cloud has more, the next one (100 at most, as before paging), each task once. The Work page itself reads one page (`tasksPage`). */
   tasks: async (): Promise<ReadTask[]> => {
    const first = await api.get("/v1/app/sessions", { parse: readTaskPage });
    if (first.next === undefined) return first.tasks;
    const second = await api.get("/v1/app/sessions?cursor=" + encodeURIComponent(first.next), { parse: readTaskPage });
    const seen = new Set(first.tasks.map(task => task.taskId));
    return [...first.tasks, ...second.tasks.filter(task => !seen.has(task.taskId))];
   },
   /** One page of the person's tasks: the first (no cursor) or the one after Cloud's `next`. */
   tasksPage: (cursor?: string) => api.get(cursor === undefined ? "/v1/app/sessions" : "/v1/app/sessions?cursor=" + encodeURIComponent(cursor), { parse: readTaskPage }),
   /** The tasks the person was added to (Cloud asks Code; an older Code that does not serve it answers an empty list). */
   involved: async (): Promise<ReadTask[]> => {
    try { return await api.get("/v1/app/involved", { parse: readTaskList }); }
    catch (failure) { if (failure instanceof ApiError && ((failure.status === 404 && failure.code === "NOT_FOUND") || (failure.status === 501 && failure.code === "NOT_ON_CODE_YET"))) return [];throw failure; }
   },
   plan: (id: string) => api.get(taskPath(id) + "/documents/plan", { parse: readPlan }),
   proof: (id: string) => api.get(taskPath(id) + "/evidence", { parse: readProofIndex }),
   events: (id: string) => api.get(taskPath(id) + "/events", { parse: readEvents }),
   comments: (id: string) => api.get(taskPath(id) + "/comments", { parse: readComments }),
   /** What is left of the company's budget this month (Cloud's own read, contract v0 `OrgSpendSummaryAddition`); undefined when Cloud does not serve it or the company has no budget. */
   remainingUsd: async (admin: boolean = true): Promise<number | undefined> => {
    // A member may not read the company's figures (they get 403): they ask the yes-or-no read, and "used up" is drawn as nothing left, with no amount, and "room left" as an amount that never trips the banner (a read may not answer undefined).
    if (!admin) {
     try { return await api.get("/v1/app/org/budget-status", { parse: (body: unknown) => (isRecord(body) && typeof body["usedUp"] === "boolean" ? (body["usedUp"] ? 0 : Number.POSITIVE_INFINITY) : undefined) }); }
     catch (failure) { if (failure instanceof ApiError && ((failure.status === 404 && failure.code === "NOT_FOUND") || (failure.status === 501 && failure.code === "NOT_ON_CODE_YET"))) return undefined;throw failure; }
    }
    try { return await api.get("/v1/app/org/spend", { parse: (body: unknown) => (isRecord(body) ? num(body["remainingUsd"]) : undefined) }); }
    catch (failure) { if (failure instanceof ApiError && ((failure.status === 404 && failure.code === "NOT_FOUND") || (failure.status === 501 && failure.code === "NOT_ON_CODE_YET"))) return undefined;throw failure; }
   },
  };
 }, [host]);
}
export function acceptWorkTasks(previous: readonly ReadTask[] | undefined, next: ReadTask[]): ReadTask[] {
 const old = new Map(previous?.map(task => [task.taskId, task]));
 return next.map(task => ({ ...task, money: mergeTaskMoney(old.get(task.taskId)?.money, task.money) }));
}
/** Where the first page's cursor is kept for `useWorkMoreTasks` (null: Code had no more). */
const NEXT_KEY = ["work", "tasks-next"] as const;
/** Where each page "Show more" loaded is kept, by the cursor that asked for it: a queue action on one of its tasks (queue-action-reads.ts) checks and re-reads that page, as it does the first page under ["work", "tasks"]. */
export const workTasksPageKey = (cursor: string) => ["work", "tasks-page", cursor] as const;
export function useWorkTasks(enabled = true, /** Today reads the list again on this interval while visible (react-query does not read a hidden tab). */ refetchInterval?: number) {
 const api = useWorkReads(), query = useQueryClient();
 return useQuery({ queryKey: ["work", "tasks"], retry: false, enabled, ...(refetchInterval === undefined ? {} : { refetchInterval }), queryFn: async () => { const page = await api.tasksPage(); query.setQueryData(NEXT_KEY, page.next ?? null); return acceptWorkTasks(query.getQueryData<ReadTask[]>(["work", "tasks"]), page.tasks); } });
}
/**
 * The Work list's "Show more": the first page (`useWorkTasks`) plus the pages the person asked for, each added after the ones before it and never twice (a task on two pages shows once).
 * Pages asked for are dropped when the first page's tasks change (a new task moves every later page), so no task is skipped; the person asks again. `hasMore` says Code has more than is loaded, so the list never claims a total.
 */
export function useWorkMoreTasks(first: readonly ReadTask[] | undefined) {
 const api = useWorkReads(), query = useQueryClient();
 const pageNext = useQuery({ queryKey: NEXT_KEY, enabled: false, staleTime: Infinity, gcTime: Infinity, queryFn: () => null as string | null }).data ?? undefined;
 const base = useMemo(() => (first ?? []).map(task => task.taskId).join(","), [first]);
 const [loaded, setLoaded] = useState<{ base: string; rows: ReadTask[]; next: string | undefined; cursors: string[] } | undefined>(undefined);
 const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
 const mine = loaded?.base === base ? loaded : undefined;
 // The loaded pages stay in the query cache while the list shows them (never fetched on their own: a refresh of everything leaves them as loaded).
 useQueries({ queries: (mine?.cursors ?? []).map(at => ({ queryKey: workTasksPageKey(at), enabled: false, staleTime: Infinity, retry: false, queryFn: async () => (await api.tasksPage(at)).tasks })) });
 const cursor = mine === undefined ? pageNext : mine.next;
 const tasks = useMemo(() => {
  if (first === undefined) return undefined;
  const seen = new Set(first.map(task => task.taskId));
  return [...first, ...(mine?.rows ?? []).filter(task => !seen.has(task.taskId) && seen.add(task.taskId))];
 }, [first, mine]);
 const loadMore = useCallback(async () => {
  if (cursor === undefined || state === "loading") return;
  setState("loading");
  try {
   const page = await api.tasksPage(cursor);
   query.setQueryData(workTasksPageKey(cursor), page.tasks);
   setLoaded(previous => ({ base, rows: [...(previous?.base === base ? previous.rows : []), ...page.tasks], next: page.next, cursors: [...(previous?.base === base ? previous.cursors : []), cursor] }));
   setState("idle");
  } catch { setState("failed"); }
 }, [api, base, cursor, query, state]);
 return { tasks, hasMore: cursor !== undefined, loading: state === "loading", failed: state === "failed", loadMore };
}
/** The tasks the person is involved in. Its own read, so a failure here never takes the person's own list with it. */
export function useInvolvedTasks(enabled = true) { const api = useWorkReads();return useQuery({ queryKey: ["work", "involved"], retry: false, enabled, queryFn: api.involved }); }
export function useTaskPlan(id: string | undefined) { const api = useWorkReads();return useQuery({ queryKey: ["work", "plan", id], retry: false, enabled: id !== undefined, queryFn: () => api.plan(id!) }); }
export function useTaskProof(id: string | undefined) { const api = useWorkReads();return useQuery({ queryKey: ["work", "proof", id], retry: false, enabled: id !== undefined, queryFn: () => api.proof(id!) }); }
export function useTaskEvents(id: string | undefined) { const api = useWorkReads();return useQuery({ queryKey: ["work", "events", id], retry: false, enabled: id !== undefined, queryFn: () => api.events(id!) }); }
export function useTaskComments(id: string | undefined) { const api = useWorkReads();return useQuery({ queryKey: ["work", "comments", id], retry: false, enabled: id !== undefined, queryFn: () => api.comments(id!) }); }
export function useOrgSpend(admin: boolean = true) { const api = useWorkReads();return useQuery({ queryKey: admin ? ["work", "org-spend"] : ["work", "org-spend", "member"], retry: false, queryFn: () => api.remainingUsd(admin) }); }

/** Where a row with Code's task view is listed, and how it reads: the six status words map to the list's groups one to one; the line is Code's headline; "needs" is the view's own action for this person. */
const VIEW_GROUPS: Readonly<Record<OneTaskView["status"], Group>> = { needs_you: "you", working: "run", queued: "run", waiting: "others", done: "done", stopped: "others" };
function viewRow(view: TaskRowView, base: Omit<WorkRow, "group" | "tone" | "need" | "line" | "waitingSince" | "stale">, now: Date): WorkRow {
 // A task whose machine is starting says only that (never Code's "Building. Running tests" headline, which is about a step that has not begun).
 const starting = base.task.status === "STARTING" && !waitsInLine(base.task) && (view.status === "working" || view.status === "queued");
 const mine = view.status === "needs_you" || (view.status === "stopped" && view.move.who === "you");
 const group: Group = mine ? "you" : VIEW_GROUPS[view.status];
 const tone: Tone = view.status === "needs_you" ? "wait" : view.status === "stopped" ? (mine ? "bad" : "idle") : view.status === "done" ? (view.outcome === "closed" ? "idle" : "ok") : view.status === "working" ? "run" : "idle";
 const waitingSince = view.wait?.since ?? base.task.updatedAt;
 return { ...base, group, tone, need: mine ? (view.stop?.action ?? view.action)?.label : undefined, line: starting ? MACHINE_START_WORDS : view.headline, waitingSince, stale: mine && now.getTime() - Date.parse(waitingSince) >= DAY_MS };
}
