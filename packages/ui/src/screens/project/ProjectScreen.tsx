import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Button, Flex, Group, Paper, Stack, Tabs, Text, ThemeIcon, Title } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { FolderGit2, GitBranch } from "lucide-react";
import { useAppHost } from "../../host.js";
import { createRealtimeClient } from "../../realtime/client.js";
import { createNoticeInvalidator } from "../../realtime/invalidate.js";
import { LIVE_REFETCH_DEBOUNCE_MS } from "../../constants.js";
import { useParams, useSearchParams, Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { AgentIdSchema, ProjectOverviewProjectSchema } from "@agentx/contracts/web";
import { useProject } from "../../api/projects.js";
import { useWikiIndex, wikiOffered } from "../../api/wiki.js";
import { SKILLS_TAB, skillsOffered, useSkills } from "../../api/skills.js";
import { ApiError } from "../../api/errors.js";
import { Money } from "../../design/Money.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { Skeleton } from "../../design/Skeleton.js";
import { PROJECT_WAITING_WORDS_MS, ProjectLoading } from "./ProjectLoading.js";
import { VisibleText } from "../../design/VisibleText.js";
import { NotFound } from "../../shell/NotFound.js";
import { SessionTile } from "../live/SessionTile.js";
import { ProjectRepeatsMetric } from "./lessons/RepeatsLine.js";
import { StartComposer } from "../session/StartComposer.js";
import { ProjectChannels } from "./ProjectChannels.js";
import { SOURCES_TAB_OFFERED } from "./sources-tab-gate.js";
// Sources is its own chunk: nothing of it loads until the tab is opened. Lessons live inside How we work as its "Learned" section (DEC 231c), so the old Lessons tab is gone
// and its address (`?tab=lessons`) opens How we work.
// G4: the rebuilt How we work views (Rules, Learned, Models by stage, History), its own chunk. They hold the live lesson and suggested-rule tools.
const HowWeWorkViews = lazy(async () => ({ default: (await import("../rules-lessons-read/LazyPages.js")).default }));
const SourcesTab = lazy(async () => ({ default: (await import("./lessons/SourcesTab.js")).SourcesTab }));
// KF-1: the marked tests and Undo. Its own chunk; the page asks for it only when the server says the list exists (the four test results are on, and the reader is a maintainer).
const KnownFailingMarks = lazy(async () => ({ default: (await import("./KnownFailingMarks.js")).KnownFailingMarks }));
// The project's setup checklist (shown until the project is set up) and Project settings, each its own chunk.
const ProjectChecklist = lazy(async () => ({ default: (await import("../setup/ProjectChecklist.js")).ProjectChecklist }));
// The Environment tab (ENV-UI PR1): each repository's saved install script. Its own chunk.
const EnvironmentTab = lazy(async () => ({ default: (await import("./environment/EnvironmentTab.js")).EnvironmentTab }));
const ProjectSettingsTab = lazy(async () => ({ default: (await import("./ProjectSettingsTab.js")).ProjectSettingsTab }));
// The project's Wiki and Skills (leads 4 W5 and L4-JA), rebuilt on the design system: their own chunk. A tab is offered only when Code serves the list (the index / skills list reads once and is kept for a minute); the pages
// load when the tab is opened. They draw their own project frame (header, project tabs, How we work pills), so the host shows nothing else of the project page while one is open.
const WikiSkillsPages = lazy(async () => ({ default: (await import("../wiki-skills-read/ReadEntry.js")).WikiSkillsReadEntry }));
import "../live/live.css";
import "./project.css";
/** How long the project page waits for its first read before it says so and asks again. */
const PROJECT_SLOW_MS = 12_000;
const tabsFor = (sources: boolean, wiki: boolean, skills: boolean): ReadonlySet<string> => new Set(["environment", "how-we-work", ...(sources ? ["sources"] : []), "settings", ...(wiki ? ["wiki"] : []), ...(skills ? ["skills"] : [])]);
export function ProjectScreen({ sourcesTabOffered = SOURCES_TAB_OFFERED }: { sourcesTabOffered?: boolean }) {
 return <MantineDesktopArea><ProjectView sourcesTabOffered={sourcesTabOffered} /></MantineDesktopArea>;
}

function ProjectView({ sourcesTabOffered }: { sourcesTabOffered: boolean }) {
 const wide = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: false });
 const host = useAppHost(), { name } = useParams(), [params, setParams] = useSearchParams(), parsed = ProjectOverviewProjectSchema.shape.name.safeParse(name), project = parsed.success ? parsed.data : undefined, read = useProject(project), query = useQueryClient();
 const ready = project !== undefined && read.data !== undefined && !read.isError;
 const [connection, setConnection] = useState("connecting");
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
 const wiki = useWikiIndex(project ?? "", ready), wikiTab = ready && wikiOffered(wiki), wikiPending = ready && wiki.isPending && params.get("tab") === "wiki";
 const skills = useSkills(project ?? "", ready), skillsTab = ready && skillsOffered(skills), skillsPending = ready && skills.isPending && params.get("tab") === "skills";
 useEffect(() => {
  if (!ready) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const invalidator = createNoticeInvalidator(query), realtime = createRealtimeClient(host, { onNotice: notice => {
   invalidator.notice(notice);
   if (notice.type === "session.updated" && timer === undefined) timer = setTimeout(() => { timer = undefined;void query.invalidateQueries({ queryKey: ["project", project, "overview"] }); }, LIVE_REFETCH_DEBOUNCE_MS);
  }, onStatus: setConnection, onReset: () => invalidator.reset() });
  realtime.start();return () => { clearTimeout(timer);realtime.stop();invalidator.stop(); };
 }, [host, project, query, ready]);
 if (project === undefined || read.error instanceof ApiError && read.error.status === 404) return <NotFound />;
 if (read.isPending) return <><ProjectLoading waitingFor={waitedFor === project && slowFor !== project} />{slowFor === project && <Text size="sm" c="dimmed" role="status" mt="md">This is taking longer than usual. Asking again.</Text>}</>;
 const newAppAvailable = read.error instanceof ApiError && read.error.code === "INVALID_RESPONSE" && read.error.message === "Rovara Cloud was updated. Reload this page to continue.";
 if (read.isError || read.data === undefined) return <section><h1 tabIndex={-1}>Project unavailable</h1><p role="alert"><VisibleText text={read.error instanceof ApiError ? read.error.message : "Couldn't load this project. Try again."} /></p><Button onClick={() => { if (newAppAvailable) host.navigate(host.currentPath());else void read.refetch(); }}>{newAppAvailable ? "Reload Rovara" : "Try again"}</Button></section>;
 // Wiki and Skills are whole pages with their own frame (the address stays ?tab=wiki / ?tab=skills, with &page= / &view= kept).
 const tab = params.get("tab");
 if (tab === "wiki" && (wikiTab || wikiPending)) return <Suspense fallback={<Skeleton label="Loading the wiki" />}><WikiSkillsPages project={project} /></Suspense>;
 if (tab === "skills" && (skillsTab || skillsPending)) return <Suspense fallback={<Skeleton label="Loading the skills" />}><WikiSkillsPages project={project} /></Suspense>;
 const data = read.data;
 // The old Setup tab is gone (its optional parts live on Settings under "Also set up"); its address opens the Environment tab, which replaces it.
 const selected = tab === "lessons" ? "how-we-work" : tab === "setup" ? "environment" : tab !== null && tabsFor(sourcesTabOffered, wikiTab || wikiPending, skillsTab || skillsPending).has(tab) ? tab : "overview";
 const budget = data.you.canViewSpend ? data.budget : undefined;
 const month = budget === undefined ? undefined : new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(budget.month + "-01T00:00:00Z"));
 const tabs = [
  ["overview", "Overview"], ["environment", "Environment"], ["how-we-work", "How we work"],
  ...(wikiTab ? [["wiki", "Wiki"]] as const : []), ...(skillsTab ? [["skills", SKILLS_TAB]] as const : []),
  ...(sourcesTabOffered ? [["sources", "Sources"]] as const : []), ["settings", "Settings"],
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
    <ProjectChannels project={project} canEdit={data.you.canEditSettings} />
   </Group>
  </Stack>
  <Tabs value={selected} onChange={value => { if (value !== null) setParams(value === "overview" ? {} : { tab: value }, { replace: true }); }} keepMounted={false}>
   <Tabs.List aria-label="Project" className="rv-project-tabs">
    {tabs.map(([value, label]) => <Tabs.Tab key={value} value={value}>{label}</Tabs.Tab>)}
   </Tabs.List>
   <Tabs.Panel value="overview" keepMounted className="rv-project-overview">
    <Flex direction={wide ? "row" : "column"} gap="lg" align="stretch">
     <Stack gap="lg" className="rv-project-overview-column" miw={0} flex={wide ? "3 1 0" : undefined}>
      {data.you.canStartWork && <div id="start-work"><StartComposer variant="compact" project={project} /></div>}
      <Paper withBorder component="section" p="lg" className="rv-project-panel">
       <Title order={2}>Your running tasks</Title>
       {connection === "reconnecting" && <p className="rv-muted" role="status">Reconnecting</p>}
       {data.running.length === 0 ? <p className="rv-muted">None of your tasks in this project are running right now.</p>
        : <div className="rv-live-list">{data.running.map(tile => <SessionTile key={tile.sessionId} tile={tile} onChanged={() => query.invalidateQueries({ queryKey: ["project", project, "overview"] })} />)}</div>}
      </Paper>
     </Stack>
     <Stack gap="lg" className="rv-project-overview-column" miw={0} flex={wide ? "2 1 0" : undefined}>
      <Suspense fallback={null}><ProjectChecklist project={project} /></Suspense>
      <Paper withBorder component="section" p="lg" className="rv-project-panel">
       <Title order={2}>Agents on this project</Title>
       <ul className="rv-project-agents">{data.agents.map((agent, index) => {
        const valid = AgentIdSchema.safeParse(agent.agentId).success;
        return <li key={valid ? agent.agentId : "unknown:" + index}>
         <div>{valid ? <Link to={"/app/agents/" + encodeURIComponent(agent.agentId)}><VisibleText text={agent.name} /></Link> : <span><VisibleText text={agent.name} /></span>}
          {agent.running > 0 && <span className="rv-muted">{agent.running} running</span>}</div>
         <p className="rv-muted"><VisibleText text={agent.description} /></p>
        </li>;
       })}</ul>
      </Paper>
      {budget !== undefined && <Paper withBorder component="section" p="lg" className="rv-project-panel rv-project-budget">
       <Title order={2} title="UTC billing month">Budget, {month}</Title>
       <p><Money usd={budget.spentUsd} />{budget.limitUsd === undefined ? " spent" : <> of <Money usd={budget.limitUsd} /></>}</p>
       {budget.mergedPullRequests === 0 ? <p className="rv-muted">No merged pull requests yet this month</p> : budget.costPerMergedPullRequestUsd === undefined ? <p className="rv-muted">Cost per merged pull request unavailable</p>
        : <p className="rv-muted"><Money usd={budget.costPerMergedPullRequestUsd} /> per merged pull request</p>}
      </Paper>}
      {data.learning !== undefined && <ProjectRepeatsMetric project={project} learning={data.learning} />}
     </Stack>
    </Flex>
    {data.knownFailing !== undefined && data.you.canEditSettings && <section className="rv-project-section"><h2>Environment</h2>
     <Suspense fallback={<Skeleton label="Loading the marked tests" />}><KnownFailingMarks project={project} /></Suspense>
    </section>}
   </Tabs.Panel>
   {wikiTab && <Tabs.Panel value="wiki">{null}</Tabs.Panel>}
   {skillsTab && <Tabs.Panel value="skills">{null}</Tabs.Panel>}
   <Tabs.Panel value="environment" pt="md"><Suspense fallback={<Skeleton label="Loading the environment" />}>
    <EnvironmentTab project={project} canEdit={data.you.canEditSettings} canStartWork={data.you.canStartWork} latestSetup={data.latestSetup} />
   </Suspense></Tabs.Panel>
   <Tabs.Panel value="how-we-work" className="rv-project-tab-panel"><Suspense fallback={<Skeleton label="Loading how this project works" />}>
    <HowWeWorkViews project={project} repository={data.project.repositories[0]} />
   </Suspense></Tabs.Panel>
   {sourcesTabOffered && <Tabs.Panel value="sources" className="rv-project-tab-panel"><Suspense fallback={<Skeleton label="Loading sources" />}>
    <SourcesTab project={project} />
   </Suspense></Tabs.Panel>}
   <Tabs.Panel value="settings" className="rv-project-tab-panel"><Suspense fallback={<Skeleton label="Loading Project settings" />}>
    <ProjectSettingsTab project={project} canEdit={data.you.canEditSettings} />
   </Suspense></Tabs.Panel>
  </Tabs>
 </section>;
}
