import { z } from "zod";

/**
 * #379: the session page's live activity, what the task's agent is doing while it does it (the web half of Rovara Code #1548; the terminal half is `rovara session watch`).
 * Cloud answers `GET /v1/app/sessions/{id}/activity?after=<cursor>&limit=<n>` from Rovara Code's route of the same name as the signed-in person: Code decides who may read it (anyone who can see the task, the
 * task log's rule) and Cloud passes its refusals through. The task's Code session id comes from Code's own task read for Cloud's session record, never from the browser.
 *
 * What Cloud keeps of each saved event's payload is only what the shared formatter below reads (a message's role, model, text and thinking; a tool call's name, arguments and result; a retry's attempt and
 * reason; a compaction's reason; a note's text and a status), each text cut to SESSION_ACTIVITY_TEXT_MAX. Everything else Code saves (a message's usage and cost, whole conversations at the end of a turn
 * or an agent run, tool results beyond their text) never reaches the browser. The payload shape is below (`ActivityPayloadSchema`), exactly these fields.
 *
 * Thinking: everyone who can see the task sees the agent's thinking, collapsed. It says nothing the messages, tool arguments and tool results next to it do not, and those are shown to the same people.
 */
export const SESSION_ACTIVITY_PAGE_MAX = 200;
export const SESSION_ACTIVITY_OPERATIONS_MAX = 200;
export const SESSION_ACTIVITY_TEXT_MAX = 4_000;
/** The page polls this soon after new events, backs off to the slower pace while nothing happens, and asks again at once while pages come back full (Code's `rovara session watch`). */
export const SESSION_ACTIVITY_POLL_MIN_MS = 1_000;
export const SESSION_ACTIVITY_POLL_MAX_MS = 5_000;
/** Cloud's cursor check: Code's cursor is base64url of its own position. */
export const SESSION_ACTIVITY_CURSOR = /^[A-Za-z0-9_-]{1,256}$/u;

const Short = (max: number) => z.string().min(1).max(max);
const Text = z.string().max(SESSION_ACTIVITY_TEXT_MAX);

/** One step of the task: one worker operation, in the order the task ran them. */
export const ActivityOperationSchema = z.object({ operationId: Short(128), kind: Short(64), step: Short(128).optional(), name: Short(80).optional(), status: Short(32), createdAt: Short(40) }).strict();

const ContentBlockSchema = z.union([z.object({ type: z.literal("text"), text: Text }).strict(), z.object({ type: z.literal("thinking"), thinking: Text }).strict()]);
/** A saved event's payload as Cloud answers it: the fields the formatter reads and no others. */
export const ActivityPayloadSchema = z.object({
  type: Short(64).optional(),
  message: z.union([Text, z.object({ role: z.enum(["assistant", "user"]), content: z.union([Text, z.array(ContentBlockSchema).max(50)]).optional(), model: Short(128).optional() }).strict()]).optional(),
  toolCallId: Short(128).optional(), toolName: Short(128).optional(),
  /** A tool's arguments as the tool got them; arguments longer than the text bound are sent as their JSON, cut. */
  args: z.unknown().optional(),
  isError: z.boolean().optional(), durationMs: z.number().min(0).optional(),
  result: z.union([Text, z.object({ content: z.array(z.object({ type: z.literal("text"), text: Text }).strict()).max(1) }).strict()]).optional(),
  attempt: z.number().optional(), maxAttempts: z.number().optional(), errorMessage: z.string().max(300).optional(), success: z.boolean().optional(),
  reason: z.string().max(200).optional(), status: Short(32).optional(),
}).strict();

/** One saved event, `sequence` counting from 1 within its operation. */
export const ActivityEventSchema = z.object({ operationId: Short(128), sequence: z.number().int().min(1), type: Short(32), timestamp: Short(40), payload: ActivityPayloadSchema.optional() }).strict();

/** `GET /v1/app/sessions/{id}/activity`: every step so far, the events after the cursor (oldest first), the cursor to ask from next, and whether more may come. */
export const SessionActivityResponseSchema = z.object({
  operations: z.array(ActivityOperationSchema).max(SESSION_ACTIVITY_OPERATIONS_MAX),
  events: z.array(ActivityEventSchema).max(SESSION_ACTIVITY_PAGE_MAX),
  cursor: z.string().regex(SESSION_ACTIVITY_CURSOR).optional(),
  active: z.boolean(),
}).strict();
export type SessionActivityResponse = z.infer<typeof SessionActivityResponseSchema>;

/** The page's reader: a field a newer Cloud adds is kept and ignored, an operation or event that does not read is left out by the api (packages/ui/src/api/session-activity.ts), and payloads go to the formatter, which never throws. */
export const SessionActivityResponseReaderSchema = z.looseObject({
  operations: z.array(z.unknown()).max(SESSION_ACTIVITY_OPERATIONS_MAX),
  events: z.array(z.unknown()).max(SESSION_ACTIVITY_PAGE_MAX),
  cursor: z.string().regex(SESSION_ACTIVITY_CURSOR).optional(),
  active: z.boolean(),
});
export const ActivityOperationReadSchema = z.looseObject({ operationId: Short(128), kind: Short(64), step: Short(128).optional(), name: Short(80).optional(), status: Short(32), createdAt: Short(40) });
export const ActivityEventReadSchema = z.looseObject({ operationId: Short(128), sequence: z.number().int().min(1), type: Short(32), timestamp: Short(40), payload: z.unknown() });

export type ActivityOperation = { operationId: string; kind: string; step?: string | undefined; /** W1211-11: Code's name for the step, from the stage it ran ("Writing the plan"). */ name?: string | undefined; status: string; createdAt: string };
export type ActivityEvent = { operationId: string; sequence: number; type: string; timestamp: string; payload?: unknown };

// ---------------------------------------------------------------------------------------------------------------
// The shared formatter: Rovara Code's `sessionActivityView` (packages/contracts/src/session-activity.ts on mainline, #1552), copied unchanged below this line but for the type names, so the web shows what
// `rovara session watch` prints. Change it in Code first and copy it here again.

interface ItemBase { operationId: string; sequence: number; at: string }
/** One thing to show. `step` starts each operation; `tool` is one call, from its start to its end. */
export type SessionActivityItem =
  | ItemBase & { kind: "step"; label: string; name?: string; status?: string }
  | ItemBase & { kind: "message"; role: "assistant" | "user"; text: string; thinking?: string; model?: string }
  | ItemBase & { kind: "tool"; toolCallId: string; name: string; args: string; status: "running" | "done" | "failed"; result?: string; durationMs?: number }
  | ItemBase & { kind: "note" | "retry" | "compaction" | "error" | "status"; text: string };
type Draft = SessionActivityItem extends infer Item ? Item extends unknown ? Omit<Item, keyof ItemBase> : never : never;

type Fields = Record<string, unknown>;
const record = (value: unknown): Fields | undefined => (value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Fields) : undefined);
const text = (value: unknown): string | undefined => (typeof value === "string" && value.trim() !== "" ? value : undefined);

/** `value` cut to `max` characters, ending in an ellipsis when it was cut. */
export function clipActivityText(value: string, max: number = SESSION_ACTIVITY_TEXT_MAX): string {
  return value.length <= max ? value : `${value.slice(0, Math.max(0, max - 1))}…`;
}

/** The text blocks of a message's or a tool result's content (a string, or a list of blocks), joined. */
function blocksOf(content: unknown, type: "text" | "thinking"): string | undefined {
  if (typeof content === "string") return type === "text" ? text(content) : undefined;
  if (!Array.isArray(content)) return undefined;
  const parts = content.map(record).filter((block): block is Fields => block?.["type"] === type).map((block) => block[type]).filter((part): part is string => typeof part === "string" && part.trim() !== "");
  return parts.length === 0 ? undefined : parts.join("\n");
}

function json(value: unknown): string {
  try { return JSON.stringify(value) ?? ""; } catch { return ""; }
}

/** A message the agent wrote or was given. Tool results are left out: the tool's own item shows them. A message with nothing to read (only tool calls) is left out too. */
function messageItem(payload: Fields): Draft | undefined {
  const message = record(payload["message"]);
  const role = message?.["role"];
  if (message === undefined || (role !== "assistant" && role !== "user")) return undefined;
  const said = blocksOf(message["content"], "text");
  const thinking = role === "assistant" ? blocksOf(message["content"], "thinking") : undefined;
  if (said === undefined && thinking === undefined) return undefined;
  const model = text(message["model"]);
  return { kind: "message", role, text: clipActivityText(said ?? ""), ...(thinking === undefined ? {} : { thinking: clipActivityText(thinking) }), ...(model === undefined ? {} : { model }) };
}

function toolStart(payload: Fields): Draft | undefined {
  const toolCallId = text(payload["toolCallId"]);
  if (toolCallId === undefined) return undefined;
  return { kind: "tool", toolCallId, name: text(payload["toolName"]) ?? "tool", args: clipActivityText(json(payload["args"])), status: "running" };
}

function toolResultText(result: unknown): string | undefined {
  const content = blocksOf(record(result)?.["content"], "text");
  if (content !== undefined) return clipActivityText(content);
  const raw = typeof result === "string" ? result : result === undefined ? "" : json(result);
  return raw === "" ? undefined : clipActivityText(raw);
}

function retryItem(payload: Fields): Draft {
  const attempt = typeof payload["attempt"] === "number" ? payload["attempt"] : undefined;
  const of = typeof payload["maxAttempts"] === "number" ? ` of ${payload["maxAttempts"]}` : "";
  const why = text(payload["errorMessage"]);
  return { kind: "retry", text: `The model call failed; retrying${attempt === undefined ? "" : ` (attempt ${attempt}${of})`}${why === undefined ? "" : `: ${clipActivityText(why, 300)}`}` };
}

/** pi's events that become an item of their own. Every other pi event (turns, message starts, queue changes...) adds nothing a person needs. */
const PI_EVENTS: Record<string, (payload: Fields) => Draft | undefined> = {
  message_end: messageItem,
  tool_execution_start: toolStart,
  auto_retry_start: retryItem,
  auto_retry_end: (payload) => (payload["success"] === false ? { kind: "error", text: "The model call kept failing; the retries ran out." } : undefined),
  compaction_start: (payload) => ({ kind: "compaction", text: `Compacting the conversation${text(payload["reason"]) === undefined ? "" : ` (${String(payload["reason"])})`}.` }),
};

/** Rovara's own events (no pi event in the payload). `usage` and `result` are bookkeeping and add nothing. */
function rovaraItem(type: string, payload: Fields | undefined): Draft | undefined {
  const message = text(payload?.["message"]);
  if (type === "progress" && message !== undefined) return { kind: "note", text: clipActivityText(message) };
  if (type === "error") return { kind: "error", text: clipActivityText(message ?? "The step failed.") };
  const status = text(payload?.["status"]);
  if (type === "lifecycle" && status !== undefined) return { kind: "status", text: `Step ${status.toLowerCase()}.` };
  return undefined;
}

function stepItem(operation: ActivityOperation | undefined, event: ActivityEvent): SessionActivityItem {
  const label = operation === undefined ? "Step" : operation.step ?? operation.kind;
  return { kind: "step", operationId: event.operationId, sequence: 0, at: operation?.createdAt ?? event.timestamp, label, ...(operation?.name === undefined ? {} : { name: operation.name }), ...(operation === undefined ? {} : { status: operation.status }) };
}

/** A tool's end, written onto its start's item. An end whose start is not in the list (cut, or before the page) makes an item of its own. */
function endTool(items: SessionActivityItem[], open: Map<string, number>, event: ActivityEvent, payload: Fields): void {
  const toolCallId = text(payload["toolCallId"]) ?? "";
  const ended = { status: payload["isError"] === true ? "failed" as const : "done" as const, ...optional("result", toolResultText(payload["result"])), ...optional("durationMs", typeof payload["durationMs"] === "number" ? payload["durationMs"] : undefined) };
  const index = open.get(`${event.operationId}\u0000${toolCallId}`);
  const started = index === undefined ? undefined : items[index];
  if (index !== undefined && started?.kind === "tool") {
    items[index] = { ...started, ...ended };
    return;
  }
  items.push({ kind: "tool", operationId: event.operationId, sequence: event.sequence, at: event.timestamp, toolCallId, name: text(payload["toolName"]) ?? "tool", args: "", ...ended });
}

function optional<Key extends string, Value>(key: Key, value: Value | undefined): { [K in Key]?: Value } {
  return (value === undefined ? {} : { [key]: value }) as { [K in Key]?: Value };
}

/**
 * The items to show for a task's events so far, oldest first. Each operation starts with a `step` item (its label from `operations`, when it is listed). A client that polls keeps every
 * event it has read and calls this again with all of them: the items are rebuilt, so a tool that has since ended shows as ended.
 */
export function sessionActivityView(events: readonly ActivityEvent[], operations: readonly ActivityOperation[] = []): SessionActivityItem[] {
  const byId = new Map(operations.map((operation) => [operation.operationId, operation]));
  const items: SessionActivityItem[] = [];
  const open = new Map<string, number>();
  let current: string | undefined;
  for (const event of events) {
    if (event.operationId !== current) {
      current = event.operationId;
      items.push(stepItem(byId.get(current), event));
    }
    const payload = record(event.payload);
    const piType = typeof payload?.["type"] === "string" ? payload["type"] : undefined;
    if (piType === "tool_execution_end" && payload !== undefined) {
      endTool(items, open, event, payload);
      continue;
    }
    const draft = piType !== undefined && payload !== undefined ? PI_EVENTS[piType]?.(payload) : rovaraItem(event.type, payload);
    if (draft === undefined) continue;
    if (draft.kind === "tool") open.set(`${event.operationId}\u0000${draft.toolCallId}`, items.length);
    items.push({ ...draft, operationId: event.operationId, sequence: event.sequence, at: event.timestamp });
  }
  return items;
}
