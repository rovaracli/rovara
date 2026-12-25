// ONE-PLAN 1210 (PLAN.md 5.2 and 5.7): the task page's ONE read, Code's task view, and its ONE write, the action door.
// The read is conditional: the page names the tag of the view it shows (`?since=<etag>`, exactly as Code gave it, which Cloud sends to Code as If-None-Match; Code's tag is not the version alone) and an unchanged task answers a bodiless 304. A visible page asks every 3 s, a hidden
// one every 30 s (open tabs caused the 429s before, G1204-190). The view is read TOLERANTLY (`parseTaskView`): a malformed decoration is left out, never the action with it.
// An answer that is final is not asked again: 404 (Cloud has no such session: the address may name Code's own session, which the page then opens), 401 or 403 (the person may not see the task), and 501 NOT_ON_CODE_YET (this Rovara
// Code does not serve the view: the page says so honestly and offers to try again; Cloud's earlier task page is gone, W1211 D1). Any other failure of the FIRST read (a 500, a 502, a timeout, a lost connection) is tried again 3 times
// with a growing wait, and if it still fails the page says it could not read the task and offers to try again.
import { keepProofReceipts } from "../screens/task-view/proof-visibility.js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { useEnvironment } from "../environment.js";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";
import { sessionWriteHost } from "./session-safety.js";
import { readFields, type FormField } from "../screens/task-view/form-spec.js";

/** How often a visible task page asks, and a hidden one. */
export const VIEW_POLL_VISIBLE_MS = 3_000;
export const VIEW_POLL_HIDDEN_MS = 30_000;
/** A read that has not answered by now counts as failed. A connection that stalls never answers, and the poll waits on its read, so without this the page stops moving until it is reloaded. */
export const VIEW_READ_MAX_MS = 20_000;
/** Failed asks in a row before the page says it is showing the last update. */
export const VIEW_BEHIND_AFTER = 2;

export const taskViewKey = (sessionId: string) => ["task-view", sessionId] as const;
const viewPath = (sessionId: string) => "/v1/app/sessions/" + encodeURIComponent(sessionId) + "/view";

/** The tag Code gave each view this page holds, by the view object itself (the transport passes a body, not headers: Cloud repeats the tag as the body's `etag`). A view with no tag (one a press answered) is read in full next time. */
const tags = new WeakMap<OneTaskView, string>();
const tagOf = (body: unknown): string | undefined => { const tag = typeof body === "object" && body !== null && "etag" in body ? body.etag : undefined; return typeof tag === "string" && tag !== "" && tag.length <= 210 ? tag : undefined; };

/** One conditional read: the new view, the same one (304), or an ApiError. A body that is not a view of a task throws, so it is never drawn. */
export async function readTaskView(host: AppHost, sessionId: string, shown: OneTaskView | undefined): Promise<OneTaskView> {
 const shownTag = shown === undefined ? undefined : tags.get(shown);
 const path = viewPath(sessionId) + (shownTag === undefined ? "" : "?since=" + encodeURIComponent(shownTag));
 const response = await host.transport.request({ method: "GET", path, retry: "never" });
 if (response.status === 304 && shown !== undefined) return shown;
 if (response.status !== 200) throw new ApiError(response.status, "VIEW_NOT_READ", "The task couldn't be read.");
 const body = response.body, raw = typeof body === "object" && body !== null && "view" in body ? body.view : body;
 const view = parseTaskView(raw);
 if (view === undefined) throw new ApiError(502, "INVALID_RESPONSE", "Rovara returned an unreadable task.");
 keepProofReceipts(view, body, raw);
 const tag = tagOf(body);
 if (tag !== undefined) tags.set(view, tag);
 return view;
}

function within<T>(read: Promise<T>, ms: number): Promise<T> {
 return new Promise((resolve, reject) => {
  const timer = setTimeout(() => { reject(new ApiError(0, "VIEW_NOT_READ", "The task didn't answer in time.")); }, ms);
  read.then(value => { clearTimeout(timer);resolve(value); }, (error: unknown) => { clearTimeout(timer);reject(error instanceof Error ? error : new Error("Read failed")); });
 });
}

/** How many more times the FIRST read is tried after it fails, and the wait before each (milliseconds). */
export const VIEW_FIRST_READ_RETRIES = 3;
export const VIEW_FIRST_READ_BACKOFF_MS: readonly number[] = [500, 1_500, 3_000];
/** True for an answer that is final (404, 401, 403, 501): it is not asked again. Everything else is a failure to read, which is tried again. */
export const viewNotServed = (error: unknown): boolean => error instanceof ApiError && (error.status === 501 || error.status === 401 || error.status === 403 || error.status === 404);

export type TaskViewRead = { state: "loading" } | { state: "missing" } | { state: "refused"; retry: () => void } | { state: "unreadable"; retry: () => void; notServed?: true } | { state: "ready"; view: OneTaskView; behind: boolean; refresh: () => void };

/** The task view of a session, kept fresh. `missing`: Cloud has no such session; `refused`: the person may not see it; `unreadable`: Code does not serve the view (`notServed`), or the first read still failed after its retries. */
export function useTaskView(sessionId: string, visible: boolean): TaskViewRead {
 const host = useAppHost(), client = useQueryClient(), key = taskViewKey(sessionId), { publicEntry } = useEnvironment();
 const read = useQuery({
  queryKey: key, staleTime: 0, refetchOnWindowFocus: false, refetchIntervalInBackground: true,
  // Public entry keeps a view's proof receipts by the view object itself, so each answer must stay the object that was read. With the public signup switch off an unchanged answer keeps the same view, as it always did.
  ...(publicEntry ? { structuralSharing: false as const } : {}),
  // The first read (no view held yet) is tried again 3 times with a growing wait, unless Code answered that it does not serve the view. A later poll keeps its earlier rule: twice, and not for an answer that is final.
  retry: (count, error) => client.getQueryData(key) === undefined ? count < VIEW_FIRST_READ_RETRIES && !viewNotServed(error) : count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 600 && error.status !== 429 && error.status !== 503),
  retryDelay: attempt => client.getQueryData(key) === undefined ? VIEW_FIRST_READ_BACKOFF_MS[Math.min(attempt, VIEW_FIRST_READ_BACKOFF_MS.length - 1)]! : Math.min(1_000 * 2 ** attempt, 30_000),
  queryFn: () => within(readTaskView(host, sessionId, client.getQueryData<OneTaskView>(key)), VIEW_READ_MAX_MS),
  refetchInterval: query => (query.state.data === undefined ? false : visible ? VIEW_POLL_VISIBLE_MS : VIEW_POLL_HIDDEN_MS),
 });
 if (read.data !== undefined) return { state: "ready", view: read.data, behind: read.failureCount >= VIEW_BEHIND_AFTER || (read.isError && read.errorUpdateCount >= VIEW_BEHIND_AFTER), refresh: () => { void read.refetch(); } };
 if (read.isError) {
  const status = read.error instanceof ApiError ? read.error.status : undefined, retry = () => { void read.refetch(); };
  return status === 404 ? { state: "missing" } : status === 401 || status === 403 ? { state: "refused", retry } : status === 501 ? { state: "unreadable", retry, notServed: true } : { state: "unreadable", retry };
 }
 return { state: "loading" };
}

/** Said when a press's answer reads as neither done nor held. */
export const UNCONFIRMED_WORDS = "Rovara couldn't confirm that. Refresh to check.";

/** A press Code holds: until the person confirms (Code's sentence), or until an admin or the owner approves (who can, when Code names them). The press stays available. */
/** The confirm as lines (Code `confirmLines`): the title, one line each (the risk and each reason), the button's own word. Absent from an older Code, which sends the one sentence. */
export interface ConfirmLines { title?: string | undefined; lines: string[]; button?: string | undefined; danger?: boolean | undefined }
export type PressPending = { kind: "confirm"; words?: string | undefined; lines?: ConfirmLines | undefined; /** The digest of this confirm (Code API 1.46): the person's yes is sent with it, so it counts only for the confirm Code still shows. */ digest?: string | undefined; /** The fields this confirm asks for (Code API 1.48: Close with unpublished work asks whether to discard it) and the dialog's own title: drawn by the one generic form, and the press is made again with their values until the person says yes. */ fields?: FormField[] | undefined; title?: string | undefined; /** Code says the confirm the person said yes to is not the one it shows now (a merge's heads moved): this is the new one. Nothing was done. */ changed?: boolean | undefined } | { kind: "approval"; approver: "admin" | "owner"; words?: string | undefined; approvers: string[] };
/** What a press adds to the door's body beyond the press itself (Code API 1.46): the digest of the confirm the person said yes to, and the move's form (a plan approval's reason, its run limit acceptance, the parts it leaves out). */
export interface PressExtras { confirmDigest?: string | undefined; values?: Readonly<Record<string, string | readonly string[]>> | undefined }
/** What a press of the action door answered: a newer view to show at once, an address to open, a held press, or done (the view is read again). */
export interface PressAnswer { view?: OneTaskView | undefined; href?: string | undefined; pending?: PressPending | undefined; done?: boolean | undefined }

const DIGEST = /^[a-f0-9]{16,64}$/u;
const text = (value: unknown, max: number): string | undefined => typeof value === "string" && value.trim() !== "" && value.length <= max ? value.trim() : undefined;
/** Cloud's `lines` member of a held confirm, read again tolerantly (the page never trusts the shape it was sent). */
function confirmLinesOf(raw: unknown): ConfirmLines | undefined {
 if (typeof raw !== "object" || raw === null || !Array.isArray((raw as Record<string, unknown>)["lines"])) return undefined;
 const record = raw as Record<string, unknown>, lines = (record["lines"] as unknown[]).flatMap(line => { const said = text(line, 600); return said === undefined ? [] : [said]; }).slice(0, 20);
 if (lines.length === 0) return undefined;
 const title = text(record["title"], 120), button = text(record["button"], 30);
 return { lines, ...(title === undefined ? {} : { title }), ...(button === undefined ? {} : { button }), ...(record["danger"] === true ? { danger: true } : {}) };
}
/** Cloud's `pending` member, read tolerantly: anything else is no held press. */
export function pressPendingOf(raw: unknown): PressPending | undefined {
 if (typeof raw !== "object" || raw === null) return undefined;
 const record = raw as Record<string, unknown>, said = text(record["words"], 1200);
 if (record["kind"] === "confirm") {
  const digest = typeof record["digest"] === "string" && DIGEST.test(record["digest"]) ? record["digest"] : undefined;
  const lines = confirmLinesOf(record["lines"]), fields = readFields(record["fields"]), title = text(record["title"], 120);
  return { kind: "confirm", ...(said === undefined ? {} : { words: said }), ...(lines === undefined ? {} : { lines }), ...(digest === undefined ? {} : { digest }), ...(fields.length === 0 ? {} : { fields }), ...(title === undefined ? {} : { title }), ...(record["changed"] === true ? { changed: true } : {}) };
 }
 if (record["kind"] !== "approval") return undefined;
 const approvers = (Array.isArray(record["approvers"]) ? record["approvers"] : []).flatMap(one => { const name = text(one, 120); return name === undefined ? [] : [name]; }).slice(0, 5);
 return { kind: "approval", approver: record["approver"] === "owner" ? "owner" : "admin", ...(said === undefined ? {} : { words: said }), approvers };
}

/** The action door for one session: `POST /v1/app/sessions/{id}/actions/{actionId}` with one request id per press and the version the person saw. Sent once (`retry: "never"`). */
export function useActionDoor(sessionId: string) {
 const host = useAppHost(), client = useQueryClient();
 return useMemo(() => {
  const api = createApiClient(sessionWriteHost(host));
  return async (actionId: string, version: number, requestId: string, confirmed = false, extras: PressExtras = {}): Promise<PressAnswer> => {
   const sent = await api.send("POST", viewPath(sessionId).replace(/\/view$/u, "") + "/actions/" + encodeURIComponent(actionId), { requestId, version, ...(confirmed ? { confirmed: true } : {}), ...(extras.confirmDigest === undefined ? {} : { confirmDigest: extras.confirmDigest }), ...(extras.values === undefined ? {} : { values: extras.values }) }, {
    parse: (body: unknown): PressAnswer | undefined => {
     if (typeof body !== "object" || body === null || Array.isArray(body)) return undefined;
     const record = body as Record<string, unknown>;
     // A held press: only a pending Cloud's reader knows. A pending member that does not read is not done.
     if (record["pending"] !== undefined) { const pending = pressPendingOf(record["pending"]);return pending === undefined ? undefined : { pending }; }
     // Done: Cloud's `done: true`, with a view of the task and an address only when they read.
     if (record["done"] !== true) return undefined;
     const view = record["view"] === undefined ? undefined : parseTaskView(record["view"]), href = typeof record["href"] === "string" ? record["href"] : undefined;
     if ((record["view"] !== undefined && view === undefined) || (record["href"] !== undefined && href === undefined)) return undefined;
     return { done: true, view, href };
    },
   }, { retry: "never" });
   // Cloud's door answers a held press as 200 `{ pending }`; any other answer that is not a readable done (a 202, an unknown or garbled shape) is said as unconfirmed, never as done.
   if (sent.kind !== "done" || sent.value === undefined) throw new ApiError(502, "INVALID_RESPONSE", UNCONFIRMED_WORDS);
   if (sent.value.pending !== undefined) return sent.value;
   if (sent.value.view !== undefined) client.setQueryData(taskViewKey(sessionId), sent.value.view);
   void client.invalidateQueries({ queryKey: taskViewKey(sessionId), exact: true });
   return sent.value;
  };
 }, [host, client, sessionId]);
}

/** L2 (Code #2232): the words of a pending estimate, always on their own line and never added to "Spent". */
export const estimatePendingWords = (usd: number): string => `Estimate pending: $${usd.toFixed(2)} (not counted as spent)`;
/** The task's pending broker estimate in dollars (`GET /v1/app/sessions/{id}/estimate-pending`), or undefined when there is none or it does not read. Never thrown: a missing line is never an error on the page. */
export async function readEstimatePending(host: AppHost, sessionId: string): Promise<number | undefined> {
 try {
  const response = await host.transport.request({ method: "GET", path: "/v1/app/sessions/" + encodeURIComponent(sessionId) + "/estimate-pending", retry: "never" });
  const usd = response.status === 200 && typeof response.body === "object" && response.body !== null && "estimatePendingUsd" in response.body ? response.body.estimatePendingUsd : undefined;
  return typeof usd === "number" && Number.isFinite(usd) && usd > 0 ? usd : undefined;
 } catch { return undefined; }
}
/**
 * The pending estimate for the view on screen: asked once per view version (an estimate is booked or taken out when a run settles, which moves the version), and only when the view shows money (`cost`) at all, so a reader who
 * may not see money never asks. Never on the 3-second view poll.
 */
export function useEstimatePending(sessionId: string, view: Pick<OneTaskView, "version" | "cost">): number | undefined {
 const host = useAppHost();
 const read = useQuery({ queryKey: ["task-estimate-pending", sessionId, view.version], queryFn: async () => (await readEstimatePending(host, sessionId)) ?? null, enabled: view.cost !== undefined, staleTime: Infinity, retry: false });
 return view.cost === undefined ? undefined : read.data ?? undefined;
}
