// ONE-PLAN 1210 (PLAN.md 7.6 and 7.7): the task page, as one piece, from Code's task view. It answers three questions in order: what to do now (the action box: verdict, one primary action, the proof
// in one line), what was asked and what changed, and is it proven (the Proof tab). Activity comes last. The page computes no status, stage or action of its own (P1); it renders the view.
import { MachineStartNote, useClock } from "./MachineStartNote.js";
import { CodeSessionRedirect } from "../session/stream/CodeSessionRedirect.js";
import { TaskSessionEntryReadRecoveryView } from "../session/TaskSessionEntryReadRecoveryView.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { Anchor, Box, Flex, Stack, Text, Title } from "@mantine/core";
import { DECISION_LABELS, type OneTaskView, type TaskViewAction } from "@agentx/contracts/web";
import { Tabs } from "../../design/Tabs.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";
import { estimatePendingWords, useActionDoor, useEstimatePending, useTaskView } from "../../api/task-view.js";
import { ApiError } from "../../api/errors.js";
import { usePageVisible } from "../session/presence.js";
import { safeExternalUrl } from "../../text/links.js";
import { TaskMessageBox } from "../session/stream/TaskMessages.js";
import { ASK_CHANGES_WORDS, MESSAGE_LABEL, messageEchoWords } from "../session/stream/task-message-words.js";
import { ActionBox, DeepLinkContext, StageTrack, decidesHere, StatusPill, opensBox, type DeepLink, type Presser } from "./parts.js";
import { actionLinkOf, linkProps, tabular, useBelow, useSafeLink } from "./links.js";
import { PlanCardBox } from "./PlanCard.js";
import { DraftReady } from "./DraftReady.js";
import { AnswerBox } from "./AnswerBox.js";
import { WikiTaskUseCard } from "../session/WikiTaskUseCard.js";
import { HeaderTools, SidePanel, offersAsk, type PanelTab } from "./SidePanel.js";
import { usePeopleRead } from "./PeopleTab.js";
import type { AskEntry } from "./AskTab.js";
import { FindingsCard, findingsOf } from "./FindingsCard.js";
import { FeedbackAsk, asksFeedback } from "./FeedbackAsk.js";
import { cardUnavailableOf, planCardOf } from "./plan-card.js";
import { PictureViewer } from "./pictures.js";
import { AskedBlock, ChangePanel, PlanPanel, ProofPanel } from "./panels.js";
import { ActivityPanel } from "./activity.js";
import { agoWords, moneyLine, overrideLine, overridesOf, sourceWords } from "./words.js";

/** Said when this Rovara Code does not serve the task page (Code answered "route not found"): the honest error, never Cloud's earlier page. */
export const NOT_SERVED_WORDS = "Rovara can't show this task's page right now: the server didn't offer it.";
/** The page: at most 1200 px wide, the page's own type and the one text colour. */
/** The address of where the task was asked (a Slack message, an issue), when Code sends one: its contract no longer types it, so it is read as a string or not at all. */
const sourceLinkOf = (source: object): string | undefined => { const said = (source as { link?: unknown }).link; return typeof said === "string" ? said : undefined; };
const page = (phone: boolean) => ({ maw: 1200, mx: "auto", p: phone ? 12 : "16px 16px 32px", c: "var(--rv-text)", ff: "var(--rv-font-ui)", fz: "sm", lh: 1.5 }) as const;
/** A line the person must see (a card that is unavailable, a task that cannot be read): a thin amber frame. */
const notice = { component: "p", inherit: true, role: "alert", p: "8px 12px", bg: "var(--rv-bg-raised)", bd: "1px solid var(--rv-status-needs-you)", bdrs: "md" } as const;
type Tab = "change" | "proof" | "plan" | "activity";
/**
 * The tab a task opens on (mocks 01, 06, 08): the activity while a plan card waits (the card above already holds the plan) and while the task works (nothing to decide, so the activity fills the page); the plan when a plan waits and Code
 * sent no card (not while the machine starts); the proof when the pull request is ready to merge or the task stopped on its proof; else what changed.
 */
export function firstTab(view: OneTaskView): Tab {
 if (planCardOf(view) !== undefined || (view.status === "working" && !decidesHere(view))) return "activity";
 if (view.stage === "plan" && !startingMachine(view)) return "plan";
 // A pull request that waits to be merged shows its proof once, in the card above (the merge card's left part): the Proof tab is one click away, not open under it a second time.
 if (view.status === "stopped" && view.stage === "proof") return "proof";
 return "change";
}

/**
 * The address a press that only opens something goes to. Any action that carries an `href` is a link (add a secret, reconnect GitHub, open the pull request): it opens that address and never posts. An action with no
 * `href` that is "open the pull request" (an older Code) opens the task's own pull request. `undefined`: this press is not a link.
 */
function openOnly(action: TaskViewAction, view: OneTaskView, origin: string): string | undefined {
 if (action.href !== undefined) {
  const href = actionLinkOf(action.href, origin);
  if (href === undefined) throw new ApiError(400, "LINK_NOT_OPENED", "That link can't be opened from here.");
  return href;
 }
 if (action.id !== "pull-request.open") return undefined;
 const pr = view.prs.find(entry => entry.state === "open" || entry.state === "draft") ?? view.prs[0];
 return pr === undefined ? undefined : safeExternalUrl(pr.url);
}

/** Queued with no step started and not waiting in a line (Code's own wait says that): a machine is starting. Code sends no booting phase, so this is the page's one inference, and it only adds a line. */
const IN_LINE = new Set(["QUEUED_CAPACITY", "TASK_LIMIT_REACHED"]);
/** Members a newer Code adds to the view (Code #2061), read tolerantly: absent means this Code does not say. */
const flag = (view: object, key: "firstStepStarted" | "canMessage"): boolean | undefined => { const value = (view as Record<string, unknown>)[key]; return typeof value === "boolean" ? value : undefined; };
/**
 * A machine is starting: Code says no step has started yet (`firstStepStarted: false`) on a task that has not ended. An older Code that does not say: queued, and not waiting in a line
 * (Code's own wait says that), is the one inference, and it only adds a line.
 */
export const startingMachine = (view: Pick<OneTaskView, "status" | "wait">): boolean => {
 const started = flag(view, "firstStepStarted");
 if (started !== undefined) return !started && view.status !== "done" && view.status !== "stopped" && !(view.wait !== undefined && IN_LINE.has(view.wait.code));
 return view.status === "queued" && !(view.wait !== undefined && IN_LINE.has(view.wait.code));
};
/** Whether this reader may message Rovara: Code's `canMessage` when it says, else the earlier rule (working or needs you). */
export const offersMessage = (view: Pick<OneTaskView, "status">): boolean => flag(view, "canMessage") ?? (view.status === "working" || view.status === "needs_you");

/** "updated 5 min ago", read against a clock that moves: a page whose view has not changed still says how long ago that was. */
function UpdatedAgo({ at, now }: { at: string; now: Date | undefined }) {
 const clock = useClock();
 return <time dateTime={at}>updated {agoWords(at, now ?? new Date(clock))}</time>;
}

export function TaskViewPage({ view, sessionId, visible, behind, onRefresh, now, open }: { view: OneTaskView; sessionId: string; visible: boolean; behind: boolean; onRefresh: () => void; now?: Date; /** The address named an action (`?action=<id>&answer=<option>`, Today's answer buttons): its form opens with the answer chosen. */ open?: DeepLink | undefined }) {
 const host = useAppHost(), door = useActionDoor(sessionId), link = useSafeLink(), phone = useBelow(640);
 // A task whose machine is still starting opens on what was asked: no plan of its own has been made yet, so the line is never shown beside an earlier plan.
 const [tab, setTab] = useState<Tab>(() => firstTab(view)), [picture, setPicture] = useState<number>();
 // The side panel (People, Ask): which tab is open, and this visit's questions (kept here so closing the panel does not lose an answer). The header's circles come from the People read, a moment after first paint and only while the page is visible.
 const [panel, setPanel] = useState<PanelTab>(), [askThread, setAskThread] = useState<AskEntry[]>([]), people = usePeopleRead(sessionId, visible), estimatePending = useEstimatePending(sessionId, view);
 const summary = people.data === undefined ? undefined : { names: people.data.people.people.filter(person => person.role !== "denied").map(person => person.name) };
 const openPanel = useCallback((next: PanelTab) => { setPanel(next); }, []), toPeople = useCallback(() => { setPanel("people"); }, []);
 const box = useRef<HTMLDivElement>(null), tabsRef = useRef<HTMLDivElement>(null);
 useEffect(() => { host.setTitle?.(visibleText(view.title) + " · Rovara");return () => host.setTitle?.("Rovara"); }, [host, view.title]);
 const presser: Presser = {
  refuses: action => action.href !== undefined && actionLinkOf(action.href, host.origin) === undefined,
  press: async (action, confirmed, extras) => {
   const href = openOnly(action, view, host.origin);
   if (href !== undefined) { host.openExternal(href);return undefined; }
   const answer = await door(action.id, view.version, crypto.randomUUID(), confirmed === true, extras);
   const next = answer.href === undefined ? undefined : link(answer.href);
   if (next !== undefined) host.openExternal(next);
   return answer;
  },
 };
 // A press that needs the person's own words (answer, a message about a pull request) goes to the message box, the task message's text path. A press with a typed value of its own (request changes on a plan, Reject) never does: it opens a form of its
 // own beside its button (parts.tsx `typedFieldsOf`) and the value is sent with the press. While a card asks for a decision the box is not on the page until a press that writes in it is made; it then opens under the card and takes focus.
 const [asked, setAsked] = useState(false), [echo, setEcho] = useState<string>(), focusBox = useRef(false);
 const toWords = useCallback(() => { focusBox.current = true;setEcho(undefined);setAsked(true);box.current?.querySelector("textarea")?.focus(); }, []);
 const toProof = useCallback(() => { setTab("proof");tabsRef.current?.scrollIntoView({ block: "start" }); }, []);
 const toPlan = useCallback(() => { setTab("plan");tabsRef.current?.scrollIntoView({ block: "start" }); }, []);
 const card = planCardOf(view), unavailable = cardUnavailableOf(view), findings = findingsOf(view);
 const money = moneyLine(view.cost), pending = estimatePending, from = sourceWords(view.source), sourceLink = link(sourceLinkOf(view.source));
 // Only a press that goes to the message box counts here: "Ask for changes" on a plan and Reject are decided by the action itself, with the typed reason in a form of their own (parts.tsx `typedFieldsOf`), so no box opens for them.
 const merging = view.wait?.code === "READY_TO_MERGE";
 const asks = [view.action, ...view.secondary].some(action => action !== undefined && opensBox(action));
 const writes = offersMessage(view) || (asks && flag(view, "canMessage") !== false);
 // The message box: under the card that asks for a decision, and only once "Ask for changes" opened it (mocks 01, 06); with nothing to decide (Working, mock 08) it is at the foot of the page as before.
 // A pull request that is ready to merge takes asks for changes (Code says so: `canMessage`) and nothing is running: Code offers no button that opens the box there, so the box sits under the card beside Merge.
 // A card that does carry such a button keeps the usual pattern (the box opens on the press).
 const askPr = view.prs.find(entry => entry.state === "open" || entry.state === "draft"), askLink = askPr === undefined ? undefined : link(askPr.url);
 // A grown change whose reviews need a person (Code's `REVIEW_FINDINGS` wait with only Close to press), or a pull request whose checks fail and nothing is fixing (`CHECKS_FAILING`: Code's headline says to write what to fix in the message box): the reviews cannot be asked again from here, so asking for changes is how a new version gets new reviews. Code offers no button that opens the box
 // there, so the box sits under the card, as it does beside Merge.
 const growthAsk = view.status === "needs_you" && (view.wait?.code === "REVIEW_FINDINGS" || view.wait?.code === "CHECKS_FAILING") && card === undefined && !asks && askPr !== undefined, pullRequestAsk = merging || growthAsk;
 const decides = card !== undefined || decidesHere(view), showBox = writes && (!decides || asked || (pullRequestAsk && !asks));
 useEffect(() => { if (showBox && focusBox.current) { focusBox.current = false;box.current?.querySelector("textarea")?.focus();box.current?.scrollIntoView?.({ block: "nearest" }); } });
 // An open pull request this person may not ask changes of in the app (Code says so: `canMessage` false): the way to ask is a comment on the pull request, said where the box would be, never nothing.
 const asksOnGitHub = !showBox && card === undefined && askPr !== undefined && flag(view, "canMessage") === false && view.status !== "done" && view.status !== "stopped" && view.status !== "queued";
 const messageBox = <Box ref={box} mt={8} data-testid="task-view-message"><TaskMessageBox sessionId={sessionId} label={card !== undefined || asks || pullRequestAsk ? DECISION_LABELS.requestChanges : MESSAGE_LABEL} pullRequest={pullRequestAsk} onSent={sent => { setAsked(false);setEcho(messageEchoWords(sent));onRefresh(); }} /></Box>;
 // What was done with the last message sent: kept on the page after the box closes (a decision card closes it), so the person is never left without an answer.
 const sentNote = echo !== undefined && <Text size="sm" role="status" data-testid="message-sent">{echo}</Text>;
 return <DeepLinkContext.Provider value={open}><Stack component="article" gap={12} {...page(phone)} data-testid="task-view" aria-labelledby="task-view-title">
  <Flex component="header" direction={phone ? "column" : "row"} align="flex-start" justify="space-between" gap={phone ? 8 : 16}>
   <Box miw={0}>
    <Text component="p" size="xs" c="dimmed"><VisibleText text={view.project.name} /></Text>
    <Title order={1} fz="xl" fw={600} lh={1.3} id="task-view-title" tabIndex={-1} style={{ overflowWrap: "anywhere", letterSpacing: "-.025em" }}><VisibleText text={view.title} /></Title>
   </Box>
   <StatusPill view={view} />
  </Flex>
  <Flex direction={phone ? "column" : "row"} align={phone ? "flex-start" : "center"} justify="space-between" gap={phone ? 4 : 12}>
  <Text component="p" size="xs" c="dimmed">
   Asked by <VisibleText text={view.source.requestedBy.name} />{from !== undefined && <> {sourceLink === undefined ? from : <Anchor href={sourceLink} target="_blank" rel="noopener noreferrer" {...linkProps}>{from}</Anchor>}</>}
   <span aria-hidden="true"> · </span><UpdatedAgo at={view.updatedAt} now={now} />
   {money !== undefined && <><span aria-hidden="true"> · </span><span style={tabular}>{money}</span></>}
   {view.prs.map(pr => { const href = link(pr.url);return <span key={pr.repo + String(pr.number)} data-testid="task-view-pr-link"><span aria-hidden="true"> · </span>{href === undefined ? <>Pull request #{pr.number}</> : <Anchor href={href} target="_blank" rel="noopener noreferrer" {...linkProps}>Pull request #{pr.number} ↗</Anchor>}</span>; })}
   {view.approvedBy !== undefined && <><span aria-hidden="true"> · </span><span data-testid="task-view-approved-by">Approved by <VisibleText text={view.approvedBy.by.name} /></span></>}
   {view.queue !== undefined && <><span aria-hidden="true"> · </span><span data-testid="task-view-queue">{view.queue.words ?? `Queued, number ${String(view.queue.place)} in line`}</span></>}
  </Text>
  <HeaderTools summary={summary} phone={phone} ask={offersAsk(view)} onOpen={openPanel} />
  </Flex>
  {/* L2 (Code #2232): a pending estimate, on its own line beside what was spent, never added to it. */}
  {money !== undefined && pending !== undefined && <Text component="p" size="xs" c="dimmed" style={tabular} data-testid="task-view-estimate-pending">{estimatePendingWords(pending)}</Text>}
  {view.asked.trim() !== view.title.trim() && <AskedBlock text={view.asked} />}
  {overridesOf(view).map((record, index) => <Text inherit key={index} component="p" c="dimmed" data-testid="task-view-override-line" data-kind={record.kind}><VisibleText text={overrideLine(record)} /></Text>)}
  {behind && <Text inherit component="p" c="dimmed" role="status" data-testid="task-view-behind">Showing the last update. <Anchor component="button" type="button" mih={24} {...linkProps} onClick={onRefresh}>Check again</Anchor></Text>}
  {unavailable !== undefined && <Text {...notice} role="status" data-testid="task-view-card-unavailable"><VisibleText text={unavailable} /> <Anchor component="button" type="button" mih={24} {...linkProps} onClick={toPlan}>Read the full plan</Anchor></Text>}
  {card !== undefined ? <PlanCardBox view={view} card={card} presser={presser} onWords={toWords} onFullPlan={toPlan} />
   : findings !== undefined ? <FindingsCard view={view} found={findings} presser={presser} onWords={toWords} onPeople={toPeople} />
   : <ActionBox view={view} presser={presser} onProof={toProof} onWords={toWords} onPicture={setPicture} onPeople={toPeople} asked={decidesHere(view) && asksFeedback(view) ? <FeedbackAsk sessionId={sessionId} version={view.version} /> : undefined} />}
  <DraftReady view={view} sessionId={sessionId} />
  <AnswerBox view={view} />
  {decides && showBox && messageBox}
  {decides && sentNote}
  {asksOnGitHub && <Text inherit component="p" c="dimmed" data-testid="task-view-ask-changes">{ASK_CHANGES_WORDS} {askLink !== undefined && <Anchor href={askLink} target="_blank" rel="noopener noreferrer" {...linkProps}>Open the pull request</Anchor>}</Text>}
  {startingMachine(view) && <MachineStartNote startedAt={view.wait?.since ?? view.updatedAt} {...(now === undefined ? {} : { now: now.getTime() })} />}
  <StageTrack view={view} />
  <Box ref={tabsRef} style={{ scrollMarginTop: 16 }}>
   <Tabs label="Task details" value={tab} onValueChange={value => { setTab(value as Tab); }} items={[
    { value: "change", label: "Change", content: <ChangePanel view={view} sessionId={sessionId} onPicture={setPicture} /> },
    { value: "proof", label: "Proof", content: <ProofPanel sessionId={tab === "proof" && !behind ? sessionId : undefined} view={view} presser={presser} onWords={toWords} onPicture={setPicture} /> },
    { value: "plan", label: "Plan", content: tab === "plan" ? <PlanPanel taskId={view.id} /> : null },
    { value: "activity", label: "Activity", content: tab === "activity" ? <ActivityPanel sessionId={sessionId} visible={visible} version={view.version} repositories={view.prs.map(pr => pr.repo)} /> : null },
   ]} />
  </Box>
  <WikiTaskUseCard project={view.project.id} taskId={view.id} />
  {!decides && showBox && messageBox}
  {!decides && sentNote}
  <SidePanel tab={panel} onTab={setPanel} onClose={() => { setPanel(undefined); }} sessionId={sessionId} view={view} phone={phone} asks={askThread} setAsks={setAskThread} canAsk={offersAsk(view)} />
  {picture !== undefined && <PictureViewer pictures={view.proof.pictures} index={picture} onIndex={setPicture} onClose={() => { setPicture(undefined); }} taskId={view.id} />}
 </Stack></DeepLinkContext.Provider>;
}

/**
 * The task page of a session: Code's task view, and nothing else (W1211 D1: Cloud's earlier task page and its fallback are deleted). While the first read is out the page says it is loading. An address Cloud has no session for may name
 * Code's own session (an old link): it is opened there. A person who may not see the task is told so; a Code that does not serve the view, or a read that keeps failing, is said plainly with Try again.
 */
export function OneTaskPage({ sessionId, open }: { sessionId: string; open?: DeepLink | undefined }) {
 const visible = usePageVisible(), read = useTaskView(sessionId, visible), phone = useBelow(640);
 if (read.state === "missing") return <CodeSessionRedirect id={sessionId} />;
 if (read.state === "refused") return <TaskSessionEntryReadRecoveryView accessLost onRetry={read.retry} />;
 if (read.state === "unreadable") return <Stack component="section" gap={12} {...page(phone)} data-testid="task-view-unreadable"><Text {...notice}>{read.notServed === true ? NOT_SERVED_WORDS : "The task couldn't be read just now."} <Anchor component="button" type="button" mih={24} {...linkProps} onClick={read.retry}>Try again</Anchor></Text></Stack>;
 if (read.state === "loading") return <Stack component="section" gap={12} {...page(phone)} data-testid="task-view-loading" aria-busy="true"><Text inherit component="p" c="dimmed" role="status">Loading the task…</Text></Stack>;
 return <TaskViewPage view={read.view} sessionId={sessionId} visible={visible} behind={read.behind} onRefresh={read.refresh} open={open} />;
}
