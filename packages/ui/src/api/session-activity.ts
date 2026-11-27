import { ActivityEventReadSchema, ActivityOperationReadSchema, SESSION_ACTIVITY_PAGE_MAX, SessionActivityResponseReaderSchema, SessionIdSchema, type ActivityEvent, type ActivityOperation } from "@agentx/contracts/web";
import type { AppHost } from "../host.js";
import { createApiClient } from "./client.js";

/** One page of a session's activity as the panel keeps it: every step so far, the events after the cursor it asked from, the next cursor, and whether more may come. */
export interface ActivityPage { operations: ActivityOperation[]; events: ActivityEvent[]; cursor?: string; active: boolean; /** The page came back full: more is waiting now. */ full: boolean }

/**
 * The session page's live activity (#379): what the task's agent is doing, read a page at a time after a cursor from Rovara Code's activity route by Cloud as the signed-in person.
 * An operation or event in a shape this page does not know (a newer Cloud) is left out here; payloads go to the shared formatter, which reads only what it knows and never throws.
 */
export function createSessionActivityApi(host: AppHost) {
 const api = createApiClient(host);
 return {
  read: async (id: string, after?: string): Promise<ActivityPage> => {
   const query = new URLSearchParams({ limit: String(SESSION_ACTIVITY_PAGE_MAX), ...(after === undefined ? {} : { after }) });
   const raw = await api.get("/v1/app/sessions/" + encodeURIComponent(SessionIdSchema.parse(id)) + "/activity?" + query.toString(), SessionActivityResponseReaderSchema, undefined, { retry: "never" });
   const operations = raw.operations.flatMap(value => { const read = ActivityOperationReadSchema.safeParse(value); return read.success ? [read.data] : []; });
   const events = raw.events.flatMap(value => { const read = ActivityEventReadSchema.safeParse(value); return read.success ? [read.data] : []; });
   return { operations, events, ...(raw.cursor === undefined ? {} : { cursor: raw.cursor }), active: raw.active, full: raw.events.length >= SESSION_ACTIVITY_PAGE_MAX };
  },
 };
}
