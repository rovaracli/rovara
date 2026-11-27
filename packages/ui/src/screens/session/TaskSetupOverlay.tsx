import { useEffect, useState } from "react";
import { BlockingProgress } from "../../design/BlockingProgress.js";

export const SETUP_TITLE = "Setting up your task";
/** The one step Code reports before a task's first stage: its workspace (the repository and its dev container) is being prepared. */
export const SETUP_STEP = "Getting the repository and its dev container ready";
/** Code serves no setup percentage: the bar is the time since the task started against the usual setup time, and the screen says so. */
export const SETUP_NOTE = "Estimated from the usual setup time of 2 to 3 minutes. This screen closes by itself when the workspace is ready.";
export const SETUP_FAILED = "The task stopped before its workspace was ready. Open the task to see what Rovara reported.";
export const SETUP_UNREAD = "Rovara couldn't check on this task. Nothing was changed.";
export const SETUP_ESCAPE = "Show the task";
/** How often the page reads the task again while it is set up, in case a realtime notice is missed. */
export const SETUP_POLL_MS = 5_000;
const USUAL_MS = 180_000;

/**
 * The bar's position, from how long the task has been setting up: 90% at the usual setup time, then a slow creep to 95%. It never reaches 100%
 * on time alone; only the task leaving "starting" ends it.
 */
export function setupPercent(elapsedMs: number): number {
 const elapsed = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0);
 return Math.floor(90 * Math.min(1, elapsed / USUAL_MS) + 5 * Math.min(1, Math.max(0, elapsed - USUAL_MS) / (2 * USUAL_MS)));
}

export type TaskSetupState = { shown: false } | { shown: true; kind: "running"; percent: number } | { shown: true; kind: "failed" | "unread" };

/**
 * Whether a task that is not set up yet covers the page. It shows while the session reads "starting", closes by itself when the task moves on,
 * and turns into an error when the task fails during setup or the page can no longer read it. A task already failed when the page opened is not
 * covered: the screen is only for setup the page saw happening.
 */
export function useTaskSetup({ status, createdAt, readFailed, visible, refresh }: { status: string | undefined; createdAt: string | undefined; readFailed: boolean; visible: boolean; refresh: () => void }): TaskSetupState & { dismiss: () => void } {
 const starting = status === "starting" && !readFailed;
 const [seen, setSeen] = useState(false), [dismissed, setDismissed] = useState(false), [now, setNow] = useState(() => Date.now());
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
 const dismiss = () => setDismissed(true);
 if (starting) return { shown: true, kind: "running", percent: setupPercent(now - (createdAt === undefined ? now : Date.parse(createdAt))), dismiss };
 if (!seen || dismissed) return { shown: false, dismiss };
 if (readFailed) return { shown: true, kind: "unread", dismiss };
 if (status === "failed") return { shown: true, kind: "failed", dismiss };
 return { shown: false, dismiss };
}

/** The task page's setup screen. `onRetry` reads the task again; a failed setup offers no Retry, because Code serves no way to retry one. */
export function TaskSetupOverlay({ state, onRetry, retrying }: { state: TaskSetupState & { dismiss: () => void }; onRetry: () => void; retrying: boolean }) {
 if (!state.shown) return null;
 const escape = { label: SETUP_ESCAPE, onClick: state.dismiss };
 if (state.kind === "running") return <BlockingProgress open title={SETUP_TITLE} step={SETUP_STEP} percent={state.percent} note={SETUP_NOTE} />;
 return <BlockingProgress open title={SETUP_TITLE} step={SETUP_STEP} percent={0} escape={escape}
  error={state.kind === "unread" ? { message: SETUP_UNREAD, onRetry, retrying } : { message: SETUP_FAILED }} />;
}
