// PR2b (SESSION-2): the parts of the Get ready run that only a Code with Continue serves (`serves2`): the Continue bar, the message box for a run that is going, and the end report. Everything Code words (the headline, each
// repository's next step, the delivery reason) is shown as Code wrote it; Cloud adds only labels and fixed sentences. A Code without these members shows none of them. Mantine only.
import { useRef, useState } from "react";
import { Alert, Button, Group, Stack, Table, Text, Textarea, Title, VisuallyHidden } from "@mantine/core";
import { RUN_MESSAGE_MAX, RUN_NOTE_MAX, mayMessage, serves2, type RunMessageAnswer, type RunReport, type RunView } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { saveOutcomeUnknown, useRunControls, type StartMore } from "../../../api/environment.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { WORDS, RUN, codeWords } from "./environment-text.js";

/** Press Continue: the repositories that are not finished run again, the rest are kept. One POST with the run's task id and the person's own note, if any. Shown to a person who may start a run, only when Code says there is something to continue. */
export function ContinueBar({ view, lead, disabled, pending, error, onContinue }: { view: RunView; /** The Continue button is the page's main button only while nothing else (a token, a save) is waiting for the person. */ lead: boolean; disabled: boolean; pending: boolean; error?: string | undefined; onContinue: (more: StartMore) => void }) {
 const [note, setNote] = useState("");
 const left = view.continue?.repos ?? [];
 if (!serves2(view) || view.continue?.available !== true || view.taskId === undefined || view.status === "running") return null;
 const taskId = view.taskId, trimmed = note.trim();
 return <Stack gap="xs" data-testid="run-continue">
  <Text size="sm" data-testid="run-continue-left">{RUN.continueLeft(left)}</Text>
  <Text size="sm" c="dimmed">{RUN.continueKept}</Text>
  <Textarea label={RUN.noteLabel} description={RUN.noteHelp} value={note} maxLength={RUN_NOTE_MAX} rows={3} onChange={event => { setNote(event.currentTarget.value); }} data-testid="run-continue-note" />
  <Group><Button variant={lead ? "filled" : "default"} loading={pending} disabled={disabled} onClick={() => { onContinue({ continueOf: taskId, ...(trimmed === "" ? {} : { note: trimmed }) }); }} data-testid="run-continue-press">{pending ? RUN.continuing : RUN.continue}</Button><Text size="xs" c="dimmed" data-testid="run-continue-cost">{RUN.costLine()}</Text></Group>
  {error !== undefined && <Alert color="red" role="alert" data-testid="run-continue-failed"><Text size="sm"><VisibleText text={error} /></Text></Alert>}
 </Stack>;
}

interface Sent { text: string; answer: RunMessageAnswer }
/** A message to the run that is going. Shown to a person who may start a run. It is sent once, never again by itself, and the answer is Code's delivery: where it stands and Code's reason. A refusal for a session level (a company
 * admin who did not start the run) is shown in Code's words with the fixed way forward: Stop, then Continue with a note. */
export function MessageBox({ project, view }: { project: string; view: RunView }) {
 const { tell } = useRunControls(project);
 const [text, setText] = useState(""), [sent, setSent] = useState<readonly Sent[]>([]), [unknown, setUnknown] = useState(false);
 // After an unknown outcome the same words keep the same request id: Code takes a repeated id once, so a re-send is safe. Any other outcome, or other words, is a new message.
 const pending = useRef<{ text: string; requestId: string } | undefined>(undefined);
 if (!mayMessage(view)) return null;
 const trimmed = text.trim();
 const send = () => {
  setUnknown(false);
  const requestId = pending.current?.text === trimmed ? pending.current.requestId : crypto.randomUUID();
  pending.current = { text: trimmed, requestId };
  tell.mutate({ text: trimmed, requestId }, {
   onSuccess: answer => { pending.current = undefined;setSent(earlier => [...earlier, { text: trimmed, answer }].slice(-5));setText(""); },
   onError: error => { const lost = saveOutcomeUnknown(error);if (!lost) pending.current = undefined;setUnknown(lost); },
  });
 };
 const refused = tell.isError && !unknown && tell.error instanceof ApiError ? tell.error : undefined;
 // Code refused for the session level: the same press would be refused again, so the box goes for the rest of this run and the way forward stays.
 const noLevel = refused?.code === "SESSION_LEVEL_REQUIRED";
 return <Stack gap="xs" data-testid="run-message">
  <Title order={4}>{RUN.tellTitle}</Title>
  {!noLevel && <Textarea label={RUN.tellLabel} description={RUN.tellHelp} value={text} maxLength={RUN_MESSAGE_MAX} rows={3} onChange={event => { setText(event.currentTarget.value); }} data-testid="run-message-text" />}
  {!noLevel && <Group><Button size="xs" loading={tell.isPending} disabled={trimmed === ""} onClick={send} data-testid="run-message-send">{tell.isPending ? RUN.tellSending : RUN.tellSend}</Button></Group>}
  {sent.map((one, index) => <Text key={`m${String(index)}`} size="sm" role="status" data-testid="run-message-sent" data-state={one.answer.state}>
   <Text span fw={600}>{one.answer.state === "not_delivered" ? RUN.tellNotDelivered : one.answer.state === "queued" ? RUN.tellQueued : RUN.tellDelivered}</Text>{one.answer.reason === undefined ? "" : ": "}{one.answer.reason === undefined ? null : <VisibleText text={one.answer.reason} />} <Text span c="dimmed"><VisibleText text={one.text} /></Text>
  </Text>)}
  {unknown && <Alert color="yellow" title={WORDS.notConfirmed} role="alert" data-testid="run-message-unknown"><Text size="sm">{RUN.tellUnknown}</Text></Alert>}
  {refused !== undefined && <Alert color="red" role="alert" data-testid="run-message-refused"><Stack gap={2}><Text size="sm"><VisibleText text={refused.message} /></Text>{noLevel && <Text size="sm" data-testid="run-message-stop-first">{RUN.tellStopFirst}</Text>}</Stack></Alert>}
  {tell.isError && !unknown && refused === undefined && <Alert color="red" role="alert" data-testid="run-message-failed"><Text size="sm">{RUN.tellFailed}</Text></Alert>}
 </Stack>;
}

/** The end of the run in Code's fixed words: what each repository proved, and what a person does next. Cloud words only the labels. */
/** A skipped step reads quiet and neutral, with what it waits for, so it cannot be mistaken for a failure; a step that ran is said plainly. */
const muted = (words: string, skipped: boolean, waiting: string | undefined) => skipped ? <Text span size="sm" c="dimmed">{waiting === undefined ? words : RUN.skippedWaiting(waiting)}</Text> : words;
export function ReportBlock({ report, saved, inline, waiting, savedRepos, skipNext = false }: { report: RunReport; /** The page's one status line already says what to do next (a secret to add): the report's own "what to do next" is not said again. */ skipNext?: boolean; /** Repositories whose setup is saved now: Code's "Save" step for one is done and is not said again (the report was written before the save). */ savedRepos?: ReadonlySet<string>; /** Repositories whose next step is drawn in place above (a package token): not said again here. */ inline?: ReadonlySet<string>; /** What a repository waits for ("a package token"): said where a step was skipped. */ waiting?: ReadonlyMap<string, string>; /** Per repository, when and how its setup was saved (the saved revision's own words), said beside Code's "saved earlier" count. */ saved?: ReadonlyMap<string, string> }) {
 const next = report.actionRequired.filter(action => !(action.fix === "ask" && inline?.has(action.repo) === true) && !(action.fix === "save" && savedRepos?.has(action.repo) === true));
 return <Stack gap="sm" data-testid="run-report">
  <Title order={4}>{RUN.reportTitle}</Title>
  {report.validation.length > 0 && <Table.ScrollContainer minWidth={520}><Table verticalSpacing="xs" data-testid="run-report-table">
   <Table.Thead><Table.Tr><Table.Th>{WORDS.repo}</Table.Th><Table.Th>{RUN.reportInstall}</Table.Th><Table.Th>{RUN.reportChecks}</Table.Th><Table.Th>{RUN.reportCopy}</Table.Th><Table.Th>{RUN.reportSources}</Table.Th></Table.Tr></Table.Thead>
   <Table.Tbody>{report.validation.map(row => <Table.Tr key={row.repo} data-testid={`run-report-${row.repo}`}>
    <Table.Td fw={600}><VisibleText text={row.repo} /></Table.Td>
    <Table.Td>{muted(RUN.install[row.install] ?? RUN.install["not_run"]!, row.install === "not_checked" || row.install === "not_run", waiting?.get(row.repo))}</Table.Td>
    <Table.Td>{muted(RUN.checks(row.checks.passed, row.checks.total, row.checks.failed, row.checks.slow, row.checks.notRun), row.checks.total > 0 && row.checks.passed === 0 && row.checks.failed === 0 && row.checks.slow === 0 && row.checks.notRun === row.checks.total, undefined)}</Table.Td>
    <Table.Td>{muted(RUN.cleanCopy[row.cleanCopy]!, row.cleanCopy === "not_checked", undefined)}</Table.Td>
    <Table.Td>{row.sources === "" ? <VisuallyHidden>none</VisuallyHidden> : <VisibleText text={row.sources} />}{saved?.get(row.repo) !== undefined && /saved/iu.test(row.sources) && <Text size="xs" c="dimmed" data-testid={`run-report-saved-${row.repo}`}>Setup {saved.get(row.repo)}.</Text>}</Table.Td>
   </Table.Tr>)}</Table.Tbody>
  </Table></Table.ScrollContainer>}
  {skipNext ? null : report.actionRequired.every(action => action.fix === "save" && savedRepos?.has(action.repo) === true) ? <Text size="sm" data-testid="run-report-nothing">{RUN.reportNothing}</Text>
   : next.length === 0 ? null
   : <Stack gap={4} data-testid="run-report-actions"><Text size="sm" fw={600}>{RUN.reportNext}</Text>{next.map((action, index) => <Text key={`${action.repo}:${String(index)}`} size="sm" data-fix={action.fix} data-testid={`run-action-${action.repo}`}>
    <Text span fw={600}><VisibleText text={action.repo} /></Text> <Text span c="dimmed">({RUN.fix[action.fix]})</Text> <VisibleText text={codeWords(action.words)} />
   </Text>)}</Stack>}
 </Stack>;
}
