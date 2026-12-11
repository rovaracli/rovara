// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 section 3.5): the plan card. While a task waits for its plan to be approved, the decision and the thing decided are ONE card: what was asked, what Rovara will do, each requirement
// beside the way it will be proved, what it touches and leaves alone, the risk, the cost, and the two buttons. It is the action box itself, so the buttons are the view's own actions (Code decides who may press what, P1): this
// component only gives them the words "Approve and build" and "Ask for changes". The card is Code's (`plan-card.ts`); nothing here computes a requirement, a proof sentence, a risk or a price: the sentences are drawn as sent.
import { useId, useState } from "react";
import type { OneTaskView, TaskViewAction } from "@agentx/contracts/web";
import { VisibleText } from "../../design/VisibleText.js";
import { ActionButton, needsWords, type PressForm, type Presser } from "./parts.js";
import { BASE_WORDS, PLAN_CARD_WORDS, countsWithWords, type ApprovalField, type PlanCard, type PlanCardRequirement } from "./plan-card.js";
import { SANDBOX_NOTE } from "./proof-how.js";

const APPROVE = /(?:^|[._-])approve$/u;

/** The "How we'll prove it" cell: Code's sentence as sent (for a requirement with no check it is Code's fixed no-check sentence, marked), then the one line about today's code, or which requirement this one counts together with. */
function ProofCell({ item }: { item: PlanCardRequirement }) {
 const none = item.proof === "not_planned" || item.noCheck !== undefined, base = item.countsWith === undefined ? BASE_WORDS[item.baseExpectation] : "";
 return <>
  {none ? <span className="rv-tv-nocheck" data-testid="plan-card-no-check"><span aria-hidden="true">⚠ </span><VisibleText text={item.how} /></span> : <VisibleText text={item.how} />}
  {base !== "" && !none && <span className="rv-tv-muted"> {base}</span>}
  {item.countsWith !== undefined && <span className="rv-tv-muted"> {countsWithWords(item.countsWith)}</span>}
 </>;
}

/** A permission requirement's half, in Code's words: "Can't see it" (the screen does not show it) or "Is refused" (the server refuses a direct call), with what each means. */
function PermissionHalf({ kind }: { kind: NonNullable<PlanCardRequirement["permission"]> }) {
 return <span className="rv-tv-muted rv-tv-plan-permission" data-testid="plan-card-permission" data-permission={kind}> <strong>{PLAN_CARD_WORDS.permission[kind]}</strong> {PLAN_CARD_WORDS.permissionDetail[kind]}</span>;
}

/** The requirements as one table, in Code's order, each with the number the plan gave it. */
function Requirements({ card }: { card: PlanCard }) {
 if (card.requirements.length === 0) return null;
 return <>
  <table className="rv-tv-plan-reqs" data-testid="plan-card-requirements">
   <caption className="rv-tv-sr">What will be true when it is done, and how each part will be proved</caption>
   <thead><tr><th scope="col"><span className="rv-tv-sr">Number</span></th><th scope="col">{PLAN_CARD_WORDS.whenDone}</th><th scope="col">{PLAN_CARD_WORDS.howProve}</th></tr></thead>
   <tbody>{card.requirements.map(item => <tr key={item.id} data-testid="plan-card-requirement">
    <td className="rv-tv-num">{item.id}</td>
    <td><VisibleText text={item.text} />{item.permission !== undefined && <PermissionHalf kind={item.permission} />}</td>
    <td><ProofCell item={item} /></td>
   </tr>)}</tbody>
  </table>
  {card.requirementsMore > 0 && <p className="rv-tv-muted rv-tv-plan-more" data-testid="plan-card-more">and {card.requirementsMore} more</p>}
  {card.requirements.some(item => item.signedIn === true) && <p className="rv-tv-muted" data-testid="plan-card-sandbox-note">{SANDBOX_NOTE}</p>}
 </>;
}

/** The four labelled rows, Code's finished sentences. A row Code did not send (nothing to leave alone, money the reader may not see) is left out, never guessed. */
function Facts({ card }: { card: PlanCard }) {
 const rows: Array<[string, string | undefined, string]> = [
  [PLAN_CARD_WORDS.rows.changes, card.rows.changes, "changes"], [PLAN_CARD_WORDS.rows.wontTouch, card.rows.wontTouch, "wont-touch"],
  [PLAN_CARD_WORDS.rows.risk, card.rows.risk, "risk"], [PLAN_CARD_WORDS.rows.cost, card.rows.cost, "cost"],
 ];
 return <dl className="rv-tv-plan-facts">{rows.flatMap(([label, words, key]) => words === undefined ? [] : [<div key={key} data-testid={`plan-card-${key}`}><dt>{label}</dt><dd><VisibleText text={words} /></dd></div>])}</dl>;
}

type Answers = Record<string, string>;
/** What a ticked box holds in the page (never sent as it is: the field's own `value` is). */
const TICKED = "ticked";

/** One input the approve door asks for (from `approval.fields`, nothing derived): a line of words (`text`) or a box to tick (`tick`; ticking sends the `value` Code gave it, or nothing when Code gave none). The parts a plan leaves out are listed under their tick. */
function Question({ field, left, value, onChange }: { field: ApprovalField; left: string[] | undefined; value: string; onChange: (value: string) => void }) {
 const id = useId(), required = field.required && <span className="rv-tv-muted"> (required)</span>;
 if (field.kind === "text") return <div className="rv-tv-plan-question" data-testid={`plan-card-field-${field.id}`}>
  <label htmlFor={id}>{field.label}{required}</label>
  <textarea id={id} rows={2} maxLength={500} value={value} onChange={event => { onChange(event.target.value); }} />
 </div>;
 return <fieldset className="rv-tv-plan-question" data-testid={`plan-card-field-${field.id}`}>
  {field.id === "left_out_ack" && left !== undefined && <><legend>{PLAN_CARD_WORDS.notInPlan}</legend><ul className="rv-tv-gaps">{left.map((line, index) => <li key={index}><VisibleText text={line} /></li>)}</ul></>}
  <label className="rv-tv-plan-option">
   <input type="checkbox" checked={value !== ""} onChange={event => { onChange(event.target.checked ? TICKED : ""); }} /> <VisibleText text={field.label} />{required}
  </label>
 </fieldset>;
}

/**
 * The plan card in the action box's place. When this reader may decide (`approval.state` `needs_you`), the view's approve action reads "Approve and build" and its request-changes action "Ask for changes" (which opens the message
 * box under the card); every other action of the view stays as it is. When someone else decides (`waiting_on`), there are no buttons and the card says who, in Code's sentence.
 */
export function PlanCardBox({ view, card, presser, onWords, onFullPlan }: { view: OneTaskView; card: PlanCard; presser: Presser; onWords: () => void; onFullPlan: () => void }) {
 const actions = [view.action, ...view.secondary].filter((action): action is TaskViewAction => action !== undefined);
 const relabelled = (action: TaskViewAction): TaskViewAction => (APPROVE.test(action.id) ? { ...action, label: PLAN_CARD_WORDS.approve } : needsWords(action) && /request-changes$/u.test(action.id) ? { ...action, label: PLAN_CARD_WORDS.askForChanges } : action);
 const primary = view.action !== undefined && APPROVE.test(view.action.id) ? view.action : undefined, approves = actions.some(action => APPROVE.test(action.id)), others = actions.filter(action => action !== primary).slice(0, 2);
 const waiting = card.approval.state === "waiting_on";
 const fields = card.approval.fields, [answers, setAnswers] = useState<Answers>({});
 // The approval's form, sent as the press's `values` (Code API 1.46): nothing is sent until every required question has an answer; what is missing is said beside the button.
 const form: PressForm | undefined = fields.length === 0 ? undefined : () => {
  const missing = fields.find(field => field.required && (answers[field.id] ?? "").trim() === "");
  if (missing !== undefined) return { missing: `Answer first: ${missing.label}` };
  // A ticked box sends the `value` Code gave it; with none, it sends nothing and the door's own message says what it needs.
  return { values: Object.fromEntries(fields.flatMap(field => { const given = (answers[field.id] ?? "").trim(), sent = field.kind === "tick" ? (given === "" ? undefined : field.value) : given; return sent === undefined || sent === "" ? [] : [[field.id, sent] as const]; })) };
 };
 const fullPlan = <button type="button" className="rv-tv-link rv-tv-plan-full" onClick={onFullPlan}>{PLAN_CARD_WORDS.fullPlan} ▸</button>;
 return <section className="rv-tv-box rv-tv-plan-card" data-tone="attention" data-testid="task-view-box" data-plan-card aria-labelledby="task-view-headline">
  <h2 id="task-view-headline" className="rv-tv-plan-label"><VisibleText text={card.label} /></h2>
  <div className="rv-tv-plan-say">
   <p><span className="rv-tv-label">{PLAN_CARD_WORDS.youAsked}</span><q data-testid="plan-card-asked"><VisibleText text={card.asked ?? view.asked} /></q></p>
   <p><span className="rv-tv-label">{PLAN_CARD_WORDS.rovaraWill}</span><span data-testid="plan-card-will"><VisibleText text={card.willDo} /></span></p>
  </div>
  <Requirements card={card} />
  <Facts card={card} />
  {!waiting && approves && fields.map(field => <Question key={field.id} field={field} left={card.notInPlan} value={answers[field.id] ?? ""} onChange={value => { setAnswers(now => ({ ...now, [field.id]: value })); }} />)}
  {card.tooBig && <p className="rv-tv-muted" data-testid="plan-card-too-big">{PLAN_CARD_WORDS.tooBig}</p>}
  {waiting
   ? <><p className="rv-tv-muted" data-testid="plan-card-waiting"><VisibleText text={card.approval.waitingOn ?? "Waiting on someone to approve. You can read the plan."} /></p>{fullPlan}</>
   : <div className="rv-tv-actions">
    {primary !== undefined && <ActionButton action={relabelled(primary)} presser={presser} primary onWords={onWords} form={form} />}
    {others.map(action => <ActionButton key={action.id} action={relabelled(action)} presser={presser} primary={false} onWords={onWords} form={APPROVE.test(action.id) ? form : undefined} />)}
    {fullPlan}
   </div>}
  {!waiting && <p className="rv-tv-muted rv-tv-plan-after" data-testid="plan-card-after"><VisibleText text={card.nextStep ?? PLAN_CARD_WORDS.nextStep} /></p>}
 </section>;
}
