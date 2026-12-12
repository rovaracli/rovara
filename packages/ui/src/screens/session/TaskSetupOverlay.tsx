import { useEffect, useState } from "react";
import { Button, Paper, Progress, Stack, Text } from "@mantine/core";
import { VisibleText } from "../../design/VisibleText.js";
import { GETTING_READY_WORDS } from "../../text/machine-start.js";

export const SETUP_TITLE = GETTING_READY_WORDS;
/** The one step Code reports before a task's first stage: its workspace (the repository and its dev container) is being prepared. */
export const SETUP_STEP = "Getting the repository and its dev container ready";
/** Code serves no setup percentage: the bar is the time since the task started against the usual setup time, and the screen says so. */
export const SETUP_NOTE = "Estimated from the usual setup time of 4 to 6 minutes. This closes by itself when the workspace is ready.";
/** Past the usual setup time the estimate has run out: the bar stops claiming a percentage and the panel says so. */
export const SETUP_LATE = "Taking longer than usual";
export const SETUP_LATE_NOTE = "Setup is still going. It can take a few more minutes. This closes by itself when the workspace is ready, and you can use the rest of the app meanwhile.";
/** What the panel says when a task it showed setting up has failed. The page cannot tell setup from a later step that failed (the task may have gone on to planning between two reads), so it never names setup (G1204-90). */
export const STOPPED_TITLE = "The task stopped";
export const SETUP_FAILED = "Open the task to see which step Rovara reported as failed.";
export const SETUP_UNREAD = "This page couldn't refresh, so the setup shown may be out of date. Nothing was changed.";
export const SETUP_UNREAD_CHECK = "Check again";
/** A failed read of a task being set up is tried once more on its own after this long, before the page says it couldn't refresh. */
export const SETUP_RETRY_MS = 3_000;
export const SETUP_ESCAPE = "Show the task";
/** How often the page reads the task again while it is set up, in case a realtime notice is missed. */
export const SETUP_POLL_MS = 5_000;
/** The bar reaches 90% at the usual setup time (5 minutes: a real setup takes 4 to 6, Batch 1205G, gap 22), so "Taking longer than usual" waits until 8. */
const USUAL_MS = 300_000;
export const SETUP_LATE_MS = 480_000;
/** Whether a setup that began `elapsedMs` ago has run past the usual setup time. */
export const setupIsLate = (elapsedMs: number): boolean => Number.isFinite(elapsedMs) && elapsedMs > SETUP_LATE_MS;

/**
 * The bar's position, from how long the task has been setting up: 90% at the usual setup time, then a slow creep to 95%. It never reaches 100%
 * on time alone; only the task leaving "starting" ends it.
 */
export function setupPercent(elapsedMs: number): number {
 const elapsed = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0);
 return Math.floor(90 * Math.min(1, elapsed / USUAL_MS) + 5 * Math.min(1, Math.max(0, elapsed - USUAL_MS) / (2 * USUAL_MS)));
}

export type TaskSetupState = { shown: false } | { shown: true; kind: "running"; percent: number; late: boolean; unread: boolean } | { shown: true; kind: "failed" };

/**
 * Whether a task that is not set up yet covers the page. It shows while the session reads "starting", closes by itself when the task moves on,
 * and turns into an error when the task fails during setup. A failed read is not a stopped task: the last known setup stays, and once one automatic retry (after `SETUP_RETRY_MS`)
 * has also failed, `unread` adds a quiet "couldn't refresh" notice. A task already failed when the page opened is not
 * covered: the screen is only for setup the page saw happening.
 */
export function useTaskSetup({ status, createdAt, readFailed, fetching = false, visible, refresh }: { /** The last known status: the current read's, or the last accepted one while a read is failing. */ status: string | undefined; createdAt: string | undefined; readFailed: boolean; /** A read is in flight (the automatic retry is not yet an answer). */ fetching?: boolean; visible: boolean; refresh: () => void }): TaskSetupState & { dismiss: () => void } {
 const starting = status === "starting";
 const [seen, setSeen] = useState(false), [dismissed, setDismissed] = useState(false), [now, setNow] = useState(() => Date.now()), [retried, setRetried] = useState(false);
 if (!readFailed && retried) setRetried(false);
 if (starting && !seen) setSeen(true);
 // A fresh setup (a retry elsewhere put the task back to "starting") shows again after an earlier error was dismissed.
 if (starting && dismissed) setDismissed(false);
 useEffect(() => {
  if (!starting) return;
  const tick = setInterval(() => setNow(Date.now()), 1_000);
  return () => clearInterval(tick);
 }, [starting]);
 useEffect(() => {
  if (!starting || !visible) return;
  const poll = setInterval(refresh, SETUP_POLL_MS);
  return () => clearInterval(poll);
 }, [starting, visible, refresh]);
 // The first failed read of a task being set up is asked again once, a few seconds later; only if that also fails does the page say it couldn't refresh.
 useEffect(() => {
  if (!starting || !readFailed || retried) return;
  const again = setTimeout(() => { setRetried(true);refresh(); }, SETUP_RETRY_MS);
  return () => clearTimeout(again);
 }, [starting, readFailed, retried, refresh]);
 const dismiss = () => setDismissed(true);
 if (starting) { const elapsed = now - (createdAt === undefined ? now : Date.parse(createdAt));return { shown: true, kind: "running", percent: setupPercent(elapsed), late: setupIsLate(elapsed), unread: readFailed && retried && !fetching, dismiss }; }
 if (!seen || dismissed) return { shown: false, dismiss };
 if (status === "failed") return { shown: true, kind: "failed", dismiss };
 return { shown: false, dismiss };
}

/**
 * The task page's setup panel. It sits in the page, inside the app's frame (the sidebar and header stay usable), and not over it: setup can take minutes and nothing about it needs the rest of the app locked.
 * `onRetry` reads the task again; a failed setup offers no Retry, because Code serves no way to retry one.
 */
export function TaskSetupOverlay({ state, onRetry, retrying }: { state: TaskSetupState & { dismiss: () => void }; onRetry: () => void; retrying: boolean }) {
 if (!state.shown) return null;
 if (state.kind === "running") {
  const late = state.late;
  return <Paper component="section" withBorder p="md" radius="md" aria-label={SETUP_TITLE} aria-busy data-testid="blocking-progress" data-state-kind="running">
   <Stack gap="xs">
    <Text component="h2" fw={600} fz="lg"><VisibleText text={SETUP_TITLE} /></Text>
    <Text size="sm" c="dimmed" data-testid="blocking-progress-step"><VisibleText text={late ? SETUP_LATE : SETUP_STEP} /></Text>
    {late
     ? <Progress value={100} animated striped aria-label={SETUP_LATE} data-testid="blocking-progress-bar" />
     : <><Progress value={state.percent} aria-label={SETUP_STEP} aria-valuenow={state.percent} aria-valuemin={0} aria-valuemax={100} data-testid="blocking-progress-bar" /><Text size="sm" ff="monospace" data-testid="blocking-progress-percent" aria-hidden="true">{String(state.percent)}%</Text></>}
    <Text size="xs" c="dimmed"><VisibleText text={late ? SETUP_LATE_NOTE : SETUP_NOTE} /></Text>
    {state.unread && <Text size="sm" c="dimmed" role="status" data-testid="blocking-progress-unread"><VisibleText text={SETUP_UNREAD + " "} /><Button size="compact-xs" variant="subtle" loading={retrying} onClick={onRetry} data-testid="blocking-progress-retry">{SETUP_UNREAD_CHECK}</Button></Text>}
   </Stack>
  </Paper>;
 }
 return <Paper component="section" withBorder p="md" radius="md" aria-label={STOPPED_TITLE} data-testid="blocking-progress" data-state-kind="error">
  <Stack gap="xs">
   <Text component="h2" fw={600} fz="lg"><VisibleText text={STOPPED_TITLE} /></Text>
   <Text role="alert" size="sm" data-testid="blocking-progress-error"><VisibleText text={SETUP_FAILED} /></Text>
   <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
    <Button size="xs" onClick={state.dismiss} data-testid="blocking-progress-escape">{SETUP_ESCAPE}</Button>
   </div>
  </Stack>
 </Paper>;
}
