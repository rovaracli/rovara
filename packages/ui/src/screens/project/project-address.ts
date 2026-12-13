// The project page's one address scheme (batch 1203 project frame; one-plan C.3: three tabs). `tab` picks the top tab.
//   Tasks         /app/projects/<p>                    (no tab)
//   Setup         ?tab=setup           what Rovara can check here, each repository's setup, a one-row wiki summary and sources
//   Wiki          /app/projects/<p>/wiki   (its own page, opened from the Wiki link in the header: &page=<id> &view=ask|disputed|gaps). The old ?tab=wiki and ?tab=setup&page=/&view= addresses open it (wikiAddress below).
//   Settings      ?tab=settings        the project's settings, then How we work (&step=understand|...|pull_request  #learned | #skills | #history | #how-a-task-runs), #people
//                 (a Slack or Linear connect comes back as /app/projects/<p>?slack=<word> or ?linear=<word>, which opens Settings: that is where its outcome is shown)
// Old addresses are rewritten (with `replace`) to the tab they folded into: Environment and Sources are Setup; How we work, Lessons and Skills are Settings. An unknown value is dropped,
// so the address bar always says what the page shows.

export type ProjectTabId = "tasks" | "setup" | "settings";
export const HOW_WE_WORK_STEPS = ["understand", "plan", "plan_check", "build", "check", "review", "pull_request"] as const;
export type HowWeWorkStep = (typeof HOW_WE_WORK_STEPS)[number];
/** The section of the How we work page each old `view` became. Rules is the top of the page itself. */
const VIEW_SECTION: Readonly<Record<string, string>> = { learned: "#learned", skills: "#skills", history: "#history", models: "#how-a-task-runs" };
const WIKI_VIEWS: ReadonlySet<string> = new Set(["ask", "disputed", "gaps"]);
/** What this reader's page offers: a tab or pill whose list the server does not serve is not offered, and an address to it is cleaned. */
export type Offered = { sources: boolean; skills: boolean };

/** Where an address of the wiki that lived in the Setup tab (`?tab=wiki`, or `?tab=setup` with a `page` or a wiki `view`) goes now: the wiki reader's own page. undefined for any other address. */
export function wikiAddress(params: URLSearchParams): { search: string } | undefined {
 const raw = params.get("tab"), asked = params.get("view");
 const old = raw === "wiki" || (raw === "setup" && (params.has("page") || (asked !== null && (asked === "setup" || WIKI_VIEWS.has(asked)))));
 if (!old) return undefined;
 const next = new URLSearchParams(), page = params.get("page");
 // The old "Scope and build" view is the settings drawer now: it has no address of its own, so it opens the reader.
 if (asked !== null && WIKI_VIEWS.has(asked)) next.set("view", asked);
 if (page !== null && page !== "") next.set("page", page);
 const search = next.toString();
 return { search: search === "" ? "" : "?" + search };
}
export type ProjectAddress = { tab: ProjectTabId; step: HowWeWorkStep | undefined; search: string; hash: string };

/** Which tab and view an address opens, and the one canonical address for it (`search` as `?a=b` or empty, `hash` as `#x` or empty). Query values the frame does not own are kept after its own. */
export function resolveAddress(params: URLSearchParams, hash: string, offered: Offered): ProjectAddress {
 const raw = params.get("tab"), asked = params.get("view");
 let tab: ProjectTabId = "tasks", step: HowWeWorkStep | undefined, nextHash = "";
 if (raw === null && (params.has("slack") || params.has("linear"))) tab = "settings";
 else if (raw === "setup" || raw === "environment") tab = "setup";
 else if (raw === "sources" && offered.sources) tab = "setup";
 else if (raw === "settings") tab = "settings";
 else if (raw === "people") { tab = "settings"; nextHash = "#people"; }
 else if (raw === "how-we-work" || raw === "lessons" || raw === "skills") {
  tab = "settings";
  const wanted = raw === "lessons" ? "learned" : raw === "skills" ? "skills" : asked, section = wanted === null ? undefined : VIEW_SECTION[wanted];
  if (section !== undefined && (wanted !== "skills" || offered.skills)) nextHash = section;
 }
 if (tab === "settings") { const asking = params.get("step");step = HOW_WE_WORK_STEPS.find(value => value === asking); }
 const next = new URLSearchParams();
 if (tab !== "tasks") next.set("tab", tab);
 if (step !== undefined) next.set("step", step);
  // Other query values (a deep link's own) are not the frame's to drop, except the ones the frame owns that no longer apply.
 for (const [key, value] of params) if (key !== "tab" && key !== "view" && key !== "page" && key !== "step" && !next.has(key)) next.append(key, value);
 if (nextHash === "") nextHash = hash;
 const search = next.toString();
 return { tab, step, search: search === "" ? "" : "?" + search, hash: nextHash };
}

/** The address of a tab when its button is pressed. */
export function tabSearch(tab: ProjectTabId): string { return tab === "tasks" ? "" : "?tab=" + tab; }
