// ONE-PLAN 1210 (PLAN.md 7.6, 7.7, Appendix C.4 and C.5): the pieces at the top of the task page, drawn from Code's task view only. The status pill, the four-stage row, and the ACTION BOX: the verdict
// (Code's headline), one primary button, the proof in one line with "Not checked" one click away, and for a stop its cause, who can fix it and a button that works. Nothing here decides a status or an action.
import { Children, createContext, useContext, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Anchor, Box, Checkbox, Flex, Group, List, Paper, Stack, Text, Textarea, VisuallyHidden } from "@mantine/core";
import { MERGE_FAILED_REASON_MIN, MERGE_PROOF_WORDS, mergePendingWordsOf, mergeProofStandingOf, planCardCostRow, proofCountLine, proofReasonOf, stageActionOf, type MergeAcceptGaps, type OneTaskView, type ProofSummary, type TaskViewAction, type TypedStop } from "@agentx/contracts/web";
import { Button } from "../../design/Button.js";
import { mergeAskWordsOf, quietMergeOf, quietMergeWhileChecking } from "../../api/merge-quiet.js";
import { VisibleText } from "../../design/VisibleText.js";
import { LinkedText } from "./LinkedText.js";
import { ApiError } from "../../api/errors.js";
import { RULE, linkProps, tabular, useBelow, useSafeLink } from "./links.js";
import { PicturePair } from "./pictures.js";
import type { PressAnswer, PressExtras, PressPending } from "../../api/task-view.js";
import { SANDBOX_NOTE, usedSandboxAccounts } from "./proof-how.js";
import { CARD_WORDS } from "./plan-card.js";
import { checkForm, formFieldsOf, initialAnswers, readFields, titleOf, type FormAnswers, type FormField, type FormValues } from "./form-spec.js";
import { FormFields } from "./FormFields.js";
import { GrowthFindings, growthFindingsOf } from "./GrowthFindings.js";
import { TaskStatusWord } from "./TaskStatusWord.js";
import { PROOF_WORDS, acceptedFindingsWords, STAGES, STAGE_MARK_WORDS, TONE_COLOR, attemptsLine, changedWords, ownAccountStopLine, fixerWords, isImplementationDetail, notCheckedLine, proofCounts, proofLine, proofLinesOf, proofTone, requirementNotes, showsProof, stageMarks, statusLine, statusTone, stopped, usd } from "./words.js";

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

/** Plan ✓ ── Build ✓ ── Proof ✕ ── Pull request ○ (Code's one list of step names), with each mark said in words for a screen reader. */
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
/**
 * An action with no form of its own that writes in the message box: the page's text path for a message to Rovara. Code says which moves are the message box itself (`TaskViewAction.opensBox`) and sends a form (`fields`) with every move that needs typed
 * values (JOURNEY-CODE 1213); a move WITH a form is always drawn from it, never routed here. The page keeps no list of action ids for this.
 */
export const needsWords = (action: TaskViewAction): boolean => formFieldsOf(action).length === 0 && action.opensBox === true;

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

/** The address's `?action=<id>&answer=<option>` (Today's answer buttons and "Answer" links): the page opens that action's form, with the answer ticked when it names one of the options. */
export interface DeepLink { action: string; answer?: string | undefined }
export const DeepLinkContext = createContext<DeepLink | undefined>(undefined);
/** The answers a form starts with: its own initial ones, then the option the address named (by value or by words) on the first choice that offers it. */
function startAnswers(fields: readonly FormField[], link: DeepLink | undefined, actionId: string): FormAnswers {
 const answers = initialAnswers(fields);
 if (link?.action !== actionId || link.answer === undefined) return answers;
 const wanted = link.answer.trim().toLowerCase();
 for (const field of fields) {
  if (field.kind !== "choice") continue;
  const found = field.options.find(option => option.value.toLowerCase() === wanted || option.label.toLowerCase() === wanted);
  if (found !== undefined) { answers[field.id] = found.value; break; }
 }
 return answers;
}

/** The button's look: the primary one is blue; a button Code marks `secondary` (a Merge that is not fully proven) has its own outline, never the blue; every other quiet one is plain. */
export const variantOf = (action: Pick<TaskViewAction, "kind">, primary: boolean): "primary" | "secondary" | "quiet" => (primary ? "primary" : action.kind === "secondary" ? "secondary" : "quiet");
/** Whether the action is drawn as the primary button: Code's `kind` when it says, else where the page put it (the view's one action is the primary one). */
export const isPrimary = (action: Pick<TaskViewAction, "kind">, slot: boolean): boolean => (action.kind === undefined ? slot : action.kind === "primary");

/** One button of the view. A press that needs a confirm sentence asks once, in place; the press shows at once ("Merging…"); a refusal is said beside the button and the button stays. */
/** `wide`: the decision column's own buttons, one under the other and the full width. */
export function ActionButton({ action, presser, primary, onWords, form, wide = false }: { action: TaskViewAction; presser: Presser; primary: boolean; onWords: () => void; form?: PressForm | undefined; wide?: boolean }) {
 const link = useContext(DeepLinkContext);
 // An address that names this action (Today's "Stop" or "Close" on a row) opens its confirm at once when it has a sentence of its own; nothing is ever pressed for the person.
 const [asking, setAsking] = useState(() => link?.action === action.id && action.confirm !== undefined && action.allowed && form === undefined && !needsWords(action)), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), confirmRef = useRef<HTMLButtonElement>(null), errorId = useId();
 // Code held the last press: for the person's confirmation (its sentence, then the confirm step sends `confirmed`), or for an approval (who can approve; the button stays to press again).
 const [held, setHeld] = useState<PressPending>(), [note, setNote] = useState<string>();
 // The fields a held confirm asks for (Close with unpublished work: discard it or not): the answers, and the answers the held confirm was made for. A change asks Code again, so the confirm and its digest always belong to the values the person sees.
 const [confirmAnswers, setConfirmAnswers] = useState<FormAnswers>({}), madeFor = useRef("");
 // The inputs the button's own form already sent with the press ("Approve anyway": the reason and the tick). Code repeats the move's whole form with its confirm; those inputs are answered, so the confirm never asks for them a second time.
 const [sent, setSent] = useState<string[]>([]), [formError, setFormError] = useState(false);
 useEffect(() => { if (asking) confirmRef.current?.focus(); }, [asking]);
 useEffect(() => { if (note === undefined) return;const clear = setTimeout(() => { setNote(undefined); }, 4000);return () => { clearTimeout(clear); }; }, [note]);
 // "Answer first: ..." said beside the button goes away as soon as the form is whole (the tick is set, the reason is typed): it must not stay red under a button that would now go through.
 const formGiven = formError ? form?.() : undefined, shownError = formError && (formGiven === undefined || !("missing" in formGiven)) ? undefined : error;
 // A confirm asks only for what the press did not already carry: the inputs the button's own form holds now (the merge's tick, "Approve anyway"'s reason) and the ones its last press already sent. Code repeats the move's whole form with its confirm; those answers are given, so the confirm box never asks for them a second time.
 const carried = (() => { const given = held?.kind === "confirm" ? form?.() : undefined;return new Set([...sent, ...(given !== undefined && "values" in given ? Object.keys(given.values) : [])]); })();
 // A per-item field (each finding's Fix or Accept) is answered by its items' own values, keyed by their ids: when the press carries those, Code's repeat of the field is not drawn a second time.
 const confirmFields = held?.kind === "confirm" ? (held.fields ?? []).filter(field => !carried.has(field.id) && !(field.kind === "per-item" && field.items.some(item => carried.has(item.id)))) : [];
 async function go(confirmedAsked = false, answers: FormAnswers = confirmAnswers) {
  // A press with a form of its own typed values (a reason) is made with them; only a press that writes in the message box goes there.
  if (form === undefined && needsWords(action)) { onWords();return; }
  // The form (a plan approval's reason and acceptances) must be whole before anything is sent; what is missing is said beside the button.
  const given = form?.();
  if (given !== undefined && "missing" in given) { setFormError(true);setError(given.missing);return; }
  // The fields of the held confirm are part of the press: whole before it is sent, and a yes counts only for the values its confirm was made for.
  let confirmed = confirmedAsked, extra: FormValues = {};
  if (held?.kind === "confirm" && confirmFields.length > 0) {
   const checked = checkForm(confirmFields, answers);
   if ("missing" in checked) { setError(checked.missing);return; }
   extra = checked.values;
   if (confirmed && JSON.stringify(extra) !== madeFor.current) confirmed = false;
  }
  const values = { ...(given?.values ?? {}), ...extra };
  if (given !== undefined) setSent(Object.keys(given.values));
  // The yes to a confirm counts only for the confirm Code showed: its digest goes back with the press.
  const digest = confirmed && held?.kind === "confirm" ? held.digest : undefined, keepAsking = held?.kind === "confirm" && !confirmedAsked;
  setBusy(true);setFormError(false);setError(undefined);if (!keepAsking) setAsking(false);setNote(undefined);
  try {
   const answer = await presser.press(action, confirmed, { ...(digest === undefined ? {} : { confirmDigest: digest }), ...(Object.keys(values).length === 0 ? {} : { values }) });
   setHeld(answer?.pending);
   if (answer?.pending?.kind === "confirm") { madeFor.current = JSON.stringify(extra);setConfirmAnswers(previous => ({ ...initialAnswers(answer.pending?.kind === "confirm" ? answer.pending.fields ?? [] : []), ...previous }));setAsking(true); }
   // Accepted with no new view in the answer: the page reads the view again; say so instead of nothing.
   else if (answer?.pending === undefined && answer?.done === true && answer.view === undefined && answer.href === undefined) setNote("Done. Refreshing…");
  }
  catch (failure) {
   setError(failure instanceof ApiError && failure.status === 501 ? "This button isn't available on this Rovara yet. Reload the page in a moment." : failure instanceof ApiError && failure.message !== "" ? failure.message : "That didn't go through. Try again.");
  }
  finally { setBusy(false); }
 }
 const confirmWords = held?.kind === "confirm" ? (held.words ?? action.confirm ?? "Confirm to go ahead.") : action.confirm ?? "";
 const confirmedPress = held?.kind === "confirm";
 const variant = variantOf(action, primary), full = wide ? { style: { width: "100%" } } : {};
 if (presser.refuses?.(action) === true) return <Button variant={variant} lockedReason={LINK_REFUSED} data-testid="task-view-action" {...full}>{action.label}</Button>;
 if (!action.allowed) return <Button variant={variant} lockedReason={action.whyNot ?? "You can't do this here."} data-testid="task-view-action" {...full}>{action.label}</Button>;
 const danger = held?.kind === "confirm" && held.lines?.danger === true, title = held?.kind === "confirm" ? held.title ?? titleOf(action) : titleOf(action);
 // A change to a field of the held confirm: a choice or a tick is a finished answer, so Code is asked again at once; a typed line when the person leaves it.
 const onConfirmField = (id: string, value: string | string[], settled: boolean) => { const next = { ...confirmAnswers, [id]: value };setConfirmAnswers(next);if (settled && !busy) void go(false, next); };
 // A confirm drawn in a row of buttons (a task with no card, such as one still starting: Stop beside Close) takes its own full line, so it can never sit over the button beside it.
 return <Flex component="span" direction={wide ? "column" : "row"} wrap="wrap" align={wide ? "stretch" : "center"} gap={8} data-primary={primary || undefined} {...(asking && !wide ? { style: { flex: "1 1 100%", minWidth: 0 }, "data-asking": "" } : {})}>
  {asking
   ? <Paper withBorder p={12} bg="color-mix(in srgb, var(--rv-status-needs-you) 8%, var(--rv-bg-raised))" bd={`1px solid ${danger ? "var(--rv-status-failed)" : "var(--rv-status-needs-you)"}`} role="group" aria-label={"Confirm " + (title ?? action.label)} data-danger={danger ? "" : undefined} data-testid="task-view-confirm-box">
    <Stack gap={8}>
     {held?.kind === "confirm" && held.changed === true && <Text size="xs" role="status" data-testid="task-view-confirm-changed">{CONFIRM_CHANGED_WORDS}</Text>}
     {held?.kind === "confirm" && held.lines !== undefined ? <ConfirmList lines={held.lines} /> : <>{title !== undefined && <Text inherit fw={600}><VisibleText text={title} /></Text>}<Text size="xs"><VisibleText text={confirmWords} /></Text></>}
     {confirmFields.length > 0 && <Stack gap={8} data-testid="task-view-confirm-form"><FormFields fields={confirmFields} answers={confirmAnswers} onChange={onConfirmField} testId={id => `task-view-confirm-field-${id}`} compact /></Stack>}
     {shownError !== undefined && <Text size="xs" role="alert" c="var(--rv-danger)" data-testid="task-view-confirm-error"><LinkedText text={shownError} /></Text>}
     <Stack gap={6}>
      <Button ref={confirmRef} variant={variant} pending={busy} pendingLabel={action.label + "…"} onClick={() => { void go(confirmedPress); }} data-testid="task-view-confirm" style={{ width: "100%" }}>{held?.kind === "confirm" ? held.lines?.button ?? action.label : action.label}</Button>
      <Button variant="quiet" onClick={() => { setAsking(false);setHeld(undefined);setConfirmAnswers({});setError(undefined); }} style={{ width: "100%" }}>{CARD_WORDS.goBack}</Button>
     </Stack>
    </Stack>
   </Paper>
   : <Button variant={variant} pending={busy} pendingLabel={action.label + "…"} aria-describedby={shownError === undefined ? undefined : errorId} data-testid="task-view-action" data-action={action.id} {...full}
    onClick={() => { if (action.confirm !== undefined && (form !== undefined || !needsWords(action))) { const given = form?.();if (given !== undefined && "missing" in given) { setFormError(true);setError(given.missing);return; }setError(undefined);setAsking(true); } else void go(); }}>{action.label}</Button>}
  {shownError !== undefined && !asking && <Text span id={errorId} role="alert" size="xs" c="var(--rv-danger)"><LinkedText text={shownError} /></Text>}
  {held?.kind === "approval" && <Text span display="block" mt={6} size="sm" c="var(--rv-text)" role="status" data-testid="task-view-approval">{approvalWords(held)}{held.words !== undefined && <> <VisibleText text={held.words} /></>}</Text>}
  {note !== undefined && <Text span inherit c="dimmed" role="status" data-testid="task-view-done">{note}</Text>}
 </Flex>;
}

/** The ids a form's parts carry, so each place that draws one keeps its own test hooks. */
export interface FormIds { open: string; form: string; field: (id: string) => string; cancel: string }
const HOLD_IDS: FormIds = { open: "hold-release-open", form: "task-view-override-form", field: id => `override-field-${id}`, cancel: "hold-release-cancel" };
const ACTION_IDS: FormIds = { open: "task-view-action", form: "task-view-form", field: id => `task-view-form-field-${id}`, cancel: "task-view-form-cancel" };
/** The test hooks of the one move whose form has its own (the hold's release); every other form uses the page's. Only names, never behaviour. */
const idsFor = (action: TaskViewAction): FormIds => (/^hold\.release$/u.test(action.id) ? HOLD_IDS : ACTION_IDS);
/** The form of an action's press: the fields Code sent with it (`action.fields`), drawn by the one generic form. At a pull request that is ready to merge a request to change is the message box's, unless Code sent a form for it. */
export const typedFieldsOf = (action: TaskViewAction): FormField[] => formFieldsOf(action);
/** Whether a press of this action goes to the message box (the page's text path): it writes in the box and Code sent no form for it. */
export const opensBox = (action: TaskViewAction): boolean => needsWords(action);

/**
 * One action whose press needs values (the form Code sent with it): a button that opens the inline form, then the same action button, which sends the values with the press and says what is missing beside the button. Nothing is sent until every
 * required input has an answer. Release the hold, "Ask for changes", Reject, Send back, the questions, Fix or Accept for each finding, and any field Code adds later are this one form.
 */
export function FormAction({ action, fields, presser, onWords, primary = false, wide = false, ids, label, startOpen = false, onClose }: { action: TaskViewAction; fields: FormField[]; presser: Presser; onWords: () => void; primary?: boolean; wide?: boolean; ids?: FormIds; /** The button's words when the page names it its own way ("Ask for changes"). */ label?: string; /** The form is open at once (a list row opens it under itself), and `onClose` says when "Go back" shut it. */ startOpen?: boolean; onClose?: () => void }) {
 const link = useContext(DeepLinkContext), named = link?.action === action.id, formIds = ids ?? idsFor(action);
 const [open, setOpen] = useState(named || startOpen), [answers, setAnswers] = useState<FormAnswers>(() => startAnswers(fields, link, action.id)), shown = label === undefined ? action : { ...action, label };
 const form: PressForm = () => checkForm(fields, answers), area = useRef<HTMLDivElement>(null);
 // The button that opened the form is gone: focus goes to the form's first control (a text box takes it itself; a choice or a tick has none), so a keyboard user is never dropped at the top of the page.
 useEffect(() => { if (open && action.allowed) area.current?.querySelector<HTMLElement>("textarea, input, select")?.focus(); }, [open, action.allowed]);
 const full = wide ? { style: { width: "100%" } } : {};
 if (!action.allowed) return <ActionButton action={shown} presser={presser} primary={primary} onWords={onWords} wide={wide} />;
 if (!open) return <Button variant={variantOf(action, primary)} onClick={() => { setOpen(true); }} aria-expanded={false} data-testid={formIds.open} data-action={action.id} data-primary={primary || undefined} {...full}>{shown.label}</Button>;
 return <Stack ref={area} gap={8} data-testid={formIds.form} {...(titleOf(action) === undefined ? {} : { role: "group", "aria-label": titleOf(action) })}>
  {titleOf(action) !== undefined && <Text size="sm" fw={600}><VisibleText text={titleOf(action)!} /></Text>}
  <FormFields fields={fields} answers={answers} onChange={(id, value) => { setAnswers(previous => ({ ...previous, [id]: value })); }} testId={formIds.field} autoFocus compact={wide} />
  <ActionRow wide={wide}><ActionButton action={shown} presser={presser} primary={primary} onWords={onWords} form={form} wide={wide} /><Button variant="quiet" onClick={() => { setOpen(false);onClose?.(); }} data-testid={formIds.cancel} {...full}>{CARD_WORDS.goBack}</Button></ActionRow>
 </Stack>;
}

/** One button of a box: the form of its values when Code sent one with the action, else the plain button. */
export function ActionFor({ action, presser, primary, onWords, form, wide = false, label, ids }: { ids?: FormIds | undefined; action: TaskViewAction; presser: Presser; primary: boolean; onWords: () => void; form?: PressForm | undefined; wide?: boolean; label?: string }) {
 const fields = form === undefined ? typedFieldsOf(action) : [];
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

/** The compact proof line (a box with nothing to decide): the proof in one line beside the action (Code's `proofCountLine`: HOW it was proven is folded into the count, "Proven 6 of 8 by test · 2 not proven", with no bare "Proven: test." beside it), with "Not checked" one click away (P5). */
function ProofLine({ proof, onProof }: { proof: ProofSummary; onProof: () => void }) {
 const [open, setOpen] = useState(false), gaps = notCheckedLine(proof.notChecked), listId = useId();
 return <Text component="div" size="xs" style={tabular} data-level={proof.level}>
  <Anchor component="button" type="button" mih={24} {...linkProps} onClick={onProof}>{proofCountLine(proof)}</Anchor>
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

const MARKS = { ok: "\u2713", bad: "\u2715", attention: "\u26a0", unknown: "?", checking: "\u2026", note: "\u2022" } as const;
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
 const link = useSafeLink(view.id), evidence = link(stop.evidence), tried = stop.tried ?? [], tries = tried.length > 0 ? undefined : attemptsLine(stop.attempts), ownAccount = ownAccountStopLine(stop);
 return <div data-testid="task-view-stop" data-code={stop.code}>
  <Text component="p" size="sm"><VisibleText text={stop.cause} /></Text>
  {ownAccount !== undefined && <Text component="p" size="sm" data-testid="task-view-own-account-stop">{ownAccount}</Text>}
  {tried.length > 0 && <div data-testid="task-view-tried"><Text component="h3" size="xs" fw={600} mb={4}>What Rovara tried</Text><Gaps lines={tried.map(line => <VisibleText text={line} />)} /></div>}
  <Text inherit component="p" c="dimmed">{tries !== undefined && <>{tries} </>}Who can fix it: {fixerWords(stop.fixer, view.move, stop)}.{stop.incidentRef !== undefined && <> Reference <Text span inherit ff="monospace" style={{ fontSize: "0.92em" }}><VisibleText text={stop.incidentRef} /></Text>.</>}
   {evidence !== undefined && <> <Anchor href={evidence} target="_blank" rel="noopener noreferrer" {...linkProps}>What happened ↗</Anchor></>}</Text>
 </div>;
}

/** The small word above a box's headline: where the task is, in the page's own words (never a status Code did not give). */
export function kickerOf(view: OneTaskView): string | undefined {
 if (view.status === "stopped") return view.stop?.short === undefined ? "Stopped" : `Stopped: ${view.stop.short}`;
 if (view.starting === true && view.status === "working") return "Starting";
 // A pull request that waits to be merged says what Code's merge ask table says for how much of it is proven ("Review before merging", "A requirement failed"); "Ready to merge" only when it is fully proven (or an older Code says nothing).
 if (view.wait?.code === "READY_TO_MERGE") return view.mergeAsk === undefined || view.mergeAsk.oneTap ? "Ready to merge" : mergeAskWordsOf(view);
 // Code's ONE stage-action table, through `stageActionOf`: it says "Draft pull request open" / "Pull request open" while a pull request waits with no CI, and the stage's own word otherwise.
 if (view.status === "working") return stageActionOf(view);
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

/** The merge's inputs in the one form dialect: Code's `form` when it sends one, else its older `fields` read as the same dialect. */
const mergeFieldsOf = (approval: NonNullable<OneTaskView["mergeApproval"]>): FormField[] => { const form = readFields(approval.form); return form.length > 0 ? form : readFields(approval.fields); };
/** How many the one tick counts for the gaps (Code's `uncheckedCount`: one for no requirement, one for each check that gave no result). */
const gapCountOf = (gaps: MergeAcceptGaps): number => (gaps.noRequirements === true ? 1 : 0) + (gaps.noResultChecks ?? 0) + (gaps.noProofRecord === true ? 1 : 0);

/**
 * Merge's two owner rules (2026-12-11), drawn from the proof record: a requirement that could not be checked needs a tick ("I accept that these N couldn't be checked"), and a failed one needs the person's own typed reason, with "Ask Rovara to fix"
 * beside it. The press does not go until each is answered. Code is told nothing of them yet (it names no field for either): recording the tick and the reason with the person's name is Code's, and waits for its field.
 */
export function MergeRules({ counts, checks = [], gaps = {}, ticked, onTick, reason, onReason, onFix, fixAction }: { counts: ReturnType<typeof proofCounts>; /** The merge gate (Code, owner 12-13): the cases the same tick also accepts, "no requirements were written for this change" and "a check gave no result" (`mergeProofStandingOf`). */ gaps?: MergeAcceptGaps; /** No-CI repo: one line for each Rovara check that gave no verdict and covers no requirement (Code's tick `lines`), accepted by the same tick. */ checks?: readonly string[]; ticked: boolean; onTick: (value: boolean) => void; reason: string; onReason: (value: string) => void; onFix: () => void; fixAction?: ReactNode }) {
 return <>
  {counts.could_not_check + checks.length + gapCountOf(gaps) > 0 && <Stack gap={4} pt={8} style={{ borderTop: RULE }} data-testid="merge-accept-unchecked">
   {checks.length > 0 && <ul style={{ margin: 0, paddingLeft: 18 }} data-testid="merge-unchecked-checks">{checks.map((line, index) => <li key={`${String(index)}:${line}`}><Text span inherit><VisibleText text={line} /></Text></li>)}</ul>}
   <Checkbox checked={ticked} onChange={event => { onTick(event.currentTarget.checked); }} label={<>{MERGE_PROOF_WORDS.acceptUnchecked(counts.could_not_check, checks.length, 0, gaps)}<Text span inherit c="dimmed"> (required)</Text></>} />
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
export const boxProps = (tone: string) => { const edge = TONE_COLOR[tone];return { bg: "var(--rv-bg-raised)", bdrs: "md", style: { border: RULE, borderLeft: edge === undefined ? RULE : `3px solid ${edge}` } } as const; };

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

/** A reason as a sentence of its own: its first letter up, one full stop at the end. */
const reasonSentence = (words: string): string => stopped(`${words.slice(0, 1).toUpperCase()}${words.slice(1)}`);

/** The reviewer's own words, behind a fold and marked as the AI reviewer's: a model's text is never the reason itself (Code sends it apart, redacted, as `reviewerWords`). */
export function WhyFold({ words }: { words: string }) {
 return <Box component="details" data-testid="proof-why"><Text component="summary" size="xs" c="dimmed" mih={24} style={{ cursor: "pointer" }}>Why? The AI reviewer's words</Text><Text inherit component="p" c="dimmed" m="4px 0 0" data-testid="proof-why-words"><VisibleText text={words} /></Text></Box>;
}

/**
 * The proof of a pull request that waits to be merged, drawn ONCE, in the wide left part of the card (owner 12-13: it was printed four times, beside a button two screens down). Each requirement that is not proven is one row: its number and words, its state
 * and its reason, and the reviewer's own words behind a fold. The requirements that are proven are one line, and the checks one line. Every count and state is Code's (`mergeApproval.notProven`, the proof record); nothing is counted twice: the headline already says "0 of 10",
 * so the count is repeated here only when the headline is the routine "Ready to merge".
 */
export function MergeProofList({ view, onProof }: { view: OneTaskView; onProof: () => void }) {
 const approval = view.mergeApproval, rows = approval?.notProven ?? [], lines = proofLinesOf(view.proof), routine = view.mergeAsk === undefined || view.mergeAsk.oneTap;
 const proven = lines.find(line => line.key === "proven"), checks = lines.find(line => line.key === "checks"), shown = proofCounts(view.proof), more = Math.max(0, shown.total - shown.proven - rows.length);
 const accepted = approval?.acceptedFindings;
 // A not-proven row that Code marks an implementation detail says Code's own note beside it ("implementation detail: does not decide the parent"), so a "Not proven" row under "Ready to merge · 5 of 5 behaviours proven (1 implementation detail not proven)" is explained where it is read.
 const detailNotes = new Map(view.proof.requirements.filter(isImplementationDetail).map(requirement => [requirement.id, requirementNotes(requirement)] as const));
 if (rows.length === 0 && proven === undefined && checks === undefined && accepted === undefined) return null;
 return <Stack gap={8} data-testid="merge-proof" data-tone={approval?.summary?.tone}>
  <Text component="h3" size="sm" fw={600} m={0}>Proof{routine && <Text span inherit fw={400} c="dimmed" style={tabular}> · {proofLine(view.proof)}</Text>}</Text>
  {rows.length > 0 && <Stack component="ul" gap={10} m={0} p={0} aria-label="Not proven" data-testid="merge-not-proven" style={{ listStyle: "none" }}>
   {rows.map(row => { const reason = proofReasonOf(row.reason);
    // CW-C 1220: Code marks a row that is only being checked (`checking: true`, its state stays could_not_check for Merge and older readers): it reads "Checking", never "Couldn't check". The gate is Code's and does not move.
    const word = row.checking === true ? PROOF_WORDS.checking : PROOF_WORDS[row.state];
    return <li key={row.id} data-state={row.checking === true ? "checking" : row.state}>
     <Text component="p" size="sm" fw={600} m={0} style={{ overflowWrap: "anywhere" }}>{row.id} <VisibleText text={row.text} /></Text>
     <Text component="p" size="sm" m="2px 0 0" c={row.state === "failed" ? "var(--rv-status-failed)" : "dimmed"}><Text span inherit fw={600}>{word}</Text>{reason !== undefined && <>: <VisibleText text={reasonSentence(reason)} /></>}</Text>
     {(detailNotes.get(row.id) ?? []).map((note, at) => <Text key={at} size="xs" c="dimmed" m="2px 0 0" data-testid="merge-detail-note"><VisibleText text={note} /></Text>)}
     {row.reviewerWords !== undefined && <WhyFold words={row.reviewerWords} />}
    </li>; })}
  </Stack>}
  {more > 0 && <Text inherit component="p" c="dimmed">{more} more not shown here.</Text>}
  {proven !== undefined && <Text inherit component="p" m={0}><span aria-hidden="true">{"\u2713"} </span><VisibleText text={proven.text} /></Text>}
  {checks !== undefined && <Text inherit component="p" m={0} c="dimmed" data-mark={checks.mark}><VisibleText text={checks.text} /></Text>}
  {accepted !== undefined && <Text inherit component="p" m={0} fw={600} data-testid="merge-accepted-findings"><VisibleText text={acceptedFindingsWords(accepted)} /></Text>}
  {usedSandboxAccounts(view.proof) && <Text inherit component="p" c="dimmed" data-testid="task-view-box-sandbox-note">{SANDBOX_NOTE}</Text>}
  <Text inherit component="p" c="dimmed" m={0}><Anchor component="button" type="button" mih={24} {...linkProps} onClick={onProof}>Every requirement with its evidence is in Proof, below</Anchor></Text>
 </Stack>;
}

/** The action box: first on the page (7.6). A box with something to decide is the two-column card of the mocks: the words, the proof and the pictures on the left, the decision column on the right (the tick, the buttons, the facts), so the buttons are on the first screen however long the left grows. A box with nothing to decide is two lines. */
export function ActionBox({ view, presser, onProof, onWords, onPicture, asked, onPeople }: { view: OneTaskView; presser: Presser; onProof: () => void; onWords: () => void; onPicture: (index: number) => void; /** Opens the side panel's People tab: a decision that waits on its owner ends with "See People" (who can let this through?). */ onPeople?: (() => void) | undefined; /** What the decision is about, drawn in the card's body (the comments of a pull request feedback choice). */ asked?: ReactNode }) {
 const primary = view.stop === undefined && view.action !== undefined ? quietMergeOf(view.action, view.mergeAsk) : view.stop?.action ?? view.action;
 // A stop's own action is the primary one; the view's action, when it differs, joins the quiet ones. Every action the view lists is drawn (Stop and Close included): the page never cuts the list, Code bounds it.
 const quiet = [...(view.stop !== undefined && view.action !== undefined && view.action.id !== view.stop.action.id ? [view.action] : []), ...view.secondary].filter(action => action.id !== primary?.id);
 // Code's `mergeApproval` (the one list the door, Slack and the merge core read) says how many couldn't be checked or failed and what to ask; it is present only while Merge is the move.
 const counts = proofCounts(view.proof), merging = (view.mergeApproval !== undefined || view.mergeAsk !== undefined) && view.stop === undefined, atMerge = view.wait?.code === "READY_TO_MERGE" && view.stop === undefined;
 // Merge reads a row whose result is not in yet as it always did, Couldn't check (Code's `proofMergeCounts`): the card, its tick and its refusal do not move while results come in.
 const mergeCounts = { ...counts, could_not_check: counts.could_not_check + counts.checking, checking: 0 };
 const ask = view.mergeApproval === undefined ? mergeCounts : { ...mergeCounts, could_not_check: view.mergeApproval.couldNotCheck, failed: view.mergeApproval.failed };
 // No CI: Code also asks this tick for each of Rovara's own checks that gave no verdict and covers no requirement, one line each (the field's `lines`); its value is the two counts together.
 const checks = view.mergeApproval?.fields.find(field => field.id === "accept_unchecked")?.lines ?? [];
 // An older Code sends no `mergeApproval`: the page then reads the merge gate's cases from the proof with Code's own function (never its own count), so the tick, its words and the pending refusal match what Code's merge core asks.
 const standing = view.mergeApproval === undefined ? mergeProofStandingOf(view.proof) : undefined;
 const gaps: MergeAcceptGaps = standing === undefined ? {} : { noRequirements: standing.noRequirements === true, noResultChecks: standing.noResultChecks ?? 0 };
 const unchecked = ask.could_not_check + checks.length + gapCountOf(gaps);
 // "Checking" with a Merge that Code still offers (Batch C, C1 `keepMerge`): Rovara has not judged the head yet, so the card says it is checking and keeps a QUIET Merge (secondary, never the one press) for a person who merges on purpose.
 // Code decides; the page neither adds a block nor makes it louder. Code offers no Merge at all while a test review is pending (the action is absent), and an older Code never sends this pair.
 const quietMerge = quietMergeWhileChecking(view), checking = !quietMerge && ((standing?.reviewPending ?? 0) > 0 || view.mergeAsk?.state === "checking");
 const [ticked, setTicked] = useState(false), [reason, setReason] = useState(""), [mergeAnswers, setMergeAnswers] = useState<FormAnswers>({});
 // The merge's own inputs are Code's form (`mergeApproval.form`, else the older `fields`: the tick whose label and value Code worded, and the reason a failed requirement needs), drawn by the one generic form. An older Code that sends none keeps the page's own counting above.
 const mergeFields = view.mergeApproval === undefined ? [] : mergeFieldsOf(view.mergeApproval), mergeForm = view.mergeApproval !== undefined && (mergeFields.length > 0 || ask.could_not_check + ask.failed === 0);
 const form: PressForm | undefined = !merging ? undefined : mergeForm ? () => checkForm(mergeFields, mergeAnswers) : () => {
  // A test review still being asked: Code refuses the press whatever is ticked, and so does the page. Code's own words say what it waits on (BV9P): the screenshots when every pending row waits only on the picture check, else the tests.
  if (checking) return { missing: mergePendingWordsOf(standing ?? {}) };
  if (unchecked > 0 && !ticked) return { missing: MERGE_PROOF_WORDS.needsAccept(ask.could_not_check, checks.length, 0, gaps) };
  const need = view.mergeApproval?.fields.find(field => field.id === "failed_reason")?.min ?? MERGE_FAILED_REASON_MIN;
  if (ask.failed > 0 && Array.from(reason.trim()).length < need) return { missing: need === MERGE_FAILED_REASON_MIN ? MERGE_PROOF_WORDS.needsReason : `Say why it is OK to merge with a failed requirement (at least ${String(need)} characters), or ask Rovara to fix it.` };
  // The values the merge needs of this standing: the count the person saw and their reason, as Code's merge core checks them.
  return { values: { ...(unchecked > 0 ? { accept_unchecked: String(unchecked) } : {}), ...(ask.failed > 0 ? { failed_reason: reason.trim() } : {}) } };
 };
 const kicker = kickerOf(view), wide = decidesHere(view), proof = showsProof(view) && counts.total > 0, growth = growthFindingsOf(view);
 const picture = view.proof.pictures[0], pictures = wide && view.wait?.code === "READY_TO_MERGE" && picture !== undefined;
 const askToFix = view.mergeApproval?.askToFix, fixAction = askToFix === undefined ? undefined : <ActionButton action={askToFix} presser={presser} primary={isPrimary(askToFix, false)} onWords={onWords} wide />;
 const actions = (primary !== undefined || quiet.length > 0) && <ActionRow wide={wide}>
  {primary !== undefined && <ActionFor action={primary} presser={presser} primary={isPrimary(primary, true)} onWords={onWords} form={form} wide={wide} />}
  {quiet.map(action => <ActionFor key={action.id} action={action} presser={presser} primary={isPrimary(action, false)} onWords={onWords} wide={wide} {...(atMerge && needsWords(action) ? { label: CARD_WORDS.askForChanges } : {})} />)}
 </ActionRow>;
 const note = primary?.confirm !== undefined && view.stop === undefined && <Text inherit component="p" c="dimmed"><VisibleText text={primary.confirm} /></Text>;
 const head = <>
  {kicker !== undefined && <Kicker tone={statusTone(view)} testId="task-view-kicker">{kicker}</Kicker>}
  <Text component="h2" id="task-view-headline" size="md" fw={600} lh={1.4} style={{ overflowWrap: "anywhere" }}><VisibleText text={view.headline} /></Text>
  {view.stop !== undefined && <StopLines stop={view.stop} view={view} />}
 </>;
 if (!wide) return <Stack component="section" gap={8} p={16} {...boxProps(statusTone(view))} data-tone={statusTone(view)} aria-labelledby="task-view-headline" data-testid="task-view-box">
  {head}
  {growth !== undefined && <GrowthFindings found={growth} />}
  {showsProof(view) && <ProofLine proof={view.proof} onProof={onProof} />}
  {note}{actions}
 </Stack>;
 // The merge card's decision column holds only what is decided: the tick or the reason, then the buttons, then the facts. The proof is drawn once, on the left.
 const fixButton = ask.failed > 0 && (fixAction ?? <Button variant="primary" onClick={onWords} data-testid="merge-ask-fix" style={{ width: "100%" }}>Ask Rovara to fix</Button>);
 // While a test review is pending Code offers no Merge (`mergeAsk.state` "checking"): the decision column has no tick or reason to draw either.
 const mergeSide = merging && (view.mergeAsk?.state !== "checking" || quietMerge) && <>
  {mergeForm && mergeFields.length > 0 && <Stack gap={8} data-testid="merge-form"><FormFields fields={mergeFields} answers={mergeAnswers} onChange={(id, value) => { setMergeAnswers(previous => ({ ...previous, [id]: value })); }} testId={id => `merge-field-${id}`} compact />{fixButton}</Stack>}
  {mergeForm && mergeFields.length === 0 && fixButton}
  {!mergeForm && <MergeRules counts={ask} checks={checks} gaps={gaps} ticked={ticked} onTick={setTicked} reason={reason} onReason={setReason} onFix={onWords} fixAction={fixAction} />}
 </>;
 return <DecisionCard tone={statusTone(view)} aria-labelledby="task-view-headline" data-testid="task-view-box" data-two-column head={head}
  body={<>
   {asked}
   {growth !== undefined && <GrowthFindings found={growth} />}
   {merging && <MergeProofList view={view} onProof={onProof} />}
   {pictures && <>
    <PicturePair picture={picture} taskId={view.id} index={0} onOpen={onPicture} compact />
    <Text inherit component="p" c="dimmed"><Anchor component="button" type="button" mih={24} {...linkProps} onClick={onProof}>All pictures and each requirement are in Proof, below</Anchor></Text>
   </>}
   {view.stop !== undefined && proof && <Text inherit component="p" c="dimmed">Each requirement, with its result and reason, is in Proof below.</Text>}
  </>}
  side={<>
   {mergeSide}
   {merging && actions}
   {!merging && proof && <ProofColumn proof={view.proof} />}
   <FactRows rows={[["Changed", changedWords(view.proof.candidate), "changed"], ["Cost", costColumnWords(view.cost), "cost"]]} />
   {!merging && actions}{note}
   {view.deciders !== undefined && <Text component="p" size="xs" data-testid="task-view-deciders">Who can decide: <VisibleText text={view.deciders} />{onPeople !== undefined && view.wait?.code === "REVIEW_FINDINGS" && <> <Anchor component="button" type="button" mih={24} {...linkProps} onClick={onPeople} data-testid="findings-see-people">See People</Anchor></>}</Text>}
  </>} />;
}
