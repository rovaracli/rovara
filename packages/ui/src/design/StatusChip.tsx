import { useId, type ReactNode } from "react";
import { VisibleText, visibleText } from "./VisibleText.js";
import "./parts/chips-buttons.css";
import { GETTING_READY_WORDS } from "../text/machine-start.js";

export type StatusChipState = "answered" | "queued" | "setting_up" | "needs_you" | "waiting_for" | "running" | "checking" | "ready_to_merge" | "done" | "closed" | "waiting" | "merged" | "stopped" | "limit_stopped" | "failed" | "blocked" | "could_not_run" | "not_run" | "didnt_finish" | "didnt_start" | "not_confirmed" | "unknown";
export type StatusChipProps = { state: Exclude<StatusChipState, "waiting_for"> } | { state: "waiting_for"; waitingFor: string };
const COPY = {
 queued: { label: "Queued", hue: "idle", icon: "clock", description: "Waiting in line. Starts by itself when a place frees up." },
 setting_up: { label: GETTING_READY_WORDS, hue: "running", icon: "setup", description: "Preparing the workspace. No code changed yet." },
 needs_you: { label: "Needs you", hue: "attention", icon: "alert", description: "Waiting for your decision or answer." },
 waiting_for: { label: "Waiting for", hue: "idle", icon: "person", description: "Someone else has to act. Quiet grey: amber is only for work you can resolve." },
 running: { label: "Running", hue: "running", icon: "activity", description: "Working. Nothing needed from you." },
 checking: { label: "Checking", hue: "running", icon: "search", description: "Running checks and reviews on the change." },
 ready_to_merge: { label: "Ready to merge", hue: "ok", icon: "tick", description: "Every required check and review is in for this version." },
 answered: { label: "Answered", hue: "ok", icon: "circle-tick", description: "Rovara answered the question. No code changed." },
 done: { label: "Done", hue: "ok", icon: "circle-tick", description: "Finished without a merge: an answer, or no change needed." },
 closed: { label: "Closed", hue: "idle", icon: "stop", description: "Closed by a person. No more work will run on it." },
 waiting: { label: "Waiting", hue: "idle", icon: "clock", description: "Paused at a step until something else happens. Nothing needed from you." },
 merged: { label: "Merged", hue: "ok", icon: "merge", description: "The change is in the base branch. Deploying is separate." },
 stopped: { label: "Stopped", hue: "idle", icon: "stop", description: "Stopped before it finished, by a person or by an interruption. Open it to continue or close it." },
 limit_stopped: { label: "Stopped: spending limit", hue: "idle", icon: "prohibited", description: "This task reached its spending limit and was stopped. A project admin, or a company owner or admin, can raise the limit." },
 failed: { label: "Failed", hue: "bad", icon: "cross", description: "The task's own work failed, for example a test." },
 blocked: { label: "Blocked", hue: "bad", icon: "prohibited", description: "Can't continue until something changes, such as a limit." },
 could_not_run: { label: "Could not run", hue: "idle", icon: "dash", description: "A check or step never ran. Not a pass and not a fail." },
 not_run: { label: "Not run", hue: "idle", icon: "dash", description: "A required review that hasn't happened. Says who can run it." },
 didnt_finish: { label: "Didn't finish", hue: "idle", icon: "dash", description: "A step started but stopped before it finished. It may have cost money. Not a pass and not a fail." },
 didnt_start: { label: "Didn't start", hue: "idle", icon: "dash", description: "Waited in line, then was stopped before it started. Nothing was spent." },
 not_confirmed: { label: "Not confirmed", hue: "idle", icon: "question", description: "Rovara didn't hear back about a request. Check asks what was recorded; nothing is sent again." },
 unknown: { label: "Unknown", hue: "idle", icon: "question", description: "Rovara can't confirm the state yet. It is checking." },
} as const;
const ICONS: Record<(typeof COPY)[StatusChipState]["icon"], ReactNode> = {
 clock: <><circle cx="8" cy="8" r="6" /><path d="M8 4v4l2.5 1.5" /></>,
 setup: <path d="M8 1v3m0 8v3M1 8h3m8 0h3" />,
 alert: <><circle cx="8" cy="8" r="6" /><path d="M8 4.5v4M8 11v.2" /></>,
 person: <><circle cx="8" cy="5" r="2.5" /><path d="M3 14c0-5 10-5 10 0" /></>,
 activity: <path d="M8 2a6 6 0 1 1-6 6" />,
 search: <><circle cx="6.5" cy="6.5" r="4.5" /><path d="m10 10 4 4" /></>,
 tick: <path d="m3 8 3 3 7-7" />,
 "circle-tick": <><circle cx="8" cy="8" r="6" /><path d="m4.5 8 2.5 2.5 4.5-5" /></>,
 merge: <><circle cx="4" cy="3" r="1.5" /><circle cx="4" cy="13" r="1.5" /><circle cx="12" cy="8" r="1.5" /><path d="M4 4.5v7M4 5c0 3 3 3 6.5 3" /></>,
 stop: <rect x="4" y="4" width="8" height="8" rx="1" />,
 cross: <path d="m4 4 8 8m0-8-8 8" />,
 prohibited: <><circle cx="8" cy="8" r="6" /><path d="m4 12 8-8" /></>,
 dash: <path d="M5 8h6" />,
 question: <><circle cx="8" cy="8" r="6" /><path d="M6 6a2 2 0 1 1 3 1.7C8 8.2 8 8.5 8 9M8 11v.2" /></>,
};

/** The chip's own label for a state (what it says and what a screen reader hears), for a caller that would otherwise say the same word beside it. */
export const statusChipLabel = (state: Exclude<StatusChipState, "waiting_for">): string => Object.hasOwn(COPY, state) ? COPY[state].label : COPY.unknown.label;

/** Presentation only: unknown inputs never imply a successful or ready state. */
export function StatusChip(props: StatusChipProps) {
 const id = useId();
 const state = Object.hasOwn(COPY, props.state) && (props.state !== "waiting_for" || (typeof props.waitingFor === "string" && props.waitingFor.trim().length > 0)) ? props.state : "unknown";
 const copy = COPY[state];
 const label = state === "waiting_for" && props.state === "waiting_for" ? `${copy.label} ${visibleText(props.waitingFor)}` : copy.label;
 return <span className="rv-status-chip-wrap">
  <span className="rv-status-chip" role="img" tabIndex={0} aria-label={label} aria-describedby={id} title={copy.description} data-state={state} data-hue={copy.hue}>
   <svg className="rv-status-chip-icon" data-icon={copy.icon} aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONS[copy.icon]}</svg>
   <VisibleText text={label} />
  </span>
  {/* Always available to assistive technology; native hover help cannot be clipped by a card. */}
  <span id={id} hidden>{copy.description}</span>
 </span>;
}
