// One repository's install script: the lines that install what the repository needs, in the order they run. A person who may save edits and saves them; everyone else reads them.
// Code judges every line (limits, secrets, the stale check) and its sentence is shown as Code wrote it. A save is sent once; when its outcome is unknown the editor re-reads and compares, and never sends again.
import { useState } from "react";
import { Alert, Button, Checkbox, Group, Stack, Text, Textarea } from "@mantine/core";
import { environmentSaveFrom, type EnvironmentRepoView, type EnvironmentRevisionView, type ScanRepoView } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { saveOutcomeUnknown, scanAbsent, useEnvironmentApi, useSaveEnvironment } from "../../../api/environment.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { WORDS, sourceWords } from "./environment-text.js";

const linesOf = (text: string): string[] => text.split("\n").map(line => line.trim()).filter(line => line !== "");
const textOf = (revision: EnvironmentRevisionView | undefined): string => (revision?.install ?? []).map(line => line.text).join("\n");
type Phase = { kind: "editing" } | { kind: "refused"; error: ApiError; reload: boolean } | { kind: "unknown"; sent: string[] } | { kind: "checked"; saved: boolean };

export function InstallEditor({ project, repo, canEdit, disabled, onSaved, onChanged }: { project: string; repo: EnvironmentRepoView; canEdit: boolean; disabled: boolean; onSaved: (revision: number) => void; onChanged: () => void }) {
 const api = useEnvironmentApi(), save = useSaveEnvironment(project);
 // What the person opened: the revision the save is made over, and its checks, which are sent back unchanged.
 const [opened, setOpened] = useState(repo.current), [text, setText] = useState(textOf(repo.current)), [phase, setPhase] = useState<Phase>({ kind: "editing" }), [note, setNote] = useState<string>();
 // "Suggest from repo" (SCAN): what the repository's own files say. It fills the lines; the checks it found are saved with them unless the person leaves one out.
 const [scan, setScan] = useState<{ kind: "idle" } | { kind: "loading" } | { kind: "absent" } | { kind: "failed"; message: string } | { kind: "done"; view: ScanRepoView }>({ kind: "idle" }), [left, setLeft] = useState<ReadonlySet<string>>(new Set());
 const suggestible = canEdit && repo.state === "not_set_up" && opened === undefined && scan.kind !== "absent";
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
  setNote(undefined);
  try { const saved = await save.mutateAsync({ repo: repo.repo, body: environmentSaveFrom(opened ?? (proposed === undefined ? undefined : { checks: proposed.checks.filter(check => !left.has(check.id)) }), lines) });onSaved(saved.revision); }
  catch (error) {
   if (saveOutcomeUnknown(error)) { setPhase({ kind: "unknown", sent: lines });return; }
   if (error instanceof ApiError) {
    // Rights may have changed under a refused save: the page reads again.
    if (error.code === "FORBIDDEN") onChanged();
    setPhase({ kind: "refused", error, reload: error.code === "CHANGE_STALE" });
   } else throw error;
  }
 }
 async function reload() {
  const fresh = await freshRevision();
  setOpened(fresh?.current);setPhase({ kind: "editing" });onChanged();
  if (fresh?.current !== undefined) setNote(WORDS.reloaded(fresh.current.revision));
 }
 async function check(sent: string[]) {
  const fresh = (await freshRevision())?.current, now = (fresh?.install ?? []).map(line => line.text);
  const saved = fresh !== undefined && fresh.revision > (opened?.revision ?? 0) && now.length === sent.length && now.every((line, index) => line === sent[index]);
  onChanged();
  if (saved) onSaved(fresh.revision);else setPhase({ kind: "checked", saved: false });
 }
 const invalid = phase.kind === "refused" && phase.error.code === "CONFIG_INVALID" ? phase.error.message : undefined;
 return <Stack gap="sm" data-testid="install-editor">
  {suggestible && <Group><Button size="xs" variant="default" loading={scan.kind === "loading"} disabled={disabled} onClick={() => { void suggest(); }} data-testid="install-suggest">{WORDS.suggest}</Button></Group>}
  {scan.kind === "failed" && <Alert color="red" role="alert" data-testid="install-suggest-failed"><VisibleText text={scan.message} /></Alert>}
  {scan.kind === "done" && scan.view.state !== "read" && <Alert color={scan.view.state === "partial" ? "yellow" : "red"} role="status" data-testid="install-suggest-state">{scan.view.words === undefined ? WORDS.suggestPartial : <VisibleText text={scan.view.words} />}</Alert>}
  <Textarea label={WORDS.label} value={text} readOnly={!writable} rows={8} styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)", fontSize: "var(--mantine-font-size-sm)" } }}
   data-testid="install-text" error={invalid === undefined ? undefined : <VisibleText text={invalid} />} onChange={event => { setText(event.currentTarget.value);if (phase.kind !== "unknown") setPhase({ kind: "editing" }); }} />
  {proposed !== undefined && <Stack gap="xs" data-testid="install-found">
   <Text fw={600} size="sm">{WORDS.found}</Text>
   {proposed.install.length === 0 && proposed.checks.length === 0 && <Text size="sm" c="dimmed">{WORDS.foundNothing}</Text>}
   {proposed.install.map((line, index) => <Text key={`i${String(index)}`} size="sm" data-testid="found-line"><code><VisibleText text={line.text} /></code> <Text span c="dimmed">{sourceWords(line.source)}</Text></Text>)}
   {proposed.checks.map(check => <Checkbox key={check.id} size="xs" checked={!left.has(check.id)} data-testid={`found-check-${check.id}`}
    onChange={event => { const next = new Set(left);if (event.currentTarget.checked) next.delete(check.id);else next.add(check.id);setLeft(next); }}
    label={<span><VisibleText text={`${WORDS.checkWord} ${check.label}: `} /><code><VisibleText text={check.text} /></code> <Text span c="dimmed">{sourceWords(check.source)}</Text></span>} />)}
   {proposed.notes.map((words, index) => <Text key={`n${String(index)}`} size="xs" c="dimmed"><VisibleText text={words} /></Text>)}
  </Stack>}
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
