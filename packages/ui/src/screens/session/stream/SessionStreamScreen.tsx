import { cloneElement, isValidElement, useCallback, useContext, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Code, Group, Paper, Skeleton as MantineSkeleton, Stack, Text } from "@mantine/core";
import { MantineDesktopArea } from "../../../design/MantineDesktopArea.js";
import { Navigate, useLocation, useParams, useSearchParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createSessionLogApi } from "../../../api/session-log.js";
import type { ReadAppNav, SessionActivityItem } from "@agentx/contracts/web";
import { useAppHost } from "../../../host.js";
import { ApiError } from "../../../api/errors.js";
import { useSession, useSessionTimeline } from "../../../api/sessions.js";
import { useDecisions, type ReadDecision } from "../../../api/decisions.js";
import { reconcileOneTaskLater, settledInCache, useDecisionReceipt } from "../../../api/decision-settle.js";
import { IDENTITY_STALE_MS, useSessionIdentity } from "../../../api/session-safety.js";
import { steerLookup, type SteerLookup } from "./steer-lines.js";
import { createRealtimeClient } from "../../../realtime/client.js";
import { createNoticeInvalidator } from "../../../realtime/invalidate.js";
import { CodeSessionRedirect } from "./CodeSessionRedirect.js";
import { OneTaskPage } from "../../task-view/TaskViewPage.js";
import { Button } from "../../../design/Button.js";
import { useDropDecisionFocus, useFocusedDecisionId } from "../../../design/decision-focus.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { VisibleText, visibleText } from "../../../design/VisibleText.js";
import { SafeMarkdown } from "../../../design/SafeMarkdown.js";
import { ConfirmationDialogScope } from "../../../design/ConfirmationDialog.js";
import { stripTerminalEscapes } from "../../../text/terminal.js";
import { SessionScreen } from "../SessionScreen.js";
import { SessionHeader, type ReadSession } from "../SessionHeader.js";
import { SessionControls } from "../SessionControls.js";
import { LimitLoweredNotice, QueueStoppedNotice, QueuedStartedNotice, QueuedTaskNotice } from "../QueuedTask.js";
import { TaskPageBoundary } from "../task-page-policy.js";
import { TaskSlotsProvider, useTaskChip } from "../task-slots.js";
import { TaskSetupOverlay, useTaskSetup } from "../TaskSetupOverlay.js";
import { TaskSessionEntryReadRecoveryView } from "../TaskSessionEntryReadRecoveryView.js";
import { workspaceTask, type ReadTask } from "../workspace-types.js";
import { usePageVisible } from "../presence.js";
import { talkScope } from "../talk-lifecycle.js";
import { clockTime } from "../task-time.js";
import { withoutRetryWhilePaused } from "../stop-record.js";
import { BEHIND_FAILED_READS, SLOW_LOAD_MS, useAfter, useAskAgain, useDecisionFollowUp, useFailedReadsInARow, useReadsBehind } from "./keep-fresh.js";
import { useSessionActivity } from "../ActivityPanel.js";
import { NowBar, WORKING, barOffersRetry } from "./NowBar.js";
import { StageNav } from "./StageNav.js";
import { stageOfDetailsHash } from "./stages.js";
import { StreamActivityItem, StreamBehindGroup, StreamRepeatedLine } from "./StreamActivity.js";
import { foldRepeats, ordinal, type RepeatLine, type RepeatMakers } from "./repeat-lines.js";
import { groupActivity } from "./meta-groups.js";
import { isHashLine, isQuietActivity, isResultLine, withoutRepeatedTools } from "./behind-scenes.js";
import { StreamCostLine, stillPlanning } from "./StreamCostLine.js";
import { MessageLine, TaskMessageBox } from "./TaskMessages.js";
import { MESSAGE_READ_ONLY_WORDS, type ShownMessage } from "./task-message-words.js";
import { criticOperations, failedSteps, FILE_WORDS, foldedText, INTERNAL_PATH, retriedFailures, TECHNICAL_DETAIL } from "./critic-text.js";
import { FirstUpdateNote, RestartNote, decidedWhile, type DecidedWhile } from "./WaitingNotes.js";
import { SetupFailedContext, SetupFailureNotice, SetupLine, setupFailedOf } from "../SetupFailureNotice.js";
import { TaskEndedNotice, limitStopOf, taskEnding } from "../TaskEndedNotice.js";
import { ReviewChoices, reviewPanelFacts } from "../ReviewChoices.js";
import { madeChangesProofOrPullRequest } from "./made-anything.js";
import { DetailsToggle, RepoNamesContext, RepoNamesProvider } from "./ToolCallLine.js";
import { activityKey, approvalWords, plainNote, statusWords, stepWords, finishedReviewItems, finishedReviewLines, isBareApproval, isNowAtStage, plainEventText, rovaraWords, shownParts, splitJsonTail, supersededStepLines, withoutPlanFence } from "./rail-words.js";
import "../session.css";
import "../task-page.css";
import { cutAtWord, TITLE_TAB_MAX } from "../../../text/title-words.js";
import "./session-stream.css";

const SESSION_ID = /^ses_[0-9a-z]{20}$/u;
/** While the agent works, how often the stream asks for new lines in case a live notice is missed, and how often the session itself is read again. */
export const STREAM_POLL_MS = 4_000;
/** How often a failed read of the activity is tried again by itself. */
export const TIMELINE_RECOVER_MS = 8_000;
export const SESSION_POLL_MS = 15_000;
/** The ask for new lines while the live connection is up: a missed notice is then rare, so the page asks less often. */
export const STREAM_LIVE_POLL_MS = 10_000;
/** What waits on a person, whatever the live connection says. */
export const DECISIONS_POLL_MS = 10_000;
const ACTIVE = new Set(["starting", "running", "waiting", "needs_person", "paused"]);
export { madeChangesProofOrPullRequest };
/** Whether the task's workflow is still open (not complete) on a task that is not closed or cancelled: whatever the status word of its last run says. */
export const workflowIsOpen = (task: { status?: string | undefined; workflow?: { state?: string | undefined } | undefined } | undefined): boolean =>
 task?.workflow?.state !== undefined && task.workflow.state !== "COMPLETE" && task.status !== "CLOSED" && task.status !== "CANCELLED";
export const WORKING_WORDS = "Rovara is working on it.";

/**
 * The task page of a session: one page, the only task view. `?view=details` (an older link) goes to it with the stage the link named open (`#plan`, `#tests`, `#changes`, ...). `&legacy=1` keeps the old details page for
 * the checks that still drive it until it is removed (milestone 6); nothing links to it. A task address with no session is still the old page.
 */
export function SessionStreamScreen() {
 const id = useParams().id ?? "", [search] = useSearchParams(), location = useLocation();
 if (!SESSION_ID.test(id) || (search.get("view") === "details" && search.get("legacy") === "1")) return <SessionScreen />;
 if (search.get("view") === "details") { const rest = new URLSearchParams(search);rest.delete("view");const stage = stageOfDetailsHash(location.hash);return <Navigate replace to={{ pathname: location.pathname, search: rest.size === 0 ? "" : "?" + rest.toString(), hash: stage === undefined ? "" : "#" + stage }} />; }
 return <MantineDesktopArea><ConfirmationDialogScope key={id}><TaskPageBoundary><TaskSlotsProvider><OneTaskPage sessionId={id} legacy={<SessionStream id={id} />} /></TaskSlotsProvider></TaskPageBoundary></ConfirmationDialogScope></MantineDesktopArea>;
}

/** The task page of the session on this address (the share address `/s/…` or the app's own `/app/sessions/…`): where a link that says "open the task" goes. */
export const taskPageHref = (pathname: string) => pathname;

function SessionStream({ id }: { id: string }) {
 const host = useAppHost(), query = useQueryClient(), visible = usePageVisible(), identity = useSessionIdentity(host, true, IDENTITY_STALE_MS), taskHref = taskPageHref(useLocation().pathname);
 const scope = identity.data === undefined ? undefined : talkScope(identity.data.companyId, identity.data.personId, id);
 const read = useSession(id, true, scope, IDENTITY_STALE_MS), session = read.isError ? undefined : read.data;
 // The last good read stays on screen, for display only, while a refresh of the task or of who you are fails: the full error block is for a page that was never read. `session` (what every control goes by) is empty meanwhile.
 const who = identity.data === undefined ? undefined : identity.data.companyId + "/" + identity.data.personId, [lastGood, setLastGood] = useState<{ who: string | undefined; session: ReadSession }>();
 const gone = (error: unknown) => error instanceof ApiError && [401, 403, 404].includes(error.status);
 // A refusal (or a task that is gone) leaves nothing earlier on the page, not even when the next ask fails some other way (the query cache is already emptied by the same signal).
 if ((gone(read.error) || gone(identity.error)) && lastGood !== undefined) setLastGood(undefined);
 if (session !== undefined && lastGood?.session !== session) setLastGood({ who, session });
 const kept = session !== undefined ? undefined : read.retained ?? (who === undefined || lastGood?.who === who ? lastGood?.session : undefined), view = session ?? kept, ready = view !== undefined;
 const drop = useDropDecisionFocus(), focusedCard = useFocusedDecisionId();
 const timeline = useSessionTimeline(id, ready, undefined, scope), decisions = useDecisions();
 const steers = useMemo(() => steerLookup(timeline.messages, identity.data?.personId), [timeline.messages, identity.data]);
 const [connection, setConnection] = useState("connecting"), [decided, setDecided] = useState<DecidedWhile>();
 // Messages people sent to Rovara (Code lists them on the task read, oldest first); one this page just sent is shown at once, until the read lists it.
 const [justSent, setJustSent] = useState<readonly ShownMessage[]>([]);
 const activity = useSessionActivity(id, visible && ready, connection === "online");
 const { end: followEnd, unseen, jump } = useFollow(timeline.events.length + activity.items.length);
 const taskRead = view === undefined ? undefined : workspaceTask(view);
 // Polling follows the workflow being open, not the status word: a task whose last run failed under a blocked workflow still waits for a person, and what they decide must show up here.
 const active = view !== undefined && (ACTIVE.has(view.status) || workflowIsOpen(taskRead)), online = connection === "online";
 useEffect(() => { if (view?.title === undefined) return;host.setTitle?.(visibleText(cutAtWord(view.title, TITLE_TAB_MAX)) + " · Rovara");return () => host.setTitle?.("Rovara"); }, [host, view?.title]);
 const live = useRef<ReturnType<typeof createRealtimeClient>>(undefined);
 useEffect(() => { if (!ready) return;const invalidator = createNoticeInvalidator(query), realtime = createRealtimeClient(host, { onNotice: notice => invalidator.notice(notice), onStatus: setConnection, onReset: () => invalidator.reset(), onTick: () => invalidator.tick([{ queryKey: ["session", id], exact: true }]) });live.current = realtime;realtime.subscribeSession(id);realtime.start();return () => { live.current = undefined;realtime.stop();invalidator.stop(); }; }, [host, id, query, ready]);
 // A hidden tab's live connection dies without saying so and its retry timers run late: coming back to the page (or the network coming back) tries the connection again at once, so "Reconnecting" does not wait for a reload.
 useEffect(() => { if (visible) live.current?.wake(); }, [visible, ready]);
 useEffect(() => { const wake = () => { live.current?.wake(); }; globalThis.addEventListener?.("online", wake);return () => { globalThis.removeEventListener?.("online", wake); }; }, []);
 // A live notice can be missed (or the live connection can be up and silent): while the agent works and the page is in view, new lines, the task and what waits on a person are asked for again now and then, at paces that do not depend on the live connection except for the quieter ask for lines.
 // An ask joins a read already in flight, unless that read has been stuck for good (see useAskAgain).
 const askAgain = useAskAgain(query);
 useEffect(() => {
  if (!visible || !active) return;
  const lines = setInterval(() => { askAgain({ queryKey: ["session", id, "events"] }); }, online ? STREAM_LIVE_POLL_MS : STREAM_POLL_MS);
  const whole = setInterval(() => { askAgain({ queryKey: ["session", id], exact: true }); }, SESSION_POLL_MS);
  // A card that waits on a person is the one thing the page must never show late, whatever the live connection says (it can drop without saying so).
  const waiting = setInterval(() => { askAgain({ queryKey: ["decisions"] }); }, DECISIONS_POLL_MS);
  return () => { clearInterval(lines);clearInterval(whole);clearInterval(waiting); };
 }, [visible, active, online, id, askAgain]);
 // What the page shows is never silently old: when an ask of lines or of cards failed, or nothing was read for a while, the page says it is reconnecting.
 // A failed read of the activity is tried again by itself every few seconds while the page is in view (a task that has ended is no longer asked for by the polls above), so "couldn't read the agent's activity" never waits for a reload.
 const reloadTimeline = useEffectEvent(() => timeline.reload());
 const timelineFailed = timeline.error !== null;
 useEffect(() => { if (!timelineFailed || !visible || !ready) return;const timer = setInterval(() => { void reloadTimeline().catch(() => undefined); }, TIMELINE_RECOVER_MS);return () => { clearInterval(timer); }; }, [timelineFailed, visible, ready]);
 const behind = useReadsBehind(query, [["session", id, "events"], ["decisions"]], visible && active && ready);
 // The task read itself: one failed read is a blip, two in a row say the page is behind.
 const taskReadFailures = useFailedReadsInARow(query, ["session", id]), identityReadFailures = useFailedReadsInARow(query, ["session-identity"]);
 const sessionReadsFailing = Math.max(taskReadFailures, identityReadFailures) >= BEHIND_FAILED_READS;
 // `?decision=<card>` names a card to look at; once that card is no longer waiting (decided, or gone), the address stops naming it.
 useEffect(() => { if (focusedCard === undefined || !decisions.isSuccess || decisions.isFetching) return;if (!decisions.data.some(entry => entry.card.id === focusedCard && entry.card.status === "pending")) drop(); }, [focusedCard, decisions.isSuccess, decisions.isFetching, decisions.data, drop]);
 const refetchSession = read.refetch, refreshSetup = useCallback(() => { void refetchSession(); }, [refetchSession]);
 const setup = useTaskSetup({ status: (read.data ?? read.retained)?.status, createdAt: (read.data ?? read.retained)?.createdAt, readFailed: read.isError, fetching: read.isFetching, visible, refresh: refreshSetup });
 const setupOverlay = <TaskSetupOverlay state={setup} onRetry={refreshSetup} retrying={read.isFetching} />;

 // The message box (Batch 1204AE, 1205A): only from a live read (never the kept one), only while Rovara builds, only when the task read carries a `messages` array (Code always sends it on a hosted core task, `[]` when there
 // are none; none means an older install: no box, and no request is made to find out) and only when Code says this person may send: `canMessage === true`, Code's own rule for its messages route. The page makes no guess of its own
 // from the person's role: `canMessage` absent or false is no box. Everyone else who sees the task reads the messages and, when Code says no (`false`), is told quietly who can write.
 const readsMessages = session !== undefined && WORKING.has(session.status) && taskRead?.messages !== undefined;
 const codeTakesMessages = readsMessages && taskRead?.canMessage === true, readOnlyMessages = readsMessages && taskRead?.canMessage === false;
 const messages = useMemo(() => { const read = taskRead?.messages ?? [];return [...read, ...justSent.filter(sent => !read.some(known => known.messageId === sent.messageId))]; }, [taskRead?.messages, justSent]);

 // After a decision, ask for the task again until it has changed (at most 30 s), then say what happened.
 const signature = view === undefined ? "" : [view.status, taskRead?.workflow?.stage, taskRead?.workflow?.state, taskRead?.workflow?.revision].join("|");
 // Only the task is asked for: the card was decided, so the cards (a whole list, thousands of reads on Code) are not part of what changes here.
 const askTask = useCallback(() => { askAgain({ queryKey: ["session", id], exact: true }); }, [askAgain, id]);
 const followUp = useDecisionFollowUp(askTask, signature, visible);

 // What this person just decided on the task stays in the card's place (no buttons) while no card waits, so "Approved by you at HH:MM" does not vanish with the card.
 const receipt = useDecisionReceipt(taskRead?.taskId, taskRead !== undefined && !decisions.isError && decisions.data?.some(entry => entry.card.status === "pending" && entry.card.taskId === taskRead.taskId) === true);
 const slowLoad = useAfter(read.isPending && view === undefined, SLOW_LOAD_MS);
 const refused = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 403);
 if (refused(read.error) || refused(identity.error)) return <TaskSessionEntryReadRecoveryView accessLost onRetry={() => { void identity.refetch();void read.refetch(); }} />;
 if (read.isPending && view === undefined) return <section className="rv-stream" data-testid="session-loading"><h1 tabIndex={-1}>{read.retained?.title === undefined ? "Session" : <VisibleText text={read.retained.title} />}</h1>
  <Text size="sm" c="dimmed" role="status">Loading this session. The task, its steps and what needs you appear in a moment.</Text>
  {slowLoad && <Text size="sm" c="dimmed" role="status" data-testid="session-loading-slow">Still loading. This task is taking longer than usual to read.</Text>}
  <Stack gap="xs" role="progressbar" aria-label="Loading the session"><MantineSkeleton height={18} width="45%" radius="sm" /><MantineSkeleton height={12} width="70%" radius="sm" /><MantineSkeleton height={120} radius="md" /></Stack></section>;
 if (read.error instanceof ApiError && read.error.status === 404) return <CodeSessionRedirect id={id} />;
 if (view === undefined) return <>{setupOverlay}<TaskSessionEntryReadRecoveryView onRetry={() => { void read.refetch(); }} /></>;

 const task = taskRead, nav = query.getQueryData<ReadAppNav>(["nav"]);
 // What waits on a person comes from the cards (the source of truth), not from the task's status: a task read that is slow or behind must not hide a card that is waiting for this task.
 const card = task === undefined || decisions.isError ? undefined : decisions.data?.find(entry => entry.card.status === "pending" && entry.card.taskId === task.taskId);
 const ending = taskEnding(view.status, task);
 // A blocked task whose Retry the last good read offered keeps its card and that one Retry while a background re-read is failing (a throttled or briefly down Code): a press then was lost when the card vanished. Only Retry stays (nothing else is
 // offered from the kept read), and the press re-reads the task itself before it sends anything.
 const keptRetry = session === undefined && card === undefined && barOffersRetry(view, task, undefined);
 const barSession = session ?? (card === undefined && !keptRetry ? undefined : view);
 const actionsOf = withoutRetryWhilePaused(session?.you.actions ?? (keptRetry ? ["retry"] : []), task);
 // A task that waits in its person's line (Code 1.21) is "waiting" with a place in line; any other waiting status has none.
 const queued = view.status === "waiting" ? task?.queue : undefined;
 const controls = <Group gap="xs">
  <SessionControls key={id} id={id} agent={view.agent?.name ?? "The agent"} actions={actionsOf} following={view.you.following} where={view.where} status={view.status} queued={queued !== undefined} responsive share={{ orgName: nav?.org.name ?? "your company" }} onChanged={() => query.invalidateQueries({ queryKey: ["session", id] })} />
 </Group>;
 // The page, top to bottom: the header, the Now bar (the one decision, or what Rovara is doing), the stage row, then the story (wide) beside the open stage's panel.
 return <RepoNamesProvider repositories={repositoriesOf(task)}><SetupFailedContext.Provider value={setupFailedOf(task)}><Stack component="section" gap="md" className="rv-stream" data-testid="session-stream">
  {setupOverlay}
  <StreamHeader session={view} controls={controls} />
  <StreamCostLine money={view.money} estimate={task?.runEstimate} planApproved={planApproved(card, task?.workflow)} planning={stillPlanning(task?.workflow)} sessionId={id} quick={task?.workflow?.path === "QUICK"} waiting={queued !== undefined} limitStopped={view.stoppedBy === "limit"} />
  {queued !== undefined && <QueuedTaskNotice sessionId={id} position={queued.position} words={queued.words} reason={task?.queueReason} holders={task?.queueHolders ?? queued.holding} aheadOf={queued.aheadOf} canCancel={actionsOf.includes("stop")} mine={view.you.owner} />}
  {task?.queueStopped !== undefined && <QueueStoppedNotice reason={task.queueStopped} project={view.project} title={view.title} />}
  {task?.queuedStart !== undefined && <QueuedStartedNotice mine={view.you.owner} />}
  {task?.limitLoweredWhileQueued?.words !== undefined && <LimitLoweredNotice words={task.limitLoweredWhileQueued.words} />}
  {ending !== undefined && <TaskEndedNotice ending={ending} hasThread={(task as { hasThread?: boolean } | undefined)?.hasThread === true} actions={actionsOf} limit={limitStopOf(view, madeChangesProofOrPullRequest(task))} mayAnswer={view.you.owner || view.you.coOwner === true} retryInBar={barOffersRetry(barSession, task, card)} onCheck={() => { void read.refetch();void query.invalidateQueries({ queryKey: ["decisions"] }); }} decision={session !== undefined && task !== undefined && reviewPanelFacts(session, task) !== undefined ? <ReviewChoices session={session} task={task} /> : undefined} />}
  {setupFailedOf(task) === true && task?.setupFailure !== undefined && <SetupFailureNotice failure={task.setupFailure} />}{task?.setupRecheck !== undefined && setupFailedOf(task) !== "quiet" && <SetupLine line={task.setupRecheck} failure={task.setupFailure} ended={ending !== undefined || task?.status === "CLOSED"} />}
  <StageNav bar={<NowBar session={barSession} task={task} card={card} receipt={receipt} taskHref={taskHref} reading={decisions.isPending} readFailed={read.failureCount > 0} onCheck={() => { void read.refetch();void query.invalidateQueries({ queryKey: ["decisions"] }); }} onDecided={() => {
    setDecided(decidedWhile(card?.card.createdAt, timeline.events.length + activity.items.length));
    // The answer already settled the one card, the task's status and the counts in the cache (api/decision-settle.ts): this task is read again a moment later to check them, and nothing else is. A card the answer could not settle
    // (a card with tabs: several approvals) keeps the earlier follow-up and reads the cards again.
    if (settledInCache(query, card?.card.id)) reconcileOneTaskLater(query, task?.taskId, id);
    else { followUp.begin();void query.invalidateQueries({ queryKey: ["session", id] });void query.invalidateQueries({ queryKey: ["decisions"] }); }
   }} />} session={view} task={task} card={card} cardsRead={!decisions.isPending} activity={activity} steers={steers} taskHref={taskHref}>
   <Stack className="rv-stream-main" gap="sm" miw={0}>
    {followUp.state === "waiting" && <Text size="sm" c="dimmed" role="status" data-testid="stream-after-decision">Sent. Waiting for Rovara to pick it up…</Text>}
    {followUp.state === "moved" && <Text size="sm" c="dimmed" role="status" data-testid="stream-after-decision">Rovara has your answer and moved on.</Text>}
    {followUp.state === "late" && <Text size="sm" c="dimmed" role="status" data-testid="stream-after-decision">Your answer was sent, but this page hasn't caught up yet. <Button variant="quiet" onClick={() => { followUp.stop();void read.refetch();void query.invalidateQueries({ queryKey: ["decisions"] }); }}>Check again</Button></Text>}
    {!setup.shown && ((session === undefined && sessionReadsFailing) || behind) && <Text size="sm" c="dimmed" role="status" data-testid="stream-reconnecting">Reconnecting… Showing the last update. <Button variant="quiet" busy={read.isFetching} onClick={() => { void identity.refetch();void read.refetch();void query.invalidateQueries({ queryKey: ["decisions"] });void query.invalidateQueries({ queryKey: ["session", id, "events"] }); }}>Check again</Button></Text>}
    {connection === "reconnecting" && <p className="rv-muted rv-stream-connection" role="status">Reconnecting. Showing the last update.</p>}
    <StreamLog stage={task?.workflow?.stage} session={view} steers={steers} messages={messages} viewerId={identity.data?.personId} decided={decided} events={timeline.events} activity={activity.state.load === "ready" ? activity.items : []} loading={timeline.loading && timeline.events.length === 0} failed={timeline.error !== null && timeline.events.length === 0} onReload={() => { void timeline.reload().catch(() => undefined); }} />
    {readOnlyMessages && <Text size="xs" c="dimmed" data-testid="message-read-only">{MESSAGE_READ_ONLY_WORDS}</Text>}
    {codeTakesMessages && <TaskMessageBox sessionId={id} onSent={sent => { if (sent !== undefined) setJustSent(old => [...old, sent]); }} />}
    <div className="rv-stream-foot">{unseen > 0 && <Button className="rv-stream-jump" onClick={jump}>{unseen === 1 ? "1 new update" : String(unseen) + " new updates"} ↓</Button>}</div>
    <div ref={followEnd} className="rv-stream-end" />
   </Stack>
  </StageNav>
 </Stack></SetupFailedContext.Provider></RepoNamesProvider>;
}

/** The page header. It reads the page's chip itself, so a chip a card registers (a pull request waiting on someone else's approval) redraws only the header, never the whole stream and its dock. */
function StreamHeader({ session, controls }: { session: ReadSession; controls: ReactNode }) {
 const chip = useTaskChip();
 return <SessionHeader session={session} onAction={() => undefined} controls={controls} facts={false} {...(chip === "waiting_for_approval" || chip === "waiting_for_merger" ? { chipState: chip } : {})} />;
}

/** The repositories the task names (its pull requests and its changed files). */
export const repositoriesOf = (task: ReadTask | undefined): (string | undefined)[] => [...(task?.pullRequests ?? []).map(pull => pull.repository), ...(task?.changedFiles ?? []).map(file => file.repository)];

/** Whether the task's plan is approved, as far as the page can tell: not while a requirements, design or plan card still waits for the person. */
export function planApproved(card: ReadDecision | undefined, workflow?: { stage?: string | undefined }): boolean {
 // A task that is already building (or past it) has an approved plan, whatever a not-yet-refreshed list of decisions still shows: the limit it works under is then the real one.
 if (workflow?.stage !== undefined && AFTER_APPROVAL.has(workflow.stage)) return true;
 return card === undefined || !["approve_requirements", "approve_design", "approve_plan"].includes(card.card.kind);
}
const AFTER_APPROVAL: ReadonlySet<string> = new Set(["IMPLEMENT", "VERIFY", "REVIEW", "PULL_REQUEST", "WAIT_FOR_MERGE", "MERGED"]);

type StreamEvent = ReturnType<typeof useSessionTimeline>["events"][number];
/** How a line of the stream looks: a tool call, the agent's own words, a progress note, a status change or an error. */
export function lineKind(event: StreamEvent): "tool" | "message" | "progress" | "status" | "error" {
 // A kind this build does not know (the reader keeps it as "unknown") reads as the plain line its type says.
 if (event.codeKind !== undefined && event.codeKind !== "unknown") return event.codeKind;
 return event.type === "status" ? "status" : "progress";
}

/**
 * Follows the newest line while the reader is at the end of the page (the end marker sits under the dock, so the dock never covers the newest line); once
 * they scroll up it stays put and counts the lines that came in, for a jump back down.
 */
function useFollow(count: number) {
 const end = useRef<HTMLDivElement>(null), [atEnd, setAtEnd] = useState(true), [unseen, setUnseen] = useState(0), seen = useRef(count);
 useEffect(() => {
  const target = end.current;
  if (target === null || typeof IntersectionObserver === "undefined") return;
  const observer = new IntersectionObserver(entries => { const visible = entries.some(entry => entry.isIntersecting);setAtEnd(visible);if (visible) setUnseen(0); });
  observer.observe(target);return () => observer.disconnect();
 }, []);
 useLayoutEffect(() => {
  const added = count - seen.current;seen.current = count;
  if (added <= 0) return;
  if (atEnd) end.current?.scrollIntoView?.({ block: "end" });else setUnseen(old => old + added);
 }, [count, atEnd]);
 const jump = () => { end.current?.scrollIntoView?.({ block: "end", behavior: "smooth" });setUnseen(0); };
 return { end, unseen: atEnd ? 0 : unseen, jump };
}

/** One line of the task's own timeline: a status change, a progress note, an error (and, while Code serves no activity, the agent's words and tool calls). */
function TimelineLine({ event, reviewOver = false, stoppedHere = false, past = false, approvals = [] }: { event: StreamEvent; reviewOver?: boolean; /** A "Now at <stage>" line the task has moved on from: it reads "Started ...", not "Now ...". */ past?: boolean; /** The task stopped at this stage line: it reads "Stopped while ...". */ stoppedHere?: boolean; approvals?: ReadonlyArray<{ kind: string; at: string; what?: string; outcome?: string }> }) {
 const kind = lineKind(event), at = clockTime(event.at), clean = stripTerminalEscapes(event.text);
 const time = at === undefined ? null : <time className="rv-stream-time" dateTime={event.at}>{at}</time>;
 // The agent's own words: prose to read, with a plan (its JSON) folded behind "Show the plan as data".
 // A line with a path inside the agent's machine (the plan check's file lookups) is one plain line, its text behind "Technical detail".
 const internal = kind !== "tool" && INTERNAL_PATH.test(clean), repos = useContext(RepoNamesContext);
 const parts = kind === "message" && !internal ? shownParts(clean) : undefined;
 const bare = kind !== "tool" && kind !== "message" && isBareApproval(clean);
 const { summary, details }: { summary: string; details: string | undefined } = bare ? { summary: approvalWords(event.at, approvals), details: undefined } : internal ? { summary: FILE_WORDS, details: withoutPlanFence(clean) } : splitJsonTail(plainEventText(kind === "progress" ? rovaraWords(clean) : clean, reviewOver, stoppedHere, past), kind, repos);
 if (parts !== undefined && parts.length === 0) return null;
 return <li className="rv-stream-line" data-kind={kind}>
  <span className="rv-stream-mark" aria-hidden="true" />
  {parts === undefined ? <p><VisibleText text={summary} />{time !== null && " "}{time}</p>
   : <div>{parts.map((part, index) => part.kind === "prose" ? <div key={index} data-testid="stream-prose" title={at}><SafeMarkdown markdown={part.text} /></div>
    : <DetailsToggle key={index} label={part.label}><Code block><VisibleText text={part.text} /></Code></DetailsToggle>)}</div>}
  {details !== undefined && <DetailsToggle {...(internal ? { label: TECHNICAL_DETAIL } : {})}><Code block><VisibleText text={details} /></Code></DetailsToggle>}
 </li>;
}

/** A line of the stream: what it draws, when it happened, and what the fold of repeats reads (see repeat-lines.ts). */
type StreamLine = RepeatLine & { at: number; order: number; text: string | undefined; node: ReactNode; item?: SessionActivityItem };
/** The line the fold writes: a line said more than once in a stage, as one line with its count (see repeat-lines.ts). */
const REPEAT_LINES: RepeatMakers<StreamLine> = {
 collapsed: lines => ({ ...lines[0]!, iso: lines[lines.length - 1]!.iso, node: <StreamRepeatedLine key={lines[0]!.key} text={lines[0]!.words ?? ""} times={lines.length} occurrences={lines.map(line => ({ at: line.iso, node: line.node }))} /> }),
};

/**
 * The plan check's heading when it ran again, marked with its try: "2nd try", and ", after the plan was re-written" only when the plan stage began again between the two checks (Code's "Now at PLAN" line after a check;
 * Code sends no event of its own for a re-write). Every other heading, and the first plan check, is left as it is.
 */
function planCheckTries(lines: readonly StreamLine[]): Map<string, string> {
 const tries = new Map<string, string>(), check = stepWords("plan_critic");
 let ran = 0, rewritten = false;
 for (const line of lines) {
  if (line.head?.startsWith(check) === true) {
   ran += 1;
   if (ran > 1) tries.set(line.key, ordinal(ran) + " try" + (rewritten ? ", after the plan was re-written" : ""));
   rewritten = false;
  } else if (ran > 0 && line.stageStart === true && line.text?.trim() === "Now at PLAN") rewritten = true;
 }
 return tries;
}

/** The session as it happens: the request, then each line the agent and the system wrote, oldest first. */
function StreamLog({ stage, session, events, activity, loading, failed, onReload, decided, steers, messages, viewerId }: { /** The messages people sent to Rovara, shown in the story where they happened (Batch 1204AE). */ messages: readonly ShownMessage[]; viewerId: string | undefined; /** The stage the task is at now (its workflow), when Code names one. */ stage?: string | undefined; steers?: SteerLookup | undefined; session: ReadSession; events: readonly StreamEvent[]; activity: readonly SessionActivityItem[]; loading: boolean; failed: boolean; onReload: () => void; decided?: DecidedWhile | undefined }) {
 // Once Code serves the agent's activity, its words and tool calls come from there (with their arguments and results); the timeline keeps the task's own status lines. Both run oldest first, by time.
 const host = useAppHost(), logApi = useMemo(() => createSessionLogApi(host), [host]);
 // What a bare "Approved" line approved comes from the task's decisions; without them the line says only that a decision was approved.
 const approvals = useQuery({ queryKey: ["session", session.sessionId, "log"], queryFn: () => logApi.read(session.sessionId), retry: false }).data?.entries ?? [];
 const repos = useContext(RepoNamesContext), critics = criticOperations(activity), failedOps = failedSteps(activity);
 const visible = activity.length === 0 ? events : events.filter(event => { const kind = lineKind(event);return kind !== "tool" && kind !== "message"; });
 // A step line that a later line of the same step has replaced ("waiting to start" above its own "done") is out of date and is left out.
 const outOfDate = supersededStepLines(visible.map(event => (lineKind(event) === "tool" || lineKind(event) === "message" ? "" : event.text))), shown = visible.filter((_, index) => !outOfDate.has(index));
 // A review's "is running" line reads as a finished one once the review is over: the session is no longer working, or something later was recorded.
 const over = !WORKING.has(session.status), retried = retriedFailures(activity), reviewed = finishedReviewItems(activity, over);
 const timelineOver = finishedReviewLines(shown.map(event => ({ text: lineKind(event) === "progress" ? event.text : undefined, milestone: ["progress", "status", "error"].includes(lineKind(event)) })), over);
 // A task that stopped says where: the last "Now at <stage>" line reads "Stopped while understanding the request".
 const stoppedAt = session.status === "stopped" || session.status === "cancelled" ? shown.findLastIndex(event => isNowAtStage(event.text)) : -1;
 // The same tool line twice in a row, or the same "tool isn't available" slip again in a step, is said once (G1204-74, G1204-69).
 const lastNow = shown.findLastIndex(event => isNowAtStage(event.text));
 // A "Now at <stage>" line reads "Now ..." only while it is the last one and the task is still at that stage; an older one, or one the task has moved on from (waiting at plan approval after "Now at UNDERSTAND"), reads "Started ...".
 const pastStage = (event: StreamEvent, index: number): boolean => isNowAtStage(event.text) && index !== stoppedAt && (index !== lastNow || (stage !== undefined && stage !== "" && !event.text.trim().endsWith(" " + stage)));
 const once = withoutRepeatedTools(activity, failedOps, repos), quietContext = { critics, steers, retried, failedOps };
 // One line of the agent's activity, with what the fold of repeats needs to know about it (a person's own steer is never folded, a stage heading says which stage it is, an open line Rovara wrote says what it reads).
 const activityLine = (item: SessionActivityItem, index: number): StreamLine => {
  const critic = critics.has(item.operationId), quiet = isQuietActivity(item, quietContext), folded = foldedText(item, critic);
  const person = item.kind === "message" && item.role === "user" && steers?.(item.text) !== undefined;
  const words = quiet || person ? undefined : item.kind === "note" ? (folded?.summary ?? plainNote(item.text, reviewed.has(activityKey(item)))) : item.kind === "message" && item.role === "assistant" ? folded?.summary : undefined;
  return { at: Date.parse(item.at), iso: item.at, order: index, key: "a:" + activityKey(item), quiet, barrier: person, text: "text" in item ? item.text : undefined, item, words, ...(item.kind === "step" ? { head: stepWords(item.label) + (item.status === undefined ? "" : " · " + statusWords(item.status)) } : {}),
   node: <StreamActivityItem key={"a:" + activityKey(item)} item={item} {...(steers === undefined ? {} : { steers })} critic={critic} retried={retried.has(activityKey(item))} reviewOver={reviewed.has(activityKey(item))} stepFailed={failedOps.has(item.operationId)} times={once.times.get(activityKey(item)) ?? 1} /> };
 };
 const lines: StreamLine[] = [
  ...shown.map((event, index) => ({ at: Date.parse(event.at), iso: event.at, order: index, key: "t:" + event.eventId, quiet: isHashLine(event.text), barrier: true, stageStart: isNowAtStage(event.text), text: event.text, node: <TimelineLine key={"t:" + event.eventId} event={event} reviewOver={timelineOver.has(index)} stoppedHere={index === stoppedAt} past={pastStage(event, index)} approvals={approvals} /> })),
  ...messages.map((message, index) => ({ at: Date.parse(message.at), iso: message.at, order: index, key: "m:" + message.messageId, quiet: false, barrier: true, text: undefined, node: <MessageLine key={"m:" + message.messageId} message={message} viewerId={viewerId} /> })),
  ...groupActivity(once.items, critics, steers, false).flatMap((entry, index) => entry.kind === "meta" ? [] : [activityLine(entry.item, index)]),
 ].sort((a, b) => (Number.isNaN(a.at) || Number.isNaN(b.at) || a.at === b.at ? 0 : a.at - b.at));
 // "Rovara result: done" is said once in the open; a repeat of it goes behind the scenes with the rest.
 const results = new Set<string>(), plain = lines.map(line => { if (line.text === undefined || !isResultLine(line.text)) return line; const key = line.text.trim().toLowerCase(); if (results.has(key)) return { ...line, quiet: true }; results.add(key);return line; });
 // The agent's prose, its tool calls, its instructions and the hash lines sit behind ONE "Behind the scenes" header for each run of them between two lines in the open: the stage heading and its outcome stay visible.
 const shownLines: ReactNode[] = [];
 let run: typeof plain = [];
 const flush = (): void => { if (run.length === 0) return; shownLines.push(<StreamBehindGroup key={"q:" + run[0]!.key} count={run.length}>{run.map(line => line.node)}</StreamBehindGroup>); run = []; };
 const tries = planCheckTries(plain);
 for (const line of foldRepeats(plain.map(line => { const label = tries.get(line.key); return label === undefined || !isValidElement<{ tries?: string }>(line.node) ? line : { ...line, node: cloneElement(line.node, { tries: label }) }; }), REPEAT_LINES)) { if (line.quiet) run.push(line);else { flush();shownLines.push(line.node); } }
 flush();
 return <Paper component="section" withBorder className="rv-stream-body" aria-labelledby="rv-stream-activity-heading">
  <h2 id="rv-stream-activity-heading" className="rv-stream-activity-heading">Activity</h2>
  <div role="log" aria-label="What the agent is doing" data-testid="session-stream-log"><ol className="rv-stream-log">
   <li className="rv-stream-line" data-kind="request"><span className="rv-visually-hidden">{session.you.owner ? "You asked: " : visibleText(session.owner.name) + " asked: "}</span><p><VisibleText text={session.title} /></p></li>
   {shownLines}
  </ol></div>
  {loading && <Skeleton label="Loading the agent's activity" />}
  {failed && <p role="alert" className="rv-stream-note">Rovara couldn't read the agent's activity. <Button variant="quiet" onClick={onReload}>Try again</Button></p>}
  {!loading && !failed && events.length === 0 && activity.length === 0 && WORKING.has(session.status) && <FirstUpdateNote startedAt={session.createdAt} />}
  {WORKING.has(session.status) && <RestartNote decided={decided} lines={events.length + activity.length} />}
  {WORKING.has(session.status) && events.length + activity.length > 0 && <p className="rv-stream-working" aria-hidden="true"><span className="rv-stream-pulse" />{session.step === undefined ? WORKING_WORDS : <VisibleText text={session.step} />}</p>}
 </Paper>;
}
