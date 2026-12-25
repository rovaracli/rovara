// ONE-PLAN 1210 (PLAN.md 5.1, 5.2, 5.6, 5.7): the task page reads Code's ONE task view and presses its ONE action door. Cloud works out no status, action or "needs you" of its own here (P1):
//   GET  /v1/app/sessions/{ses}/view[?since=<etag>]           -> Code GET  /v1/dev/tasks/{task}/view   (If-None-Match: <etag>)         200 { view, etag } + etag header | 304 (no body)
//   POST /v1/app/sessions/{ses}/actions/{actionId} {requestId} -> Code POST /v1/dev/tasks/{task}/actions/{actionId} {requestId, version?}  Code's answer as sent
// What Cloud adds is only this:
//   - the task id comes from Cloud's own record of the session (`ses_...` in the path), never from the browser;
//   - the view is passed through as Code sent it (the app reads it tolerantly with `parseTaskView`), after one check that it is a view of THIS task (its `id` is the record's task and its `version` a count);
//   - a conditional read: Code's `etag` response header is passed to the browser (as the `etag` header and the `etag` member, which a page reads without headers), the browser names the tag it shows back as `since`
//     EXACTLY as Code gave it (Code's tag is `"<version>-<16 hex>"` and Code compares it exactly: a tag built from the version alone never matches), Code is asked with `If-None-Match`, and Code's 304 goes back
//     as a bodiless 304, so an unchanged task costs no body (a visible page asks every 3 s). An older page that sends a bare version number is asked as `"<version>"`, which Code answers with the whole view;
//   - a press forwards what Code's door takes (Code API 1.46): `confirmed`, the `confirmDigest` of the confirm the person said yes to (Code's first answer to a held press is `{ confirm, confirmDigest }`; the yes counts only
//     with that digest, so a merge made on heads that moved is refused and the new confirm comes back), and `values`, the move's form (a plan approval's reason, its run limit acceptance, the parts it leaves out). Both are
//     validated here with Code's own bounds and sent as given; Cloud decides nothing from them;
//   - a Code without the view (or the door) answers its "route not found": that is 501 NOT_ON_CODE_YET, and the app keeps its earlier task page until Code serves the view.
// Code decides who may read the task and who may press what; its refusal passes through unchanged.
import { answeredDecision, confirmProof, measuringProof, proofReceipt } from "./funnel.js";
import type { Route, RouteAnswer } from "./routes.js";
import { CodeError, isCodeAnsweredWithoutBody } from "./code-client.js";
import { isCodeRouteMissing } from "./core-task-actions.js";
import { PromptChecksViewSchema } from "@agentx/contracts";

const SESSION = "(ses_[0-9a-z]{20})";
/** The action id as the contract spells it (task-view-action.ts TaskViewActionIdSchema). */
const ACTION = "([a-z][a-z0-9_.-]{0,63})";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const VERSION_MAX = Number.MAX_SAFE_INTEGER;
/** The digest of a confirm, as Code spells it (`TaskActionPressRequestSchema.confirmDigest`). */
const DIGEST = /^[a-f0-9]{16,64}$/u;
/** The form of a move, as Code bounds it (`TaskActionPressRequestSchema.values`): field ids to a text or a list of chosen values, at most 60. Anything else is refused before Code is asked; the values are never read here. */
export function valuesOf(raw: unknown): Record<string, string | string[]> | undefined {
  if (!isObj(raw)) return undefined;
  const entries = Object.entries(raw);
  if (entries.length > 60) return undefined;
  const out: Record<string, string | string[]> = {};
  for (const [key, value] of entries) {
    if (key.length < 1 || key.length > 220) return undefined;
    if (typeof value === "string" && value.length <= 3_000) out[key] = value;
    else if (Array.isArray(value) && value.length <= 100 && value.every((one): one is string => typeof one === "string" && one.length <= 200)) out[key] = [...value];
    else return undefined;
  }
  return out;
}
/** An entity tag as Code sends one (RFC 9110: optional `W/`, then a quoted run of printable characters without a quote). Anything else is never sent on to Code, and never passed on to the browser. */
const ETAG = /^(?:W\/)?"[\x21\x23-\x7e]{1,200}"$/u;

const sessionNotFound: RouteAnswer = { status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "That session doesn't exist, or you can't see it." } } };
const notServed = (what: string): RouteAnswer => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: `This Rovara Code doesn't serve the task ${what} yet.` } } });
const badRequest = (message: string): RouteAnswer => ({ status: 400, body: { error: { code: "CONFIG_INVALID", message } } });
/** Code answered something that is not a view of this task: fixed words, nothing echoed. */
const unreadable: RouteAnswer = { status: 502, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara Code sent a task view Cloud couldn't read." } } };

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const whole = (raw: string | null): number | undefined => (raw !== null && /^[0-9]{1,16}$/u.test(raw) && Number(raw) <= VERSION_MAX ? Number(raw) : undefined);

/**
 * The Proof tab's AI behaviour checks (`proof.promptChecks`), read with Code's own `PromptChecksViewSchema` (the schema reaches Node-only code, so it is read here and not in the browser): what the schema reads is what the page gets,
 * and a block it cannot read is left out (the page then draws nothing, never a guess). Every other member of the view is passed on as sent.
 */
function withReadChecks(view: Obj): Obj {
  const proof = view["proof"];
  if (!isObj(proof) || proof["promptChecks"] === undefined) return view;
  const read = PromptChecksViewSchema.safeParse(proof["promptChecks"]);
  const { promptChecks: _sent, ...rest } = proof; void _sent;
  return { ...view, proof: read.success ? { ...rest, promptChecks: read.data } : rest };
}

/** Code's answer as a view of `taskId`: `{ view }` or the view itself. Undefined when it is not a view of that task. */
export function viewOf(raw: unknown, taskId: string): Obj | undefined {
  const view = isObj(raw) && isObj(raw["view"]) ? raw["view"] : raw;
  if (!isObj(view) || view["id"] !== taskId || typeof view["version"] !== "number" || !Number.isSafeInteger(view["version"]) || view["version"] < 0) return undefined;
  return withReadChecks(view);
}

/**
 * L2 (Code #2232, owner decision 4): what is pending as a broker estimate for the task, in dollars, from Code's task read (`estimatePending: { usd }`). It is NEVER part of what was spent: the page's "Spent" stays the view's
 * `cost.spentUsd` (Code's `money.spentMicros`), and this figure is drawn on its own line, never added to it. Code sends it only to a reader who may see the task's money, and only when there is one; anything else is none.
 */
export function estimatePendingOf(raw: unknown, taskId: string): number | undefined {
  const task = isObj(raw) && isObj(raw["task"]) ? raw["task"] : raw;
  if (!isObj(task) || task["taskId"] !== taskId) return undefined;
  const pending = task["estimatePending"], usd = isObj(pending) ? pending["usd"] : undefined;
  return typeof usd === "number" && Number.isFinite(usd) && usd > 0 && usd <= 1_000_000 ? usd : undefined;
}
const TASK_READ = { "x-agentx-task-view": "2" };

export const TASK_VIEW_ROUTES: Route[] = [
  {
    // GET /v1/app/sessions/{id}/estimate-pending: the task's pending estimate (L2), from Code's task read as this person. `{}` when there is none or Code does not send it (an older Code, a reader who may not see money).
    // The page asks once per view version (an estimate is booked or taken out when a run settles, which moves the version), never on the 3-second view poll.
    method: "GET", path: new RegExp(`^/sessions/${SESSION}/estimate-pending$`, "u"),
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const usd = estimatePendingOf(await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}`, { headers: TASK_READ }), record.taskId);
      return { status: 200, body: usd === undefined ? {} : { estimatePendingUsd: usd } };
    },
  },
  {
    // GET /v1/app/sessions/{id}/view[?since=<etag>]: the task view of the session's task, for this person, with Code's etag; 304 when Code says the page's tag is still current.
    method: "GET", path: new RegExp(`^/sessions/${SESSION}/view$`, "u"),
    answer: async (context) => {
      // `since`: the tag the page shows, exactly as Code gave it; an older page's bare version number is sent as the quoted number (it never matches Code's tag, so Code answers the whole view).
      const asked = context.query.get("since"), number = asked === null ? undefined : whole(asked);
      const since = asked === null ? undefined : number !== undefined ? `"${String(number)}"` : ETAG.test(asked) ? asked : undefined;
      if (asked !== null && since === undefined) return badRequest("since must be the tag of the task view you have.");
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      let raw: unknown;
      const seen: { tag?: string } = {};
      const onResponse = (response: { headers: Headers }): void => { const sent = response.headers.get("etag"); if (sent !== null && ETAG.test(sent)) seen.tag = sent; };
      const tagged = (): Record<string, string> => (seen.tag === undefined ? {} : { etag: seen.tag });
      try {
        raw = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/view`, { onResponse, ...(since === undefined ? {} : { headers: { "if-none-match": since } }) });
      } catch (error) {
        if (error instanceof CodeError && error.status === 304) return { status: 304, body: undefined, headers: tagged() };
        if (isCodeRouteMissing(error)) return notServed("view");
        throw error;
      }
      const view = viewOf(raw, record.taskId);
      const tickets = view && proofReceipt(view, context.session.access.developerId);
      return view === undefined ? unreadable : { status: 200, body: { view, ...(tickets?.length ? { proofTickets: tickets } : {}), ...(seen.tag === undefined ? {} : { etag: seen.tag }) }, headers: tagged() };
    },
  },
  {
    // A ticket is valid only against a fresh authorized read of this very task, reader, candidate and row.
    method: "POST", path: new RegExp(`^/sessions/${SESSION}/proof-viewed$`, "u"),
    answer: async context => {
      const body = context.body, empty = { status: 200, body: {} };
      if (!measuringProof()) return empty;
      if (!isObj(body) || Object.keys(body).length !== 1 || !Array.isArray(body.tickets) || !body.tickets.length ||
          body.tickets.length > 12 || !body.tickets.every((ticket: unknown) => typeof ticket === "string" && /^[A-Za-z0-9_-]{43}$/u.test(ticket))) return badRequest("Invalid receipt.");
      const record = await context.work.get(context.params[0]!);
      if (!record) return empty;
      const raw = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/view`);
      const view = viewOf(raw, record.taskId);
      if (view) await confirmProof(view, context.session.access.developerId, body.tickets as string[]).catch(() => undefined);
      return empty;
    },
  },
  {
    // POST /v1/app/sessions/{id}/actions/{actionId} {requestId, version?}: one press of an action the view offered, through Code's one action door. Code checks who may, and the version.
    method: "POST", path: new RegExp(`^/sessions/${SESSION}/actions/${ACTION}$`, "u"),
    answer: async (context) => {
      const input = isObj(context.body) ? context.body : {};
      const requestId = input["requestId"], version = input["version"], confirmed = input["confirmed"], confirmDigest = input["confirmDigest"], rawValues = input["values"];
      if (typeof requestId !== "string" || !UUID.test(requestId)) return badRequest("requestId must be a UUID.");
      if (version !== undefined && (typeof version !== "number" || !Number.isSafeInteger(version) || version < 0)) return badRequest("version must be a version number.");
      if (confirmed !== undefined && confirmed !== true) return badRequest("confirmed must be true when sent.");
      if (confirmDigest !== undefined && (typeof confirmDigest !== "string" || !DIGEST.test(confirmDigest))) return badRequest("confirmDigest must be the digest Code sent with the confirm.");
      const values = rawValues === undefined ? undefined : valuesOf(rawValues);
      if (rawValues !== undefined && values === undefined) return badRequest("values must be the answers to the form, each a text or a list of texts.");
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const answered = () => answeredDecision(record.taskId, context.params[1]!, version, requestId);
      let answer: unknown;
      try {
        answer = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/actions/${encodeURIComponent(context.params[1]!)}`, {
          method: "POST", body: { requestId: requestId.toLowerCase(), ...(version === undefined ? {} : { version }), ...(confirmed === true ? { confirmed: true } : {}), ...(typeof confirmDigest === "string" ? { confirmDigest } : {}), ...(values === undefined ? {} : { values }) },
        });
      } catch (error) {
        if (isCodeRouteMissing(error)) return notServed("action door");
        // Code took the press and said nothing more: done; the page reads the view again (never "outcome unknown" for an accepted press).
        if (isCodeAnsweredWithoutBody(error)) { answered();return { status: 200, body: { done: true } }; }
        // Code refused until the person confirms, or until an admin approves: said to the page (a confirm step, or who can approve), never dropped.
        const held = error instanceof CodeError ? pendingOf(error.body) : undefined;
        // A 409 that carries a confirm is Code saying the confirm the person said yes to is not the one it shows now (a merge's heads moved): the new confirm is shown, marked as changed. Nothing was done.
        if (held !== undefined) return { status: 200, body: { pending: held.kind === "confirm" && error instanceof CodeError && error.status === 409 ? { ...held, changed: true } : held } };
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
      answered();
      return { status: 200, body: { done: true, ...(next === undefined ? {} : { view: next }), ...(href === undefined ? {} : { href }) } };
    },
  },
];

/** A press answer Cloud cannot read as done or held: never shown as done. */
const unconfirmed: RouteAnswer = { status: 502, body: { error: { code: "INVALID_RESPONSE", message: "Rovara couldn't confirm that. Refresh to check." } } };

/** At most eight fields (Code's `InputSpec` bound), each a plain object, the whole under 20,000 characters when written out; anything else is not passed on. */
function formFieldsOf(raw: unknown): unknown[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 8 || !raw.every(isObj)) return undefined;
  return JSON.stringify(raw).length <= 20_000 ? raw : undefined;
}
/** The confirm as lines (Code API 1.46+, `confirmLines`): a title, up to 20 lines (the risk and each reason on its own line) and the button's own word. Absent from an older Code, which sends the one sentence. */
export type ConfirmLines = { title?: string; lines: string[]; button?: string; danger?: true };
/** A press Code holds: until the person confirms (with Code's sentence), or until someone approves (who, when Code names them). */
export type PressPending = { kind: "confirm"; words?: string; lines?: ConfirmLines; digest?: string; fields?: unknown[]; title?: string; changed?: true } | { kind: "approval"; approver: "admin" | "owner"; words?: string; approvers: string[] };
const CONFIRM_CODES = new Set(["NEEDS_CONFIRMATION", "CONFIRMATION_REQUIRED", "CONFIRM_REQUIRED"]), ADMIN_CODES = new Set(["NEEDS_ADMIN_APPROVAL", "APPROVAL_REQUIRED", "ADMIN_APPROVAL_REQUIRED"]);
/** The most characters of a confirm sentence Cloud passes on (Code's own `CONFIRM_WORDS_MAX` keeps the risk lines whole; 300 cut them). */
const CONFIRM_WORDS_MAX = 1200;
const words = (value: unknown, max = 300): string | undefined => typeof value === "string" && value.trim() !== "" && value.length <= max ? value.trim() : undefined;
/** `confirmLines` read tolerantly: at most 20 lines of at most 600 characters; no line, no lines. */
function confirmLinesOf(raw: unknown): ConfirmLines | undefined {
  if (!isObj(raw) || !Array.isArray(raw["lines"])) return undefined;
  const lines = raw["lines"].flatMap(line => { const said = words(line, 600); return said === undefined ? [] : [said]; }).slice(0, 20);
  if (lines.length === 0) return undefined;
  const title = words(raw["title"], 120), button = words(raw["button"], 30);
  return { lines, ...(title === undefined ? {} : { title }), ...(button === undefined ? {} : { button }), ...(raw["danger"] === true ? { danger: true as const } : {}) };
}
/**
 * Code's answer (or refusal body) read as a held press, tolerantly: `status` / `outcome` / `error.code` naming a confirmation or an approval (the shapes Code's other actions use:
 * NEEDS_CONFIRMATION, NEEDS_OWNER_APPROVAL, NEEDS_ADMIN_APPROVAL), or a bare `confirm` sentence. Names of who can approve come from `approvers` (names or `{ name }`), at most five.
 */
export function pendingOf(raw: unknown): PressPending | undefined {
  if (!isObj(raw)) return undefined;
  const error = isObj(raw["error"]) ? raw["error"] : undefined;
  const key = [raw["status"], raw["outcome"], error?.["code"]].find((one): one is string => typeof one === "string")?.toUpperCase();
  const said = words(raw["confirm"], CONFIRM_WORDS_MAX) ?? words(raw["message"], 600) ?? words(error?.["message"], 600);
  if (key === "NEEDS_OWNER_APPROVAL" || (key !== undefined && ADMIN_CODES.has(key))) {
    const list = Array.isArray(raw["approvers"]) ? raw["approvers"] : [];
    const approvers = list.flatMap(one => { const name = typeof one === "string" ? words(one, 120) : isObj(one) ? words(one["name"], 120) : undefined; return name === undefined ? [] : [name]; }).slice(0, 5);
    return { kind: "approval", approver: key === "NEEDS_OWNER_APPROVAL" ? "owner" : "admin", ...(said === undefined ? {} : { words: said }), approvers };
  }
  const lines = confirmLinesOf(raw["confirmLines"]);
  if ((key !== undefined && CONFIRM_CODES.has(key)) || words(raw["confirm"], CONFIRM_WORDS_MAX) !== undefined || lines !== undefined) {
    // The digest of THIS confirm (Code API 1.46): the yes counts only with it. A value that is not a digest is dropped, never passed on.
    const digest = typeof raw["confirmDigest"] === "string" && DIGEST.test(raw["confirmDigest"]) ? raw["confirmDigest"] : undefined;
    // The form the confirm asks for (Code API 1.48 `fields`, Close with unpublished work) and the dialog's own title: passed on as Code sent them, bounded; the page reads them tolerantly and Code judges the values again.
    const fields = formFieldsOf(raw["fields"]), title = words(raw["title"], 120);
    return { kind: "confirm", ...(said === undefined ? {} : { words: said }), ...(lines === undefined ? {} : { lines }), ...(digest === undefined ? {} : { digest }), ...(fields === undefined ? {} : { fields }), ...(title === undefined ? {} : { title }) };
  }
  return undefined;
}

