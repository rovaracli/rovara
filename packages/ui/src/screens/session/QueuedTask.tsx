import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { Button as MantineButton, Group, Paper, Stack, Text } from "@mantine/core";
import { paths } from "../../paths.js";
import { useProject } from "../../api/projects.js";
import { placeInLine, queuedConfirmation, queuedLine } from "@agentx/contracts/web";
import { createSessionActions } from "../../api/session-actions.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";
import { RAISE_LIMIT_WORDS } from "./TaskEndedNotice.js";

/** The same line for someone reading another person's task (an admin): nothing says "your". */
const queuedLineForOthers = (position: number): string => `Queued: starts when a place frees up (${placeInLine(position)} in line)`;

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

/** The task page of a task that waits: its place in line (Code's own sentence as sent when its task read carries `queue.words`, else the line Cloud words from the place), the tasks ahead of it, and Cancel for the person who may cancel it. */
export function QueuedTaskNotice({ sessionId, position, words, aheadOf, canCancel, mine }: { sessionId: string; position: number; words?: string | undefined; aheadOf: readonly string[]; canCancel: boolean; mine: boolean }) {
 const ahead = aheadWords(aheadOf);
 return <Paper withBorder p="md" radius="md" component="section" role="status" aria-label="This task is queued" data-testid="task-queued">
  <Stack gap="xs">
   <Text fw={600} data-testid="task-queued-line"><VisibleText text={words !== undefined && words.trim() !== "" ? words : mine ? queuedLine(position) : queuedLineForOthers(position)} /></Text>
   {ahead !== undefined && <Text size="sm" c="dimmed" data-testid="task-queued-ahead"><VisibleText text={ahead} /></Text>}
   <Text size="sm" c="dimmed">{NOTHING_SPENT_WHILE_WAITING} The cost estimate and limit shown when it was queued are kept. If a limit or a setting changes while it waits, it stops instead of spending more.</Text>
   {canCancel && <Group gap="sm"><CancelQueuedButton sessionId={sessionId} /></Group>}
  </Stack>
 </Paper>;
}

/**
 * A task that waited and was stopped at the re-check instead of starting: why, in Code's own words, that nothing was spent, who can change the limit (with a link to the project's Settings for someone who can), and Start again (the
 * project's start box with the task's text filled in, to read and send). Code closed the task when it stopped it, so there is nothing left to close.
 */
export function QueueStoppedNotice({ reason, project, title }: { reason: string; project: string | undefined; title: string }) {
 const overview = useProject(project), canEdit = overview.data?.you.canEditSettings === true;
 return <Paper withBorder p="md" radius="md" component="section" role="status" aria-label="This task did not start" data-testid="task-queue-stopped">
  <Stack gap="xs">
   <Text fw={600}>Didn't start: <VisibleText text={reason.replace(/[.\s]+$/u, "")} /></Text>
   <Text size="sm" c="dimmed">Nothing was spent. The task was closed. {RAISE_LIMIT_WORDS}{canEdit && project !== undefined ? <Link to={paths.project(project) + "?tab=settings"} data-testid="queue-settings-link">Settings</Link> : "Settings"}.</Text>
   {project !== undefined && <Group gap="sm"><MantineButton component={Link} to={paths.project(project) + "?text=" + encodeURIComponent(title.slice(0, 300))} variant="default" data-testid="queue-start-again">Start again</MantineButton></Group>}
  </Stack>
 </Paper>;
}

/** A task that started from the line by itself. */
export function QueuedStartedNotice({ mine }: { mine: boolean }) {
 return <Text component="p" size="sm" c="dimmed" role="status" data-testid="task-queued-started">{mine ? "Your queued task started." : "This queued task started."} It waited in line for a free place.</Text>;
}


/** A queued task that started under a limit lowered while it waited: Code's own sentence, shown as sent ("The limit changed to $X while it waited; it runs under $X."). */
export function LimitLoweredNotice({ words }: { words: string }) {
 return <Text component="p" size="sm" role="status" data-testid="task-limit-lowered"><VisibleText text={words} /></Text>;
}
