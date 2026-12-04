import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { INBOX_POLL_MS, InboxPageReaderSchema, ProjectNoticesReaderSchema } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createReadClient } from "./read-client.js";
import { ApiError } from "./errors.js";
import { badgeFreshness, onInboxChanged } from "./inbox-changed.js";

/**
 * The inbox's calls (web task channel K5). Rovara Code decides whose rows these are, and Cloud answers only the signed-in person's own: nothing here names a
 * person or a company. A Code that has no inbox on this install answers 404 or 501, which reads as "not available" (the badge hides, the screen says so).
 */
export function createInboxReadApi(host: AppHost) {
 const api = createReadClient(host);
 return {
  page: (options: { cursor?: string; limit?: number; fresh?: boolean } = {}) => {
   const query = new URLSearchParams();
   if (options.limit !== undefined) query.set("limit", String(options.limit));
   if (options.cursor !== undefined) query.set("cursor", options.cursor);
   if (options.fresh === true) query.set("fresh", "1");
   return api.get("/v1/app/inbox" + (query.size > 0 ? "?" + query.toString() : ""), InboxPageReaderSchema);
  },
  // L4-U5b: the notices about a project that Code keeps in the person's own inbox (setup needs repair, nightly upkeep paused). Code shows one only to a person who still administers the project.
  projectNotices: () => api.get("/v1/app/inbox/project-notices", ProjectNoticesReaderSchema),

 };
}

/** Cloud's fixed answer when Code has no inbox on this install: 501 (404 from an older Cloud). A missing session or task is not that. */
export const inboxNotAvailable = (error: unknown) => error instanceof ApiError && (error.status === 501 || (error.status === 404 && error.code !== "SESSION_NOT_FOUND" && error.code !== "TASK_NOT_FOUND"));

/**
 * The count for the nav badge: the first page of one row (Code answers the unread count with the first page), read again every 30 seconds while the page is
 * in view. Not available (or any failure) is no badge; a Code that has no inbox is not asked again until the page is reloaded.
 */
export function useInboxBadge() {
 const host = useAppHost(), api = useMemo(() => createInboxReadApi(host), [host]), client = useQueryClient(), web = host.kind === "web";
 // Any accepted write from any screen (a decision answered, a row dismissed or assigned, a read mark): the badge reads again now, fresh.
 useEffect(() => (web ? onInboxChanged(client, () => { void client.invalidateQueries({ queryKey: ["inbox", "badge"] }); }) : undefined), [client, web]);
 return useQuery({
  // Cloud's inbox is the web app's: a desktop host asks nothing.
  enabled: host.kind === "web", queryKey: ["inbox", "badge"], retry: false, refetchOnWindowFocus: false,
  queryFn: async (): Promise<{ available: boolean; unread: number }> => {
   // After any accepted write (inbox-changed.ts) the next read says fresh, so Cloud does not answer it from a shared answer older than that write; it stays fresh until one is answered.
   const freshness = badgeFreshness();
   try { const page = await api.page({ limit: 1, ...(freshness.fresh ? { fresh: true } : {}) });freshness.done();return { available: true, unread: page.unread ?? 0 }; }
   catch (error) { if (inboxNotAvailable(error)) return { available: false, unread: 0 };throw error; }
  },
  refetchInterval: query => (query.state.data?.available === false ? false : INBOX_POLL_MS),
 });
}
