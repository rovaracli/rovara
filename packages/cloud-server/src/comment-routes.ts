// Comments on a task's requirements, design and plan, passed to Rovara Code as the signed-in person (Code API 1.27, Rovara-Code #1886: "Rovara reads review comments on Request changes").
//
//   GET  /v1/app/tasks/{t}/comments[?document=&version=]      -> Code GET  /v1/dev/tasks/{t}/comments[?document=&version=]   { comments }
//   POST /v1/app/tasks/{t}/comments                           -> Code POST /v1/dev/tasks/{t}/comments                         { comment }
//   POST /v1/app/tasks/{t}/comments/{c}/resolve { resolved? } -> Code POST /v1/dev/tasks/{t}/comments/{c}/resolve            { comment }
//
// Rules:
//   - Code decides everything: who may post, whether a comment is a `review` (an owner's or People member's comment on the current version while its review waits: Request changes sends it to Rovara)
//     or a `note` (a viewer's, one after approval, one on an old version: never read by Rovara), and that only the owner or a People member resolves. Cloud adds no rule that could widen any of that.
//   - A comment's `version`, `kind` and `handled` (what Rovara did with it in the next version: changed, not changed with its reason, or not answered) are optional: an older Code sends none and the comment is
//     passed on without them. A `kind` or an outcome this Cloud does not know is left out, never a reason to refuse the list. The body is rebuilt field by field.
//   - The list also says what the reader is on this task (`you.role`, from Code's People view), so the page can word who reads a comment and offer Resolve. It is for the words only: Code decides again on every press.
//   - A Code with no comment route (its own "route not found" 404, or a 501) is answered 501 NOT_ON_CODE_YET in fixed words, so the page shows that comments are not available on this installation and saves nothing.
import { CodeError, SignInEnded } from "./code-client.js";
import { isCodeRouteMissing, isCoreNotYet } from "./core-task-actions.js";
import { projectView } from "./people-routes.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

const TASK_ID = "([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const COMMENTS_MAX = 100;
/** Code's own limit for one comment (2,000 characters). */
export const COMMENT_TEXT_MAX = 2000;
const REASON_MAX = 400;
const DOCUMENTS: readonly string[] = ["requirements", "design", "plan"];
const OUTCOMES: readonly string[] = ["changed", "not_changed", "not_answered"];
const ROLES: readonly string[] = ["owner", "commenter", "viewer"];

export const COMMENT_WORDS = {
  notYet: "Comments aren't available on this installation yet.",
  invalid: "Send a request id, the document, the comment, and if it is on one passage, that passage; nothing else is read.",
  invalidResolve: "Say whether the comment is resolved or open again; nothing else is read.",
  invalidQuery: "Ask for one document (requirements, design or plan) and one version, or neither.",
  unreadable: "Rovara answered a comment in an unexpected way. Reload this page.",
} as const;

const answer = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): string | undefined => (typeof value === "string" ? value.slice(0, max) : undefined);
const some = (entries: Record<string, unknown>): Record<string, unknown> => Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined));
const whole = (value: unknown): number | undefined => (typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 1_000 ? value : undefined);

/** How Rovara handled a comment in the version it wrote next; undefined for anything that is not one of the three outcomes with a version. */
function handledOf(value: unknown): Record<string, unknown> | undefined {
  if (!isRecord(value) || typeof value["outcome"] !== "string" || !OUTCOMES.includes(value["outcome"])) return undefined;
  const version = whole(value["version"]);
  return version === undefined ? undefined : { outcome: value["outcome"], reason: text(value["reason"], REASON_MAX) ?? "", version };
}

/** One comment as the app reads it: only the named fields, `kind` and `handled` only when Code sent a known one. */
export function commentOf(raw: Record<string, unknown>): Record<string, unknown> {
  const author = isRecord(raw["author"]) ? raw["author"] : {};
  const kind = raw["kind"] === "review" || raw["kind"] === "note" ? raw["kind"] : undefined;
  return some({
    commentId: text(raw["commentId"], 80), document: text(raw["document"], 20), author: some({ developerId: text(author["developerId"], 80), name: text(author["name"], 200) }),
    text: text(raw["text"], 2000), at: text(raw["at"], 40), rev: typeof raw["rev"] === "number" && Number.isFinite(raw["rev"]) ? raw["rev"] : undefined, resolved: typeof raw["resolved"] === "boolean" ? raw["resolved"] : undefined,
    anchor: text(raw["anchor"], 80), replyTo: text(raw["replyTo"], 80), version: whole(raw["version"]), kind, handled: handledOf(raw["handled"]),
  });
}

/** Code answered that it has no such route (an older Code), in either of the ways it says so. */
const notServed = (error: unknown): boolean => isCodeRouteMissing(error) || isCoreNotYet(error) || (error instanceof CodeError && error.status === 501);
const notYet = (): RouteAnswer => answer(501, "NOT_ON_CODE_YET", COMMENT_WORDS.notYet);

/**
 * What the reader is on this task, from Code's People view: `owner`, `commenter` or `viewer` by their live access, `other` for someone not on the list (a stored share, a Slack channel share). Undefined when the view
 * cannot be read (the page then claims nothing and offers no Resolve). An ended sign-in is not swallowed.
 */
async function readerRole(context: RouteContext, taskId: string): Promise<string | undefined> {
  let raw: unknown;
  try {
    raw = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(taskId)}/people`);
  } catch (error) {
    if (error instanceof SignInEnded) throw error;
    return undefined;
  }
  const view = isRecord(raw) ? projectView(raw["view"]) : undefined;
  if (view === undefined) return undefined;
  const mine = view.people.find((person) => person["you"] === true);
  const role = mine?.["effectiveRole"];
  return typeof role === "string" && ROLES.includes(role) ? role : "other";
}

/** `?document=` and `?version=`, each optional and checked; undefined for anything else. */
function filterOf(query: URLSearchParams): string | undefined {
  const keys = [...query.keys()];
  if (keys.some((key) => key !== "document" && key !== "version")) return undefined;
  const document = query.get("document"), version = query.get("version");
  if (document !== null && !DOCUMENTS.includes(document)) return undefined;
  if (version !== null && !/^[1-9][0-9]{0,3}$/u.test(version)) return undefined;
  const parts = [...(document === null ? [] : ["document=" + document]), ...(version === null ? [] : ["version=" + version])];
  return parts.length === 0 ? "" : "?" + parts.join("&");
}

async function list(context: RouteContext): Promise<RouteAnswer> {
  const filter = filterOf(context.query);
  if (filter === undefined) return answer(400, "CONFIG_INVALID", COMMENT_WORDS.invalidQuery);
  const taskId = context.params[0]!;
  let read: { comments?: unknown[] };
  let role: string | undefined;
  try {
    [read, role] = await Promise.all([context.client.json<{ comments?: unknown[] }>(context.session, `/v1/dev/tasks/${encodeURIComponent(taskId)}/comments${filter}`), readerRole(context, taskId)]);
  } catch (error) {
    if (notServed(error)) return notYet();
    throw error;
  }
  const comments = (Array.isArray(read.comments) ? read.comments.slice(0, COMMENTS_MAX) : []).filter(isRecord).map(commentOf);
  return { status: 200, body: { comments, ...(role === undefined ? {} : { you: { role } }) } };
}

/** The body of a new comment, rebuilt; undefined when it is not what the page sends. A member that is not named here is not read and not passed on (Code decides `kind`; the page cannot). */
function createBody(body: unknown): Record<string, unknown> | undefined {
  if (!isRecord(body)) return undefined;
  const { requestId, document, anchor, replyTo, version } = body;
  const words = typeof body["text"] === "string" ? body["text"].trim() : "";
  if (typeof requestId !== "string" || !UUID.test(requestId) || typeof document !== "string" || !DOCUMENTS.includes(document) || words === "" || words.length > COMMENT_TEXT_MAX) return undefined;
  if (anchor !== undefined && (typeof anchor !== "string" || anchor === "" || anchor.length > 80)) return undefined;
  if (replyTo !== undefined && (typeof replyTo !== "string" || !UUID.test(replyTo))) return undefined;
  if (version !== undefined && whole(version) === undefined) return undefined;
  return { requestId, document, text: words, ...(anchor === undefined ? {} : { anchor }), ...(replyTo === undefined ? {} : { replyTo }), ...(version === undefined ? {} : { version }) };
}

/** Code's `{ comment }`, rebuilt, or the fixed words for an answer that does not read. */
function written(raw: unknown, status: number): RouteAnswer {
  const comment = isRecord(raw) && isRecord(raw["comment"]) ? commentOf(raw["comment"]) : undefined;
  if (comment === undefined || typeof comment["commentId"] !== "string" || typeof comment["text"] !== "string") return answer(502, "INVALID_RESPONSE", COMMENT_WORDS.unreadable);
  return { status, body: { comment } };
}

async function post(context: RouteContext): Promise<RouteAnswer> {
  const body = createBody(context.body);
  if (body === undefined) return answer(400, "CONFIG_INVALID", COMMENT_WORDS.invalid);
  let raw: unknown;
  try {
    raw = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(context.params[0]!)}/comments`, { method: "POST", body });
  } catch (error) {
    if (notServed(error)) return notYet();
    throw error;
  }
  return written(raw, 201);
}

async function resolve(context: RouteContext): Promise<RouteAnswer> {
  const body = context.body;
  if (!isRecord(body) || Object.keys(body).some((key) => key !== "resolved" && key !== "requestId") || (body["resolved"] !== undefined && typeof body["resolved"] !== "boolean")
    || (body["requestId"] !== undefined && (typeof body["requestId"] !== "string" || !UUID.test(body["requestId"])))) return answer(400, "CONFIG_INVALID", COMMENT_WORDS.invalidResolve);
  const sent = { ...(body["requestId"] === undefined ? {} : { requestId: body["requestId"] }), resolved: body["resolved"] ?? true };
  let raw: unknown;
  try {
    raw = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(context.params[0]!)}/comments/${encodeURIComponent(context.params[1]!)}/resolve`, { method: "POST", body: sent });
  } catch (error) {
    if (notServed(error)) return notYet();
    throw error;
  }
  return written(raw, 200);
}

export const COMMENT_ROUTES: Route[] = [
  { method: "GET", path: new RegExp(`^/tasks/${TASK_ID}/comments$`, "iu"), answer: list },
  { method: "POST", path: new RegExp(`^/tasks/${TASK_ID}/comments$`, "iu"), answer: post },
  { method: "POST", path: new RegExp(`^/tasks/${TASK_ID}/comments/${TASK_ID}/resolve$`, "iu"), answer: resolve },
];
