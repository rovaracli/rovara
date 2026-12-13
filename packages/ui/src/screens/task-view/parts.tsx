// ONE-PLAN 1210 (PLAN.md 7.6, 7.7, Appendix C.4 and C.5): the pieces at the top of the task page, drawn from Code's task view only. The status pill, the four-stage row, and the ACTION BOX: the verdict
// (Code's headline), one primary button, the proof in one line with "Not checked" one click away, and for a stop its cause, who can fix it and a button that works. Nothing here decides a status or an action.
import { Children, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Anchor, Box, Checkbox, Fieldset, Flex, Group, List, Paper, Stack, Text, Textarea, VisuallyHidden } from "@mantine/core";
import { MERGE_FAILED_REASON_MIN, MERGE_PROOF_WORDS, TASK_VIEW_SECONDARY_MAX, planCardCostRow, type OneTaskView, type ProofSummary, type TaskViewAction, type TypedStop } from "@agentx/contracts/web";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { ApiError } from "../../api/errors.js";
import { RULE, linkProps, tabular, useBelow, useSafeLink } from "./links.js";
import { PicturePair } from "./pictures.js";
import type { PressAnswer, PressExtras, PressPending } from "../../api/task-view.js";
import { SANDBOX_NOTE, howLine, usedSandboxAccounts } from "./proof-how.js";
import { CARD_WORDS, OVERRIDE_REASON_LIMITS } from "./plan-card.js";
import { TaskStatusWord } from "./TaskStatusWord.js";
import { PROOF_WORDS, STAGES, STAGE_MARK_WORDS, TONE_COLOR, attemptsLine, changedWords, fixerWords, notCheckedLine, proofCounts, proofLine, proofLinesOf, proofTone, showsProof, stageMarks, statusLine, statusTone, stopped, usd } from "./words.js";

/** Said above a new confirm when Code answered that the one the person said yes to is no longer the one it shows (Code's own words for it). */
const CONFIRM_CHANGED_WORDS = "What you were asked to confirm has changed. Read it again.";
const LINK_REFUSED = "This link can't be opened from here.";

/** The status: a dot and the word, never colour alone (7.11). A change is announced once, politely. */
export function StatusPill({ view }: { view: OneTaskView }) {
 const line = statusLine(view), first = useRef(true), [said, setSaid] = useState("");
 useEffect(() => { if (first.current) { first.current = false;return; } setSaid("Status: " + line); }, [line]);
 return <>
  <TaskStatusWord view={view} small={false} testId="task-view-status" />
  <VisuallyHidden role="status" aria-live="polite">{said}</VisuallyHidden>
 </>;
}

/** Plan ✓ ── Build ✓ ── Check ✕ ── Review ○ (the one list of step names), with each mark said in words for a screen reader. */
export function StageTrack({ view }: { view: OneTaskView }) {
 const phone = useBelow(640), marks = stageMarks(view), why = view.status === "stopped" && view.stop?.short !== undefined && view.stop.short.trim() !== "" ? view.stop.short.trim() : undefined;
 const markColor = { done: "var(--rv-status-done)", current: "var(--rv-status-running)", stopped: "var(--rv-status-failed)", next: "dimmed" } as const;
 return <Group component="ol" aria-label="Where this task is" gap={0} m="4px 0" p={0} fz="xs" style={{ listStyle: "none", rowGap: 4 }}>
  {STAGES.map((entry, index) => { const mark = marks[index]!;
   return <Group component="li" key={entry.stage} gap={6} wrap="nowrap" c={mark === "next" ? "dimmed" : "var(--rv-text)"} fw={mark === "current" || mark === "stopped" ? 600 : 400} data-mark={mark} aria-current={mark === "current" || mark === "stopped" ? "step" : undefined}>
    {index > 0 && <Box component="span" aria-hidden="true" w={phone ? 12 : 28} h={1} mx={phone ? 4 : 8} bg="var(--rv-border-strong)" />}
    <Box component="span" w="1em" ta="center" c={markColor[mark]} aria-hidden="true">{({ done: "✓", current: "●", stopped: "✕", next: "○" } as const)[mark]}</Box>
    <span>{entry.label}</span>{mark === "stopped" && why !== undefined && <Text span inherit c="dimmed" data-testid="task-view-stage-why"> · <VisibleText text={why} /></Text>}<VisuallyHidden>, {STAGE_MARK_WORDS[mark]}</VisuallyHidden>
   </Group>; })}
 </Group>;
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
/** An approval of a document the page has no card for: Code may still ask for the person's reason (a design, a high risk plan), and says so in its refusal (`TASK_ACTION_NEEDS_INPUT`); the page then asks for it and sends it as `reason`. */
const APPROVES_WITH_REASON = /(?:^|[._-])approve$/u;
const NEEDS_INPUT = "TASK_ACTION_NEEDS_INPUT";
const WHY_APPROVE = { label: "Why approve it?", missing: "Say why you are approving this plan." } as const;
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
 return <div data-testid="task-view-confirm-lines">
  {lines.title !== undefined && <Text inherit fw={600} c="var(--rv-status-needs-you)"><VisibleText text={lines.title} /></Text>}
  {groups.map((group, at) => <div key={at}>
   {group.plain !== undefined && <Text size="xs" mb={4}><VisibleText text={group.plain} /></Text>}
   {group.bullets.length > 0 && <List size="xs" withPadding mt={4} spacing={2}>{group.bullets.map((bullet, index) => <List.Item key={index}><VisibleText text={bullet} /></List.Item>)}</List>}
  </div>)}
 </div>;
}

/** One button of the view. A press that needs a confirm sentence asks once, in place; the press shows at once ("Merging…"); a refusal is said beside the button and the button stays. */
/** `wide`: the decision column's own buttons, one under the other and the full width. */
export function ActionButton({ action, presser, primary, onWords, form, wide = false }: { action: TaskViewAction; presser: Presser; primary: boolean; onWords: () => void; form?: PressForm | undefined; wide?: boolean }) {
 const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), confirmRef = useRef<HTMLButtonElement>(null), errorId = useId();
 // Code held the last press: for the person's confirmation (its sentence, then the confirm step sends `confirmed`), or for an approval (who can approve; the button stays to press again).
 const [held, setHeld] = useState<PressPending>(), [note, setNote] = useState<string>(), [why, setWhy] = useState<string>();
 useEffect(() => { if (asking) confirmRef.current?.focus(); }, [asking]);
 useEffect(() => { if (note === undefined) return;const clear = setTimeout(() => { setNote(undefined); }, 4000);return () => { clearTimeout(clear); }; }, [note]);
 async function go(confirmed = false) {
  // A press with a form of its own typed values (a reason) is made with them; only a press that writes in the message box goes there.
  if (form === undefined && needsWords(action)) { onWords();return; }
  // The form (a plan approval's reason and acceptances) must be whole before anything is sent; what is missing is said beside the button.
  let given = form?.();
  if (form === undefined && why !== undefined) { const said = why.trim(); if (said === "") { setError(WHY_APPROVE.missing);return; }given = { values: { reason: said } }; }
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
  catch (failure) {
   if (failure instanceof ApiError && failure.code === NEEDS_INPUT && form === undefined && why === undefined && APPROVES_WITH_REASON.test(action.id)) setWhy("");
   setError(failure instanceof ApiError && failure.status === 501 ? "This button isn't available on this Rovara yet. Reload the page in a moment." : failure instanceof ApiError && failure.message !== "" ? failure.message : "That didn't go through. Try again.");
  }
  finally { setBusy(false); }
 }
 const confirmWords = held?.kind === "confirm" ? (held.words ?? action.confirm ?? "Confirm to go ahead.") : action.confirm ?? "";
 const confirmedPress = held?.kind === "confirm";
 const variant = primary ? "primary" : "quiet", full = wide ? { style: { width: "100%" } } : {};
 if (presser.refuses?.(action) === true) return <Button variant={variant} lockedReason={LINK_REFUSED} data-testid="task-view-action" {...full}>{action.label}</Button>;
 if (!action.allowed) return <Button variant={variant} lockedReason={action.whyNot ?? "You can't do this here."} data-testid="task-view-action" {...full}>{action.label}</Button>;
 const danger = held?.kind === "confirm" && held.lines?.danger === true;
 return <Flex component="span" direction={wide ? "column" : "row"} wrap="wrap" align={wide ? "stretch" : "center"} gap={8} data-primary={primary || undefined}>
  {asking
   ? <Paper withBorder p={12} bg="color-mix(in srgb, var(--rv-status-needs-you) 8%, var(--rv-bg-raised))" bd={`1px solid ${danger ? "var(--rv-status-failed)" : "var(--rv-status-needs-you)"}`} role="group" aria-label={"Confirm " + action.label} data-danger={danger ? "" : undefined} data-testid="task-view-confirm-box">
    <Stack gap={8}>
     {held?.kind === "confirm" && held.changed === true && <Text size="xs" role="status" data-testid="task-view-confirm-changed">{CONFIRM_CHANGED_WORDS}</Text>}
     {held?.kind === "confirm" && held.lines !== undefined ? <ConfirmList lines={held.lines} /> : <Text size="xs"><VisibleText text={confirmWords} /></Text>}
     <Stack gap={6}>
      <Button ref={confirmRef} variant={variant} pending={busy} pendingLabel={action.label + "…"} onClick={() => { void go(confirmedPress); }} data-testid="task-view-confirm" style={{ width: "100%" }}>{held?.kind === "confirm" ? held.lines?.button ?? action.label : action.label}</Button>
      <Button variant="quiet" onClick={() => { setAsking(false);setHeld(undefined); }} style={{ width: "100%" }}>{CARD_WORDS.goBack}</Button>
     </Stack>
    </Stack>
   </Paper>
   : <Button variant={variant} pending={busy} pendingLabel={action.label + "…"} aria-describedby={error === undefined ? undefined : errorId} data-testid="task-view-action" data-action={action.id} {...full}
    onClick={() => { if (action.confirm !== undefined && (form !== undefined || !needsWords(action))) { const given = form?.();if (given !== undefined && "missing" in given) { setError(given.missing);return; }setError(undefined);setAsking(true); } else void go(); }}>{action.label}</Button>}
  {why !== undefined && !asking && <Textarea wrapperProps={{ "data-testid": "task-view-approve-reason" }} label={<>{WHY_APPROVE.label}<Text span inherit c="dimmed"> (required)</Text></>} rows={2} maxLength={500} value={why} autoFocus onChange={event => { setWhy(event.target.value); }} />}
  {error !== undefined && <Text span id={errorId} role="alert" size="xs" c="var(--rv-danger)"><VisibleText text={error} /></Text>}
  {held?.kind === "approval" && <Text span display="block" mt={6} size="sm" c="var(--rv-text)" role="status" data-testid="task-view-approval">{approvalWords(held)}{held.words !== undefined && <> <VisibleText text={held.words} /></>}</Text>}
  {note !== undefined && <Text span inherit c="dimmed" role="status" data-testid="task-view-done">{note}</Text>}
 </Flex>;
}

/** One input of an override form as Code describes it on the action (`inputs`: a `text`, or a `choice` drawn as one tick box). Read tolerantly: an input this page cannot draw is left out. */
export interface OverrideField { /** What is said beside the button while a required answer is missing (the page's own words for the moves it knows; else "Answer first: <label>"). */ missing?: string | undefined; id: string; kind: "text" | "tick"; label: string; required: boolean; min?: number | undefined; max?: number | undefined; value?: string | undefined; heading?: string | undefined; lines: string[] }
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

/** The ids a form's parts carry, so each place that draws one keeps its own test hooks. */
export interface FormIds { open: string; form: string; field: (id: string) => string; cancel: string }
const HOLD_IDS: FormIds = { open: "hold-release-open", form: "task-view-override-form", field: id => `override-field-${id}`, cancel: "hold-release-cancel" };
const ACTION_IDS: FormIds = { open: "task-view-action", form: "task-view-form", field: id => `task-view-form-field-${id}`, cancel: "task-view-form-cancel" };
const REASON_REJECT = /(?:^|[._-])reject$/u, REASON_CHANGES = /(?:^|[._-])request-changes$/u, SEND_BACK = /(?:^|[._-])send-back$/u, FEEDBACK_ANSWER = /(?:^|[._-])feedback\.answer$/u;
/** The words Code's own descriptions use for the typed value of a move (`describeRequestChanges`, `describeReject`, `describeSendBack`, `describeAnswer` on feedback); used only when the action came without its own `inputs`. */
const typed = (id: string, label: string, required: boolean, max: number, missing?: string): OverrideField => ({ id, kind: "text", label, required, max, lines: [], ...(missing === undefined ? {} : { missing }) });
const TYPED_VALUE_WORDS: ReadonlyArray<readonly [RegExp, OverrideField]> = [
 [REASON_CHANGES, typed("reason", "What should change?", true, 500, "Say what should change.")],
 [REASON_REJECT, typed("reason", "Why reject it?", true, 500, "Say why you are rejecting this plan.")],
 [SEND_BACK, typed("instructions", "What should coding do?", false, 1000)],
 [FEEDBACK_ANSWER, typed("note", "Your answer (the feedback is reviewed again)", true, 2000)],
];
/**
 * The typed values an action's press needs, in Code's words: the action's own `inputs` when Code sent them, else the words of the moves Code is known to describe with a typed value. A press made with none of them is refused, so the page asks first and sends
 * them with the press. `merging`: at a pull request that is ready to merge, "request changes" is the message to Rovara about the pull request (the message box), not a plan decision. Release the hold has its own form.
 */
export function typedFieldsOf(action: TaskViewAction, merging = false): OverrideField[] {
 if (isHoldRelease(action)) return [];
 const sent = overrideFieldsOf(action);
 if (sent.length > 0) return sent;
 if (merging && REASON_CHANGES.test(action.id)) return [];
 const known = TYPED_VALUE_WORDS.find(([pattern]) => pattern.test(action.id));
 return known === undefined ? [] : [known[1]];
}
/** Whether a press of this action goes to the message box (the page's text path): it writes in the box and no typed value of its own is asked. */
export const opensBox = (action: TaskViewAction, merging = false): boolean => needsWords(action) && typedFieldsOf(action, merging).length === 0;

/**
 * One action whose press needs typed values (Code's description of it): a button that opens the inline form (the inputs as Code described them, a typed line or a tick), then the same action button, which sends the values with the press and says what is missing
 * beside the button. Nothing is sent until every required input has an answer. Release the hold (a reason and a tick) and "Ask for changes" and Reject on a plan are this one form.
 */
export function FormAction({ action, fields, presser, onWords, primary = false, wide = false, ids = ACTION_IDS, label }: { action: TaskViewAction; fields: OverrideField[]; presser: Presser; onWords: () => void; primary?: boolean; wide?: boolean; ids?: FormIds; /** The button's words when the page names it its own way ("Ask for changes"). */ label?: string }) {
 const [open, setOpen] = useState(false), [given, setGiven] = useState<Record<string, string>>({}), [ticks, setTicks] = useState<Record<string, boolean>>({}), uid = useId(), shown = label === undefined ? action : { ...action, label };
 const form: PressForm = () => {
  const values: Record<string, string> = {};
  for (const field of fields) {
   const said = (given[field.id] ?? "").trim(), least = field.min ?? (field.kind === "text" && field.id === "override_reason" ? OVERRIDE_REASON_LIMITS.min : undefined);
   if (field.kind === "text") { if (field.required && said === "") return { missing: field.missing ?? `Answer first: ${field.label}` }; if (said !== "" && least !== undefined && Array.from(said).length < least) return { missing: `Say a little more (at least ${String(least)} characters): ${field.label}` }; if (said !== "") values[field.id] = said; }
   else { const ticked = ticks[field.id] === true; if (field.required && !ticked) return { missing: `Answer first: ${field.label}` }; if (ticked && field.value !== undefined) values[field.id] = field.value; }
  }
  return { values };
 };
 const full = wide ? { style: { width: "100%" } } : {};
 if (!action.allowed) return <ActionButton action={shown} presser={presser} primary={primary} onWords={onWords} wide={wide} />;
 if (!open) return <Button variant={primary ? "primary" : "quiet"} onClick={() => { setOpen(true); }} aria-expanded={false} data-testid={ids.open} data-action={action.id} data-primary={primary || undefined} {...full}>{shown.label}</Button>;
 const firstText = fields.find(field => field.kind === "text")?.id;
 return <Stack gap={8} data-testid={ids.form}>
  {fields.map(field => <Stack key={field.id} gap={4} data-testid={ids.field(field.id)}>
   {field.kind === "text"
    ? <Textarea id={`${uid}-${field.id}`} label={<>{field.label}<Text span inherit c="dimmed"> ({field.required ? "required" : "optional"})</Text></>} rows={wide ? 2 : 3} maxLength={field.max ?? OVERRIDE_REASON_LIMITS.max} value={given[field.id] ?? ""} autoFocus={field.id === firstText} onChange={event => { setGiven({ ...given, [field.id]: event.target.value }); }} />
    : <Fieldset variant="unstyled" p={0} {...(field.heading === undefined ? {} : { legend: field.heading })}>{field.lines.length > 0 && <Gaps lines={field.lines} />}
     <Checkbox checked={ticks[field.id] === true} onChange={event => { setTicks({ ...ticks, [field.id]: event.currentTarget.checked }); }} label={<><VisibleText text={field.label} />{field.required && <Text span inherit c="dimmed"> (required)</Text>}</>} /></Fieldset>}
  </Stack>)}
  <ActionRow wide={wide}><ActionButton action={shown} presser={presser} primary={primary} onWords={onWords} form={form} wide={wide} /><Button variant="quiet" onClick={() => { setOpen(false); }} data-testid={ids.cancel} {...full}>{CARD_WORDS.goBack}</Button></ActionRow>
 </Stack>;
}

/**
 * "Release the hold" (Code's `hold.release`, owner decision 12-11), beside Send back at a login-bypass hold. It opens a form drawn from the action's own `inputs`: the typed reason (10 to 400 characters, multiline) and the tick that says what the person saw
 * (how many findings, or "unchecked"); the press then goes to Code's danger confirm, which lists the files and kinds. Nothing is sent until both are answered.
 */
export function OverrideAction({ action, presser, onWords }: { action: TaskViewAction; presser: Presser; onWords: () => void }) {
 // Code sends the form with the action; an action that came without a reason input still asks for the reason (Code refuses a press without one).
 const sent = overrideFieldsOf(action), fields = sent.some(field => field.kind === "text") ? sent : [{ id: "override_reason", kind: "text" as const, label: OVERRIDE_REASON_LABEL, required: true, min: OVERRIDE_REASON_LIMITS.min, max: OVERRIDE_REASON_LIMITS.max, lines: [] }, ...sent];
 return <FormAction action={action} fields={fields} presser={presser} onWords={onWords} ids={HOLD_IDS} />;
}

/** One button of a box: the form of its typed values when the action needs them (see `typedFieldsOf`), else the plain button. */
export function ActionFor({ action, presser, primary, onWords, form, wide = false, merging = false, label, ids }: { ids?: FormIds | undefined; action: TaskViewAction; presser: Presser; primary: boolean; onWords: () => void; form?: PressForm | undefined; wide?: boolean; merging?: boolean; label?: string }) {
 if (isHoldRelease(action)) return <OverrideAction action={action} presser={presser} onWords={onWords} />;
 const fields = form === undefined ? typedFieldsOf(action, merging) : [];
 const named = label === undefined ? action : { ...action, label };
 return fields.length > 0 ? <FormAction action={action} fields={fields} presser={presser} onWords={onWords} primary={primary} wide={wide} {...(label === undefined ? {} : { label })} {...(ids === undefined ? {} : { ids })} /> : <ActionButton action={named} presser={presser} primary={primary} onWords={onWords} form={form} wide={wide} />;
}

/** The row of a box's buttons; in the decision column (`wide`) they are one under the other. */
export function ActionRow({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
 return <Flex direction={wide ? "column" : "row"} wrap="wrap" align={wide ? "stretch" : "center"} rowGap={8} columnGap={12} mt={wide ? 0 : 4} data-testid="task-view-actions">{children}</Flex>;
}

/** A short bulleted list of Code's lines (what was not covered, what Rovara tried, what a plan leaves out). */
export function Gaps({ lines }: { lines: ReactNode[] }) {
 return <List size="xs" withPadding mt={4} spacing={4}>{lines.map((line, index) => <List.Item key={index}>{line}</List.Item>)}</List>;
}

/** The compact proof line (a box with nothing to decide): the proof in one line beside the action, with "Not checked" one click away (P5). */
function ProofLine({ proof, onProof }: { proof: ProofSummary; onProof: () => void }) {
 const [open, setOpen] = useState(false), gaps = notCheckedLine(proof.notChecked), listId = useId(), how = howLine(proof);
 return <Text component="div" size="xs" style={tabular} data-level={proof.level}>
  <Anchor component="button" type="button" mih={24} {...linkProps} onClick={onProof}>{proofLine(proof)}</Anchor>
  {how !== undefined && <Text span inherit c="dimmed" data-testid="task-view-how"> · {how}</Text>}
  {gaps !== undefined && <> · <Anchor component="button" type="button" mih={24} {...linkProps} aria-expanded={open} aria-controls={listId} onClick={() => { setOpen(!open); }}>{gaps} {open ? "▾" : "▸"}</Anchor></>}
  {open && <Box id={listId}><Gaps lines={proof.notChecked.map(gap => <><VisibleText text={gap.what} /> <Text span inherit c="dimmed">(<VisibleText text={gap.why} />)</Text></>)} /></Box>}
  {usedSandboxAccounts(proof) && <Text inherit component="p" c="dimmed" data-testid="task-view-box-sandbox-note">{SANDBOX_NOTE}</Text>}
 </Text>;
}

/** The status banner at the top of a decision column: one line, its tone said by its colour AND its words. */
export function Banner({ tone, children, testId }: { tone: "ok" | "bad" | "attention" | "neutral"; children: ReactNode; testId?: string }) {
 const color = tone === "neutral" ? "var(--rv-text-muted)" : TONE_COLOR[tone]!;
 return <Text component="p" size="sm" fw={600} p="8px 12px" c={color} bg={tone === "neutral" ? "var(--rv-bg-sunken)" : `color-mix(in srgb, ${color} ${tone === "bad" ? 12 : 14}%, var(--rv-bg-raised))`} style={{ borderRadius: "var(--rv-radius-md, 6px)", ...tabular }} data-tone={tone} data-testid={testId}>{children}</Text>;
}

/**
 * One row of a requirements table (the plan card's and the Proof tab's): the number, then one cell for each of `ratios` (their widths in parts). A sub-requirement is indented behind a thin rule, its number small and grey. On a phone the
 * number and the first cell share the first line and every other cell goes under it. `head` is the row of column names, left out on a phone.
 */
export function ReqRow({ ratios, num, sub = false, head = false, cellRole, children, ...rest }: { ratios: readonly number[]; num: ReactNode; sub?: boolean; head?: boolean; cellRole?: string; children: ReactNode } & Omit<ComponentProps<"div">, "children" | "ref" | "style" | "color">) {
 const phone = useBelow(640), off = sub ? 48 : 32;
 if (head && phone) return null;
 return <Flex gap={phone ? "2px 8px" : 16} wrap={phone ? "wrap" : "nowrap"} align="flex-start" {...(head ? { fz: "xs", fw: 600, c: "dimmed", py: 6 } : {})} style={{ overflowWrap: "anywhere", ...(head ? { borderBottom: RULE } : {}) }} {...rest}>
  <Box component="span" w={phone ? sub ? 40 : 24 : 40} flex="none" role={cellRole} {...(sub ? { fz: "xs", c: "dimmed" } : head ? { c: "transparent" } : { fw: 600 })}
   style={{ ...tabular, ...(sub ? { whiteSpace: "nowrap", borderLeft: "2px solid var(--rv-border)", paddingLeft: 8 } : {}), ...(head ? { overflow: "hidden", whiteSpace: "nowrap" } : {}) }}>{num}</Box>
  {Children.toArray(children).map((cell, at) => <Box key={at} role={cellRole} miw={0} {...(phone && at > 0 ? { flex: "none", w: `calc(100% - ${String(off)}px)`, ml: off } : { flex: phone ? "1 1 0" : `${String(ratios[at])} 1 0` })}>{cell}</Box>)}
 </Flex>;
}

/** One labelled fact: the label in a narrow column and the words beside it (under it on a phone). */
export function Facts({ label, testId, labelWidth = 72, children }: { label: string; testId: string; labelWidth?: number; children: ReactNode }) {
 const phone = useBelow(640);
 return <Flex direction={phone ? "column" : "row"} gap={phone ? 0 : labelWidth === 72 ? 12 : 16} data-testid={testId}>
  <Text component="dt" inherit c="dimmed" {...(phone ? {} : { w: labelWidth })} flex="none">{label}</Text>
  <Text component="dd" inherit m={0} flex={1} miw={0} style={{ overflowWrap: "anywhere", ...tabular }}>{children}</Text>
 </Flex>;
}

/** The labelled facts of a decision column (Cost, Limit, Risk, Changed ...): a row is left out when it has no words, never guessed. */
export function FactRows({ rows }: { rows: ReadonlyArray<readonly [label: string, words: ReactNode, key: string]> }) {
 const shown = rows.filter(([, words]) => words !== undefined && words !== null && words !== false && words !== "");
 return shown.length === 0 ? null : <Stack component="dl" gap={4} m={0} pt={8} fz="xs" style={{ borderTop: RULE }}>{shown.map(([label, words, key]) => <Facts key={key} label={label} testId={`fact-${key}`}>{words}</Facts>)}</Stack>;
}

const MARKS = { ok: "\u2713", bad: "\u2715", attention: "\u26a0", unknown: "?", note: "\u2022" } as const;
const MARK_COLOR = { ok: "var(--rv-status-done)", bad: "var(--rv-status-failed)", attention: "var(--rv-status-needs-you)" } as const;
/** One mark and one sentence per line (a plan check, a proof column). */
export function MarkList({ lines }: { lines: ReadonlyArray<{ key: string; mark: keyof typeof MARKS; text: string }> }) {
 return <Stack component="ul" gap={6} m={0} p={0} fz="xs" style={{ listStyle: "none" }}>{lines.map(line => <Flex component="li" key={line.key} gap={6} data-mark={line.mark}>
  <Box component="span" w={16} flex="none" c={MARK_COLOR[line.mark as keyof typeof MARK_COLOR] ?? "var(--rv-text)"} aria-hidden="true">{MARKS[line.mark]}</Box><span><VisibleText text={line.text} /></span>
 </Flex>)}</Stack>;
}
/** The proof in the decision column: the banner ("Proven 4 of 5 · 1 couldn't check"), then the lines, one mark and one sentence each, then the sandbox note when a signed-in browser check proved something. */
export function ProofColumn({ proof }: { proof: ProofSummary }) {
 const lines = proofLinesOf(proof), counts = proofCounts(proof);
 if (counts.total === 0 && lines.length === 0) return null;
 return <Stack gap={8} data-testid="task-view-proof-column">
  <Banner tone={proofTone(proof)} testId="task-view-proof-banner">{proofLine(proof)}</Banner>
  {proof.summary !== undefined && <Text component="p" size="xs" c={proof.summary.tone === "blocked" ? "var(--rv-status-failed)" : "dimmed"} data-testid="task-view-proof-summary" data-tone={proof.summary.tone}><VisibleText text={proof.summary.safe} /></Text>}
  <Text component="h3" size="xs" fw={600} mb={4}>Proof</Text>
  <MarkList lines={lines} />
  {usedSandboxAccounts(proof) && <Text inherit component="p" c="dimmed" data-testid="task-view-box-sandbox-note">{SANDBOX_NOTE}</Text>}
 </Stack>;
}

/** The stop's own lines: the cause, how many tries, who can fix it, and the evidence. */
function StopLines({ stop, view }: { stop: TypedStop; view: OneTaskView }) {
 const link = useSafeLink(view.id), evidence = link(stop.evidence), tried = stop.tried ?? [], tries = tried.length > 0 ? undefined : attemptsLine(stop.attempts);
 return <div data-testid="task-view-stop" data-code={stop.code}>
  <Text component="p" size="sm"><VisibleText text={stop.cause} /></Text>
  {tried.length > 0 && <div data-testid="task-view-tried"><Text component="h3" size="xs" fw={600} mb={4}>What Rovara tried</Text><Gaps lines={tried.map(line => <VisibleText text={line} />)} /></div>}
  <Text inherit component="p" c="dimmed">{tries !== undefined && <>{tries} </>}Who can fix it: {fixerWords(stop.fixer, view.move)}.{stop.incidentRef !== undefined && <> Reference <Text span inherit ff="monospace" style={{ fontSize: "0.92em" }}><VisibleText text={stop.incidentRef} /></Text>.</>}
   {evidence !== undefined && <> <Anchor href={evidence} target="_blank" rel="noopener noreferrer" {...linkProps}>What happened ↗</Anchor></>}</Text>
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
export function MergeRules({ counts, checks = [], ticked, onTick, reason, onReason, onFix, fixAction }: { counts: ReturnType<typeof proofCounts>; /** No-CI repo: one line for each Rovara check that gave no verdict and covers no requirement (Code's tick `lines`), accepted by the same tick. */ checks?: readonly string[]; ticked: boolean; onTick: (value: boolean) => void; reason: string; onReason: (value: string) => void; onFix: () => void; fixAction?: ReactNode }) {
 return <>
  {counts.could_not_check + checks.length > 0 && <Stack gap={4} pt={8} style={{ borderTop: RULE }} data-testid="merge-accept-unchecked">
   {checks.length > 0 && <ul style={{ margin: 0, paddingLeft: 18 }} data-testid="merge-unchecked-checks">{checks.map((line, index) => <li key={`${String(index)}:${line}`}><Text span inherit><VisibleText text={line} /></Text></li>)}</ul>}
   <Checkbox checked={ticked} onChange={event => { onTick(event.currentTarget.checked); }} label={<>{MERGE_PROOF_WORDS.acceptUnchecked(counts.could_not_check, checks.length)}<Text span inherit c="dimmed"> (required)</Text></>} />
  </Stack>}
  {counts.failed > 0 && <Stack gap={4} pt={8} style={{ borderTop: RULE }} data-testid="merge-failed-reason">
   <Textarea label={<>{MERGE_PROOF_WORDS.failedReason}<Text span inherit c="dimmed"> (required)</Text></>} rows={2} maxLength={500} value={reason} onChange={event => { onReason(event.target.value); }} />
   <span>{fixAction ?? <Button variant="quiet" onClick={onFix} data-testid="merge-ask-fix">Ask Rovara to fix</Button>}</span>
  </Stack>}
 </>;
}

/** The small upper-case word over a box's headline: where the task is (the colour only follows the tone). */
export function Kicker({ tone, testId, children }: { tone: string; testId: string; children: ReactNode }) {
 return <Text component="p" size="xs" fw={600} tt="uppercase" c={tone === "attention" || tone === "bad" ? TONE_COLOR[tone]! : "dimmed"} data-testid={testId} style={{ letterSpacing: ".06em" }}>{children}</Text>;
}

/** A box on the task page: a raised, bordered panel with a coloured edge for a tone that needs the reader. */
const boxProps = (tone: string) => { const edge = TONE_COLOR[tone];return { bg: "var(--rv-bg-raised)", bdrs: "md", style: { border: RULE, borderLeft: edge === undefined ? RULE : `3px solid ${edge}` } } as const; };

/**
 * The two-column card of the mocks (01 to 06, 09, 10, 11): what is decided on the left (`head`, then `body`), the decision column on the right (`side`). In the page's normal flow: no max height, no scroll, nothing sticky. The column starts
 * level with the title, so the buttons are on the first screen however long the left grows. On a phone the head comes first, then the decision column, then the long list.
 */
export function DecisionCard({ tone, head, body, side, ...props }: { tone: string; head: ReactNode; body: ReactNode; side: ReactNode; "aria-labelledby": string; "data-testid": string; "data-two-column": boolean; "data-plan-card"?: boolean }) {
 const wide = !useBelow(900), box = boxProps(tone);
 return <Box component="section" display="grid" bg={box.bg} bdrs={box.bdrs} data-tone={tone} {...props}
  style={{ ...box.style, alignItems: "start", gap: "12px 0", gridTemplateColumns: wide ? "minmax(0, 1fr) 340px" : "minmax(0, 1fr)", gridTemplateAreas: wide ? "\"head side\" \"body side\"" : "\"head\" \"side\" \"body\"", gridTemplateRows: wide ? "auto 1fr" : "none" }}>
  <Stack gap={8} miw={0} p={wide ? "16px 24px 0 20px" : "16px 16px 0"} data-part="head" style={{ gridArea: "head" }}>{head}</Stack>
  <Stack gap={12} miw={0} p={wide ? "0 24px 20px 20px" : "0 16px 16px"} data-part="body" style={{ gridArea: "body" }}>{body}</Stack>
  <Stack gap={12} miw={0} p={wide ? "16px 20px 20px" : 16} bg="var(--rv-bg-sunken)" data-part="side" data-testid="task-view-decision"
   style={{ gridArea: "side", alignSelf: "stretch", ...(wide ? { borderLeft: RULE, borderRadius: "0 8px 8px 0" } : { borderTop: RULE, borderBottom: RULE, marginTop: 12 }) }}>{side}</Stack>
 </Box>;
}

/**
 * Beta 1211 (W1211-23): the proof beside "Ready to merge", from the merge move itself (`mergeApproval.summary` and `notProven`): the four counts, what changed, why it is or is not safe, and each requirement that is not proven
 * with its state and reason. A person never merges after reading "Everything required is in" alone. It informs only: the rules below stay the only gate. Nothing when an older Code sends no summary.
 */
export function MergeProof({ approval }: { approval: NonNullable<OneTaskView["mergeApproval"]> }) {
 const summary = approval.summary;
 if (summary === undefined) return null;
 const { counts } = summary, parts = [`${PROOF_WORDS.proven} ${String(counts.proven)} of ${String(counts.total)}`, ...(counts.notProven > 0 ? [`${PROOF_WORDS.not_proven} ${String(counts.notProven)}`] : []), ...(counts.couldNotCheck > 0 ? [`${PROOF_WORDS.could_not_check} ${String(counts.couldNotCheck)}`] : []), ...(counts.failed > 0 ? [`${PROOF_WORDS.failed} ${String(counts.failed)}`] : [])];
 return <Stack gap={4} pt={8} style={{ borderTop: RULE }} data-testid="merge-proof" data-tone={summary.tone}>
  <Text inherit component="p" fw={600}>{parts.join(" · ")}</Text>
  {summary.changed !== undefined && <Text inherit component="p" c="dimmed"><VisibleText text={summary.changed} /></Text>}
  <Text inherit component="p"><VisibleText text={summary.safe} /></Text>
  {approval.notProven !== undefined && <ul style={{ margin: 0, paddingLeft: 18 }} aria-label="Not proven" data-testid="merge-not-proven">{approval.notProven.map(row => <li key={row.id}><Text span inherit><VisibleText text={stopped(`${row.id} ${row.text}: ${PROOF_WORDS[row.state]}${row.reason === undefined ? "" : `. ${row.reason}`}`)} /></Text></li>)}</ul>}
 </Stack>;
}

/** The action box: first on the page (7.6). A box with something to decide is the two-column card of the mocks: the words and the pictures on the left, the decision column on the right (the proof, the facts, the buttons), so the buttons are on the first screen however long the left grows. A box with nothing to decide is two lines. */
export function ActionBox({ view, presser, onProof, onWords, onPicture, asked }: { view: OneTaskView; presser: Presser; onProof: () => void; onWords: () => void; onPicture: (index: number) => void; /** What the decision is about, drawn in the card's body (the comments of a pull request feedback choice). */ asked?: ReactNode }) {
 const primary = view.stop?.action ?? view.action;
 // A stop's own action is the primary one; the view's action, when it differs, joins the quiet ones (at most three, as the view sends them: Code API 1.47 raised the cap from two so Reject stays when Design first shows).
 const quiet = [...(view.stop !== undefined && view.action !== undefined && view.action.id !== view.stop.action.id ? [view.action] : []), ...view.secondary].filter(action => action.id !== primary?.id).slice(0, TASK_VIEW_SECONDARY_MAX);
 // Code's `mergeApproval` (the one list the door, Slack and the merge core read) says how many couldn't be checked or failed and what to ask; an older Code sends none, and the page counts the proof itself.
 const counts = proofCounts(view.proof), merging = primary !== undefined && MERGE.test(primary.id) && view.stop === undefined;
 // The same test the page uses (`TaskViewPage`) for whether a request to change is the message box's: at a pull request that is ready to merge, even beside a stop, it never presses a plan decision.
 const mergeWait = view.wait?.code === "READY_TO_MERGE";
 const ask = view.mergeApproval === undefined ? counts : { ...counts, could_not_check: view.mergeApproval.couldNotCheck, failed: view.mergeApproval.failed };
 // No CI: Code also asks this tick for each of Rovara's own checks that gave no verdict and covers no requirement, one line each (the field's `lines`); its value is the two counts together.
 const checks = view.mergeApproval?.fields.find(field => field.id === "accept_unchecked")?.lines ?? [], unchecked = ask.could_not_check + checks.length;
 const [ticked, setTicked] = useState(false), [reason, setReason] = useState("");
 const form: PressForm | undefined = !merging ? undefined : () => {
  if (unchecked > 0 && !ticked) return { missing: MERGE_PROOF_WORDS.needsAccept(ask.could_not_check, checks.length) };
  const need = view.mergeApproval?.fields.find(field => field.id === "failed_reason")?.min ?? MERGE_FAILED_REASON_MIN;
  if (ask.failed > 0 && Array.from(reason.trim()).length < need) return { missing: need === MERGE_FAILED_REASON_MIN ? MERGE_PROOF_WORDS.needsReason : `Say why it is OK to merge with a failed requirement (at least ${String(need)} characters), or ask Rovara to fix it.` };
  // The values the merge needs of this standing: the count the person saw and their reason, as Code's merge core checks them.
  return { values: { ...(unchecked > 0 ? { accept_unchecked: String(unchecked) } : {}), ...(ask.failed > 0 ? { failed_reason: reason.trim() } : {}) } };
 };
 const kicker = kickerOf(view), wide = decidesHere(view), proof = showsProof(view) && counts.total > 0;
 const picture = view.proof.pictures[0], pictures = wide && view.wait?.code === "READY_TO_MERGE" && picture !== undefined;
 const actions = (primary !== undefined || quiet.length > 0) && <ActionRow wide={wide}>
  {primary !== undefined && <ActionFor action={primary} presser={presser} primary onWords={onWords} form={form} wide={wide} merging={mergeWait} />}
  {quiet.map(action => <ActionFor key={action.id} action={action} presser={presser} primary={false} onWords={onWords} wide={wide} merging={mergeWait} {...(merging && needsWords(action) && /request-changes$/u.test(action.id) ? { label: CARD_WORDS.askForChanges } : {})} />)}
 </ActionRow>;
 const note = primary?.confirm !== undefined && view.stop === undefined && <Text inherit component="p" c="dimmed"><VisibleText text={primary.confirm} /></Text>;
 const head = <>
  {kicker !== undefined && <Kicker tone={statusTone(view)} testId="task-view-kicker">{kicker}</Kicker>}
  <Text component="h2" id="task-view-headline" size="md" fw={600} lh={1.4} style={{ overflowWrap: "anywhere" }}><VisibleText text={view.headline} /></Text>
  {view.stop !== undefined && <StopLines stop={view.stop} view={view} />}
 </>;
 if (!wide) return <Stack component="section" gap={8} p={16} {...boxProps(statusTone(view))} data-tone={statusTone(view)} aria-labelledby="task-view-headline" data-testid="task-view-box">
  {head}
  {showsProof(view) && <ProofLine proof={view.proof} onProof={onProof} />}
  {note}{actions}
 </Stack>;
 return <DecisionCard tone={statusTone(view)} aria-labelledby="task-view-headline" data-testid="task-view-box" data-two-column head={head}
  body={<>
   {asked}
   {pictures && <>
    <PicturePair picture={picture} taskId={view.id} index={0} onOpen={onPicture} compact />
    <Text inherit component="p" c="dimmed"><Anchor component="button" type="button" mih={24} {...linkProps} onClick={onProof}>All pictures and each requirement are in Proof, below</Anchor></Text>
   </>}
   {view.stop !== undefined && proof && <Text inherit component="p" c="dimmed">Each requirement, with its result and reason, is in Proof below.</Text>}
  </>}
  side={<>
   {proof && <ProofColumn proof={view.proof} />}
   <FactRows rows={[["Changed", changedWords(view.proof.candidate), "changed"], ["Cost", costColumnWords(view.cost), "cost"]]} />
   {merging && view.mergeApproval !== undefined && <MergeProof approval={view.mergeApproval} />}
   {merging && <MergeRules counts={ask} checks={checks} ticked={ticked} onTick={setTicked} reason={reason} onReason={setReason} onFix={onWords} fixAction={view.mergeApproval?.askToFix === undefined ? undefined : <ActionButton action={view.mergeApproval.askToFix} presser={presser} primary={false} onWords={onWords} />} />}
   {actions}{note}
   {view.deciders !== undefined && <Text component="p" size="xs" data-testid="task-view-deciders">Who can decide: <VisibleText text={view.deciders} /></Text>}
  </>} />;
}
