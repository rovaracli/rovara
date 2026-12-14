// "New" and how it clears (C3 of the 12-13 Today design). A row is new while Code's own unread mark on its update is unread for this person (per person, it follows them across devices). It clears when the row has been on screen
// for 2 seconds with the tab visible (one batched read mark, at most INBOX_READ_IDS_MAX ids) or when the task is opened. A snooze never reads (Code's rule), and there is no "mark all as read": looking is reading.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { INBOX_READ_IDS_MAX } from "@agentx/contracts/web";
import { useAppHost } from "../host.js";
import { createInboxApi, INBOX_LIST_KEY, type InboxList } from "./inbox-read.js";
import { usePageVisible } from "./today-attention.js";

/** How long a row is on screen before it counts as seen. */
export const SEEN_AFTER_MS = 2_000;

/** Sends read marks for updates and, at once, shows them read (the list in the query cache is patched, Code's next answer confirms it). A refused or failed mark puts the unread state back so the dot is never a lie. */
export function useMarkInboxRead() {
 const host = useAppHost(), api = useMemo(() => createInboxApi(host), [host]), client = useQueryClient(), sent = useRef(new Set<string>());
 return useCallback((ids: readonly string[]) => {
  const fresh = [...new Set(ids)].filter(id => !sent.current.has(id));
  if (fresh.length === 0) return;
  for (const id of fresh) sent.current.add(id);
  const patch = (read: boolean) => { const set = new Set(fresh);client.setQueryData<InboxList>(INBOX_LIST_KEY, old => old === undefined ? old : { ...old, items: old.items.map(item => set.has(item.id) ? { ...item, read } : item) }); };
  patch(true);
  void (async () => {
   try { for (let start = 0; start < fresh.length; start += INBOX_READ_IDS_MAX) await api.markRead({ requestId: crypto.randomUUID(), ids: fresh.slice(start, start + INBOX_READ_IDS_MAX) }); }
   catch { for (const id of fresh) sent.current.delete(id);patch(false); }
  })();
 }, [api, client]);
}

/** Marks `unreadIds` (the unread updates of the rows drawn now) read once they have stayed on screen for SEEN_AFTER_MS with the tab visible. Changing the set starts the wait again. */
export function useSeenAfterTwoSeconds(unreadIds: readonly string[], enabled: boolean) {
 const mark = useMarkInboxRead(), visible = usePageVisible(), key = [...unreadIds].sort().join("|");
 useEffect(() => {
  if (!enabled || !visible || key === "") return undefined;
  const ids = key.split("|"), timer = setTimeout(() => { mark(ids); }, SEEN_AFTER_MS);
  return () => { clearTimeout(timer); };
 }, [enabled, visible, key, mark]);
}
