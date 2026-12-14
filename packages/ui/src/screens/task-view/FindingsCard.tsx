// ONE-PLAN 1213 (TODAY-AND-TASK-UX-1213 section 4.4, C6): the findings card, drawn ONLY while a review's blocking findings wait for a decision (Code's wait `REVIEW_FINDINGS` with its `findings.resolve` move). It is the page's one action box for
// that moment, in the frame of the merge card: the evidence (each finding once, security first) on the wide left, the decision in the right column. Per finding the person chooses Fix it (the default) or Accept it with a reason; the primary
// is the safe one, "Send back to fix". There is no "accept all". Accepting a security finding adds a heading and a required tick. The rules are Code's: the form is the per-item form Code sends with `findings.resolve`, the confirm is Code's own,
// and only a reader Code offers the move to sees the choices (everyone else is told who decides and shown "See People").
import { useState } from "react";
import { Anchor, Box, Checkbox, Radio, Stack, Text, Textarea } from "@mantine/core";
import type { OneTaskView, TaskViewAction } from "@agentx/contracts/web";
import { VisibleText } from "../../design/VisibleText.js";
import { ActionButton, ActionFor, ActionRow, DecisionCard, Kicker, boxProps, type Presser, type PressForm } from "./parts.js";
import { checkForm, formFieldsOf, type FormAnswers, type FormField } from "./form-spec.js";
import { FormFields } from "./FormFields.js";
import { RULE, linkProps, useBelow } from "./links.js";
import { FINDINGS_WORDS } from "./side-panel-words.js";
import { statusTone, waitingOn } from "./words.js";

type PerItem = Extract<FormField, { kind: "per-item" }>;
export interface FindingsOf { action: TaskViewAction; field: PerItem | undefined }

/** The findings move of a view that waits at its review: Code's `findings.resolve`, with the per-item form it sent (absent for a reader Code does not offer the move to). Undefined: this view is not a findings stop. */
export function findingsOf(view: OneTaskView): FindingsOf | undefined {
 if (view.wait?.code !== "REVIEW_FINDINGS") return undefined;
 const action = [view.action, view.stop?.action, ...view.secondary].find(one => one?.id === "findings.resolve");
 if (action === undefined) return undefined;
 const field = formFieldsOf(action).find((one): one is PerItem => one.kind === "per-item");
 return { action, field };
}

/** One finding as the card says it: its review, its words and where it is. Code sends one line (`Security: <text> (file:line)`); the page splits the marks off it and never rewrites the words. */
export interface Finding { id: string; review: "security" | "code" | "other"; text: string; where?: string | undefined }
const WHERE = /^(.*\S)\s+\(([^()\s]*[./][^()\s]*)\)$/su;
export function findingOf(item: PerItem["items"][number]): Finding {
 const security = item.role === "SECURITY", review = security ? "security" : item.role === "CODE" ? "code" : "other";
 let text = item.text.trim();
 if (security && text.startsWith("Security: ")) text = text.slice("Security: ".length);
 const found = WHERE.exec(text);
 return { id: item.id, review, text: found?.[1] ?? text, ...(found?.[2] === undefined ? {} : { where: found[2] }) };
}
const REVIEW_ORDER = ["security", "code", "other"] as const;
const REVIEW_NAME = { security: FINDINGS_WORDS.security, code: FINDINGS_WORDS.code, other: FINDINGS_WORDS.other } as const;
/** The findings in the order they are numbered: security first, then the others, each group in Code's order. */
export const orderedFindings = (items: PerItem["items"]): Finding[] => { const all = items.map(findingOf);return REVIEW_ORDER.flatMap(review => all.filter(finding => finding.review === review)); };

const clip = (text: string, max: number): string => { const chars = Array.from(text);return chars.length <= max ? text : chars.slice(0, max - 1).join("") + "…"; };

/** The evidence: each finding once, grouped by review, with its number and where it is. */
function FindingsList({ findings }: { findings: Finding[] }) {
 return <Stack gap={12} data-testid="findings-list">
  {REVIEW_ORDER.map(review => { const group = findings.filter(finding => finding.review === review);
   return group.length === 0 ? null : <Stack key={review} gap={6} component="section" aria-label={REVIEW_NAME[review]} data-review={review}>
    <Text component="h3" size="xs" fw={600} tt="uppercase" c="dimmed" style={{ letterSpacing: ".06em" }}>{REVIEW_NAME[review]}</Text>
    <Stack component="ol" gap={10} m={0} p={0} style={{ listStyle: "none" }}>{group.map(finding => { const number = findings.indexOf(finding) + 1;
     return <Box component="li" key={finding.id} data-testid="finding" data-finding={finding.id}>
      <Text size="sm" style={{ overflowWrap: "anywhere" }}><Text span inherit fw={600}>{number}. </Text><VisibleText text={finding.text} /></Text>
      {finding.where !== undefined && <Text size="xs" c="dimmed" ff="monospace" pl={20} style={{ overflowWrap: "anywhere" }}><VisibleText text={finding.where} /></Text>}
     </Box>; })}</Stack>
   </Stack>; })}
 </Stack>;
}

export interface Choice { answers: FormAnswers; setAnswer: (id: string, value: string) => void; touched: ReadonlySet<string>; tried: boolean; touch: (id: string) => void }
/** One finding's choice: Fix it or Accept it, and for Accept the reason, which is required (the field says so and is marked invalid when it is empty after the person has been there or tried). */
function FindingChoice({ finding, number, field, accept, choice, inline }: { finding: Finding; number: number; field: PerItem; accept: string; choice: Choice; inline: boolean }) {
 const picked = choice.answers[finding.id], note = typeof choice.answers[`${finding.id}#note`] === "string" ? choice.answers[`${finding.id}#note`] as string : "";
 const accepting = picked === accept, empty = note.trim() === "", invalid = accepting && empty && (choice.touched.has(finding.id) || choice.tried);
 return <Stack gap={6} data-testid="finding-choice" data-finding={finding.id} {...(inline ? { pt: 4 } : {})}>
  <Radio.Group label={inline ? FINDINGS_WORDS.forEach : `Finding ${String(number)}: ${clip(finding.text, 70)}`} value={typeof picked === "string" ? picked : ""} onChange={value => { choice.setAnswer(finding.id, value); }}>
   <Stack gap={4} mt={4}>{field.choices.map(option => <Radio key={option.value} value={option.value} label={<VisibleText text={option.label} />} />)}</Stack>
  </Radio.Group>
  {accepting && <Textarea label={<>Why accept {inline ? "this finding" : `finding ${String(number)}`}?<Text span inherit c="dimmed">{FINDINGS_WORDS.required}</Text></>} rows={2} maxLength={field.noteMax} value={note} data-testid="finding-reason"
   {...(invalid ? { error: FINDINGS_WORDS.reasonMissing } : {})} onChange={event => { choice.setAnswer(`${finding.id}#note`, event.target.value); }} onBlur={() => { choice.touch(finding.id); }} />}
 </Stack>;
}

/** The card. `onPeople` opens the side panel's People tab ("See People"). */
export function FindingsCard({ view, found, presser, onWords, onPeople }: { view: OneTaskView; found: FindingsOf; presser: Presser; onWords: () => void; onPeople: () => void }) {
 const narrow = useBelow(768), { action, field } = found, mine = action.allowed && field !== undefined;
 const findings = field === undefined ? [] : orderedFindings(field.items);
 const accept = field?.noteRequiredFor ?? "ACCEPT", fixValue = field?.choices.find(option => option.value !== accept)?.value ?? "FIX";
 const [answers, setAnswers] = useState<FormAnswers>(() => Object.fromEntries((field?.items ?? []).map(item => [item.id, field?.choices.find(option => option.selected === true && option.value !== accept)?.value ?? fixValue])));
 const [touched, setTouched] = useState<ReadonlySet<string>>(new Set()), [tried, setTried] = useState(false), [ticked, setTicked] = useState(false);
 const choice: Choice = { answers, setAnswer: (id, value) => { setAnswers(previous => ({ ...previous, [id]: value }));
  // The page's own tick is for the security findings accepted when it was ticked: any change of a Fix or Accept choice clears it, so it is never carried over to a risk the person has not read.
  if (!id.endsWith("#note")) setTicked(false); }, touched, tried, touch: id => { setTouched(previous => new Set(previous).add(id)); } };
 const accepted = findings.filter(finding => answers[finding.id] === accept), security = accepted.filter(finding => finding.review === "security");
 // Any other field Code sends with the move (a tick it asks for a security accept) is drawn as it sends it, and checked with it. A tick of Code's own replaces the page's.
 const extra = field === undefined ? [] : formFieldsOf(action).filter(one => one.kind !== "per-item"), codeTick = extra.some(one => one.kind === "tick");
 const [extras, setExtras] = useState<FormAnswers>({});
 const sendBack: PressForm = () => ({ values: Object.fromEntries(findings.map(finding => [finding.id, fixValue])) });
 const acceptForm: PressForm = () => {
  if (field === undefined || accepted.length === 0) return { missing: FINDINGS_WORDS.chooseFirst };
  // A reason typed for a finding that was then set back to Fix is not sent: only what the person can see goes with the press.
  const shown: FormAnswers = Object.fromEntries(Object.entries({ ...answers, ...extras }).filter(([id]) => !id.endsWith("#note") || answers[id.slice(0, -"#note".length)] === accept));
  const checked = checkForm([field, ...extra], shown);
  if ("missing" in checked) return checked;
  if (security.length > 0 && !codeTick && !ticked) return { missing: FINDINGS_WORDS.tickMissing };
  return checked;
 };
 const others = [view.action, view.stop?.action, ...view.secondary].filter((one): one is TaskViewAction => one !== undefined && one.id !== action.id).filter((one, at, all) => all.findIndex(two => two.id === one.id) === at);
 const close = others.find(one => one.id === "task.close"), rest = others.filter(one => one.id !== "task.close");
 const waiting = waitingOn(view.move);
 const tone = statusTone(view);
 const head = <>
  <Kicker tone={tone} testId="task-view-kicker">{FINDINGS_WORDS.kicker}</Kicker>
  <Text component="h2" id="task-view-headline" size="md" fw={600} lh={1.4} style={{ overflowWrap: "anywhere" }}><VisibleText text={findings.length > 0 ? FINDINGS_WORDS.headline(findings.length) : view.headline} /></Text>
 </>;
 const securityBlock = security.length > 0 && <Stack gap={8} p={10} bg="color-mix(in srgb, var(--rv-status-needs-you) 8%, var(--rv-bg-raised))" bd="1px solid var(--rv-status-needs-you)" style={{ borderRadius: 6 }} role="group" aria-label={FINDINGS_WORDS.acceptSecurityTitle} data-testid="findings-security">
  <Text size="sm" fw={600} c="var(--rv-status-needs-you)">{FINDINGS_WORDS.acceptSecurityTitle}</Text>
  <Box component="ul" m={0} pl={18} fz="xs">{security.map(finding => <li key={finding.id}><VisibleText text={finding.text} />{typeof answers[`${finding.id}#note`] === "string" && (answers[`${finding.id}#note`] as string).trim() !== "" && <Text span inherit c="dimmed"> (reason: <VisibleText text={(answers[`${finding.id}#note`] as string).trim()} />)</Text>}</li>)}</Box>
  {!codeTick && <Checkbox checked={ticked} onChange={event => { setTicked(event.currentTarget.checked); }} label={<>{FINDINGS_WORDS.acceptSecurityTick}<Text span inherit c="dimmed">{FINDINGS_WORDS.required}</Text></>} data-testid="findings-security-tick" />}
  <Text size="xs" c="dimmed">{FINDINGS_WORDS.acceptSecurityRecord}</Text>
 </Stack>;
 const buttons = mine && <ActionRow wide>
  <ActionButton action={{ ...action, label: FINDINGS_WORDS.sendBack, ...(accepted.length > 0 ? { allowed: false, whyNot: FINDINGS_WORDS.sendBackNeedsFix } : {}) }} presser={presser} primary onWords={onWords} form={sendBack} wide />
  <Box onClickCapture={() => { setTried(true); }}>
   <ActionButton action={{ ...action, label: FINDINGS_WORDS.acceptAndContinue, ...(accepted.length === 0 ? { allowed: false, whyNot: FINDINGS_WORDS.chooseFirst } : {}) }} presser={presser} primary={false} onWords={onWords} form={acceptForm} wide />
  </Box>
  {accepted.length > 0 && findings.length > accepted.length && <Text size="xs" c="dimmed" data-testid="findings-mixed">{FINDINGS_WORDS.mixedNote(findings.length - accepted.length)}</Text>}
 </ActionRow>;
 const foot = <Stack gap={4} pt={8} style={{ borderTop: RULE }} data-testid="findings-who">
  {mine && <Text size="xs" c="dimmed">{FINDINGS_WORDS.securityOnlyHere}</Text>}
  {!mine && <Text size="sm" data-testid="findings-waiting"><VisibleText text={action.whyNot ?? (waiting === undefined ? FINDINGS_WORDS.waitingGeneric : FINDINGS_WORDS.waitingOn(waiting))} /></Text>}
  <Text size="xs" data-testid="task-view-deciders"><VisibleText text={view.deciders ?? FINDINGS_WORDS.whoCanAccept} /> <Anchor component="button" type="button" mih={24} {...linkProps} onClick={onPeople} data-testid="findings-see-people">{FINDINGS_WORDS.seePeople}</Anchor></Text>
 </Stack>;
 const tail = <>
  {rest.length > 0 && <ActionRow wide>{rest.map(one => <ActionFor key={one.id} action={one} presser={presser} primary={false} onWords={onWords} wide />)}</ActionRow>}
  {close !== undefined && <Box><ActionButton action={close} presser={presser} primary={false} onWords={onWords} /></Box>}
 </>;
 const extraFields = mine && extra.length > 0 && <Stack gap={8} data-testid="findings-extra"><FormFields fields={extra} answers={extras} onChange={(id, value) => { setExtras(previous => ({ ...previous, [id]: value })); }} testId={id => `findings-field-${id}`} compact /></Stack>;
 // A phone: the findings first, each with its own choice directly under it, then the buttons (never a column two screens away).
 if (narrow) return <Stack component="section" gap={12} p={16} {...boxProps(tone)} data-tone={tone} aria-labelledby="task-view-headline" data-testid="task-view-box" data-findings>
  {head}
  <Stack gap={14} data-testid="findings-list">
   {findings.map((finding, at) => <Stack key={finding.id} gap={4} data-review={finding.review} pb={8} style={{ borderBottom: RULE }}>
    <Text size="xs" fw={600} c="dimmed" tt="uppercase">{REVIEW_NAME[finding.review]}</Text>
    <Text size="sm" style={{ overflowWrap: "anywhere" }} data-testid="finding" data-finding={finding.id}><Text span inherit fw={600}>{at + 1}. </Text><VisibleText text={finding.text} /></Text>
    {finding.where !== undefined && <Text size="xs" c="dimmed" ff="monospace" style={{ overflowWrap: "anywhere" }}><VisibleText text={finding.where} /></Text>}
    {mine && field !== undefined && <FindingChoice finding={finding} number={at + 1} field={field} accept={accept} choice={choice} inline />}
   </Stack>)}
  </Stack>
  {extraFields}{securityBlock}{buttons}{tail}{foot}
 </Stack>;
 return <DecisionCard tone={tone} aria-labelledby="task-view-headline" data-testid="task-view-box" data-two-column data-findings head={head}
  body={<FindingsList findings={findings} />}
  side={<>
   {mine && field !== undefined && <Stack gap={12}>
    <Text component="h3" size="xs" fw={600}>{FINDINGS_WORDS.forEach}</Text>
    {findings.map((finding, at) => <FindingChoice key={finding.id} finding={finding} number={at + 1} field={field} accept={accept} choice={choice} inline={false} />)}
   </Stack>}
   {extraFields}{securityBlock}{buttons}{tail}{foot}
  </>} />;
}

