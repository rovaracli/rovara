import { useEffect, useMemo, useState, type ReactNode, type SyntheticEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { Anchor, Box, Button as MantineButton, Flex, Group, Paper, Stack, Text, TextInput, Title } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { WikiCorrectionsResponseSchema, WikiHistoryResponseSchema, WikiIndexResponseSchema, WikiPageResponseSchema, WikiSearchResponseSchema, WikiTreeResponseSchema, WIKI_PAGE_ID_PATTERN, type WikiIndexEntry, type WikiLastBuild, type WikiSearchResponse } from "@agentx/contracts/web";
import { fixedWikiWords } from "../../api/wiki.js";
import { useProject } from "../../api/projects.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { viewOf } from "../project/wiki/WikiCorrections.js";
import { TeamLessons } from "../project/lessons/TeamLessons.js";
import { T } from "../project/wiki/wiki-text.js";
import { useIdentity, useRead, useScope, failed } from "../wiki-skills-read/read-model.js";
import { ReadState } from "../wiki-skills-read/ReadState.js";
import { WikiCorrectionsReadScreen } from "../wiki-skills-read/WikiCorrectionsReadScreen.js";
import { HeldLine, Notice, Row, Rows, day } from "../wiki-skills-read/parts.js";
import { servedReadState } from "../../api/served-read.js";
import { AskPanel } from "./AskPanel.js";
import { useWikiBuild } from "./build-read.js";
import { EmptyWiki } from "./BuildingState.js";
import { freshnessOf } from "./freshness.js";
import { PageBody } from "./PageBody.js";
import { buildTree, firstPage, inTreeOrder, type TreeNode } from "./page-tree.js";
import { pageViewOf } from "./page-view.js";
import { PageTree } from "./PageTree.js";
import { Contents, History, Sources } from "./Rail.js";
import { RefreshNow } from "./RefreshNow.js";
import { SettingsDrawer } from "./SettingsDrawer.js";
import type { WikiHistoryEntry, WikiTreeResponse } from "./types.js";

const LISTS = new Set(["disputed", "gaps"]);

/** The tree Code serves (groups in a fixed order), or the one built here from the index when Code does not serve it yet. */
function groupsOf(tree: WikiTreeResponse | undefined, pages: readonly WikiIndexEntry[]): Array<{ key: string; title: string | undefined; nodes: TreeNode[] }> {
  if (tree === undefined) return [{ key: "all", title: undefined, nodes: buildTree(pages) }];
  const byId = new Map(pages.map((page) => [page.pageId, page]));
  const node = (one: WikiTreeResponse["groups"][number]["nodes"][number]): TreeNode => ({ page: byId.get(one.pageId) ?? { pageId: one.pageId, kind: one.kind, title: one.title, summary: one.summary, order: one.order, ...(one.parentId === undefined ? {} : { parentId: one.parentId }), repos: [], writtenAt: "1970-01-01T00:00:00.000Z", claims: { found: 0, changed: one.attention === "changed" ? 1 : 0 }, flagged: one.attention === "disputed" }, children: one.children.map(node) });
  return tree.groups.map((group) => ({ key: group.group, title: group.title, nodes: group.nodes.map(node) }));
}

function Search({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  return <TextInput type="search" placeholder="Search the wiki" aria-label="Search the wiki" maxLength={80} value={value} onChange={(event) => { onChange(event.currentTarget.value); }} />;
}

/** The wiki reader: the page tree on the left, the page in the middle with numbered sources, contents, sources and history on the right; search, Ask, freshness and Refresh now on top; scope and build in a drawer. */
export function WikiReader() {
  const scope = useScope(), { project } = scope, client = useQueryClient();
  const read = useRead("index", "wiki", WikiIndexResponseSchema), [params] = useSearchParams(), identity = useIdentity();
  const tree = useRead("tree", "wiki/tree", WikiTreeResponseSchema, true, true), history = useRead("history", "wiki/history", WikiHistoryResponseSchema, true, true);
  const { build, read: buildRead, fresh } = useWikiBuild(project), overview = useProject(project);
  const wide = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: false });
  const [search, setSearch] = useState(""), [settings, setSettings] = useState(false), [settled, setSettled] = useState("");
  const index = !failed(read) && !read.isFetching ? read.data : undefined;
  const view = params.get("view"), asked = params.get("page");
  const nodes = useMemo(() => (index === undefined ? [] : buildTree(index.pages)), [index]);
  const groups = useMemo(() => (index === undefined ? [] : groupsOf(failed(tree) ? undefined : tree.data, index.pages)), [index, tree]);
  const all = useMemo(() => inTreeOrder(groups.flatMap((group) => group.nodes)), [groups]);
  const selected = asked !== null && WIKI_PAGE_ID_PATTERN.test(asked) ? asked : (all.find((page) => page.kind === "overview") ?? all[0])?.pageId ?? firstPage(nodes);
  const first = selected;
  const permission = useRead("permission:" + (first ?? ""), "wiki/pages/" + encodeURIComponent(first ?? "") + "/corrections", WikiCorrectionsResponseSchema, first !== undefined, true);
  const canSee = !failed(permission) && !permission.isFetching && permission.data?.you.seeDisputed === true;
  const canResolve = canSee && permission.data?.you.resolveMarks === true && !permission.isError && permission.failureCount === 0;
  // A list is OPENED only from a confirmed grant: while the person's permission is being read again a list that is not yet open waits; one that is already open keeps its place.
  const [opened, setOpened] = useState(false), lists = view !== null && LISTS.has(view);
  if (!lists && opened) setOpened(false);
  else if (lists && canSee && !permission.refetching && !opened) setOpened(true);
  const canOpen = canSee && (!permission.refetching || opened);
  // Other query values (a deep link's own) stay; the page and the view are the reader's to set.
  const href = (values: Record<string, string>) => { const next = new URLSearchParams(params); next.delete("view"); next.delete("page"); for (const [key, value] of Object.entries(values)) next.set(key, value); const text = next.toString(); return text === "" ? "?" : "?" + text; };
  const pageHref = (page: Pick<WikiIndexEntry, "pageId">) => href({ page: page.pageId });
  const typed = search.trim();
  useEffect(() => { if (typed.length < 2) return; const timer = setTimeout(() => { setSettled(typed); }, 250); return () => { clearTimeout(timer); }; }, [typed]);
  const wanted = typed.length < 2 ? "" : settled;
  const found = useRead("search:" + wanted, "wiki/search?q=" + encodeURIComponent(wanted), WikiSearchResponseSchema, index !== undefined && wanted !== "");
  // While pages are being written the list is read again, so they appear as they are made.
  const running = build?.status === "running";
  useEffect(() => { if (!running) return; const timer = setInterval(() => { void client.invalidateQueries({ queryKey: [...scope.key, "index"] }); void client.invalidateQueries({ queryKey: [...scope.key, "tree"] }); }, 5_000); return () => { clearInterval(timer); }; }, [running, client, scope.key]);
  const role = servedReadState(identity.read).data?.developer.orgRole, companyAdmin = role === "owner" || role === "admin";
  const noWiki = index !== undefined && index.pages.length === 0;
  const fresher = index === undefined ? undefined : freshnessOf(index, build);
  const selectedEntry = all.find((page) => page.pageId === selected);
  const back = { label: "Back to Wiki", href: "?" };
  const canManage = build?.canManage === true;
  const pagesColumn = <PagesColumn groups={groups} selected={selected} href={pageHref} canSee={canSee} hrefs={{ disputed: href({ view: "disputed" }), gaps: href({ view: "gaps" }) }} />;
  // The reconnecting line is drawn once: by the page when one is shown, else by the list (a page or a list below it draws its own).
  const heldHere = lists || selected !== undefined;
  return <ReadState read={read} label={lists ? "the wiki corrections" : "this wiki"} code={lists ? "WIKI-CORRECTIONS-READ-FAILED" : "WIKI-INDEX-READ-FAILED"} staleLine header={() => (heldHere ? null : <></>)}>{index !== undefined && fresher !== undefined && <Stack gap="md" miw={0} data-testid="wiki-reader">
    <Stack gap="xs" role="region" aria-label="Wiki tools" pb="sm" style={{ borderBottom: "1px solid var(--rv-border)" }}>
      <Group gap="md" align="center" wrap="wrap">
        <Title order={1} size="h2">Wiki</Title>
        <Box component="form" role="search" onSubmit={(event) => { event.preventDefault(); }} style={{ flex: "1 1 220px", minWidth: 0, maxWidth: 420 }}><Search value={search} onChange={setSearch} /></Box>
        <Group gap="xs" ml="auto" wrap="wrap">
          <MantineButton component={Link} variant={view === "ask" ? "light" : "default"} to={view === "ask" ? pageHref({ pageId: selected ?? "" }) : href({ ...(selected === undefined ? {} : { page: selected }), view: "ask" })} data-testid="wiki-ask-open" {...(view === "ask" ? { "aria-current": "true" as const } : {})}>Ask</MantineButton>
          {build !== undefined && <RefreshNow project={project} build={build} fresh={fresh} />}
          {canManage && <Button onClick={() => { setSettings(true); }} data-testid="wiki-settings-open" aria-haspopup="dialog">Settings</Button>}
        </Group>
      </Group>
      <Text component="p" m={0} c="dimmed" data-testid="wiki-freshness" role="status"><span><VisibleText text={fresher.line} /></span>{fresher.updating !== undefined && <Text span c="var(--rv-status-running)"> · <VisibleText text={fresher.updating} /></Text>}{fresher.reason !== undefined && <Text span size="sm" data-testid="wiki-upkeep-reason"> {fresher.reason}</Text>}</Text>
      {!index.agentsEnabled && !noWiki && <Notice>Tasks are not reading the wiki.{canManage ? " Turn on Give the wiki to agents in the settings." : " A project admin can turn on Give the wiki to agents in the wiki settings."}</Notice>}
    </Stack>
    {noWiki ? <EmptyWiki build={build} canBuild={canManage} onOpenSettings={() => { setSettings(true); }} ended={index.lastBuild !== undefined && index.lastBuild.state !== "running" && index.lastBuild.state !== "done" ? "The last build stopped before any page was written." : undefined} /> : <Flex direction={wide ? "row" : "column"} gap="lg" align="flex-start">
      <Box miw={0} w={wide ? 250 : "100%"} style={{ flex: wide ? "0 0 250px" : undefined, ...(wide ? { position: "sticky", top: "var(--rv-space-4)", maxHeight: "calc(100vh - var(--rv-space-7))", overflow: "auto" } : {}) }}>
        {wide ? pagesColumn : <PagesDisclosure selected={selected}>{pagesColumn}</PagesDisclosure>}
      </Box>
      <Stack component="section" id="wiki-main" aria-label="Wiki page" gap="md" miw={0} w={wide ? undefined : "100%"} style={{ flex: "1 1 0" }}>
        {view === "ask" && <AskPanel project={project} page={selectedEntry === undefined ? undefined : { pageId: selectedEntry.pageId, title: selectedEntry.title }} closeHref={selected === undefined ? "?" : pageHref({ pageId: selected })} />}
        {lists ? (canOpen ? <WikiCorrectionsReadScreen view={view as "disputed" | "gaps"} canResolve={canResolve} /> : first === undefined ? <HeldLine back={back}>Can&apos;t tell yet.</HeldLine> : <ReadState read={{ ...permission, isFetching: permission.refetching }} back={back}><HeldLine back={back}>This list isn&apos;t available to you.</HeldLine></ReadState>)
          : typed !== "" ? <SearchResults typed={typed} wanted={wanted} found={found} pages={index.pages} href={pageHref} onClear={() => { setSearch(""); }} />
          : selected === undefined ? <Notice>This wiki has no page to show.</Notice>
          : <PageColumn key={selected} pageId={selected} marked={index.pages.find((page) => page.pageId === selected)?.flagged === true} project={project} repositories={overview.data?.project.repositories ?? []} history={failed(history) ? undefined : history.data?.builds ?? (index.lastBuild === undefined ? [] : undefined)} fallbackBuild={index.lastBuild} />}
      </Stack>
    </Flex>}
    <SettingsDrawer project={project} companyAdmin={companyAdmin} opened={settings} onClose={() => { setSettings(false); void buildRead.refetch(); }} />
  </Stack>}</ReadState>;
}

/** The page tree on a narrow screen: folded under "Pages", and folded again once a page is chosen so the page itself is what shows. */
function PagesDisclosure({ selected, children }: { selected: string | undefined; children: ReactNode }) {
  const [open, setOpen] = useState(false), [seen, setSeen] = useState(selected);
  if (seen !== selected) { setSeen(selected); setOpen(false); }
  return <Box component="details" open={open} onToggle={(event: SyntheticEvent<HTMLDetailsElement>) => { setOpen(event.currentTarget.open); }}><Text component="summary" fw={600} mih={44} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={open ? "m4 6 4 4 4-4" : "m6 4 4 4-4 4"} /></svg>Pages</Text>{children}</Box>;
}

function PagesColumn({ groups, selected, href, canSee, hrefs }: { groups: ReturnType<typeof groupsOf>; selected: string | undefined; href: (page: Pick<WikiIndexEntry, "pageId">) => string; canSee: boolean; hrefs: { disputed: string; gaps: string } }) {
  return <Stack component="nav" aria-label="Wiki pages" gap="sm">
    {groups.map((group) => <section key={group.key} aria-label={group.title ?? "Pages"}>{group.title !== undefined && <Title order={2} size="sm" c="dimmed" mt="xs" mb={4}>{group.title}</Title>}<PageTree nodes={group.nodes} selected={selected} href={href} /></section>)}
    {canSee && <Stack gap="xs" pt="sm" style={{ borderTop: "1px solid var(--rv-border)" }}><Anchor component={Link} to={hrefs.disputed} c="var(--rv-text)">Disputed sections</Anchor><Anchor component={Link} to={hrefs.gaps} c="var(--rv-text)">Questions without an answer</Anchor></Stack>}
  </Stack>;
}

function SearchResults({ typed, wanted, found, pages, href, onClear }: { typed: string; wanted: string; found: ReturnType<typeof useRead<WikiSearchResponse>>; pages: readonly WikiIndexEntry[]; href: (page: Pick<WikiIndexEntry, "pageId">) => string; onClear: () => void }) {
  const server = typed.length >= 2, hits = found.data?.query === wanted ? found.data.results : undefined;
  const local = pages.filter((row) => (row.title + " " + row.summary).toLowerCase().includes(typed.toLowerCase()));
  const count = server ? hits?.length : local.length, pending = server && hits === undefined && !found.isError;
  return <Paper withBorder data-testid="wiki-results" style={{ overflow: "hidden" }}><Group justify="space-between" p="sm" role="status" style={{ background: "var(--rv-bg-sunken)", borderBottom: "1px solid var(--rv-border)", fontWeight: 600 }}><span>{pending ? "Searching the wiki" : (count === 1 ? "1 result" : String(count ?? 0) + " results")} for “{typed}”</span><Button variant="quiet" onClick={onClear}>Clear</Button></Group>
    {server ? (found.isError ? <Notice role="alert">{fixedWikiWords(found.error, T.SEARCH_FAILED)}</Notice> : hits === undefined ? <Notice>Searching the wiki…</Notice> : hits.length > 0 ? <Rows label="Search results">{hits.map((hit) => <Row key={hit.pageId} title={<Link to={href(hit)}>{hit.title}</Link>} detail={hit.snippet} />)}</Rows> : <Notice>{T.NO_RESULTS}</Notice>)
      : local.length > 0 ? <Rows label="Search results">{local.map((row) => <Row key={row.pageId} title={<Link to={href(row)}>{row.title}</Link>} detail={row.summary} side={<Text span size="sm" c="dimmed">Updated <time dateTime={row.writtenAt}>{day(row.writtenAt)}</time></Text>} />)}</Rows> : <Notice>No pages match this search.</Notice>}
  </Paper>;
}

function PageColumn({ pageId, marked, project, repositories, history, fallbackBuild }: { pageId: string; marked: boolean; project: string; repositories: ReadonlyArray<{ name?: string | undefined; fullName: string }>; history: WikiHistoryEntry[] | undefined; fallbackBuild: WikiLastBuild | undefined }) {
  const path = "wiki/pages/" + encodeURIComponent(pageId), wide = useMediaQuery("(min-width: 1151px)", false, { getInitialValueInEffect: false });
  const page = useRead("page:" + pageId, path, { parse(raw: unknown) { const value = WikiPageResponseSchema.parse(raw); if (value.page.pageId !== pageId) throw new Error("Wrong page"); return value; } }, true, true);
  const corrections = useRead("corrections:" + pageId, path + "/corrections", { parse(raw: unknown) { const value = WikiCorrectionsResponseSchema.parse(raw); if (value.pageId !== pageId) throw new Error("Wrong page"); return value; } }, true, true);
  // Controls are Code's say-so on this person's corrections read; a read that failed or is only kept from earlier draws none (Code still decides every write again).
  const live = page.data !== undefined && !page.isError && page.failureCount === 0 && corrections.data !== undefined && !corrections.isError && corrections.failureCount === 0;
  const correctionsView = live ? viewOf(corrections.data) : undefined;
  const back = { label: "Back to Wiki", href: "?" };
  return <ReadState read={page} label="this wiki page" code="WIKI-PAGE-READ-FAILED" back={back} notFound={T.NO_PAGE} header={() => <></>}>{page.data !== undefined && (() => {
    const data = page.data, pageView = pageViewOf(data);
    const builds = history ?? (fallbackBuild === undefined ? [] : [{ buildId: fallbackBuild.buildId, kind: fallbackBuild.kind, state: fallbackBuild.state, startedAt: fallbackBuild.startedAt, startedBy: "Rovara" as const, pagesWritten: 0, claimsKept: 0, claimsDropped: 0, repos: [] }]);
    return <Flex direction={wide ? "row" : "column"} gap="lg" align="flex-start" miw={0}>
      <Stack component="article" aria-labelledby="wiki-page-title" gap="md" miw={0} w="100%" style={{ flex: "1 1 0", maxWidth: "var(--rv-reading-width)" }}>
        <PageBody data={data} view={pageView} corrections={correctionsView} marked={marked} project={project} repositories={repositories} />
        <ReadState read={corrections} quiet label="the corrections"><></></ReadState>
        <TeamLessons project={project} pageId={pageId} />
      </Stack>
      <Stack component="aside" aria-label="About this page" gap="md" miw={0} w={wide ? 280 : "100%"} style={{ flex: wide ? "0 0 280px" : undefined, ...(wide ? { position: "sticky", top: "var(--rv-space-4)", maxHeight: "calc(100vh - var(--rv-space-7))", overflow: "auto" } : {}) }}>
        <Contents view={pageView} />
        <Sources view={pageView} repositories={repositories} />
        {history !== undefined || fallbackBuild !== undefined ? <History builds={builds} /> : null}
      </Stack>
    </Flex>;
  })()}</ReadState>;
}
