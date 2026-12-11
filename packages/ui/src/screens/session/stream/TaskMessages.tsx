import { useRef, useState } from "react";
import { Group, Paper, Stack, Text } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import { TASK_MESSAGE_MAX_CHARS, type TaskMessageView } from "@agentx/contracts/web";
import { createTaskMessageApi } from "../../../api/task-messages.js";
import { ApiError } from "../../../api/errors.js";
import { useAppHost } from "../../../host.js";
import { Button } from "../../../design/Button.js";
import { TextArea } from "../../../design/TextArea.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { clockTime } from "../task-time.js";
import { MESSAGE_FAILED_WORDS, MESSAGE_LABEL, MESSAGE_NOTE, MESSAGE_PLACEHOLDER, MESSAGE_SEND, sizeWords, sourceWords, stateWords, type ShownMessage } from "./task-message-words.js";

/** One message a person sent to Rovara, as a line of the story: who, from where, what, and where it stands (Sent, then Seen 21:14). Everyone who can read the task sees it. */
export function MessageLine({ message, viewerId }: { message: ShownMessage; viewerId: string | undefined }) {
 const who = viewerId !== undefined && message.author.developerId === viewerId ? "You" : message.author.name, at = clockTime(message.at);
 return <li data-kind="sent-message" data-source={message.source} data-state={message.state}>
  <span data-mark="" aria-hidden="true" />
  <Stack gap={2} miw={0}>
   <Text size="sm"><strong><VisibleText text={who} /></strong> <Text span size="xs" c="dimmed" data-testid="message-source">{[sourceWords(message.source), at].filter(part => part !== undefined && part !== "").join(" · ")}</Text></Text>
   <Text size="md" data-testid="message-text"><VisibleText text={message.text} /></Text>
   <Text size="xs" c="dimmed" role="status" data-testid="message-state" data-waiting={message.state !== "seen" && message.state !== "answered" && message.detail !== undefined ? "" : undefined}>{stateWords(message)}</Text>
  </Stack>
 </li>;
}

/**
 * The box a person writes to Rovara in while it builds (Batch 1204AE). It sends a message, never a stop: Rovara keeps working and reads it at its next step (or live, if a step is running). Stop is a separate
 * button in the Now bar. Offered only by the page, and only while the task builds, Code takes messages and Code says this person may send (`canMessage`).
 */
export function TaskMessageBox({ sessionId, onSent, label = MESSAGE_LABEL }: { sessionId: string; onSent: (message: TaskMessageView | undefined) => void; /** The box's name; the task view passes "Ask for changes" where that button opens it. */ label?: string }) {
 const host = useAppHost(), query = useQueryClient(), [text, setText] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
 // One request id per message: a press that is repeated (a slow answer, a second click) is the same message, which Code saves once.
 const requestId = useRef<string | undefined>(undefined), pending = useRef(false);
 const tooLong = text.length > TASK_MESSAGE_MAX_CHARS, valid = text.trim().length > 0 && !tooLong;
 async function send() {
  if (!valid || pending.current) return;
  pending.current = true;setBusy(true);setError(undefined);
  requestId.current ??= crypto.randomUUID();
  try {
   const sent = await createTaskMessageApi(host).send(sessionId, { requestId: requestId.current, text });
   requestId.current = undefined;setText("");onSent(sent);
   void query.invalidateQueries({ queryKey: ["session", sessionId], exact: true });
  } catch (failure) { setError(failure instanceof ApiError && failure.message !== "" ? failure.message : MESSAGE_FAILED_WORDS); }
  finally { pending.current = false;setBusy(false); }
 }
 return <Paper component="form" withBorder p="sm" aria-label={label} data-testid="message-box" onSubmit={(event: React.FormEvent) => { event.preventDefault();void send(); }}>
  <Stack gap="xs">
   <TextArea label={label} value={text} rows={2} placeholder={MESSAGE_PLACEHOLDER} disabled={busy} onChange={event => { setText(event.target.value);requestId.current = undefined; }}
    {...(tooLong ? { error: "Too long. A message can be up to " + TASK_MESSAGE_MAX_CHARS.toLocaleString("en-US") + " characters." } : {})} />
   <Group gap="sm" wrap="wrap" align="center">
    <Text size="xs" c="dimmed" data-testid="message-size" data-over={tooLong ? "" : undefined}>{sizeWords(text.length, TASK_MESSAGE_MAX_CHARS)}</Text>
    <Text size="xs" c="dimmed" style={{ flex: "1 1 12rem", minWidth: 0 }}>{MESSAGE_NOTE}</Text>
    <Button type="submit" busy={busy} disabled={!valid || busy}>{MESSAGE_SEND}</Button>
   </Group>
   {error !== undefined && <Text size="sm" role="alert"><VisibleText text={error} /></Text>}
  </Stack>
 </Paper>;
}
