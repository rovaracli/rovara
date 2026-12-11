// ONE-PLAN 1210 (PLAN.md 7.6, 7.7, Appendix C.4 and C.5): the pieces at the top of the task page, drawn from Code's task view only. The status pill, the four-stage row, and the ACTION BOX: the verdict
// (Code's headline), one primary button, the proof in one line with "Not checked" one click away, and for a stop its cause, who can fix it and a button that works. Nothing here decides a status or an action.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { MERGE_FAILED_REASON_MIN, MERGE_PROOF_WORDS, planCardCostRow, type OneTaskView, type ProofSummary, type TaskViewAction, type TypedStop } from "@agentx/contracts/web";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { ApiError } from "../../api/errors.js";
import { useSafeLink } from "./links.js";
import { PicturePair } from "./pictures.js";
import type { PressAnswer, PressExtras, PressPending } from "../../api/task-view.js";
import { SANDBOX_NOTE, howLine, usedSandboxAccounts } from "./proof-how.js";
import { CARD_WORDS, OVERRIDE_REASON_LIMITS } from "./plan-card.js";
import { STAGES, STAGE_MARK_WORDS, attemptsLine, changedWords, fixerWords, notCheckedLine, proofCounts, proofLine, proofLinesOf, proofTone, showsProof, stageMarks, statusLine, statusTone, usd } from "./words.js";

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
 const marks = stageMarks(view), why = view.status === "stopped" && view.stop?.short !== undefined && view.stop.short.trim() !== "" ? view.stop.short.trim() : undefined;
 return <ol className="rv-tv-stages" aria-label="Where this task is">
  {STAGES.map((entry, index) => <li key={entry.stage} data-mark={marks[index]} aria-current={marks[index] === "current" || marks[index] === "stopped" ? "step" : undefined}>
   <span className="rv-tv-stage-mark" aria-hidden="true">{({ done: "✓", current: "●", stopped: "✕", next: "○" } as const)[marks[index]!]}</span>
   <span>{entry.label}</span>{marks[index] === "stopped" && why !== undefined && <span className="rv-tv-muted rv-tv-stage-why" data-testid="task-view-stage-why"> · <VisibleText text={why} /></span>}<span className="rv-tv-sr">, {STAGE_MARK_WORDS[marks[index]!]}</span>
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

/** The confirm Code showed, as lines: its title, then each line of it on its own (a "- " line is a reason, a bullet under the risk line above it). */
function ConfirmList({ lines }: { lines: NonNullable<Extract<PressPending, { kind: "confirm" }>["lines"]> }) {
 const groups: Array<{ plain?: string; bullets: string[] }> = [];
 for (const line of lines.lines) {
  const bullet = /^[-\u2022]\s+(.*)$/u.exec(line)?.[1];
  const last = groups[groups.length - 1];
  if (bullet !== undefined) { if (last !== undefined) last.bullets.push(bullet);else groups.push({ bullets: [bullet] }); }
  else groups.push({ plain: line, bullets: [] });
 }
 return <div className="rv-tv-confirm-lines" data-testid="task-view-confirm-lines">
  {lines.title !== undefined && <p className="rv-tv-confirm-title"><VisibleText text={lines.title} /></p>}
  {groups.map((group, at) => <div key={at}>
   {group.plain !== undefined && <p className="rv-tv-confirm-text"><VisibleText text={group.plain} /></p>}
   {group.bullets.length > 0 && <ul>{group.bullets.map((bullet, index) => <li key={index}><VisibleText text={bullet} /></li>)}</ul>}
  </div>)}
 </div>;
}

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
   ? <div className="rv-tv-confirm-box" role="group" aria-label={"Confirm " + action.label} data-danger={held?.kind === "confirm" && held.lines?.danger === true ? "" : undefined} data-testid="task-view-confirm-box">
    {held?.kind === "confirm" && held.changed === true && <p className="rv-tv-confirm-text" role="status" data-testid="task-view-confirm-changed">{CONFIRM_CHANGED_WORDS}</p>}
    {held?.kind === "confirm" && held.lines !== undefined ? <ConfirmList lines={held.lines} /> : <p className="rv-tv-confirm-text"><VisibleText text={confirmWords} /></p>}
    <div className="rv-tv-confirm-actions">
     <Button ref={confirmRef} variant={variant} pending={busy} pendingLabel={action.label + "…"} onClick={() => { void go(confirmedPress); }} data-testid="task-view-confirm">{held?.kind === "confirm" ? held.lines?.button ?? action.label : action.label}</Button>
     <Button variant="quiet" onClick={() => { setAsking(false);setHeld(undefined); }}>{CARD_WORDS.goBack}</Button>
    </div>
   </div>
   : <Button variant={variant} pending={busy} pendingLabel={action.label + "…"} aria-describedby={error === undefined ? undefined : errorId} data-testid="task-view-action" data-action={action.id}
    onClick={() => { if (action.confirm !== undefined && !needsWords(action)) { const given = form?.();if (given !== undefined && "missing" in given) { setError(given.missing);return; }setError(undefined);setAsking(true); } else void go(); }}>{action.label}</Button>}
  {error !== undefined && <span id={errorId} role="alert" className="rv-tv-error"><VisibleText text={error} /></span>}
  {held?.kind === "approval" && <span role="status" className="rv-tv-held" data-testid="task-view-approval">{approvalWords(held)}{held.words !== undefined && <> <VisibleText text={held.words} /></>}</span>}
  {note !== undefined && <span role="status" className="rv-tv-muted" data-testid="task-view-done">{note}</span>}
 </span>;
}

/** One input of an override form as Code describes it on the action (`inputs`: a `text`, or a `choice` drawn as one tick box). Read tolerantly: an input this page cannot draw is left out. */
export interface OverrideField { id: string; kind: "text" | "tick"; label: string; required: boolean; min?: number | undefined; max?: number | undefined; value?: string | undefined; heading?: string | undefined; lines: string[] }
const HOLD_RELEASE = /^hold\.release$/u;
/** Code's label of the reason box (`OVERRIDE_WORDS.reasonLabel`), used only when the action came without it. */
const OVERRIDE_REASON_LABEL = `Why go past this? (at least ${String(OVERRIDE_REASON_LIMITS.min)} characters; your name and this reason go on the record)`;
export const isHoldRelease = (action: TaskViewAction): boolean => HOLD_RELEASE.test(action.id);
const words = (value: unknown, max: number): string | undefined => typeof value === "string" && value.trim() !== "" && value.length <= max ? value.trim() : undefined;
/** The inputs Code sent with an action (`action.inputs`, a list or `{ fields }`), as the page draws them; none when Code sent none. */
export function overrideFieldsOf(action: TaskViewAction): OverrideField[] {
 const raw = (action as { inputs?: unknown }).inputs, list = Array.isArray(raw) ? raw : typeof raw === "object" && raw !== null && Array.isArray((raw as { fields?: unknown }).fields) ? (raw as { fields: unknown[] }).fields : [];
 return list.flatMap((entry): OverrideField[] => {
  if (typeof entry !== "object" || entry === null) return [];
  const field = entry as Record<string, unknown>, id = words(field["id"], 64), label = words(field["label"], 400), required = field["required"] !== false;
  if (id === undefined || label === undefined) return [];
  const lines = (Array.isArray(field["lines"]) ? field["lines"] : []).flatMap(line => { const said = words(line, 600); return said === undefined ? [] : [said]; }).slice(0, 10), heading = words(field["heading"], 120);
  if (field["kind"] === "text") return [{ id, kind: "text", label, required, lines, ...(typeof field["min"] === "number" ? { min: field["min"] } : {}), ...(typeof field["max"] === "number" ? { max: field["max"] } : {}) }];
  // A choice with one option is one tick box; ticking sends that option's value (the count the person saw, or "unchecked").
  const option = Array.isArray(field["options"]) && field["options"].length === 1 ? (field["options"][0] as Record<string, unknown> | null) : null;
  if (field["kind"] === "tick") return [{ id, kind: "tick", label, required, lines, ...(heading === undefined ? {} : { heading }), ...(words(field["value"], 200) === undefined ? {} : { value: words(field["value"], 200) }) }];
  const value = words(option?.["value"], 200), optionLabel = words(option?.["label"], 400);
  return field["kind"] === "choice" && value !== undefined ? [{ id, kind: "tick", label: optionLabel ?? label, required, lines, value, ...(heading === undefined ? {} : { heading }) }] : [];
 });
}

/**
 * "Release the hold" (Code's `hold.release`, owner decision 12-11), beside Send back at a login-bypass hold. It opens a form drawn from the action's own `inputs`: the typed reason (10 to 400 characters, multiline) and the tick that says what the person saw
 * (how many findings, or "unchecked"); the press then goes to Code's danger confirm, which lists the files and kinds. Nothing is sent until both are answered.
 */
export function OverrideAction({ action, presser, onWords }: { action: TaskViewAction; presser: Presser; onWords: () => void }) {
 const [open, setOpen] = useState(false), [typed, setWords] = useState<Record<string, string>>({}), [ticks, setTicks] = useState<Record<string, boolean>>({}), ids = useId();
 // Code sends the form with the action; an action that came without a reason input still asks for the reason (Code refuses a press without one).
 const sent = overrideFieldsOf(action), fields = sent.some(field => field.kind === "text") ? sent : [{ id: "override_reason", kind: "text" as const, label: OVERRIDE_REASON_LABEL, required: true, min: OVERRIDE_REASON_LIMITS.min, max: OVERRIDE_REASON_LIMITS.max, lines: [] }, ...sent];
 const form: PressForm = () => {
  const values: Record<string, string> = {};
  for (const field of fields) {
   const given = (typed[field.id] ?? "").trim(), least = field.min ?? (field.kind === "text" && field.id === "override_reason" ? OVERRIDE_REASON_LIMITS.min : undefined);
   if (field.kind === "text") { if (field.required && given === "") return { missing: `Answer first: ${field.label}` }; if (given !== "" && least !== undefined && Array.from(given).length < least) return { missing: `Say a little more (at least ${String(least)} characters): ${field.label}` }; if (given !== "") values[field.id] = given; }
   else { const ticked = ticks[field.id] === true; if (field.required && !ticked) return { missing: `Answer first: ${field.label}` }; if (ticked && field.value !== undefined) values[field.id] = field.value; }
  }
  return { values };
 };
 if (!action.allowed) return <ActionButton action={action} presser={presser} primary={false} onWords={onWords} />;
 if (!open) return <Button variant="quiet" onClick={() => { setOpen(true); }} aria-expanded={false} data-testid="hold-release-open">{action.label}</Button>;
 return <div className="rv-tv-override" data-testid="task-view-override-form">
  {fields.map(field => <div key={field.id} className="rv-tv-plan-question" data-testid={`override-field-${field.id}`}>
   {field.kind === "text"
    ? <><label htmlFor={`${ids}-${field.id}`}>{field.label}{field.required && <span className="rv-tv-muted"> (required)</span>}</label>
     <textarea id={`${ids}-${field.id}`} rows={3} maxLength={field.max ?? OVERRIDE_REASON_LIMITS.max} value={typed[field.id] ?? ""} onChange={event => { setWords({ ...typed, [field.id]: event.target.value }); }} /></>
    : <fieldset>{field.heading !== undefined && <legend>{field.heading}</legend>}{field.lines.length > 0 && <ul className="rv-tv-gaps">{field.lines.map((line, index) => <li key={index}><VisibleText text={line} /></li>)}</ul>}
     <label className="rv-tv-plan-option"><input type="checkbox" checked={ticks[field.id] === true} onChange={event => { setTicks({ ...ticks, [field.id]: event.target.checked }); }} /> <VisibleText text={field.label} />{field.required && <span className="rv-tv-muted"> (required)</span>}</label></fieldset>}
  </div>)}
  <div className="rv-tv-actions"><ActionButton action={action} presser={presser} primary={false} onWords={onWords} form={form} /><Button variant="quiet" onClick={() => { setOpen(false); }} data-testid="hold-release-cancel">{CARD_WORDS.goBack}</Button></div>
 </div>;
}

/** The compact proof line (a box with nothing to decide): the proof in one line beside the action, with "Not checked" one click away (P5). */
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

/** The status banner at the top of a decision column: one line, its tone said by its colour AND its words. */
export function Banner({ tone, children, testId }: { tone: "ok" | "bad" | "attention" | "neutral"; children: ReactNode; testId?: string }) {
 return <p className="rv-tv-banner" data-tone={tone} data-testid={testId}>{children}</p>;
}

/** The labelled facts of a decision column (Cost, Limit, Risk, Changed ...): a row is left out when it has no words, never guessed. */
export function FactRows({ rows }: { rows: ReadonlyArray<readonly [label: string, words: ReactNode, key: string]> }) {
 const shown = rows.filter(([, words]) => words !== undefined && words !== null && words !== false && words !== "");
 return shown.length === 0 ? null : <dl className="rv-tv-facts">{shown.map(([label, words, key]) => <div key={key} data-testid={`fact-${key}`}><dt>{label}</dt><dd>{words}</dd></div>)}</dl>;
}

const MARKS = { ok: "\u2713", bad: "\u2715", attention: "\u26a0", unknown: "?" } as const;
/** The proof in the decision column: the banner ("Proven 4 of 5 · 1 couldn't check"), then the lines, one mark and one sentence each, then the sandbox note when a signed-in browser check proved something. */
export function ProofColumn({ proof }: { proof: ProofSummary }) {
 const lines = proofLinesOf(proof), counts = proofCounts(proof);
 if (counts.total === 0 && lines.length === 0) return null;
 return <div className="rv-tv-proof-col" data-testid="task-view-proof-column">
  <Banner tone={proofTone(proof)} testId="task-view-proof-banner">{proofLine(proof)}</Banner>
  {proof.summary !== undefined && <p className="rv-tv-safe" data-testid="task-view-proof-summary" data-tone={proof.summary.tone}><VisibleText text={proof.summary.safe} /></p>}
  <h3 className="rv-tv-col-head">Proof</h3>
  <ul className="rv-tv-marks">{lines.map(line => <li key={line.key} data-mark={line.mark}><span className="rv-tv-mark" aria-hidden="true">{MARKS[line.mark]}</span><span>{line.text}</span></li>)}</ul>
  {usedSandboxAccounts(proof) && <p className="rv-tv-muted rv-tv-sandbox" data-testid="task-view-box-sandbox-note">{SANDBOX_NOTE}</p>}
 </div>;
}

/** The stop's own lines: the cause, how many tries, who can fix it, and the evidence. */
function StopLines({ stop, view }: { stop: TypedStop; view: OneTaskView }) {
 const link = useSafeLink(view.id), evidence = link(stop.evidence), tried = stop.tried ?? [], tries = tried.length > 0 ? undefined : attemptsLine(stop.attempts);
 return <div className="rv-tv-stop" data-testid="task-view-stop" data-code={stop.code}>
  <p className="rv-tv-cause"><VisibleText text={stop.cause} /></p>
  {tried.length > 0 && <div data-testid="task-view-tried"><h3 className="rv-tv-col-head">What Rovara tried</h3><ul className="rv-tv-gaps">{tried.map((line, index) => <li key={index}><VisibleText text={line} /></li>)}</ul></div>}
  <p className="rv-tv-muted">{tries !== undefined && <>{tries} </>}Who can fix it: {fixerWords(stop.fixer, view.move)}.{stop.incidentRef !== undefined && <> Reference <span className="rv-tv-mono"><VisibleText text={stop.incidentRef} /></span>.</>}
   {evidence !== undefined && <> <a href={evidence} target="_blank" rel="noopener noreferrer">What happened ↗</a></>}</p>
 </div>;
}

/** The small word above a box's headline: where the task is, in the page's own words (never a status Code did not give). */
export function kickerOf(view: OneTaskView): string | undefined {
 if (view.status === "stopped") return view.stop?.short === undefined ? "Stopped" : `Stopped: ${view.stop.short}`;
 if (view.starting === true && view.status === "working") return "Starting";
 if (view.wait?.code === "READY_TO_MERGE") return "Ready to merge";
 if (view.status === "working") return ({ plan: "Planning", build: "Building", proof: "Checking", pull_request: "Opening the pull request", done: "Finishing" } as const)[view.stage];
 return undefined;
}
/** A box with something to decide (needs you, stopped, ready to merge) is the two-column card; a box with nothing to decide is two lines and leaves the page to the activity. */
export const decidesHere = (view: Pick<OneTaskView, "status" | "wait">): boolean => view.status === "needs_you" || view.status === "stopped" || view.wait?.code === "READY_TO_MERGE";

/** Dollars as the column says them: "$0.62 spent. The estimate was about $0.40 to $0.90." (the estimate only when the view kept it). */
export function costColumnWords(cost: OneTaskView["cost"]): string | undefined {
 if (cost === undefined) return undefined;
 const estimate = cost.estimate === undefined ? undefined : planCardCostRow({ cost: { lowUsd: cost.estimate.lowUsd, highUsd: cost.estimate.highUsd } });
 return `${usd(cost.spentUsd)} spent${estimate === undefined ? ` of a ${usd(cost.limitUsd)} limit` : `. The estimate was ${estimate.slice(0, 1).toLowerCase()}${estimate.slice(1)}.`}`;
}

const MERGE = /(?:^|[._-])merge$/u;
/**
 * Merge's two owner rules (2026-12-11), drawn from the proof record: a requirement that could not be checked needs a tick ("I accept that these N couldn't be checked"), and a failed one needs the person's own typed reason, with "Ask Rovara to fix"
 * beside it. The press does not go until each is answered. Code is told nothing of them yet (it names no field for either): recording the tick and the reason with the person's name is Code's, and waits for its field.
 */
export function MergeRules({ counts, ticked, onTick, reason, onReason, onFix, fixAction }: { counts: ReturnType<typeof proofCounts>; ticked: boolean; onTick: (value: boolean) => void; reason: string; onReason: (value: string) => void; onFix: () => void; fixAction?: ReactNode }) {
 const tick = useId(), why = useId();
 return <>
  {counts.could_not_check > 0 && <label className="rv-tv-rule rv-tv-plan-option" htmlFor={tick} data-testid="merge-accept-unchecked"><input id={tick} type="checkbox" checked={ticked} onChange={event => { onTick(event.target.checked); }} /> {MERGE_PROOF_WORDS.acceptUnchecked(counts.could_not_check)}<span className="rv-tv-muted"> (required)</span></label>}
  {counts.failed > 0 && <div className="rv-tv-rule rv-tv-plan-question" data-testid="merge-failed-reason">
   <label htmlFor={why}>{MERGE_PROOF_WORDS.failedReason}<span className="rv-tv-muted"> (required)</span></label>
   <textarea id={why} rows={2} maxLength={500} value={reason} onChange={event => { onReason(event.target.value); }} />
   <span>{fixAction ?? <Button variant="quiet" onClick={onFix} data-testid="merge-ask-fix">Ask Rovara to fix</Button>}</span>
  </div>}
 </>;
}

/** The action box: first on the page (7.6). A box with something to decide is the two-column card of the mocks: the words and the pictures on the left, the decision column on the right (the proof, the facts, the buttons), so the buttons are on the first screen however long the left grows. A box with nothing to decide is two lines. */
export function ActionBox({ view, presser, onProof, onWords, onPicture }: { view: OneTaskView; presser: Presser; onProof: () => void; onWords: () => void; onPicture: (index: number) => void }) {
 const primary = view.stop?.action ?? view.action;
 // A stop's own action is the primary one; the view's action, when it differs, joins the quiet ones (at most two, as the view sends them).
 const quiet = [...(view.stop !== undefined && view.action !== undefined && view.action.id !== view.stop.action.id ? [view.action] : []), ...view.secondary].filter(action => action.id !== primary?.id).slice(0, 2);
 // Code's `mergeApproval` (the one list the door, Slack and the merge core read) says how many couldn't be checked or failed and what to ask; an older Code sends none, and the page counts the proof itself.
 const counts = proofCounts(view.proof), merging = primary !== undefined && MERGE.test(primary.id) && view.stop === undefined;
 const ask = view.mergeApproval === undefined ? counts : { ...counts, could_not_check: view.mergeApproval.couldNotCheck, failed: view.mergeApproval.failed };
 const [ticked, setTicked] = useState(false), [reason, setReason] = useState("");
 const form: PressForm | undefined = !merging ? undefined : () => {
  if (ask.could_not_check > 0 && !ticked) return { missing: MERGE_PROOF_WORDS.needsAccept(ask.could_not_check) };
  const need = view.mergeApproval?.fields.find(field => field.id === "failed_reason")?.min ?? MERGE_FAILED_REASON_MIN;
  if (ask.failed > 0 && Array.from(reason.trim()).length < need) return { missing: need === MERGE_FAILED_REASON_MIN ? MERGE_PROOF_WORDS.needsReason : `Say why it is OK to merge with a failed requirement (at least ${String(need)} characters), or ask Rovara to fix it.` };
  // The values the merge needs of this standing: the count the person saw and their reason, as Code's merge core checks them.
  return { values: { ...(ask.could_not_check > 0 ? { accept_unchecked: String(ask.could_not_check) } : {}), ...(ask.failed > 0 ? { failed_reason: reason.trim() } : {}) } };
 };
 const kicker = kickerOf(view), wide = decidesHere(view), proof = showsProof(view) && counts.total > 0;
 const picture = view.proof.pictures[0], pictures = wide && view.wait?.code === "READY_TO_MERGE" && picture !== undefined;
 const actions = (primary !== undefined || quiet.length > 0) && <div className="rv-tv-actions">
  {primary !== undefined && <ActionButton action={primary} presser={presser} primary onWords={onWords} form={form} />}
  {quiet.map(action => isHoldRelease(action) ? <OverrideAction key={action.id} action={action} presser={presser} onWords={onWords} /> : <ActionButton key={action.id} action={merging && needsWords(action) && /request-changes$/u.test(action.id) ? { ...action, label: CARD_WORDS.askForChanges } : action} presser={presser} primary={false} onWords={onWords} />)}
 </div>;
 const note = primary?.confirm !== undefined && view.stop === undefined && <p className="rv-tv-muted rv-tv-confirm-note"><VisibleText text={primary.confirm} /></p>;
 const head = <>
  {kicker !== undefined && <p className="rv-tv-plan-label" data-testid="task-view-kicker">{kicker}</p>}
  <h2 id="task-view-headline" className="rv-tv-headline"><VisibleText text={view.headline} /></h2>
  {view.stop !== undefined && <StopLines stop={view.stop} view={view} />}
 </>;
 if (!wide) return <section className="rv-tv-box" data-tone={statusTone(view)} aria-labelledby="task-view-headline" data-testid="task-view-box">
  {head}
  {showsProof(view) && <ProofLine proof={view.proof} onProof={onProof} />}
  {note}{actions}
 </section>;
 return <section className="rv-tv-box rv-tv-card" data-tone={statusTone(view)} aria-labelledby="task-view-headline" data-testid="task-view-box" data-two-column>
  <div className="rv-tv-card-head">{head}</div>
  <div className="rv-tv-card-body">
   {pictures && <>
    <PicturePair picture={picture} taskId={view.id} index={0} onOpen={onPicture} compact />
    <p className="rv-tv-muted"><button type="button" className="rv-tv-link" onClick={onProof}>All pictures and each requirement are in Proof, below</button></p>
   </>}
   {view.stop !== undefined && proof && <p className="rv-tv-muted">Each requirement, with its result and reason, is in Proof below.</p>}
  </div>
  <div className="rv-tv-card-side" data-testid="task-view-decision">
   {proof && <ProofColumn proof={view.proof} />}
   <FactRows rows={[["Changed", changedWords(view.proof.candidate), "changed"], ["Cost", costColumnWords(view.cost), "cost"]]} />
   {merging && <MergeRules counts={ask} ticked={ticked} onTick={setTicked} reason={reason} onReason={setReason} onFix={onWords} fixAction={view.mergeApproval?.askToFix === undefined ? undefined : <ActionButton action={view.mergeApproval.askToFix} presser={presser} primary={false} onWords={onWords} />} />}
   {actions}{note}
   {view.deciders !== undefined && <p className="rv-tv-muted rv-tv-deciders" data-testid="task-view-deciders">Who can decide: <VisibleText text={view.deciders} /></p>}
  </div>
 </section>;
}
