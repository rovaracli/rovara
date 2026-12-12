// #379: a session's live activity (`GET /v1/app/sessions/{ses}/activity?after=<cursor>&limit=<n>`), what the task's agent is doing while it does it, answered from Rovara Code's route of the same name
// (#1555) as the signed-in person. Cloud is a pass-through: Code decides who may read the activity (anyone who can see the task, the task log's rule) and its refusals reach the app unchanged. What Cloud adds:
//   - the task id comes from Cloud's own record of the session (`ses_...` in the path), never from the browser, and the Code session id comes from Code's own task read for that record (the person must be
//     able to read the task there first); a task Code has no session for yet answers an empty page, still active until the task is closed;
//   - the cursor and the limit are checked before they reach Code;
//   - Code's page is read against the shape Cloud expects, and each event's payload is cut to what the shared formatter reads (packages/contracts/src/app-session-activity.ts): a message's role, model,
//     text and thinking; a tool call's id, name, arguments and result text; a retry's attempt and reason; a compaction's reason; a note's text; a status. A message's usage and cost, a turn's or an agent
//     run's whole conversation and everything a newer Code adds are dropped, and every text is cut at the bound. An operation or event that does not read is left out; a page that does not read is a
//     fixed refusal. Text is not otherwise changed: the page shows it as text, never as HTML or Markdown.
// Cloud's server keeps no runtime dependency on zod or the contracts package, so the checks are written out; the app's schema is in the contracts file above (a test reads every answer through it).
import type { Route, RouteAnswer } from "./routes.js";

const SESSION = "(ses_[0-9a-z]{20})";
const CODE_SESSION = /^ses_[0-9a-z]{20}$/u;
const TASK_VIEW = { "x-agentx-task-view": "2" };
const PAGE_MAX = 200;
const OPERATIONS_MAX = 200;
const TEXT_MAX = 4_000;
const BLOCKS_MAX = 50;
const CURSOR = /^[A-Za-z0-9_-]{1,256}$/u;
/** Code's bookkeeping events (usage carries money). Code never answers them; Cloud drops them too. */
const HIDDEN_TYPES: ReadonlySet<string> = new Set(["usage", "result"]);
/** A task in one of these states runs no more steps. */
const CLOSED: ReadonlySet<string> = new Set(["CLOSED", "CANCELLED"]);

const sessionNotFound: RouteAnswer = { status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "That session doesn't exist, or you can't see it." } } };
const badRequest = (message: string): RouteAnswer => ({ status: 400, body: { error: { code: "CONFIG_INVALID", message } } });
/** Code answered something Cloud cannot read as activity: fixed words, nothing echoed. */
const unreadable: RouteAnswer = { status: 502, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara Code sent session activity Cloud couldn't read." } } };

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const bounded = (value: unknown, max: number): string | undefined => (typeof value === "string" && value.length >= 1 && value.length <= max ? value : undefined);
const num = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : undefined);
const bool = (value: unknown): boolean | undefined => (typeof value === "boolean" ? value : undefined);

/** `value` cut to `max` characters, ending in an ellipsis when it was cut (the formatter's own rule). */
export function clip(value: string, max: number = TEXT_MAX): string {
  return value.length <= max ? value : `${value.slice(0, Math.max(0, max - 1))}…`;
}
const clipped = (value: unknown, max: number = TEXT_MAX): string | undefined => (typeof value === "string" ? clip(value, max) : undefined);

function json(value: unknown): string {
  try { return JSON.stringify(value) ?? ""; } catch { return ""; }
}

/** Only the members that have a value. */
function compact(fields: Obj): Obj {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
}

/** A message's content: its text, or its text and thinking blocks (the thinking of an assistant only), each cut. */
function contentOf(content: unknown, role: "assistant" | "user"): string | Obj[] | undefined {
  if (typeof content === "string") return clip(content);
  if (!Array.isArray(content)) return undefined;
  return (content as unknown[]).flatMap((block): Obj[] => {
    if (!isObj(block)) return [];
    if (block["type"] === "text" && typeof block["text"] === "string") return [{ type: "text", text: clip(block["text"]) }];
    if (role === "assistant" && block["type"] === "thinking" && typeof block["thinking"] === "string") return [{ type: "thinking", thinking: clip(block["thinking"]) }];
    return [];
  }).slice(0, BLOCKS_MAX);
}

function messageOf(message: unknown): Obj | undefined {
  if (!isObj(message) || (message["role"] !== "assistant" && message["role"] !== "user")) return undefined;
  const role = message["role"];
  return compact({ role, content: contentOf(message["content"], role), model: bounded(message["model"], 128) });
}

/** A tool's arguments as the tool got them, or their JSON cut when they are longer than the bound. */
function argsOf(args: unknown): unknown {
  if (args === undefined) return undefined;
  const text = json(args);
  return text.length <= TEXT_MAX ? args : clip(text);
}

/** A tool's result: its text blocks joined and cut, or the result itself as cut text. */
function resultOf(result: unknown): string | Obj | undefined {
  if (result === undefined) return undefined;
  const blocks = isObj(result) && Array.isArray(result["content"]) ? (result["content"] as unknown[]).filter((block): block is Obj => isObj(block) && block["type"] === "text" && typeof block["text"] === "string" && block["text"].trim() !== "").map((block) => block["text"] as string) : [];
  if (blocks.length > 0) return { content: [{ type: "text", text: clip(blocks.join("\n")) }] };
  const raw = typeof result === "string" ? result : json(result);
  return raw === "" ? undefined : clip(raw);
}

/** pi's events, each cut to what the formatter reads. Any other pi event keeps only its type. */
const PI_FIELDS: Record<string, (payload: Obj) => Obj> = {
  message_end: (payload) => ({ message: messageOf(payload["message"]) }),
  tool_execution_start: (payload) => ({ toolCallId: bounded(payload["toolCallId"], 128), toolName: bounded(payload["toolName"], 128), args: argsOf(payload["args"]) }),
  tool_execution_end: (payload) => ({ toolCallId: bounded(payload["toolCallId"], 128), toolName: bounded(payload["toolName"], 128), isError: bool(payload["isError"]), durationMs: num(payload["durationMs"]) !== undefined && (payload["durationMs"] as number) >= 0 ? payload["durationMs"] : undefined, result: resultOf(payload["result"]) }),
  auto_retry_start: (payload) => ({ attempt: num(payload["attempt"]), maxAttempts: num(payload["maxAttempts"]), errorMessage: clipped(payload["errorMessage"], 300) }),
  auto_retry_end: (payload) => ({ success: bool(payload["success"]) }),
  compaction_start: (payload) => ({ reason: clipped(payload["reason"], 200) }),
};

/** An event's payload as the app reads it. A pi event is told apart by its `type`, as the formatter does; Rovara's own keep their note and status. */
export function projectPayload(payload: unknown): Obj | undefined {
  if (!isObj(payload)) return undefined;
  if (typeof payload["type"] === "string") {
    const type = payload["type"];
    if (type === "" || type.length > 64) return undefined;
    return compact({ type, ...(PI_FIELDS[type]?.(payload) ?? {}) });
  }
  return compact({ message: clipped(payload["message"]), status: bounded(payload["status"], 32) });
}

function projectOperation(value: unknown): Obj[] {
  if (!isObj(value)) return [];
  const operationId = bounded(value["operationId"], 128), kind = bounded(value["kind"], 64), status = bounded(value["status"], 32), createdAt = bounded(value["createdAt"], 40);
  if (operationId === undefined || kind === undefined || status === undefined || createdAt === undefined) return [];
  const step = value["step"] === undefined ? undefined : bounded(value["step"], 128);
  if (value["step"] !== undefined && step === undefined) return [];
  // W1211-11: Code's name for the step (the stage it ran, in words); one that does not read is left out, never the step.
  const name = bounded(value["name"], 80);
  return [compact({ operationId, kind, step, name, status, createdAt })];
}

function projectEvent(value: unknown): Obj[] {
  if (!isObj(value)) return [];
  const operationId = bounded(value["operationId"], 128), type = bounded(value["type"], 32), timestamp = bounded(value["timestamp"], 40), sequence = value["sequence"];
  if (operationId === undefined || type === undefined || timestamp === undefined || typeof sequence !== "number" || !Number.isInteger(sequence) || sequence < 1 || HIDDEN_TYPES.has(type)) return [];
  return [compact({ operationId, sequence, type, timestamp, payload: projectPayload(value["payload"]) })];
}

/** Code's page as the app reads it, or undefined when it is not a page of activity. */
export function projectActivity(value: unknown): Obj | undefined {
  if (!isObj(value) || !Array.isArray(value["operations"]) || !Array.isArray(value["events"]) || typeof value["active"] !== "boolean") return undefined;
  if (value["operations"].length > OPERATIONS_MAX || value["events"].length > PAGE_MAX) return undefined;
  const cursor = value["cursor"];
  if (cursor !== undefined && (typeof cursor !== "string" || !CURSOR.test(cursor))) return undefined;
  return compact({ operations: (value["operations"] as unknown[]).flatMap(projectOperation), events: (value["events"] as unknown[]).flatMap(projectEvent), cursor, active: value["active"] });
}

export const SESSION_ACTIVITY_ROUTES: Route[] = [
  {
    // GET /v1/app/sessions/{id}/activity: what the session's task's agent is doing, a page at a time after the cursor.
    method: "GET", path: new RegExp(`^/sessions/${SESSION}/activity$`, "u"),
    answer: async (context) => {
      const after = context.query.get("after"), limit = context.query.get("limit");
      if (after !== null && !CURSOR.test(after)) return badRequest("That activity cursor isn't one Rovara gave.");
      if (limit !== null && !(/^[1-9][0-9]{0,2}$/u.test(limit) && Number(limit) <= PAGE_MAX)) return badRequest(`The limit must be a whole number from 1 through ${String(PAGE_MAX)}.`);
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      // Code lets the person read the task first (its refusal passes through), and says which Code session the task has.
      const read = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}?events=0`, { headers: TASK_VIEW });
      const task = isObj(read) && isObj(read["task"]) ? read["task"] : undefined;
      if (task === undefined) return unreadable;
      const codeSession = task["sessionId"];
      if (codeSession === undefined) return { status: 200, body: { operations: [], events: [], ...(after === null ? {} : { cursor: after }), active: !(typeof task["status"] === "string" && CLOSED.has(task["status"])) && task["closedAt"] === undefined } };
      if (typeof codeSession !== "string" || !CODE_SESSION.test(codeSession)) return unreadable;
      const query = new URLSearchParams({ ...(after === null ? {} : { after }), ...(limit === null ? {} : { limit }) }).toString();
      const raw = await context.client.json<unknown>(context.session, `/v1/app/sessions/${encodeURIComponent(codeSession)}/activity${query === "" ? "" : `?${query}`}`);
      const projected = projectActivity(raw);
      return projected === undefined ? unreadable : { status: 200, body: projected };
    },
  },
];
