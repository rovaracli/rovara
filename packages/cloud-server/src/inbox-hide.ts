// Dismiss and snooze (Batch 1204AD): `POST /v1/app/inbox/hide`, `POST /v1/app/inbox/unhide` and `GET /v1/app/inbox?view=hidden`. A person hides an inbox item for THEMSELVES; it never
// changes the task, its pull request or anyone else's list. Each one asks Rovara Code as the signed-in person (Code decides whose rows these are), so Cloud only:
//   - checks the shape the page sends (exact keys, ids, a snooze's end in the near future) and sends nothing else on;
//   - reads a Code that has none of it (404, 501) as one fixed 501 NOT_ON_CODE_YET, which the app reads as "hide the controls";
//   - for the hidden list: keeps only the fields the app draws and, because an older Code ignores `view=hidden` and answers its ordinary inbox, reads a page whose rows do not
//     all say how they are hidden as "Code has no hidden list" (never a list of everything as if it were hidden).
// Every write is a non-GET under /v1/web, so the handler's CSRF check covers it already.
import type { CodeError } from "./code-client.js";
import { isCodeRouteMissing, isCoreNotYet, refusalOf } from "./core-task-actions.js";
import { INBOX_ROUTES, inboxShared } from "./inbox-routes.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

const { projectRow, placeSessions, ID, REQUEST_ID, CURSOR, PAGE_MAX, READ_IDS_MAX, notAvailable, badRequest, unreadable, isObj } = inboxShared;
const MODES = new Set(["dismiss", "snooze"]);
/** A snooze ends within 30 days (Code refuses a longer one): a longer one is a mistake, not a snooze. */
const SNOOZE_MAX_MS = 30 * 864e5;

/** An ISO time the page sent, as the ISO string Code is sent; undefined when it is not a time. */
const isoOf = (value: unknown): string | undefined => {
  if (typeof value !== "string" || value.length > 40) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
};
const idsOf = (value: unknown): string[] | undefined => (Array.isArray(value) && value.length >= 1 && value.length <= READ_IDS_MAX && value.every((id) => typeof id === "string" && ID.test(id)) ? (value as string[]) : undefined);
/**
 * This Code has no hiding: a 501, a NOT_ON_CODE_YET, or a 404 for the route itself (Code's own "route not found", its `route_not_served` reason, "not on this engine yet", or a 404 with no Code error body at all).
 * A Code that has hiding answers a 404 NOT_FOUND for an item that is not in the inbox as it was shown; that is a refusal about the item, never "not on Code" (Batch 1204AD review).
 */
export function gone(error: unknown): boolean {
  const refusal = refusalOf(error);
  if (refusal === undefined) return false;
  if (refusal.status === 501 || refusal.code === "NOT_ON_CODE_YET") return true;
  if (refusal.status !== 404) return false;
  const body = (error as CodeError).body, said = isObj(body) && isObj(body["error"]) ? body["error"] : undefined;
  return said === undefined || isCodeRouteMissing(error) || isCoreNotYet(error) || said["reason"] === "route_not_served";
}
/** Code's 404 NOT_FOUND for an item that is not in the person's inbox as shown (it moved on, or it is not theirs): said in one fixed sentence, and the page keeps its controls. */
export const INBOX_ITEM_GONE_WORDS = "That item is no longer in your Inbox.";
const itemGone = (error: unknown): boolean => refusalOf(error)?.status === 404 && refusalOf(error)?.code === "NOT_FOUND" && !gone(error);
const itemGoneAnswer: RouteAnswer = { status: 404, body: { error: { code: "NOT_FOUND", message: INBOX_ITEM_GONE_WORDS } } };

/** `view=hidden` is the only thing that selects the list; `limit` and `cursor` page it; nothing else is read. */
function hiddenQuery(query: URLSearchParams): { limit: number; cursor?: string } | undefined {
  for (const key of query.keys()) if (key !== "view" && key !== "limit" && key !== "cursor") return undefined;
  const limitText = query.get("limit");
  const limit = limitText === null ? PAGE_MAX : /^[0-9]{1,2}$/u.test(limitText) ? Number(limitText) : Number.NaN;
  if (!Number.isInteger(limit) || limit < 1 || limit > PAGE_MAX) return undefined;
  const cursor = query.get("cursor");
  if (cursor !== null && !CURSOR.test(cursor)) return undefined;
  return { limit, ...(cursor === null ? {} : { cursor }) };
}

/** How an item is hidden, as Code says it, in the shape the app reads; undefined when it is not that shape. */
function hiddenOf(value: unknown): { mode: string; until?: string; since: string; stillBlocking?: true } | undefined {
  if (!isObj(value) || typeof value["mode"] !== "string" || !MODES.has(value["mode"])) return undefined;
  const since = isoOf(value["since"]), until = value["until"] === undefined ? undefined : isoOf(value["until"]);
  if (since === undefined || (value["until"] !== undefined && until === undefined)) return undefined;
  return { mode: value["mode"], ...(until === undefined ? {} : { until }), since, ...(value["stillBlocking"] === true ? { stillBlocking: true as const } : {}) };
}

/** `GET /v1/app/inbox?view=hidden`: the person's hidden rows, each with how it is hidden and where it opens. */
async function hiddenPage(context: RouteContext): Promise<RouteAnswer> {
  const asked = hiddenQuery(context.query);
  if (asked === undefined) return badRequest;
  const forward = new URLSearchParams({ view: "hidden", limit: String(asked.limit), ...(asked.cursor === undefined ? {} : { cursor: asked.cursor }) });
  let raw: unknown;
  try {
    raw = await context.client.json<unknown>(context.session, `/v1/app/inbox?${forward.toString()}`);
  } catch (error) {
    if (gone(error)) return notAvailable;
    throw error;
  }
  if (!isObj(raw) || !Array.isArray(raw["items"]) || raw["items"].length > PAGE_MAX) return unreadable;
  const rows: Array<NonNullable<ReturnType<typeof projectRow>> & { hidden: NonNullable<ReturnType<typeof hiddenOf>>; stillBlocking?: true }> = [];
  for (const item of raw["items"] as unknown[]) {
    // An older Code ignores `view=hidden` and sends its ordinary rows, which say nothing of being hidden: that is no hidden list.
    if (!isObj(item) || item["hidden"] === undefined) return notAvailable;
    const row = projectRow(item), hidden = hiddenOf(item["hidden"]);
    if (row === undefined || hidden === undefined) return unreadable;
    rows.push({ ...row, hidden, ...(item["stillBlocking"] === true || hidden.stillBlocking === true ? { stillBlocking: true as const } : {}) });
  }
  const cursor = raw["nextCursor"];
  if (cursor !== undefined && (typeof cursor !== "string" || !CURSOR.test(cursor))) return unreadable;
  const places = await placeSessions(context, [...new Set(rows.map((row) => row.sessionId))]);
  const items = rows.flatMap((row) => {
    const open = places.get(row.sessionId);
    return open === undefined ? [] : [{ id: row.id, kind: row.kind, title: row.title, status: row.status, at: row.at, read: row.read, open, hidden: row.hidden, ...(row.allowed === undefined ? {} : { allowed: row.allowed }), ...(row.stillBlocking === true ? { stillBlocking: true } : {}) }];
  });
  return { status: 200, body: { items, ...(cursor === undefined ? {} : { nextCursor: cursor }) } };
}

const plainInbox = INBOX_ROUTES.find((route) => route.method === "GET" && route.path.test("/inbox"));

export const INBOX_HIDE_ROUTES: Route[] = [
  {
    // GET /inbox: `view=hidden` is the hidden list; every other read is the inbox route's own, unchanged. This route stands before it in the table.
    method: "GET", path: /^\/inbox$/u,
    answer: (context) => {
      const view = context.query.get("view");
      if (view === "hidden") return hiddenPage(context);
      return view !== null || plainInbox === undefined ? Promise.resolve(view === null ? notAvailable : badRequest) : plainInbox.answer(context);
    },
  },
  {
    // POST /v1/app/inbox/hide {requestId, ids, mode, until?}: hide the person's own rows for them only.
    method: "POST", path: /^\/inbox\/hide$/u,
    answer: async (context) => {
      const body = context.body;
      if (!isObj(body) || !Object.hasOwn(body, "requestId") || !Object.hasOwn(body, "ids") || !Object.hasOwn(body, "mode")) return badRequest;
      const keys = Object.keys(body);
      if (keys.some((key) => key !== "requestId" && key !== "ids" && key !== "mode" && key !== "until")) return badRequest;
      const { requestId, ids, mode } = body, until = body["until"] === undefined ? undefined : isoOf(body["until"]);
      const list = idsOf(ids);
      if (typeof requestId !== "string" || !REQUEST_ID.test(requestId) || list === undefined || typeof mode !== "string" || !MODES.has(mode)) return badRequest;
      if (mode === "dismiss" ? body["until"] !== undefined : until === undefined || Date.parse(until) <= context.now().getTime() || Date.parse(until) - context.now().getTime() > SNOOZE_MAX_MS) return badRequest;
      let raw: unknown;
      try {
        raw = await context.client.json<unknown>(context.session, "/v1/app/inbox/hide", { method: "POST", body: { requestId, ids: list, mode, ...(until === undefined ? {} : { until }) } });
      } catch (error) {
        if (gone(error)) return notAvailable;
        if (itemGone(error)) return itemGoneAnswer;
        throw error;
      }
      const hidden = isObj(raw) && Array.isArray(raw["hidden"]) && raw["hidden"].length <= READ_IDS_MAX ? (raw["hidden"] as unknown[]) : undefined;
      if (hidden === undefined) return unreadable;
      const answered: Array<{ id: string; mode: string; until?: string }> = [];
      for (const entry of hidden) {
        const when = isObj(entry) && entry["until"] !== undefined ? isoOf(entry["until"]) : undefined;
        if (!isObj(entry) || typeof entry["id"] !== "string" || !ID.test(entry["id"]) || typeof entry["mode"] !== "string" || !MODES.has(entry["mode"]) || (entry["until"] !== undefined && when === undefined)) return unreadable;
        answered.push({ id: entry["id"], mode: entry["mode"], ...(when === undefined ? {} : { until: when }) });
      }
      return { status: 200, body: { hidden: answered } };
    },
  },
  {
    // POST /v1/app/inbox/unhide {requestId, ids}: bring the person's own hidden rows back.
    method: "POST", path: /^\/inbox\/unhide$/u,
    answer: async (context) => {
      const body = context.body;
      if (!isObj(body) || Object.keys(body).length !== 2 || !Object.hasOwn(body, "requestId") || !Object.hasOwn(body, "ids")) return badRequest;
      const { requestId, ids } = body, list = idsOf(ids);
      if (typeof requestId !== "string" || !REQUEST_ID.test(requestId) || list === undefined) return badRequest;
      let raw: unknown;
      try {
        raw = await context.client.json<unknown>(context.session, "/v1/app/inbox/unhide", { method: "POST", body: { requestId, ids: list } });
      } catch (error) {
        if (gone(error)) return notAvailable;
        throw error;
      }
      const restored = isObj(raw) && Array.isArray(raw["restored"]) && raw["restored"].length <= READ_IDS_MAX && raw["restored"].every((id) => typeof id === "string" && ID.test(id)) ? (raw["restored"] as string[]) : undefined;
      return restored === undefined ? unreadable : { status: 200, body: { restored } };
    },
  },
];
