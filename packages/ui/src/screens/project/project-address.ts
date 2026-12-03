// The project page's one address scheme (batch 1203 project frame). `tab` picks the top tab, `view` picks the pill inside it, `page` is only for a wiki page. Nothing else is read by the frame.
//   Tasks         /app/projects/<p>                    (no tab)
//   Environment   ?tab=environment
//   Wiki          ?tab=wiki            &view=ask|setup|disputed|gaps   &page=<id>
//   How we work   ?tab=how-we-work     &view=learned|models|history|skills   (Rules is the default, so it has no view)
//   Settings      ?tab=settings        #people   (a Slack or Linear connect comes back as /app/projects/<p>?slack=<word> or ?linear=<word>, which opens Settings: that is where its outcome is shown)
// Old addresses are rewritten (with `replace`) to the new ones, and an unknown value is dropped, so the address bar always says what the page shows.

export type ProjectTabId = "tasks" | "environment" | "wiki" | "how-we-work" | "sources" | "settings";
export const HOW_WE_WORK_VIEWS = ["rules", "learned", "models", "history", "skills"] as const;
export type HowWeWorkView = (typeof HOW_WE_WORK_VIEWS)[number];
const WIKI_VIEWS: ReadonlySet<string> = new Set(["ask", "setup", "disputed", "gaps"]);
/** What this reader's page offers: a tab or pill whose list the server does not serve is not offered, and an address to it is cleaned. */
export type Offered = { sources: boolean; wiki: boolean; skills: boolean };
export type ProjectAddress = { tab: ProjectTabId; view: HowWeWorkView | undefined; search: string; hash: string };

/** Which tab and view an address opens, and the one canonical address for it (`search` as `?a=b` or empty, `hash` as `#x` or empty). Query values the frame does not own are kept after its own. */
export function resolveAddress(params: URLSearchParams, hash: string, offered: Offered): ProjectAddress {
 const raw = params.get("tab"), asked = params.get("view");
 let tab: ProjectTabId = "tasks", view: HowWeWorkView | undefined, nextHash = "";
 if (raw === null && (params.has("slack") || params.has("linear"))) tab = "settings";
 else if (raw === "environment" || raw === "setup") tab = "environment";
 else if (raw === "settings") tab = "settings";
 else if (raw === "people") { tab = "settings"; nextHash = "#people"; }
 else if (raw === "wiki") tab = offered.wiki ? "wiki" : "tasks";
 else if (raw === "sources") tab = offered.sources ? "sources" : "tasks";
 else if (raw === "how-we-work" || raw === "lessons" || raw === "skills") {
  tab = "how-we-work";
  const wanted = raw === "lessons" ? "learned" : raw === "skills" ? "skills" : asked;
  view = HOW_WE_WORK_VIEWS.find(value => value === wanted && value !== "rules" && (value !== "skills" || offered.skills));
 }
 const next = new URLSearchParams();
 if (tab !== "tasks") next.set("tab", tab);
 if (view !== undefined) next.set("view", view);
 if (tab === "wiki") {
  const wikiView = asked !== null && WIKI_VIEWS.has(asked) ? asked : undefined, page = params.get("page");
  if (wikiView !== undefined) next.set("view", wikiView);
  if (page !== null && page !== "") next.set("page", page);
 }
 // Other query values (a deep link's own) are not the frame's to drop, except the ones the frame owns that no longer apply.
 for (const [key, value] of params) if (key !== "tab" && key !== "view" && key !== "page" && !next.has(key)) next.append(key, value);
 if (nextHash === "") nextHash = hash;
 const search = next.toString();
 return { tab, view, search: search === "" ? "" : "?" + search, hash: nextHash };
}

/** The address of a tab when its button is pressed. */
export function tabSearch(tab: ProjectTabId): string { return tab === "tasks" ? "" : "?tab=" + tab; }
