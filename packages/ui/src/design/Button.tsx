import { useId, type ComponentProps } from "react";
import { useDesktopControls, type DesktopButtonVariant } from "./desktop-controls.js";
import { LinkedText } from "../screens/task-view/LinkedText.js";
import { SIGN_IN_AGAIN_TO_DECIDE, keepsWorkingWhenEnded, useSignInEnded } from "./sign-in-ended.js";
import "./parts/chips-buttons.css";

export interface ButtonProps extends ComponentProps<"button"> {
 busy?: boolean;
 /** This is the button that was pressed and its work is running: it shows a spinner and `pendingLabel` (its own words if none). Other buttons of the same work only use `busy`. */
 pending?: boolean;
 pendingLabel?: string;
 variant?: DesktopButtonVariant;
 lockedReason?: string;
}
export function Button({ busy = false, pending = false, pendingLabel, variant = "secondary", lockedReason, disabled, className = "", children, "aria-describedby": describedBy, ...props }: ButtonProps) {
 const { Button: Control } = useDesktopControls();
 const reasonId = useId();
 const locked = lockedReason !== undefined;
 // The sign-in ended (mocks 12-11 frame 05): every action but a quiet or opening one is greyed, with the reason beside it. Reading stays open.
 const endedLock = useSignInEnded().ended && !locked && !keepsWorkingWhenEnded({ "data-sign-in-ended": (props as Record<string, unknown>)["data-sign-in-ended"] });
 const button = <Control type="button" {...props} disabled={disabled || busy || pending || locked || endedLock} aria-busy={busy || pending || undefined} aria-describedby={locked || endedLock ? [describedBy, reasonId].filter(Boolean).join(" ") : describedBy} data-locked={locked || undefined} data-ended-lock={endedLock || undefined} data-rv-button-variant={variant} className={`rv-button rv-button-${variant} ${className}`}>
  {locked && <svg className="rv-button-lock" aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="10" height="7" rx="1" /><path d="M5 7V5a3 3 0 0 1 6 0v2" /></svg>}{pending && <span data-rv-spinner="" aria-hidden="true" />}{pending && pendingLabel !== undefined ? pendingLabel : children}
 </Control>;
 // Keep the button mounted when its lock changes, preserving focus and refs.
 return <span className="rv-button-with-reason">{button}{locked && <span id={reasonId} className="rv-button-locked-reason">Locked: <LinkedText text={lockedReason} /></span>}{endedLock && <span id={reasonId} data-ended-reason="">{SIGN_IN_AGAIN_TO_DECIDE}</span>}</span>;
}
