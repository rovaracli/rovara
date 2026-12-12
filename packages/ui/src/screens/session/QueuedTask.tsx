import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { Group, Paper, Stack, Text } from "@mantine/core";
import { paths } from "../../paths.js";
import { queuedConfirmation } from "@agentx/contracts/web";
import { createSessionActions } from "../../api/session-actions.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";
import type { QueueHolder } from "../../api/work.js";

/** What the person is told when Cancel did not go through: the task keeps waiting, and nothing was spent either way. */
export const CANCEL_FAILED_WORDS = "Couldn't cancel this task. It is still waiting. Try again.";
/** Said once a waiting task is cancelled. */
export const CANCELLED_WORDS = "Cancelled. Nothing was spent.";
/** What a waiting task costs. */
export const NOTHING_SPENT_WHILE_WAITING = "Nothing is spent while it waits.";

/** "Ahead of it: A, B": the titles of the tasks in front of this one, at most three named and the rest counted. */
export function aheadWords(titles: readonly string[]): string | undefined {
 if (titles.length === 0) return undefined;
 const shown = titles.slice(0, 3).map(title => (title.length > 60 ? title.slice(0, 57) + "..." : title));
 return "Ahead of it: " + shown.join(", ") + (titles.length > 3 ? " and " + String(titles.length - 3) + " more" : "");
}

/** Cancels a waiting task: free, at any time, one press. The task's session carries the cancel (`stop`), which Code answers for a waiting task by taking it out of the line. */
export function CancelQueuedButton({ sessionId, onCancelled, variant = "secondary" }: { sessionId: string; onCancelled?: () => void; variant?: "secondary" | "danger" }) {
 const host = useAppHost(), query = useQueryClient(), api = useMemo(() => createSessionActions(host), [host]);
 const [busy, setBusy] = useState(false), [error, setError] = useState<string>(), sending = useRef(false);
 async function cancel() {
  if (sending.current) return;
  sending.current = true;setBusy(true);setError(undefined);
  try {
   await api.stop(sessionId);
   await Promise.all([query.invalidateQueries({ queryKey: ["live"] }), query.invalidateQueries({ queryKey: ["work"] }), query.invalidateQueries({ queryKey: ["project"] }), query.invalidateQueries({ queryKey: ["session", sessionId] })]);
   onCancelled?.();
  } catch {
   setError(CANCEL_FAILED_WORDS);
  } finally { sending.current = false;setBusy(false); }
 }
 return <>
  <Button variant={variant} busy={busy} onClick={() => { void cancel(); }} data-testid="queued-cancel">Cancel</Button>
  {error !== undefined && <Text component="p" size="sm" c="dimmed" role="alert" data-testid="queued-cancel-error">{error}</Text>}
 </>;
}

/** A Live tile of a task that waits in its person's line (Code 1.21): the tile carries its place; one an older server sent says "Queued" with the cancel offered as Stop. */
export const isQueuedTile = (tile: { status: string; statusWords: string; actions: readonly string[]; queuePosition?: number | undefined }): boolean =>
 tile.queuePosition !== undefined || (tile.status === "waiting" && tile.statusWords === "Queued" && tile.actions.includes("stop"));

/** The start box once its task was accepted into the person's line: where it stands, that it starts by itself, and Cancel. */
export function QueuedStartNotice({ sessionId, position, aheadOf, onCancelled }: { sessionId: string | undefined; position: number; aheadOf: readonly string[]; onCancelled: () => void }) {
 const ahead = aheadWords(aheadOf);
 return <Paper withBorder p="md" radius="md" component="section" role="status" aria-label="Your task is queued" data-testid="start-queued">
  <Stack gap="xs">
   <Text fw={600} data-testid="start-queued-line"><VisibleText text={queuedConfirmation(position)} /></Text>
   <Text size="sm" c="dimmed">It starts by itself when one of your tasks finishes. {NOTHING_SPENT_WHILE_WAITING}</Text>
   {ahead !== undefined && <Text size="sm" c="dimmed" data-testid="start-queued-ahead"><VisibleText text={ahead} /></Text>}
   {sessionId !== undefined && <Group gap="sm"><CancelQueuedButton sessionId={sessionId} onCancelled={onCancelled} /><Link to={"/s/" + sessionId} data-testid="start-queued-open">Open task</Link></Group>}
  </Stack>
 </Paper>;
}

/** The most tasks one queued notice names. */
export const QUEUE_HOLDERS_SHOWN = 5;

/** The tasks that hold the person's places and wait on them (Code's `queue.holders`, `queue.holding` on the task read), each with a link to its page: what to open to free a place. Nothing when none waits on them or Code sent none (an older Code). */
export function QueueHolders({ holders, mine }: { holders: readonly QueueHolder[] | undefined; /** Whether the reader is the person whose line it is: the holders are theirs alone. */ mine: boolean }) {
 if (!mine) return null;
 const waiting = (holders ?? []).filter(holder => holder.needsPerson), shown = waiting.slice(0, QUEUE_HOLDERS_SHOWN);
 if (shown.length === 0) return null;
 return <Stack gap={4} data-testid="queued-holders">
  <Text size="sm" c="dimmed">Waiting on you:</Text>
  <ul style={{ margin: 0, paddingInlineStart: "1.25rem" }}>{shown.map(holder => <li key={holder.taskId}><Text component="span" size="sm"><VisibleText text={holder.title} /></Text>{holder.sessionId !== undefined && /^ses_[0-9a-z]{20}$/u.test(holder.sessionId) && <>{" "}<Link to={paths.session(holder.sessionId)} data-testid="queued-holder-open" aria-label={"Open " + holder.title}>Open</Link></>}</li>)}</ul>
  {waiting.length > shown.length && <Text size="sm" c="dimmed">and {String(waiting.length - shown.length)} more</Text>}
 </Stack>;
}
