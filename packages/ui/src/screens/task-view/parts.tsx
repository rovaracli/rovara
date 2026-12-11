// ONE-PLAN 1210 (PLAN.md 7.6, 7.7, Appendix C.4 and C.5): the pieces at the top of the task page, drawn from Code's task view only. The status pill, the four-stage row, and the ACTION BOX: the verdict
// (Code's headline), one primary button, the proof in one line with "Not checked" one click away, and for a stop its cause, who can fix it and a button that works. Nothing here decides a status or an action.
import { useEffect, useId, useRef, useState } from "react";
import type { OneTaskView, ProofSummary, TaskViewAction, TypedStop } from "@agentx/contracts/web";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { ApiError } from "../../api/errors.js";
import { useAppHost } from "../../host.js";
import { isGithubUrl, safeAppPath, safeExternalUrl } from "../../text/links.js";
import { artifactUrl } from "../session/artifact-url.js";
import type { PressAnswer, PressExtras, PressPending } from "../../api/task-view.js";
import { SANDBOX_NOTE, howLine, usedSandboxAccounts } from "./proof-how.js";
import { STAGES, STAGE_MARK_WORDS, attemptsLine, fixerWords, notCheckedLine, proofLine, showsProof, stageMarks, statusLine, statusTone } from "./words.js";

const EVIDENCE = /^evidence:([0-9a-f]{64})$/u;
/**
 * A link the page may follow: a Rovara app route on this origin (evidence files, pictures), Code's `evidence:<sha256>` address of a file the task's evidence route serves (sign-in on every request), or an https
 * address (GitHub, a log). Anything else is not a link.
 */
export function useSafeLink(taskId?: string): (href: string | undefined) => string | undefined {
 const host = useAppHost();
 return href => {
  if (href === undefined || href === "") return undefined;
  const sha = EVIDENCE.exec(href)?.[1];
  if (sha !== undefined) return taskId === undefined ? undefined : artifactUrl(`/v1/app/tasks/${encodeURIComponent(taskId)}/evidence/${sha}`, host.origin);
  return href.startsWith("/") ? artifactUrl(href, host.origin) : safeExternalUrl(href);
 };
}

/**
 * Where a view action's `href` may take the person: a github.com address, or a path of this app on this origin (`/app/...`, `/s/...`). Anything else (another https host, `//host`, `javascript:`, a path outside the app)
 * is refused: the action's button is shown turned off, with no link. Code writes the address, but the page never follows one it did not expect.
 */
export function actionLinkOf(href: string, origin: string): string | undefined {
 if (href.startsWith("/")) {
  if (href.startsWith("//") || !safeAppPath(href)) return undefined;
  try { const url = new URL(href, origin);return url.origin === new URL(origin).origin ? url.href : undefined; } catch { return undefined; }
 }
 return isGithubUrl(href) ? safeExternalUrl(href) : undefined;
}
/** Said above a new confirm when Code answered that the one the person said yes to is no longer the one it shows (Code's own words for it). */
const CONFIRM_CHANGED_WORDS = "What you were asked to confirm has changed. Read it again.";
const LINK_REFUSED = "This link can't be opened from here.";

/** The status: a dot and the word, never colour alone (7.11). A change is announced once, politely. */
export function StatusPill({ view }: { view: OneTaskView }) {
 const line = statusLine(view), first = useRef(true), [said, setSaid] = useState("");
 useEffect(() => { if (first.current) { first.current = false;return; } setSaid("Status: " + line); }, [line]);
 return <>
  <span className="rv-tv-pill" data-tone={statusTone(view)} data-status={view.status} data-testid="task-view-status"><span className="rv-tv-dot" aria-hidden="true" />{line}</span>
  <span className="rv-tv-sr" role="status" aria-live="polite">{said}</span>
 </>;
}

/** Plan ✓ ── Build ✓ ── Proof ✕ ── Pull request ○, with each mark said in words for a screen reader. */
export function StageTrack({ view }: { view: OneTaskView }) {
 const marks = stageMarks(view);
 return <ol className="rv-tv-stages" aria-label="Where this task is">
  {STAGES.map((entry, index) => <li key={entry.stage} data-mark={marks[index]} aria-current={marks[index] === "current" || marks[index] === "stopped" ? "step" : undefined}>
   <span className="rv-tv-stage-mark" aria-hidden="true">{({ done: "✓", current: "●", stopped: "✕", next: "○" } as const)[marks[index]!]}</span>
   <span>{entry.label}</span><span className="rv-tv-sr">, {STAGE_MARK_WORDS[marks[index]!]}</span>
  </li>)}
 </ol>;
}

/** Who must approve a held press, and who can, in one sentence: "An admin needs to approve this. Who can approve: Ada, Lin." */
export const approvalWords = (held: Extract<PressPending, { kind: "approval" }>): string =>
 `${held.approver === "owner" ? "The task's owner needs" : "An admin needs"} to approve this.${held.approvers.length > 0 ? ` Who can approve: ${held.approvers.join(", ")}.` : ""}`;

/** The form a button sends with its press (a plan approval's reason, its acceptances), or what is still missing from it: the press is not made until it is whole, and says what is missing beside the button. */
export type PressForm = () => { values: NonNullable<PressExtras["values"]> } | { missing: string };

/** The press of one action: what the door is told, and what the page does for the few presses that need the person's own words (they go to the message box) or only open an address. */
export interface Presser {
 /** True for a link action whose address the page refuses to open: its button is drawn turned off. */
 refuses?(action: TaskViewAction): boolean;
 /** `confirmed`: the person confirmed in the page's confirm step after Code held the press for it. */
 press(action: TaskViewAction, confirmed?: boolean, extras?: PressExtras): Promise<PressAnswer | undefined>;
}
const WRITES_IN_THE_BOX = /(?:^|[._-])(?:request-changes|answer|send-back|message)$/u;
export const needsWords = (action: TaskViewAction): boolean => WRITES_IN_THE_BOX.test(action.id);

/** One button of the view. A press that needs a confirm sentence asks once, in place; the press shows at once ("Merging…"); a refusal is said beside the button and the button stays. */
export function ActionButton({ action, presser, primary, onWords, form }: { action: TaskViewAction; presser: Presser; primary: boolean; onWords: () => void; form?: PressForm | undefined }) {
 const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), confirmRef = useRef<HTMLButtonElement>(null), errorId = useId();
 // Code held the last press: for the person's confirmation (its sentence, then the confirm step sends `confirmed`), or for an approval (who can approve; the button stays to press again).
 const [held, setHeld] = useState<PressPending>(), [note, setNote] = useState<string>();
 useEffect(() => { if (asking) confirmRef.current?.focus(); }, [asking]);
 useEffect(() => { if (note === undefined) return;const clear = setTimeout(() => { setNote(undefined); }, 4000);return () => { clearTimeout(clear); }; }, [note]);
 async function go(confirmed = false) {
  if (needsWords(action)) { onWords();return; }
  // The form (a plan approval's reason and acceptances) must be whole before anything is sent; what is missing is said beside the button.
  const given = form?.();
  if (given !== undefined && "missing" in given) { setError(given.missing);return; }
  // The yes to a confirm counts only for the confirm Code showed: its digest goes back with the press.
  const digest = confirmed && held?.kind === "confirm" ? held.digest : undefined;
  setBusy(true);setError(undefined);setAsking(false);setNote(undefined);
  try {
   const answer = await presser.press(action, confirmed, { ...(digest === undefined ? {} : { confirmDigest: digest }), ...(given === undefined || "missing" in given || Object.keys(given.values).length === 0 ? {} : { values: given.values }) });
   setHeld(answer?.pending);
   if (answer?.pending?.kind === "confirm") setAsking(true);
   // Accepted with no new view in the answer: the page reads the view again; say so instead of nothing.
   else if (answer?.pending === undefined && answer?.done === true && answer.view === undefined && answer.href === undefined) setNote("Done. Refreshing…");
  }
  catch (failure) { setError(failure instanceof ApiError && failure.status === 501 ? "This button isn't available on this Rovara yet. Reload the page in a moment." : failure instanceof ApiError && failure.message !== "" ? failure.message : "That didn't go through. Try again."); }
  finally { setBusy(false); }
 }
 const confirmWords = held?.kind === "confirm" ? (held.words ?? action.confirm ?? "Confirm to go ahead.") : action.confirm ?? "";
 const confirmedPress = held?.kind === "confirm";
 const variant = primary ? "primary" : "quiet";
 if (presser.refuses?.(action) === true) return <Button variant={variant} lockedReason={LINK_REFUSED} data-testid="task-view-action">{action.label}</Button>;
 if (!action.allowed) return <Button variant={variant} lockedReason={action.whyNot ?? "You can't do this here."} data-testid="task-view-action">{action.label}</Button>;
 return <span className="rv-tv-action" data-primary={primary || undefined}>
  {asking
   ? <span className="rv-tv-confirm" role="group" aria-label={"Confirm " + action.label}>
    {held?.kind === "confirm" && held.changed === true && <span className="rv-tv-confirm-text" role="status" data-testid="task-view-confirm-changed">{CONFIRM_CHANGED_WORDS}</span>}
    <span className="rv-tv-confirm-text"><VisibleText text={confirmWords} /></span>
    <Button ref={confirmRef} variant={variant} pending={busy} pendingLabel={action.label + "…"} onClick={() => { void go(confirmedPress); }} data-testid="task-view-confirm">{action.label}</Button>
    <Button variant="quiet" onClick={() => { setAsking(false);setHeld(undefined); }}>Cancel</Button>
   </span>
   : <Button variant={variant} pending={busy} pendingLabel={action.label + "…"} aria-describedby={error === undefined ? undefined : errorId} data-testid="task-view-action" data-action={action.id}
    onClick={() => { if (action.confirm !== undefined && !needsWords(action)) setAsking(true);else void go(); }}>{action.label}</Button>}
  {error !== undefined && <span id={errorId} role="alert" className="rv-tv-error"><VisibleText text={error} /></span>}
  {held?.kind === "approval" && <span role="status" className="rv-tv-held" data-testid="task-view-approval">{approvalWords(held)}{held.words !== undefined && <> <VisibleText text={held.words} /></>}</span>}
  {note !== undefined && <span role="status" className="rv-tv-muted" data-testid="task-view-done">{note}</span>}
 </span>;
}

/** The proof in one line beside the action, with "Not checked" one click away (P5). */
function ProofLine({ proof, onProof }: { proof: ProofSummary; onProof: () => void }) {
 const [open, setOpen] = useState(false), gaps = notCheckedLine(proof.notChecked), listId = useId(), how = howLine(proof);
 return <div className="rv-tv-proofline" data-level={proof.level}>
  <button type="button" className="rv-tv-link" onClick={onProof}>{proofLine(proof)}</button>
  {how !== undefined && <span className="rv-tv-muted" data-testid="task-view-how"> · {how}</span>}
  {gaps !== undefined && <> · <button type="button" className="rv-tv-link" aria-expanded={open} aria-controls={listId} onClick={() => { setOpen(!open); }}>{gaps} {open ? "▾" : "▸"}</button></>}
  {open && <ul id={listId} className="rv-tv-gaps">{proof.notChecked.map((gap, index) => <li key={index}><VisibleText text={gap.what} /> <span className="rv-tv-muted">(<VisibleText text={gap.why} />)</span></li>)}</ul>}
  {usedSandboxAccounts(proof) && <p className="rv-tv-muted rv-tv-sandbox" data-testid="task-view-box-sandbox-note">{SANDBOX_NOTE}</p>}
 </div>;
}

/** The stop's own lines: the cause, how many tries, who can fix it, and the evidence. */
function StopLines({ stop, view }: { stop: TypedStop; view: OneTaskView }) {
 const link = useSafeLink(view.id), evidence = link(stop.evidence), tries = attemptsLine(stop.attempts);
 return <div className="rv-tv-stop" data-testid="task-view-stop" data-code={stop.code}>
  <p className="rv-tv-cause"><VisibleText text={stop.cause} /></p>
  <p className="rv-tv-muted">{tries !== undefined && <>{tries} </>}Who can fix it: {fixerWords(stop.fixer, view.move)}.{stop.incidentRef !== undefined && <> Reference <span className="rv-tv-mono"><VisibleText text={stop.incidentRef} /></span>.</>}
   {evidence !== undefined && <> <a href={evidence} target="_blank" rel="noopener noreferrer">What happened ↗</a></>}</p>
 </div>;
}

/** The action box: first on the page (7.6). Verdict, one primary button, up to two quiet ones; for a stop, the stop's lines and its own action, which is always there. */
export function ActionBox({ view, presser, onProof, onWords }: { view: OneTaskView; presser: Presser; onProof: () => void; onWords: () => void }) {
 const primary = view.stop?.action ?? view.action;
 // A stop's own action is the primary one; the view's action, when it differs, joins the quiet ones (at most two, as the view sends them).
 const quiet = [...(view.stop !== undefined && view.action !== undefined && view.action.id !== view.stop.action.id ? [view.action] : []), ...view.secondary].filter(action => action.id !== primary?.id).slice(0, 2);
 return <section className="rv-tv-box" data-tone={statusTone(view)} aria-labelledby="task-view-headline" data-testid="task-view-box">
  <h2 id="task-view-headline" className="rv-tv-headline"><VisibleText text={view.headline} /></h2>
  {view.stop !== undefined && <StopLines stop={view.stop} view={view} />}
  {showsProof(view) && <ProofLine proof={view.proof} onProof={onProof} />}
  {primary?.confirm !== undefined && view.stop === undefined && <p className="rv-tv-muted rv-tv-confirm-note"><VisibleText text={primary.confirm} /></p>}
  {(primary !== undefined || quiet.length > 0) && <div className="rv-tv-actions">
   {primary !== undefined && <ActionButton action={primary} presser={presser} primary onWords={onWords} />}
   {quiet.map(action => <ActionButton key={action.id} action={action} presser={presser} primary={false} onWords={onWords} />)}
  </div>}
 </section>;
}
