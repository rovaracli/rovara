import { LIVE_FILTERS, ProjectOverviewReaderSchema, ProjectTasksReaderSchema, ProjectProfileSchema, TaskCloseActionSchema, TaskClosePreviewResponseSchema, SessionBoundCloseBodySchema } from "@agentx/contracts/web";
import { WorkflowFeedbackFindingsDecisionRequestSchema, WorkflowFeedbackReviewRetryRequestSchema } from "@agentx/contracts";
import { parseTaskMoneyV1 } from "./task-money.js";
// The web app's API routes (/v1/app/*, which the browser calls as /v1/web/*) that Cloud answers from Rovara Code, as
// the signed-in person. Each entry shapes Code's answer into the reader schema the app expects. The migration tracker
// lists every route and where it is answered from (PrepLabsAI/Rovara-cloud#1).
import type { CodeAccess, CodeClient } from "./code-client.js";
import type { CodeSession } from "./sessions.js";
import { newSessionId, type WorkSession, type WorkSessionStore, newMessageId } from "./work-sessions.js";
import { renameInSessions } from "./rename.js";
import { COMMENTS_PER_SESSION_MAX, commentText, commentView, commentsPage, timelineOf, timelinePage, type CodeTaskEvent } from "./conversation.js";
import { approvalUrl, blockedReview, blockedStepRetry, endedRunBlocked, feedbackChoice, followState, pausedAtLimit, reviewChoices, liveTile, sessionRunning, sessionStatus, sessionView, waitingPlan, type CodeTask, type SessionExtras } from "./session-view.js";
import { CLOSE_PREVIEW_NOT_SERVED, CORE_ACTION_WORDS, actOnCoreSession, codeSessionOf, isCodeRouteMissing, isCoreNotYet, noSession, pendingPlanCards, securityAcceptRefusal, type FindingsAccept } from "./core-task-actions.js";
import type { PresenceBoard } from "./presence.js";
import { CodeError, SignInEnded, slackWorkspaceHint } from "./code-client.js";
import { recordCloudAction, type CloudAuditStore } from "./audit-log.js";
import { CompanyAuditQueryRefused, codeEngineAuditSource, listCompanyAudit, parseCompanyAuditQuery } from "./company-audit.js";
import { LIST_PAGE, WORK_READS, detailedTasks } from "./work-reads.js";
import { EVIDENCE_FILE_ROUTES } from "./evidence-file-route.js";
import { BROWSER_EVIDENCE_ROUTES } from "./browser-evidence-routes.js";
import { COMMENT_ROUTES } from "./comment-routes.js";
import { TASK_READ_CONCURRENCY, UNLISTED_TASK_READS_MAX, WHOLE_TASK_READS_MAX, cachedTaskList, mapLimit } from "./task-list-cache.js";
import { ONBOARDING_ROUTES, signedInEmailOf } from "./onboarding-routes.js";
import { MEMBER_ROUTES } from "./member-routes.js";
import { PROJECT_LIFECYCLE_ROUTES } from "./project-lifecycle-routes.js";
import { PROJECT_CREATE_ROUTES, createProjects, isCreateProjectsBody } from "./project-create-routes.js";
import { AI_SPEND_ROUTES } from "./ai-spend-routes.js";
import { LEARNING_MODEL_ROUTES } from "./learning-model-routes.js";
import { AGENT_MODELS_ROUTES } from "./agent-models-routes.js";
import { EGRESS_ADDRESSES_ROUTES } from "./egress-addresses-routes.js";
import { VISION_CAL_TOKEN_ROUTES } from "./vision-cal-token-routes.js";
import { SETUP_CHECKLIST_ROUTES, projectSetupStatusOf } from "./setup-checklist-routes.js";
import { codeOwnerOf, openTaskByCodeId, openTaskByCodeSession } from "./open-task.js";
import { WIKI_ROUTES } from "./wiki-routes.js";
import { KNOWN_FAILING_ROUTES, knownFailingOverview } from "./known-failing-routes.js";
import { START_PREVIEW_ROUTES } from "./start-preview-routes.js";
import { ENVIRONMENT_ROUTES, LOCAL_AWS_ROUTES } from "./environment-routes.js";
import { WIKI_CORRECTION_ROUTES } from "./wiki-corrections-routes.js";
import { WIKI_SETUP_ROUTES } from "./wiki-setup-routes.js";
import { EVAL_CHECK_ROUTES } from "./eval-check-routes.js";
import { PROJECT_SECRETS_ROUTES } from "./project-secrets-routes.js";
import { ANSWERS_ROUTES } from "./answers-routes.js";
import { AGENT_DIRECTORY_ROUTES } from "./agent-directory-routes.js";
import { SYSTEM_RUNS_ROUTES } from "./system-runs-routes.js";
import { WIKI_AUTO_DEFAULT_ROUTES } from "./wiki-auto-default-routes.js";
import { AGENT_GUARDRAILS_ROUTES } from "./agent-guardrails-routes.js";
import { DESIGN_REVIEW_COMPANY_ROUTES } from "./design-review-company-routes.js";
import { PACKAGE_TOKEN_ROUTES } from "./package-tokens-routes.js";
import { CONNECTION_ROUTES } from "./connections-routes.js";
import { TASK_START_REQUEST_ROUTES } from "./task-start-request-routes.js";
import { GITHUB_DISCONNECT_PREVIEW_ROUTES } from "./github-disconnect-preview-routes.js";
import { MERGE_ROUTES } from "./merge-routes.js";
import { LESSONS_ROUTES } from "./lessons-routes.js";
import { KNOWLEDGE_SWITCH_ROUTES } from "./knowledge-switch-routes.js";
import { GRADUATION_ROUTES } from "./lessons-graduation-routes.js";
import { SKILLS_ROUTES } from "./skills-routes.js";
import { TASK_MESSAGE_ROUTES } from "./task-message-routes.js";
import { LESSONS_EXTRAS_ROUTES } from "./lessons-extras-routes.js";
import { HOW_WE_WORK_ROUTES } from "./how-we-work-routes.js";
import { PROJECT_RULES_ROUTES } from "./project-rules-routes.js";
import { FAKE_DOCS_ROUTES } from "./fake-docs-routes.js";
import { INBOX_ROUTES } from "./inbox-routes.js";
import { INBOX_HIDE_ROUTES } from "./inbox-hide.js";
import { PEOPLE_ROUTES, coOwnerOf } from "./people-routes.js";
import { REPORT_ROUTES } from "./report-routes.js";
import { SPEND_SPLIT_ROUTES } from "./spend-split-routes.js";
import { MEMBER_ROLE_INVALID, grantedAtOf, memberListExtras, memberRoleOf, memberRoleRefusal } from "./project-member-fields.js";
import { PEOPLE_LIMITS_ROUTES } from "./people-limits-routes.js";
import { REPORT_ACTION_ROUTES } from "./report-action-routes.js";
import { INTAKE_UPDATES_ROUTES } from "./intake-updates-routes.js";
import { TASK_LOG_ROUTES } from "./task-log-routes.js";
import { SESSION_DIFF_ROUTES } from "./session-diff-routes.js";
import { TASK_VIEW_ROUTES } from "./task-view-routes.js";
import { SESSION_ACTIVITY_ROUTES } from "./session-activity-routes.js";
import { SESSION_ASK_ROUTES } from "./session-ask-routes.js";
import type { CompanyBackend } from "./company-routes.js";
import { withdrawForMember, type ProductAiBackend } from "./product-ai-routes.js";
import { NOT_IN_COMPANY, accessOptionsFor, companyCaller, companyNameOf, companyOf, isCompanyAdmin, refused } from "./company-caller.js";
import { parseAnswersBody } from "./answers.js";
import { peopleConfirmAddress } from "./people-confirm.js";

/** The deployment's plan words. The company itself (its id and name) is never the deployment's: it comes from Code's access check (company-caller.ts). */
export interface OrgView { orgId: string; name: string; plan: string }

export interface RouteContext {
  network?: string | undefined;
  /** The route's method. Only a GET (a page read) may use Code's access answer kept for a short while; any other, or none, asks Code live (`accessOptionsFor`). */
  method?: Route["method"];
  client: CodeClient;
  session: CodeSession;
  /** The path's captured parts, decoded. */
  params: string[];
  query: URLSearchParams;
  body: unknown;
  org: OrgView;
  now: () => Date;
  /** Selected bounded readers retain one deadline across session-recovery attempts. */
  serverReadDeadline?: number;
  /** Cloud's sessions (phase 2). */
  work: WorkSessionStore;
  /** The address the app is served at, for session links. */
  origin: string;
  /** Who is looking at each session now (phase 2c). */
  presence: PresenceBoard;
  /** Cloud's company data (company-routes.ts); absent when this Cloud has none. */
  company?: CompanyBackend;
  /** Cloud's own audit records. Absent: the company audit answers 503, and a route that records a Cloud action has nowhere to record it. */
  audit?: CloudAuditStore;
  /** The project's product AI settings (product-ai-routes.ts); absent when this Cloud has none. */
  productAi?: ProductAiBackend;
  /** Fixed-shape server events; never log request bodies or answer content. */
  log?: (event: Record<string, unknown>) => void;
}

/** `file`: the answer is one file's bytes (an evidence picture) with the route's own fixed headers; `body` is then unused. */
export interface RouteAnswer { status: number; body: unknown; /** Headers the route chose to send (the task view's `etag`); never Code's headers as they came. */ headers?: Record<string, string>; file?: { contentType: string; bytes: Uint8Array; headers: Record<string, string> } }

export interface Route {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Matched against the path after /v1/web; capture groups become `params`. */
  path: RegExp;
  answer(context: RouteContext): Promise<RouteAnswer>;
}

const ok = (body: unknown): RouteAnswer => ({ status: 200, body });
/** The machine word of Code's error body (`{ error: { code } }`) when it is a plain upper-case word; never its message. */
const errorCodeOf = (body: unknown): string | undefined => {
  const code = typeof body === "object" && body !== null ? (body as { error?: { code?: unknown } }).error?.code : undefined;
  return typeof code === "string" && /^[A-Z][A-Z0-9_]{0,79}$/u.test(code) ? code : undefined;
};
const auditUnavailable: RouteAnswer = { status: 503, body: { error: { code: "AUDIT_UNAVAILABLE", message: "The company audit isn't available right now." } } };
const decisionsOff: RouteAnswer = { status: 404, body: { error: { code: "NOT_FOUND", message: "Decision cards aren't on Rovara Code yet." } } };
const projectNotFound: RouteAnswer = { status: 404, body: { error: { code: "PROJECT_NOT_FOUND", message: "That project doesn't exist, or you can't use it." } } };

/** A project's role for the person: an administrator maintains it, anyone else contributes. */
export function roleOf(access: string): "maintainer" | "contributor" {
  return access === "administrator" ? "maintainer" : "contributor";
}

const ROLE_OF_MEMBER: Record<string, "maintainer" | "contributor"> = { administrator: "maintainer", developer: "contributor" };

/** Code's project read (spec 065), or undefined for a project the person may not use. */
interface CodeProject { name: string; latestRevision: number; access: string; repositories: Array<{ name: string; url: string; defaultBranch: string; fullName?: string }> }

async function codeProject(context: RouteContext, name: string): Promise<CodeProject | undefined> {
  // Shared per login for a few seconds: the projects list, a project and its overview each read it, together on one tick. A write made through this client clears it. A project Code does not know is never kept past its caller.
  const path = `/v1/dev/client/projects/${encodeURIComponent(name)}`;
  try {
    return await cachedTaskList(context.client, context.session, path, () => context.client.json<CodeProject>(context.session, path));
  } catch (error) {
    if ((error as { status?: unknown }).status === 404) return undefined;
    throw error;
  }
}

function mine(access: CodeAccess, name: string): { name: string; access: string } | undefined {
  return access.projects.find((project) => project.name === name);
}

/**
 * Code's access answer (kept for a short while, code-client.ts `access`) and the person's project of that name in it. A kept answer that does not name the project is not trusted for "not found": a project made or
 * shared a moment ago (on another instance, or in Code) may be missing from it, so Code is asked again once before the page says the project is not theirs.
 */
async function accessWithProject(context: Pick<RouteContext, "client" | "session" | "method">, name: string): Promise<{ access: CodeAccess; project: { name: string; access: string } | undefined }> {
  let access = await context.client.access(context.session, accessOptionsFor(context)), project = mine(access, name);
  if (project === undefined && context.method === "GET") { access = await context.client.access(context.session);project = mine(access, name); }
  return { access, project };
}

/** A project as the app's lists show it (AppProjectSummarySchema). */
async function summary(context: RouteContext, name: string, access: string) {
  const [code, setup] = await Promise.all([codeProject(context, name), projectSetupStatusOf(context, name)]);
  return {
    name, status: "active", latestRevision: code?.latestRevision ?? 1, myRole: roleOf(access), setup,
    repositories: (code?.repositories ?? []).map((repository) => ({ name: repository.name, fullName: repository.fullName ?? repository.name, defaultBranch: repository.defaultBranch })),
  };
}

interface CodeRepositories {
  installations: Array<{ installationId: number; accountLogin: string; accountType: string; repositorySelection: string; status: string; repositories: Array<{ fullName: string; githubRepositoryId: number; private: boolean; defaultBranch: string }> }>;
}

/** Code's task view, version 2, as the app's session page reads it. */
const TASK_VIEW = { "x-agentx-task-view": "2" };

/** A feedback answer from Code that does not read as the contract (a different task, a missing field): nothing is assumed from it. */
const feedbackUnreadable: RouteAnswer = { status: 502, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara answered in an unexpected way. Check this task again." } } };
const sessionNotFound: RouteAnswer = { status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "That session doesn't exist, or you can't see it." } } };
const securityNotHere: RouteAnswer = { status: 409, body: { error: { code: "SECURITY_ACCEPT_NOT_HERE", message: CORE_ACTION_WORDS.securityNotHere } } };
const badRequest = (message: string): RouteAnswer => ({ status: 400, body: { error: { code: "CONFIG_INVALID", message } } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

async function readTask(context: RouteContext, taskId: string): Promise<CodeTask> {
  const { task } = await context.client.json<{ task: CodeTask }>(context.session, `/v1/dev/tasks/${encodeURIComponent(taskId)}`, { headers: TASK_VIEW });
  const { money: rawMoney, ...legacy } = task;
  const money = parseTaskMoneyV1(rawMoney);
  return { ...legacy, ...(money?.taskId === task.taskId ? { money } : {}) };
}

/** A whole-task read for Home, Live and a project's overview: shared per login for the client's `screenReadsKeptMs`, a minute by default (every open tab reads these on a timer); a write made through this client clears it. */
const readTaskShared = (context: RouteContext, taskId: string): Promise<CodeTask> =>
  cachedTaskList(context.client, context.session, `/v1/dev/tasks/${encodeURIComponent(taskId)}`, () => readTask(context, taskId), context.client.screenReadsKeptMs);

/**
 * The person's sessions as tasks, for Home, Live and a project's overview. The list read gives each task's row; a task is read whole only where the card needs it (`needsWholeTask`), or where the list has no row because Code does not serve the list
 * (then every task is read, as before). When the list is served, at most WHOLE_TASK_READS_MAX whole reads of tasks it holds are made for one request (a task past that is shown as its list row says it) and at most UNLISTED_TASK_READS_MAX of tasks it does not hold (older ones; the rest are left out). At most TASK_READ_CONCURRENCY at
 * once. A task Code no longer lets the person see is left out; one it answered "busy" twice keeps its list row when there is one, else is left out (never an error for the page).
 */
async function sessionTasksOf(context: RouteContext, records: readonly WorkSession[], listed: Map<string, CodeTask> | undefined): Promise<Array<{ record: WorkSession; task: CodeTask }>> {
  const me = context.session.access.developerId;
  let whole = 0, unlisted = 0;
  const read = await mapLimit(records, TASK_READ_CONCURRENCY, async (record) => {
    const row = listed?.get(record.taskId.toLowerCase());
    if (row !== undefined && (!needsWholeTask(row, record.owner.developerId === me) || whole >= WHOLE_TASK_READS_MAX)) return { record, task: row };
    if (listed !== undefined && row === undefined && unlisted >= UNLISTED_TASK_READS_MAX) return undefined;
    if (row === undefined) unlisted += 1; else whole += 1;
    try {
      return { record, task: await readTaskShared(context, record.taskId) };
    } catch (error) {
      if (error instanceof CodeError && (error.status === 403 || error.status === 404)) return undefined;
      if (error instanceof CodeError && error.status === 429) return row === undefined ? undefined : { record, task: row };
      throw error;
    }
  });
  return read.filter((entry): entry is { record: WorkSession; task: CodeTask } => entry !== undefined);
}

/** The session and its task, or undefined for a session Cloud doesn't have. Code decides whether the person may see the task. */
async function sessionAndTask(context: RouteContext): Promise<{ record: WorkSession; task: CodeTask } | undefined> {
  const record = await context.work.get(context.params[0]!);
  if (record === undefined) return undefined;
  const task = await readTask(context, record.taskId);
  return { record: await ownerFromCode(context, record, task), task };
}

/**
 * Code names the task's owner (`task.owner`, open-task.ts codeOwnerOf). When that is the person reading and the session still names someone else (a take-over the
 * person confirmed on Code's page after Code answered PENDING), the session now names them. Only ever the reader, only on Code's own word; best effort (a race keeps the record).
 */
async function ownerFromCode(context: RouteContext, record: WorkSession, task: CodeTask): Promise<WorkSession> {
  const owner = codeOwnerOf(task);
  const me = context.session.access.developerId;
  if (owner === undefined || owner.developerId !== me || record.owner.developerId === me) return record;
  const updated: WorkSession = { ...record, owner: { developerId: me, name: context.session.access.displayName }, revision: record.revision + 1 };
  delete updated.ownerUnresolved;
  // Best effort: a store that cannot be written now (a race, throttling) keeps the record and never costs the read.
  try { await context.work.put(updated); } catch (error) { if (error instanceof SignInEnded) throw error; return record; }
  return updated;
}

/** The reader, with the name they signed in with now: their own name on a session is always current (Rovara-cloud#39). */
const viewer = (context: RouteContext) => ({ developerId: context.session.access.developerId, name: context.session.access.displayName, ...(context.session.access.companyRole === undefined ? {} : { companyRole: context.session.access.companyRole }) });
const me = (context: RouteContext) => ({ developerId: context.session.access.developerId, name: context.session.access.displayName });

/** The session's followers and viewers for this person. */
const peopleOf = async (context: RouteContext, record: WorkSession) => ({ ...followState(record, context.session.access.developerId), viewingNow: await context.presence.viewing(record.sessionId, context.now().getTime()) });

/** Code's pending plan cards for this request's person, read once per request and only when needed (core-task-actions.ts). */
const planCardsRead = new WeakMap<RouteContext, Promise<ReadonlySet<string>>>();
/**
 * Audit 2026-11-18 item 6: what the session view needs beside the task. Only for the owner with a plan waiting: whether Code decides that plan on a card (a core task), so the
 * view links to the card on the session page and never to Cloud's approval page, which the core does not take.
 */
async function extrasOf(context: RouteContext, record: WorkSession, task: CodeTask): Promise<SessionExtras> {
  if (record.owner.developerId !== context.session.access.developerId) {
    // A live People co-owner may answer review findings, retry a blocked step, and (while the task is open) message Rovara or Stop it (Code checks again in the move).
    if ((reviewChoices(task) !== undefined || blockedStepRetry(task) !== undefined || pausedAtLimit(task) || feedbackChoice(task) || sessionRunning(task)) && await coOwnerOf(context, record)) return { coOwner: true };
    return {};
  }
  if (waitingPlan(task) === undefined) return {};
  let cards = planCardsRead.get(context);
  if (cards === undefined) planCardsRead.set(context, cards = pendingPlanCards(context.client, context.session));
  return (await cards).has(record.taskId.toLowerCase()) ? { planOnCard: true } : {};
}

/** Whether this person may make an owner's move on the session's task from Cloud: its owner, or a co-owner on Code's People list (Code checks again either way). */
const ownerOrCoOwner = async (context: RouteContext, record: WorkSession): Promise<boolean> =>
  record.owner.developerId === context.session.access.developerId || await coOwnerOf(context, record);

/**
 * Cloud's audit line for every accepted review finding set (owner rule G1206-256: every risk accept is logged): who, as what (`owner` or `co_owner`, the only people who may accept), on which task.
 * Written after Code took the accept (Code writes its own record), never in a way that undoes it: a store that is absent or fails leaves a log line, as the company routes do.
 */
async function recordFindingsAccept(context: RouteContext, record: WorkSession, role: "owner" | "co_owner"): Promise<void> {
  const companyId = record.companyId ?? companyOf(context.session.access)?.companyId;
  if (context.audit === undefined || companyId === undefined) return;
  try {
    await recordCloudAction(context.audit, { companyId, actor: { developerId: context.session.access.developerId, name: context.session.access.displayName, type: "person" }, action: "task.findings.accepted", via: "web", subject: `task:${record.taskId}`, project: record.project, detail: `role:${role}` }, context.now);
  } catch { console.log(JSON.stringify({ event: "cloud.audit_failed", action: "task.findings.accepted", companyId })); }
}

/** The session as the app reads it, for this person now. */
async function viewOf(context: RouteContext, record: WorkSession, task: CodeTask, people?: Awaited<ReturnType<typeof peopleOf>>) {
  return sessionView(record, task, viewer(context), context.origin, people, await extrasOf(context, record, task));
}

/**
 * The session, once Code has let the person read its task: its owner, or someone it is shared with who is still a member of the
 * project (spec 067). Code's own refusal (not found) reaches the app as the route's answer. The read asks for no events.
 */
async function readableSession(context: RouteContext): Promise<WorkSession | undefined> {
  const record = await context.work.get(context.params[0]!);
  if (record === undefined) return undefined;
  await context.client.json(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}?events=0`, { headers: TASK_VIEW });
  return record;
}

/** A comment's edit or deletion, by its author, on the revision they saw. */
async function changeComment(context: RouteContext, change: "edit" | "delete"): Promise<RouteAnswer> {
  const record = await readableSession(context);
  if (record === undefined) return sessionNotFound;
  const messages = record.messages ?? [];
  const comment = messages.find((message) => message.messageId === context.params[1]);
  if (comment === undefined || comment.deletedAt !== undefined) return { status: 404, body: { error: { code: "NOT_FOUND", message: "That comment isn't here any more." } } };
  if (comment.author.developerId !== context.session.access.developerId) return { status: 403, body: { error: { code: "FORBIDDEN", message: "You can change only your own comments." } } };
  const input = (context.body ?? {}) as { rev?: unknown; text?: unknown };
  const bodyIsEmpty = context.body === undefined || context.body === null
    || (typeof context.body === "object" && !Array.isArray(context.body) && Object.keys(context.body).length === 0);
  const queryRev = bodyIsEmpty ? context.query.get("rev") : null;
  const revision = input.rev ?? (queryRev !== null && /^[1-9]\d*$/u.test(queryRev) ? Number(queryRev) : undefined);
  if (revision !== comment.rev) return { status: 409, body: { error: { code: "CONFLICT", message: "This comment changed since you opened it. Refresh and try again." } } };
  const at = context.now().toISOString();
  let next = { ...comment, rev: comment.rev + 1 };
  if (change === "edit") {
    const text = commentText(input.text);
    if ("problem" in text) return badRequest(text.problem);
    next = { ...next, text: text.text, editedAt: at };
  } else {
    next = { ...next, deletedAt: at };
  }
  await context.work.put({ ...record, messages: messages.map((message) => (message.messageId === comment.messageId ? next : message)) });
  return ok(commentView(record.sessionId, next));
}

const FOLLOWERS_MAX = 200;
/** How many of the person's newest sessions Home reads from Code, and how many cards it answers (HOME_CARDS_MAX). */
const HOME_SESSIONS_READ = 20;
/** How many of a person's sessions in one project a page of the project's task list holds (the page that shows more asks for the next, `?cursor=`). */
export const PROJECT_TASKS_PAGE = 20;
const HOME_CARDS_MAX = 10;
const HOME_RANK = { plan: 0, spend_request: 1, failure: 1, pull_request: 2 } as const;

interface HomeCard {
  cardId: string; kind: keyof typeof HOME_RANK; title: string; reason: string; sessionId: string; at: string;
  buttons: Array<{ label: string; action: "open" | "confirm"; href: string; method: "GET" } | { label: string; action: "retry"; href: string; method: "POST" }>;
}

/**
 * Home's cards, from the sessions the person started (their newest few), each read from Code now: a plan waiting for them to review, a
 * failed run, an open pull request. A card goes away when its task moves on; none is dismissible yet. A task Code no longer lets the
 * person see is left out.
 */
/**
 * The person's own sessions in `project` (a page of PROJECT_TASKS_PAGE, newest first, from `offset`), each with its task read from Code now. Sessions shared with them are not listed yet: Cloud indexes sessions by who started them.
 * `next` is the offset of the following page, when there is one (U1: the page named the newest 20 and nothing past them).
 */
async function projectTasksOf(context: RouteContext, project: string, offset = 0, money = true): Promise<{ tasks: Array<{ record: WorkSession; task: CodeTask }>; next?: number }> {
  const me = context.session.access.developerId;
  const all = (await context.work.startedBy(me)).filter((record) => record.project === project);
  const records = all.slice(offset, offset + PROJECT_TASKS_PAGE), next = offset + PROJECT_TASKS_PAGE < all.length ? offset + PROJECT_TASKS_PAGE : undefined;
  // One list read gives the rows (the running tiles are made from them, as Live's are), and only this project's: Code reads the detail of the rows the filter keeps, not of the person's 50 newest tasks everywhere. The list has no `setupFailure`, so the newest finished-starting task, the one the Environment tab's result is about, is read whole (one read, not one per task); only the first page asks.
  const tasks = await sessionTasksOf(context, records, records.length === 0 ? undefined : await listedTasks(context, { project, money }));
  if (offset > 0) return { tasks, ...(next === undefined ? {} : { next }) };
  const startedAt = (task: CodeTask): string => (typeof task.createdAt === "string" ? task.createdAt : task.updatedAt);
  const newest = [...tasks].filter(({ task }) => task.status !== "STARTING").sort((a, b) => startedAt(b.task).localeCompare(startedAt(a.task)))[0];
  if (newest === undefined) return { tasks, ...(next === undefined ? {} : { next }) };
  try {
    const whole = await readTaskShared(context, newest.record.taskId);
    return { tasks: tasks.map((entry) => (entry === newest ? { record: entry.record, task: whole } : entry)), ...(next === undefined ? {} : { next }) };
  } catch (error) {
    if (error instanceof CodeError && [403, 404, 429].includes(error.status)) return { tasks, ...(next === undefined ? {} : { next }) };
    throw error;
  }
}

/** The project page's running sessions: those of `tasks` that are still going, newest first. */
async function runningOf(context: RouteContext, tasks: ReadonlyArray<{ record: WorkSession; task: CodeTask }>) {
  const running = tasks.filter((entry) => sessionRunning(entry.task));
  return (await mapLimit(running, TASK_READ_CONCURRENCY, async ({ record, task }) => liveTile(record, task, viewer(context), context.origin, await peopleOf(context, record), await extrasOf(context, record, task))))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * How the setup ended on the person's newest task in the project (the Environment tab says it beside what Get ready proved): the step that stopped it when it did not finish, nothing more when it did.
 * A task still starting has no result yet, so the next older one speaks; none: undefined.
 */
function latestSetupOf(tasks: ReadonlyArray<{ record: WorkSession; task: CodeTask }>) {
  const newest = [...tasks].filter(({ task }) => task.status !== "STARTING").sort((a, b) => b.task.createdAt.localeCompare(a.task.createdAt))[0];
  if (newest === undefined) return undefined;
  const failure = newest.task["setupFailure"] as { stage?: unknown; step?: unknown; command?: unknown } | undefined;
  const stage = failure?.stage === "readiness" ? "readiness" : "setup";
  const step = typeof failure?.step === "number" && Number.isInteger(failure.step) && failure.step >= 1 ? failure.step : undefined;
  const command = typeof failure?.command === "string" && failure.command.length > 0 ? failure.command.slice(0, 120) : undefined;
  return { sessionId: newest.record.sessionId, title: newest.task.title.slice(0, 300) || "Task", at: newest.task.createdAt, ...(failure === undefined || step === undefined ? {} : { failure: { stage, step, ...(command === undefined ? {} : { command }) } }) };
}

/**
 * The person's own tasks from Code's detailed list (one read, Code #1045), by task id, as the task view would say the parts Home reads; undefined when Code refuses the list or
 * does not serve the detail (Home then reads each session's task as before). An ended sign-in is not swallowed.
 */
async function listedTasks(context: RouteContext, only: { project?: string; money?: boolean } = {}): Promise<Map<string, CodeTask> | undefined> {
  let found: Awaited<ReturnType<typeof detailedTasks>>;
  try {
    found = await detailedTasks(context.client, context.session, 1, LIST_PAGE, undefined, context.client.screenReadsKeptMs, only);
  } catch (error) {
    if (error instanceof CodeError) return undefined;
    throw error;
  }
  if (!found.served) return undefined;
  const byId = new Map<string, CodeTask>();
  for (const row of found.rows) {
    const task = row as Partial<CodeTask>;
    if (typeof task.taskId === "string" && typeof task.title === "string" && typeof task.project === "string" && typeof task.status === "string" && typeof task.updatedAt === "string") byId.set(task.taskId.toLowerCase(), task as CodeTask);
  }
  return byId;
}

/** Whether Home needs the task's whole view for this person's card: a plan waiting for its owner's review, or a review stop its owner moves on (the list row has neither's details). */
/** A list row that says its task waits in its person's line (Code 1.21, `statusView` queued) but not its place: the task view carries the place, so the whole task is read. */
const queuedWithoutPlace = (task: CodeTask): boolean => task.queue === undefined && (task as { statusView?: { state?: unknown } }).statusView?.state === "queued";
const needsWholeTask = (task: CodeTask, owner: boolean): boolean => queuedWithoutPlace(task) || (owner && sessionStatus(task) === "needs_person"
  && ((task.workflow?.stage === "PLAN_REVIEW" && task.workflow.state === "WAITING") || (task.workflow?.stage === "REVIEW" && task.workflow.state === "BLOCKED")));

/**
 * Code's fixed refusal sentences for a Retry that has nothing to start, each thrown as 400 CONFIG_INVALID before a round is admitted or a step started: the step is already running again, there is nothing to retry,
 * the task waits at its limit or for spend, the task is closed, the workspace is not ready. An older Code words some of them differently: those stay unconfirmed, as before.
 */
export const PAUSED_AT_LIMIT_REFUSAL_WORDS = "This task is paused at its limit, so there is nothing to retry. Choose Keep going to add more (when the company's limit for one task leaves room), or close the task.";
export const RETRY_REFUSAL_WORDS: readonly string[] = [
  "There is nothing to retry: the task is not blocked at a step Rovara can run again.",
  "This step is already running again. Nothing more to do: it shows its progress on the task page.",
  // Code's sentence for a task paused at its limit (Code PR 1935, owner-round.ts PAUSED_AT_LIMIT_REFUSAL). A contract-drift text rule pins it.
  PAUSED_AT_LIMIT_REFUSAL_WORDS,
  "This task is waiting for more spend to be approved. Sending it on cannot skip that approval.",
  "This task is closed. Start a new one.",
  "The workspace is not ready yet. Try again in a moment.",
];

async function homeCards(context: RouteContext): Promise<{ cards: HomeCard[]; total: number }> {
  const me = context.session.access.developerId;
  const sessions = (await context.work.startedBy(me)).slice(0, HOME_SESSIONS_READ);
  const origin = context.origin.replace(/\/+$/u, "");
  // One list read for the person's tasks; a task is read on its own only where the card needs its whole view, or where the list did not have it. No card draws a cost, so the list is asked without it (`money=0`, U1): the
  // same read as Today's and the Work list's, so all three share one call to Code (task-list-cache.ts).
  const listed = sessions.length === 0 ? undefined : await listedTasks(context, { money: false });
  const read = await sessionTasksOf(context, sessions, listed);
  const cards: HomeCard[] = [];
  for (const { record, task } of read) {
    const title = (task.title.trim() === "" ? "Task" : task.title).slice(0, 300);
    const open = { label: "Open session", action: "open" as const, href: `${origin}/s/${record.sessionId}`, method: "GET" as const };
    const card = (kind: HomeCard["kind"], reason: string, buttons: HomeCard["buttons"]) =>
      cards.push({ cardId: `${kind}:${record.sessionId}`, kind, title, reason, sessionId: record.sessionId, at: task.updatedAt, buttons });
    const status = sessionStatus(task);
    if (record.owner.developerId === me && waitingPlan(task) !== undefined) {
      // A core task's plan is decided on its decision card, which the session page shows (audit 2026-11-18 item 6); any other plan on Cloud's approval page.
      const onCard = (await extrasOf(context, record, task)).planOnCard === true;
      card("plan", `The plan for ${task.project} is waiting for your review.`, [onCard ? { label: "Review plan", action: "open", href: open.href, method: "GET" } : { label: "Review plan", action: "confirm", href: approvalUrl(origin, record.sessionId), method: "GET" }, open]);
    } else if (record.owner.developerId === me && blockedReview(task) !== undefined) {
      // Rovara-cloud#15: stopped at review, which only its owner can move on. Shown as a stop, with Code's reason and, when Code would take it, Retry reviews.
      const blocked = blockedReview(task)!;
      card("failure", blocked.reason, [...(blocked.retry === undefined ? [] : [{ label: "Retry reviews", action: "retry" as const, href: `${origin}/v1/app/sessions/${record.sessionId}/retry`, method: "POST" as const }]), open]);
    } else if (pausedAtLimit(task)) {
      // A pause is not a failure: the task reached its limit and waits for Keep going (its owner or a co-owner) or for the task to be closed. Its own line, never "stopped before it finished".
      card("spend_request", `The work in ${task.project} is paused at its limit. It has not failed.`, [open]);
    } else if (status === "failed" || endedRunBlocked(task)) {
      card("failure", `The work in ${task.project} stopped before it finished.`, [open]);
    } else {
      const pullRequest = (task.pullRequests ?? []).find((entry) => entry.state === "open" && typeof entry.url === "string" && /^https:\/\//u.test(entry.url));
      if (pullRequest !== undefined && status !== "stopped") {
        card("pull_request", `A pull request in ${task.project} is ready for review.`, [{ label: "Open pull request", action: "open", href: pullRequest.url!, method: "GET" }, open]);
      }
    }
  }
  cards.sort((a, b) => HOME_RANK[a.kind] - HOME_RANK[b.kind] || b.at.localeCompare(a.at));
  return { cards: cards.slice(0, HOME_CARDS_MAX), total: cards.length };
}

/** How many of the person's newest sessions the Live wall reads (LIVE_PAGE_MAX of the contract). */
const LIVE_SESSIONS_READ = 100;

/**
 * The Live wall (`GET /v1/app/live`): the tasks the person started that are still open, newest first, each as a tile with what they may do (the Close button reads `close`). Only their own
 * sessions are listed (Cloud indexes sessions by who started them), so the "team" filter is empty. One list read from Code gives the tasks, each tile drawn from its list row (a task the list does not hold is left out; a plan
 * that waits shows no Approve button here, the session page has it). A task that is closed (Code's CLOSED status) is not on the wall.
 */
async function liveWall(context: RouteContext, filter: string, project: string | undefined): Promise<{ tiles: ReturnType<typeof liveTile>[] }> {
  if (filter === "team") return { tiles: [] };
  const sessions = (await context.work.startedBy(context.session.access.developerId)).filter((record) => project === undefined || record.project === project).slice(0, LIVE_SESSIONS_READ);
  const listed = sessions.length === 0 ? undefined : await listedTasks(context);
  // The tiles are drawn from the list rows (no whole-task read each). Only a Code that does not serve the list is read task by task, as before. The list is one page (the newest LIST_PAGE tasks), so an open session it does not
  // hold (an older one still waiting) is read on its own, at most UNLISTED_TASK_READS_MAX of them (`sessionTasksOf`): it is never silently missing from the wall.
  let read: Array<{ record: WorkSession; task: CodeTask }>;
  if (listed === undefined) read = await sessionTasksOf(context, sessions, listed);
  else {
    // A row that says its task waits in line but not its place (`queuedWithoutPlace`) is read whole too: the place is what the "line is full" list orders and cancels by.
    const apart = new Map((await sessionTasksOf(context, sessions.filter((record) => { const row = listed.get(record.taskId.toLowerCase()); return row === undefined || queuedWithoutPlace(row); }), listed)).map((entry) => [entry.record.sessionId, entry]));
    read = sessions.flatMap((record) => { const task = listed.get(record.taskId.toLowerCase()), entry = apart.get(record.sessionId) ?? (task === undefined ? undefined : { record, task }); return entry === undefined ? [] : [entry]; });
  }
  const open = read.filter((entry) => sessionStatus(entry.task) !== "stopped")
    .filter(({ task }) => filter === "needs_me" ? ["needs_person", "paused"].includes(sessionStatus(task)) : filter === "failed" ? sessionStatus(task) === "failed" : true);
  const tiles = await mapLimit(open, TASK_READ_CONCURRENCY, async ({ record, task }) => liveTile(record, task, viewer(context), context.origin, await peopleOf(context, record), await extrasOf(context, record, task)));
  return { tiles: tiles.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) };
}

/** Code 1.21's start answer for a task that waits in line: `queued: true`, its place and the titles ahead of it. Anything Code did not send as exactly that is left out (the task started). */
function queuedAnswerOf(started: { queued?: unknown; position?: unknown; aheadOf?: unknown }): { queued?: true; position?: number; aheadOf?: string[] } {
  if (started.queued !== true || typeof started.position !== "number" || !Number.isInteger(started.position) || started.position < 1) return {};
  const ahead = Array.isArray(started.aheadOf) ? started.aheadOf.filter((title): title is string => typeof title === "string").slice(0, 20).map((title) => title.slice(0, 320)) : [];
  return { queued: true, position: started.position, aheadOf: ahead };
}

export const ROUTES: Route[] = [
  {
    // One-plan 6.2: the project's profile (what Rovara can read, build, test, run and see of CI, per repo), for the Setup tab. Code owns it (`GET /v1/dev/projects/<p>/profile`) and decides who
    // may read it. Read tolerantly: a capability that does not read is left out (the page says "Not checked yet"). A Code that does not serve it yet answers 501 NOT_ON_CODE_YET, a designed absence.
    method: "GET", path: /^\/projects\/([^/]+)\/profile$/u,
    answer: async (context) => {
      const project = context.params[0]!;
      if ((await accessWithProject(context, project)).project === undefined) return projectNotFound;
      try {
        const read = ProjectProfileSchema.safeParse(await context.client.json<unknown>(context.session, `/v1/dev/projects/${encodeURIComponent(project)}/profile`));
        return read.success ? ok(read.data) : { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Rovara has not checked this project yet." } } };
      } catch (error) {
        if (error instanceof CodeError && (error.status === 404 || error.status === 501)) return { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Rovara has not checked this project yet." } } };
        throw error;
      }
    },
  },
  {
    // Project machine size: member reads; SET is a stored choice; Code decides who may make it.
    method: "GET", path: /^\/projects\/([^/]+)\/machine-size$/u,
    answer: async (context) => {
      const project = context.params[0]!;
      if ((await accessWithProject(context, project)).project === undefined) return projectNotFound;
      try { return ok(await context.client.json<Record<string, unknown>>(context.session, `/v1/dev/projects/${encodeURIComponent(project)}/machine-size`)); }
      catch (error) {
        if (error instanceof CodeError) {
          const answered = (error.body as { error?: { code?: unknown; message?: unknown } } | undefined)?.error;
          if (error.status === 501 || answered?.code === "NOT_AVAILABLE_HERE" || error.status === 404 && answered?.code === "NOT_FOUND" && answered.message === "route not found") return { status: 501, body: { status: "not_set_up", message: "Machine size suggestions are not set up on Rovara Code yet." } };
          if (error.status === 404 && answered?.code === "NOT_FOUND" && answered.message === "project not found") return projectNotFound;
        }
        throw error;
      }
    },
  },
  {
    method: "POST", path: /^\/projects\/([^/]+)\/machine-size$/u,
    answer: async (context) => {
      const project = context.params[0]!;
      if ((await accessWithProject(context, project)).project === undefined) return projectNotFound;
      const rowId = (context.body as { rowId?: unknown } | undefined)?.rowId;
      if (typeof rowId !== "string") return badRequest("Choose one of the listed machine sizes.");
      try { return ok(await context.client.json<Record<string, unknown>>(context.session, `/v1/dev/projects/${encodeURIComponent(project)}/machine-size`, { method: "POST", body: { rowId } })); }
      catch (error) {
        if (error instanceof CodeError) {
          const answered = (error.body as { error?: { code?: unknown; message?: unknown } } | undefined)?.error;
          if (error.status === 501 || answered?.code === "NOT_AVAILABLE_HERE" || error.status === 404 && answered?.code === "NOT_FOUND" && answered.message === "route not found") return { status: 501, body: { status: "not_set_up", message: "Machine size suggestions are not set up on Rovara Code yet." } };
          if (error.status === 404 && answered?.code === "NOT_FOUND" && answered.message === "project not found") return projectNotFound;
        }
        throw error;
      }
    },
  },
  {
    // GET /v1/app/me (AppMeResponseSchema): the person and their company from Code's access check made now. No company: NOT_IN_COMPANY.
    method: "GET", path: /^\/me$/u,
    answer: async (context) => {
      const who = await companyCaller(context);
      // No company yet: still the sign-in's CSRF value, so the onboarding pages (creating a company) can send their one change.
      if (refused(who)) return who === NOT_IN_COMPANY ? { status: who.status, body: { ...(who.body as object), csrf: context.session.csrf } } : who;
      const { session, org } = context;
      return ok({
        csrf: session.csrf,
        // Not chosen only when Code says so; the app then asks once what teammates should call the person.
        developer: { id: who.developerId, name: who.name, orgRole: who.companyRole, nameChosen: who.access.nameChosen !== false },
        org: { orgId: who.companyId, name: companyNameOf(who), plan: org.plan },
        identities: [{ provider: "oidc", linkedAt: session.signedInAt, lastSignInAt: session.signedInAt }],
      });
    },
  },
  {
    // GET /v1/app/me/sign-in-workspace (L4-SIGNIN): the Slack workspace id of THIS sign-in, when it was a Slack sign-in, so the browser can remember it as
    // "the last workspace" (a localStorage hint for the next Sign in with Slack), and the person's name for the identity strip. From the sign-in's own access check (Code's record, kept on the session);
    // no call to Code, no company needed. Only a workspace id leaves, and only for the signed-in browser's own sign-in.
    method: "GET", path: /^\/me\/sign-in-workspace$/u,
    answer: async ({ session }) => {
      const slackTeamId = slackWorkspaceHint((session.access as { slackTeamId?: unknown } | undefined)?.slackTeamId);
      // The person's name, for the identity strip on the pages with no company ("Signed in as <name>"). It is the name Code's access check gave at sign-in; a person with none gets none.
      const displayName = (session.access as { displayName?: unknown } | undefined)?.displayName;
      const name = typeof displayName === "string" && displayName.trim() !== "" && displayName.length <= 200 ? { name: displayName } : {};
      // AUTH-P1: how this sign-in signed in, its verified email and (Slack) its workspace's name, as Code's access check named them (Code API 1.42). Each is dropped unless it has exactly the expected shape, and
      // nothing else of the access answer leaves. The identity strip shows them; an older Code names none, and the strip says only "Signed in".
      const seen = session.access as { signInMethod?: unknown; signInEmail?: unknown; slackTeamName?: unknown } | undefined;
      const method = seen?.signInMethod === "slack" || seen?.signInMethod === "github" || seen?.signInMethod === "oidc" ? { method: seen.signInMethod } : {};
      const email = signedInEmailOf(typeof seen?.signInEmail === "string" ? seen.signInEmail : null);
      const workspaceName = typeof seen?.slackTeamName === "string" && seen.slackTeamName.trim() !== "" && seen.slackTeamName.length <= 100 && !/[\p{Cc}\p{Cf}]/u.test(seen.slackTeamName) ? seen.slackTeamName : undefined;
      return ok({ ...name, ...(slackTeamId === undefined ? {} : { slackTeamId }), ...method, ...(email === undefined ? {} : { email }), ...(workspaceName === undefined ? {} : { workspaceName }) });
    },
  },
  {
    // PUT /v1/app/me/name (SetMyNameBodySchema): the person's own name, stored in Code (PrepLabsAI/Rovara#634), which checks it. Only the name is passed on.
    method: "PUT", path: /^\/me\/name$/u,
    answer: async ({ client, session, body, work }) => {
      const name = (body as { name?: unknown } | undefined)?.name;
      if (typeof name !== "string") return { status: 400, body: { error: { code: "CONFIG_INVALID", message: "name: give a name of 1 to 80 characters." } } };
      const answer = await client.json<{ name: string; nameChosen: true }>(session, "/v1/dev/me/name", { method: "PUT", body: { name } });
      // The session keeps Code's access answer from sign-in; /me reads it, so it takes the new name now.
      session.access = { ...session.access, displayName: answer.name, nameChosen: true };
      session.changed = true;
      // Rovara-cloud#39: the sessions this person started take the new name too, for everyone who reads them. Best effort: the name is already saved.
      await renameInSessions(work, session.access.developerId, answer.name).catch(() => 0);
      return ok({ name: answer.name, nameChosen: true });
    },
  },
  {
    // GET /v1/app/nav (AppNavSchema): projects come from Code on every load, so a grant or revoke shows at once.
    method: "GET", path: /^\/nav$/u,
    answer: async (context) => {
      const who = await companyCaller(context);
      if (refused(who)) return who;
      const { access } = who;
      // The count of what waits on the person comes from /v1/app/home (the sidebar reads it after the app opens): reading Code's tasks here made every page load wait for it.
      return ok({
        me: { developerId: who.developerId, name: who.name, orgRole: who.companyRole, nameChosen: access.nameChosen !== false },
        org: { name: companyNameOf(who) },
        projects: access.projects.slice(0, 50).map((project) => ({ name: project.name, agents: [], myRole: roleOf(project.access) })),
        shared: { agents: [], sessions: [] },
        // Each turns on as its routes move to Code (phase 2 onwards). Admin: a company owner or admin, never the install administrator.
        features: { localAgents: false, usage: false, admin: isCompanyAdmin(who.companyRole), chains: false, notices: false, describe: false },
      });
    },
  },
  {
    // GET /v1/app/home: what needs the person, from their sessions' tasks in Code.
    method: "GET", path: /^\/home$/u,
    answer: async (context) => ok(await homeCards(context)),
  },
  {
    method: "GET", path: /^\/projects$/u,
    answer: async (context) => {
      const access = await context.client.access(context.session, accessOptionsFor(context));
      // At most TASK_READ_CONCURRENCY projects at once: each is two reads of Code, and a person in many projects made them all together.
      return ok({ projects: await mapLimit(access.projects, TASK_READ_CONCURRENCY, (project) => summary(context, project.name, project.access)) });
    },
  },
  {
    // POST /v1/app/projects (CreateProjectBodySchema): Code's client project create (spec 065b). A retried requestId answers the same project.
    method: "POST", path: /^\/projects$/u,
    answer: async (context) => {
      // Guided onboarding PR 10: several repositories (one project, or one each) are project-create-routes.ts; the one-repository body below is unchanged.
      if (isCreateProjectsBody(context.body)) return createProjects(context);
      const { client, session, body, now } = context;
      const input = (body ?? {}) as { requestId?: string; repository?: string; name?: string; setupCommand?: string; testCommand?: string; setupCommands?: string[]; testCommands?: string[]; wikiAuto?: unknown };
      const earlier = input.requestId === undefined ? undefined : session.created?.[input.requestId];
      if (earlier !== undefined) return ok({ duplicate: true, project: { definition: { name: earlier.name }, registeredAt: earlier.at } });
      const list = (single?: string, many?: string[]) => many ?? (single?.trim() ? [single.trim()] : undefined);
      const setupCommands = list(input.setupCommand, input.setupCommands), testCommands = list(input.testCommand, input.testCommands);
      const created = await client.json<{ name: string }>(session, "/v1/dev/client/projects", {
        method: "POST",
        body: { repository: input.repository, ...(input.name ? { name: input.name } : {}), ...(setupCommands ? { setupCommands } : {}), ...(testCommands ? { testCommands } : {}), ...(typeof input.wikiAuto === "boolean" ? { wikiAuto: input.wikiAuto } : {}) },
      });
      const at = now().toISOString();
      if (input.requestId !== undefined) {
        session.created = { ...session.created, [input.requestId]: { name: created.name, at } };
        session.changed = true;
      }
      return { status: 201, body: { duplicate: false, project: { definition: { name: created.name }, registeredAt: at } } };
    },
  },
  {
    // GET /v1/app/tasks/{task}/loaded-knowledge[/…] and /lessons: what the agent loaded and the lessons it used are not on Code yet. The app reads a
    // 404 as "nothing recorded" (and hides the lessons), where any other answer shows "could not be loaded".
    method: "GET", path: /^\/tasks\/[^/]+\/(?:loaded-knowledge(?:\/.*)?|lessons)$/u,
    answer: () => Promise.resolve({ status: 404, body: { error: { code: "NOT_FOUND", message: "This isn't recorded on Rovara Code yet." } } }),
  },
  {
    // POST /v1/app/realtime/token: live updates are not on Code yet. The app reads a 404 here as "live updates are off" and reads its screens again
    // every minute while the page is in view, where any other answer would keep it reconnecting.
    method: "POST", path: /^\/realtime\/token$/u,
    answer: () => Promise.resolve({ status: 404, body: { error: { code: "NOT_FOUND", message: "Live updates aren't on Rovara Code yet." } } }),
  },
  {
    // GET /v1/app/live (LiveResponseSchema): the person's open tasks, for the start box's "close one" list and the agent page's current work.
    method: "GET", path: /^\/live$/u,
    answer: async (context) => {
      const filter = context.query.get("filter") ?? "all", project = context.query.get("project") ?? undefined;
      if (!(LIVE_FILTERS as readonly string[]).includes(filter)) return badRequest("Choose one of the listed filters.");
      return ok(await liveWall(context, filter, project));
    },
  },
  {
    // GET /v1/app/decisions (DecisionCardsViewReaderSchema): Code's decision cards, passed through as Code built them: each card carries the digest Code
    // checks when the person acts. Code serves them on its own `/v1/app/decisions` (core host, the same strict card shapes as contracts decision-card-tabs.ts);
    // Cloud used to ask `/v1/dev/client/decisions`, which Code never served (L4-MF1 side finding, 2026-11-17). A Code that does not serve the route
    // (an older one, or the core off), its 404 or 501 becomes the 404 the app reads as "cards are switched off": it shows none, and Home's plan, failure and
    // pull-request cards still show, where any other answer would show as an error.
    method: "GET", path: /^\/decisions$/u,
    answer: async ({ client, session }) => {
      try {
        return ok(await client.json<unknown>(session, "/v1/app/decisions"));
      } catch (error) {
        if (error instanceof CodeError && (error.status === 404 || error.status === 501)) return decisionsOff;
        throw error;
      }
    },
  },
  {
    // POST /v1/app/decisions/{kind}/{subject}/{approve|request-changes|reject|evidence-opened}: one card, one request (contract v0 `decisions.act`; Code's own
    // path is `/v1/app/decisions/...`, not the contract row's historical `/v1/dev/client/decisions/...`). Code checks
    // the digest the person was shown (409 CHANGE_STALE when the card changed), the card's risk and who may decide; its answer, refusals included, reaches the
    // app unchanged. Only `?merging=1` and `?tab=` of the query go on.
    method: "POST", path: /^\/decisions\/([A-Za-z0-9_]+)\/([A-Za-z0-9_-]{1,150})\/(approve|request-changes|reject|evidence-opened)$/u,
    answer: async (context) => {
      const { client, session, params, query, body, log } = context;
      const [kind, subject, action] = params as [string, string, string];
      const requestId = typeof body === "object" && body !== null && !Array.isArray(body) ? (body as { requestId?: unknown }).requestId : undefined;
      if (typeof requestId !== "string" || !UUID.test(requestId)) return badRequest("requestId must be a UUID.");
      // Spend (Keep going, a plan's price) is answered by the task's owner or a People co-owner only; an admin who is not on the task may not (owner rule). Cloud holds the line before Code is asked; Code checks again. A task Cloud has no session for is Code's alone to judge.
      if (kind === "approve_spend" && action === "approve") {
        const record = await context.work.byTask(subject) ?? (subject === subject.toLowerCase() ? undefined : await context.work.byTask(subject.toLowerCase()));
        if (record !== undefined && !await ownerOrCoOwner(context, record)) return { status: 403, body: { error: { code: "FORBIDDEN", message: `Only ${record.owner.name} or a co-owner can approve more spending on this task.` } } };
      }
      const forwarded = new URLSearchParams();
      if (query.get("merging") === "1") forwarded.set("merging", "1");
      const tab = query.get("tab");
      if (tab === "requirements" || tab === "design") forwarded.set("tab", tab);
      const suffix = forwarded.size === 0 ? "" : `?${forwarded.toString()}`;
      // One fixed-shape line per decision write (APPROVE-STUCK-1201: a press that ended without a final answer left nothing in the logs): the action, the card kind, Code's status and error code. Never the path's subject, the body or a token.
      const logged = (status: number, code?: string): void => { log?.({ event: "cloud.decision_action", action, kind, status, ...(code === undefined ? {} : { code }) }); };
      try {
        const answer = ok(await client.json<unknown>(session, `/v1/app/decisions/${encodeURIComponent(kind)}/${encodeURIComponent(subject)}/${action}${suffix}`, { method: "POST", body }));
        logged(answer.status);
        return answer;
      } catch (error) {
        if (error instanceof CodeError) logged(error.status, errorCodeOf(error.body) ?? "UNKNOWN");
        else logged(0, error instanceof Error ? error.name.slice(0, 40) : "UNKNOWN");
        throw error;
      }
    },
  },
  {
    // GET /v1/app/projects/{p}/overview (ProjectOverviewSchema).
    method: "GET", path: /^\/projects\/([^/]+)\/overview$/u,
    answer: async (context) => {
      const name = context.params[0]!;
      const { access, project } = await accessWithProject(context, name);
      if (project === undefined) return projectNotFound;
      const role = roleOf(project.access);
      const membership = companyOf(access);
      const canEditSettings = role === "maintainer" || isCompanyAdmin(membership?.companyRole);
      // U1 (the front door): `?tasks=0` is the project's frame (its name, repositories, what the reader may do) without its task list, which is its own read (`/projects/{p}/tasks`): the page and the Give work box draw as soon as the
      // frame arrives instead of after Code's slow task list. Without it (an older page) the overview carries the tasks as before.
      const frameOnly = context.query.get("tasks") === "0";
      // The reads do not depend on each other: they run together, so the page waits for the slowest, not for the sum.
      const [code, setup, knownFailing, { running, latestSetup }] = await Promise.all([codeProject(context, name), projectSetupStatusOf(context, name),
        membership !== undefined && canEditSettings ? knownFailingOverview(context, name) : Promise.resolve(undefined),
        frameOnly ? Promise.resolve({ running: [] as Awaited<ReturnType<typeof runningOf>>, latestSetup: undefined }) : projectTasksOf(context, name).then(async ({ tasks }) => ({ running: await runningOf(context, tasks), latestSetup: latestSetupOf(tasks) }))]);
      const overview = {
        project: {
          name, status: "active", ...(code === undefined ? {} : { latestRevision: code.latestRevision }),
          repositories: (code?.repositories ?? []).slice(0, 20).map((repository) => ({ fullName: repository.fullName ?? repository.name, defaultBranch: repository.defaultBranch })),
          setup, channels: [],
        },
        you: { role, canStartWork: true, canEditSettings, canViewSpend: false },
        ...(knownFailing === undefined ? {} : { knownFailing }),
        agents: [],
        running,
        ...(latestSetup === undefined ? {} : { latestSetup }),
      };
      const parsed = ProjectOverviewReaderSchema.safeParse(overview);
      if (!parsed.success) {
        const fields = [...new Set(parsed.error.issues.map(issue => issue.path[0]).filter((field): field is string => typeof field === "string" && ["project", "you", "agents", "running", "budget", "learning", "orgId", "knownFailing"].includes(field)))];
        context.log?.({ event: "cloud.response_shape_failure", fields });
      }
      return ok(overview);
    },
  },
  {
    // GET /v1/app/projects/{p}/tasks (ProjectTasksSchema): the reader's tasks in the project, a page of PROJECT_TASKS_PAGE (`?cursor=` asks for the next), as the overview's `running` tiles. It is the overview's slow part, read apart so the page draws without waiting for it.
    method: "GET", path: /^\/projects\/([^/]+)\/tasks$/u,
    answer: async (context) => {
      const name = context.params[0]!;
      const cursor = context.query.get("cursor");
      const offset = cursor === null ? 0 : /^[1-9][0-9]{0,3}$/u.test(cursor) ? Number(cursor) : undefined;
      if (offset === undefined) return badRequest("cursor: not a cursor this list gave.");
      const { project } = await accessWithProject(context, name);
      if (project === undefined) return projectNotFound;
      // Without `?money=1` the rows come without their cost (the slow part of Code's list, and the part the tiles' cost line can wait for); the page asks again with it once the tiles are drawn.
      const { tasks, next } = await projectTasksOf(context, name, offset, context.query.get("money") === "1");
      const body = { running: await runningOf(context, tasks), ...(offset === 0 && latestSetupOf(tasks) !== undefined ? { latestSetup: latestSetupOf(tasks) } : {}), ...(next === undefined ? {} : { next: String(next) }) };
      const parsed = ProjectTasksReaderSchema.safeParse(body);
      if (!parsed.success) context.log?.({ event: "cloud.response_shape_failure", fields: ["tasks"] });
      return ok(body);
    },
  },
  {
    // GET /v1/app/projects/{p} (AppProjectDetailSchema). Settings stay empty until project setup is on Code (PrepLabsAI/Rovara#604).
    method: "GET", path: /^\/projects\/([^/]+)$/u,
    answer: async (context) => {
      const name = context.params[0]!;
      const { project } = await accessWithProject(context, name);
      if (project === undefined) return projectNotFound;
      return ok({ ...await summary(context, name, project.access), settings: { setupCommands: [], testCommands: [], devcontainer: null, allowedDomains: [] }, createdAt: "", createdBy: { developerId: "", name: "" } });
    },
  },
  {
    // GET /v1/app/projects/{p}/members: Code's client members (spec 065a), with the fields of Code API 1.47 (who may be added, as which role; project-member-fields.ts).
    method: "GET", path: /^\/projects\/([^/]+)\/members$/u,
    answer: async ({ client, session, params }) => {
      const body = await client.json<{ members?: Array<{ developerId: string; name: string; role: string; grantedAt?: unknown }> }>(session, `/v1/dev/client/projects/${encodeURIComponent(params[0]!)}/members`);
      return ok({ members: (body.members ?? []).map((member) => ({ developerId: member.developerId, name: member.name, role: ROLE_OF_MEMBER[member.role] ?? "contributor", source: "grant", ...(grantedAtOf(member) === undefined ? {} : { grantedAt: grantedAtOf(member) }) })), ...memberListExtras(body) });
    },
  },
  {
    // PUT /v1/app/projects/{p}/members/{who}: no body adds a contributor; `{ role }` adds or sets the role (a maintainer is a project's administrator grant). Code decides who may, keeps one maintainer, and words its own refusals.
    method: "PUT", path: /^\/projects\/([^/]+)\/members\/([^/]+)$/u,
    answer: async (context) => {
      const { client, session, params, body } = context;
      const role = memberRoleOf(body);
      if (role === null) return MEMBER_ROLE_INVALID;
      // PRODUCT-EVAL-APPROVER-REREAD: the person's role in the project changes, so their eval approvals stop counting first.
      const withdrawal = await withdrawForMember(context, params[1]!, { project: params[0]! });
      if ("status" in withdrawal) return withdrawal;
      let answer: { developerId: string; outcome?: string; projectRole?: unknown };
      try {
        answer = await client.json<{ developerId: string; outcome?: string; projectRole?: unknown }>(session, `/v1/dev/client/projects/${encodeURIComponent(params[0]!)}/members/${encodeURIComponent(params[1]!)}`, { method: "PUT", ...(role === undefined ? {} : { body: { role } }) });
      } catch (error) {
        const said = memberRoleRefusal(error);
        if (said !== undefined) return said;
        throw error;
      }
      await withdrawal.after();
      const now = answer.projectRole === "maintainer" || answer.projectRole === "contributor" ? answer.projectRole : role ?? "contributor";
      return ok({ member: { developerId: answer.developerId, role: now }, ...(typeof answer.outcome === "string" && /^[a-z_]{1,30}$/u.test(answer.outcome) ? { outcome: answer.outcome } : {}) });
    },
  },
  {
    method: "DELETE", path: /^\/projects\/([^/]+)\/members\/([^/]+)$/u,
    answer: async (context) => {
      const { client, session, params } = context;
      // PRODUCT-EVAL-APPROVER-REREAD: a person leaving a project keeps no eval approval (withdrawn before Code removes them).
      const withdrawal = await withdrawForMember(context, params[1]!, { project: params[0]! });
      if ("status" in withdrawal) return withdrawal;
      const answer = await client.json<{ developerId: string; outcome: string }>(session, `/v1/dev/client/projects/${encodeURIComponent(params[0]!)}/members/${encodeURIComponent(params[1]!)}`, { method: "DELETE" });
      await withdrawal.after();
      return ok({ developerId: answer.developerId, removed: answer.outcome === "revoked" });
    },
  },
  {
    // GET /v1/app/github/installations: the GitHub accounts Code's GitHub App is installed on (spec 065b).
    method: "GET", path: /^\/github\/installations$/u,
    answer: async ({ client, session }) => {
      const body = await client.json<CodeRepositories>(session, "/v1/dev/client/repositories");
      return ok({ installations: body.installations.map((entry) => ({ installationId: entry.installationId, accountLogin: entry.accountLogin, accountType: entry.accountType, repositorySelection: entry.repositorySelection, status: entry.status })) });
    },
  },
  {
    // GET /v1/app/github/repositories?installation=N: that account's repositories, marked when a project already uses one.
    method: "GET", path: /^\/github\/repositories$/u,
    answer: async (context) => {
      const body = await context.client.json<CodeRepositories>(context.session, "/v1/dev/client/repositories");
      const installation = body.installations.find((entry) => String(entry.installationId) === context.query.get("installation"));
      if (installation === undefined) return { status: 404, body: { error: { code: "NOT_FOUND", message: "That GitHub account isn't connected." } } };
      const used = new Map<string, string>();
      for (const project of context.session.access.projects) {
        for (const repository of (await codeProject(context, project.name))?.repositories ?? []) {
          if (repository.fullName !== undefined) used.set(repository.fullName.toLowerCase(), project.name);
        }
      }
      return ok({ repositories: installation.repositories.map((repository) => ({ ...repository, ...(used.has(repository.fullName.toLowerCase()) ? { project: used.get(repository.fullName.toLowerCase()) } : {}) })) });
    },
  },
  {
    // POST /v1/app/projects/{p}/code: start work. Code starts a Quick task (or a Full one when the body names `path: "full"`; plan, code, checks, draft pull request); Cloud keeps a
    // session for it. A retried requestId answers the same session without asking Code again.
    method: "POST", path: /^\/projects\/([^/]+)\/code$/u,
    answer: async (context) => {
      const input = (context.body ?? {}) as { requestId?: unknown; input?: { text?: unknown } };
      if (typeof input.requestId !== "string" || !UUID.test(input.requestId)) return badRequest("requestId must be a UUID.");
      const text = typeof input.input?.text === "string" ? input.input.text.trim() : "";
      if (text === "") return badRequest("Say what the work is.");
      // Lead 4 J3 (DEC 173): the start box may name the path it suggested ("quick" or "full"); absent is Quick, as it always was. Anything else is refused.
      const path = (context.body as { path?: unknown } | undefined)?.path;
      if (path !== undefined && path !== "quick" && path !== "full") return badRequest("The path is quick or full.");
      // The person's company now (DEC 253z): no company, no work; the answer also refreshes the company the new session is stamped with.
      const who = await companyCaller(context);
      if (refused(who)) return who;
      const earlier = await context.work.byRequest(input.requestId);
      const project = context.params[0]!;
      if (earlier !== undefined) {
        const task = await readTask(context, earlier.taskId);
        // A retry of a start that queued answers the task's place in line as it is now.
        const waiting = task.queue === undefined ? {} : queuedAnswerOf({ queued: true, position: task.queue.position, aheadOf: task.queue.aheadOf });
        return { status: 201, body: { task, ...waiting, sessionId: earlier.sessionId, sessionUrl: `${context.origin.replace(/\/+$/u, "")}/s/${earlier.sessionId}` } };
      }
      const started = await context.client.json<{ task: CodeTask; queued?: unknown; position?: unknown; aheadOf?: unknown }>(context.session, "/v1/dev/tasks", {
        method: "POST", headers: TASK_VIEW,
        body: { requestId: input.requestId, project, instructions: text, workflow: true, workflowPath: path === "full" ? "FULL" : "QUICK", client: "Rovara Cloud" },
      });
      const person = { developerId: context.session.access.developerId, name: context.session.access.displayName };
      const record: WorkSession = { sessionId: newSessionId(), taskId: started.task.taskId, project, startedBy: person, owner: person, createdAt: context.now().toISOString(), revision: 1 };
      await context.work.put(record, input.requestId);
      // Code 1.21: every open-task place of the person was taken, so the task waits in line (it has a session, so its page and its Cancel work). Only Code's place in line is passed on.
      return { status: 201, body: { task: started.task, ...queuedAnswerOf(started), sessionId: record.sessionId, sessionUrl: `${context.origin.replace(/\/+$/u, "")}/s/${record.sessionId}` } };
    },
  },
  {
    // POST /v1/app/tasks/{taskId}/open (K2): the Cloud session of a Code task, made on the first open by anyone Code lets read the task (open-task.ts).
    // The answer is { sessionId, sessionUrl }; a refusal from Code, and a task Cloud cannot open, answer the same SESSION_NOT_FOUND 404.
    method: "POST", path: /^\/tasks\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})\/open$/u,
    answer: openTaskByCodeId,
  },
  {
    // POST /v1/app/code-sessions/{codeSession}/open (DECIDE-LINK-1201): the Cloud session of the task that Code's own session id names (an old decision link from Slack or email), same answer as the open by task id.
    method: "POST", path: /^\/code-sessions\/(ses_[0-9a-z]{20})\/open$/u,
    answer: openTaskByCodeSession,
  },
  {
    // POST /v1/app/tasks/{taskId}/answers: Understand's questions answered from the Work list or Home (Code #1057 puts the round on the list row), for a task with or without a
    // Cloud session. The body is the session page's answer form's, checked the same way (answers.ts: request id, round, the revision the row read, one to three answers); only the
    // request id, round and answers go to Code's POST /v1/dev/tasks/{taskId}/answers, as the signed-in person. Cloud adds no reach: it keeps no record of the task and
    // decides nothing; Code decides who may answer (another company's task and one the person may not act on read as no such task) and its refusals pass through unchanged.
    // The answer says only that Code took them: the page reads its list again.
    method: "POST", path: /^\/tasks\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})\/answers$/u,
    answer: async (context) => {
      const input = parseAnswersBody(context.body);
      if (!input.ok) return badRequest(input.message);
      const taskId = context.params[0]!.toLowerCase();
      await context.client.json(context.session, `/v1/dev/tasks/${encodeURIComponent(taskId)}/answers`, { method: "POST", headers: TASK_VIEW, body: input.value });
      return ok({ taskId, answered: true });
    },
  },
  {
    // GET /v1/app/sessions/{id}: Cloud's session around Code's task.
    method: "GET", path: /^\/sessions\/(ses_[0-9a-z]{20})$/u,
    answer: async (context) => {
      const found = await sessionAndTask(context);
      return found === undefined ? sessionNotFound : ok({ session: await viewOf(context, found.record, found.task, await peopleOf(context, found.record)) });
    },
  },
  {
    // POST /v1/app/sessions/{id}/answers: the owner's answers to the questions Understand asked. Cloud reads the task from Code for its own session record
    // (Code decides whether the person may see it), checks the body, and sends the checked answers to Code's POST /v1/dev/tasks/{taskId}/answers with the
    // task id from that record (never one from the request). Code serves every task: a core task's owner answers it, a workflow task says nothing waits.
    // Code decides who may answer (only the task's owners); its refusals pass through unchanged. The answer is the session as GET shows it, re-read.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/answers$/u,
    answer: async (context) => {
      const found = await sessionAndTask(context);
      if (found === undefined) return sessionNotFound;
      const input = parseAnswersBody(context.body);
      if (!input.ok) return badRequest(input.message);
      await context.client.json(context.session, `/v1/dev/tasks/${encodeURIComponent(found.record.taskId)}/answers`, { method: "POST", headers: TASK_VIEW, body: input.value });
      return ok({ session: await viewOf(context, found.record, await readTask(context, found.record.taskId), await peopleOf(context, found.record)) });
    },
  },
  // PR feedback (CLOUD-HALF "Private app implementation"). Cloud passes the person's token and Code decides everything: who may read or decide (the live
  // owner or an explicitly authorized co-owner), the revision and digests the press is bound to, the selection, admission and the task's money. Cloud only
  // checks the body against Code's own request schemas (a malformed one never reaches Code) and answers with the session Code's returned task makes
  // (the authoritative read-back). Code's refusals reach the app as Code's own status and body.
  {
    // Code GET .../workflow/feedback -> { review }. Collecting (no report yet) is Code's 404; the page reads that state from the task itself.
    method: "GET", path: /^\/sessions\/(ses_[0-9a-z]{20})\/feedback$/u,
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const read = await context.client.json<{ review?: unknown }>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/workflow/feedback`, { headers: TASK_VIEW });
      const review = (read as { review?: unknown } | null)?.review;
      if (review === null || typeof review !== "object" || Array.isArray(review) || (review as { taskId?: unknown }).taskId !== record.taskId) return feedbackUnreadable;
      return ok({ review });
    },
  },
  {
    // Code POST .../workflow/feedback-decision, the body exactly WorkflowFeedbackFindingsDecisionRequestSchema -> { task }.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/feedback-decision$/u,
    answer: async (context) => {
      // The company's own sessions first (another company's session is absent before anything else), then the body against Code's own schema.
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const input = WorkflowFeedbackFindingsDecisionRequestSchema.safeParse(context.body);
      if (!input.success) return badRequest("Send the choice exactly as the feedback card made it.");
      const answer = await context.client.json<{ task?: CodeTask }>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/workflow/feedback-decision`, { method: "POST", headers: TASK_VIEW, body: input.data });
      if (answer?.task?.taskId !== record.taskId) return feedbackUnreadable;
      return ok({ session: await viewOf(context, record, answer.task, await peopleOf(context, record)) });
    },
  },
  {
    // Code POST .../workflow/feedback-retry, exactly { reviewDigest } -> { task, started }.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/feedback-retry$/u,
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const input = WorkflowFeedbackReviewRetryRequestSchema.safeParse(context.body);
      if (!input.success) return badRequest("Send only the review to retry.");
      const answer = await context.client.json<{ task?: CodeTask; started?: unknown }>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/workflow/feedback-retry`, { method: "POST", headers: TASK_VIEW, body: input.data });
      if (answer?.task?.taskId !== record.taskId || typeof answer.started !== "boolean") return feedbackUnreadable;
      return ok({ session: await viewOf(context, record, answer.task, await peopleOf(context, record)), started: answer.started });
    },
  },
  {
    // One Retry: blocked non-review steps use Code's served workflow/retry, as owner/co-owner.
    // Review Retry retains its candidate-bound workflow/review implementation. No session fallback.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/retry$/u,
    answer: async (context) => {
      const found = await sessionAndTask(context);
      if (found === undefined) return sessionNotFound;
      const requestId = (context.body as { requestId?: unknown } | undefined)?.requestId;
      if (typeof requestId !== "string" || !UUID.test(requestId)) return badRequest("requestId must be a UUID.");
      const stepRetry = blockedStepRetry(found.task), paused = pausedAtLimit(found.task);
      // The task's owner and its People co-owners may answer a task paused at its limit; an admin who is not on the task may do neither (Code checks again).
      const coOwnersToo = stepRetry !== undefined || paused;
      if (!(coOwnersToo ? await ownerOrCoOwner(context, found.record) : found.record.owner.developerId === context.session.access.developerId)) return { status: 403, body: { error: { code: "FORBIDDEN", message: `Only ${found.record.owner.name}${coOwnersToo ? " or a co-owner" : ""} can retry this session.` } } };
      // A task paused at its limit has nothing to retry, at any step (review included): Keep going or Close is its answer. Code is never asked.
      if (paused) return { status: 409, body: { error: { code: "CONFLICT", message: PAUSED_AT_LIMIT_REFUSAL_WORDS } } };
      const retry = stepRetry ?? blockedReview(found.task)?.retry;
      if (retry === undefined) return { status: 409, body: { error: { code: "CONFLICT", message: "There's nothing to retry on this session right now." } } };
      const shown = context.body as { expectedRevision?: unknown; candidateDigest?: unknown };
      if (stepRetry !== undefined) {
        if (shown.expectedRevision !== stepRetry.expectedRevision) return { status: 409, body: { error: { code: "CONFLICT", message: "This step changed since you read it. Read the task again." } } };
        // Proven pre-dispatch refusals only. Code next 271a60202 developer-tasks.ts:
        // 1984-1993, 2168-2173, 2464-2472; errors.ts maps CONFIG_INVALID to 400.
        // Generic 403/404 can come from the post-apply authorization read (2206).
        const outcome = (result: string, status?: number) => { context.log?.({ event: "cloud.retry_action", sessionId: found.record.sessionId, stage: found.task.workflow?.stage, result, ...(status === undefined ? {} : { status }) }); };
        const { task } = await context.client.json<{ task: CodeTask }>(context.session, `/v1/dev/tasks/${encodeURIComponent(found.record.taskId)}/workflow/retry`, {
          method: "POST", headers: TASK_VIEW,
          body: { requestId, expectedRevision: shown.expectedRevision, instructions: "Retry the blocked workflow step." },
        }).catch((failure: unknown) => {
          const final: ReadonlyArray<readonly [number, string, string?]> = [
            ...["BUDGET_EXCEEDED", "ORG_BUDGET_EXCEEDED", "PROJECT_BUDGET_EXCEEDED", "AGENT_BUDGET_EXCEEDED", "MACHINE_TIME_EXCEEDED"].map(code => [402, code] as const),
            [400, "CONFIG_INVALID", "refresh the task and include its current revision before retrying verification"],
            [400, "CONFIG_INVALID", "choose checks that are approved for this project"],
            [400, "CONFIG_INVALID", "this action can retry blocked planning or coding, or run selected checks for blocked verification or a change ready to publish"],
            [400, "CONFIG_INVALID", "the approved ordered work plan is retained, but this broker is not enabled to retry it"],
            // Code's own refusals of a press that has nothing to start (retry.ts, parity-task-actions.ts, owner-round.ts): said before any round is admitted or step started, in fixed sentences. They pass through so the page says them (G1206-284).
            ...RETRY_REFUSAL_WORDS.map(words => [400, "CONFIG_INVALID", words] as const),
            // NOT final (no 409 IDEMPOTENCY_CONFLICT sentence at all): "this retry is out of date; refresh the task and try again" is thrown pre-write (parity-task-actions.ts:76, 84) but ALSO via started(...) AFTER admitRound + startImplementation/startPublication (:78, :95), i.e. after a PAID round is admitted; "the verification retry is stale; ..." is also thrown AFTER commit (:88). Both stay unknown (DEC 254zzz285 lock + Check).
          ];
          if (failure instanceof CodeError) {
            const error = (failure.body as { error?: { code?: unknown; message?: unknown } } | null | undefined)?.error;
            if (final.some(([status, code, words]) => failure.status === status && error?.code === code && typeof error.message === "string" && error.message.trim() !== "" && (words === undefined || error.message === words))) { outcome("refused", failure.status);throw failure; }
          }
          outcome("unconfirmed", failure instanceof CodeError ? failure.status : undefined);
          throw new CodeError(502, { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara didn't confirm this retry. Check the task before retrying again." } });
        });
        outcome("accepted");
        return ok({ session: await viewOf(context, found.record, task, await peopleOf(context, found.record)) });
      }
      if (!Number.isSafeInteger(shown.expectedRevision) || (shown.expectedRevision as number) < 0 || typeof shown.candidateDigest !== "string" || !/^[a-f0-9]{64}$/u.test(shown.candidateDigest)) return badRequest("The displayed revision and candidate digest are required.");
      // The caller's displayed pins belong to this intent. Never replace them
      // with retry from this authorization read, or downgrade to core Retry.
      const { task } = await context.client.json<{ task: CodeTask }>(context.session, `/v1/dev/tasks/${encodeURIComponent(found.record.taskId)}/workflow/review`, {
        method: "POST", headers: TASK_VIEW,
        body: { requestId, expectedRevision: shown.expectedRevision, candidateDigest: shown.candidateDigest, instructions: "Retry the independent read-only code and security reviews on the same verified candidate. Do not edit files." },
      });
      return ok({ session: await viewOf(context, found.record, task, await peopleOf(context, found.record)) });
    },
  },
  {
    // POST /v1/app/sessions/{id}/send-back (Rovara-cloud#25): a task stopped by review findings goes back to coding with the owner's note. Code adds
    // the findings to the coding agent's prompt itself (workflow/send-back); the note is the owner's own instruction. Only the owner.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/send-back$/u,
    answer: async (context) => {
      const found = await sessionAndTask(context);
      if (found === undefined) return sessionNotFound;
      const input = (context.body ?? {}) as { requestId?: unknown; note?: unknown; expectedRevision?: unknown; candidateDigest?: unknown };
      if (typeof input.requestId !== "string" || !UUID.test(input.requestId)) return badRequest("requestId must be a UUID.");
      if (input.note !== undefined && (typeof input.note !== "string" || input.note.trim().length > 1000)) return badRequest("The note is at most 1,000 characters.");
      // A task paused at its limit has no findings to send back (Code refuses it, spendIsNotBlocking): Keep going or Close is its answer. Code is never asked.
      if (pausedAtLimit(found.task)) return await ownerOrCoOwner(context, found.record) ? { status: 409, body: { error: { code: "CONFLICT", message: PAUSED_AT_LIMIT_REFUSAL_WORDS } } } : { status: 403, body: { error: { code: "FORBIDDEN", message: `Only ${found.record.owner.name} or a co-owner can send this back to coding.` } } };
      const choices = reviewChoices(found.task);
      if (choices === undefined) return { status: 409, body: { error: { code: "CONFLICT", message: "There are no review findings to send back right now." } } };
      if (!await ownerOrCoOwner(context, found.record)) return { status: 403, body: { error: { code: "FORBIDDEN", message: `Only ${found.record.owner.name} or a co-owner can send this back to coding.` } } };
      if (!Number.isSafeInteger(input.expectedRevision) || (input.expectedRevision as number) < 0 || typeof input.candidateDigest !== "string" || !/^[a-f0-9]{64}$/u.test(input.candidateDigest)) return badRequest("This page is out of date. Reload to continue.");
      const note = typeof input.note === "string" && input.note.trim() !== "" ? input.note.trim() : "Fix the review findings.";
      const { task } = await context.client.json<{ task: CodeTask }>(context.session, `/v1/dev/tasks/${encodeURIComponent(found.record.taskId)}/workflow/send-back`, {
        method: "POST", headers: TASK_VIEW, body: { requestId: input.requestId, expectedRevision: input.expectedRevision, instructions: note },
      });
      return ok({ session: await viewOf(context, found.record, task, await peopleOf(context, found.record)) });
    },
  },
  {
    // POST /v1/app/sessions/{id}/accept-findings (Rovara-cloud#25): the owner accepts every blocking finding of the current code with their reason, so
    // the reviews clear and Code opens the pull request (workflow/review-findings). The IDs are computed here from Code's task, never taken from the request.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/accept-findings$/u,
    answer: async (context) => {
      const found = await sessionAndTask(context);
      if (found === undefined) return sessionNotFound;
      const input = (context.body ?? {}) as { requestId?: unknown; reason?: unknown; expectedRevision?: unknown; candidateDigest?: unknown };
      if (typeof input.requestId !== "string" || !UUID.test(input.requestId)) return badRequest("requestId must be a UUID.");
      const reason = typeof input.reason === "string" ? input.reason.trim() : "";
      if (reason === "" || reason.length > 500) return badRequest("Give a reason of up to 500 characters for accepting the findings.");
      // A task paused at its limit has no findings to accept (Code refuses it, spendIsNotBlocking): Keep going or Close is its answer. Code is never asked.
      if (pausedAtLimit(found.task)) return await ownerOrCoOwner(context, found.record) ? { status: 409, body: { error: { code: "CONFLICT", message: PAUSED_AT_LIMIT_REFUSAL_WORDS } } } : { status: 403, body: { error: { code: "FORBIDDEN", message: `Only ${found.record.owner.name} or a co-owner can accept these findings.` } } };
      const choices = reviewChoices(found.task);
      if (choices === undefined) return { status: 409, body: { error: { code: "CONFLICT", message: "There are no review findings to accept right now." } } };
      const role = found.record.owner.developerId === context.session.access.developerId ? "owner" : await coOwnerOf(context, found.record) ? "co_owner" : undefined;
      if (role === undefined) return { status: 403, body: { error: { code: "FORBIDDEN", message: `Only ${found.record.owner.name} or a co-owner can accept these findings.` } } };
      if (!Number.isSafeInteger(input.expectedRevision) || (input.expectedRevision as number) < 0 || typeof input.candidateDigest !== "string" || !/^[a-f0-9]{64}$/u.test(input.candidateDigest)) return badRequest("This page is out of date. Reload to continue.");
      const accept: FindingsAccept = { requestId: input.requestId, expectedRevision: input.expectedRevision as number, candidateDigest: input.candidateDigest, resolutions: choices.findings.map((finding) => ({ findingId: finding.findingId, action: "ACCEPT", note: reason })) };
      let task: CodeTask;
      try {
        ({ task } = await context.client.json<{ task: CodeTask }>(context.session, `/v1/dev/tasks/${encodeURIComponent(found.record.taskId)}/workflow/review-findings`, { method: "POST", headers: TASK_VIEW, body: accept }));
      } catch (error) {
        // A security finding is accepted only through the task page's action door (K1). Code's refusal of one here is answered in fixed words, never in Code's own; nothing is recorded.
        if (securityAcceptRefusal(error) === "page") return securityNotHere;
        throw error;
      }
      await recordFindingsAccept(context, found.record, role);
      return ok({ session: await viewOf(context, found.record, task, await peopleOf(context, found.record)) });
    },
  },
  {
    // GET /v1/app/sessions/{id}/events (Rovara-cloud#24): the Conversation's timeline, from the Code task's own events (the newest Code keeps), for
    // anyone Code lets read the task. Paged after `<at>#<eventId>`.
    method: "GET", path: /^\/sessions\/(ses_[0-9a-z]{20})\/events$/u,
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const { events } = await context.client.json<{ events: CodeTaskEvent[] }>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/events?limit=50`);
      // A task that waits in its person's line (Code 1.21) has no step and has not started: its first line says it was queued, in words that do not change with its place (the place is on the task page). One that waited and was
      // stopped before it started says that last, with Code's reason; neither says "Task started".
      const waited = await context.client.json<{ task: CodeTask }>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}`, { headers: TASK_VIEW }).then((body) => body?.task !== undefined && ((body.task.queue !== undefined && body.task.status !== "CLOSED" && body.task.status !== "CANCELLED") || body.task.queueStopped !== undefined) ? body.task : undefined, () => undefined);
      const lines: CodeTaskEvent[] = waited === undefined ? (events ?? []) : [
        { at: waited.createdAt, kind: "status", text: "Queued. Starts when a place frees up." },
        ...(events ?? []).filter((event) => event.kind !== "status" || !/^Task started/u.test(String(event.text))),
        ...(waited.queueStopped === undefined ? [] : [{ at: waited.updatedAt, kind: "status", text: `Didn't start: ${waited.queueStopped.replace(/[.\s]+$/u, "")}` }]),
      ];
      return ok(timelinePage(timelineOf(lines), context.query.get("after")));
    },
  },
  {
    // GET /v1/app/sessions/{id}/messages (Rovara-cloud#24): the session's comments, Cloud's own, for anyone Code lets read the task. Pinned
    // comments are not offered (Cloud's session view lists no parts to pin), so a read for one part has none.
    method: "GET", path: /^\/sessions\/(ses_[0-9a-z]{20})\/messages$/u,
    answer: async (context) => {
      const record = await readableSession(context);
      if (record === undefined) return sessionNotFound;
      if (context.query.get("anchor") !== null) return ok({ messages: [] });
      return ok(commentsPage(record.sessionId, record.messages ?? [], context.query.get("after"), viewer(context)));
    },
  },
  {
    // POST /v1/app/sessions/{id}/messages {requestId, kind, text, threadId?}: a comment from anyone who can read the session. A message to the
    // agent ("steer") and a pinned comment are refused: neither is available in Cloud yet.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/messages$/u,
    answer: async (context) => {
      const record = await readableSession(context);
      if (record === undefined) return sessionNotFound;
      const input = (context.body ?? {}) as { requestId?: unknown; kind?: unknown; text?: unknown; threadId?: unknown; anchor?: unknown };
      if (typeof input.requestId !== "string" || !UUID.test(input.requestId)) return badRequest("requestId must be a UUID.");
      const repeated = record.messageRequests?.[input.requestId];
      const earlier = repeated === undefined ? undefined : (record.messages ?? []).find((message) => message.messageId === repeated);
      if (earlier !== undefined) return ok(commentView(record.sessionId, earlier));
      if (input.kind === "steer") return { status: 409, body: { error: { code: "CONFLICT", message: "Messages to the agent aren't available in Rovara Cloud yet. To change the work, use Send back to coding with a note." } } };
      if (input.kind !== "comment") return badRequest("kind must be comment.");
      if (input.anchor !== undefined) return badRequest("Pinning a comment to part of the session isn't available in Rovara Cloud yet.");
      const text = commentText(input.text);
      if ("problem" in text) return badRequest(text.problem);
      const messages = record.messages ?? [];
      if (messages.length >= COMMENTS_PER_SESSION_MAX) return { status: 409, body: { error: { code: "CONFLICT", message: `This session already has ${String(COMMENTS_PER_SESSION_MAX)} comments.` } } };
      let threadId: string | undefined;
      if (input.threadId !== undefined) {
        const parent = typeof input.threadId === "string" ? messages.find((message) => message.messageId === input.threadId) : undefined;
        if (parent === undefined) return badRequest("That comment isn't in this session.");
        threadId = parent.threadId ?? parent.messageId;
      }
      const comment = { messageId: newMessageId(), kind: "comment" as const, source: "app" as const, author: me(context), text: text.text, createdAt: context.now().toISOString(), rev: 1, ...(threadId === undefined ? {} : { threadId }) };
      await context.work.put({ ...record, messages: [...messages, comment], messageRequests: { ...record.messageRequests, [input.requestId]: comment.messageId } });
      return { status: 201, body: commentView(record.sessionId, comment) };
    },
  },
  {
    // PATCH /v1/app/sessions/{id}/messages/{messageId} {rev, text} and DELETE {rev}: only the comment's author, on the revision they saw.
    method: "PATCH", path: /^\/sessions\/(ses_[0-9a-z]{20})\/messages\/(msg_[0-9a-z]{20})$/u,
    answer: (context) => changeComment(context, "edit"),
  },
  {
    method: "DELETE", path: /^\/sessions\/(ses_[0-9a-z]{20})\/messages\/(msg_[0-9a-z]{20})$/u,
    answer: (context) => changeComment(context, "delete"),
  },
  {
    // POST /v1/app/sessions/{id}/stop: Code cancels the task's running step.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/stop$/u,
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const requestId = (context.body as { requestId?: unknown } | undefined)?.requestId;
      if (typeof requestId !== "string" || !UUID.test(requestId)) return badRequest("requestId must be a UUID.");
      const { task } = await context.client.json<{ task: CodeTask }>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/cancel`, { method: "POST", headers: TASK_VIEW, body: { requestId } });
      return ok({ session: await viewOf(context, record, task) });
    },
  },
  {
    // DEC 254zzz367: the exact D-CORE preview, as this caller; Code also checks its preview authority.
    method: "GET", path: /^\/sessions\/(ses_[0-9a-z]{20})\/close$/u,
    answer: async (context) => {
      const record = await readableSession(context);
      if (record === undefined) return sessionNotFound;
      const action = TaskCloseActionSchema.safeParse(context.query.get("action"));
      if (context.query.size !== 1 || !action.success) return badRequest("Choose close or discard to preview this task.");
      let raw: unknown;
      try { raw = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/close?action=${action.data}&include=pull_requests`); }
      // The pull requests Rovara opened for the task are asked for here (the app's own path is unchanged); an older Code ignores the word and sends none, and the answer reads the same.
      // An older Code has no preview route: said once, as 501 NOT_ON_CODE_YET, so the app's legacy close is used only on this served answer.
      catch (error) { if (isCodeRouteMissing(error)) return { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: CLOSE_PREVIEW_NOT_SERVED } } }; throw error; }
      const preview = TaskClosePreviewResponseSchema.safeParse(raw);
      if (!preview.success) return { status: 502, body: { error: { code: "INVALID_RESPONSE", message: "Rovara Code's Close preview couldn't be read. Refresh to review it again." } } };
      return ok(preview.data);
    },
  },
  {
    // POST /v1/app/sessions/{id}/close: Code closes the task; the first ask never discards unpublished work.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/close$/u,
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const input = (context.body ?? {}) as { requestId?: unknown; discardUnpublished?: unknown; closePullRequests?: unknown };
      if (typeof input.requestId !== "string" || !UUID.test(input.requestId)) return badRequest("requestId must be a UUID.");
      if (input.closePullRequests !== undefined && typeof input.closePullRequests !== "boolean") return badRequest("closePullRequests must be true or false.");
      // Only an asked-for `true` reaches Code (the person ticked it, and the preview had listed a pull request, so this Code knows the field).
      const closePullRequests = input.closePullRequests === true ? { closePullRequests: true as const } : {};
      let closed: { task: CodeTask; closed: boolean; discardedUnpublished?: boolean; unpublished?: unknown; message?: string };
      // A supplied binding (even malformed) must never become a legacy close or use its fallback.
      if (Object.hasOwn(input, "expectedPreviewDigest") || Object.hasOwn(input, "discard_unpublished")) {
        const bound = SessionBoundCloseBodySchema.safeParse(input);
        if (!bound.success) return badRequest("Close needs the preview digest, a requestId UUID and an optional discard_unpublished boolean.");
        const { task } = await context.client.json<{ task: CodeTask }>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/close`, { method: "POST", headers: TASK_VIEW, body: bound.data });
        closed = { task, closed: task.status === "CLOSED" };
      } else try {
        closed = await context.client.json<{ task: CodeTask; closed: boolean; discardedUnpublished?: boolean; unpublished?: unknown; message?: string }>(
          context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/close`,
          { method: "POST", headers: TASK_VIEW, body: { requestId: input.requestId, ...(input.discardUnpublished === true ? { discard_unpublished: true } : {}), ...closePullRequests } },
        );
      } catch (error) {
        // A core task (audit 2026-11-18 item 6): the core closes it through the task's session (its owner, at the `edit` level). Code's 404 said the person may read the task.
        if (!isCoreNotYet(error)) throw error;
        const current = await readTask(context, record.taskId);
        // A core task started before Code kept a session for every task (Code #1045, no backfill) can't be closed from here: said at once, before any question about unpublished work.
        if (codeSessionOf(current) === undefined) return noSession("close");
        // The core's close has no unpublished-work check yet (Code core/task-flow/close.ts), so the first ask never closes: it says so, as the old close lists what it found, and only the
        // person's second, explicit press (`discardUnpublished`) closes the task.
        if (input.discardUnpublished !== true) {
          return ok({ session: await viewOf(context, record, current), closed: false, unpublished: [{ repository: "This task's workspace", reasons: [CORE_ACTION_WORDS.closeFirstAsk] }] });
        }
        const done = await actOnCoreSession(context.client, context.session, current, "close", input.requestId, closePullRequests);
        if ("answer" in done) return done.answer;
        closed = { task: done.task, closed: true };
      }
      return ok({
        session: await viewOf(context, record, closed.task), closed: closed.closed,
        ...(closed.discardedUnpublished === undefined ? {} : { discardedUnpublished: closed.discardedUnpublished }),
        ...(closed.unpublished === undefined ? {} : { unpublished: closed.unpublished }),
        ...(closed.message === undefined ? {} : { message: closed.message }),
      });
    },
  },
  {
    // POST /v1/app/sessions/{id}/take-over: the person becomes the task's owner in Code (against the People revision the caller was shown).
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/take-over$/u,
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const { requestId, expectedPeopleRevision } = (context.body ?? {}) as { requestId?: unknown; expectedPeopleRevision?: unknown };
      if (typeof requestId !== "string" || !UUID.test(requestId)) return badRequest("requestId must be a UUID.");
      if (typeof expectedPeopleRevision !== "number" || !Number.isSafeInteger(expectedPeopleRevision) || expectedPeopleRevision < 1) return badRequest("expectedPeopleRevision must be a positive safe integer.");
      const path = `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/people`;
      // Never rebase the person's consent onto a fresh read. Code checks this exact shown revision before changing ownership.
      const answer = await context.client.json<unknown>(context.session, `${path}/take-ownership`, { method: "POST", body: { requestId, expectedPeopleRevision } });
      // Code's answer (TaskPeopleChangeResultSchema): COMMITTED made the person the owner now; PENDING waits for them to confirm on Code's page, and until then the
      // old owner stays the owner, in Code and here. Anything else is not a take-over Cloud records.
      const change = typeof answer === "object" && answer !== null && typeof (answer as { change?: unknown }).change === "object" ? (answer as { change: Record<string, unknown> }).change : undefined;
      if (change?.["status"] === "PENDING") {
        const pending = change["requestId"];
        if (typeof pending !== "string" || !UUID.test(pending) || pending.toLowerCase() !== requestId.toLowerCase() || !UUID.test(record.taskId)) return { status: 502, body: { error: { code: "INVALID_RESPONSE", message: "Rovara Code's answer couldn't be read. Refresh to check who owns this task." } } };
        // Where to confirm is Cloud's own build of Code's confirm page (as the People panel's), never Code's text passed on.
        const confirmUrl = peopleConfirmAddress(context.origin, record.taskId, pending);
        if (confirmUrl === undefined) return { status: 502, body: { error: { code: "INVALID_RESPONSE", message: "Rovara Code's answer couldn't be read. Refresh to check who owns this task." } } };
        return { status: 202, body: { status: "NEEDS_CONFIRMATION", code: "REAUTH_REQUIRED", confirmUrl, changes: ["Make you the owner of this task"] } };
      }
      if (change?.["status"] !== "COMMITTED") return { status: 502, body: { error: { code: "INVALID_RESPONSE", message: "Rovara Code's answer couldn't be read. Refresh to check who owns this task." } } };
      const updated: WorkSession = { ...record, owner: { developerId: context.session.access.developerId, name: context.session.access.displayName }, revision: record.revision + 1 };
      delete updated.ownerUnresolved;
      await context.work.put(updated);
      return ok({ session: await viewOf(context, updated, await readTask(context, record.taskId)) });
    },
  },
  {
    // POST /v1/app/sessions/{id}/follow: anyone who may read the task follows it; the owner always does, with no entry.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/follow$/u,
    answer: async (context) => {
      const record = await readableSession(context);
      if (record === undefined) return sessionNotFound;
      const person = me(context);
      if (followState(record, person.developerId).following) return ok({ following: true });
      const followers = record.followers ?? [];
      if (followers.length >= FOLLOWERS_MAX) return badRequest("This session has as many followers as it can have.");
      await context.work.put({ ...record, followers: [...followers, person] });
      return ok({ following: true });
    },
  },
  {
    // DELETE /v1/app/sessions/{id}/follow: the follow goes; the owner always follows.
    method: "DELETE", path: /^\/sessions\/(ses_[0-9a-z]{20})\/follow$/u,
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const developerId = context.session.access.developerId;
      if (developerId === record.owner.developerId) return ok({ following: true });
      const followers = record.followers ?? [];
      if (followers.some((person) => person.developerId === developerId)) await context.work.put({ ...record, followers: followers.filter((person) => person.developerId !== developerId) });
      return ok({ following: false });
    },
  },
  {
    // POST /v1/app/sessions/{id}/presence: the page's heartbeat; answers who is looking at the session now.
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/presence$/u,
    answer: async (context) => {
      const record = await readableSession(context);
      if (record === undefined) return sessionNotFound;
      return ok({ viewingNow: await context.presence.heartbeat(record.sessionId, me(context), context.now().getTime()) });
    },
  },
  {
    // GET /v1/app/company/audit (plan v3.2 7.5): Cloud's own audit records and Code's engine records as one list, newest first, for a company owner or admin.
    // Who and which company: Code's access check now (company-caller.ts), never a parameter; Code checks again on its own route.
    method: "GET", path: /^\/company\/audit$/u,
    answer: async (context) => {
      const who = await companyCaller(context);
      if (refused(who)) return who;
      if (!isCompanyAdmin(who.companyRole)) return { status: 403, body: { error: { code: "FORBIDDEN", message: "Only a company administrator can read the audit." } } };
      if (context.audit === undefined) return auditUnavailable;
      try {
        const query = parseCompanyAuditQuery(context.query);
        return ok(await listCompanyAudit({ store: context.audit, engine: codeEngineAuditSource(context.client, context.session), now: context.now }, who.companyId, query));
      } catch (error) {
        if (error instanceof CompanyAuditQueryRefused) return badRequest(error.message);
        // Code's own refusal and an ended sign-in are the handler's; anything else (the store) is "unavailable", with no cause.
        if (error instanceof CodeError || error instanceof SignInEnded) throw error;
        return auditUnavailable;
      }
    },
  },
  // The Work page's reads (the split inbox): the task list and, for one task, its plan, proof index, events and plan comments.
  ...WORK_READS,
  // The file behind an evidence link (a before or after picture): its bytes from Code, as the person (evidence-file-route.ts).
  ...EVIDENCE_FILE_ROUTES,
  // A project's browser-evidence recipe, read, saved and removed as the person (browser-evidence-routes.ts); Code decides who may.
  ...BROWSER_EVIDENCE_ROUTES,
  // Comments on a task's requirements, design and plan: list, post and resolve, as the person (comment-routes.ts); Code decides who may and which comments Rovara reads.
  ...COMMENT_ROUTES,
  // Graduation and tidy first: `…/lessons/tidy/retire` must be tried before `…/lessons/{id}/retire`.
  ...GRADUATION_ROUTES,
  ...LESSONS_EXTRAS_ROUTES,
  ...LESSONS_ROUTES,
  // L4-JA7: "Knowledge stays in Rovara" and a project's local tools setting, as the person (knowledge-switch-routes.ts).
  ...KNOWLEDGE_SWITCH_ROUTES,
  // Rovara skills (L4-JA): list, one skill with its text, edit, approve (two different people) and retire, as the person; Code decides.
  ...SKILLS_ROUTES,
  ...TASK_MESSAGE_ROUTES,
  ...HOW_WE_WORK_ROUTES,
  ...PROJECT_RULES_ROUTES,
  ...FAKE_DOCS_ROUTES,
  ...PROJECT_SECRETS_ROUTES,
  // Creating a company (DEC 254a), for a person with no company yet.
  ...ONBOARDING_ROUTES,
  ...MEMBER_ROUTES,
  // A project's archive and restore, preview first (DEC 254n item 3): Code decides who may; Cloud passes the person's token and fixed words.
  ...PROJECT_LIFECYCLE_ROUTES,
  ...PROJECT_CREATE_ROUTES,
  // The "AI and spending" step (guided onboarding PR 15): the company's AI model and a project's per-task limit, answered by Code as the person.
  ...AI_SPEND_ROUTES,
  // The model the company's lessons learn with (DEC 254zzz63): its own choice or the install default, answered by Code as the person.
  ...LEARNING_MODEL_ROUTES,
  // DEC 254zzz84 (1): the company's per-step AI models, answered by Code as the person.
  ...AGENT_MODELS_ROUTES,
  // Rovara's outbound addresses (L4-EGR): a read for company owners and admins, answered by Code as the person.
  ...EGRESS_ADDRESSES_ROUTES,
  // BV9 calibration (beta only, no screen): the calibration token step, answered by Code as the person; Code decides who may and whether this Rovara serves it (404 where it does not).
  ...VISION_CAL_TOKEN_ROUTES,
  // The in-app inbox (web task channel K5): Code's C7 routes, as the person.
  // Dismiss and snooze (Batch 1204AD): stands before INBOX_ROUTES, which it hands every ordinary inbox read to.
  ...INBOX_HIDE_ROUTES,
  ...INBOX_ROUTES,
  // The project setup checklist and the hosted setup run (guided onboarding PR 9): Code decides who may; Cloud passes the person's token and fixed words.
  ...SETUP_CHECKLIST_ROUTES,
  ...PEOPLE_ROUTES,
  // The admin's People and limits read (cost report slice A6): each member's spend this month against their limit, by name, company owners and admins only.
  ...PEOPLE_LIMITS_ROUTES,
  ...TASK_LOG_ROUTES,
  ...SESSION_DIFF_ROUTES,
  ...TASK_VIEW_ROUTES,
  // A session's live activity (#379): Code decides who may read; Cloud cuts each event to what the shared formatter reads.
  ...SESSION_ACTIVITY_ROUTES,
  // Ask about this task (hosted Ask, 12-14): the question and its answer pass to Code's session Ask as the person; Code decides who may ask, how often and what it costs.
  ...SESSION_ASK_ROUTES,
  // API keys stay out of the product until the full keys lane ships (KEYS-0): script-token-routes.ts is not mounted, so Cloud answers these addresses 404 and never asks Code.
  // The project Wiki tab's reads (lead 4 W5): Code decides who may read; Cloud passes the person's token, rebuilds each answer for that project only, and answers in fixed words.
  ...WIKI_ROUTES,
  // L4-MF1: the saved environment image read (forwarded to Code) and the start preview (answered here: unknown).
  ...START_PREVIEW_ROUTES,
  // ENV-UI PR1: a project's saved Environment per repository (Code API 1.7), forwarded as the person; Code decides who may save.
  ...ENVIRONMENT_ROUTES,
  ...LOCAL_AWS_ROUTES,
  ...KNOWN_FAILING_ROUTES,
  // The wiki's corrections (lead 4 C1): Code decides who may add notes, mark wrong, approve and resolve; Cloud passes the person's token and rebuilds each answer.
  ...WIKI_CORRECTION_ROUTES,
  // The wiki panel on the setup page (lead 4 W6): the file map, the build controls and the nightly upkeep switch; Code decides who may, Cloud rebuilds bodies and answers (no dollar figure crosses).
  ...WIKI_SETUP_ROUTES,
  // L4-EVCI2: the setup checklist's "Eval check from your CI" (Code decides who may; Cloud rebuilds every body and answer).
  ...EVAL_CHECK_ROUTES,
  // L4-P3: the company's one control over nightly upkeep (read, allow, withdraw): company owners and admins only; Code decides again.
  ...SYSTEM_RUNS_ROUTES,
  ...WIKI_AUTO_DEFAULT_ROUTES,
  // What Rovara may do (the guardrails' maximum autonomy): any member reads, owners and admins change; Code decides again and writes the audit entry.
  ...AGENT_GUARDRAILS_ROUTES,
  // Whether design review is allowed for the company (owner 2026-12-11): company owners and admins read and change; Code decides again and writes the audit entry.
  ...DESIGN_REVIEW_COMPANY_ROUTES,
  // PKG-TOKEN-UI: the company's private package token (status, connect or replace, remove): company owners and admins only; Code checks the token with GitHub and decides again.
  ...PACKAGE_TOKEN_ROUTES,
  ...CONNECTION_ROUTES,
  ...MERGE_ROUTES,
  ...TASK_START_REQUEST_ROUTES,
  ...GITHUB_DISCONNECT_PREVIEW_ROUTES,
  // The admin portal's Cost and time report (Feature A, slice A3): Code's one-row-per-task read, grouped here for a company owner or admin.
  ...REPORT_ROUTES,
  // The Spending page's split by AI source and by step (Code API 1.47): a company owner or admin; Code works the split out and Cloud draws what it sends.
  ...SPEND_SPLIT_ROUTES,
  // The plan card's available feature choices (lead 4 PCF); filing and creation use the Cost and time report actions below.
  // The smart Just answer and the start box's path suggestion (lead 4 J3): Code decides who may; Cloud passes the person's token, rebuilds each answer, and answers in fixed words. Off unless the deployment says so.
  ...ANSWERS_ROUTES,
  // Its actions (lane L4-CR4): new feature, rename, merge, mark done or reopen, move a task. Code decides; Cloud checks the body and words the refusals.
  ...REPORT_ACTION_ROUTES,
  ...INTAKE_UPDATES_ROUTES,
  // The company-wide agent directory (lead 4 L4-MF3): only a company owner or administrator; Code decides again on its live membership.
  ...AGENT_DIRECTORY_ROUTES,
];
