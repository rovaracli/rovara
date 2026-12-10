import { DeveloperTaskViewSchema, mergeTaskMoney, parseTaskMoneyV1, parseTaskView, queuedLine, type OneTaskView, type TaskMoneyV1 } from "@agentx/contracts/web";
import { nextWords } from "../text/task-words.js";
import { startedFromText } from "./started-from.js";
import type { SessionIdentity } from "./session-safety.js";
// The Work page's read layer (Hybrid 1, the split inbox, DEC 223): contract v0 shapes (code-contract-v0.ts) turned into what the list, the step rail,
// the spec, the build activity and the proof table draw. Nothing here is invented: a field Code did not send is absent, and what the page says about a
// task is worked out from the workflow's stage and state, the pending decision card and the proof index, in fixed words.
import { useMemo } from "react";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProofItem, TaskView, WorkflowStage } from "@agentx/contracts/code-contract-v0";
import { useAppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";
import { quietRetryDelay, quietRetry, sessionWriteHost } from "./session-safety.js";
import type { ReadDecision } from "./decisions.js";
import { allPullsMerged, taskMerged } from "./task-merged.js";
import { endedWords } from "./ended-words.js";
import { rovaraWords } from "../text/rovara-words.js";
import { readDesign, type ReadDesign } from "./plan-design.js";
export { taskMerged };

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
 { group: "you", label: "Needs you" }, { group: "run", label: "Rovara is working" }, { group: "others", label: "Waiting on others" }, { group: "stopped", label: "Ended earlier" }, { group: "done", label: "Finished this week" },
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
 /** A failed advisory plan check, kept beside the plan rather than used as the task headline. */
 advisoryPlanFailure?: string | undefined;
 /** L4-U5: the one evidence line when Rovara re-checked the project's setup for this task (Code's fixed words); absent when there was no drift. */
 setupRecheck?: string | undefined;
 /** The step that stopped the task's own setup (Code's `setupFailure`: number, command, how it ended, the scrubbed end of its output); absent when the setup finished or Code does not send it. */
 setupFailure?: NonNullable<z.infer<typeof DeveloperTaskViewSchema.shape.setupFailure>> | undefined;
 money?: TaskMoneyV1 | undefined;
 startupReason?: "own-machine-starting" | "unknown" | undefined;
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
 /** Served pull request tracking says a required check is failing on an open pull request (Code's `mergeTracking`: `ci: "failing"` or named failing checks). Absent when nothing is served. */
 failedChecks?: true | undefined;
 /** ONE-PLAN 1210: Code's task view for this row, when Code sends one (read tolerantly). While it is here the list says its status word, headline and action and works out none of its own. */
 view?: OneTaskView | undefined;
 taskId: string; title: string; project: string; status: TaskView["status"] | undefined;
 workflow: { stage?: string; state?: string; revision?: number; path?: string; outcome?: string; blockReason?: string; round?: number; /** Whether Code's workflow holds a plan document: from `workflow.artifacts` (the task view) or Cloud's `planWritten`. Absent when the answer says nothing (a list row, an older Code). */ planWritten?: boolean; /** The approval phase of a Full task's planning (Code's `reviewPhase`): Requirements, then Design, then the plan itself. */ reviewPhase?: string; /** The kinds of documents the workflow holds (Code's `artifacts[].type`), so the steps panel names Requirements and Design only when they were made. Absent when the answer lists none. */ artifactTypes?: string[]; /** Code's workflow definition version: only "1.1.0" has the Understand and Plan check stages. */ definitionVersion?: string; /** A custom program or summary without definition/program evidence cannot confirm the built-in stage order. */ programmed?: true } | undefined;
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
 /** Ordered agent-run stages from the served task view, when that view includes the run reader. */
 run?: NonNullable<ReturnType<typeof DeveloperTaskViewSchema.parse>["run"]> | undefined;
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
// Read existing Code operation fields without adding a task contract or trusting unknown shapes.
const operationsReader = z.array(z.object({ kind: z.string(), status: z.string(), workflowMode: z.string().optional() }));
function advisoryPlanFailure(raw: Record<string, unknown>, state: unknown): string | undefined {
 const operations = operationsReader.safeParse(raw["operations"]);
 const failures = operations.success ? operations.data.filter(operation => operation.status === "FAILED" || operation.status === "INTERRUPTED") : [];
 if (!["FAILED", "RUNNING", "SUCCEEDED"].includes(str(raw["status"]) ?? "") || !["READY", "RUNNING", "WAITING", "BLOCKED"].includes(str(state) ?? "") || failures.length === 0 || !failures.every(operation => operation.kind === "task" && operation.workflowMode === "PLAN_CRITIQUE")) return undefined;
 const failure = isRecord(raw["failure"]) ? raw["failure"] : undefined;
 return str(failure?.["message"]) ?? "No reason was provided.";
}
/** One tracked pull request whose served checks are failing: still open, and CI reads "failing" or names failing checks. */
export function trackedCheckFailing(tracked: Record<string, unknown>): boolean {
 return tracked["state"] === "open" && (tracked["ci"] === "failing" || (Array.isArray(tracked["failingChecks"]) && tracked["failingChecks"].length > 0));
}
/** Whether the workflow holds a plan document: Cloud's `planWritten`, else the served `artifacts` list (a plan artifact exists or not). Undefined when neither is served. */
function planWrittenOf(workflow: Record<string, unknown>): boolean | undefined {
 const served = bool(workflow["planWritten"]);
 if (served !== undefined) return served;
 return Array.isArray(workflow["artifacts"]) ? records(workflow["artifacts"]).some(artifact => artifact["type"] === "plan") : undefined;
}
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
 const runResult = DeveloperTaskViewSchema.shape.run.safeParse(raw["run"]), run = runResult.success ? runResult.data : undefined;
 return {
  ...(raw["detail"] === "unread" ? { detailUnread: true as const } : {}),
  ...opt("setupFailure", DeveloperTaskViewSchema.shape.setupFailure.safeParse(raw["setupFailure"]).data),
  ...opt("setupRecheck", ((line) => (line !== undefined && line.length > 0 && line.length <= 600 && !/[\p{Cc}\p{Cf}]/u.test(line) ? line : undefined))(str(raw["setupRecheck"]))),
  hasThread: bool(raw["shared"]) === true || (isRecord(raw["share"]) && (str(raw["share"]["threadUrl"]) !== undefined || str(raw["share"]["threadTs"]) !== undefined)),
  money: ((money) => money?.taskId === taskId ? money : undefined)(parseTaskMoneyV1(raw["money"])),
  ...opt("view", parseTaskView(raw["view"])),
  taskId, sessionId: str(raw["sessionId"]), title, project, status: str(raw["status"]) as ReadTask["status"] | undefined,
  ...opt("advisoryPlanFailure", advisoryPlanFailure(raw, workflow?.["state"])),
  startupReason: DeveloperTaskViewSchema.shape.startupReason.safeParse(raw["startupReason"]).data,
  ...opt("queueLine", queueLineOf(raw)),
  ...opt("queueReason", queueReasonOf(raw)),
  ...opt("queueHolders", queueHoldersOf(raw)),
  ...opt("startedFrom", startedFromText(raw["startedFrom"])),
 ...opt("limitLoweredWords", ((words) => (words !== undefined && words.length > 0 && words.length <= 200 && !/[\p{Cc}\p{Cf}]/u.test(words) ? words : undefined))(str(raw["limitLoweredWords"]))),
  ...opt("queuePosition", ((position) => (position !== undefined && Number.isInteger(position) && position >= 1 ? position : undefined))(num(raw["queuePosition"]) ?? (isRecord(raw["queue"]) ? num(raw["queue"]["position"]) : undefined))),
  ...(raw["failedChecks"] === true || records(raw["mergeTracking"]).some(trackedCheckFailing) ? { failedChecks: true as const } : {}),
  ...(run === undefined ? {} : { run }),
  workflow: workflow === undefined ? undefined : { ...opt("stage", str(workflow["stage"])), ...opt("state", str(workflow["state"])), ...opt("revision", num(workflow["revision"])), ...opt("path", str(workflow["path"])), ...opt("outcome", str(workflow["outcome"])), ...opt("blockReason", str(workflow["blockReason"])), ...opt("round", num(workflow["round"])), ...opt("planWritten", planWrittenOf(workflow)), ...opt("reviewPhase", str(workflow["reviewPhase"])), ...opt("definitionVersion", str(workflow["definitionVersion"])), ...(Array.isArray(workflow["artifacts"]) ? { artifactTypes: records(workflow["artifacts"]).flatMap(artifact => { const type = str(artifact["type"]); return type === undefined ? [] : [type]; }) } : {}), ...(workflow["program"] !== undefined || workflow["programmed"] === true ? { programmed: true as const } : {}) },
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

export interface ReadCriterion { id: string; when: string; then: string; taskIds: string[] }
export interface ReadRequirement { id: string; title: string; criteria: ReadCriterion[] }
export interface ReadSpecTask { id: string; title: string; status: "todo" | "running" | "done" | "blocked"; criterionIds: string[] }
export interface ReadQuestion { questionId: string; text: string; options: Array<{ optionId: string; label: string }>; criterionId: string | undefined; defaultOptionId: string | undefined }
/** One check the plan will run, in the words Code's plan summary gave it: what it does, the requirements it proves, and what it should do before the change. */
export interface ReadPlannedCheck { id: string | undefined; label: string; does: string | undefined; direction: string | undefined; builtin: boolean; /** The requirement ids (claims) it proves. */ claims: string[]; /** Anything else it proves ("Not changing 1"), as Code worded it. */ other: string[] }
export interface ReadPlan {
 /** The versions of this document Code keeps (a plan rewritten after a review has more than one). Absent when Code names none. */
 versions?: number[] | undefined;
 /** The checks the plan will run, with the requirements each proves. Absent when Code's plan names none. */
 checkPlan?: ReadPlannedCheck[] | undefined;
 /** The plan's own ordered steps (its work breakdown), one title and a short description each. Absent when the plan has none. */
 steps?: Array<{ title: string; description: string | undefined }> | undefined;
 version: number | undefined; approved: boolean | undefined; headline: string | undefined; checks: string[]; estimate: string | undefined; runLimitUsd: number | undefined;
 requirements: ReadRequirement[]; tasks: ReadSpecTask[]; questions: ReadQuestion[];
 /** What the plan says it leaves alone ("Not changing"), one sentence each; absent when Code's plan names none. */
 notChanging?: string[] | undefined;
 /** The files the plan or design says it changes, what could go wrong, and the code its claims point at ("path:10-24"); each absent when Code's document names none. */
 files?: string[] | undefined;
 risks?: string[] | undefined;
 cited?: string[] | undefined;
 /** A design document's own design (Code API 1.26): approach, changes, trade-offs, risks and the requirements it covers. Absent from a design written before it, and from the requirements and the plan. */
 design?: ReadDesign | undefined;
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
  design: readDesign(body["design"]),
  versions: ((items) => (items.length === 0 ? undefined : items))(Array.isArray(body["versions"]) ? body["versions"].filter((entry): entry is number => typeof entry === "number" && Number.isInteger(entry) && entry > 0) : []),
  checkPlan: ((items) => (items.length === 0 ? undefined : items))(records(body["checkPlan"]).flatMap((check): ReadPlannedCheck[] => { const label = str(check["label"]);return label === undefined ? [] : [{ id: str(check["id"]), label, does: str(check["does"]), direction: str(check["direction"]), builtin: bool(check["builtin"]) === true, claims: strings(check["claims"]), other: strings(check["other"]) }]; })),
  steps: ((items) => (items.length === 0 ? undefined : items))(records(body["steps"]).flatMap(step => { const title = str(step["title"]);return title === undefined ? [] : [{ title, description: str(step["description"]) }]; })),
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
export interface ReadRequirementResult { id: string; result: string; basis?: string }
export function readProofRequirements(body: unknown): ReadProofRequirements | undefined {
 const sent = isRecord(body) ? body["requirements"] : undefined;
 if (!isRecord(sent)) return undefined;
 const total = num(sent["total"]), proven = num(sent["proven"]);
 if (total === undefined || proven === undefined || !Number.isInteger(total) || !Number.isInteger(proven) || proven < 0 || proven > total) return undefined;
 // Each requirement's result as Code sent it; a row with no id or result is left out (the page then says how many are not listed).
 const results = records(sent["results"]).flatMap(row => { const id = str(row["id"]), result = str(row["result"]), basis = str(row["basis"]); return id === undefined || result === undefined ? [] : [{ id: id.slice(0, 40), result: result.slice(0, 40), ...(basis === undefined ? {} : { basis: basis.slice(0, 40) }) }]; });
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

/** How Rovara handled a review comment in the version it wrote next (Code API 1.27): changed, not changed (with why), or it did not say. */
export interface ReadCommentHandled { outcome: "changed" | "not_changed" | "not_answered"; reason: string; version: number }
export interface ReadComment {
 commentId: string; author: string; text: string; at: string; resolved: boolean; anchor: string | undefined; replyTo: string | undefined;
 /** The document the comment is on, when Code names it. */ document?: "requirements" | "design" | "plan" | undefined;
 /** The version of the document the comment is on, when Code names it. */ version?: number | undefined;
 /** `review`: Rovara reads it when the owner presses Request changes. `note`: for people only, Rovara never reads it. Absent from an older Code: nothing is claimed. */ kind?: "review" | "note" | undefined;
 /** What Rovara did with a review comment in the next version. Absent until a new version answers. */ handled?: ReadCommentHandled | undefined;
}
/** What the reader is on the task, from Cloud's list: an owner or a People commenter may resolve and their comments are reviews; a People viewer reads only; `other` is a stored share or Slack channel reader (their comments are notes). */
export type CommentReaderRole = "owner" | "commenter" | "viewer" | "other";
export interface ReadCommentView { comments: ReadComment[]; role: CommentReaderRole | undefined }
const HANDLED_OUTCOMES = ["changed", "not_changed", "not_answered"] as const;
const handledOf = (value: unknown): ReadCommentHandled | undefined => {
 if (!isRecord(value)) return undefined;
 const outcome = HANDLED_OUTCOMES.find(name => name === value["outcome"]), version = num(value["version"]);
 return outcome === undefined || version === undefined ? undefined : { outcome, reason: str(value["reason"]) ?? "", version };
};
export function readComments(body: unknown): ReadComment[] {
 if (!isRecord(body) || !Array.isArray(body["comments"])) throw new Error("not a comment list");
 return records(body["comments"]).flatMap(comment => {
  const commentId = str(comment["commentId"]), text = str(comment["text"]), at = str(comment["at"]), author = isRecord(comment["author"]) ? str(comment["author"]["name"]) : undefined;
  if (commentId === undefined || text === undefined || at === undefined) return [];
  const kind = comment["kind"] === "review" || comment["kind"] === "note" ? comment["kind"] : undefined, version = num(comment["version"]), handled = handledOf(comment["handled"]);
  return [{ commentId, author: author ?? "Someone", text, at, resolved: comment["resolved"] === true, anchor: str(comment["anchor"]), replyTo: str(comment["replyTo"]), ...(comment["document"] === "requirements" || comment["document"] === "design" || comment["document"] === "plan" ? { document: comment["document"] } : {}), ...(version === undefined ? {} : { version }), ...(kind === undefined ? {} : { kind }), ...(handled === undefined ? {} : { handled }) }];
 });
}
/** The comments and what the reader is on the task. An older Cloud names no role: nothing is claimed about the reader. */
export function readCommentView(body: unknown): ReadCommentView {
 const comments = readComments(body), you = isRecord(body) && isRecord(body["you"]) ? body["you"]["role"] : undefined;
 const role = you === "owner" || you === "commenter" || you === "viewer" || you === "other" ? you : undefined;
 return { comments, role };
}

// ---- What a task is (the row) ----
const STAGE_STEP: Record<string, Step> = {
 UNDERSTAND: "request", PLAN: "spec", PLAN_CRITIQUE: "spec", PLAN_REVIEW: "spec", IMPLEMENT: "build", VERIFY: "proof", REVIEW: "proof", PULL_REQUEST: "pull_request", WAIT_FOR_MERGE: "pull_request", MERGED: "merged",
};
/**
 * The fixed order of the built-in workflow ("agentx-task-to-pr"): Code's WorkflowStageSchema (packages/contracts/src/task-workflow.ts:480-492), the order its engine moves a task through. CLOSED is not in it:
 * a closed task keeps no record of how far it got. A workflow that carries its own program (a custom recipe) does not follow this order.
 */
export const STAGE_ORDER = ["UNDERSTAND", "PLAN", "PLAN_CRITIQUE", "PLAN_REVIEW", "IMPLEMENT", "VERIFY", "REVIEW", "PULL_REQUEST", "WAIT_FOR_MERGE", "MERGED"] as const satisfies readonly WorkflowStage[];
/**
 * Whether the served stage and the fixed order prove a section finished: the task has started, its workflow is the built-in one, its served stage is one the order knows, and every stage of the section lies strictly before
 * that stage. Anything else (never started, unknown or closed stage, a custom program that may skip or reorder stages) proves nothing, so the section is not marked done (the rail shows it as a next step with no words under it).
 */
function sectionFinished(task: ReadTask, step: Step): boolean {
 const stage = STAGE_ORDER.findIndex(name => name === task.workflow?.stage);
 if (stage < 0 || task.status === "STARTING" || task.workflow?.programmed === true) return false;
 const own = Object.entries(STAGE_STEP).filter(([, owner]) => owner === step).map(([name]) => STAGE_ORDER.findIndex(candidate => candidate === name));
 return own.length > 0 && own.every(index => index >= 0 && index < stage);
}
export type SectionState = "done" | "attention" | "current" | "blocked" | "waiting" | "todo";
/**
 * The sections whose served results include a failure: a failing check on an open pull request (the served tracking) or a failed, current proof item. Only served data counts; nothing is guessed.
 * A section in this set is not finished even when the stage is past it: it needs attention.
 */
export function failedSections(task: ReadTask | undefined, proof?: ReadonlyArray<{ verdict: string; stale?: boolean | undefined }>): ReadonlySet<Step> {
 return new Set<Step>(task?.failedChecks === true || (proof ?? []).some(item => item.verdict === "fail" && item.stale !== true) ? ["proof"] : []);
}
/**
 * Only the served current workflow marks the current section. A section is finished when the served stage is past it in the fixed order and no served result in it failed; with a served failure it
 * "needs attention" instead. Section position alone proves nothing.
 */
export function sectionState(task: ReadTask | undefined, step: Step, failed?: ReadonlySet<Step>): SectionState {
 if (task === undefined) return "todo";
 if (STAGE_STEP[task.workflow?.stage ?? ""] !== step) return !sectionFinished(task, step) ? "todo" : failed?.has(step) === true ? "attention" : "done";
 const state = task.workflow?.state;
 if (state === "BLOCKED") return "blocked";
 // A task whose last run was only an advisory plan-check failure follows its open workflow (the header already says Running), so it has a current step like any running task.
 if (task.status !== "RUNNING" && task.status !== "SUCCEEDED" && !(task.status === "FAILED" && task.advisoryPlanFailure !== undefined)) return "todo";
 return state === "RUNNING" ? "current" : state === "WAITING" ? "waiting" : "todo";
}
/**
 * One step of "Where this task is", in the names of the project's How we work page (Understand, Plan, Plan check, Build, Check, Review, Pull request) plus the ones a task adds
 * (Request; Requirements and Design when a Full task made and asked about them; Plan approval). Only steps the served workflow shows happened or is at are listed; nothing is guessed.
 */
export interface TaskStepRow { id: string; name: string; state: SectionState; /** "Approved" on a step the person approved. */ approved?: true; /** Why a step needs attention, in the words the workflow served (a failed task's blocked reason), one line. */ reason?: string }
const PLAN_PHASES = ["REQUIREMENTS", "DESIGN", "IMPLEMENTATION_PLAN"] as const;
export function taskStepRows(task: ReadTask | undefined, failed?: ReadonlySet<Step>, planVersion?: number): TaskStepRow[] {
 if (task === undefined) return [];
 const workflow = task.workflow, stage = workflow?.stage, order = STAGE_ORDER.findIndex(name => name === stage);
 const started = workflow !== undefined && task.status !== "STARTING" && task.queueLine === undefined && task.queuePosition === undefined;
 // Done is only claimed where the served stage and the fixed order prove it (as `sectionFinished` does): never for a custom program, an unknown stage or a task that has not started.
 const reliable = order >= 0 && started && workflow.programmed !== true;
 // A pull request that was opened proves the build, the checks and the review ran before it, even for a row that cannot prove its stage order (a list row, or a Quick task whose definition the read omits): the task is at or past the pull request step and a pull request exists (G1204-63).
 const pullIndex = STAGE_ORDER.findIndex(name => name === "PULL_REQUEST"), prOpened = started && task.pullRequests.length > 0 && (order >= pullIndex || order < 0);
 const phase = workflow?.reviewPhase, phaseAt = PLAN_PHASES.findIndex(name => name === phase);
 const types = workflow?.artifactTypes ?? [];
 // Requirements and Design are steps of a Full task's planning, listed once made or being made.
 const hadRequirements = types.includes("requirements") || phase === "REQUIREMENTS", hadDesign = types.includes("design") || phase === "DESIGN";
 // A plan version Code served proves the planning steps ran, even on a row from the list (which omits the definition): the task read the request, wrote the plan and, from the plan review on, had it checked.
  const planServed = planVersion !== undefined && order >= STAGE_ORDER.findIndex(name => name === "PLAN_REVIEW");
  // Understand and Plan check exist only in the newer definition: listed when the row proves it (its version, or sitting at one of those stages). A row from the list does not name its definition, so it shows only the steps it can prove.
  const v2 = workflow?.definitionVersion === "1.1.0" || stage === "UNDERSTAND" || stage === "PLAN_CRITIQUE";
 const entries: Array<{ id: string; name: string; stages: readonly string[]; phase?: number }> = [
  ...(v2 ? [{ id: "understand", name: "Understand", stages: ["UNDERSTAND"] }] : []),
  ...(hadRequirements ? [{ id: "requirements", name: "Requirements", stages: ["PLAN"], phase: 0 }] : []),
  ...(hadDesign ? [{ id: "design", name: "Design", stages: ["PLAN"], phase: 1 }] : []),
  { id: "plan", name: "Plan", stages: ["PLAN"], phase: 2 },
  ...(v2 ? [{ id: "plan_check", name: "Plan check", stages: ["PLAN_CRITIQUE"] }] : []),
  { id: "plan_approval", name: "Plan approval", stages: ["PLAN_REVIEW"] },
  { id: "build", name: "Build", stages: ["IMPLEMENT"] },
  { id: "check", name: "Check", stages: ["VERIFY"] },
  { id: "review", name: "Review", stages: ["REVIEW"] },
  { id: "pull_request", name: "Pull request", stages: ["PULL_REQUEST", "WAIT_FOR_MERGE"] },
 ];
 const position = (entry: (typeof entries)[number]): number => {
  // The last stage of the step: it is finished only once the task is past all of them (the pull request step spans opening it and waiting for the merge).
  const last = Math.max(...entry.stages.map(name => STAGE_ORDER.findIndex(candidate => candidate === name)));
  return entry.phase === undefined || entry.stages[0] !== "PLAN" ? last : last + entry.phase / 10;
 };
 // Where the task is now, on the same scale: a Full task's planning stage is split by its approval phase.
 const nowAt = order < 0 ? (prOpened ? pullIndex : -1) : stage === "PLAN" && phaseAt >= 0 ? order + phaseAt / 10 : stage === "PLAN" ? order + 0.2 : order;
 const own = (entry: (typeof entries)[number]): boolean => entry.stages.includes(stage ?? "") && (entry.phase === undefined || stage !== "PLAN" || (phaseAt >= 0 ? entry.phase === phaseAt : entry.phase === 2));
 const rows: TaskStepRow[] = [{ id: "request", name: "Request", state: started ? "done" : "todo" }];
 // A failed task stopped at its current step: that step needs attention (a failed task whose only trouble was an advisory plan check keeps following its open workflow).
 const failedHere = task.status === "FAILED" && task.advisoryPlanFailure === undefined, blocked = workflow?.blockReason === undefined ? undefined : rovaraWords(workflow.blockReason.trim().split(/\r?\n/u)[0] ?? ""), reason = blocked === undefined || blocked === "" ? undefined : blocked.length > 160 ? blocked.slice(0, 157) + "..." : blocked;
 for (const entry of entries) {
  const at = position(entry), done = (reliable || prOpened || (planServed && started && at <= STAGE_ORDER.findIndex(name => name === "PLAN_REVIEW"))) && (nowAt > at || stage === "MERGED");
  let state: SectionState;
  if (done) state = entry.id === "check" && failed?.has("proof") === true ? "attention" : "done";
  // A closed or cancelled task is at no step, whatever workflow state it kept (a blocked step of a task someone closed is not waiting on anyone).
  else if (own(entry)) state = task.status === "CLOSED" || task.status === "CANCELLED" ? "todo" : failedHere ? "attention" : sectionState(task, STAGE_STEP[stage ?? ""] ?? "request");
  else state = "todo";
  rows.push({ id: entry.id, name: entry.name, state, ...(state === "done" && ["requirements", "design", "plan_approval"].includes(entry.id) ? { approved: true as const } : {}), ...(state === "attention" && failedHere && own(entry) && reason !== undefined ? { reason } : {}) });
 }
 return rows;
}
/** Which of "Where this task is" rows each of the five steps stands for (the step tabs and that list say the same thing, G1204-147). */
const STEP_ROWS: Record<Exclude<Step, "merged" | "closed">, readonly string[]> = {
 request: ["request"], spec: ["understand", "requirements", "design", "plan", "plan_check", "plan_approval"], build: ["build"], proof: ["check", "review"], pull_request: ["pull_request"],
};
/**
 * The state of each step tab, read from the rows of "Where this task is" so the two never disagree: a step is done when every row it stands for is done, otherwise the most pressing state among them
 * (needs attention, blocked, waiting, running). A step none of whose rows is listed is left out (the tab then reads its own state).
 */
export function stepStatesFromRows(rows: readonly TaskStepRow[]): Partial<Record<Exclude<Step, "merged" | "closed">, SectionState>> {
 const out: Partial<Record<Exclude<Step, "merged" | "closed">, SectionState>> = {};
 for (const [step, ids] of Object.entries(STEP_ROWS) as Array<[Exclude<Step, "merged" | "closed">, readonly string[]]>) {
  const mine = rows.filter(entry => ids.includes(entry.id));
  if (mine.length === 0) continue;
  out[step] = mine.every(entry => entry.state === "done") ? "done" : (["attention", "blocked", "waiting", "current"] as const).find(state => mine.some(entry => entry.state === state)) ?? "todo";
 }
 return out;
}
/** The sections the served stage proves finished and clean (in the order of STEPS). */
export function finishedSections(task: ReadTask | undefined, failed?: ReadonlySet<Step>): ReadonlyArray<(typeof STEPS)[number]> { return STEPS.filter(entry => sectionState(task, entry.step, failed) === "done"); }
const STAGE_WORDS: Record<string, string> = {
 UNDERSTAND: "Reading the request", PLAN: "Writing the spec", PLAN_CRITIQUE: "Checking the spec", PLAN_REVIEW: "Spec ready for review", IMPLEMENT: "Building", VERIFY: "Checking the change", REVIEW: "Reviewing the change", PULL_REQUEST: "Opening the pull request", WAIT_FOR_MERGE: "Pull request open",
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
/** What a merge card's row says. The list does not read whether the pull request still waits on another person's approval (the task page does), so it says what is true either way: the pull request is open (G1204-64). */
const MERGE_NEED = "Pull request open";
export function needWords(decision: ReadDecision, path: WorkRow["path"]): string {
 const kind = decision.card.kind;
 if (SPEC_KINDS.has(kind)) return path === "Quick spec" ? "Approve quick plan" : kind === "approve_requirements" ? "Approve the requirements" : kind === "approve_design" ? "Approve the design" : "Approve the plan";
 return ({ merge: MERGE_NEED, answer_question: "Question", choose_checks: "Check failed twice", approve_spend: "Spend request" } as Record<string, string>)[kind] ?? "Decide";
}
export function workRow(task: ReadTask, decision: ReadDecision | undefined, now: Date): WorkRow {
 const path: WorkRow["path"] = task.workflow?.path === "QUICK" ? "Quick spec" : task.workflow?.path === "STANDARD" ? "Full spec" : undefined, step = stepOf(task), stage = task.workflow?.stage, state = task.workflow?.state, quick = path === "Quick spec";
 const base = { id: task.taskId, title: task.title, project: task.project, path, step, updatedAt: task.updatedAt, age: ageLabel(task.updatedAt, now), task, decision, minutes: decision?.card.next.minutes };
 const waitingSince = decision?.card.createdAt ?? task.updatedAt, stale = now.getTime() - Date.parse(waitingSince) >= DAY_MS;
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
 if ((task.status === "FAILED" && task.advisoryPlanFailure === undefined) || task.status === "INTERRUPTED" || state === "BLOCKED") {
  const waited = now.getTime() - Date.parse(waitingSince), ended = endedWords(task);
  // Stopped for a week with nobody acting on it: it no longer asks for the person's attention. "Ended earlier" says how long, and Close or Continue are on its page.
  if (waited >= STOPPED_TO_EARLIER_DAYS * DAY_MS) return { ...base, ...none, group: "stopped", tone: "bad", line: ended.word + " " + ageLabel(waitingSince, now) + " ago" };
  return { ...base, group: "you", tone: "bad", need: ended.word, line: ended.line, waitingSince, stale: waited >= DAY_MS };
 }
 if (state === "WAITING" && stage === "PLAN_REVIEW") return { ...base, group: "you", tone: "wait", need: quick ? "Review plan" : "Review spec", line: stageLine("PLAN_REVIEW", quick)!, waitingSince, stale: now.getTime() - Date.parse(waitingSince) >= DAY_MS };
 if (state === "WAITING") return { ...base, ...none, group: "others", tone: "idle", line: stage === undefined ? "Waiting" : stageLine(stage, quick) ?? "Waiting" };
 // A task Rovara answered without changing code is "Answered", never "Finished" (Code outcome ANSWERED on the old shape: status SUCCEEDED; or its own ANSWERED status).
 if (task.outcome === "ANSWERED" || task.workflow?.outcome === "ANSWERED" || (task.status as string | undefined) === "ANSWERED") return { ...base, ...none, group: "done", tone: "ok", line: ANSWERED_ROW_WORDS };
 // A task whose own view the list could not read may be waiting between steps: it is not called finished.
 if (task.workflow === undefined && task.status === "SUCCEEDED" && task.detailUnread === true) return { ...base, ...none, group: "run", tone: "idle", line: "Open it to see its step" };
 if (state === "COMPLETE" || (task.workflow === undefined && task.status === "SUCCEEDED")) return { ...base, ...none, group: "done", tone: "ok", line: "Finished" };
 // Waiting in the person's line (Code 1.21): nothing runs yet and nothing is spent; the row says where it stands.
 if (waitsInLine(task) && task.queueLine !== undefined) return { ...base, ...none, group: "run", tone: "idle", line: task.queueLine };
 if (task.status === "STARTING") return { ...base, ...none, group: "run", tone: "idle", line: task.startupReason === "own-machine-starting" ? "Starting a machine for this task (about 3 minutes)" : "Starting" };
 return { ...base, ...none, group: "run", tone: isOpen(task) || task.status === "RUNNING" || task.advisoryPlanFailure !== undefined ? "run" : "idle", line: stage === undefined ? "Working" : stageLine(stage, quick) ?? "Working" };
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
  return [{ ...row, group: "involved" as const, need: undefined, stale: false, line: row.group === "you" && row.tone === "bad" ? (row.need === "Failed" ? "Failed" : "Stopped") : row.task.queueLine !== undefined && row.line === row.task.queueLine ? row.line.replace("one of your tasks finishes", "a place frees up") : row.line }];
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
  else if (mine.some(item => item.verdict === "fail" && !gaveNoVerdict(item))) state = "fail";
  else if (mine.some(item => item.stale)) state = "stale";
  else if (mine.every(item => item.verdict === "pass" && !gaveNoVerdict(item))) state = "pass";
  else state = "partly";
  return { criterion, items: mine, state };
 });
}
export function provenCount(rows: readonly ProofRowModel[]): [number, number] { return [rows.filter(row => row.state === "pass").length, rows.length]; }
/** Code's count is shown only with the list of requirements it counted (no list means no way to show which is which, so the page keeps its own criteria table and words). */
export const countedRequirements = (requirements: ReadProofRequirements | undefined): ReadProofRequirements | undefined => (requirements !== undefined && requirements.total > 0 && requirements.results.length > 0 ? requirements : undefined);
/** A check Code says gave no verdict on the change: it could not run, or it failed before the change too. It is neither a pass nor this change's failure. */
const gaveNoVerdict = (item: ReadProofItem): boolean => item.couldntRun !== undefined || item.alreadyFailing === true;
/** Why a requirement Code did not count as tested is not proven. "No check covered it" only when no check is linked to it: a linked check that ran, could not run or was already failing is said as that. */
function notTestedWhy(linked: readonly ReadProofItem[]): string {
 if (linked.length === 0) return "No check covered it.";
 if (linked.some(item => item.couldntRun !== undefined)) return "Its check couldn't run.";
 if (linked.some(item => item.alreadyFailing === true)) return "Its check was already failing before this change.";
 return linked.some(item => item.verdict === "pass") ? "Checked, but Rovara's count did not show it proven." : "Rovara's checks did not show it proven.";
}
/** What a requirement's result says in plain words: a short label, its tone, and why (a result that is not "proven" always says why, and a passing check is never called a pass here). */
export interface RequirementWords { tone: "ok" | "idle" | "bad" | "wait"; label: string; why: string }
export function requirementResultWords(result: ReadRequirementResult, linked: readonly ReadProofItem[] = []): RequirementWords {
 switch (result.result) {
  case "proven": return { tone: "ok", label: "Proven", why: result.basis === "file_content" ? "Proven by reading the file." : "Proven by its checks." };
  case "passed": return { tone: "idle", label: "Not proven", why: "Checked, but this kind of check can't prove it." };
  case "failed": return { tone: "bad", label: "Failed", why: "A check of it failed." };
  case "partly_tested": return { tone: "wait", label: "Partly tested", why: "Part of it was not checked." };
  case "not_tested": return { tone: "idle", label: "Not proven", why: notTestedWhy(linked) };
  default: return { tone: "idle", label: "Not proven", why: "Rovara's checks did not show it proven." };
 }
}
/** One row for every requirement Code counted: its words from the plan (the requirement's title, or a criterion's sentence; "Requirement <id>" when the plan shown does not name it), the checks that spoke to it, and Code's result. */
export interface RequirementRowModel { id: string; text: string; items: ReadProofItem[]; result: ReadRequirementResult; words: RequirementWords }
export function requirementRows(requirements: ReadProofRequirements, plan: readonly ReadRequirement[], items: readonly ReadProofItem[]): RequirementRowModel[] {
 const text = new Map<string, string>();
 for (const requirement of plan) { text.set(requirement.id, requirement.title); for (const criterion of requirement.criteria) if (!text.has(criterion.id)) text.set(criterion.id, criterion.then); }
 return requirements.results.map(result => { const mine = items.filter(item => item.criterionIds.includes(result.id)); return { id: result.id, text: text.get(result.id) ?? "Requirement " + result.id, items: mine, result, words: requirementResultWords(result, mine) }; });
}
/** How many requirements Code counted that its list does not show (the count never silently disagrees with the rows). */
export const requirementsNotListed = (requirements: ReadProofRequirements): number => Math.max(0, requirements.total - requirements.results.length);
/** The requirements line, with Code's own count (the pull request description's): "1 of 3 requirements proven by Rovara's checks". */
export function requirementsWords(requirements: ReadProofRequirements): string { return String(requirements.proven) + " of " + String(requirements.total) + " requirements proven by Rovara's checks"; }
/** A check is in progress: a criterion nothing has checked yet, whose plan item is running. Code's count does not move while it runs, so the page says so beside it. */
export const checksStillRunning = (rows: readonly ProofRowModel[]): boolean => rows.some(row => row.state === "running");

// ---- Hooks ----
/** `?version=N` for an earlier version of a document; the latest one when none is named. */
const versionQuery = (version: number | undefined): string => (version === undefined ? "" : "?version=" + String(version));
export function useWorkApi() {
 const host = useAppHost();
 return useMemo(() => {
  const api = createApiClient(host);
  const finalReplyApi = createApiClient(sessionWriteHost(host));
  const taskPath = (id: string) => "/v1/app/tasks/" + encodeURIComponent(id);
  return {
   tasks: () => api.get("/v1/app/sessions", { parse: readTaskList }),
   /** The tasks the person was added to (Cloud asks Code; an older Code that does not serve it answers an empty list). */
   involved: async (): Promise<ReadTask[]> => {
    try { return await api.get("/v1/app/involved", { parse: readTaskList }); }
    catch (failure) { if (failure instanceof ApiError && (failure.status === 404 || failure.status === 501)) return [];throw failure; }
   },
   plan: (id: string, version?: number) => api.get(taskPath(id) + "/documents/plan" + versionQuery(version), { parse: readPlan }),
   /** One stored document of the task (`requirements`, `design` or `plan`): a Full task has its requirements before any plan exists, so a card for them reads this and not the plan. */
   document: (id: string, name: "requirements" | "design" | "plan", version?: number) => api.get(taskPath(id) + "/documents/" + name + versionQuery(version), { parse: readPlan }),
   proof: (id: string) => api.get(taskPath(id) + "/evidence", { parse: readProofIndex }),
   events: (id: string) => api.get(taskPath(id) + "/events", { parse: readEvents }),
   comments: (id: string) => api.get(taskPath(id) + "/comments", { parse: readCommentView }),
   /** What is left of the company's budget this month (Cloud's own read, contract v0 `OrgSpendSummaryAddition`); undefined when Cloud does not serve it or the company has no budget. */
   remainingUsd: async (): Promise<number | undefined> => {
    try { return await api.get("/v1/app/org/spend", { parse: (body: unknown) => (isRecord(body) ? num(body["remainingUsd"]) : undefined) }); }
    catch (failure) { if (failure instanceof ApiError && (failure.status === 404 || failure.status === 501)) return undefined;throw failure; }
   },
   /**
    * Pins a comment to a passage of the plan (contract v0 `tasks.comments.create`: `anchor` is a criterion id, `replyTo` the comment it answers). Cloud does not forward
    * it yet, so it answers 501 and the passage says "not connected yet" in Cloud's words; the draft stays.
    */
   comment: (taskId: string, text: string, anchor: string, replyTo: string | undefined) => api.send("POST", taskPath(taskId) + "/comments", { requestId: crypto.randomUUID(), document: "plan", text, anchor, ...(replyTo === undefined ? {} : { replyTo }) }, { parse: (body: unknown) => body }, { retry: "never" }),
   /** "Continue in my tool" (contract v0 `tasks.continue`, `continue/publish-branch`): Code puts the task's branch where the person's own tool can take it. Not served yet: Cloud answers 501. */
   continueInTool: (taskId: string, requestId: string = crypto.randomUUID()) => finalReplyApi.send("POST", taskPath(taskId) + "/continue/publish-branch", { requestId }, { parse: (body: unknown) => body }, { retry: "never" }),
   /**
    * Answers the understanding questions on Cloud's session route (`POST /v1/app/sessions/{sessionId}/answers`, which Cloud sends to Code for the session's task). It needs
    * Cloud's session id (`ses_...`) and the round Code says is asked; without either, nothing is sent and the card says to answer on the task's session page.
    */
   /**
    * Answers Understand's questions from the list or Home (`POST /v1/app/tasks/{taskId}/answers`; Cloud sends them to Code's own answers route as the person, and Code decides who may).
    * The body is the session page's answer form's: the request id, the round and the workflow revision the row read, and the answers.
    */
   answerRound: (taskId: string, body: { requestId: string; round: number; revision: number; answers: Array<{ questionId: string; optionId?: string; text?: string }> }) => api.send("POST", taskPath(taskId) + "/answers", body, { parse: (raw: unknown) => raw }),
   answer: (task: Pick<ReadTask, "sessionId" | "workflow">, questionId: string, optionId: string) => task.sessionId === undefined || task.workflow?.round === undefined
    ? Promise.reject(new ApiError(409, "ANSWER_ON_SESSION_PAGE", "Answer this question on the task's session page."))
    : api.send("POST", "/v1/app/sessions/" + encodeURIComponent(task.sessionId) + "/answers", { requestId: crypto.randomUUID(), round: task.workflow.round, ...(task.workflow.revision === undefined ? {} : { revision: task.workflow.revision }), answers: [{ questionId, optionId }] }, { parse: (body: unknown) => body }, { retry: "never" }),
  };
 }, [host]);
}
export function acceptWorkTasks(previous: readonly ReadTask[] | undefined, next: ReadTask[]): ReadTask[] {
 const old = new Map(previous?.map(task => [task.taskId, task]));
 return next.map(task => ({ ...task, money: mergeTaskMoney(old.get(task.taskId)?.money, task.money) }));
}
export function useWorkTasks(enabled = true, identity?: SessionIdentity) {
 const api = useWorkApi(), query = useQueryClient(), key = identity === undefined ? ["work", "tasks"] : ["work", "tasks", identity.companyId, identity.personId];
 return useQuery({ queryKey: key, retry: (count, error: Error) => identity !== undefined && quietRetry(count, error), retryDelay: quietRetryDelay, enabled, queryFn: async () => { const next = await api.tasks(); return acceptWorkTasks(query.getQueryData<ReadTask[]>(key), next); } });
}
/** The tasks the person is involved in. Its own read, so a failure here never takes the person's own list with it. */
export function useInvolvedTasks(enabled = true) { const api = useWorkApi();return useQuery({ queryKey: ["work", "involved"], retry: false, enabled, queryFn: api.involved }); }
export function useTaskPlan(id: string | undefined) { const api = useWorkApi();return useQuery({ queryKey: ["work", "plan", id], retry: false, enabled: id !== undefined, queryFn: () => api.plan(id!) }); }
export function useTaskDocument(id: string | undefined, name: "requirements" | "design" | "plan", version?: number) { const api = useWorkApi();return useQuery({ queryKey: ["work", "document", name, id, ...(version === undefined ? [] : [version])], retry: false, enabled: id !== undefined, queryFn: () => api.document(id!, name, version) }); }
/** An earlier version of the plan (the latest is `useTaskPlan`); it reads only once `version` is named. */
export function useTaskPlanVersion(id: string | undefined, version: number | undefined) { const api = useWorkApi();return useQuery({ queryKey: ["work", "plan", id, version], retry: false, enabled: id !== undefined && version !== undefined, queryFn: () => api.plan(id!, version) }); }
export function useTaskProof(id: string | undefined) { const api = useWorkApi();return useQuery({ queryKey: ["work", "proof", id], retry: false, enabled: id !== undefined, queryFn: () => api.proof(id!) }); }
export function useTaskEvents(id: string | undefined) { const api = useWorkApi();return useQuery({ queryKey: ["work", "events", id], retry: false, enabled: id !== undefined, queryFn: () => api.events(id!) }); }
/** A task's comments and what the reader is on it come from one read; the two hooks share its cache entry. */
const useCommentView = <T,>(id: string | undefined, select: (view: ReadCommentView) => T) => { const api = useWorkApi();return useQuery({ queryKey: ["work", "comments", id], retry: false, enabled: id !== undefined, queryFn: () => api.comments(id!), select }); };
const commentsOf = (view: ReadCommentView) => view.comments, roleOf = (view: ReadCommentView) => view.role;
export const useTaskComments = (id: string | undefined) => useCommentView(id, commentsOf);
export const useCommentReaderRole = (id: string | undefined) => useCommentView(id, roleOf);
export function useOrgSpend() { const api = useWorkApi();return useQuery({ queryKey: ["work", "org-spend"], retry: false, queryFn: api.remainingUsd }); }
