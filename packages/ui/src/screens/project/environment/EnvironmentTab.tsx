// The project's Environment tab (ENV-UI, replaces the Setup tab): a sentence, then one row per repository with its status, and each saved install script one press away. Admins can start Get ready, which runs on this tab:
// to-dos, each repository's draft in Code's words, and Save. Everything Code says about a repository is shown as Code wrote it. It draws only what Code serves: no builds yet. Mantine only.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Alert, Button, Drawer, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import { scanAbsent, useEnvironment, useEnvironmentRun, useRunControls } from "../../../api/environment.js";
import { ApiError } from "../../../api/errors.js";
import { isAccessEnded, servedReadState } from "../../../api/served-read.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { NotFound } from "../../../shell/NotFound.js";
import { useHostAsks } from "../../../api/setup-agent.js";
import { GetReady } from "./GetReady.js";
import { HostAsks } from "./HostAsks.js";
import { InstallEditor, type Proposal } from "./InstallEditor.js";
import { RepoTable } from "./RepoTable.js";
import { RUN_BUDGET_CENTS, serves2, type ProjectOverviewReaderSchema } from "@agentx/contracts/web";
import type { z } from "zod";
import { LATEST_SETUP, RUN, WORDS, headline, resultHeadline } from "./environment-text.js";

const clock = (at: number) => new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(at));
export function EnvironmentTab({ project, canEdit, canStartWork, latestSetup }: { project: string; canEdit: boolean; canStartWork: boolean; /** How the setup ended on the person's newest task here (the project overview's `latestSetup`). */ latestSetup?: z.infer<typeof ProjectOverviewReaderSchema>["latestSetup"] }) {
 const read = useEnvironment(project), run = useEnvironmentRun(project), controls = useRunControls(project), query = useQueryClient();
 // The addresses a run asked for (the journal's hostAsks): each is shown in place with Allow / Don't allow, first on the tab, so the inbox card's "Open the setup" lands on it.
 const hostAsks = useHostAsks(project, run.data?.status === "running");
 const [open, setOpen] = useState<{ repo: string; proposal?: Proposal }>(), [saved, setSaved] = useState<string>(), [reviewed, setReviewed] = useState<ReadonlySet<string>>(new Set());
 const { data, staleSince } = servedReadState(read);
 // When a run ends, the repositories' read is fetched again: what a repository waits for (a package token) is derived from the run's rows.
 // A second press before the first answers is the same press (a mutation reads as pending only after a render).
 const pressed = useRef(false), wasRunning = useRef(false), runStatus = run.data?.status;
 useEffect(() => { if (wasRunning.current && runStatus !== "running") void read.refetch(); wasRunning.current = runStatus === "running"; }, [runStatus, read]);
 if (read.isPending) return <Skeleton label={WORDS.loading} />;
 if (data === undefined) {
  if (read.isError && isAccessEnded(read.error)) return <NotFound />;
  return <Alert color="red" role="alert" data-testid="environment-failed"><Group justify="space-between"><Text size="sm">{WORDS.readFailed}</Text><Button size="xs" variant="default" onClick={() => { void read.refetch(); }}>{WORDS.retry}</Button></Group></Alert>;
 }
 const stale = staleSince !== undefined, saves = data.repos.filter(repo => repo.state === "set_up").length, repo = data.repos.find(one => one.repo === open?.repo);
 const reread = () => { void query.invalidateQueries({ queryKey: ["project", project, "overview"] });void read.refetch(); };
 // A Code that does not serve the run (an older one) shows nothing of it; any other failure of the run's read is not guessed at.
 const runServed = !(run.isError && scanAbsent(run.error)), runView = run.data, running = runView?.status === "running", runReady = run.isSuccess || runView !== undefined;
 // The last press was a Continue (it carried continueOf): its answer is said even when nothing was kept, and its refusal is drawn beside the Continue button.
 const continued = controls.start.variables?.continueOf !== undefined, tryingRepo = controls.start.variables?.repos?.[0];
 // One headline from the run's result; Code's own sentence (what the counts mean for tasks) sits under it once. One main button: Get ready only while no run has been read; after a run the Continue, Try again, Save or token button leads.
 const codeHeadline = runView !== undefined ? runView.report?.headline || runView.summary?.headline || "" : "";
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
      <Text data-testid="environment-headline">{runView === undefined || !runServed ? headline(saves, data.repos.length) : resultHeadline(runView, saves, data.repos.length) ?? headline(saves, data.repos.length)}</Text>
      {codeHeadline !== "" && <Text size="sm" c="dimmed" data-testid="run-headline"><VisibleText text={codeHeadline} /></Text>}
      <Text size="sm" c="dimmed">{WORDS.sub}</Text>
      {latestSetup !== undefined && <Text size="sm" {...(latestSetup.failure === undefined ? { c: "dimmed" } : { role: "status", "data-failed": "" })} data-testid="environment-latest-setup">
       <VisibleText text={latestSetup.failure === undefined ? LATEST_SETUP.ok(latestSetup.title) : LATEST_SETUP.failed(latestSetup.title, latestSetup.failure)} /> <Link to={"/s/" + latestSetup.sessionId}>{LATEST_SETUP.open}</Link>
      </Text>}
     </Stack>
     <Stack gap={4} align="flex-end">
     <Group gap="sm">
      {canEdit && runServed && runReady && <Button variant={leadsHere ? "filled" : "default"} loading={controls.start.isPending} disabled={stale || running || data.repos.length === 0} onClick={() => { controls.start.mutate(); }} data-testid="environment-get-ready">{controls.start.isPending ? RUN.starting : saves > 0 ? RUN.again : RUN.start}</Button>}
      {canStartWork && <Button component={Link} to={`/app/projects/${encodeURIComponent(project)}#start-work`} variant="default" data-testid="environment-start">{WORDS.startTask}</Button>}
     </Group>
     {canEdit && runServed && runReady && !running && !continueBelow && <Text size="xs" c="dimmed" data-testid="environment-ai-cost">{RUN.costLine(RUN_BUDGET_CENTS.run)}</Text>}
     </Stack>
    </Group>
    {controls.start.isError && !continued && <Alert color="red" role="alert" data-testid="environment-start-failed"><Text size="sm"><VisibleText text={controls.start.error instanceof ApiError ? controls.start.error.message : RUN.startFailed} /></Text></Alert>}
    {controls.start.isSuccess && continued && <Text size="sm" role="status" data-testid="environment-continued">{RUN.continued(controls.start.data.repos?.length ?? 0, controls.start.data.carried?.length ?? 0)}</Text>}
    {runServed && canEdit === false && running && <Text size="sm" c="dimmed">{RUN.status["running"]}</Text>}
    {stale && <Text size="sm" c="dimmed" role="status" data-testid="environment-stale">{WORDS.reconnecting(clock(staleSince))}</Text>}
    {saved !== undefined && <Text size="sm" role="status" data-testid="environment-saved">{saved}</Text>}
    <RepoTable repos={data.repos} canEdit={canEdit} disabled={stale} onOpen={name => { setSaved(undefined);setOpen({ repo: name }); }} />
   </Stack>
  </Paper>
  {runServed && runView !== undefined && runView.status !== "none" && <GetReady key={runView.taskId ?? runView.sessionId ?? "run"} project={project} canEdit={canEdit} askedHosts={new Set((hostAsks.data?.hostAsks ?? []).filter(ask => ask.status === "open" || ask.status === "approved").map(ask => ask.host))} view={runView} env={data} disabled={stale} reviewed={reviewed} reconnectingAt={run.isError && running ? clock(run.dataUpdatedAt) : undefined} onChanged={reread} continuing={controls.start.isPending} continuingRepo={tryingRepo} continueError={tryingRepo === undefined ? startError : undefined} tryAgainError={tryingRepo === undefined ? undefined : startError} onContinue={more => { if (pressed.current) return; pressed.current = true; controls.start.mutate(more, { onSettled: () => { pressed.current = false; } }); }}
   onReview={(name, proposal) => { setSaved(undefined);setOpen({ repo: name, proposal }); }} />}
  <Drawer opened={repo !== undefined} onClose={() => { setOpen(undefined); }} position="right" size="lg" closeButtonProps={{ "aria-label": WORDS.cancel }} title={repo === undefined ? "" : WORDS.drawerTitle(repo.repo)}>
   {repo !== undefined && <InstallEditor key={`${repo.repo}:${open?.proposal === undefined ? "own" : "run"}`} project={project} repo={repo} canEdit={canEdit} disabled={stale} proposal={open?.proposal}
    onSaved={revision => { setSaved(WORDS.saved(repo.repo, revision));setReviewed(new Set([...reviewed, repo.repo]));setOpen(undefined); }} onChanged={reread} />}
  </Drawer>
 </Stack>;
}
