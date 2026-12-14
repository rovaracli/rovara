import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { INBOX_POLL_MS, InboxPageReaderSchema, InboxReadResponseReaderSchema, type InboxReadBody } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { createReadClient } from "./read-client.js";
import { ApiError } from "./errors.js";
import { badgeFreshness, onInboxChanged } from "./inbox-changed.js";

/**
 * The inbox read that Today's snooze, dismiss and "new" marks ride on (C2, C3 of the 12-13 Today design). The inbox is not a page any more: Today draws no inbox list. It reads Code's first inbox page
 * (the person's newest rows) only to pair each of its own task rows with the update Code keeps about that task, by the task's session id, so a row can be hidden (by exactly the id Code gave) and can say it is new.
 * Rovara Code decides whose rows these are; Cloud answers only the signed-in person's own. A Code with no inbox on this install answers 404 or 501, which reads as "not available" (no controls, no dots).
 */
export function createInboxApi(host: AppHost) {
 const read = createReadClient(host), write = createApiClient(host);
 return {
  page: (options: { limit?: number; fresh?: boolean } = {}) => {
   const query = new URLSearchParams();
   if (options.limit !== undefined) query.set("limit", String(options.limit));
   if (options.fresh === true) query.set("fresh", "1");
   return read.get("/v1/app/inbox" + (query.size > 0 ? "?" + query.toString() : ""), InboxPageReaderSchema);
  },
  markRead: (body: InboxReadBody) => write.sendAnswer("POST", "/v1/app/inbox/read", body, InboxReadResponseReaderSchema),
 };
}

/** Cloud's fixed answer when Code has no inbox on this install: 501 (404 from an older Cloud). A missing session or task is not that. */
export const inboxNotAvailable = (error: unknown) => error instanceof ApiError && (error.status === 501 || (error.status === 404 && error.code !== "SESSION_NOT_FOUND" && error.code !== "TASK_NOT_FOUND"));

export const INBOX_LIST_KEY = ["inbox", "list"] as const;
/** The first page of the inbox is all Today pairs against (the 50 newest rows). */
export const INBOX_PAIR_LIMIT = 50;
/** One update of Code's inbox as the tolerant reader gives it (a kind a newer Code added reads as "unknown"). */
export type InboxRow = Awaited<ReturnType<ReturnType<typeof createInboxApi>["page"]>>["items"][number];
export interface InboxList { available: boolean; items: InboxRow[] }

/**
 * The person's newest inbox rows. `poll` (the Today page only) reads again every INBOX_POLL_MS while visible; elsewhere (the sidebar's badge) it is read once. After any accepted write from the app
 * (`noteInboxChanged`) the next read says `fresh`, so a shared answer older than that write is never drawn. Not available is `available: false` and is not asked again until the page is reloaded.
 */
export function useInboxList(enabled = true, poll = false) {
 const host = useAppHost(), api = useMemo(() => createInboxApi(host), [host]), client = useQueryClient(), web = host.kind === "web";
 // Any accepted write from any screen (a decision answered, a row hidden, a read mark): the list is read again now, fresh.
 useEffect(() => (web && enabled ? onInboxChanged(client, () => { void client.invalidateQueries({ queryKey: INBOX_LIST_KEY }); }) : undefined), [client, web, enabled]);
 return useQuery({
  // Cloud's inbox is the web app's: a desktop host asks nothing.
  enabled: enabled && web, queryKey: INBOX_LIST_KEY, retry: false, refetchOnWindowFocus: false,
  queryFn: async (): Promise<InboxList> => {
   const freshness = badgeFreshness();
   try { const page = await api.page({ limit: INBOX_PAIR_LIMIT, ...(freshness.fresh ? { fresh: true } : {}) });freshness.done();return { available: true, items: page.items }; }
   catch (error) { if (inboxNotAvailable(error)) return { available: false, items: [] };throw error; }
  },
  refetchInterval: current => (!poll || current.state.data?.available === false ? false : INBOX_POLL_MS),
 });
}
