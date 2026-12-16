// The project's Environment tab (ENV-UI, replaces the Setup tab): a sentence, then one row per repository with its status, and each saved install script one press away. Admins can start Get ready, which runs on this tab:
// to-dos, each repository's draft in Code's words, and Save. Everything Code says about a repository is shown as Code wrote it. It draws only what Code serves: no builds yet. Mantine only.
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Alert, Button, Drawer, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { scanAbsent, useEnvironment, useEnvironmentRun, useRunControls, useRunJournal } from "../../../api/environment.js";
import { projectSecretsKey, useProjectSecretsApi } from "../../../api/project-secrets.js";
import { ApiError } from "../../../api/errors.js";
import { isAccessEnded, servedReadState } from "../../../api/served-read.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { NotFound } from "../../../shell/NotFound.js";
import { useHostAsks } from "../../../api/setup-agent.js";
import { GetReady, proposalOf, reviewable, unsavedDrafts } from "./GetReady.js";
import { HostAsks } from "./HostAsks.js";
import { InstallEditor, type Proposal } from "./InstallEditor.js";
import { RepoTable } from "./RepoTable.js";
import { ProjectSecrets } from "./ProjectSecrets.js";
import { FakeDocs } from "./FakeDocs.js";
import { LocalAwsLine } from "./LocalAwsLine.js";
import { setupNeeds } from "./setup-output.js";
import { SetupNeeds, needsAttention } from "./SetupNeeds.js";
import { PROJECT_SECRET_NAME, serves2, type ProjectOverviewReaderSchema } from "@agentx/contracts/web";
import type { z } from "zod";
import { LATEST_SETUP, RUN, WORDS, getReadyClearsLatestSetup, getReadyPendingLine, headline, resultHeadline } from "./environment-text.js";

const clock = (at: number) => new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(at));
export function EnvironmentTab({ project, canEdit, canStartWork, latestSetup }: { project: string; canEdit: boolean; canStartWork: boolean; /** How the setup ended on the person's newest task here (the project overview's `latestSetup`). */ latestSetup?: z.infer<typeof ProjectOverviewReaderSchema>["latestSetup"] }) {
 const read = useEnvironment(project), run = useEnvironmentRun(project), controls = useRunControls(project), query = useQueryClient();
 // The addresses a run asked for (the journal's hostAsks): each is shown in place with Allow / Don't allow, first on the tab, so the inbox card's "Open the setup" lands on it.
 const hostAsks = useHostAsks(project, run.data?.status === "running");
 const secretsApi = useProjectSecretsApi(), secrets = useQuery({ queryKey: projectSecretsKey(project), queryFn: () => secretsApi.read(project), retry: false });
 // A banner's "Add it" opens the form with that name: a new ask (its count) makes a fresh form, so a second press after Cancel opens it again.
 // A task page's "Add NAME" button arrives as `?tab=environment&secret=NAME`: the same form, opened with that name filled in (only a well-formed name).
 const [params] = useSearchParams(), linked = params.get("secret"), [askSecret, setAskSecret] = useState<{ name: string; n: number } | undefined>(() => linked !== null && PROJECT_SECRET_NAME.test(linked) ? { name: linked, n: 1 } : undefined), [terminalOpen, setTerminalOpen] = useState(false), askFor = (name: string) => { setAskSecret(old => ({ name, n: (old?.n ?? 0) + 1 })); };
 const [open, setOpen] = useState<{ repo: string; proposal?: Proposal }>(), [saved, setSaved] = useState<string>(), [reviewed, setReviewed] = useState<ReadonlyMap<string, number>>(new Map());
 const { data, staleSince } = servedReadState(read);
 // When a run ends, the repositories' read is fetched again: what a repository waits for (a package token) is derived from the run's rows.
 // A second press before the first answers is the same press (a mutation reads as pending only after a render).
 const pressed = useRef(false), wasRunning = useRef(false), runStatus = run.data?.status;
 useEffect(() => { if (wasRunning.current && runStatus !== "running") void read.refetch(); wasRunning.current = runStatus === "running"; }, [runStatus, read]);
 // Code says the project's Get ready start is still to be made: when that is no longer said (the one-minute pass started it), the run is read again so the page shows it going.
 const pendingState = read.data?.getReady?.state, wasWaiting = useRef(false);
 useEffect(() => { if (wasWaiting.current && pendingState !== "waiting") void run.refetch(); wasWaiting.current = pendingState === "waiting"; }, [pendingState, run]);
 // A Code that does not serve the run (an older one) shows nothing of it; any other failure of the run's read is not guessed at.
 const runServed = !(run.isError && scanAbsent(run.error)), runView = run.data, running = runView?.status === "running", runReady = run.isSuccess || runView !== undefined;
 // The run's commands are read once here (the terminal and the setup banner share it): while a run goes only when the terminal is open, once it has ended always, so what its output says is needed can be named.
 const journal = useRunJournal(project, runServed && runView !== undefined && runView.status !== "none" && (!running || terminalOpen), running);
 if (read.isPending) return <Skeleton label={WORDS.loading} />;
 if (data === undefined) {
  if (read.isError && isAccessEnded(read.error)) return <NotFound />;
  return <Alert color="red" role="alert" data-testid="environment-failed"><Group justify="space-between"><Text size="sm">{WORDS.readFailed}</Text><Button size="xs" variant="default" onClick={() => { void read.refetch(); }}>{WORDS.retry}</Button></Group></Alert>;
 }
 // A failed setup of a task that began before a clean Get ready is old news: the banner is dropped, never shown beside "Ready", when that run passed on the SAVED lines. When it passed on lines nobody has saved,
 // new tasks still use the saved ones, so the failure banner gives way to one plain hint to save them (Code does not serve which lines a run installed: the run's draft, compared with the saved revision now, is the signal).
 const supersedes = latestSetup !== undefined && latestSetup.failure !== undefined && getReadyClearsLatestSetup(runView, latestSetup.at);
 const unsaved = supersedes && runView !== undefined ? unsavedDrafts(runView, data) : [], latest = supersedes ? undefined : latestSetup;
 const stale = staleSince !== undefined, saves = data.repos.filter(repo => repo.state === "set_up").length, repo = data.repos.find(one => one.repo === open?.repo);
 // The latest setup result rides the project's tasks read (U1), not the frame: both are asked again.
 const reread = () => { void query.invalidateQueries({ queryKey: ["project", project, "overview"] });void query.invalidateQueries({ queryKey: ["project", project, "tasks"] });void read.refetch(); };
 // What the output says is needed, without the secrets already saved.
 const haveSecrets = new Set((secrets.data?.secrets ?? []).filter(one => one.state === "set").map(one => one.name));
 const asked = runView === undefined || runView.status === "none" || running ? undefined : setupNeeds(runView, journal.data), needs = asked === undefined ? undefined : { secrets: asked.secrets.filter(name => !haveSecrets.has(name)), service: asked.service };
 // The last press was a Continue (it carried continueOf): its answer is said even when nothing was kept, and its refusal is drawn beside the Continue button.
 // The setup output names something to do or know first (a secret to add, a service): that is the page's one status and one next action, and nothing else on the tab says it again.
 const needsFirst = needs !== undefined && needsAttention(needs);
 // "Add install script" is the next step only while nothing else is waiting: not for a secret or service, not while a run goes, not for a repository whose draft waits to be saved or whose run needs a person.
 const addIsNext = (name: string) => {
  if (needsFirst || running) return false;
  const row = runView?.repos.find(one => one.repo === name);
  return row === undefined || !(reviewable(row, data.repos.find(one => one.repo === name)) || row.readiness.key === "needs_you");
 };
 // Batch C, C5: Code says this project's Get ready was left to start by itself ("waiting") or could not be started ("not_started"); the Get ready button below is the action. Not said while a run goes or a press is being sent.
 const pendingLine = running || controls.start.isPending ? undefined : getReadyPendingLine(data.getReady);
 const continued = controls.start.variables?.continueOf !== undefined, tryingRepo = controls.start.variables?.repos?.[0];
 // One headline from the run's result; Code's own sentence (what the counts mean for tasks) sits under it once. One main button: Get ready only while no run has been read; after a run the Continue, Try again, Save or token button leads.
 const leadsHere = runView === undefined || runView.status === "none";
 const continueBelow = runView !== undefined && serves2(runView) && runView.continue?.available === true && runView.taskId !== undefined && !running;
 const startError = controls.start.isError && continued ? (controls.start.error instanceof ApiError ? controls.start.error.message : RUN.startFailed) : undefined;
 return <Stack gap="lg">
  <HostAsks project={project} read={hostAsks} view={run.data} canEdit={canEdit} continuing={controls.start.isPending} continuingRepo={tryingRepo}
   onContinue={more => { if (pressed.current) return; pressed.current = true; controls.start.mutate(more, { onSettled: () => { pressed.current = false; } }); }} />
  <Paper withBorder component="section" p="lg" data-testid="environment-tab" aria-label={WORDS.title}>
   <Stack gap="md">
    <Group justify="space-between" align="flex-start" wrap="wrap">
     <Stack gap={4}>
      <Title order={2}>{WORDS.title}</Title>
      <Text data-testid="environment-headline">{runView === undefined || !runServed ? headline(saves, data.repos.length) : resultHeadline(runView, saves, data.repos.length, needs, canEdit) ?? headline(saves, data.repos.length)}</Text>
      {needsFirst && <SetupNeeds needs={needs} canEdit={canEdit} onAddSecret={askFor} />}
      {pendingLine !== undefined && <Text size="sm" role="status" data-testid="environment-get-ready-pending" data-state={data.getReady?.state}><VisibleText text={pendingLine} /></Text>}
      <Text size="sm" c="dimmed">{WORDS.sub}</Text>
      {unsaved.length > 0 && <Group gap="sm" data-testid="environment-latest-setup-draft">
       <Text size="sm" role="status">{canEdit ? LATEST_SETUP.draftPassed : LATEST_SETUP.draftPassedMember}</Text>
       {canEdit && <Button size="xs" variant="default" disabled={stale} onClick={() => { setSaved(undefined); const first = unsaved[0]!, proposal = proposalOf(first); setOpen(proposal === undefined ? { repo: first.repo } : { repo: first.repo, proposal }); }}>{LATEST_SETUP.review}</Button>}
      </Group>}
      {latest !== undefined && <Text size="sm" {...(latest.failure === undefined ? { c: "dimmed" } : { role: "status", "data-failed": "" })} data-testid="environment-latest-setup">
       <VisibleText text={latest.failure === undefined ? LATEST_SETUP.ok(latest.title) : LATEST_SETUP.failed(latest.title, latest.failure)} /> <Link to={"/s/" + latest.sessionId}>{LATEST_SETUP.open}</Link>
      </Text>}
     </Stack>
     <Stack gap={4} align="flex-end">
     <Group gap="sm">
      {canEdit && runServed && runReady && <Button variant={leadsHere ? "filled" : "default"} loading={controls.start.isPending} disabled={stale || running || data.repos.length === 0} onClick={() => { controls.start.mutate(); }} data-testid="environment-get-ready">{controls.start.isPending ? RUN.starting : RUN.start}</Button>}
      {canStartWork && <Button component={Link} to={`/app/projects/${encodeURIComponent(project)}#start-work`} variant={needsFirst && needs?.secrets.length === 0 ? "filled" : "default"} data-testid="environment-start">{WORDS.startTask}</Button>}
     </Group>
     {canEdit && runServed && runReady && !running && !continueBelow && <Text size="xs" c="dimmed" data-testid="environment-ai-cost">{RUN.costLine()}</Text>}
     </Stack>
    </Group>
    {controls.start.isError && !continued && <Alert color="red" role="alert" data-testid="environment-start-failed"><Text size="sm"><VisibleText text={controls.start.error instanceof ApiError ? controls.start.error.message : RUN.startFailed} /></Text></Alert>}
    {controls.start.isSuccess && continued && <Text size="sm" role="status" data-testid="environment-continued">{RUN.continued(controls.start.data.repos?.length ?? 0, controls.start.data.carried?.length ?? 0)}</Text>}
    {runServed && canEdit === false && running && <Text size="sm" c="dimmed">{RUN.status["running"]}</Text>}
    {stale && <Text size="sm" c="dimmed" role="status" data-testid="environment-stale">{WORDS.reconnecting(clock(staleSince))}</Text>}
    {saved !== undefined && <Text size="sm" role="status" data-testid="environment-saved">{saved}</Text>}
    <RepoTable repos={data.repos} canEdit={canEdit} disabled={stale} addIsNext={addIsNext} onOpen={name => { setSaved(undefined);setOpen({ repo: name }); }} />
    <LocalAwsLine project={project} />
   </Stack>
  </Paper>
  {runServed && runView !== undefined && runView.status !== "none" && <GetReady key={runView.taskId ?? runView.sessionId ?? "run"} project={project} canEdit={canEdit} journal={journal} terminalOpen={terminalOpen} onTerminalOpen={setTerminalOpen} needs={needs ?? { secrets: [], service: false }} askedHosts={new Set((hostAsks.data?.hostAsks ?? []).filter(ask => ask.status === "open" || ask.status === "approved").map(ask => ask.host))} view={runView} env={data} disabled={stale} reviewed={reviewed} reconnectingAt={run.isError && running ? clock(run.dataUpdatedAt) : undefined} onChanged={reread} continuing={controls.start.isPending} continuingRepo={tryingRepo} continueError={tryingRepo === undefined ? startError : undefined} tryAgainError={tryingRepo === undefined ? undefined : startError} onContinue={more => { if (pressed.current) return; pressed.current = true; controls.start.mutate(more, { onSettled: () => { pressed.current = false; } }); }}
   onReview={(name, proposal) => { setSaved(undefined);setOpen({ repo: name, proposal }); }} />}
  <div id="project-secrets"><ProjectSecrets key={askSecret?.n ?? 0} project={project} prefill={askSecret?.name} /></div>
  <FakeDocs project={project} />
  <Drawer opened={repo !== undefined} onClose={() => { setOpen(undefined); }} position="right" size="lg" closeButtonProps={{ "aria-label": WORDS.cancel }} title={repo === undefined ? "" : WORDS.drawerTitle(repo.repo)}>
   {repo !== undefined && <InstallEditor key={`${repo.repo}:${open?.proposal === undefined ? "own" : "run"}`} project={project} repo={repo} canEdit={canEdit} disabled={stale} proposal={open?.proposal}
    onSaved={revision => { setSaved(WORDS.saved(repo.repo, revision));setReviewed(new Map([...reviewed, [repo.repo, revision]]));setOpen(undefined); }} onChanged={reread} />}
  </Drawer>
 </Stack>;
}
