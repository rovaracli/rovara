// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 section 3.5, mocks 01 to 05 and 10): the plan card. While a task waits for its requirements, design or plan to be approved, the decision and the thing decided are ONE card in the page's
// normal flow, with no box of its own to scroll: the thing decided on the left (what was asked, what Rovara will do, each requirement beside how it will be proved, what changes and what stays) and a decision column on the right (the plan
// check, the price against the limit, the risk, the inputs the approve door asks for, the buttons). The column starts level with the card's title, so Approve is on the first screen however long the list is; on a phone it sits right after
// "Rovara will" and before the list. The buttons are the view's own actions (Code decides who may press what, P1). The card is Code's (`plan-card.ts`); nothing here computes a requirement, a proof sentence, a risk or a price: sentences are drawn as sent.
import { useState, type ReactNode } from "react";
import { PLAN_CARD_WORDS, planCardApprovalCovers, planCardApproveLabel, planCardCostRow, planCardCountsWith, planCardUsd, type OneTaskView, type TaskViewAction } from "@agentx/contracts/web";
import { Anchor, Box, Flex, Stack, Text } from "@mantine/core";
import { VisibleText } from "../../design/VisibleText.js";
import { Button } from "../../design/Button.js";
import { ActionButton, ActionFor, ActionRow, Banner, DecisionCard, FactRows, Facts, Gaps, Kicker, MarkList, ReqRow, type FormIds, type PressForm, type Presser } from "./parts.js";
import { RULE, linkProps, useBelow } from "./links.js";
import { ALSO_APPROVING_LIMITS, CARD_WORDS, alsoApprovingOf, approvalFieldsOf, OVERRIDE_FIELD_IDS, cardFieldToForm, type PlanCard, type PlanCardRequirement } from "./plan-card.js";
import { checkForm, formFieldsOf, initialAnswers, readFields, type FormAnswers, type FormField } from "./form-spec.js";
import { FormFields } from "./FormFields.js";
import { SANDBOX_NOTE } from "./proof-how.js";
import { agoWords } from "./words.js";

const APPROVE = /(?:^|[._-])approve$/u, APPROVE_ANYWAY = /(?:^|[._-])approve-anyway$/u, REQUEST_CHANGES = /request-changes$/u;
/** Reject and "Ask for changes" need the person's reason (Code refuses either without one): the card asks for it before the button is pressed (the same inline form, `typedFieldsOf`), and says what is missing beside the button. */
const REJECT = /(?:^|[._-])reject$/u;
const formIds = (key: "reject" | "changes"): FormIds => ({ open: key === "reject" ? "plan-card-reject-open" : "task-view-action", form: `plan-card-${key}-form`, field: () => `plan-card-field-${key}-reason`, cancel: `plan-card-${key}-cancel` });
const REJECT_IDS = formIds("reject"), CHANGES_IDS = formIds("changes");
const idsOf = (action: TaskViewAction): FormIds | undefined => (REJECT.test(action.id) ? REJECT_IDS : REQUEST_CHANGES.test(action.id) ? CHANGES_IDS : undefined);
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

/** "Also approving" (Fable J17): what the approval covers besides the plan's own steps, one compact group each (sign-up setup commands, drafted fakes, auto test services, setup changes), so nobody approves commands they were never shown. Nothing when Code sends none. */
/** Code's three moves on the AI behaviour checks the plan carries (`prompt_check.edit`, `.delete`, `.add`, PROMPT-CHECKS-VIEW-CONTRACT-1213): each has its own form (Code's `fields`, drawn by the generic form), and each sits under its group, not in the decision column. */
const PROMPT_CHECK_MOVE = /(?:^|[.:])prompt_check\.(?:edit|delete|add)$/u;
/** How many lines of the AI behaviour checks group the card draws: every input the person approves (Code sends at most 8), never "and N more". */
const PROMPT_CHECK_LINES_SHOWN = 8;
function AlsoApproving({ card, moves, presser, onWords }: { card: PlanCard; moves: readonly TaskViewAction[]; presser: Presser; onWords: () => void }) {
 // Code's moves on the AI behaviour checks stay reachable when the plan has none left (the last input was deleted): the group is then its heading and the moves.
 const sent = alsoApprovingOf(card), groups = moves.length > 0 && !sent.some(group => group.kind === "prompt_checks") ? [...sent, { kind: "prompt_checks", title: "AI behaviour checks", lines: [] as string[] }] : sent;
 if (groups.length === 0) return null;
 return <Stack gap={8} pt={12} style={{ borderTop: RULE }} data-testid="plan-card-also-approving">
  <Text component="h3" size="xs" fw={600}>Also approving</Text>
  {groups.map(group => <div key={`${group.kind}:${group.title}`} data-testid="plan-card-also-group" data-kind={group.kind}>
   <Text inherit fw={600} fz="sm"><VisibleText text={group.title} /></Text>
   {group.lines.length > 0 && (() => { const shown = group.kind === "prompt_checks" ? PROMPT_CHECK_LINES_SHOWN : ALSO_APPROVING_LIMITS.shown;return <Gaps lines={[...group.lines.slice(0, shown).map(line => <VisibleText text={line} />), ...(group.lines.length > shown ? [<Text span inherit c="dimmed" key="more">and {group.lines.length - shown} more in the full plan</Text>] : [])]} />; })()}
   {group.after !== undefined && <Text inherit component="p" c="dimmed" mt={4}><VisibleText text={group.after} /></Text>}
   {group.kind === "prompt_checks" && moves.length > 0 && <Flex gap={8} wrap="wrap" mt={4} data-testid="plan-card-prompt-check-moves">{moves.map(action => <ActionFor key={action.id} action={action} presser={presser} primary={false} onWords={onWords} />)}</Flex>}
  </div>)}
 </Stack>;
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
 * request-changes action "Ask for changes" (which opens the same inline "What should change?" form as Reject and presses the action with that reason; a note in the message box would reach nothing while the plan waits); every other action of the view stays as it is. While the plan check found blocking problems there is no Approve at all (the view should send none; one that
 * comes is not drawn) and "Ask for changes" is the one primary button. When someone else decides (`waiting_on`) there is no approve button and the card says who, in Code's sentence.
 */
export function PlanCardBox({ view, card, presser, onWords, onFullPlan }: { view: OneTaskView; card: PlanCard; presser: Presser; onWords: () => void; onFullPlan: () => void }) {
 const phone = useBelow(640), actions = [view.action, ...view.secondary].filter((action): action is TaskViewAction => action !== undefined);
 const blocked = (card.problems?.length ?? 0) > 0 || card.approval.approveOffered === false, waiting = card.approval.state === "waiting_on";
 const relabelled = (action: TaskViewAction): TaskViewAction => (APPROVE.test(action.id) ? { ...action, label: planCardApproveLabel(card.kind) } : REQUEST_CHANGES.test(action.id) ? { ...action, label: PLAN_CARD_WORDS.askForChanges } : action);
 const approve = blocked || waiting ? undefined : actions.find(action => APPROVE.test(action.id));
 // Code's edit, delete and add ride on the card's `prompt_checks` group (`alsoApproving[].actions`); an older Code that sends them in the view's own action list is still read (the group's own win by id).
 const groupMoves = alsoApprovingOf(card).filter(group => group.kind === "prompt_checks").flatMap(group => group.actions ?? []).filter(action => PROMPT_CHECK_MOVE.test(action.id));
 const checkMoves = [...groupMoves, ...actions.filter(action => PROMPT_CHECK_MOVE.test(action.id) && !groupMoves.some(one => one.id === action.id))], decisions = actions.filter(action => !PROMPT_CHECK_MOVE.test(action.id));
 // Code's own one action (`view.action`) is the primary button when it is a decision this card draws; the ids below only choose among the rest, as before (an Approve is never drawn while the plan check's problems lock it, whatever the view sends).
 const lead = view.action !== undefined && decisions.includes(view.action) && !((blocked || waiting) && APPROVE.test(view.action.id)) ? view.action : undefined;
 const primary = waiting ? undefined : lead ?? approve ?? decisions.find(action => !APPROVE.test(action.id) && REQUEST_CHANGES.test(action.id)) ?? decisions.find(action => !APPROVE.test(action.id));
 const adminWait = waiting ? adminWaitOf(view) : undefined, remind = actions.find(action => REMIND_ADMINS.test(action.id));
 // "Approve anyway" (Code's `plan.approve-anyway`, owner decision 12-11): offered while the plan check's problems lock Approve. It opens its own form (the reason and the tick) and then a danger confirm that lists the problems.
 const anyway = waiting || !blocked ? undefined : actions.find(action => APPROVE_ANYWAY.test(action.id));
 const others = actions.filter(action => action !== primary && !PROMPT_CHECK_MOVE.test(action.id) && !APPROVE.test(action.id) && !APPROVE_ANYWAY.test(action.id) && !(adminWait !== undefined && REMIND_ADMINS.test(action.id)));
 // The inputs of a press are Code's form for that action (`fields` on the approve and approve-anyway actions, the one `InputField` dialect), drawn by the one generic form. A Code that sends none on the action still sends the card's own `approval.fields`: they are read as the same fields.
 const fromCard = (anywayInputs: boolean): FormField[] => {
  const form = readFields(card.approval.form).filter(field => anywayInputs || !OVERRIDE_FIELD_IDS.includes(field.id));
  return form.length > 0 ? form : approvalFieldsOf(card, anywayInputs).map(field => cardFieldToForm(field, card.notInPlan));
 };
 const formFor = (action: TaskViewAction | undefined, anywayInputs: boolean): FormField[] => {
  if (waiting || action === undefined) return [];
  const sent = formFieldsOf(action);
  if (sent.length > 0) return sent;
  // Code's card carries the same inputs in the one dialect (`approval.form`): drawn when the action has none; the older `approval.fields` is read only when neither is sent.
  return fromCard(anywayInputs);
 };
 const fields = waiting ? [] : approve === undefined ? fromCard(false) : formFor(approve, false), anywayFields = formFor(anyway, true);
 const [answers, setAnswers] = useState<FormAnswers>({}), [overriding, setOverriding] = useState(false);
 // Nothing is sent until every required input has an answer; what is missing is said beside the button. A list that starts with options ticked (the plan's chosen checks) keeps them until the person unticks one.
 const formOf = (list: FormField[]): PressForm | undefined => list.length === 0 ? undefined : () => checkForm(list, { ...initialAnswers(list), ...answers });
 const form: PressForm | undefined = approve === undefined ? undefined : formOf(fields), anywayForm = anyway === undefined ? undefined : formOf(anywayFields);
 const total = cardTotal(card), lines = checkLinesOf(card), problemCount = card.problems?.length ?? lines.filter(line => line.mark === "bad").length;
 const noteCount = lines.filter(line => line.mark === "note").length;
 const high = card.risk.word === "High", tone = blocked ? "bad" : waiting ? "neutral" : "attention";
 const kicker = blocked ? "Plan needs changes" : `${card.label}${high ? " · High risk" : ""}`;
 const checkName = card.kind === "design" ? "Design check" : "Plan check";
 // Code counts the check's one-line result from the very lines beside it (`planCheck.verdict`, Code API 1.48), so the header cannot say "no problems" above listed problems: it is printed as sent, never counted here.
 const sentVerdict = card.planCheck?.verdict, verdict = sentVerdict !== undefined && sentVerdict.trim() !== "" ? sentVerdict.trim() : undefined;
 const banner: ReactNode = adminWait !== undefined ? <AdminWaitBox wait={adminWait} remind={remind} presser={presser} onWords={onWords} />
  : waiting ? <Banner tone="neutral" testId="plan-card-banner">{card.approval.waitingOn ?? "Waiting on someone to approve. You can read the plan."}</Banner>
  : blocked ? <Banner tone="bad" testId="plan-card-banner">{checkName}: {problemCount} {problemCount === 1 ? "problem" : "problems"} to fix</Banner>
  : card.kind === "requirements" ? <Banner tone="neutral" testId="plan-card-banner">{total} {total === 1 ? "requirement" : "requirements"} to approve</Banner>
  : verdict !== undefined ? <Banner tone={blocked || problemCount > 0 ? "bad" : high ? "attention" : "ok"} testId="plan-card-banner">{checkName}: {verdict}</Banner>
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
   <AlsoApproving card={card} moves={checkMoves} presser={presser} onWords={onWords} />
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
   {(() => { const shown = overriding && anyway !== undefined ? anywayFields : blocked ? [] : fields;return shown.length === 0 ? null : <FormFields fields={shown} answers={{ ...initialAnswers(shown), ...answers }} onChange={(id, value) => { setAnswers(previous => ({ ...previous, [id]: value })); }} testId={id => `plan-card-field-${id}`} compact />; })()}
   {(primary !== undefined || others.length > 0 || anyway !== undefined) && <ActionRow wide>
    {primary !== undefined && <ActionFor wide action={relabelled(primary)} presser={presser} primary onWords={onWords} form={APPROVE.test(primary.id) ? form : undefined} ids={idsOf(primary)} />}
    {others.map(action => <ActionFor wide key={action.id} action={relabelled(action)} presser={presser} primary={false} onWords={onWords} ids={idsOf(action)} />)}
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
