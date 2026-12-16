// The Get ready run on the Environment tab (ENV-UI PR2): what Rovara is doing (to-dos), where each repository stands in Code's words, what it proposes (lines and checks, each with where it came from), what only a person can
// give, the commands it ran (read only) and the Save bar. Nothing here is saved until a person who may save presses Save: one PUT per repository over the revision they have now. The one-press bar never saves over a setup
// the person has not seen (one saved after the run began, one just reviewed or saved here, one a refusal said is newer): those are offered through Review only. Mantine only.
import { useState } from "react";
import { Alert, Anchor, Button, Group, List, Paper, Stack, Text, Title } from "@mantine/core";
import { environmentSaveFromDraft, serves2, type EnvironmentRepoView, type EnvironmentView, type RunQueued, type RunRepoView, type RunView } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { saveOutcomeUnknown, useRunControls, useSaveEnvironment, type StartMore, type useRunJournal } from "../../../api/environment.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { ReadinessBadge } from "./ReadinessBadge.js";
import type { Proposal } from "./InstallEditor.js";
import { ContinueBar, MessageBox, ReportBlock } from "./RunExtras.js";
import { RUN, RUN_TONE, WORDS, savedByWords, sourceWords, todoState, waitingFor, codeWords } from "./environment-text.js";
import { PackageTokenAsk } from "./PackageTokenAsk.js";
import { needsAttention } from "./SetupNeeds.js";
import type { SetupNeedsRead } from "./setup-output.js";
import { MachineStartNote } from "../../task-view/MachineStartNote.js";

const OK_KEYS = ["ready", "works_with_limits"];
const writable = (env: EnvironmentRepoView | undefined) => env !== undefined && (env.state === "set_up" || env.state === "not_set_up");
/** The saved revision holds exactly the draft's lines and checks: nothing left to save. */
export function alreadySaved(repo: RunRepoView, env: EnvironmentRepoView | undefined): boolean {
 const draft = repo.draft, current = env?.current;
 if (draft === undefined || current === undefined) return false;
 const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((value, index) => value === b[index]);
 return same(draft.install.map(line => line.text), current.install.map(line => line.text)) && same(draft.checks.map(check => `${check.id}\n${check.text}`), current.checks.map(check => `${check.id}\n${check.text}`));
}
/** The saved revision the row was made against: Code's `baseRevision` (absent: nothing was saved, 0). Undefined for a Code that does not serve it (an older one), where the page keeps comparing times. */
export const baseOf = (view: RunView, repo: RunRepoView): number | undefined => serves2(view) ? repo.baseRevision ?? 0 : undefined;
/** The saved revision is not the one the draft was made against, so it is not saved over in one press. With Code's base that is exact (the revision moved); without it, the revision was written after this run began. */
export function savedSinceRun(env: EnvironmentRepoView | undefined, startedAt: string | undefined, base?: number): boolean {
 if (base !== undefined) return (env?.current?.revision ?? 0) !== base;
 const saved = Date.parse(env?.current?.savedAt ?? ""), started = Date.parse(startedAt ?? "");
 return Number.isFinite(saved) && Number.isFinite(started) && saved > started;
}
/** A draft the run proposes and a person may review (it proposes something, Rovara did not fail or stop at it, and the repository is one the save can write). */
export function reviewable(repo: RunRepoView, env: EnvironmentRepoView | undefined): boolean {
 const draft = repo.draft;
 return draft !== undefined && (draft.install.length > 0 || draft.checks.length > 0) && OK_KEYS.includes(repo.readiness.key) && writable(env) && !alreadySaved(repo, env);
}
/**
 * The repositories whose Get ready lines are NOT the saved lines (a draft that proposes something and differs from the saved revision, in a repository the save can write): a clean run passed on those lines, but new tasks still use the saved ones.
 * Compared at render time against the saved revision the page holds now, so saving (here or elsewhere) empties it. A run that proposed nothing to save changed nothing, so it is not in the list. Code does not serve which lines a run installed, so the draft is the run's lines.
 */
export function unsavedDrafts(view: RunView, env: EnvironmentView): RunRepoView[] {
 return view.repos.filter(repo => reviewable(repo, env.repos.find(one => one.repo === repo.repo)));
}
/** A draft the one-press bar may save: reviewable, whole (no member was dropped), made against the setup that is saved now, and not already handled here. */
export function savable(repo: RunRepoView, env: EnvironmentRepoView | undefined, startedAt: string | undefined, handled: boolean, base?: number): boolean {
 return reviewable(repo, env) && repo.draft?.damaged !== true && !savedSinceRun(env, startedAt, base) && !handled;
}
export function proposalOf(repo: RunRepoView): Proposal | undefined {
 const draft = repo.draft;
 return draft === undefined ? undefined : { repo: repo.repo, state: "read", install: draft.install, checks: draft.checks, notes: repo.notes, ...(draft.noAutomatedTests === undefined ? {} : { noAutomatedTests: draft.noAutomatedTests }) };
}
/** The task page of a task that holds one of the person's places: Code's session id, or else the task's own address (both open the task). Undefined when neither is one. */
export function holderHref(holder: RunQueued["holders"][number]): string | undefined {
 if (holder.sessionId !== undefined && /^ses_[0-9a-z]{20}$/u.test(holder.sessionId)) return "/app/sessions/" + holder.sessionId;
 return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(holder.taskId) ? "/app/sessions/" + holder.taskId.toLowerCase() : undefined;
}
/** L3 (Code #2233): a run waiting in line says where it stands in Code's words, and which tasks hold the person's places (open one to finish or close it). */
function QueuedLine({ queued }: { queued: RunQueued }) {
 return <Stack gap={4} data-testid="run-queued">
  <Text size="sm" role="status"><VisibleText text={queued.words} /></Text>
  {queued.holders.length > 0 && <List size="sm" spacing={2} data-testid="run-queued-holders">{queued.holders.map(holder => { const href = holderHref(holder);return <List.Item key={holder.taskId}>{href === undefined ? <VisibleText text={holder.title} /> : <Anchor href={href}><VisibleText text={holder.title} /></Anchor>}{holder.needsPerson && <Text span c="dimmed" size="xs"> {RUN.holderNeedsYou}</Text>}</List.Item>; })}</List>}
 </Stack>;
}
const WRAP = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } as const;
// eslint-disable-next-line no-control-regex -- stripping terminal escape sequences from the commands' output
const ESCAPES = /\u001b\[[0-9;?]*[ -/]*[@-~]|[\u0000-\u0008\u000b-\u001f\u007f]/gu;

function Terminal({ journal, open, setOpen, running }: { journal: ReturnType<typeof useRunJournal>; open: boolean; setOpen: (open: boolean) => void; running: boolean }) {
 return <Stack gap="xs" data-testid="run-terminal">
  <Group><Button size="xs" variant="default" aria-expanded={open} onClick={() => { setOpen(!open); }}>{open ? RUN.terminalClose : RUN.terminalOpen}</Button><Text size="sm" c="dimmed">{RUN.terminal}</Text></Group>
  {open && (journal.data === undefined ? <Text size="sm" c="dimmed">{journal.isError ? RUN.journalFailed : RUN.reading}</Text> : journal.data.entries.length === 0 ? <Text size="sm" c="dimmed">{running ? RUN.terminalNone : RUN.terminalNoneDone}</Text>
   : <Stack gap="xs">{journal.data.entries.map(entry => <Paper key={entry.n} withBorder p="xs" data-testid="run-command">
    <Text size="sm" ff="monospace" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><VisibleText text={`$ ${entry.command.replace(ESCAPES, "")}`} /></Text>
    {entry.tail !== undefined && entry.tail !== "" && <Text size="xs" c="dimmed" ff="monospace" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><VisibleText text={entry.tail.replace(ESCAPES, "")} /></Text>}
    <Text size="xs" c="dimmed">{entry.timedOut === true ? "Timed out" : entry.exitCode === null || entry.exitCode === undefined ? "No exit code" : `Exit code ${String(entry.exitCode)}`}</Text>
   </Paper>)}</Stack>)}
 </Stack>;
}

/** What happened to a repository's save in this panel. `newer`: a refusal said a newer setup is saved, so nothing is saved here until the person has read it in Review. */
type Result = { kind: "saved" } | { kind: "error"; message: string } | { kind: "unknown" } | { kind: "newer"; message: string };
export function GetReady({ project, canEdit, journal, terminalOpen, onTerminalOpen, needs, askedHosts, view, env, disabled, reviewed, reconnectingAt, continuing, continuingRepo, continueError, tryAgainError, onContinue, onReview, onChanged }: { project: string; canEdit: boolean; /** The run's commands and what they printed (read once here, so the setup banner and the terminal share one read). */ journal: ReturnType<typeof useRunJournal>; terminalOpen: boolean; onTerminalOpen: (open: boolean) => void; /** What the setup output says is needed (a secret that is not set, a service). */ needs: SetupNeedsRead; /** Addresses the journal shows as asks (drawn above with Allow / Don't allow): the repository rows do not repeat them. */ askedHosts?: ReadonlySet<string> | undefined; view: RunView; env: EnvironmentView; disabled: boolean; /** The repositories saved from the review drawer, with the revision the save made. */ reviewed: ReadonlyMap<string, number>; reconnectingAt?: string | undefined; continuing: boolean; /** The one repository a press in flight (or the last press) was for (Try again), if any. */ continuingRepo?: string | undefined; continueError?: string | undefined; /** The refusal of the last Try again (for continuingRepo). */ tryAgainError?: string | undefined; onContinue: (more: StartMore) => void; onReview: (repo: string, proposal: Proposal) => void; onChanged: () => void }) {
 const controls = useRunControls(project), save = useSaveEnvironment(project);
 const [results, setResults] = useState<Readonly<Record<string, Result>>>({}), [saving, setSaving] = useState(false);
 const running = view.status === "running", queued = running ? view.queued : undefined, quiet = !running && needsAttention(needs), envOf = (name: string) => env.repos.find(one => one.repo === name);
 const handled = (name: string) => reviewed.has(name) || results[name] !== undefined;
 const todoStates = view.todos.map(todo => todoState(todo, view)), todosDone = todoStates.filter(state => state === "done").length, todosSkipped = todoStates.filter(state => state === "skipped").length, toSave = view.repos.filter(repo => savable(repo, envOf(repo.repo), view.startedAt, handled(repo.repo), baseOf(view, repo)));
 const booting = running && queued === undefined && view.report === undefined && todoStates.every(state => state !== "doing" && state !== "done" && state !== "skipped") && view.repos.every(repo => repo.pending.length === 0);
 async function saveAll() {
  setSaving(true);
  const next: Record<string, Result> = { ...results };
  try {
   for (const repo of toSave) {
    try { await save.mutateAsync({ repo: repo.repo, body: environmentSaveFromDraft(baseOf(view, repo) ?? envOf(repo.repo)?.current?.revision ?? 0, repo.draft!) });next[repo.repo] = { kind: "saved" }; }
    catch (error) {
     if (saveOutcomeUnknown(error)) next[repo.repo] = { kind: "unknown" };
     else if (error instanceof ApiError) next[repo.repo] = error.code === "CHANGE_STALE" ? { kind: "newer", message: error.message } : { kind: "error", message: error.message };
     else next[repo.repo] = { kind: "error", message: WORDS.actionFailed };
    }
   }
  } finally { setResults(next);setSaving(false);onChanged(); }
 }
 // A package-token ask drawn in place (PackageTokenAsk) says what to do once: the report's "what to do next" does not repeat it, and its button leads the page until the token is dealt with.
 const inlineAsk = (repo: RunRepoView) => repo.pending.length > 0 && repo.asks.some(ask => ask.kind === "token" && ask.detail !== undefined);
 const inlineRepos = new Set(view.repos.filter(inlineAsk).map(repo => repo.repo)), tokenOpen = view.repos.some(repo => inlineAsk(repo) && !repo.pending.some(one => one.skipped));
 const waiting = new Map(view.repos.flatMap(repo => { const what = waitingFor(repo); return what === undefined ? [] : [[repo.repo, what] as const]; }));
 // A repository whose setup is saved (before or from this page) has nothing left to Save: the report's own "Save" step goes with it.
 const savedRepos = new Set(view.repos.filter(repo => alreadySaved(repo, envOf(repo.repo)) || results[repo.repo]?.kind === "saved" || reviewed.has(repo.repo)).map(repo => repo.repo));
 const counts = Object.values(results), savedNow = counts.filter(result => result.kind === "saved").length, unsure = counts.filter(result => result.kind === "unknown").length, failed = counts.filter(result => result.kind === "error" || result.kind === "newer").length;
 return <Paper withBorder p="md" component="section" aria-label={RUN.title} data-testid="run-panel">
  <Stack gap="md">
   <Group justify="space-between" align="flex-start" wrap="wrap">
    <Stack gap={2}>
     <Title order={3}>{RUN.title}</Title>
     {view.status !== "done" && !quiet && queued === undefined && <Text size="sm" data-testid="run-status">{RUN.status[view.status] ?? RUN.status["failed"]}</Text>}
     {(view.stop ?? view.failure) !== undefined && !quiet && (view.status === "stopped" || view.status === "failed") && <Text size="sm" c="dimmed" data-testid="run-stop-words"><VisibleText text={(view.stop ?? view.failure)!} /></Text>}
     {(view.cost.earlierAiCents ?? 0) > 0 ? <Text size="sm" c="dimmed" data-testid="run-cost">{RUN.aiBoth(view.cost.aiCents, view.cost.earlierAiCents!)}</Text> : (view.cost.aiCents > 0 || running) && <Text size="sm" c="dimmed" data-testid="run-cost">{RUN.ai(view.cost.aiCents)}</Text>}
     {reconnectingAt !== undefined && <Text size="sm" c="dimmed" role="status" data-testid="run-reconnecting">{WORDS.reconnecting(reconnectingAt)}</Text>}
    </Stack>
    {running && canEdit && <Button variant="default" size="xs" loading={controls.stop.isPending} onClick={() => { controls.stop.mutate(); }} data-testid="run-stop">{controls.stop.isPending ? RUN.stopping : RUN.stop}</Button>}
   </Group>
   {controls.stop.isError && <Alert color="red" role="alert"><VisibleText text={controls.stop.error instanceof ApiError ? controls.stop.error.message : RUN.stopFailed} /></Alert>}
   {/* Beta 1210: a run whose machine is still starting (no step begun) says so in one calm line instead of "0 of 4 steps done" over nothing; the Stop above stays (text/machine-start.ts). */}
   {booting && <MachineStartNote startedAt={view.startedAt} />}
   {/* L3: while the run waits in line, Code's words take the place of its progress, to-dos and repositories; Stop still takes it out of the line. */}
   {queued !== undefined && <QueuedLine queued={queued} />}
   {view.todos.length > 0 && !booting && queued === undefined && <Stack gap="xs">
    <Text size={quiet ? "xs" : "sm"} {...(quiet ? { c: "dimmed" } : { fw: 600 })} data-testid="run-todo-count">{RUN.todos(todosDone, view.todos.length, todosSkipped)}</Text>
    <List size="sm" spacing={2} data-testid="run-todos">{view.todos.map((todo, index) => <List.Item key={todo.id} data-state={todoStates[index]}><VisibleText text={todo.label} /> <Text span c="dimmed" size="xs">{todoStates[index] === "doing" ? "now" : todoStates[index] === "done" ? "done" : todoStates[index] === "skipped" ? "skipped" : ""}</Text></List.Item>)}</List>
   </Stack>}
   <Stack gap="sm">{(queued === undefined ? view.repos : []).map(repo => {
    const mine = envOf(repo.repo), result = results[repo.repo], proposal = proposalOf(repo), done = alreadySaved(repo, mine) || result?.kind === "saved";
    const since = !done && savedSinceRun(mine, view.startedAt, baseOf(view, repo)), reviewedHere = reviewed.has(repo.repo) && !done, reviewedRevision = reviewed.get(repo.repo);
    const stillWorks = repo.change === "same_as_saved" && OK_KEYS.includes(repo.readiness.key);
    return <Paper key={repo.repo} withBorder p="sm" data-testid={`run-repo-${repo.repo}`}>
     <Stack gap="xs">
      <Group justify="space-between" wrap="wrap"><Text fw={600}><VisibleText text={repo.repo} /></Text>{!(quiet && repo.readiness.key === "needs_you") && <ReadinessBadge label={repo.readiness.words} tone={RUN_TONE[repo.readiness.key] ?? "neutral"} />}</Group>
      {repo.readiness.detail !== "" && !(quiet && repo.readiness.key === "needs_you") && <Text size="sm" c="dimmed"><VisibleText text={repo.readiness.detail} /></Text>}
      {repo.draft !== undefined && (repo.draft.install.length === 0 && repo.draft.checks.length === 0 ? <Text size="sm" c="dimmed">{RUN.draftEmpty}</Text> : <Stack gap={2} data-testid={`run-draft-${repo.repo}`}>
       {repo.draft.install.map((line, index) => <Text key={`i${String(index)}`} size="sm" style={WRAP}><code><VisibleText text={line.text} /></code> <Text span c="dimmed">{sourceWords(line.source)}</Text></Text>)}
       {repo.draft.checks.map(check => <Text key={check.id} size="sm" style={WRAP}>Check <VisibleText text={check.label} />: <code><VisibleText text={check.text} /></code> <Text span c="dimmed">{[sourceWords(check.source), check.result === undefined ? undefined : RUN.checkResult(check.result.status, check.result.seconds)].filter(part => part !== undefined).join(", ")}</Text></Text>)}
       {repo.draft.damaged === true && <Text size="sm" c="dimmed" data-testid={`run-damaged-${repo.repo}`}>{RUN.damaged}</Text>}
      </Stack>)}
      {repo.asks.filter(ask => !(ask.kind === "address" && ask.host !== undefined && askedHosts?.has(ask.host) === true) && !(quiet && ask.kind === "secret")).map((ask, index) => ask.kind === "token" && ask.detail !== undefined && repo.pending.length > 0
       // Needs Code API 1.14: `pending` is the signal that Code serves Skip and Try again (never a version number); an older Code (prod 1.12 today) draws the plain ask below.
       // A package token the repository needs, in Code's words, with the form to add it here (company owner or admin, GitHub Packages), Try again (this repository only) and Skip for now (kept by Code).
       ? <PackageTokenAsk key={`a${String(index)}`} repo={repo.repo} why={codeWords(ask.why ?? RUN.asks["token"]!)} host={ask.host} detail={ask.detail} skipped={repo.pending.some(one => one.skipped)} canAct={canEdit && !running}
          trying={continuing && continuingRepo === repo.repo} busy={continuing || controls.skip.isPending || disabled} tryError={continuingRepo === repo.repo ? tryAgainError : undefined}
          onTryAgain={() => { if (view.taskId !== undefined) onContinue({ continueOf: view.taskId, repos: [repo.repo] }); }}
          skipPending={controls.skip.isPending && controls.skip.variables?.repo === repo.repo} skipError={controls.skip.isError && controls.skip.variables?.repo === repo.repo ? (controls.skip.error instanceof ApiError ? controls.skip.error.message : RUN.skipFailed) : undefined}
          onSkip={skipped => { controls.skip.mutate({ repo: repo.repo, skipped }); }} />
       : <Alert key={`a${String(index)}`} color="yellow" data-testid="run-ask"><Text size="sm"><VisibleText text={codeWords(`${RUN.asks[ask.kind] ?? RUN.asks["choice"]}${ask.name === undefined ? "" : ` ${ask.name}`}${ask.host === undefined ? "" : ` (${ask.host})`}${ask.why === undefined ? "" : ` ${ask.why}`}`)} /></Text></Alert>)}
      {repo.notes.map((note, index) => <Text key={`n${String(index)}`} size="xs" c="dimmed"><VisibleText text={note} /></Text>)}
      {(repo.carriedFrom !== undefined || stillWorks || repo.change === "differs_from_saved") && <Group gap="xs" data-testid={`run-chips-${repo.repo}`}>
       {repo.carriedFrom !== undefined && <Text size="xs" c="dimmed" data-testid={`run-kept-${repo.repo}`}>{RUN.kept}</Text>}
       {stillWorks && <Text size="xs" c="dimmed" data-testid={`run-still-${repo.repo}`}>{RUN.stillWorks}</Text>}
       {repo.change === "differs_from_saved" && <Text size="xs" c="dimmed" data-testid={`run-differs-${repo.repo}`}>{RUN.differs}</Text>}
      </Group>}
      {done && !stillWorks && <Text size="sm" role="status" data-testid={`run-saved-${repo.repo}`}>{RUN.saved}</Text>}
      {since && <Text size="sm" c="dimmed" data-testid={`run-since-${repo.repo}`}>{RUN.savedSince}</Text>}
      {reviewedRevision !== undefined && <Text size="sm" role="status" data-testid={`run-revision-${repo.repo}`}>{RUN.savedAsRevision(reviewedRevision)}</Text>}
      {reviewedHere && <Text size="sm" c="dimmed" data-testid={`run-reviewed-${repo.repo}`}>{RUN.reviewedHere}</Text>}
      {result?.kind === "newer" && <Alert color="yellow" role="alert" data-testid={`run-newer-${repo.repo}`}><Text size="sm"><VisibleText text={result.message} /></Text><Text size="sm">{RUN.newer}</Text></Alert>}
      {result?.kind === "error" && <Alert color="red" role="alert" data-testid={`run-error-${repo.repo}`}><Text size="sm"><VisibleText text={result.message} /></Text></Alert>}
      {result?.kind === "unknown" && <Alert color="yellow" title={WORDS.notConfirmed} role="alert" data-testid={`run-unknown-${repo.repo}`}><Stack gap="xs"><Text size="sm">{WORDS.notConfirmedBody}</Text>
       <Group><Button size="xs" variant="default" onClick={() => { setResults(Object.fromEntries(Object.entries(results).filter(([name]) => name !== repo.repo)));onChanged(); }}>{WORDS.check}</Button></Group></Stack></Alert>}
      {canEdit && !running && proposal !== undefined && reviewable(repo, mine) && result?.kind !== "unknown" &&
       <Group><Button size="xs" variant="default" disabled={disabled} onClick={() => { onReview(repo.repo, proposal); }} data-testid={`run-review-${repo.repo}`}>{RUN.review}</Button></Group>}
     </Stack>
    </Paper>;
   })}</Stack>
   {canEdit && <MessageBox project={project} view={view} />}
   {view.report !== undefined && !running && <ReportBlock report={view.report} skipNext={quiet} inline={inlineRepos} savedRepos={savedRepos} waiting={waiting} saved={new Map(env.repos.flatMap(one => { const words = savedByWords(one.current); return words === undefined ? [] : [[one.repo, words] as const]; }))} />}
   {canEdit && <ContinueBar view={view} lead={!tokenOpen && toSave.length === 0 && !quiet} disabled={disabled || continuing} pending={continuing && continuingRepo === undefined} error={continueError} onContinue={onContinue} />}
   {!running && toSave.length > 0 && (canEdit
    ? <Group data-testid="run-savebar"><Button loading={saving} disabled={disabled} onClick={() => { void saveAll(); }} data-testid="run-save">{RUN.saveNamed(toSave.map(repo => repo.repo))}</Button></Group>
    : <Text size="sm" role="status" data-testid="run-waiting">{RUN.waitingAdmin}</Text>)}
   {(failed > 0 || unsure > 0) && <Text size="sm" role="status" data-testid="run-save-summary">{RUN.savedSome(savedNow, savedNow + failed + unsure, unsure)}</Text>}
   <Terminal journal={journal} open={terminalOpen} setOpen={onTerminalOpen} running={running} />
  </Stack>
 </Paper>;
}
