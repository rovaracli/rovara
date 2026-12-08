import type { ReactNode } from "react";
import { Button, type ButtonProps } from "../../design/Button.js";
import { visibleText } from "../../design/VisibleText.js";
import type { TaskRetryEntry } from "./task-slots.js";

// A press of Retry on the Now bar or the notice answers beside the button that was pressed: "Retrying…" from the press until the page shows a change or the request
// fails, then Code's answer, never only in the header's controls (a person reading the bar does not see them).
export const RETRYING_LABEL = "Retrying…";
export const TRY_AGAIN_LABEL = "Try again";
/** Said under the button once Code accepted the retry, until the task's next update shows. */
export const RETRY_ASKED_WORDS = "Retry asked; Rovara is starting the step.";
/** Said when the accepted retry has shown no change for a while. */
export const RETRY_LATE_WORDS = "Rovara hasn't shown a change yet. Check again in a moment.";
export const RETRY_FAILED_LEAD = "Retry didn't go through.";

/** Whether a press is under way: sent, or accepted and waiting for the page to move. */
export const retryWorking = (entry: TaskRetryEntry): boolean => entry.progress?.phase === "pending" || entry.progress?.phase === "asked";

/** The page's Retry as a button: pending and disabled while a press is under way, and "Try again" after one failed. `label` is the button's own words (named for the step). */
export function RetryButton({ entry, label, variant = "primary" }: { entry: TaskRetryEntry; label: ReactNode; variant?: ButtonProps["variant"] }) {
 const working = retryWorking(entry);
 return <Button variant={variant} disabled={entry.disabled || working} pending={working} pendingLabel={RETRYING_LABEL} {...(entry.disabled && !working && entry.why !== undefined ? { lockedReason: entry.why } : {})} onClick={entry.onSelect}>{entry.progress?.phase === "failed" ? TRY_AGAIN_LABEL : label}</Button>;
}

/** What the press says under its button: that Retry was asked, that the page has not caught up, or why it failed (with a way to check when the outcome is not known). */
export function RetryNote({ entry }: { entry: TaskRetryEntry }) {
 const progress = entry.progress;
 if (progress === undefined) return null;
 if (progress.phase === "idle" || progress.phase === "pending") return null;
 if (progress.phase === "asked") return <p role="status" data-testid="retry-asked">{RETRY_ASKED_WORDS}</p>;
 const check = entry.onCheck === undefined ? null : <Button variant="quiet" onClick={entry.onCheck}>Check again</Button>;
 if (progress.phase === "late") return <p role="status" data-testid="retry-late">{RETRY_LATE_WORDS} {check}</p>;
 if (progress.phase !== "failed") return null;
 return <p role="status" data-testid="retry-failed">{visibleText(`${RETRY_FAILED_LEAD} ${progress.words}`)} {entry.disabled ? check : null}</p>;
}
