import { useEffect, useRef } from "react";
import { Dialog as R } from "radix-ui";
import { Button } from "./Button.js";
import { VisibleText } from "./VisibleText.js";
import "./parts/blocking-progress.css";

export interface BlockingProgressProps {
 /** While true the screen is covered and nothing behind it can be reached. Set it false to dismiss. */
 open: boolean;
 /** What the long task is, as a heading: "Setting up your task". */
 title: string;
 /** The step running now: "Getting the repository and its dev container ready". */
 step: string;
 /** 0 to 100. Clamped and rounded for display. */
 percent: number;
 /** A line under the bar, for example how the percentage was worked out. */
 note?: string;
 /** The task failed: the bar is replaced by this message and, when there is something to try again, a Retry button. */
 error?: { message: string; onRetry?: (() => void) | undefined; retrying?: boolean; retryLabel?: string };
 /** A second way out of the error, for when Retry is not the answer (for example "Show the task"). Only drawn with an error. */
 escape?: { label: string; onClick: () => void };
}

const clamp = (percent: number) => Math.min(100, Math.max(0, Number.isFinite(percent) ? Math.round(percent) : 0));

/**
 * A full-screen blocking progress screen, like an operating system's setup screen: a step label, a progress bar and a percentage while a long task runs.
 * It is a modal Radix dialog with no close control: focus stays inside, the rest of the app is hidden from assistive technology and takes no pointer input,
 * and Escape and outside presses do nothing. The owner dismisses it (`open={false}`) when the task completes.
 */
export function BlockingProgress({ open, title, step, percent, note, error, escape }: BlockingProgressProps) {
 const shown = clamp(percent), retry = useRef<HTMLButtonElement>(null), way = useRef<HTMLButtonElement>(null), failed = error !== undefined;
 // A failure moves focus to Retry (or the way out, when there is nothing to retry) so the keyboard lands on the thing to do.
 useEffect(() => { if (failed) (retry.current ?? way.current)?.focus(); }, [failed]);
 const block = (event: Event) => event.preventDefault();
 return <R.Root open={open} modal>
  <R.Portal>
   <R.Overlay className="rv-blocking-progress-backdrop" data-testid="blocking-progress-backdrop" />
   <R.Content className="rv-blocking-progress" data-testid="blocking-progress" data-state-kind={failed ? "error" : "running"} aria-busy={!failed} onEscapeKeyDown={block} onPointerDownOutside={block} onInteractOutside={block} onFocusOutside={block}>
    <div className="rv-blocking-progress-panel">
     <R.Title className="rv-blocking-progress-title"><VisibleText text={title} /></R.Title>
     <R.Description className="rv-blocking-progress-step" data-testid="blocking-progress-step"><VisibleText text={failed ? "Stopped: " + step : step} /></R.Description>
     {failed
      ? <div className="rv-blocking-progress-error">
         <p role="alert" data-testid="blocking-progress-error"><VisibleText text={error.message} /></p>
         <div className="rv-blocking-progress-actions">
          {error.onRetry !== undefined && <Button ref={retry} variant="primary" busy={error.retrying ?? false} data-testid="blocking-progress-retry" onClick={error.onRetry}>{error.retryLabel ?? "Retry"}</Button>}
          {escape !== undefined && <Button ref={way} variant={error.onRetry === undefined ? "primary" : "quiet"} data-testid="blocking-progress-escape" onClick={escape.onClick}><VisibleText text={escape.label} /></Button>}
         </div>
        </div>
      : <>
         <div className="rv-blocking-progress-bar" role="progressbar" aria-label={step} aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown} aria-valuetext={String(shown) + "%"} data-testid="blocking-progress-bar">
          <span className="rv-blocking-progress-fill" style={{ width: String(shown) + "%" }} />
         </div>
         <p className="rv-blocking-progress-percent" data-testid="blocking-progress-percent" aria-hidden="true">{shown}%</p>
         {note !== undefined && <p className="rv-blocking-progress-note"><VisibleText text={note} /></p>}
        </>}
    </div>
   </R.Content>
  </R.Portal>
 </R.Root>;
}
