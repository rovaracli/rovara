// ONE-PLAN 1213 (TODAY-AND-TASK-UX-1213 section 4.3): the Ask tab of the task page's side panel. A question box whose answer is written by AI from this task's own data: it changes nothing, it is never on the page body, and it says so.
// Ported from the old page's `AskPanel.tsx` (same calls, same safety): the question is sent once from the browser, the same request id is the same Ask, and the answer is untrusted text shown as plain text, never as markup. The server decides
// who may ask and how often; every refusal is its own sentence. Answers stack for this visit to the page (Code serves an answer by its id, not a list), so they are kept by the page, not by this tab: closing the panel does not lose them.
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Box, Group, Paper, Stack, Text, VisuallyHidden } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { ASK_ANSWER_LABEL, ASK_QUESTION_MAX_CHARS } from "@agentx/contracts/web";
import { useAppHost } from "../../host.js";
import { createSessionAskApi } from "../../api/session-ask.js";
import { ApiError } from "../../api/errors.js";
import { Button } from "../../design/Button.js";
import { TextArea } from "../../design/TextArea.js";
import { VisibleText } from "../../design/VisibleText.js";
import { ASK_WORDS } from "./side-panel-words.js";
import { RULE } from "./links.js";

/** One question of this visit: the words, the request id that makes a resend the same Ask, and (once the server queued it) its id. */
export interface AskEntry { key: string; question: string; requestId: string; askId?: string | undefined; sending?: boolean | undefined; error?: string | undefined; /** The server answered "failed" for it: its id is spent (the server replays a failed Ask), so asking again needs a new one. */ failed?: boolean | undefined }

function AnswerView({ sessionId, entry, onFailed, onAnswered, onRetry }: { sessionId: string; entry: AskEntry; onFailed: () => void; onAnswered: () => void; onRetry: () => void }) {
 const host = useAppHost(), api = useMemo(() => createSessionAskApi(host), [host]), askId = entry.askId;
 // Polls only while the server says the Ask is queued. Any error (a 404, a steady 5xx) or a state this page does not know stops it; "Try again" reads once more.
 const status = useQuery({
  queryKey: ["session", sessionId, "ask", askId], enabled: askId !== undefined, retry: false, refetchOnWindowFocus: false,
  queryFn: () => api.status(sessionId, askId!), refetchInterval: current => (current.state.status !== "error" && current.state.data?.state === "queued" ? 2000 : false),
 });
 const state = askId === undefined || status.isError ? undefined : status.data?.state;
 const waiting = entry.sending === true || (askId !== undefined && !status.isError && (status.data === undefined || state === "queued"));
 const unreadable = askId !== undefined && !status.isError && status.data !== undefined && state !== "queued" && state !== "answered" && state !== "failed";
 useEffect(() => { if (state === "answered") onAnswered();if (state === "failed") onFailed(); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps -- once per state
 return <Stack gap={6} data-testid="ask-entry">
  <Text size="sm" fw={600}><Text span inherit c="dimmed" fw={400}>{ASK_WORDS.youSaid}: </Text><VisibleText text={entry.question} /></Text>
  {waiting && <Text size="sm" c="dimmed" role="status">{ASK_WORDS.working}</Text>}
  {entry.error !== undefined && <Text size="sm" role="alert"><VisibleText text={entry.error} /> <Button variant="quiet" onClick={onRetry}>{ASK_WORDS.tryAgain}</Button></Text>}
  {askId !== undefined && (status.isError || unreadable) && <Text size="sm" role="alert">{status.error instanceof ApiError ? <VisibleText text={status.error.message} /> : ASK_WORDS.couldNotRead} <Button variant="quiet" onClick={() => { void status.refetch(); }}>{ASK_WORDS.tryAgain}</Button></Text>}
  {state === "failed" && <Text size="sm" role="alert" data-testid="ask-failed">{ASK_WORDS.failed} <Button variant="quiet" onClick={onRetry}>{ASK_WORDS.tryAgain}</Button></Text>}
  {state === "answered" && <Paper withBorder p={10} bg="var(--rv-bg-raised)" data-testid="ask-answer">
   {status.data?.answer !== undefined && <Text size="sm" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><VisibleText text={status.data.answer} /></Text>}
   <Text size="xs" c="dimmed" mt={6} data-testid="ask-label"><VisibleText text={ASK_ANSWER_LABEL} /></Text>
  </Paper>}
 </Stack>;
}

export function AskTab({ sessionId, entries, setEntries, starters }: { sessionId: string; entries: AskEntry[]; setEntries: Dispatch<SetStateAction<AskEntry[]>>; starters: readonly string[] }) {
 const host = useAppHost(), api = useMemo(() => createSessionAskApi(host), [host]);
 const [question, setQuestion] = useState(""), [said, setSaid] = useState(""), sending = useRef(false), end = useRef<HTMLDivElement>(null);
 const patch = (key: string, over: Partial<AskEntry>) => { setEntries(previous => previous.map(entry => (entry.key === key ? { ...entry, ...over } : entry))); };
 async function send(entry: AskEntry) {
  patch(entry.key, { sending: true, error: undefined });
  try { const queued = await api.ask(sessionId, { requestId: entry.requestId, question: entry.question });patch(entry.key, { askId: queued.askId, sending: false }); }
  catch (failure) { patch(entry.key, { sending: false, error: failure instanceof ApiError && failure.message !== "" ? failure.message : ASK_WORDS.couldNotAsk }); }
  finally { sending.current = false; }
 }
 function ask(text: string) {
  const trimmed = text.trim();
  if (trimmed === "" || sending.current) return;
  sending.current = true;
  // The same question again is the same Ask (the same request id: the server answers it once) unless the last one failed; a new question is a new Ask.
  const last = [...entries].reverse().find(one => one.question === trimmed);
  const entry: AskEntry = { key: crypto.randomUUID(), question: trimmed, requestId: last !== undefined && last.failed !== true ? last.requestId : crypto.randomUUID(), sending: true };
  setEntries(previous => [...previous, entry]);setQuestion("");
  void send(entry);
 }
 // A question that never reached the server is sent again with the same id (the same Ask); one the server answered "failed" is replayed by the server, so it needs a new id.
 function retry(entry: AskEntry, failedAtServer: boolean) {
  if (sending.current) return;
  sending.current = true;
  const next: AskEntry = failedAtServer ? { ...entry, requestId: crypto.randomUUID(), askId: undefined, failed: false } : { ...entry, askId: undefined };
  setEntries(previous => previous.map(one => (one.key === entry.key ? next : one)));
  void send(next);
 }
 useEffect(() => { end.current?.scrollIntoView?.({ block: "nearest" }); }, [entries.length]);
 return <Stack gap={12} data-testid="ask-panel">
  <Stack gap={2}><Text component="h3" size="sm" fw={600}>{ASK_WORDS.title}</Text><Text size="xs" c="dimmed">{ASK_WORDS.what}</Text></Stack>
  {entries.length === 0 && starters.length > 0 && <Group gap={8} role="group" aria-label="Questions to start with" data-testid="ask-starters">{starters.map(starter => <Button key={starter} variant="secondary" onClick={() => { ask(starter); }}>{starter}</Button>)}</Group>}
  {entries.length > 0 && <Stack gap={14} pt={4} style={{ borderTop: RULE }}>{entries.map(entry => <AnswerView key={entry.key} sessionId={sessionId} entry={entry} onAnswered={() => { setSaid(ASK_WORDS.ready + " " + entry.key); }} onFailed={() => { patch(entry.key, { failed: true }); }} onRetry={() => { retry(entry, entry.error === undefined); }} />)}<div ref={end} /></Stack>}
  <VisuallyHidden role="status" aria-live="polite" data-testid="ask-announce">{said === "" ? "" : ASK_WORDS.ready}</VisuallyHidden>
  <form onSubmit={event => { event.preventDefault();ask(question); }}>
   <Stack gap={8}>
    <TextArea label={ASK_WORDS.questionLabel} maxLength={ASK_QUESTION_MAX_CHARS} value={question} onChange={event => { setQuestion(event.target.value); }} />
    <Box><Button type="submit" variant="primary" disabled={question.trim() === ""}>{ASK_WORDS.send}</Button></Box>
   </Stack>
  </form>
  <Text size="xs" c="dimmed">{ASK_WORDS.changeTheWork}</Text>
 </Stack>;
}
