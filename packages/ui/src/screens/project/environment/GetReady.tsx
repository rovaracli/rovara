// The Get ready run on the Environment tab (ENV-UI PR2): what Rovara is doing (to-dos), where each repository stands in Code's words, what it proposes (lines and checks, each with where it came from), what only a person can
// give, the commands it ran (read only) and the Save bar. Nothing here is saved until a person who may save presses Save: one PUT per repository over the revision they have now. Mantine only.
import { useState } from "react";
import { Alert, Button, Group, List, Paper, Stack, Text, Title } from "@mantine/core";
import { environmentSaveFromDraft, type EnvironmentRepoView, type EnvironmentView, type RunRepoView, type RunView } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { runKey, useRunJournal, useRunControls, useSaveEnvironment } from "../../../api/environment.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { useQueryClient } from "@tanstack/react-query";
import { ReadinessBadge } from "./ReadinessBadge.js";
import type { Proposal } from "./InstallEditor.js";
import { RUN, RUN_TONE, sourceWords } from "./environment-text.js";

/** A run's draft that can be saved as it is: it proposes something, the repository is one the save can write (saved, or not yet) and Rovara did not fail or stop at it. */
export function savable(repo: RunRepoView, env: EnvironmentRepoView | undefined): boolean {
 const draft = repo.draft;
 if (draft === undefined || (draft.install.length === 0 && draft.checks.length === 0)) return false;
 if (repo.readiness.key !== "ready" && repo.readiness.key !== "works_with_limits") return false;
 if (env === undefined || (env.state !== "set_up" && env.state !== "not_set_up")) return false;
 return !alreadySaved(repo, env);
}
/** The saved revision holds exactly the draft's lines and checks: nothing left to save. */
export function alreadySaved(repo: RunRepoView, env: EnvironmentRepoView | undefined): boolean {
 const draft = repo.draft, current = env?.current;
 if (draft === undefined || current === undefined) return false;
 const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((value, index) => value === b[index]);
 return same(draft.install.map(line => line.text), current.install.map(line => line.text)) && same(draft.checks.map(check => `${check.id}\n${check.text}`), current.checks.map(check => `${check.id}\n${check.text}`));
}
export function proposalOf(repo: RunRepoView): Proposal | undefined {
 const draft = repo.draft;
 return draft === undefined ? undefined : { repo: repo.repo, state: "read", install: draft.install, checks: draft.checks, notes: repo.notes, ...(draft.noAutomatedTests === undefined ? {} : { noAutomatedTests: draft.noAutomatedTests }) };
}
// eslint-disable-next-line no-control-regex -- stripping terminal escape sequences from the commands' output
const ESCAPES = /\u001b\[[0-9;?]*[ -/]*[@-~]|[\u0000-\u0008\u000b-\u001f\u007f]/gu;

function Terminal({ project, running }: { project: string; running: boolean }) {
 const [open, setOpen] = useState(false), journal = useRunJournal(project, open, running);
 return <Stack gap="xs" data-testid="run-terminal">
  <Group><Button size="xs" variant="default" aria-expanded={open} onClick={() => { setOpen(!open); }}>{open ? RUN.terminalClose : RUN.terminalOpen}</Button><Text size="sm" c="dimmed">{RUN.terminal}</Text></Group>
  {open && (journal.data === undefined ? <Text size="sm" c="dimmed">{journal.isError ? RUN.startFailed : "Reading."}</Text> : journal.data.entries.length === 0 ? <Text size="sm" c="dimmed">{RUN.terminalNone}</Text>
   : <Stack gap="xs">{journal.data.entries.map(entry => <Paper key={entry.n} withBorder p="xs" data-testid="run-command">
    <Text size="sm" ff="monospace" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><VisibleText text={`$ ${entry.command.replace(ESCAPES, "")}`} /></Text>
    {entry.tail !== undefined && entry.tail !== "" && <Text size="xs" c="dimmed" ff="monospace" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><VisibleText text={entry.tail.replace(ESCAPES, "")} /></Text>}
    <Text size="xs" c="dimmed">{entry.timedOut === true ? "Timed out" : entry.exitCode === null || entry.exitCode === undefined ? "No exit code" : `Exit code ${String(entry.exitCode)}`}</Text>
   </Paper>)}</Stack>)}
 </Stack>;
}

type Result = { kind: "saved"; revision: number } | { kind: "error"; message: string; stale: boolean };
export function GetReady({ project, canEdit, view, env, disabled, onReview, onChanged }: { project: string; canEdit: boolean; view: RunView; env: EnvironmentView; disabled: boolean; onReview: (repo: string, proposal: Proposal) => void; onChanged: () => void }) {
 const controls = useRunControls(project), save = useSaveEnvironment(project), query = useQueryClient();
 const [results, setResults] = useState<Readonly<Record<string, Result>>>({}), [saving, setSaving] = useState(false);
 const running = view.status === "running", envOf = (name: string) => env.repos.find(one => one.repo === name);
 const todosDone = view.todos.filter(todo => todo.state === "done").length, toSave = view.repos.filter(repo => savable(repo, envOf(repo.repo)));
 async function saveAll() {
  setSaving(true);
  const next: Record<string, Result> = { ...results };
  for (const repo of toSave) {
   const draft = repo.draft!;
   try { const saved = await save.mutateAsync({ repo: repo.repo, body: environmentSaveFromDraft(envOf(repo.repo)?.current?.revision ?? 0, draft) });next[repo.repo] = { kind: "saved", revision: saved.revision }; }
   catch (error) { if (error instanceof ApiError) next[repo.repo] = { kind: "error", message: error.message, stale: error.code === "CHANGE_STALE" };else throw error; }
  }
  setResults(next);setSaving(false);onChanged();
 }
 const failed = Object.values(results).filter(result => result.kind === "error").length, savedNow = Object.values(results).filter(result => result.kind === "saved").length;
 return <Paper withBorder p="md" component="section" aria-label={RUN.title} data-testid="run-panel">
  <Stack gap="md">
   <Group justify="space-between" align="flex-start" wrap="wrap">
    <Stack gap={2}>
     <Title order={3}>{RUN.title}</Title>
     <Text size="sm" data-testid="run-status">{RUN.status[view.status] ?? RUN.status["failed"]}</Text>
     {(view.stop ?? view.failure) !== undefined && view.status !== "running" && <Text size="sm" c="dimmed" data-testid="run-stop-words"><VisibleText text={(view.stop ?? view.failure)!} /></Text>}
     {view.cost.aiCents > 0 && <Text size="sm" c="dimmed" data-testid="run-cost">{RUN.ai(view.cost.aiCents)}</Text>}
    </Stack>
    {running && canEdit && <Button variant="default" size="xs" loading={controls.stop.isPending} onClick={() => { controls.stop.mutate(); }} data-testid="run-stop">{controls.stop.isPending ? RUN.stopping : RUN.stop}</Button>}
   </Group>
   {controls.stop.isError && <Alert color="red" role="alert"><VisibleText text={controls.stop.error instanceof ApiError ? controls.stop.error.message : RUN.startFailed} /></Alert>}
   {view.todos.length > 0 && <Stack gap="xs">
    <Text size="sm" fw={600} data-testid="run-todo-count">{RUN.todos(todosDone, view.todos.length)}</Text>
    <List size="sm" spacing={2} data-testid="run-todos">{view.todos.map(todo => <List.Item key={todo.id} data-state={todo.state}><VisibleText text={todo.label} /> <Text span c="dimmed" size="xs">{todo.state === "doing" ? "now" : todo.state === "done" ? "done" : todo.state === "skipped" ? "skipped" : ""}</Text></List.Item>)}</List>
   </Stack>}
   <Stack gap="sm">{view.repos.map(repo => {
    const mine = envOf(repo.repo), result = results[repo.repo], proposal = proposalOf(repo), done = alreadySaved(repo, mine) || result?.kind === "saved";
    return <Paper key={repo.repo} withBorder p="sm" data-testid={`run-repo-${repo.repo}`}>
     <Stack gap="xs">
      <Group justify="space-between" wrap="wrap"><Text fw={600}><VisibleText text={repo.repo} /></Text><ReadinessBadge label={repo.readiness.words} tone={RUN_TONE[repo.readiness.key] ?? "neutral"} /></Group>
      {repo.readiness.detail !== "" && <Text size="sm" c="dimmed"><VisibleText text={repo.readiness.detail} /></Text>}
      {repo.draft !== undefined && (repo.draft.install.length === 0 && repo.draft.checks.length === 0 ? <Text size="sm" c="dimmed">{RUN.draftEmpty}</Text> : <Stack gap={2} data-testid={`run-draft-${repo.repo}`}>
       {repo.draft.install.map((line, index) => <Text key={`i${String(index)}`} size="sm"><code><VisibleText text={line.text} /></code> <Text span c="dimmed">{sourceWords(line.source)}</Text></Text>)}
       {repo.draft.checks.map(check => <Text key={check.id} size="sm">Check <VisibleText text={check.label} />: <code><VisibleText text={check.text} /></code> <Text span c="dimmed">{check.result === undefined ? sourceWords(check.source) : `${check.result.status}${check.result.seconds === undefined ? "" : `, ${String(Math.round(check.result.seconds))} s`}`}</Text></Text>)}
      </Stack>)}
      {repo.asks.map((ask, index) => <Alert key={`a${String(index)}`} color="yellow" data-testid="run-ask"><Text size="sm">{RUN.asks[ask.kind] ?? RUN.asks["choice"]}{ask.name === undefined ? "" : ` ${ask.name}`}{ask.host === undefined ? "" : ` (${ask.host})`}{ask.why === undefined ? "" : ` ${ask.why}`}</Text></Alert>)}
      {repo.notes.map((note, index) => <Text key={`n${String(index)}`} size="xs" c="dimmed"><VisibleText text={note} /></Text>)}
      {done && <Text size="sm" role="status" data-testid={`run-saved-${repo.repo}`}>{RUN.saved}</Text>}
      {result?.kind === "error" && <Alert color="red" role="alert" data-testid={`run-error-${repo.repo}`}><Text size="sm"><VisibleText text={result.message} /></Text>{result.stale && <Button mt="xs" size="xs" variant="default" onClick={() => { void query.invalidateQueries({ queryKey: ["environment", project] }).then(() => { setResults({ ...results, [repo.repo]: { kind: "saved", revision: 0 } }); }); }}>{RUN.reload}</Button>}</Alert>}
      {canEdit && !running && proposal !== undefined && !done && (repo.readiness.key === "ready" || repo.readiness.key === "works_with_limits") && mine !== undefined && (mine.state === "set_up" || mine.state === "not_set_up") &&
       <Group><Button size="xs" variant="default" disabled={disabled} onClick={() => { onReview(repo.repo, proposal); }} data-testid={`run-review-${repo.repo}`}>{RUN.review}</Button></Group>}
     </Stack>
    </Paper>;
   })}</Stack>
   {!running && toSave.length > 0 && (canEdit
    ? <Group data-testid="run-savebar"><Button loading={saving} disabled={disabled} onClick={() => { void saveAll(); }} data-testid="run-save">{RUN.saveAll(toSave.length)}</Button>
      {failed > 0 && <Text size="sm" role="status">{RUN.savedSome(savedNow, savedNow + failed)}</Text>}</Group>
    : <Text size="sm" role="status" data-testid="run-waiting">{RUN.waitingAdmin}</Text>)}
   <Terminal project={project} running={running} />
  </Stack>
 </Paper>;
}
export { runKey };
