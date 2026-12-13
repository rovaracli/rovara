// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 section 3.5, mocks 01 to 05 and 10): the plan card. While a task waits for its requirements, design or plan to be approved, the decision and the thing decided are ONE card in the page's
// normal flow, with no box of its own to scroll: the thing decided on the left (what was asked, what Rovara will do, each requirement beside how it will be proved, what changes and what stays) and a decision column on the right (the plan
// check, the price against the limit, the risk, the inputs the approve door asks for, the buttons). The column starts level with the card's title, so Approve is on the first screen however long the list is; on a phone it sits right after
// "Rovara will" and before the list. The buttons are the view's own actions (Code decides who may press what, P1). The card is Code's (`plan-card.ts`); nothing here computes a requirement, a proof sentence, a risk or a price: sentences are drawn as sent.
import { useState, type ReactNode } from "react";
import { PLAN_CARD_WORDS, TASK_VIEW_SECONDARY_MAX, planCardApprovalCovers, planCardApproveLabel, planCardCostRow, planCardCountsWith, planCardUsd, type OneTaskView, type TaskViewAction } from "@agentx/contracts/web";
import { Anchor, Box, Checkbox, Fieldset, Flex, Stack, Text, Textarea } from "@mantine/core";
import { VisibleText } from "../../design/VisibleText.js";
import { Button } from "../../design/Button.js";
import { ActionButton, ActionRow, Banner, DecisionCard, FactRows, Facts, Gaps, Kicker, MarkList, ReqRow, needsWords, type PressForm, type Presser } from "./parts.js";
import { RULE, linkProps, useBelow } from "./links.js";
import { CARD_WORDS, OVERRIDE_REASON_LIMITS, approvalFieldsOf, type ApprovalField, type PlanCard, type PlanCardRequirement } from "./plan-card.js";
import { SANDBOX_NOTE } from "./proof-how.js";
import { agoWords } from "./words.js";

const APPROVE = /(?:^|[._-])approve$/u, APPROVE_ANYWAY = /(?:^|[._-])approve-anyway$/u, REQUEST_CHANGES = /request-changes$/u;
/** Reject needs the person's reason (Code refuses it without one): the card asks for it before the button is pressed, and says what is missing beside the button. */
const REJECT = /(?:^|[._-])reject$/u;
const REJECT_WORDS = { label: "Why reject it?", missing: "Say why you are rejecting this plan." } as const;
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
  {none ? <Text span inherit fw={600} c="var(--rv-status-needs-you)" data-testid="plan-card-no-check"><span aria-hidden="true">{"⚠"} </span><VisibleText text={item.how} /></Text> : <VisibleText text={item.how} />}
  {base !== "" && !none && <Text span inherit c="dimmed"> {base}</Text>}
  {item.countsWith !== undefined && <Text span inherit c="dimmed"> {planCardCountsWith(item.countsWith)}</Text>}
 </>;
}

/** A permission requirement's half, in Code's words: "Can't see it" (the screen does not show it) or "Is refused" (the server refuses a direct call), with what each means. */
function PermissionHalf({ kind }: { kind: NonNullable<PlanCardRequirement["permission"]> }) {
 return <Text span inherit c="dimmed" data-testid="plan-card-permission" data-permission={kind}> <strong>{PLAN_CARD_WORDS.permission[kind]}</strong> {PLAN_CARD_WORDS.permissionDetail[kind]}</Text>;
}

/** The requirements in Code's order, each with the number the plan gave it. A sub-requirement ("1.1") sits inside its parent's group behind a thin rule, its number small and grey in the text, no divider between it and its parent; dividers only separate top-level ones. */
function Requirements({ card, onShowAll }: { card: PlanCard; onShowAll: () => void }) {
 const phone = useBelow(640);
 if (card.requirements.length === 0) return null;
 // A numbered line under a requirement comes either as Code's `subs` (the parent's own row lists them) or, from an older Code, as its own requirement with a dotted number: both sit inside the parent's group behind a thin rule.
 const groups: Array<{ top: PlanCardRequirement; subs: Array<{ id: string; text: string; own?: PlanCardRequirement }> }> = [];
 for (const item of card.requirements) {
  const parent = item.id.includes(".") ? groups.find(group => item.id.startsWith(`${group.top.id}.`)) : undefined;
  if (parent === undefined) groups.push({ top: item, subs: (item.subs ?? []).map(sub => ({ id: sub.id, text: sub.text })) });
  else parent.subs.push({ id: item.id, text: item.text, own: item });
 }
 const total = cardTotal(card);
 const how = (item: PlanCardRequirement | undefined) => <Text inherit c={phone ? "dimmed" : "var(--rv-text)"}>{item !== undefined && <ProofCell item={item} />}</Text>;
 return <>
  <Flex wrap="wrap" align="baseline" rowGap={4} columnGap={12} mt={4}>
   <Text component="h3" fz={15} fw={600} lh={1.4}>{CARD_WORDS.requirementsHeading}</Text>
   <Text inherit span c="dimmed" data-testid="plan-card-count">{total > listed(card) ? `showing ${String(listed(card))} of ${String(total)}` : `${String(total)} ${total === 1 ? "requirement" : "requirements"}, each with how it will be proved`}</Text>
  </Flex>
  <Box fz="sm" data-testid="plan-card-requirements" role="list">
   <ReqRow head ratios={[1, 1]} num="" aria-hidden="true"><span>{PLAN_CARD_WORDS.doneColumn}</span><span>{PLAN_CARD_WORDS.proveColumn}</span></ReqRow>
   {groups.map(group => <Stack key={group.top.id} gap={8} py={10} style={{ borderBottom: RULE }} role="listitem">
    <ReqRow ratios={[1, 1]} num={group.top.id} data-testid="plan-card-requirement"><div><VisibleText text={group.top.text} />{group.top.permission !== undefined && <PermissionHalf kind={group.top.permission} />}</div>{how(group.top)}</ReqRow>
    {group.subs.map(sub => <ReqRow key={sub.id} sub ratios={[1, 1]} num={sub.id} data-testid="plan-card-requirement" data-sub=""><div><VisibleText text={sub.text} />{sub.own?.permission !== undefined && <PermissionHalf kind={sub.own.permission} />}</div>{how(sub.own)}</ReqRow>)}
   </Stack>)}
  </Box>
  {total > listed(card) && <Text inherit component="p" c="dimmed" data-testid="plan-card-more">and {total - listed(card)} more. <Anchor component="button" type="button" mih={24} {...linkProps} onClick={onShowAll}>Show all {total}</Anchor></Text>}
  {card.requirements.some(item => item.signedIn === true) && <Text inherit component="p" c="dimmed" data-testid="plan-card-sandbox-note">{SANDBOX_NOTE}</Text>}
 </>;
}

/** The labelled rows under the list, Code's finished sentences. A row Code did not send (nothing to leave alone) is left out, never guessed. The cost is in the decision column. */
function PlanFacts({ card }: { card: PlanCard }) {
 const rows: Array<[string, string | undefined, string]> = [[PLAN_CARD_WORDS.rows.changes, card.rows.changes, "changes"], [PLAN_CARD_WORDS.rows.wontTouch, card.rows.wontTouch, "wont-touch"], [PLAN_CARD_WORDS.rows.risk, card.rows.risk, "risk"]];
 return <Stack component="dl" gap={4} m={0} pt={12} fz="sm" style={{ borderTop: RULE }}>{rows.flatMap(([label, words, key]) => words === undefined ? [] : [<Facts key={key} label={label} labelWidth={88} testId={`plan-card-${key}`}><VisibleText text={words} /></Facts>])}</Stack>;
}

/** What each input of the approve door holds in the page: a line of words, a tick, or the ticked values of a list. */
type Answers = { words: Record<string, string>; ticks: Record<string, boolean>; picks: Record<string, string[]> };
const initialPicks = (field: ApprovalField): string[] => (field.options ?? []).filter(option => option.selected).map(option => option.value);

/** One input the approve door asks for (from `approval.fields`, nothing derived): a line of words (`text`), a box to tick (`tick`: ticking sends the `value` Code gave it), or a list to tick from (`pick_many`: the ticked values are sent as a list). The parts a plan leaves out are listed under their tick. */
function Question({ field, left, answers, onChange }: { field: ApprovalField; left: string[] | undefined; answers: Answers; onChange: (next: Answers) => void }) {
 const required = field.required && <Text span inherit c="dimmed"> (required)</Text>;
 if (field.kind === "text") return <Textarea wrapperProps={{ "data-testid": `plan-card-field-${field.id}` }} label={<>{field.label}{required}</>} rows={isReasonId(field.id) ? 3 : 2} maxLength={isReasonId(field.id) ? OVERRIDE_REASON_LIMITS.max : 500} value={answers.words[field.id] ?? ""} onChange={event => { onChange({ ...answers, words: { ...answers.words, [field.id]: event.target.value } }); }} />;
 if (field.kind === "pick_many") {
  const picked = answers.picks[field.id] ?? initialPicks(field);
  return <Fieldset variant="unstyled" p={0} legend={<><VisibleText text={field.label} />{required}</>} data-testid={`plan-card-field-${field.id}`}><Stack gap={4}>
   {(field.options ?? []).map(option => <Checkbox key={option.value} checked={picked.includes(option.value)} disabled={!picked.includes(option.value) && field.max !== undefined && picked.length >= field.max} label={<VisibleText text={option.label} />}
    onChange={event => { onChange({ ...answers, picks: { ...answers.picks, [field.id]: event.currentTarget.checked ? [...picked, option.value] : picked.filter(value => value !== option.value) } }); }} />)}
  </Stack></Fieldset>;
 }
 return <Fieldset variant="unstyled" p={0} data-testid={`plan-card-field-${field.id}`} {...(field.id === "left_out_ack" && left !== undefined ? { legend: CARD_WORDS_NOT_IN_PLAN } : {})}>
  {field.id === "left_out_ack" && left !== undefined && <Gaps lines={left.map(line => <VisibleText text={line} />)} />}
  <Checkbox checked={answers.ticks[field.id] === true} onChange={event => { onChange({ ...answers, ticks: { ...answers.ticks, [field.id]: event.currentTarget.checked } }); }} label={<><VisibleText text={field.label} />{required}</>} />
 </Fieldset>;
}
const CARD_WORDS_NOT_IN_PLAN = "Not in this plan";

/** The plan check's lines: Code's own `planCheck` lines when it sent them (a blocking line is a problem, any other a note), else its blocking `problems`, else (none found) how many requirements have a check and which have none. Counts include every numbered line. */
function checkLinesOf(card: PlanCard): Array<{ key: string; mark: "ok" | "bad" | "attention" | "note"; text: string }> {
 if (card.planCheck !== undefined) return card.planCheck.lines.map((line, index) => ({ key: `check-${String(index)}`, mark: line.blocking ? "bad" : "note", text: line.text }));
 if (card.problems !== undefined) return card.problems.map((problem, index) => ({ key: `problem-${String(index)}`, mark: "bad", text: problem }));
 if (card.kind === "requirements") return [];
 const lines: ReturnType<typeof checkLinesOf> = [];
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
 return <Stack gap={8} data-testid="plan-card-admin-wait">
  <Banner tone="neutral" testId="plan-card-banner"><VisibleText text={wait.words} /></Banner>
  {wait.adminsLine !== "" && <Text inherit component="p" c="dimmed" data-testid="plan-card-admins"><VisibleText text={/^Admins?:/u.test(wait.adminsLine) ? wait.adminsLine : `Admins: ${wait.adminsLine}`} /></Text>}
  <ActionRow wide>
   {wait.taskLink !== "" && <Anchor component="button" type="button" mih={24} ta="left" {...linkProps} onClick={copy} data-testid="plan-card-copy-link" aria-live="polite">{copied ? "Link copied" : "Copy task link"}</Anchor>}
   {remind !== undefined && <ActionButton wide action={wait.lastRemindedAt === undefined ? remind : { ...remind, label: `Reminded ${agoWords(wait.lastRemindedAt, now)}` }} presser={presser} primary={false} onWords={onWords} />}
  </ActionRow>
 </Stack>;
}

/**
 * The plan card in the action box's place. When this reader may decide (`approval.state` `needs_you`) the view's approve action reads "Approve" on a design or requirements and "Approve and build" on a plan (`planCardApproveLabel`) and its
 * request-changes action "Ask for changes" (which opens the message box under the card); every other action of the view stays as it is. While the plan check found blocking problems there is no Approve at all (the view should send none; one that
 * comes is not drawn) and "Ask for changes" is the one primary button. When someone else decides (`waiting_on`) there is no approve button and the card says who, in Code's sentence.
 */
export function PlanCardBox({ view, card, presser, onWords, onFullPlan }: { view: OneTaskView; card: PlanCard; presser: Presser; onWords: () => void; onFullPlan: () => void }) {
 const phone = useBelow(640), actions = [view.action, ...view.secondary].filter((action): action is TaskViewAction => action !== undefined);
 const blocked = (card.problems?.length ?? 0) > 0 || card.approval.approveOffered === false, waiting = card.approval.state === "waiting_on", fields = waiting ? [] : approvalFieldsOf(card), anywayFields = waiting ? [] : approvalFieldsOf(card, true);
 const relabelled = (action: TaskViewAction): TaskViewAction => (APPROVE.test(action.id) ? { ...action, label: planCardApproveLabel(card.kind) } : needsWords(action) && REQUEST_CHANGES.test(action.id) ? { ...action, label: PLAN_CARD_WORDS.askForChanges } : action);
 const approve = blocked || waiting ? undefined : actions.find(action => APPROVE.test(action.id));
 const primary = waiting ? undefined : approve ?? actions.find(action => !APPROVE.test(action.id) && REQUEST_CHANGES.test(action.id)) ?? actions.find(action => !APPROVE.test(action.id));
 const adminWait = waiting ? adminWaitOf(view) : undefined, remind = actions.find(action => REMIND_ADMINS.test(action.id));
 // "Approve anyway" (Code's `plan.approve-anyway`, owner decision 12-11): offered while the plan check's problems lock Approve. It opens its own form (the reason and the tick) and then a danger confirm that lists the problems.
 const anyway = waiting || !blocked ? undefined : actions.find(action => APPROVE_ANYWAY.test(action.id));
 const others = actions.filter(action => action !== primary && !APPROVE.test(action.id) && !APPROVE_ANYWAY.test(action.id) && !(adminWait !== undefined && REMIND_ADMINS.test(action.id))).slice(0, TASK_VIEW_SECONDARY_MAX);
 const [answers, setAnswers] = useState<Answers>({ words: {}, ticks: {}, picks: {} }), [overriding, setOverriding] = useState(false);
 const [rejecting, setRejecting] = useState(false), [rejectWhy, setRejectWhy] = useState("");
 const rejectForm: PressForm = () => (rejectWhy.trim() === "" ? { missing: REJECT_WORDS.missing } : { values: { reason: rejectWhy.trim() } });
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
 const noteCount = lines.filter(line => line.mark === "note").length;
 const high = card.risk.word === "High", tone = blocked ? "bad" : waiting ? "neutral" : "attention";
 const kicker = blocked ? "Plan needs changes" : `${card.label}${high ? " · High risk" : ""}`;
 const checkName = card.kind === "design" ? "Design check" : "Plan check";
 const banner: ReactNode = adminWait !== undefined ? <AdminWaitBox wait={adminWait} remind={remind} presser={presser} onWords={onWords} />
  : waiting ? <Banner tone="neutral" testId="plan-card-banner">{card.approval.waitingOn ?? "Waiting on someone to approve. You can read the plan."}</Banner>
  : blocked ? <Banner tone="bad" testId="plan-card-banner">{checkName}: {problemCount} {problemCount === 1 ? "problem" : "problems"} to fix</Banner>
  : card.kind === "requirements" ? <Banner tone="neutral" testId="plan-card-banner">{total} {total === 1 ? "requirement" : "requirements"} to approve</Banner>
  : <Banner tone={high ? "attention" : "ok"} testId="plan-card-banner">{checkName}: {noteCount > 0 ? `passed, ${String(noteCount)} ${noteCount === 1 ? "note" : "notes"}` : high ? "no blocking problems" : "no problems"}</Banner>;
 const cost = card.cost === undefined ? undefined : lowerFirst(planCardCostRow({ cost: card.cost }) ?? "");
 const fullPlan = <Text inherit component="p" c="dimmed"><Anchor component="button" type="button" mih={24} {...linkProps} onClick={onFullPlan}>{PLAN_CARD_WORDS.showFull}</Anchor> for the files, the steps and the code it read.</Text>;
 return <DecisionCard tone={tone} data-testid="task-view-box" data-plan-card data-two-column aria-labelledby="task-view-headline"
  head={<>
   <Kicker tone={tone} testId="plan-card-label"><VisibleText text={kicker} /></Kicker>
   <Text component="h2" id="task-view-headline" size="md" fw={600} lh={1.4} style={{ overflowWrap: "anywhere" }}><VisibleText text={card.title} /></Text>
   <Stack gap={4}>
    <Flex component="p" m={0} direction={phone ? "column" : "row"} gap={phone ? 0 : 16} align={phone ? "stretch" : "baseline"}><Text span size="xs" c="dimmed" miw={88} flex="none">{view.source.requestedBy.name} asked</Text><Text component="q" inherit style={{ quotes: "\"\\201C\" \"\\201D\"", overflowWrap: "anywhere" }} data-testid="plan-card-asked"><VisibleText text={card.asked} /></Text></Flex>
    <Flex component="p" m={0} direction={phone ? "column" : "row"} gap={phone ? 0 : 16} align={phone ? "stretch" : "baseline"}><Text span size="xs" c="dimmed" miw={88} flex="none">{PLAN_CARD_WORDS.willDo}</Text><span data-testid="plan-card-will"><VisibleText text={card.willDo} /></span></Flex>
   </Stack>
  </>}
  body={<>
   <Requirements card={card} onShowAll={onFullPlan} />
   {card.notInPlan !== undefined && !fields.some(field => field.id === "left_out_ack") && <div data-testid="plan-card-not-in-plan"><Text component="h3" size="xs" fw={600} mb={4}>{CARD_WORDS_NOT_IN_PLAN}</Text><Gaps lines={card.notInPlan.map(line => <VisibleText text={line} />)} /></div>}
   <PlanFacts card={card} />
   {card.tooBig && <Text inherit component="p" c="dimmed" data-testid="plan-card-too-big">{PLAN_CARD_WORDS.tooBig}</Text>}
   {fullPlan}
  </>}
  side={<>
   {banner}
   {lines.length > 0 && <div data-testid="plan-card-check">
    <Text component="h3" size="xs" fw={600} mb={4}>{blocked ? PLAN_CARD_WORDS.problemsHeading : checkName}{card.planCheck?.ranAt !== undefined && <Text span inherit c="dimmed" fw={400} ml={4} data-testid="plan-card-ran"> ran {agoWords(card.planCheck.ranAt)}</Text>}</Text>
    <MarkList lines={lines} />
   </div>}
   <FactRows rows={[["Cost", cost, "cost"], ["Limit", card.limitUsd === undefined ? undefined : `${planCardUsd(card.limitUsd)} for this task`, "limit"], ["Risk", card.risk.word, "risk"], ["Can approve", card.approval.canApprove === undefined ? undefined : <VisibleText text={card.approval.canApprove} />, "can-approve"]]} />
   {(overriding && anyway !== undefined ? anywayFields : blocked ? [] : fields).map(field => <Question key={field.id} field={field} left={card.notInPlan} answers={answers} onChange={setAnswers} />)}
   {(primary !== undefined || others.length > 0 || anyway !== undefined) && <ActionRow wide>
    {primary !== undefined && <ActionButton wide action={relabelled(primary)} presser={presser} primary onWords={onWords} form={APPROVE.test(primary.id) ? form : undefined} />}
    {others.map(action => REJECT.test(action.id) && action.allowed && !rejecting
     ? <Button key={action.id} variant="quiet" onClick={() => { setRejecting(true); }} data-testid="plan-card-reject-open" aria-expanded={false} style={{ width: "100%" }}>{action.label}</Button>
     : REJECT.test(action.id) && action.allowed
      ? <Stack key={action.id} gap={8}>
       <Textarea wrapperProps={{ "data-testid": "plan-card-field-reject-reason" }} label={<>{REJECT_WORDS.label}<Text span inherit c="dimmed"> (required)</Text></>} rows={2} maxLength={500} value={rejectWhy} autoFocus onChange={event => { setRejectWhy(event.target.value); }} />
       <ActionButton wide action={relabelled(action)} presser={presser} primary={false} onWords={onWords} form={rejectForm} />
       <Button variant="quiet" onClick={() => { setRejecting(false); }} data-testid="plan-card-reject-cancel" style={{ width: "100%" }}>{CARD_WORDS.goBack}</Button>
      </Stack>
      : <ActionButton wide key={action.id} action={relabelled(action)} presser={presser} primary={false} onWords={onWords} />)}
    {anyway !== undefined && (!anyway.allowed || overriding
     ? <><ActionButton wide action={anyway} presser={presser} primary={false} onWords={onWords} form={anywayForm} />{overriding && <Button variant="quiet" onClick={() => { setOverriding(false); }} data-testid="plan-card-approve-anyway-cancel" style={{ width: "100%" }}>{CARD_WORDS.goBack}</Button>}</>
     : <Button variant="quiet" onClick={() => { setOverriding(true); }} data-testid="plan-card-approve-anyway-open" aria-expanded={false} style={{ width: "100%" }}>{anyway.label}</Button>)}
   </ActionRow>}
   {!waiting && <Text component="p" size="xs" c="dimmed" data-testid="plan-card-after">
    {total > listed(card) && <strong>{planCardApprovalCovers(total)} </strong>}
    <VisibleText text={blocked ? PLAN_CARD_WORDS.blockedNextStep : card.nextStep} />
   </Text>}
  </>} />;
}
