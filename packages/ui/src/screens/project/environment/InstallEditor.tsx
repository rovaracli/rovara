// One repository's install script: the lines that install what the repository needs, in the order they run. A person who may save edits and saves them; everyone else reads them.
// Code judges every line (limits, secrets, the stale check) and its sentence is shown as Code wrote it. A save is sent once; when its outcome is unknown the editor re-reads and compares, and never sends again.
import { useState } from "react";
import { Alert, Button, Checkbox, Code, Group, Stack, Text, Textarea } from "@mantine/core";
import { environmentSaveFrom, type EnvironmentRepoView, type EnvironmentRevisionView, type ScanRepoView } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { saveOutcomeUnknown, scanAbsent, useEnvironmentApi, useSaveEnvironment } from "../../../api/environment.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { WORDS, sourceWords } from "./environment-text.js";

/** A command is one unbroken string: in the drawer it wraps wherever it must instead of running past the edge. */
const WRAP = { style: { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } } as const;
const linesOf = (text: string): string[] => text.split("\n").map(line => line.trim()).filter(line => line !== "");
const textOf = (revision: EnvironmentRevisionView | undefined): string => (revision?.install ?? []).map(line => line.text).join("\n");
type Phase = { kind: "editing" } | { kind: "refused"; error: ApiError; reload: boolean } | { kind: "unknown"; sent: string[] } | { kind: "checked"; saved: boolean };
const problemOf = (error: unknown): string => error instanceof ApiError && error.status !== 0 ? error.message : WORDS.actionFailed;

/** A run's draft for this repository, to review and save (the same parts as a scan: lines and checks with where each came from). */
export type Proposal = ScanRepoView & { noAutomatedTests?: { looked: string[] } | undefined };
type ProposedCheck = Proposal["checks"][number];
/** A check that failed in the run starts unticked: a failing command is not saved unless the person ticks it. Passed and slow checks stay ticked. */
const failedInRun = (check: ProposedCheck): boolean => (check as { result?: { status?: unknown } }).result?.status === "failed";
export function InstallEditor({ project, repo, canEdit, disabled, proposal, onSaved, onChanged }: { project: string; repo: EnvironmentRepoView; canEdit: boolean; disabled: boolean; proposal?: Proposal | undefined; onSaved: (revision: number) => void; onChanged: () => void }) {
 const api = useEnvironmentApi(), save = useSaveEnvironment(project);
 // What the person opened: the revision the save is made over, and its checks, which are sent back unchanged.
 const [opened, setOpened] = useState(repo.current), [text, setText] = useState(proposal === undefined ? textOf(repo.current) : proposal.install.map(line => line.text).join("\n")), [phase, setPhase] = useState<Phase>({ kind: "editing" }), [note, setNote] = useState<string>(), [newer, setNewer] = useState<EnvironmentRevisionView | undefined>(proposal === undefined ? undefined : repo.current), [trouble, setTrouble] = useState<string>();
 // "Suggest from repo" (SCAN): what the repository's own files say. It fills the lines; the checks it found are saved with them unless the person leaves one out.
 const [scan, setScan] = useState<{ kind: "idle" } | { kind: "loading" } | { kind: "absent" } | { kind: "failed"; message: string } | { kind: "done"; view: Proposal }>(proposal === undefined ? { kind: "idle" } : { kind: "done", view: proposal }), [left, setLeft] = useState<ReadonlySet<string>>(() => new Set(proposal === undefined ? [] : proposal.checks.filter(failedInRun).map(check => check.id)));
 const suggestible = canEdit && proposal === undefined && repo.state === "not_set_up" && opened === undefined && scan.kind !== "absent";
 async function suggest() {
  setScan({ kind: "loading" });
  try {
   const view = await api.scan(project, repo.repo);
   setScan({ kind: "done", view });setLeft(new Set());
   if (view.state !== "unavailable") { setText(view.install.map(line => line.text).join("\n"));setPhase({ kind: "editing" }); }
  } catch (error) { setScan(scanAbsent(error) ? { kind: "absent" } : { kind: "failed", message: error instanceof ApiError ? error.message : WORDS.suggestFailed }); }
 }
 const proposed = scan.kind === "done" && scan.view.state !== "unavailable" ? scan.view : undefined;
 const freshRevision = async (): Promise<EnvironmentRepoView | undefined> => (await api.read(project)).repos.find(one => one.repo === repo.repo);
 const writable = canEdit && !disabled;
 async function send() {
  const lines = linesOf(text);
  setNote(undefined);setTrouble(undefined);
  try { const saved = await save.mutateAsync({ repo: repo.repo, body: environmentSaveFrom(proposed === undefined ? opened : { ...(opened === undefined ? {} : { revision: opened.revision }), checks: proposed.checks.filter(check => !left.has(check.id)), ...(proposed.noAutomatedTests === undefined ? {} : { noAutomatedTests: proposed.noAutomatedTests }) }, lines) });onSaved(saved.revision); }
  catch (error) {
   if (saveOutcomeUnknown(error)) { setPhase({ kind: "unknown", sent: lines });return; }
   if (error instanceof ApiError) {
    // Rights may have changed under a refused save: the page reads again.
    if (error.code === "FORBIDDEN") onChanged();
    setPhase({ kind: "refused", error, reload: error.code === "CHANGE_STALE" });
   } else setTrouble(WORDS.actionFailed);
  }
 }
 // After a stale refusal: read again, and show what was saved meanwhile BEFORE the next save can go over it. The typed lines stay; "Use these lines" takes the newer ones instead.
 async function reload() {
  setTrouble(undefined);
  try {
   const fresh = await freshRevision();
   setOpened(fresh?.current);setPhase({ kind: "editing" });onChanged();
   if (fresh?.current !== undefined) { setNewer(fresh.current);setNote(WORDS.reloaded(fresh.current.revision)); }
  } catch (error) { setTrouble(problemOf(error)); }
 }
 async function check(sent: string[]) {
  setTrouble(undefined);
  try {
   const fresh = (await freshRevision())?.current, now = (fresh?.install ?? []).map(line => line.text);
   const saved = fresh !== undefined && fresh.revision > (opened?.revision ?? 0) && now.length === sent.length && now.every((line, index) => line === sent[index]);
   onChanged();
   if (saved) onSaved(fresh.revision);else setPhase({ kind: "checked", saved: false });
  } catch (error) { setTrouble(problemOf(error)); }
 }
 const invalid = phase.kind === "refused" && phase.error.code === "CONFIG_INVALID" ? phase.error.message : undefined;
 return <Stack gap="sm" data-testid="install-editor">
  {suggestible && <Group><Button size="xs" variant="default" loading={scan.kind === "loading"} disabled={disabled} onClick={() => { void suggest(); }} data-testid="install-suggest">{WORDS.suggest}</Button></Group>}
  {scan.kind === "failed" && <Alert color="red" role="alert" data-testid="install-suggest-failed"><VisibleText text={scan.message} /></Alert>}
  {scan.kind === "done" && scan.view.state !== "read" && <Alert color={scan.view.state === "partial" ? "yellow" : "red"} role="status" data-testid="install-suggest-state">{scan.view.words === undefined ? (scan.view.state === "partial" ? WORDS.suggestPartial : WORDS.suggestUnavailable) : <VisibleText text={scan.view.words} />}</Alert>}
  <Textarea label={WORDS.label} value={text} readOnly={!writable} rows={8} styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)", fontSize: "var(--mantine-font-size-sm)" } }}
   data-testid="install-text" error={invalid === undefined ? undefined : <VisibleText text={invalid} />} onChange={event => { setText(event.currentTarget.value);if (phase.kind !== "unknown") setPhase({ kind: "editing" }); }} />
  {proposed !== undefined && <Stack gap="xs" data-testid="install-found">
   <Text fw={600} size="sm">{WORDS.found}</Text>
   {proposed.install.length === 0 && proposed.checks.length === 0 && <Text size="sm" c="dimmed">{WORDS.foundNothing}</Text>}
   {proposed.install.map((line, index) => <Text key={`i${String(index)}`} size="sm" data-testid="found-line"><Code {...WRAP}><VisibleText text={line.text} /></Code> <Text span c="dimmed">{sourceWords(line.source)}</Text></Text>)}
   {proposed.checks.map(check => <Checkbox key={check.id} size="xs" checked={!left.has(check.id)} data-testid={`found-check-${check.id}`}
    onChange={event => { const next = new Set(left);if (event.currentTarget.checked) next.delete(check.id);else next.add(check.id);setLeft(next); }}
    label={<span><VisibleText text={`${WORDS.checkWord} ${check.label}: `} /><Code {...WRAP}><VisibleText text={check.text} /></Code> <Text span c="dimmed">{sourceWords(check.source)}</Text>{failedInRun(check) && <>{" "}<Text span c="red" fw={600} data-testid={`found-failed-${check.id}`}>{WORDS.failedInRun}</Text></>}</span>} />)}
   {proposed.notes.map((words, index) => <Text key={`n${String(index)}`} size="xs" c="dimmed"><VisibleText text={words} /></Text>)}
  </Stack>}
  {newer !== undefined && <Alert color="blue" data-testid="install-newer"><Stack gap="xs">
   <Text size="sm" fw={600}>{WORDS.newerTitle(newer.revision)}</Text>
   {newer.install.length === 0 ? <Text size="sm" c="dimmed">{WORDS.newerNone}</Text> : newer.install.map((line, index) => <Text key={`m${String(index)}`} size="sm" data-testid="newer-line"><Code {...WRAP}><VisibleText text={line.text} /></Code></Text>)}
   <Group><Button size="xs" variant="default" onClick={() => { setText(textOf(newer));setNote(undefined); }} data-testid="install-use-newer">{WORDS.useThese}</Button></Group>
  </Stack></Alert>}
  {opened !== undefined && proposed === undefined && opened.checks.length > 0 && <Stack gap={2} data-testid="install-checks">
   <Text size="sm" fw={600}>{WORDS.checksTitle}</Text>
   {opened.checks.map(check => <Text key={check.id} size="sm"><VisibleText text={`${check.label}: `} /><Code {...WRAP}><VisibleText text={check.text} /></Code></Text>)}
  </Stack>}
  {canEdit && opened === undefined && (proposed === undefined || proposed.checks.every(check => left.has(check.id))) && <Text size="sm" c="dimmed" data-testid="install-no-checks">{WORDS.noChecks}</Text>}
  {trouble !== undefined && <Alert color="red" role="alert" data-testid="install-trouble"><VisibleText text={trouble} /></Alert>}
  {textOf(opened) === "" && !canEdit && <Text size="sm" c="dimmed">{WORDS.noLines}</Text>}
  {!canEdit && <Text size="sm" c="dimmed" data-testid="install-member-note">{WORDS.memberNote}</Text>}
  {note !== undefined && <Text size="sm" role="status" data-testid="install-note">{note}</Text>}
  {phase.kind === "refused" && phase.error.code !== "CONFIG_INVALID" && <Alert color="red" role="alert" data-testid="install-refused">
   <Stack gap="xs"><Text size="sm"><VisibleText text={phase.error.message} /></Text>{phase.reload && <Group><Button size="xs" variant="default" onClick={() => { void reload(); }}>{WORDS.reload}</Button></Group>}</Stack>
  </Alert>}
  {phase.kind === "unknown" && <Alert color="yellow" title={WORDS.notConfirmed} role="alert" data-testid="install-unknown">
   <Stack gap="xs"><Text size="sm">{WORDS.notConfirmedBody}</Text><Group><Button size="xs" variant="default" onClick={() => { void check(phase.sent); }}>{WORDS.check}</Button></Group></Stack>
  </Alert>}
  {phase.kind === "checked" && <Text size="sm" role="status" data-testid="install-checked">{WORDS.checkNotSaved}</Text>}
  {canEdit && <Group><Button onClick={() => { void send(); }} loading={save.isPending} disabled={disabled || phase.kind === "unknown"} data-testid="install-save">{save.isPending ? WORDS.saving : WORDS.save}</Button></Group>}
 </Stack>;
}
