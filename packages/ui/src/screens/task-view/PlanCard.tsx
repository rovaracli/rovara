// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 section 3.5, mocks 01 to 05 and 10): the plan card. While a task waits for its requirements, design or plan to be approved, the decision and the thing decided are ONE card in the page's
// normal flow, with no box of its own to scroll: the thing decided on the left (what was asked, what Rovara will do, each requirement beside how it will be proved, what changes and what stays) and a decision column on the right (the plan
// check, the price against the limit, the risk, the inputs the approve door asks for, the buttons). The column starts level with the card's title, so Approve is on the first screen however long the list is; on a phone it sits right after
// "Rovara will" and before the list. The buttons are the view's own actions (Code decides who may press what, P1). The card is Code's (`plan-card.ts`); nothing here computes a requirement, a proof sentence, a risk or a price: sentences are drawn as sent.
import { useId, useState, type ReactNode } from "react";
import { PLAN_CARD_WORDS, planCardApprovalCovers, planCardApproveLabel, planCardCostRow, planCardCountsWith, planCardUsd, type OneTaskView, type TaskViewAction } from "@agentx/contracts/web";
import { VisibleText } from "../../design/VisibleText.js";
import { Button } from "../../design/Button.js";
import { ActionButton, Banner, FactRows, needsWords, type PressForm, type Presser } from "./parts.js";
import { CARD_WORDS, OVERRIDE_REASON_LIMITS, approvalFieldsOf, type ApprovalField, type PlanCard, type PlanCardRequirement } from "./plan-card.js";
import { SANDBOX_NOTE } from "./proof-how.js";
import { agoWords } from "./words.js";

const APPROVE = /(?:^|[._-])approve$/u, APPROVE_ANYWAY = /(?:^|[._-])approve-anyway$/u, REQUEST_CHANGES = /request-changes$/u;
const isReasonId = (id: string): boolean => id === "override_reason";
const lowerFirst = (words: string): string => `${words.slice(0, 1).toLowerCase()}${words.slice(1)}`;
/** Every numbered line the plan has, as Code counts it (`requirementsTotal`; an older Code sends only how many top-level ones it left out). */
const cardTotal = (card: PlanCard): number => card.requirementsTotal ?? card.requirements.length + card.requirementsMore;
/** The numbered lines the card lists: each requirement, plus the lines nested under it by `subs`. */
const listed = (card: PlanCard): number => card.requirements.length + card.requirements.reduce((sum, item) => sum + (item.subs?.length ?? 0), 0);

/** The "How we'll prove it" cell: Code's sentence as sent (for a requirement with no check it is Code's fixed no-check sentence, marked), then the one line about today's code, or which requirement this one counts together with. */
function ProofCell({ item }: { item: PlanCardRequirement }) {
 const none = item.proof === "not_planned" || item.noCheck !== undefined, base = item.countsWith === undefined ? PLAN_CARD_WORDS.baseLine[item.baseExpectation] : "";
 return <>
  {none ? <span className="rv-tv-nocheck" data-testid="plan-card-no-check"><span aria-hidden="true">{"⚠"} </span><VisibleText text={item.how} /></span> : <VisibleText text={item.how} />}
  {base !== "" && !none && <span className="rv-tv-muted"> {base}</span>}
  {item.countsWith !== undefined && <span className="rv-tv-muted"> {planCardCountsWith(item.countsWith)}</span>}
 </>;
}

/** A permission requirement's half, in Code's words: "Can't see it" (the screen does not show it) or "Is refused" (the server refuses a direct call), with what each means. */
function PermissionHalf({ kind }: { kind: NonNullable<PlanCardRequirement["permission"]> }) {
 return <span className="rv-tv-muted rv-tv-plan-permission" data-testid="plan-card-permission" data-permission={kind}> <strong>{PLAN_CARD_WORDS.permission[kind]}</strong> {PLAN_CARD_WORDS.permissionDetail[kind]}</span>;
}

/** The requirements in Code's order, each with the number the plan gave it. A sub-requirement ("1.1") sits inside its parent's group behind a thin rule, its number small and grey in the text, no divider between it and its parent; dividers only separate top-level ones. */
function Requirements({ card, onShowAll }: { card: PlanCard; onShowAll: () => void }) {
 if (card.requirements.length === 0) return null;
 // A numbered line under a requirement comes either as Code's `subs` (the parent's own row lists them) or, from an older Code, as its own requirement with a dotted number: both sit inside the parent's group behind a thin rule.
 const groups: Array<{ top: PlanCardRequirement; subs: Array<{ id: string; text: string; own?: PlanCardRequirement }> }> = [];
 for (const item of card.requirements) {
  const parent = item.id.includes(".") ? groups.find(group => item.id.startsWith(`${group.top.id}.`)) : undefined;
  if (parent === undefined) groups.push({ top: item, subs: (item.subs ?? []).map(sub => ({ id: sub.id, text: sub.text })) });
  else parent.subs.push({ id: item.id, text: item.text, own: item });
 }
 const total = cardTotal(card);
 const how = (item: PlanCardRequirement | undefined) => item === undefined ? null : <div className="rv-tv-req-how"><ProofCell item={item} /></div>;
 return <>
  <div className="rv-tv-reqs-head">
   <h3 className="rv-tv-h2">{CARD_WORDS.requirementsHeading}</h3>
   <span className="rv-tv-muted" data-testid="plan-card-count">{total > listed(card) ? `showing ${String(listed(card))} of ${String(total)}` : `${String(total)} ${total === 1 ? "requirement" : "requirements"}, each with how it will be proved`}</span>
  </div>
  <div className="rv-tv-plan-reqs" data-testid="plan-card-requirements" role="list">
   <div className="rv-tv-req-cols" aria-hidden="true"><span /><span>{PLAN_CARD_WORDS.doneColumn}</span><span>{PLAN_CARD_WORDS.proveColumn}</span></div>
   {groups.map(group => <div key={group.top.id} className="rv-tv-req-group" role="listitem">
    <div className="rv-tv-req" data-testid="plan-card-requirement"><span className="rv-tv-req-num rv-tv-num">{group.top.id}</span><div><VisibleText text={group.top.text} />{group.top.permission !== undefined && <PermissionHalf kind={group.top.permission} />}</div><div className="rv-tv-req-how"><ProofCell item={group.top} /></div></div>
    {group.subs.map(sub => <div key={sub.id} className="rv-tv-req rv-tv-req-sub" data-testid="plan-card-requirement"><span className="rv-tv-req-num rv-tv-num">{sub.id}</span><div><VisibleText text={sub.text} />{sub.own?.permission !== undefined && <PermissionHalf kind={sub.own.permission} />}</div>{how(sub.own) ?? <div className="rv-tv-req-how" />}</div>)}
   </div>)}
  </div>
  {total > listed(card) && <p className="rv-tv-muted rv-tv-plan-more" data-testid="plan-card-more">and {total - listed(card)} more. <button type="button" className="rv-tv-link" onClick={onShowAll}>Show all {total}</button></p>}
  {card.requirements.some(item => item.signedIn === true) && <p className="rv-tv-muted" data-testid="plan-card-sandbox-note">{SANDBOX_NOTE}</p>}
 </>;
}

/** The labelled rows under the list, Code's finished sentences. A row Code did not send (nothing to leave alone) is left out, never guessed. The cost is in the decision column. */
function Facts({ card }: { card: PlanCard }) {
 const rows: Array<[string, string | undefined, string]> = [[PLAN_CARD_WORDS.rows.changes, card.rows.changes, "changes"], [PLAN_CARD_WORDS.rows.wontTouch, card.rows.wontTouch, "wont-touch"], [PLAN_CARD_WORDS.rows.risk, card.rows.risk, "risk"]];
 return <dl className="rv-tv-plan-facts">{rows.flatMap(([label, words, key]) => words === undefined ? [] : [<div key={key} data-testid={`plan-card-${key}`}><dt>{label}</dt><dd><VisibleText text={words} /></dd></div>])}</dl>;
}

/** What each input of the approve door holds in the page: a line of words, a tick, or the ticked values of a list. */
type Answers = { words: Record<string, string>; ticks: Record<string, boolean>; picks: Record<string, string[]> };
const initialPicks = (field: ApprovalField): string[] => (field.options ?? []).filter(option => option.selected).map(option => option.value);

/** One input the approve door asks for (from `approval.fields`, nothing derived): a line of words (`text`), a box to tick (`tick`: ticking sends the `value` Code gave it), or a list to tick from (`pick_many`: the ticked values are sent as a list). The parts a plan leaves out are listed under their tick. */
function Question({ field, left, answers, onChange }: { field: ApprovalField; left: string[] | undefined; answers: Answers; onChange: (next: Answers) => void }) {
 const id = useId(), required = field.required && <span className="rv-tv-muted"> (required)</span>;
 if (field.kind === "text") return <div className="rv-tv-plan-question" data-testid={`plan-card-field-${field.id}`}>
  <label htmlFor={id}>{field.label}{required}</label>
  <textarea id={id} rows={isReasonId(field.id) ? 3 : 2} maxLength={isReasonId(field.id) ? OVERRIDE_REASON_LIMITS.max : 500} value={answers.words[field.id] ?? ""} onChange={event => { onChange({ ...answers, words: { ...answers.words, [field.id]: event.target.value } }); }} />
 </div>;
 if (field.kind === "pick_many") {
  const picked = answers.picks[field.id] ?? initialPicks(field);
  return <fieldset className="rv-tv-plan-question" data-testid={`plan-card-field-${field.id}`}>
   <legend><VisibleText text={field.label} />{required}</legend>
   {(field.options ?? []).map(option => <label key={option.value} className="rv-tv-plan-option">
    <input type="checkbox" checked={picked.includes(option.value)} disabled={!picked.includes(option.value) && field.max !== undefined && picked.length >= field.max}
     onChange={event => { onChange({ ...answers, picks: { ...answers.picks, [field.id]: event.target.checked ? [...picked, option.value] : picked.filter(value => value !== option.value) } }); }} /> <VisibleText text={option.label} />
   </label>)}
  </fieldset>;
 }
 return <fieldset className="rv-tv-plan-question" data-testid={`plan-card-field-${field.id}`}>
  {field.id === "left_out_ack" && left !== undefined && <><legend>{CARD_WORDS_NOT_IN_PLAN}</legend><ul className="rv-tv-gaps">{left.map((line, index) => <li key={index}><VisibleText text={line} /></li>)}</ul></>}
  <label className="rv-tv-plan-option">
   <input type="checkbox" checked={answers.ticks[field.id] === true} onChange={event => { onChange({ ...answers, ticks: { ...answers.ticks, [field.id]: event.target.checked } }); }} /> <VisibleText text={field.label} />{required}
  </label>
 </fieldset>;
}
const CARD_WORDS_NOT_IN_PLAN = "Not in this plan";

const MARK = { ok: "✓", bad: "✕", attention: "⚠", note: "•" } as const;
/** The plan check's lines: Code's own `planCheck` lines when it sent them (a blocking line is a problem, any other a note), else its blocking `problems`, else (none found) how many requirements have a check and which have none. Counts include every numbered line. */
function checkLinesOf(card: PlanCard): Array<{ key: string; mark: keyof typeof MARK; text: string }> {
 if (card.planCheck !== undefined) return card.planCheck.lines.map((line, index) => ({ key: `check-${String(index)}`, mark: line.blocking ? "bad" : "note", text: line.text }));
 if (card.problems !== undefined) return card.problems.map((problem, index) => ({ key: `problem-${String(index)}`, mark: "bad", text: problem }));
 if (card.kind === "requirements") return [];
 const lines: Array<{ key: string; mark: keyof typeof MARK; text: string }> = [];
 // A numbered line under a requirement is covered by its parent's check, so only a top-level line can be without one.
 const total = cardTotal(card), checked = total - card.requirements.filter(item => item.proof === "not_planned").length;
 if (total === listed(card) && total > 0 && checked > 0) lines.push({ key: "have-check", mark: "ok", text: `${String(checked)} of ${String(total)} requirements have a check.` });
 for (const item of card.requirements.filter(each => each.proof === "not_planned").slice(0, 3)) lines.push({ key: `no-check-${item.id}`, mark: "attention", text: `Requirement ${item.id} has no check.` });
 return lines;
}

const REMIND_ADMINS = /^task\.remind-admins$/u;
/** Code's `view.adminWait` for a plan waiting on a company admin (Code API 1.48, final names): Code's sentence, the admins by name (at most 5), how many more, one line naming them, the task's link and when they were last reminded. */
export interface AdminWait { words: string; admins: string[]; moreAdmins: number; adminsLine: string; taskLink: string; lastRemindedAt?: string | undefined }
const ADMIN_WAIT_WORDS = "Waiting for a company admin to approve. It's over the company's spending limit for one task.";
/** "Dana, Sam and 3 more": the admins named, then how many more (Code's own `adminsLine` is used when it sends one). */
export const adminNamesWords = (names: readonly string[], more: number): string => {
 if (names.length === 0) return more === 0 ? "" : `${String(more)} ${more === 1 ? "admin" : "admins"}`;
 const list = more > 0 ? [...names, `${String(more)} more`] : [...names];
 return list.length === 1 ? list[0]! : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]!}`;
};
/** The admin wait read from the view, only when it is whole: the vendored schema does not name it until Code does (the view's schema keeps unknown keys), so an older Code simply has none. A link that is not a web address is dropped (nothing to copy). */
export function adminWaitOf(view: OneTaskView): AdminWait | undefined {
 const raw = (view as { adminWait?: unknown }).adminWait;
 if (typeof raw !== "object" || raw === null) return undefined;
 const { words, admins, moreAdmins, adminsLine, taskLink, lastRemindedAt } = raw as Record<string, unknown>;
 const names = Array.isArray(admins) && admins.every(name => typeof name === "string") ? (admins).slice(0, 5) : undefined, more = typeof moreAdmins === "number" && Number.isInteger(moreAdmins) && moreAdmins >= 0 ? moreAdmins : 0;
 if (names === undefined) return undefined;
 return {
  words: typeof words === "string" && words !== "" ? words : ADMIN_WAIT_WORDS, admins: names, moreAdmins: more, adminsLine: typeof adminsLine === "string" && adminsLine !== "" ? adminsLine : adminNamesWords(names, more),
  taskLink: typeof taskLink === "string" && /^https?:\/\//u.test(taskLink) ? taskLink : "", ...(typeof lastRemindedAt === "string" ? { lastRemindedAt } : {}),
 };
}

/** The banner for a plan over the company's spending limit for one task: who can approve, a button that copies the task link, and Code's own "Remind the admins" action (its label and refusal come from Code). */
function AdminWaitBox({ wait, remind, presser, onWords, now }: { wait: AdminWait; remind: TaskViewAction | undefined; presser: Presser; onWords: () => void; now?: Date | undefined }) {
 const [copied, setCopied] = useState(false);
 const copy = () => { void navigator.clipboard.writeText(wait.taskLink).then(() => { setCopied(true); }, () => { setCopied(false); }); };
 return <div className="rv-tv-admin-wait" data-testid="plan-card-admin-wait">
  <Banner tone="neutral" testId="plan-card-banner"><VisibleText text={wait.words} /></Banner>
  {wait.adminsLine !== "" && <p className="rv-tv-muted" data-testid="plan-card-admins"><VisibleText text={/^Admins?:/u.test(wait.adminsLine) ? wait.adminsLine : `Admins: ${wait.adminsLine}`} /></p>}
  <div className="rv-tv-actions">
   {wait.taskLink !== "" && <button type="button" className="rv-tv-link" onClick={copy} data-testid="plan-card-copy-link" aria-live="polite">{copied ? "Link copied" : "Copy task link"}</button>}
   {remind !== undefined && <ActionButton action={wait.lastRemindedAt === undefined ? remind : { ...remind, label: `Reminded ${agoWords(wait.lastRemindedAt, now)}` }} presser={presser} primary={false} onWords={onWords} />}
  </div>
 </div>;
}

/**
 * The plan card in the action box's place. When this reader may decide (`approval.state` `needs_you`) the view's approve action reads "Approve" on a design or requirements and "Approve and build" on a plan (`planCardApproveLabel`) and its
 * request-changes action "Ask for changes" (which opens the message box under the card); every other action of the view stays as it is. While the plan check found blocking problems there is no Approve at all (the view should send none; one that
 * comes is not drawn) and "Ask for changes" is the one primary button. When someone else decides (`waiting_on`) there is no approve button and the card says who, in Code's sentence.
 */
export function PlanCardBox({ view, card, presser, onWords, onFullPlan }: { view: OneTaskView; card: PlanCard; presser: Presser; onWords: () => void; onFullPlan: () => void }) {
 const actions = [view.action, ...view.secondary].filter((action): action is TaskViewAction => action !== undefined);
 const blocked = (card.problems?.length ?? 0) > 0 || card.approval.approveOffered === false, waiting = card.approval.state === "waiting_on", fields = waiting ? [] : approvalFieldsOf(card), anywayFields = waiting ? [] : approvalFieldsOf(card, true);
 const relabelled = (action: TaskViewAction): TaskViewAction => (APPROVE.test(action.id) ? { ...action, label: planCardApproveLabel(card.kind) } : needsWords(action) && REQUEST_CHANGES.test(action.id) ? { ...action, label: PLAN_CARD_WORDS.askForChanges } : action);
 const approve = blocked || waiting ? undefined : actions.find(action => APPROVE.test(action.id));
 const primary = waiting ? undefined : approve ?? actions.find(action => !APPROVE.test(action.id) && REQUEST_CHANGES.test(action.id)) ?? actions.find(action => !APPROVE.test(action.id));
 const adminWait = waiting ? adminWaitOf(view) : undefined, remind = actions.find(action => REMIND_ADMINS.test(action.id));
 // "Approve anyway" (Code's `plan.approve-anyway`, owner decision 12-11): offered while the plan check's problems lock Approve. It opens its own form (the reason and the tick) and then a danger confirm that lists the problems.
 const anyway = waiting || !blocked ? undefined : actions.find(action => APPROVE_ANYWAY.test(action.id));
 const others = actions.filter(action => action !== primary && !APPROVE.test(action.id) && !APPROVE_ANYWAY.test(action.id) && !(adminWait !== undefined && REMIND_ADMINS.test(action.id))).slice(0, 2);
 const [answers, setAnswers] = useState<Answers>({ words: {}, ticks: {}, picks: {} }), [overriding, setOverriding] = useState(false);
 // The form of a press, sent as its `values` (Code API 1.46): nothing is sent until every required input has an answer; what is missing is said beside the button.
 const formOf = (list: ApprovalField[]): PressForm | undefined => list.length === 0 ? undefined : () => {
  const values: Record<string, string | string[]> = {};
  for (const field of list) {
   const least = field.min ?? (isReasonId(field.id) ? OVERRIDE_REASON_LIMITS.min : undefined);
   if (field.kind === "text") { const given = (answers.words[field.id] ?? "").trim(); if (field.required && given === "") return { missing: `Answer first: ${field.label}` }; if (least !== undefined && given !== "" && Array.from(given).length < least) return { missing: `Say a little more (at least ${String(least)} characters): ${field.label}` }; if (given !== "") values[field.id] = given; }
   else if (field.kind === "tick") { const ticked = answers.ticks[field.id] === true; if (field.required && !ticked) return { missing: `Answer first: ${field.label}` }; if (ticked && field.value !== undefined && field.value !== "") values[field.id] = field.value; }
   else { const picked = answers.picks[field.id] ?? initialPicks(field); if (field.required && picked.length === 0) return { missing: `Answer first: ${field.label}` }; values[field.id] = (field.options ?? []).map(option => option.value).filter(value => picked.includes(value)); }
  }
  return { values };
 };
 const form: PressForm | undefined = approve === undefined ? undefined : formOf(fields), anywayForm = anyway === undefined ? undefined : formOf(anywayFields);
 const total = cardTotal(card), lines = checkLinesOf(card), problemCount = card.problems?.length ?? lines.filter(line => line.mark === "bad").length;
 const high = card.risk.word === "High", tone = blocked ? "bad" : waiting ? "neutral" : "attention";
 const kicker = blocked ? "Plan needs changes" : `${card.label}${high ? " · High risk" : ""}`;
 const checkName = card.kind === "design" ? "Design check" : "Plan check";
 const banner: ReactNode = adminWait !== undefined ? <AdminWaitBox wait={adminWait} remind={remind} presser={presser} onWords={onWords} />
  : waiting ? <Banner tone="neutral" testId="plan-card-banner">{card.approval.waitingOn ?? "Waiting on someone to approve. You can read the plan."}</Banner>
  : blocked ? <Banner tone="bad" testId="plan-card-banner">{checkName}: {problemCount} {problemCount === 1 ? "problem" : "problems"} to fix</Banner>
  : card.kind === "requirements" ? <Banner tone="neutral" testId="plan-card-banner">{total} {total === 1 ? "requirement" : "requirements"} to approve</Banner>
  : <Banner tone={high ? "attention" : "ok"} testId="plan-card-banner">{checkName}: {high ? "no blocking problems" : "no problems"}</Banner>;
 const cost = card.cost === undefined ? undefined : lowerFirst(planCardCostRow({ cost: card.cost }) ?? "");
 const fullPlan = <p className="rv-tv-muted rv-tv-plan-fullrow"><button type="button" className="rv-tv-link rv-tv-plan-full" onClick={onFullPlan}>{PLAN_CARD_WORDS.showFull}</button> for the files, the steps and the code it read.</p>;
 return <section className="rv-tv-box rv-tv-card rv-tv-plan-card" data-tone={tone} data-testid="task-view-box" data-plan-card data-two-column aria-labelledby="task-view-headline">
  <div className="rv-tv-card-head">
   <p className="rv-tv-plan-label" data-testid="plan-card-label"><VisibleText text={kicker} /></p>
   <h2 id="task-view-headline" className="rv-tv-headline rv-tv-plan-title"><VisibleText text={card.title} /></h2>
   <div className="rv-tv-plan-say">
    <p><span className="rv-tv-label">{view.source.requestedBy.name} asked</span><q data-testid="plan-card-asked"><VisibleText text={card.asked} /></q></p>
    <p><span className="rv-tv-label">{PLAN_CARD_WORDS.willDo}</span><span data-testid="plan-card-will"><VisibleText text={card.willDo} /></span></p>
   </div>
  </div>
  <div className="rv-tv-card-body">
   <Requirements card={card} onShowAll={onFullPlan} />
   {card.notInPlan !== undefined && !fields.some(field => field.id === "left_out_ack") && <div data-testid="plan-card-not-in-plan"><h3 className="rv-tv-col-head">{CARD_WORDS_NOT_IN_PLAN}</h3><ul className="rv-tv-gaps">{card.notInPlan.map((line, index) => <li key={index}><VisibleText text={line} /></li>)}</ul></div>}
   <Facts card={card} />
   {card.tooBig && <p className="rv-tv-muted" data-testid="plan-card-too-big">{PLAN_CARD_WORDS.tooBig}</p>}
   {fullPlan}
  </div>
  <div className="rv-tv-card-side" data-testid="task-view-decision">
   {banner}
   {lines.length > 0 && <div data-testid="plan-card-check">
    <h3 className="rv-tv-col-head">{blocked ? PLAN_CARD_WORDS.problemsHeading : checkName}{card.planCheck?.ranAt !== undefined && <span className="rv-tv-muted rv-tv-ran" data-testid="plan-card-ran"> ran {agoWords(card.planCheck.ranAt)}</span>}</h3>
    <ul className="rv-tv-marks">{lines.map(line => <li key={line.key} data-mark={line.mark}><span className="rv-tv-mark" aria-hidden="true">{MARK[line.mark]}</span><span><VisibleText text={line.text} /></span></li>)}</ul>
   </div>}
   <FactRows rows={[["Cost", cost, "cost"], ["Limit", card.limitUsd === undefined ? undefined : `${planCardUsd(card.limitUsd)} for this task`, "limit"], ["Risk", card.risk.word, "risk"], ["Can approve", card.approval.canApprove === undefined ? undefined : <VisibleText text={card.approval.canApprove} />, "can-approve"]]} />
   {(overriding && anyway !== undefined ? anywayFields : blocked ? [] : fields).map(field => <Question key={field.id} field={field} left={card.notInPlan} answers={answers} onChange={setAnswers} />)}
   {(primary !== undefined || others.length > 0 || anyway !== undefined) && <div className="rv-tv-actions">
    {primary !== undefined && <ActionButton action={relabelled(primary)} presser={presser} primary onWords={onWords} form={APPROVE.test(primary.id) ? form : undefined} />}
    {others.map(action => <ActionButton key={action.id} action={relabelled(action)} presser={presser} primary={false} onWords={onWords} />)}
    {anyway !== undefined && (!anyway.allowed || overriding
     ? <><ActionButton action={anyway} presser={presser} primary={false} onWords={onWords} form={anywayForm} />{overriding && <Button variant="quiet" onClick={() => { setOverriding(false); }} data-testid="plan-card-approve-anyway-cancel">{CARD_WORDS.goBack}</Button>}</>
     : <Button variant="quiet" onClick={() => { setOverriding(true); }} data-testid="plan-card-approve-anyway-open" aria-expanded={false}>{anyway.label}</Button>)}
   </div>}
   {!waiting && <p className="rv-tv-muted rv-tv-plan-after" data-testid="plan-card-after">
    {total > listed(card) && <strong>{planCardApprovalCovers(total)} </strong>}
    <VisibleText text={blocked ? PLAN_CARD_WORDS.blockedNextStep : card.nextStep} />
   </p>}
  </div>
 </section>;
}
