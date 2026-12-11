// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 section 3.5): the plan card. While a task waits for its plan to be approved, the decision and the thing decided are ONE card: what was asked, what Rovara will do, each
// requirement beside the way it will be proved, what it touches and leaves alone, the risk, the cost, and the two buttons. It is the action box itself, so the buttons are the view's own actions (Code decides who
// may press what, P1): this component only gives them the words "Approve and build" and "Ask for changes". The card is Code's (`plan-card.ts`); nothing here computes a requirement, a proof sentence, a risk or a price.
import { useId, useState } from "react";
import type { OneTaskView, TaskViewAction } from "@agentx/contracts/web";
import { VisibleText } from "../../design/VisibleText.js";
import { ActionButton, needsWords, type PressForm, type Presser } from "./parts.js";
import { BASE_WORDS, NO_CHECK_WORDS, PLAN_CARD_WORDS, approvalFields, costWords, countsWithWords, type PlanCard, type PlanCardField, type PlanCardRequirement } from "./plan-card.js";
import { waitingOn } from "./words.js";

const APPROVE = /(?:^|[._-])approve$/u;

/** The "How we'll prove it" cell: Code's sentence, then the one line about today's code; or the plain "no check" sentence, said out loud. */
function ProofCell({ item }: { item: PlanCardRequirement }) {
 if (item.noCheck !== undefined) return <><span className="rv-tv-nocheck" data-testid="plan-card-no-check"><span aria-hidden="true">⚠ </span>{NO_CHECK_WORDS[item.noCheck]}</span>{item.how !== "" && <span className="rv-tv-muted"> <VisibleText text={item.how} /></span>}</>;
 if (item.how === "") return <span className="rv-tv-nocheck" data-testid="plan-card-no-check"><span aria-hidden="true">⚠ </span>{NO_CHECK_WORDS.other}</span>;
 return <><VisibleText text={item.how} />{item.baseExpectation !== undefined && <span className="rv-tv-muted"> {BASE_WORDS[item.baseExpectation]}</span>}{item.countsWith !== undefined && <span className="rv-tv-muted"> {countsWithWords(item.countsWith)}</span>}</>;
}

/** The requirements as one table, in the order Code sent them, numbered across; permission requirements follow, in two groups: the person "can't see it", and "is refused". */
function Requirements({ card }: { card: PlanCard }) {
 const plain = card.requirements.filter(item => item.access === undefined), hidden = card.requirements.filter(item => item.access === "cannot_see"), refused = card.requirements.filter(item => item.access === "is_refused");
 // Numbered across the groups, in the order shown.
 const rows = (items: PlanCardRequirement[], first: number) => items.map((item, at) => <tr key={first + at} data-testid="plan-card-requirement">
  <td className="rv-tv-num">{first + at}</td>
  <td><VisibleText text={item.text} /></td>
  <td><ProofCell item={item} /></td>
 </tr>);
 const group = (words: string, items: PlanCardRequirement[], first: number) => items.length === 0 ? null : <>
  <tr className="rv-tv-plan-group"><th scope="colgroup" colSpan={3}>Permissions: {words}</th></tr>{rows(items, first)}
 </>;
 if (card.requirements.length === 0) return null;
 return <table className="rv-tv-plan-reqs" data-testid="plan-card-requirements">
  <caption className="rv-tv-sr">What will be true when it is done, and how each part will be proved</caption>
  <thead><tr><th scope="col"><span className="rv-tv-sr">Number</span></th><th scope="col">{PLAN_CARD_WORDS.whenDone}</th><th scope="col">{PLAN_CARD_WORDS.howProve}</th></tr></thead>
  <tbody>{rows(plain, 1)}{group(PLAN_CARD_WORDS.cannotSee, hidden, plain.length + 1)}{group(PLAN_CARD_WORDS.isRefused, refused, plain.length + hidden.length + 1)}</tbody>
 </table>;
}

/** The four labelled rows: what it changes, what it leaves alone, how risky and why, what it costs against the limit. A row Code did not fill is left out, never guessed. */
function Facts({ card }: { card: PlanCard }) {
 const rows: Array<[string, string, string]> = [];
 if (card.changes !== "") rows.push([PLAN_CARD_WORDS.changes, card.changes, "changes"]);
 if (card.wontTouch.length > 0) rows.push([PLAN_CARD_WORDS.wontTouch, card.wontTouch.join(" · "), "wont-touch"]);
 rows.push([PLAN_CARD_WORDS.risk, card.risk.reason === "" ? card.risk.word : `${card.risk.word}: ${card.risk.reason}`, "risk"]);
 if (card.cost !== undefined) rows.push([PLAN_CARD_WORDS.cost, costWords(card.cost), "cost"]);
 return <dl className="rv-tv-plan-facts">{rows.map(([label, words, key]) => <div key={key} data-testid={`plan-card-${key}`}><dt>{label}</dt><dd><VisibleText text={words} /></dd></div>)}</dl>;
}

type Answers = Record<string, string>;

/** One question of the approval: a line of text, a box to tick (a choice with the one option) or a choice of several. */
function Question({ field, value, onChange }: { field: PlanCardField; value: string; onChange: (value: string) => void }) {
 const id = useId();
 if (field.kind === "text") return <div className="rv-tv-plan-question" data-testid={`plan-card-field-${field.id}`}>
  <label htmlFor={id}>{field.label}{field.required && <span className="rv-tv-muted"> (required)</span>}</label>
  <textarea id={id} rows={2} maxLength={field.max} value={value} onChange={event => { onChange(event.target.value); }} />
 </div>;
 const single = field.options.length === 1;
 return <fieldset className="rv-tv-plan-question" data-testid={`plan-card-field-${field.id}`}>
  <legend>{field.heading ?? field.label}{field.required && <span className="rv-tv-muted"> (required)</span>}</legend>
  {field.lines.length > 0 && <ul className="rv-tv-gaps">{field.lines.map((line, index) => <li key={index}><VisibleText text={line} /></li>)}</ul>}
  {field.options.map(option => <label key={option.value} className="rv-tv-plan-option">
   <input type={single ? "checkbox" : "radio"} name={id} checked={value === option.value} onChange={event => { onChange(single && !event.target.checked ? "" : option.value); }} /> <VisibleText text={option.label} />
  </label>)}
 </fieldset>;
}

/**
 * The plan card in the action box's place. When this reader may act, the view's approve action reads "Approve and build" and its request-changes action "Ask for changes" (which opens the message box under the card);
 * every other action of the view stays as it is. When someone else must approve, there are no buttons and the card says who (the view's `move`).
 */
export function PlanCardBox({ view, card, presser, onWords, onFullPlan }: { view: OneTaskView; card: PlanCard; presser: Presser; onWords: () => void; onFullPlan: () => void }) {
 const actions = [view.action, ...view.secondary].filter((action): action is TaskViewAction => action !== undefined);
 const relabelled = (action: TaskViewAction): TaskViewAction => (APPROVE.test(action.id) ? { ...action, label: PLAN_CARD_WORDS.approve } : needsWords(action) && /request-changes$/u.test(action.id) ? { ...action, label: PLAN_CARD_WORDS.askForChanges } : action);
 const primary = view.action !== undefined && APPROVE.test(view.action.id) ? view.action : undefined, others = actions.filter(action => action !== primary).slice(0, 2);
 // Code's own next-step sentence may already end with the promise: it is said once.
 const next = (card.nextStep ?? PLAN_CARD_WORDS.nextStep).replace(PLAN_CARD_WORDS.nothingMerges, "").trim();
 const fields = approvalFields(card), [answers, setAnswers] = useState<Answers>({});
 // The approval's form, sent as the press's `values` (Code API 1.46): nothing is sent until every required question has an answer; what is missing is said beside the button.
 const form: PressForm | undefined = fields.length === 0 ? undefined : () => {
  const missing = fields.find(field => field.required && (answers[field.id] ?? "").trim() === "");
  if (missing !== undefined) return { missing: `Answer first: ${missing.kind === "choice" ? (missing.heading ?? missing.label) : missing.label}` };
  return { values: Object.fromEntries(fields.flatMap(field => { const given = (answers[field.id] ?? "").trim(); return given === "" ? [] : [[field.id, given] as const]; })) };
 };
 const other = view.status === "waiting" ? (waitingOn(view.move) ?? "someone") : undefined;
 return <section className="rv-tv-box rv-tv-plan-card" data-tone="attention" data-testid="task-view-box" data-plan-card aria-labelledby="task-view-headline">
  <h2 id="task-view-headline" className="rv-tv-plan-label"><VisibleText text={card.label} /></h2>
  <div className="rv-tv-plan-say">
   <p><span className="rv-tv-label">{PLAN_CARD_WORDS.youAsked}</span><q data-testid="plan-card-asked"><VisibleText text={card.asked ?? view.asked} /></q></p>
   <p><span className="rv-tv-label">{PLAN_CARD_WORDS.rovaraWill}</span><span data-testid="plan-card-will"><VisibleText text={card.willDo} /></span></p>
  </div>
  <Requirements card={card} />
  <Facts card={card} />
  {other === undefined && primary !== undefined && fields.map(field => <Question key={field.id} field={field} value={answers[field.id] ?? ""} onChange={value => { setAnswers(now => ({ ...now, [field.id]: value })); }} />)}
  {card.tooBig && <p className="rv-tv-muted" data-testid="plan-card-too-big">{PLAN_CARD_WORDS.tooBig}</p>}
  {other !== undefined
   ? <p className="rv-tv-muted" data-testid="plan-card-waiting">Waiting on <VisibleText text={other} /> to approve. You can read the plan.</p>
   : <div className="rv-tv-actions">
    {primary !== undefined && <ActionButton action={relabelled(primary)} presser={presser} primary onWords={onWords} form={form} />}
    {others.map(action => <ActionButton key={action.id} action={relabelled(action)} presser={presser} primary={false} onWords={onWords} />)}
    <button type="button" className="rv-tv-link rv-tv-plan-full" onClick={onFullPlan}>{PLAN_CARD_WORDS.fullPlan} ▸</button>
   </div>}
  {other !== undefined && <button type="button" className="rv-tv-link rv-tv-plan-full" onClick={onFullPlan}>{PLAN_CARD_WORDS.fullPlan} ▸</button>}
  {other === undefined && <p className="rv-tv-muted rv-tv-plan-after" data-testid="plan-card-after"><VisibleText text={next} /> {PLAN_CARD_WORDS.nothingMerges}</p>}
 </section>;
}
