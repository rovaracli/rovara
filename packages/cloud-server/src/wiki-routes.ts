// Lead 4 slice W5/W5x (DEC 254zi; designs-2026-11-17/wiki-and-just-answer-plan.md section 1.2, wiki-design-review.md fixes 5 and 6): the project Wiki reads, answered
// from Rovara Code's wiki read routes (slice W2, contract wiki-store.ts at 07cd73a5f on Code's local branch pr/l4-wiki-store) as the signed-in person, with their own token.
//
//   GET /v1/app/projects/{p}/wiki                        -> Code GET /v1/app/projects/{p}/wiki                        (WikiIndexResponseSchema)
//   GET /v1/app/projects/{p}/wiki/search?q=               -> Code GET /v1/app/projects/{p}/wiki/search?q=               (WikiSearchResponseSchema)
//   GET /v1/app/projects/{p}/wiki/pages/{pageId}         -> Code GET /v1/app/projects/{p}/wiki/pages/{pageId}         (WikiPageResponseSchema)
//   GET /v1/app/projects/{p}/wiki/pages/{pageId}/sources -> Code GET /v1/app/projects/{p}/wiki/pages/{pageId}/sources (WikiSourcesResponseSchema)
//   GET /v1/app/projects/{p}/wiki/pages/{pageId}/lessons -> Code GET /v1/app/projects/{p}/wiki/pages/{pageId}/lessons (TeamLessonsAnswerSchema, lead 4 L4-LP3W: "Team lessons for this area")
//
// Rules:
//   - Code decides who may read: its live company and project role, on every call (any project role reads; anyone else, another company's project, a missing project or page
//     and a malformed name all get Code's one 404). Cloud adds no rule that could widen that. It only refuses earlier: a person Code names no company for gets NOT_IN_COMPANY, a
//     malformed project name, page id or query is refused without asking Code.
//   - The browser never names a company, a person or a Code id. The project and page id are pattern-checked; search forwards only one bounded, control-free `q` value.
//   - Every answer is rebuilt from known fields and must name THIS project (and, for a page and its sources, THIS page id). An answer for any other project or page, or one that
//     does not read (a field out of bounds, a control or format character, a claim a paragraph names that the page does not hold, a citation at a commit the page was not written
//     from), is refused whole: "unreadable is refusal".
//   - Wiki text is untrusted data. It is kept to plain characters here (a paragraph may hold new lines); the app draws it as text, never as markup.
//   - Code's refusals reach the app as Cloud's fixed sentences (WIKI_WORDS, the same as @agentx/contracts), never Code's own text and never an echo of the browser's input or the
//     cause. Until Code serves a route, its fixed unknown-route 404 reads "isn't available on this Rovara yet" (501 NOT_ON_CODE_YET).
// cloud-server takes no package dependency, so the shapes are checked here by hand against contracts app-wiki.ts (its limits are repeated and a unit test pins them).
import { CodeError } from "./code-client.js";
import { engineRefusal, engineText } from "./engine-text.js";
import { companyCaller, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

/** The one sentence under "Team lessons for this area" (Code's `TEAM_LESSONS_NOTE`; a test holds the two equal). A lessons answer without it does not read. */
export const TEAM_LESSONS_NOTE = "These are the team's approved lessons for this area. Agents are told them as notes, not commands, and the code wins when they disagree.";
export const WIKI_READERS_LINE = "Everyone with a role on this project can read the wiki.";
export const WIKI_TRUST_LINE = "Written by Rovara from the code. It can be wrong. The code is the truth.";
export const WIKI_WORDS = Object.freeze({
  notFound: "project not found",
  noPage: "That wiki page is not there.",
  forbidden: "You can't read this project's wiki.",
  invalid: "the request is not valid",
  notYet: "The wiki isn't available on this Rovara yet.",
  unavailable: "The project wiki could not be read just now. Try again.",
});
const W = WIKI_WORDS;
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const WIKI_ANSWERS = Object.freeze({
  notFound: answer(404, "NOT_FOUND", W.notFound),
  noPage: answer(404, "NOT_FOUND", W.noPage),
  forbidden: answer(403, "FORBIDDEN", W.forbidden),
  invalid: answer(400, "CONFIG_INVALID", W.invalid),
  notYet: answer(501, "NOT_ON_CODE_YET", W.notYet),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", W.unavailable),
});
const A = WIKI_ANSWERS;

/** Code's project names (AGENTX_NAME_PATTERN; a company-named project's id is the name plus a short suffix, which fits). */
export const PROJECT_NAME = /^[a-z][a-z0-9-]{0,62}$/u;
export const WIKI_PAGE_ID = /^[a-z0-9][a-z0-9-]{0,119}$/u;
const WIKI_ID = /^[A-Za-z0-9_-]{4,64}$/u;
const COMMIT = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/u;
const CONTROL = /[\p{Cc}\p{Cf}]/u;
const NEWLINES_OK = /^(?:[^\p{Cc}\p{Cf}]|\n)*$/u;
const KINDS = ["overview", "repo", "module", "connections", "architecture", "topic", "data_flow", "glossary", "patterns", "how_to_run", "docs"] as const;
const SOURCE_STATES = ["found", "changed", "not_found"] as const;
const BUILD_KINDS = ["first", "refresh", "nightly", "auto"] as const;
const BUILD_STATES = ["running", "done", "stopped", "failed"] as const;
const STOP_REASONS = ["cap", "person", "repo_unreadable", "no_ai_key", "unpriced_model", "failed"] as const;
const LIMITS = { pages: 300, blocks: 120, claims: 80, citations: 3, claimsPerBlock: 12, repos: 20, notes: 50, files: 240, ranges: 240, searchResults: 20, teamLessons: 30 } as const;
const TREE_GROUPS = ["overview", "architecture", "topics", "repositories", "connections"] as const;
const AUTO_STATES = ["not_started", "started", "waiting", "not_applicable", "deleted"] as const;
const TREE_LIMITS = { depth: 6, nodes: 300 } as const;
const END_WORD = /^[a-z][a-z0-9_]{0,39}$/u;
const LESSON_TYPES = ["fact", "convention", "pitfall", "procedure", "preference", "review_check"] as const;
const LESSON_ID = /^[A-Za-z0-9_-]{4,64}$/u;

type Plain = Record<string, unknown>;
export const plain = (value: unknown): value is Plain => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
export const whole = (value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
export const oneOf = <T extends string>(value: unknown, words: readonly T[]): value is T => typeof value === "string" && (words as readonly string[]).includes(value);
/** A bounded string with no control or format characters (one line). */
export const text = (value: unknown, max: number, min = 1): value is string => typeof value === "string" && value.length >= min && value.length <= max && !CONTROL.test(value);
/** A bounded paragraph: new lines allowed, no other control or format character. */
export const prose = (value: unknown, max: number): value is string => typeof value === "string" && value.length >= 1 && value.length <= max && NEWLINES_OK.test(value);
export const slug = (value: unknown): value is string => typeof value === "string" && WIKI_PAGE_ID.test(value);
export const wikiId = (value: unknown): value is string => typeof value === "string" && WIKI_ID.test(value);
export const when = (value: unknown): value is string => typeof value === "string" && ISO_TIME.test(value) && Number.isFinite(Date.parse(value));
export const repoName = (value: unknown): value is string => typeof value === "string" && PROJECT_NAME.test(value);
const commit = (value: unknown): value is string => typeof value === "string" && COMMIT.test(value);
export const safePath = (value: unknown): value is string => text(value, 256) && !value.startsWith("/") && !value.includes("\\") && !value.split("/").some((part) => part === ".." || part === "." || part === "");
export const list = (value: unknown, max: number): unknown[] => { if (!Array.isArray(value) || value.length > max) throw new Unreadable(); return value; };

/** Not a readable answer: the whole read is refused, never a part of it. */
export class Unreadable extends Error {}
export function need<T>(ok: boolean, value: T): T { if (!ok) throw new Unreadable(); return value; }
export const opt = <T>(value: unknown, check: (one: unknown) => boolean, key: string): Record<string, T> => (value === undefined ? {} : { [key]: need(check(value), value as T) });
export const rec = (value: unknown): Plain => need(plain(value), value as Plain);

const repoCommit = (value: unknown): Plain => { const v = rec(value); return { repo: need(repoName(v["repo"]), v["repo"]), commit: need(commit(v["commit"]), v["commit"]) }; };


const repoCommits = (value: unknown, max = 100): Plain[] => list(value, max).map(repoCommit);
/** One freshness object (the whole wiki's): Code's sentence is kept as sent (one line); numbers and commits are checked. */
export function freshnessAnswer(value: unknown): Plain {
  const f = rec(value), upkeep = rec(f["upkeep"]);
  return {
    state: need(oneOf(f["state"], ["current", "behind", "unknown", "empty"] as const), f["state"]), line: need(text(f["line"], 300), f["line"]), pinned: repoCommits(f["pinned"]),
    ...(f["head"] === undefined ? {} : { head: repoCommits(f["head"]) }), ...opt<string>(f["checkedAt"], when, "checkedAt"),
    pagesChanged: need(whole(f["pagesChanged"], 0, 100_000), f["pagesChanged"]), pagesRepinned: need(whole(f["pagesRepinned"], 0, 100_000), f["pagesRepinned"]), pagesTotal: need(whole(f["pagesTotal"], 0, 100_000), f["pagesTotal"]),
    upkeep: { ran: need(typeof upkeep["ran"] === "boolean", upkeep["ran"]), ...opt<string>(upkeep["reason"], (r) => text(r, 300), "reason"), ...opt<string>(upkeep["at"], when, "at") },
  };
}
function pageFreshnessAnswer(value: unknown): Plain {
  const f = rec(value);
  return {
    state: need(oneOf(f["state"], ["current", "behind", "changed", "unknown"] as const), f["state"]), pinned: repoCommits(f["pinned"]), ...(f["head"] === undefined ? {} : { head: repoCommits(f["head"]) }), ...opt<string>(f["checkedAt"], when, "checkedAt"),
    changedClaims: need(whole(f["changedClaims"], 0, 100_000), f["changedClaims"]), totalClaims: need(whole(f["totalClaims"], 0, 100_000), f["totalClaims"]), line: need(text(f["line"], 300), f["line"]),
  };
}

/** Code's page list for THIS project, rebuilt from its known fields only; throws Unreadable on anything off. */
export function indexAnswer(value: unknown, project: string): Plain {
  const v = rec(value);
  need(v["project"] === project, undefined);
  const ids = new Set<string>();
  const last = v["lastBuild"] === undefined ? undefined : rec(v["lastBuild"]);
  return {
    project,
    state: need(oneOf(v["state"], ["empty", "ready"] as const), v["state"]),
    agentsEnabled: need(typeof v["agentsEnabled"] === "boolean", v["agentsEnabled"]),
    pages: list(v["pages"], LIMITS.pages).map((one) => {
      const p = rec(one);
      need(slug(p["pageId"]) && !ids.has(p["pageId"]), undefined);
      ids.add(p["pageId"] as string);
      const claims = rec(p["claims"]);
      return {
        pageId: p["pageId"], kind: need(oneOf(p["kind"], KINDS), p["kind"]), title: need(text(p["title"], 120), p["title"]), summary: need(text(p["summary"], 300, 0), p["summary"]),
        ...opt<string>(p["parentId"], slug, "parentId"), order: need(whole(p["order"], 0, 10_000), p["order"]),
        repos: list(p["repos"], LIMITS.repos).map(repoCommit), writtenAt: need(when(p["writtenAt"]), p["writtenAt"]), ...opt<string>(p["checkedAt"], when, "checkedAt"),
        claims: { found: need(whole(claims["found"], 0, 100_000), claims["found"]), changed: need(whole(claims["changed"], 0, 100_000), claims["changed"]) },
        flagged: need(typeof p["flagged"] === "boolean", p["flagged"]),
      };
    }),
    ...(v["freshness"] === undefined ? {} : { freshness: freshnessAnswer(v["freshness"]) }),
    ...(last === undefined ? {} : {
      lastBuild: {
        buildId: need(wikiId(last["buildId"]), last["buildId"]), kind: need(oneOf(last["kind"], BUILD_KINDS), last["kind"]), state: need(oneOf(last["state"], BUILD_STATES), last["state"]),
        startedAt: need(when(last["startedAt"]), last["startedAt"]), ...opt<string>(last["endedAt"], when, "endedAt"), ...opt<string>(last["stopReason"], (r) => oneOf(r, STOP_REASONS), "stopReason"),
      },
    }),
  };
}

function citation(value: unknown, commits: ReadonlyMap<string, string>): Plain {
  const c = rec(value);
  const line = need(whole(c["line"], 1, 10_000_000), c["line"]) as number;
  const repo = need(repoName(c["repo"]), c["repo"]) as string;
  // A citation at a commit the page was not written from does not read.
  need(commits.get(repo) === c["commit"], undefined);
  return { repo, path: need(safePath(c["path"]), c["path"]), commit: c["commit"], line, ...(c["lineEnd"] === undefined ? {} : { lineEnd: need(whole(c["lineEnd"], line, 10_000_000), c["lineEnd"]) }) };
}

/** Code's page for THIS project and THIS page id, rebuilt from its known fields only; throws Unreadable on anything off. */
export function pageAnswer(value: unknown, project: string, id: string): Plain {
  const v = rec(value);
  need(v["project"] === project && v["trustLine"] === WIKI_TRUST_LINE, undefined);
  const p = rec(v["page"]);
  need(p["pageId"] === id, undefined);
  const repos = list(p["repos"], LIMITS.repos).map(repoCommit);
  need(repos.length >= 1 && new Set(repos.map((one) => one["repo"])).size === repos.length, undefined);
  const commits = new Map(repos.map((one) => [one["repo"] as string, one["commit"] as string]));
  const claims = list(p["claims"], LIMITS.claims).map((one) => {
    const c = rec(one);
    const cites = list(c["citations"], LIMITS.citations);
    need(cites.length >= 1, undefined);
    return {
      claimId: need(wikiId(c["claimId"]), c["claimId"]) as string, text: need(text(c["text"], 600), c["text"]), source: need(oneOf(c["source"], SOURCE_STATES), c["source"]),
      citations: cites.map((cite) => citation(cite, commits)), flagged: need(typeof c["flagged"] === "boolean", c["flagged"]),
    };
  });
  const claimIds = new Set(claims.map((c) => c.claimId));
  need(claimIds.size === claims.length, undefined);
  const blockIds = new Set<string>();
  const blocks = list(p["blocks"], LIMITS.blocks).map((one) => {
    const b = rec(one);
    need(wikiId(b["blockId"]) && !blockIds.has(b["blockId"]), undefined);
    blockIds.add(b["blockId"] as string);
    const rests = (): string[] => { const ids = list(b["claimIds"], LIMITS.claimsPerBlock); return ids.map((c) => need(typeof c === "string" && claimIds.has(c), c) as string); };
    switch (b["kind"]) {
      case "heading": return { kind: "heading", blockId: b["blockId"], level: need(b["level"] === 2 || b["level"] === 3, b["level"]), text: need(text(b["text"], 200), b["text"]) };
      case "paragraph": return { kind: "paragraph", blockId: b["blockId"], text: need(prose(b["text"], 4_000), b["text"]), claimIds: rests() };
      case "diagram": return { kind: "diagram", blockId: b["blockId"], mermaid: need(prose(b["mermaid"], 4_000), b["mermaid"]), claimIds: rests() };
      default: throw new Unreadable();
    }
  });
  // The reader's additions, each optional (an older Code sends none): contents, numbered marks, the marks at each block, diagrams with a mark on every arrow, the blocks whose claims changed, and the page's freshness.
  const headings = new Set(blocks.filter((b) => b.kind === "heading").map((b) => b.blockId as string)), diagramBlocks = new Set(blocks.filter((b) => b.kind === "diagram").map((b) => b.blockId as string)), plainBlocks = new Set(blocks.filter((b) => b.kind !== "heading").map((b) => b.blockId as string));
  const markNumbers = new Set<number>();
  const marks = v["marks"] === undefined ? undefined : list(v["marks"], LIMITS.claims).map((one) => {
    const m = rec(one), repo = need(repoName(m["repo"]), m["repo"]) as string, first = need(whole(m["line"], 1, 10_000_000), m["line"]) as number, n = need(whole(m["n"], 1, 10_000), m["n"]) as number;
    need(!markNumbers.has(n) && typeof m["claimId"] === "string" && claimIds.has(m["claimId"]) && commits.get(repo) === m["commit"], undefined);
    markNumbers.add(n);
    return {
      n, claimId: m["claimId"], repo, path: need(safePath(m["path"]), m["path"]), line: first, ...(m["lineEnd"] === undefined ? {} : { lineEnd: need(whole(m["lineEnd"], first, 10_000_000), m["lineEnd"]) }), commit: m["commit"],
      state: need(oneOf(m["state"], SOURCE_STATES), m["state"]), flagged: need(typeof m["flagged"] === "boolean", m["flagged"]), codeHostPath: need(text(m["codeHostPath"], 400), m["codeHostPath"]),
    };
  });
  const contents = v["contents"] === undefined ? undefined : list(v["contents"], LIMITS.blocks).map((one) => { const c = rec(one); need(typeof c["blockId"] === "string" && headings.has(c["blockId"]), undefined); return { blockId: c["blockId"], level: need(c["level"] === 2 || c["level"] === 3, c["level"]), text: need(text(c["text"], 200), c["text"]) }; });
  const blockMarks = v["blockMarks"] === undefined ? undefined : (() => {
    const m = rec(v["blockMarks"]), out: Record<string, number[]> = {};
    for (const [key, numbers] of Object.entries(m)) { need(plainBlocks.has(key), undefined); out[key] = list(numbers, LIMITS.claimsPerBlock).map((n) => need(whole(n, 1, 10_000) && (marks === undefined || markNumbers.has(n)), n) as number); }
    return out;
  })();
  const diagrams = v["diagrams"] === undefined ? undefined : list(v["diagrams"], LIMITS.blocks).map((one) => {
    const d = rec(one);
    need(typeof d["blockId"] === "string" && diagramBlocks.has(d["blockId"]), undefined);
    return { blockId: d["blockId"], mermaid: need(prose(d["mermaid"], 4_000), d["mermaid"]), edges: list(d["edges"], 40).map((e) => { const edge = rec(e); return { from: need(text(edge["from"], 80), edge["from"]), to: need(text(edge["to"], 80), edge["to"]), label: need(text(edge["label"], 80), edge["label"]), mark: need(whole(edge["mark"], 1, 10_000) && (marks === undefined || markNumbers.has(edge["mark"])), edge["mark"]) }; }) };
  });
  const staleBlockIds = v["staleBlockIds"] === undefined ? undefined : list(v["staleBlockIds"], LIMITS.blocks).map((id) => need(typeof id === "string" && blockIds.has(id), id) as string);
  const noteIds = new Set<string>();
  const notes = list(v["notes"], LIMITS.notes).map((one) => {
    const n = rec(one);
    need(wikiId(n["noteId"]) && !noteIds.has(n["noteId"]), undefined);
    noteIds.add(n["noteId"] as string);
    const file = n["file"] === undefined ? undefined : rec(n["file"]);
    return {
      noteId: n["noteId"], text: need(prose(n["text"], 2_000), n["text"]), // An author name is display only (W2 stores a bare string): one that does not read is shown as W2's own word, never a refusal of the page.
      author: text(n["author"], 200) ? n["author"] : "a former member", createdAt: need(when(n["createdAt"]), n["createdAt"]),
      ...(file === undefined ? {} : { file: { repo: need(repoName(file["repo"]), file["repo"]), path: need(safePath(file["path"]), file["path"]) } }),
      approval: need(oneOf(n["approval"], ["pending", "approved"] as const), n["approval"]),
    };
  });
  return {
    project,
    page: {
      pageId: id, kind: need(oneOf(p["kind"], KINDS), p["kind"]), title: need(text(p["title"], 120), p["title"]), summary: need(text(p["summary"], 300, 0), p["summary"]),
      ...opt<string>(p["parentId"], slug, "parentId"), repos, writtenAt: need(when(p["writtenAt"]), p["writtenAt"]), blocks, claims,
    },
    ...(contents === undefined ? {} : { contents }), ...(marks === undefined ? {} : { marks }), ...(blockMarks === undefined ? {} : { blockMarks }), ...(diagrams === undefined ? {} : { diagrams }), ...(staleBlockIds === undefined ? {} : { staleBlockIds }),
    ...(v["freshness"] === undefined ? {} : { freshness: pageFreshnessAnswer(v["freshness"]) }),
    notes, openFlags: need(whole(v["openFlags"], 0, 100_000), v["openFlags"]), trustLine: WIKI_TRUST_LINE,
  };
}

/** Code's cited-files answer for THIS project and THIS page id. */
export function sourcesAnswer(value: unknown, project: string, id: string): Plain {
  const v = rec(value);
  need(v["project"] === project && v["pageId"] === id, undefined);
  return {
    project, pageId: id,
    files: list(v["files"], LIMITS.files).map((one) => {
      const f = rec(one);
      return {
        repo: need(repoName(f["repo"]), f["repo"]), path: need(safePath(f["path"]), f["path"]), commit: need(commit(f["commit"]), f["commit"]),
        ranges: list(f["ranges"], LIMITS.ranges).map((r) => { const range = rec(r); const line = need(whole(range["line"], 1, 10_000_000), range["line"]) as number; return { line, ...(range["lineEnd"] === undefined ? {} : { lineEnd: need(whole(range["lineEnd"], line, 10_000_000), range["lineEnd"]) }) }; }),
        claimIds: list(f["claimIds"], LIMITS.claims).map((c) => need(wikiId(c), c)),
      };
    }),
  };
}


/** Code's page tree for THIS project: nested nodes in fixed groups, each page once, bounded depth and size; throws Unreadable on anything off. */
export function treeAnswer(value: unknown, project: string): Plain {
  const v = rec(value);
  need(v["project"] === project, undefined);
  const seen = new Set<string>();
  const node = (one: unknown, depth: number): Plain => {
    need(depth <= TREE_LIMITS.depth, undefined);
    const n = rec(one);
    need(slug(n["pageId"]) && !seen.has(n["pageId"]) && seen.size < TREE_LIMITS.nodes, undefined);
    seen.add(n["pageId"] as string);
    return {
      pageId: n["pageId"], kind: need(oneOf(n["kind"], KINDS), n["kind"]), title: need(text(n["title"], 120), n["title"]), summary: need(text(n["summary"], 300, 0), n["summary"]), order: need(whole(n["order"], 0, 10_000), n["order"]),
      ...opt<string>(n["parentId"], slug, "parentId"), attention: need(oneOf(n["attention"], ["none", "changed", "disputed"] as const), n["attention"]), children: list(n["children"], TREE_LIMITS.nodes).map((child) => node(child, depth + 1)),
    };
  };
  const groups = list(v["groups"], TREE_GROUPS.length).map((one) => { const g = rec(one); return { group: need(oneOf(g["group"], TREE_GROUPS), g["group"]), title: need(text(g["title"], 80), g["title"]), nodes: list(g["nodes"], TREE_LIMITS.nodes).map((child) => node(child, 1)) }; });
  need(new Set(groups.map((g) => g.group)).size === groups.length, undefined);
  const state = need(oneOf(v["state"], ["empty", "ready"] as const), v["state"]);
  need(whole(v["pageCount"], 0, TREE_LIMITS.nodes) && v["pageCount"] === seen.size && (state === "ready" || seen.size === 0), undefined);
  return { project, state, groups, pageCount: v["pageCount"] };
}

function historyEntry(value: unknown): Plain {
  const b = rec(value);
  return {
    buildId: need(wikiId(b["buildId"]), b["buildId"]), kind: need(oneOf(b["kind"], BUILD_KINDS), b["kind"]), state: need(oneOf(b["state"], BUILD_STATES), b["state"]), startedAt: need(when(b["startedAt"]), b["startedAt"]),
    ...opt<string>(b["endedAt"], when, "endedAt"), startedBy: need(oneOf(b["startedBy"], ["a person", "Rovara"] as const), b["startedBy"]), pagesWritten: need(whole(b["pagesWritten"], 0, 100_000), b["pagesWritten"]),
    claimsKept: need(whole(b["claimsKept"], 0, 10_000_000), b["claimsKept"]), claimsDropped: need(whole(b["claimsDropped"], 0, 10_000_000), b["claimsDropped"]),
    ...opt<number>(b["spentCents"], (n) => whole(n, 0, 100_000_000), "spentCents"), ...opt<string>(b["stopReason"], (r) => oneOf(r, STOP_REASONS), "stopReason"), repos: repoCommits(b["repos"], 200),
  };
}
/** Code's build records for THIS project, newest first (Code's order is kept), at most 30. */
export function historyAnswer(value: unknown, project: string): Plain {
  const v = rec(value);
  need(v["project"] === project, undefined);
  const builds = list(v["builds"], 30).map(historyEntry);
  need(new Set(builds.map((b) => b["buildId"])).size === builds.length, undefined);
  return { project, builds };
}
/** The project's automatic build switch as Code states it: the choice and Code's own two lines (the label and who may change it), as plain text. Throws `Unreadable` for anything else. */
export function autoSwitchAnswer(value: unknown): { on: boolean; label: string; who: string } {
  const a = rec(value);
  const label = engineText(a["label"], 200), who = engineText(a["who"], 200);
  need(typeof a["on"] === "boolean" && label !== undefined && who !== undefined, a["on"]);
  return { on: a["on"] as boolean, label: label!, who: who! };
}
/** Code's settings for the drawer: last build report, freshness, agents, upkeep, the automatic build and the estimate. No dollar figure beyond what Code states as cents. */
export function settingsAnswer(value: unknown, project: string): Plain {
  const v = rec(value);
  need(v["project"] === project && v["readers"] === WIKI_READERS_LINE, undefined);
  const agents = rec(v["agents"]), upkeep = rec(v["upkeep"]), auto = rec(v["auto"]), estimate = rec(v["estimate"]);
  const last = v["lastBuild"] === undefined ? undefined : rec(v["lastBuild"]);
  const report = last === undefined ? undefined : rec(last["report"]);
  return {
    project, canManage: need(typeof v["canManage"] === "boolean", v["canManage"]),
    ...(last === undefined || report === undefined ? {} : { lastBuild: { ...historyEntry(last), report: {
      ...opt<number>(report["pagesPlanned"], (n) => whole(n, 0, 100_000), "pagesPlanned"), pagesWritten: need(whole(report["pagesWritten"], 0, 100_000), report["pagesWritten"]), claimsKept: need(whole(report["claimsKept"], 0, 10_000_000), report["claimsKept"]),
      claimsDropped: need(whole(report["claimsDropped"], 0, 10_000_000), report["claimsDropped"]), skipped: need(whole(report["skipped"], 0, 10_000_000), report["skipped"]), ...opt<string>(report["endWord"], (w) => typeof w === "string" && END_WORD.test(w), "endWord"),
    } } }),
    freshness: freshnessAnswer(v["freshness"]), agents: { on: need(typeof agents["on"] === "boolean", agents["on"]) },
    // Batch WIKI-AUTO-SWITCH: absent on a Code that has no such switch (the drawer then shows none); present, it must read.
    ...(v["autoSwitch"] === undefined ? {} : { autoSwitch: autoSwitchAnswer(v["autoSwitch"]) }),
    upkeep: { on: need(typeof upkeep["on"] === "boolean", upkeep["on"]), ran: need(typeof upkeep["ran"] === "boolean", upkeep["ran"]), ...opt<string>(upkeep["reason"], (r) => text(r, 300), "reason") },
    auto: { state: need(oneOf(auto["state"], AUTO_STATES), auto["state"]), ...opt<string>(auto["reason"], (r) => text(r, 300), "reason"), ...opt<string>(auto["at"], when, "at") },
    estimate: {
      basis: need(oneOf(estimate["basis"], ["measured", "not_measured"] as const), estimate["basis"]), builds: need(whole(estimate["builds"], 0, 100_000), estimate["builds"]), ...opt<number>(estimate["perPageCents"], (n) => whole(n, 0, 100_000_000), "perPageCents"),
      pages: need(whole(estimate["pages"], 0, 100_000), estimate["pages"]), ...opt<number>(estimate["estimateCents"], (n) => whole(n, 0, 100_000_000), "estimateCents"), capCents: need(whole(estimate["capCents"], 0, 100_000_000), estimate["capCents"]), line: need(text(estimate["line"], 300), estimate["line"]),
    },
    readers: WIKI_READERS_LINE,
  };
}

type Kind = "index" | "search" | "page" | "sources" | "lessons" | "tree" | "history" | "settings";
/** Code's refusal: its own sentence for a 400/403/503 (as sent); Cloud's fixed words for the rest. Only Code's exact unknown-route 404 means "not on Code yet"; any other 404 is "not found". */
export function wikiRefusal(kind: Kind, error: CodeError): RouteAnswer {
  const body = plain(error.body) && plain(error.body["error"]) ? error.body["error"] : undefined;
  if (error.status === 404) return body?.["code"] === "NOT_FOUND" && body["message"] === "route not found" ? A.notYet : kind === "index" || kind === "search" || kind === "tree" || kind === "history" || kind === "settings" ? A.notFound : A.noPage;
  // W2 answers 403 only to a script token, which Cloud never uses; a no-role caller on an existing project gets the same 404 as a missing one. If Code ever answers 403 for a no-role caller, this becomes an existence oracle: map it to the 404 then.
  // Code's own sentence for its 400/403/503 refusals is shown as sent, with Code's status; a 403 stays a 403.
  const shown = engineRefusal(error);
  if (shown !== undefined) return shown;
  if (error.status === 403) return A.forbidden;
  if (error.status === 400) return A.invalid;
  return A.unavailable;
}

/** Code's search hits rebuilt from the one requested project; never accept an index or result for another project. */
export function searchAnswer(value: unknown, project: string, query: string): Plain {
  const v = rec(value);
  need(v["project"] === project && v["query"] === query, undefined);
  const ids = new Set<string>();
  need(v["trustLine"] === WIKI_TRUST_LINE, undefined);
  return { project, query, results: list(v["results"], LIMITS.searchResults).map((one) => {
    const hit = rec(one);
    need(slug(hit["pageId"]) && !ids.has(hit["pageId"]), undefined);
    ids.add(hit["pageId"] as string);
    return { pageId: hit["pageId"], title: need(text(hit["title"], 120), hit["title"]), summary: need(text(hit["summary"], 300, 0), hit["summary"]), snippet: need(prose(hit["snippet"], 240), hit["snippet"]) };
  }), trustLine: WIKI_TRUST_LINE };
}

/**
 * Code's "Team lessons for this area" for THIS project and THIS page id, rebuilt from its known fields only; throws Unreadable on anything off. A row's id must be its own lesson id with the lesson letter, so a row can never
 * stand for another lesson. Every text is one line with no control or format character (a lesson's words are the team's notes written from tasks and repository text: data, drawn as text and never as markup).
 */
export function lessonsAnswer(value: unknown, project: string, id: string): Plain {
  const v = rec(value);
  need(v["project"] === project && v["pageId"] === id && v["note"] === TEAM_LESSONS_NOTE, undefined);
  const area = v["area"] === undefined ? undefined : rec(v["area"]);
  const seen = new Set<string>();
  const rows = list(v["lessons"], LIMITS.teamLessons).map((one) => {
    const r = rec(one);
    const lessonId = need(typeof r["lessonId"] === "string" && LESSON_ID.test(r["lessonId"]), r["lessonId"]) as string;
    need(r["id"] === `L-${lessonId}` && !seen.has(lessonId) && r["trust"] === "team-approved", undefined);
    seen.add(lessonId);
    return {
      id: r["id"], lessonId, version: need(whole(r["version"], 1, 1_000_000), r["version"]), type: need(oneOf(r["type"], LESSON_TYPES), r["type"]),
      statement: need(text(r["statement"], 240), r["statement"]), why: need(text(r["why"], 160, 0), r["why"]), detail: need(text(r["detail"], 600, 0), r["detail"]),
      scopeLabel: need(text(r["scopeLabel"], 200, 0), r["scopeLabel"]), trust: "team-approved",
    };
  });
  // A page with no area of its own lists no lessons: an answer that says otherwise does not read.
  need(area !== undefined || rows.length === 0, undefined);
  return {
    project, pageId: id,
    ...(area === undefined ? {} : { area: { repo: need(repoName(area["repo"]), area["repo"]), folder: need(typeof area["folder"] === "string" && area["folder"].length <= 400 && (area["folder"] === "" || safePath(area["folder"])), area["folder"]) } }),
    lessons: rows, moreLessons: need(whole(v["moreLessons"], 0, 1_000_000), v["moreLessons"]), note: TEAM_LESSONS_NOTE,
  };
}

type Got = { value: unknown } | { refusal: RouteAnswer };
async function fromCode(context: RouteContext, kind: Kind, path: string): Promise<Got> {
  try {
    return { value: await context.client.json<unknown>(context.session, path) };
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (error instanceof CodeError) return { refusal: wikiRefusal(kind, error) };
    throw error;
  }
}

/** The project in the path and the person's company, both from Code's access check made now (never the browser's); or the route's refusal. */
export async function scope(context: RouteContext): Promise<{ project: string; company: string } | { refusal: RouteAnswer }> {
  const project = context.params[0];
  if (project === undefined || !PROJECT_NAME.test(project)) return { refusal: A.notFound };
  let who: Awaited<ReturnType<typeof companyCaller>>;
  try {
    who = await companyCaller(context);
  } catch (error) {
    if (error instanceof CodeError) return { refusal: A.unavailable };
    throw error;
  }
  return refused(who) ? { refusal: who } : { project, company: who.companyId };
}

const wikiPath = (project: string, tail = "") => `/v1/app/projects/${encodeURIComponent(project)}/wiki${tail}`;

/** Rebuild Code's answer, or the route's one "couldn't be read" answer. */
function rebuilt(build: () => Plain): RouteAnswer {
  try { return { status: 200, body: build() }; } catch (error) { if (error instanceof Unreadable) return A.unavailable; throw error; }
}

export const WIKI_ROUTES: Route[] = [
  {
    method: "GET", path: /^\/projects\/([^/]+)\/wiki\/tree$/u,
    answer: async (context) => {
      const at = await scope(context);
      if ("refusal" in at) return at.refusal;
      if ([...context.query.keys()].length > 0) return A.invalid;
      const got = await fromCode(context, "tree", wikiPath(at.project, "/tree"));
      if ("refusal" in got) return got.refusal;
      return rebuilt(() => treeAnswer(got.value, at.project));
    },
  },
  {
    method: "GET", path: /^\/projects\/([^/]+)\/wiki\/history$/u,
    answer: async (context) => {
      const at = await scope(context);
      if ("refusal" in at) return at.refusal;
      if ([...context.query.keys()].length > 0) return A.invalid;
      const got = await fromCode(context, "history", wikiPath(at.project, "/history"));
      if ("refusal" in got) return got.refusal;
      return rebuilt(() => historyAnswer(got.value, at.project));
    },
  },
  {
    method: "GET", path: /^\/projects\/([^/]+)\/wiki\/settings$/u,
    answer: async (context) => {
      const at = await scope(context);
      if ("refusal" in at) return at.refusal;
      if ([...context.query.keys()].length > 0) return A.invalid;
      const got = await fromCode(context, "settings", wikiPath(at.project, "/settings"));
      if ("refusal" in got) return got.refusal;
      return rebuilt(() => settingsAnswer(got.value, at.project));
    },
  },
  {
    method: "GET", path: /^\/projects\/([^/]+)\/wiki\/search$/u,
    answer: async (context) => {
      const at = await scope(context);
      if ("refusal" in at) return at.refusal;
      const values = context.query.getAll("q");
      if ([...context.query.keys()].some((key) => key !== "q") || values.length !== 1 || values[0] === undefined || values[0].trim().length === 0 || values[0].length > 80 || /[\p{Cc}\p{Cf}]/u.test(values[0])) return A.invalid;
      const query = values[0].trim();
      const got = await fromCode(context, "search", wikiPath(at.project, `/search?q=${encodeURIComponent(query)}`));
      if ("refusal" in got) return got.refusal;
      return rebuilt(() => searchAnswer(got.value, at.project, query));
    },
  },
  {
    method: "GET", path: /^\/projects\/([^/]+)\/wiki$/u,
    answer: async (context) => {
      const at = await scope(context);
      if ("refusal" in at) return at.refusal;
      if ([...context.query.keys()].length > 0) return A.invalid;
      const got = await fromCode(context, "index", wikiPath(at.project));
      if ("refusal" in got) return got.refusal;
      return rebuilt(() => indexAnswer(got.value, at.project));
    },
  },
  {
    method: "GET", path: /^\/projects\/([^/]+)\/wiki\/pages\/([^/]+)$/u,
    answer: async (context) => {
      const at = await scope(context);
      if ("refusal" in at) return at.refusal;
      const id = context.params[1];
      if (id === undefined || !WIKI_PAGE_ID.test(id) || [...context.query.keys()].length > 0) return A.invalid;
      const got = await fromCode(context, "page", wikiPath(at.project, `/pages/${encodeURIComponent(id)}`));
      if ("refusal" in got) return got.refusal;
      return rebuilt(() => pageAnswer(got.value, at.project, id));
    },
  },
  {
    method: "GET", path: /^\/projects\/([^/]+)\/wiki\/pages\/([^/]+)\/sources$/u,
    answer: async (context) => {
      const at = await scope(context);
      if ("refusal" in at) return at.refusal;
      const id = context.params[1];
      if (id === undefined || !WIKI_PAGE_ID.test(id) || [...context.query.keys()].length > 0) return A.invalid;
      const got = await fromCode(context, "sources", wikiPath(at.project, `/pages/${encodeURIComponent(id)}/sources`));
      if ("refusal" in got) return got.refusal;
      return rebuilt(() => sourcesAnswer(got.value, at.project, id));
    },
  },
  {
    method: "GET", path: /^\/projects\/([^/]+)\/wiki\/pages\/([^/]+)\/lessons$/u,
    answer: async (context) => {
      const at = await scope(context);
      if ("refusal" in at) return at.refusal;
      const id = context.params[1];
      if (id === undefined || !WIKI_PAGE_ID.test(id) || [...context.query.keys()].length > 0) return A.invalid;
      const got = await fromCode(context, "lessons", wikiPath(at.project, `/pages/${encodeURIComponent(id)}/lessons`));
      if ("refusal" in got) return got.refusal;
      return rebuilt(() => lessonsAnswer(got.value, at.project, id));
    },
  },
];
