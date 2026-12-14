// Two small things the whole app does for Today's badge (C3 of the 12-13 design), mounted once in the shell and drawing nothing:
//  1. The browser tab's title says how many asks are NEW, "(1) Today · Rovara", ONLY while something is new, so a person with the tab in the background notices a fresh ask and a standing pile of 8 does not shout all day.
//     (Beta 12-14: it said the whole "Needs you" total, "(37) Rovara", the number the sidebar badge already carries.)
//  2. Opening a task from anywhere (Today, Tasks, a Slack link) reads its update: "new" clears when the task is opened. Looking is reading.
import { useEffect } from "react";
import { useLocation } from "react-router";
import { badgeNumber, useTodayAttention } from "../api/today-attention.js";
import { useInboxList } from "../api/inbox-read.js";
import { useMarkInboxRead } from "../api/inbox-seen.js";
import type { ReadAppNav } from "@agentx/contracts/web";
import { administersAnything } from "../screens/today/administers.js";

const COUNT_PREFIX = /^\(\d+\+?\) Today · /u;
/** The session a path opens (the task page: `/app/sessions/<id>` or `/s/<id>`), or undefined. */
export const openedSession = (pathname: string): string | undefined => {
 const match = /^\/(?:app\/sessions|s)\/([^/]+)\/?$/u.exec(pathname);
 if (match === null || match[1] === "new") return undefined;
 try { return decodeURIComponent(match[1]!); } catch { return undefined; }
};

export function TodayAttentionEffects({ nav }: { nav: ReadAppNav }) {
 const attention = useTodayAttention(true, false, administersAnything(nav)), inbox = useInboxList(true, false), mark = useMarkInboxRead(), { pathname } = useLocation();
 const title = attention.newCount > 0 && attention.count !== undefined && attention.count > 0 ? badgeNumber(attention.newCount) : undefined;
 useEffect(() => {
  if (title === undefined) return undefined;
  const base = document.title.replace(COUNT_PREFIX, "");
  document.title = `(${title}) Today · ${base}`;
  return () => { document.title = document.title.replace(COUNT_PREFIX, ""); };
 }, [title, pathname]);
 const session = openedSession(pathname), items = inbox.data?.items;
 useEffect(() => {
  if (session === undefined || items === undefined) return;
  const unread = items.filter(item => !item.read && (item.id.startsWith(session + ".") || item.open === "/s/" + session));
  if (unread.length > 0) mark(unread.map(item => item.id));
 }, [session, items, mark]);
 return null;
}
