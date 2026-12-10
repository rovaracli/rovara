// ONE-PLAN 1210 (PLAN.md 5.1, 5.2, 5.6, 5.7): the task page reads Code's ONE task view and presses its ONE action door. Cloud works out no status, action or "needs you" of its own here (P1):
//   GET  /v1/app/sessions/{ses}/view[?since=<version>]        -> Code GET  /v1/dev/tasks/{task}/view   (If-None-Match: "<version>")   200 { view } | 304 (no body)
//   POST /v1/app/sessions/{ses}/actions/{actionId} {requestId} -> Code POST /v1/dev/tasks/{task}/actions/{actionId} {requestId, version?}  Code's answer as sent
// What Cloud adds is only this:
//   - the task id comes from Cloud's own record of the session (`ses_...` in the path), never from the browser;
//   - the view is passed through as Code sent it (the app reads it tolerantly with `parseTaskView`), after one check that it is a view of THIS task (its `id` is the record's task and its `version` a count);
//   - a conditional read: the browser names the version it shows (`since`), Code is asked with `If-None-Match`, and Code's 304 goes back as a bodiless 304, so an unchanged task costs no body (a visible page asks every 3 s);
//   - a Code without the view (or the door) answers its "route not found": that is 501 NOT_ON_CODE_YET, and the app keeps its earlier task page until Code serves the view.
// Code decides who may read the task and who may press what; its refusal passes through unchanged.
import type { Route, RouteAnswer } from "./routes.js";
import { CodeError, isCodeAnsweredWithoutBody } from "./code-client.js";
import { isCodeRouteMissing } from "./core-task-actions.js";

const SESSION = "(ses_[0-9a-z]{20})";
/** The action id as the contract spells it (task-view-action.ts TaskViewActionIdSchema). */
const ACTION = "([a-z][a-z0-9_.-]{0,63})";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const VERSION_MAX = Number.MAX_SAFE_INTEGER;

const sessionNotFound: RouteAnswer = { status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "That session doesn't exist, or you can't see it." } } };
const notServed = (what: string): RouteAnswer => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: `This Rovara Code doesn't serve the task ${what} yet.` } } });
const badRequest = (message: string): RouteAnswer => ({ status: 400, body: { error: { code: "CONFIG_INVALID", message } } });
/** Code answered something that is not a view of this task: fixed words, nothing echoed. */
const unreadable: RouteAnswer = { status: 502, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara Code sent a task view Cloud couldn't read." } } };

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const whole = (raw: string | null): number | undefined => (raw !== null && /^[0-9]{1,16}$/u.test(raw) && Number(raw) <= VERSION_MAX ? Number(raw) : undefined);

/** Code's answer as a view of `taskId`: `{ view }` or the view itself. Undefined when it is not a view of that task. */
export function viewOf(raw: unknown, taskId: string): Obj | undefined {
  const view = isObj(raw) && isObj(raw["view"]) ? raw["view"] : raw;
  if (!isObj(view) || view["id"] !== taskId || typeof view["version"] !== "number" || !Number.isSafeInteger(view["version"]) || view["version"] < 0) return undefined;
  return view;
}

export const TASK_VIEW_ROUTES: Route[] = [
  {
    // GET /v1/app/sessions/{id}/view[?since=N]: the task view of the session's task, for this person; 304 when it is still version N.
    method: "GET", path: new RegExp(`^/sessions/${SESSION}/view$`, "u"),
    answer: async (context) => {
      const since = context.query.has("since") ? whole(context.query.get("since")) : undefined;
      if (context.query.has("since") && since === undefined) return badRequest("since must be a version number.");
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      let raw: unknown;
      try {
        raw = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/view`, since === undefined ? {} : { headers: { "if-none-match": `"${String(since)}"` } });
      } catch (error) {
        if (error instanceof CodeError && error.status === 304) return { status: 304, body: undefined };
        if (isCodeRouteMissing(error)) return notServed("view");
        throw error;
      }
      const view = viewOf(raw, record.taskId);
      return view === undefined ? unreadable : { status: 200, body: { view } };
    },
  },
  {
    // POST /v1/app/sessions/{id}/actions/{actionId} {requestId, version?}: one press of an action the view offered, through Code's one action door. Code checks who may, and the version.
    method: "POST", path: new RegExp(`^/sessions/${SESSION}/actions/${ACTION}$`, "u"),
    answer: async (context) => {
      const input = isObj(context.body) ? context.body : {};
      const requestId = input["requestId"], version = input["version"], confirmed = input["confirmed"];
      if (typeof requestId !== "string" || !UUID.test(requestId)) return badRequest("requestId must be a UUID.");
      if (version !== undefined && (typeof version !== "number" || !Number.isSafeInteger(version) || version < 0)) return badRequest("version must be a version number.");
      if (confirmed !== undefined && confirmed !== true) return badRequest("confirmed must be true when sent.");
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      let answer: unknown;
      try {
        answer = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/actions/${encodeURIComponent(context.params[1]!)}`, {
          method: "POST", body: { requestId: requestId.toLowerCase(), ...(version === undefined ? {} : { version }), ...(confirmed === true ? { confirmed: true } : {}) },
        });
      } catch (error) {
        if (isCodeRouteMissing(error)) return notServed("action door");
        // Code took the press and said nothing more: done; the page reads the view again (never "outcome unknown" for an accepted press).
        if (isCodeAnsweredWithoutBody(error)) return { status: 200, body: { done: true } };
        // Code refused until the person confirms, or until an admin approves: said to the page (a confirm step, or who can approve), never dropped.
        const held = error instanceof CodeError ? pendingOf(error.body) : undefined;
        if (held !== undefined) return { status: 200, body: { pending: held } };
        throw error;
      }
      // Code's answer: a press waiting for a confirmation or an approval, a new view of THIS task, an address to open, or an empty object. Only those count as done; any other
      // shape (an unknown status, a view of another task, a garbled href) is not taken as done: the page says it couldn't confirm and the person refreshes.
      if (!isObj(answer)) return unconfirmed;
      const pending = pendingOf(answer);
      if (pending !== undefined) return { status: 200, body: { pending } };
      const next = answer["view"] === undefined ? undefined : viewOf(answer["view"], record.taskId);
      const href = typeof answer["href"] === "string" && answer["href"].length > 0 && answer["href"].length <= 2048 ? answer["href"] : undefined;
      if (answer["view"] !== undefined && next === undefined) return unconfirmed;
      if (answer["href"] !== undefined && href === undefined) return unconfirmed;
      if (next === undefined && href === undefined && Object.keys(answer).length > 0) return unconfirmed;
      return { status: 200, body: { done: true, ...(next === undefined ? {} : { view: next }), ...(href === undefined ? {} : { href }) } };
    },
  },
];

/** A press answer Cloud cannot read as done or held: never shown as done. */
const unconfirmed: RouteAnswer = { status: 502, body: { error: { code: "INVALID_RESPONSE", message: "Rovara couldn't confirm that. Refresh to check." } } };

/** A press Code holds: until the person confirms (with Code's sentence), or until someone approves (who, when Code names them). */
export type PressPending = { kind: "confirm"; words?: string } | { kind: "approval"; approver: "admin" | "owner"; words?: string; approvers: string[] };
const CONFIRM_CODES = new Set(["NEEDS_CONFIRMATION", "CONFIRMATION_REQUIRED", "CONFIRM_REQUIRED"]), ADMIN_CODES = new Set(["NEEDS_ADMIN_APPROVAL", "APPROVAL_REQUIRED", "ADMIN_APPROVAL_REQUIRED"]);
const words = (value: unknown, max = 300): string | undefined => typeof value === "string" && value.trim() !== "" && value.length <= max ? value.trim() : undefined;
/**
 * Code's answer (or refusal body) read as a held press, tolerantly: `status` / `outcome` / `error.code` naming a confirmation or an approval (the shapes Code's other actions use:
 * NEEDS_CONFIRMATION, NEEDS_OWNER_APPROVAL, NEEDS_ADMIN_APPROVAL), or a bare `confirm` sentence. Names of who can approve come from `approvers` (names or `{ name }`), at most five.
 */
export function pendingOf(raw: unknown): PressPending | undefined {
  if (!isObj(raw)) return undefined;
  const error = isObj(raw["error"]) ? raw["error"] : undefined;
  const key = [raw["status"], raw["outcome"], error?.["code"]].find((one): one is string => typeof one === "string")?.toUpperCase();
  const said = words(raw["confirm"]) ?? words(raw["message"], 600) ?? words(error?.["message"], 600);
  if (key === "NEEDS_OWNER_APPROVAL" || (key !== undefined && ADMIN_CODES.has(key))) {
    const list = Array.isArray(raw["approvers"]) ? raw["approvers"] : [];
    const approvers = list.flatMap(one => { const name = typeof one === "string" ? words(one, 120) : isObj(one) ? words(one["name"], 120) : undefined; return name === undefined ? [] : [name]; }).slice(0, 5);
    return { kind: "approval", approver: key === "NEEDS_OWNER_APPROVAL" ? "owner" : "admin", ...(said === undefined ? {} : { words: said }), approvers };
  }
  if ((key !== undefined && CONFIRM_CODES.has(key)) || words(raw["confirm"]) !== undefined) return { kind: "confirm", ...(said === undefined ? {} : { words: said }) };
  return undefined;
}

