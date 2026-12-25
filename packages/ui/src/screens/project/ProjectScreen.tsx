import { trackFunnel } from "../../funnel.js";
import { isQueuedTile } from "../session/QueuedTask.js";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Anchor, Button, Flex, Group, Paper, Stack, Tabs, Text, ThemeIcon, Title } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { BookOpen, FolderGit2, GitBranch } from "lucide-react";
import { useEnvironment } from "../../environment.js";
import { useAppHost } from "../../host.js";
import { createRealtimeClient } from "../../realtime/client.js";
import { createNoticeInvalidator } from "../../realtime/invalidate.js";
import { LIVE_REFETCH_DEBOUNCE_MS } from "../../constants.js";
import { Navigate, NavigationType, useParams, useSearchParams, useLocation, useNavigate, useNavigationType, Link } from "react-router";
import { paths } from "../../paths.js";
import { HOW_WE_WORK_ARRIVAL } from "./use-suggested-rules-link.js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AgentIdSchema, AppMeResponseReaderSchema, ProjectOverviewProjectSchema } from "@agentx/contracts/web";
import { useProject, useProjectTaskMoney, useProjectTasks, withTaskMoney } from "../../api/projects.js";
import { useWikiIndex, wikiOffered } from "../../api/wiki.js";
import { skillsOffered, useSkills } from "../../api/skills.js";
import { ApiError } from "../../api/errors.js";
import { createApiClient } from "../../api/client.js";
import { roleWords } from "./role-words.js";
import { Money } from "../../design/Money.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { Skeleton } from "../../design/Skeleton.js";
import { PROJECT_WAITING_WORDS_MS, ProjectLoading } from "./ProjectLoading.js";
import { VisibleText } from "../../design/VisibleText.js";
import { NotFound } from "../../shell/NotFound.js";
import { CollapsibleTiles } from "./CollapsibleTiles.js";
import { ProjectRepeatsMetric } from "./lessons/RepeatsLine.js";
import { StartComposer } from "../session/StartComposer.js";
import { ProjectChannels } from "./ProjectChannels.js";
import { SOURCES_TAB_OFFERED } from "./sources-tab-gate.js";
import { resolveAddress, tabSearch, wikiAddress, type ProjectTabId } from "./project-address.js";
import { WikiSummaryRow } from "./WikiSummaryRow.js";
// Sources is its own chunk: nothing of it loads until the tab is opened. Lessons live inside How we work as its "Learned" section (DEC 231c), so the old Lessons tab is gone
// and its address (`?tab=lessons`) is rewritten to How we work > Learned (see project-address.ts, which owns every address of this page).
// G4: the rebuilt How we work views (Rules, Learned, Models by stage, History, Skills), its own chunk. They hold the live lesson and suggested-rule tools.
const SourcesTab = lazy(async () => ({ default: (await import("./lessons/SourcesTab.js")).SourcesTab }));
// KF-1: the marked tests and Undo. Its own chunk; the page asks for it only when the server says the list exists (the four test results are on, and the reader is a maintainer).
const KnownFailingMarks = lazy(async () => ({ default: (await import("./KnownFailingMarks.js")).KnownFailingMarks }));
// The project's setup checklist (shown until the project is set up) and Project settings, each its own chunk.
const ProjectChecklist = lazy(async () => ({ default: (await import("../setup/ProjectChecklist.js")).ProjectChecklist }));
// The Environment tab (ENV-UI PR1): each repository's saved install script. Its own chunk.
// One-plan 6.2: what Rovara can check here (Read, Build, Test, Run the app, CI), from Code's project profile, at the top of Setup.
const Capabilities = lazy(async () => ({ default: (await import("./capabilities/Capabilities.js")).Capabilities }));
const EnvironmentTab = lazy(async () => ({ default: (await import("./environment/EnvironmentTab.js")).EnvironmentTab }));
const ProjectSettingsTab = lazy(async () => ({ default: (await import("./ProjectSettingsTab.js")).ProjectSettingsTab }));
// The wiki is its own page (`/app/projects/<p>/wiki`, batch WIKI-CLOUD), opened from the Wiki link in this header; Setup keeps a one-row summary of it. Skills is a section of How we work.
import "../live/live.css";
import "./project.css";
/** How long the project page waits for its first read before it says so and asks again. */
const PROJECT_SLOW_MS = 12_000;
const TAB_LINES: Readonly<Record<ProjectTabId, string>> = { tasks: "Give work and follow it.", setup: "What Rovara can check here, and how to close each gap.", settings: "This project's settings, and how a task runs here." };
/** The old How we work, Lessons and Skills addresses (`?tab=how-we-work|lessons|skills`, with `view`) open their own pages now. The Home card's link (no view) opens the Lessons page, where the suggested rules are. */
function oldHowWeWorkAddress(params: URLSearchParams, name: string | undefined) {
 const tab = params.get("tab"), view = params.get("view");
 // The wiki used to live in the Setup tab (`?tab=wiki`, `?tab=setup&page=...`): it has its own page now.
 const wiki = name === undefined ? undefined : wikiAddress(params);
 if (name !== undefined && wiki !== undefined) return { to: { pathname: paths.projectWiki(name), search: wiki.search } };
 if (name === undefined || (tab !== "how-we-work" && tab !== "lessons" && tab !== "skills")) return undefined;
 const base = paths.projectHowWeWork(name);
 if (tab === "skills" || view === "skills") return { to: { pathname: base, hash: "#skills" } };
 if (view === "history" || view === "models") return { to: { pathname: base, hash: view === "history" ? "#history" : "" } };
 return { to: { pathname: paths.projectLessons(name), search: "?tab=waiting" }, state: { [HOW_WE_WORK_ARRIVAL]: true } };
}
export function ProjectScreen({ sourcesTabOffered = SOURCES_TAB_OFFERED }: { sourcesTabOffered?: boolean }) {
 const [params] = useSearchParams(), { name } = useParams(), old = oldHowWeWorkAddress(params, name);
 if (old !== undefined) return <Navigate to={old.to} replace {...(old.state === undefined ? {} : { state: old.state })} />;
 return <MantineDesktopArea><ProjectView sourcesTabOffered={sourcesTabOffered} /></MantineDesktopArea>;
}

function ProjectView({ sourcesTabOffered }: { sourcesTabOffered: boolean }) {
 const wide = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: false });
 const host = useAppHost(), { publicHelp } = useEnvironment(), { name } = useParams(), [params] = useSearchParams(), parsed = ProjectOverviewProjectSchema.shape.name.safeParse(name), project = parsed.success ? parsed.data : undefined, read = useProject(project), query = useQueryClient();
 const ready = project !== undefined && read.data !== undefined && !read.isError;
 // U1 (the front door): the page and its Give work box draw from the project's frame; the person's tasks are read after, a page at a time.
 const tasksRead = useProjectTasks(project, ready), priced = useProjectTaskMoney(project, ready && tasksRead.isSuccess);
 // The person's company role, so the header names the highest role that applies ("Company owner"), not only the project role. A read that fails leaves the project role.
 const me = useQuery({ queryKey: ["project-frame", "identity"], queryFn: () => createApiClient(host).get("/v1/app/me", AppMeResponseReaderSchema, undefined, { retry: "never" }), enabled: ready, retry: false, staleTime: 60_000 });
 const [connection, setConnection] = useState("connecting"), [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());
 const heading = useRef<HTMLHeadingElement>(null), [slowFor, setSlowFor] = useState<string>(), [waitedFor, setWaitedFor] = useState<string>();
 // After a few seconds the loading page says what it is waiting for.
 useEffect(() => {
  if (!read.isPending || project === undefined) return;
  const timer = setTimeout(() => { setWaitedFor(project); }, PROJECT_WAITING_WORDS_MS);
  return () => { clearTimeout(timer); };
 }, [read.isPending, project]);
 // A first read that never comes back left the page on "Loading the project" until the person reloaded. After a while the page says so and asks again, which is what the reload did.
 useEffect(() => {
  if (!read.isPending || project === undefined) return;
  const timer = setTimeout(() => { setSlowFor(project);
   // Query hands a read that is still in flight back as it is until it is cancelled, so the hung one is cancelled first.
   const queryKey = ["project", project, "overview"];
   void query.cancelQueries({ queryKey }).then(() => query.refetchQueries({ queryKey })); }, PROJECT_SLOW_MS);
  return () => { clearTimeout(timer); };
 }, [read.isPending, project, query]);
 useEffect(() => { if (ready) heading.current?.focus(); }, [ready, project]);
 const asked = params.get("tab"), askedView = params.get("view"), navigate = useNavigate(), location = useLocation(), navigationType = useNavigationType();
 const wiki = useWikiIndex(project ?? "", ready), wikiTab = ready && wikiOffered(wiki);
 const skills = useSkills(project ?? "", ready), skillsTab = ready && skillsOffered(skills), skillsPending = ready && skills.isPending && (asked === "skills" || asked === "how-we-work" && askedView === "skills");
 // One address scheme (project-address.ts): an old or unknown address is rewritten to the page it opens, so the address bar always says what is shown.
 const address = resolveAddress(params, location.hash, { sources: sourcesTabOffered, skills: skillsTab || skillsPending });
 useEffect(() => {
  if (!ready) return;
  if (address.search !== (params.toString() === "" ? "" : "?" + params.toString()) || address.hash !== location.hash) void navigate({ search: address.search, hash: address.hash }, { replace: true, ...(params.get("tab") === "how-we-work" && navigationType !== NavigationType.Replace ? { state: { [HOW_WE_WORK_ARRIVAL]: true } } : {}) });
 }, [ready, address.search, address.hash, params, location.hash, navigate, navigationType]);
 useEffect(() => {
  if (!ready) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const invalidator = createNoticeInvalidator(query), realtime = createRealtimeClient(host, { onNotice: notice => {
   invalidator.notice(notice);
   if (notice.type === "session.updated" && timer === undefined) timer = setTimeout(() => { timer = undefined;void query.invalidateQueries({ queryKey: ["project", project, "overview"] });void query.invalidateQueries({ queryKey: ["project", project, "tasks"] });void query.invalidateQueries({ queryKey: ["project", project, "tasks-money"] }); }, LIVE_REFETCH_DEBOUNCE_MS);
  }, onStatus: setConnection, onReset: () => invalidator.reset(), onTick: () => invalidator.tick([{ queryKey: ["project", project, "overview"], exact: true }, { queryKey: ["project", project, "tasks"], exact: true }, { queryKey: ["project", project, "tasks-money"], exact: true }]) });
  realtime.start();return () => { clearTimeout(timer);realtime.stop();invalidator.stop(); };
 }, [host, project, query, ready]);
 if (project === undefined || read.error instanceof ApiError && read.error.status === 404) return <NotFound />;
 if (read.isPending) return <><ProjectLoading waitingFor={waitedFor === project && slowFor !== project} />{slowFor === project && <Text size="sm" c="dimmed" role="status" mt="md">This is taking longer than usual. Asking again.</Text>}</>;
 const newAppAvailable = read.error instanceof ApiError && read.error.code === "INVALID_RESPONSE" && read.error.message === "Rovara Cloud was updated. Reload this page to continue.";
 if (read.isError || read.data === undefined) return <section><h1 tabIndex={-1}>Project unavailable</h1><p role="alert"><VisibleText text={read.error instanceof ApiError ? read.error.message : "Couldn't load this project. Try again."} /></p><Button onClick={() => { if (newAppAvailable) host.navigate(host.currentPath());else void read.refetch(); }}>{newAppAvailable ? "Reload Rovara" : "Try again"}</Button></section>;
 const data = read.data, selected = address.tab, role = me.isPending && ready ? undefined : roleWords(me.data?.developer.orgRole, data.you.role);
 // A task closed from its card leaves the list at once; the project's reads are asked again behind it (the card is not kept until a reload).
 const running = withTaskMoney(tasksRead.data?.pages.flatMap(page => page.running) ?? [], priced.data?.running).filter(tile => !closed.has(tile.sessionId)), latestSetup = tasksRead.data?.pages[0]?.latestSetup, tasksLoading = tasksRead.isPending, tasksFailed = tasksRead.isError && tasksRead.data === undefined;
 // A tile's action changed a task: the tiles come from the tasks read (and their cost from its priced twin), so both are asked again with the frame (U1).
 const tasksChanged = () => Promise.all([query.invalidateQueries({ queryKey: ["project", project, "overview"] }), query.invalidateQueries({ queryKey: ["project", project, "tasks"] }), query.invalidateQueries({ queryKey: ["project", project, "tasks-money"] })]);
 const closedHere = (sessionId: string) => { setClosed(old => new Set(old).add(sessionId));void query.invalidateQueries({ queryKey: ["project", project] });void query.invalidateQueries({ queryKey: ["work"] });void query.invalidateQueries({ queryKey: ["nav"] }); };
 // Tasks that wait in the person's line (Code 1.21) are listed apart from the running ones, in the order they will start.
 // "Your" only while every task listed is the viewer's own: a company or project admin who sees someone else's task reads "Tasks".
 const yoursOnly = running.every(tile => tile.owner.developerId === me.data?.developer.id);
 const waitsForPerson = (tile: { status: string }) => tile.status === "needs_person" || tile.status === "paused";
 const going = running.filter(tile => !isQueuedTile(tile) && !waitsForPerson(tile)), needsPerson = running.filter(tile => !isQueuedTile(tile) && waitsForPerson(tile)), waiting = running.filter(isQueuedTile).sort((a, b) => (a.queuePosition ?? 0) - (b.queuePosition ?? 0));
 const budget = data.you.canViewSpend ? data.budget : undefined;
 const month = budget === undefined ? undefined : new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(budget.month + "-01T00:00:00Z"));
 const tabs = [
  ["tasks", "Tasks"], ["setup", "Setup"], ["settings", "Settings"],
 ] as const;
 return <section className="rv-project rv-mantine-project">
  <Stack component="header" gap="sm" mb="lg" className="rv-project-header">
   <Group gap="md" wrap="nowrap" align="flex-start" miw={0}>
    <ThemeIcon size={46} radius="md" variant="light"><FolderGit2 size={22} strokeWidth={1.7} aria-hidden="true" /></ThemeIcon>
    <div className="rv-project-heading">
     <Title order={1} tabIndex={-1} ref={heading}><VisibleText text={data.project.name} /></Title>
     {data.project.description !== undefined && <p className="rv-muted"><VisibleText text={data.project.description} /></p>}
    </div>
   </Group>
   <Group gap="md" className="rv-project-facts">
    {data.project.repositories.map(repository => <span key={repository.fullName} className="rv-project-repo">
     <GitBranch size={14} aria-hidden="true" /><VisibleText text={repository.fullName} />
     <span className="rv-muted">(<VisibleText text={repository.defaultBranch} />)</span>
    </span>)}
    {wikiTab && <Anchor component={Link} to={paths.projectWiki(project)} c="var(--rv-text)" underline="always" data-testid="project-wiki-link" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><BookOpen size={14} aria-hidden="true" />Wiki</Anchor>}
    <ProjectChannels project={project} canEdit={data.you.canEditSettings} />
    {/* The role waits for who you are: showing the project role first and the company role a moment later was the flicker (Batch 1205G, gap 20). */}
    {role !== undefined && <Text span data-testid="project-role">You: {role}</Text>}
   </Group>
  </Stack>
  <Tabs value={selected} onChange={value => { if (value !== null) void navigate({ search: tabSearch(value as ProjectTabId) }, { replace: true }); }} keepMounted={false}>
   <Tabs.List aria-label="Project" className="rv-project-tabs">
    {tabs.map(([value, label]) => <Tabs.Tab key={value} value={value}>{label}</Tabs.Tab>)}
   </Tabs.List>
   <Text size="sm" c="dimmed" mt="xs" mb="md" data-testid="project-tab-line">{TAB_LINES[selected]}</Text>
   <Tabs.Panel value="tasks" keepMounted className="rv-project-overview">
    <Flex direction={wide ? "row" : "column"} gap="lg" align="stretch">
     <Stack gap="lg" className="rv-project-overview-column" miw={0} flex={wide ? "3 1 0" : undefined}>
      {data.you.canStartWork && <div id="start-work"><StartComposer variant="compact" project={project} /></div>}
      <Paper withBorder component="section" p="lg" className="rv-project-panel">
       <Title order={2}>{yoursOnly ? "Your tasks" : "Tasks"}</Title>
       {connection === "reconnecting" && <p className="rv-muted" role="status">Reconnecting</p>}
       {tasksLoading ? <Skeleton label="Loading your tasks" /> : tasksFailed ? <div role="alert" data-testid="project-tasks-error"><Text size="sm" mb="xs">Couldn't load the tasks in this project.</Text><Button variant="default" size="xs" onClick={() => { void tasksRead.refetch(); }}>Try again</Button></div> : running.length === 0 ? <p className="rv-muted">{yoursOnly ? "None of your tasks in this project are running right now." : "No tasks in this project are running right now."}</p> : <>
        {going.length > 0 && <section aria-label="Running" data-testid="tasks-running"><Title order={3} size="h5" mt="sm" mb="xs">Running</Title><CollapsibleTiles tiles={going} onClosed={closedHere} onChanged={tasksChanged} /></section>}
        {needsPerson.length > 0 && <section aria-label="Needs you" data-testid="tasks-needs-person"><Title order={3} size="h5" mt="sm" mb="xs">Needs you</Title><CollapsibleTiles tiles={needsPerson} onClosed={closedHere} onChanged={tasksChanged} /></section>}
        {waiting.length > 0 && <section aria-label="Waiting to start" data-testid="tasks-waiting"><Title order={3} size="h5" mt="sm" mb="xs">Waiting to start</Title><CollapsibleTiles tiles={waiting} onClosed={closedHere} onChanged={tasksChanged} /></section>}
       </>}
       {tasksRead.hasNextPage && <Button variant="default" size="xs" mt="sm" loading={tasksRead.isFetchingNextPage} data-testid="project-tasks-more" onClick={() => { void tasksRead.fetchNextPage(); }}>Show more tasks</Button>}
      </Paper>
     </Stack>
     <Stack gap="lg" className="rv-project-overview-column" miw={0} flex={wide ? "2 1 0" : undefined}>
      <Suspense fallback={null}><ProjectChecklist project={project} canStartWork={data.you.canStartWork} hasOpenTask={running.length > 0 || tasksLoading} /></Suspense>
      {data.agents.length > 0 && <Paper withBorder component="section" p="lg" className="rv-project-panel">
       <Title order={2}>Agents on this project</Title>
       <ul className="rv-project-agents">{data.agents.map((agent, index) => {
        const valid = AgentIdSchema.safeParse(agent.agentId).success;
        return <li key={valid ? agent.agentId : "unknown:" + index}>
         <div>{valid ? <Link to={"/app/agents/" + encodeURIComponent(agent.agentId)}><VisibleText text={agent.name} /></Link> : <span><VisibleText text={agent.name} /></span>}
          {agent.running > 0 && <span className="rv-muted">{agent.running} running</span>}</div>
         <p className="rv-muted"><VisibleText text={agent.description} /></p>
        </li>;
       })}</ul>
      </Paper>}
      {budget !== undefined && <Paper withBorder component="section" p="lg" className="rv-project-panel rv-project-budget">
       <Title order={2} title="UTC billing month">Budget, {month}</Title>
       <p><Money usd={budget.spentUsd} />{budget.limitUsd === undefined ? " spent" : <> of <Money usd={budget.limitUsd} /></>}</p>
       {budget.mergedPullRequests === 0 ? <p className="rv-muted">No merged pull requests yet this month</p> : budget.costPerMergedPullRequestUsd === undefined ? <p className="rv-muted">Cost per merged pull request unavailable</p>
        : <p className="rv-muted"><Money usd={budget.costPerMergedPullRequestUsd} /> per merged pull request</p>}
      </Paper>}
      {data.learning !== undefined && <ProjectRepeatsMetric project={project} learning={data.learning} />}
     </Stack>
    </Flex>
    {data.knownFailing !== undefined && data.you.canEditSettings && <section className="rv-project-section"><h2>Known failing tests</h2>
     <Suspense fallback={<Skeleton label="Loading the marked tests" />}><KnownFailingMarks project={project} /></Suspense>
    </section>}
   </Tabs.Panel>
   {/* Setup (one-plan C.3): the capabilities first, then each repository's setup, then the wiki and sources it folds in. */}
   <Tabs.Panel value="setup" pt="md"><Stack gap="xl">
    {publicHelp && <Text size="sm">You can draft a task while setup runs. <Anchor c="var(--rv-text)" underline="always" href="/docs/quickstart#setup" target="_blank" rel="noopener noreferrer" onClick={() => trackFunnel("support_opened")}>Get help with setup</Anchor></Text>}
    <Suspense fallback={<Skeleton label="Loading what Rovara can check" />}><Capabilities project={project} canEdit={data.you.canEditSettings} /></Suspense>
    <Suspense fallback={<Skeleton label="Loading the setup" />}>
     <EnvironmentTab project={project} canEdit={data.you.canEditSettings} canStartWork={data.you.canStartWork} latestSetup={latestSetup} />
    </Suspense>
    {wikiTab && <WikiSummaryRow project={project} index={wiki.data} />}
    {sourcesTabOffered && <section aria-labelledby="project-sources" className="rv-project-tab-panel"><Title order={2} id="project-sources" size="h4" mb="sm">Sources</Title><Suspense fallback={<Skeleton label="Loading sources" />}><SourcesTab project={project} /></Suspense></section>}
   </Stack></Tabs.Panel>
   {/* Settings (one-plan C.3): the project's settings, then How we work (the rules and checks of each step), which folded in here. */}
   <Tabs.Panel value="settings" className="rv-project-tab-panel"><Stack gap="xl">
    <Suspense fallback={<Skeleton label="Loading Project settings" />}>
     <ProjectSettingsTab project={project} canEdit={data.you.canEditSettings} repositories={data.project.repositories} />
    </Suspense>
    <section aria-labelledby="project-how-we-work" data-testid="how-we-work-link"><Title order={2} id="project-how-we-work" size="h4" mb="sm">How we work</Title>
     <Text size="sm" c="dimmed" mb="xs">The rules Rovara follows, the checks that prove the work, the lessons it learned here and its skills.</Text>
     <Link to={paths.projectHowWeWork(project)}>Open How we work</Link></section>
   </Stack></Tabs.Panel>
  </Tabs>
 </section>;
}
