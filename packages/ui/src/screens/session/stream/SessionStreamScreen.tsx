import { lazy, Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Box, Code, Flex, Group, Paper, ScrollArea, Skeleton as MantineSkeleton, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { MantineDesktopArea } from "../../../design/MantineDesktopArea.js";
import { Link, useLocation, useParams, useSearchParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createSessionLogApi } from "../../../api/session-log.js";
import type { ReadAppNav, SessionActivityItem } from "@agentx/contracts/web";
import { useAppHost } from "../../../host.js";
import { ApiError } from "../../../api/errors.js";
import { useSession, useSessionTimeline } from "../../../api/sessions.js";
import { useDecisions, type ReadDecision } from "../../../api/decisions.js";
import { IDENTITY_STALE_MS, useSessionIdentity } from "../../../api/session-safety.js";
import { steerLookup, type SteerLookup } from "./steer-lines.js";
import { hasPrFeedback } from "../../../api/pr-feedback.js";
import { createRealtimeClient } from "../../../realtime/client.js";
import { createNoticeInvalidator } from "../../../realtime/invalidate.js";
import { CodeSessionRedirect } from "./CodeSessionRedirect.js";
import { Button } from "../../../design/Button.js";
import { DecisionCard } from "../../../design/DecisionCard.js";
import { useDropDecisionFocus, useFocusedDecisionId } from "../../../design/decision-focus.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { VisibleText, visibleText } from "../../../design/VisibleText.js";
import { SafeMarkdown } from "../../../design/SafeMarkdown.js";
import { ConfirmationDialogScope } from "../../../design/ConfirmationDialog.js";
import { stripTerminalEscapes } from "../../../text/terminal.js";
import { useDecisionActions } from "../../home/NeedsYou.js";
import { SessionScreen } from "../SessionScreen.js";
import { SessionHeader, statusWords, type ReadSession } from "../SessionHeader.js";
import { SessionControls } from "../SessionControls.js";
import { LimitLoweredNotice, QueueStoppedNotice, QueuedStartedNotice, QueuedTaskNotice } from "../QueuedTask.js";
import { TaskPageBoundary } from "../task-page-policy.js";
import { TaskSlotsProvider, useTaskChip } from "../task-slots.js";
import { TaskSetupOverlay, useTaskSetup } from "../TaskSetupOverlay.js";
import { TaskSessionEntryReadRecoveryView } from "../TaskSessionEntryReadRecoveryView.js";
import { UnderstandQuestions, openQuestionsOf } from "../UnderstandQuestions.js";
import { MergeSection, hasMergeSection } from "../MergeSection.js";
import { workspaceTask, type ReadTask } from "../workspace-types.js";
import { usePageVisible } from "../presence.js";
import { talkScope } from "../talk-lifecycle.js";
import { clockTime } from "../task-time.js";
import { SLOW_LOAD_MS, useAfter, useAskAgain, useReadsBehind } from "./keep-fresh.js";
import { useSessionActivity } from "../ActivityPanel.js";
import { SessionRail, useRailPanel } from "./SessionRail.js";
import { ApprovalContext } from "./ApprovalContext.js";
import { StreamActivityItem, StreamBehindGroup } from "./StreamActivity.js";
import { groupActivity } from "./meta-groups.js";
import { isHashLine, isQuietActivity, isResultLine, withoutRepeatedTools } from "./behind-scenes.js";
import { StreamCostLine, stillPlanning } from "./StreamCostLine.js";
import { criticOperations, failedSteps, FILE_WORDS, INTERNAL_PATH, retriedFailures, TECHNICAL_DETAIL } from "./critic-text.js";
import { FirstUpdateNote, RestartNote, decidedWhile, type DecidedWhile } from "./WaitingNotes.js";
import { SetupFailedContext, SetupFailureNotice, SetupLine } from "../SetupFailureNotice.js";
import { TaskEndedNotice, limitStopOf, taskEnding } from "../TaskEndedNotice.js";
import { madeChangesProofOrPullRequest } from "./made-anything.js";
import { DetailsToggle, RepoNamesContext, RepoNamesProvider } from "./ToolCallLine.js";
import { activityKey, approvalWords, finishedReviewItems, finishedReviewLines, isBareApproval, isNowAtStage, plainEventText, rovaraWords, shownParts, splitJsonTail, supersededStepLines, withoutPlanFence } from "./rail-words.js";
import "../session.css";
import "../task-page.css";
import { cutAtWord, TITLE_TAB_MAX } from "../../../text/title-words.js";
import "./session-stream.css";

const PrFeedbackCard = lazy(async () => ({ default: (await import("../PrFeedbackCard.js")).PrFeedbackCard }));
const SESSION_ID = /^ses_[0-9a-z]{20}$/u;
/** While the agent works, how often the stream asks for new lines in case a live notice is missed, and how often the session itself is read again. */
export const STREAM_POLL_MS = 4_000;
export const SESSION_POLL_MS = 15_000;
/** The ask for new lines while the live connection is up: a missed notice is then rare, so the page asks less often. */
export const STREAM_LIVE_POLL_MS = 10_000;
/** What waits on a person, whatever the live connection says. */
export const DECISIONS_POLL_MS = 10_000;
const ACTIVE = new Set(["starting", "running", "waiting", "needs_person", "paused"]);
/** The statuses in which the agent itself is at work (the others that are still open wait on a person or are paused). */
const WORKING = new Set(["starting", "running"]);
export { madeChangesProofOrPullRequest };
const ENDED_WORDS: Record<string, string> = { succeeded: "This task finished.", failed: "This task stopped with an error.", cancelled: "This task was stopped.", stopped: "This task was stopped." };
export const WORKING_WORDS = "Rovara is working on it.";

/** The page a session opens on: the live stream. `?view=details` (and a task address with no session) is the full task page. */
export function SessionStreamScreen() {
 const id = useParams().id ?? "", [search] = useSearchParams();
 if (!SESSION_ID.test(id) || search.get("view") === "details") return <SessionScreen />;
 return <MantineDesktopArea><ConfirmationDialogScope key={id}><TaskPageBoundary><TaskSlotsProvider><SessionStream id={id} /></TaskSlotsProvider></TaskPageBoundary></ConfirmationDialogScope></MantineDesktopArea>;
}

/** The full task page of the session on this address (the share address `/s/…` or the app's own `/app/sessions/…`). */
export const detailsHref = (pathname: string) => pathname + "?view=details";

function SessionStream({ id }: { id: string }) {
 const host = useAppHost(), query = useQueryClient(), visible = usePageVisible(), identity = useSessionIdentity(host, true, IDENTITY_STALE_MS), details = detailsHref(useLocation().pathname);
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
 const activity = useSessionActivity(id, visible && ready, connection === "online"), [panel, setPanel] = useRailPanel();
 const { end: followEnd, unseen, jump } = useFollow(timeline.events.length + activity.items.length);
 const wide = useMediaQuery("(min-width: 1180px)", false, { getInitialValueInEffect: false });
 const active = view !== undefined && ACTIVE.has(view.status), online = connection === "online";
 useEffect(() => { if (view?.title === undefined) return;host.setTitle?.(visibleText(cutAtWord(view.title, TITLE_TAB_MAX)) + " · Rovara");return () => host.setTitle?.("Rovara"); }, [host, view?.title]);
 useEffect(() => { if (!ready) return;const invalidator = createNoticeInvalidator(query), realtime = createRealtimeClient(host, { onNotice: notice => invalidator.notice(notice), onStatus: setConnection, onReset: () => invalidator.reset() });realtime.subscribeSession(id);realtime.start();return () => { realtime.stop();invalidator.stop(); }; }, [host, id, query, ready]);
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
 const behind = useReadsBehind(query, [["session", id, "events"], ["decisions"]], visible && active && ready);
 // `?decision=<card>` names a card to look at; once that card is no longer waiting (decided, or gone), the address stops naming it.
 useEffect(() => { if (focusedCard === undefined || !decisions.isSuccess || decisions.isFetching) return;if (!decisions.data.some(entry => entry.card.id === focusedCard && entry.card.status === "pending")) drop(); }, [focusedCard, decisions.isSuccess, decisions.isFetching, decisions.data, drop]);
 const refetchSession = read.refetch, refreshSetup = useCallback(() => { void refetchSession(); }, [refetchSession]);
 const setup = useTaskSetup({ status: (read.data ?? read.retained)?.status, createdAt: (read.data ?? read.retained)?.createdAt, readFailed: read.isError, fetching: read.isFetching, visible, refresh: refreshSetup });
 const setupOverlay = <TaskSetupOverlay state={setup} onRetry={refreshSetup} retrying={read.isFetching} />;

 const slowLoad = useAfter(read.isPending && view === undefined, SLOW_LOAD_MS);
 const refused = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 403);
 if (refused(read.error) || refused(identity.error)) return <TaskSessionEntryReadRecoveryView accessLost onRetry={() => { void identity.refetch();void read.refetch(); }} />;
 if (read.isPending && view === undefined) return <section className="rv-stream" data-testid="session-loading"><h1 tabIndex={-1}>{read.retained?.title === undefined ? "Session" : <VisibleText text={read.retained.title} />}</h1>
  <Text size="sm" c="dimmed" role="status">Loading this session. The task, its steps and what needs you appear in a moment.</Text>
  {slowLoad && <Text size="sm" c="dimmed" role="status" data-testid="session-loading-slow">Still loading. This task is taking longer than usual to read.</Text>}
  <Stack gap="xs" role="progressbar" aria-label="Loading the session"><MantineSkeleton height={18} width="45%" radius="sm" /><MantineSkeleton height={12} width="70%" radius="sm" /><MantineSkeleton height={120} radius="md" /></Stack></section>;
 if (read.error instanceof ApiError && read.error.status === 404) return <CodeSessionRedirect id={id} />;
 if (view === undefined) return <>{setupOverlay}<TaskSessionEntryReadRecoveryView onRetry={() => { void read.refetch(); }} /></>;

 const task = workspaceTask(view), actionsOf = session?.you.actions ?? [], nav = query.getQueryData<ReadAppNav>(["nav"]);
 // What waits on a person comes from the cards (the source of truth), not from the task's status: a task read that is slow or behind must not hide a card that is waiting for this task.
 const card = task === undefined || decisions.isError ? undefined : decisions.data?.find(entry => entry.card.status === "pending" && entry.card.taskId === task.taskId);
 const ending = taskEnding(view.status, task);
 // A task that waits in its person's line (Code 1.21) is "waiting" with a place in line; any other waiting status has none.
 const queued = view.status === "waiting" ? task?.queue : undefined;
 const controls = <Group gap="xs">
  <SessionControls key={id} id={id} agent={view.agent?.name ?? "The agent"} actions={actionsOf} following={view.you.following} where={view.where} status={view.status} queued={queued !== undefined} responsive share={{ orgName: nav?.org.name ?? "your company" }} onChanged={() => query.invalidateQueries({ queryKey: ["session", id] })} />
 </Group>;
 // The agent's own work (its steps, words and tool calls) is the middle of the page; everything else about the task is in the list on the right.
 return <RepoNamesProvider repositories={repositoriesOf(task)}><SetupFailedContext.Provider value={task?.setupFailure !== undefined}><Stack component="section" gap="md" className="rv-stream" data-testid="session-stream" data-panel={panel}>
  {setupOverlay}
  <StreamHeader session={view} controls={controls} />
  <StreamCostLine money={view.money} estimate={task?.runEstimate} planApproved={planApproved(card, task?.workflow)} planning={stillPlanning(task?.workflow)} sessionId={id} quick={task?.workflow?.path === "QUICK"} waiting={queued !== undefined} limitStopped={view.stoppedBy === "limit"} />
  {queued !== undefined && <QueuedTaskNotice sessionId={id} position={queued.position} words={queued.words} aheadOf={queued.aheadOf} canCancel={actionsOf.includes("stop")} mine={view.you.owner} />}
  {task?.queueStopped !== undefined && <QueueStoppedNotice reason={task.queueStopped} project={view.project} title={view.title} />}
  {task?.queuedStart !== undefined && <QueuedStartedNotice mine={view.you.owner} />}
  {task?.limitLoweredWhileQueued?.words !== undefined && <LimitLoweredNotice words={task.limitLoweredWhileQueued.words} />}
  {ending !== undefined && <TaskEndedNotice ending={ending} hasThread={(task as { hasThread?: boolean } | undefined)?.hasThread === true} actions={actionsOf} limit={limitStopOf(view, madeChangesProofOrPullRequest(task))} />}
  {task?.setupFailure !== undefined && <SetupFailureNotice failure={task.setupFailure} />}{task?.setupRecheck !== undefined && <SetupLine line={task.setupRecheck} failure={task.setupFailure} ended={ending !== undefined || task?.status === "CLOSED"} />}
  <Flex direction={wide ? "row-reverse" : "column"} gap="lg" align="stretch">
   <Box w={wide ? (panel === undefined ? 216 : "clamp(340px, 42%, 500px)") : "100%"} miw={0} flex="0 0 auto"
    pos={wide ? "sticky" : undefined} top={wide ? 24 : undefined} style={{ alignSelf: "flex-start" }}>
    <ScrollArea.Autosize mah={wide ? "calc(100dvh - 48px)" : undefined} scrollbars="y" type="auto">
     <SessionRail steers={steers} session={view} task={task} activity={activity} detailsHref={details} open={panel} onOpen={setPanel} />
    </ScrollArea.Autosize>
   </Box>
   <Stack className="rv-stream-main" gap="sm" miw={0} flex={wide ? 1 : undefined}>
    {(session === undefined || behind) && <Text size="sm" c="dimmed" role="status" data-testid="stream-reconnecting">Reconnecting… Showing the last update. <Button variant="quiet" busy={read.isFetching} onClick={() => { void identity.refetch();void read.refetch();void query.invalidateQueries({ queryKey: ["decisions"] });void query.invalidateQueries({ queryKey: ["session", id, "events"] }); }}>Check again</Button></Text>}
    {connection === "reconnecting" && <p className="rv-muted rv-stream-connection" role="status">Reconnecting. Showing the last update.</p>}
    <StreamLog stage={task?.workflow?.stage} session={view} steers={steers} decided={decided} events={timeline.events} activity={activity.state.load === "ready" ? activity.items : []} loading={timeline.loading && timeline.events.length === 0} failed={timeline.error !== null && timeline.events.length === 0} onReload={() => { void timeline.reload().catch(() => undefined); }} />
    <div className="rv-stream-dock" data-testid="session-dock">
     {unseen > 0 && <Button className="rv-stream-jump" onClick={jump}>{unseen === 1 ? "1 new update" : String(unseen) + " new updates"} ↓</Button>}
     <h2 className="rv-visually-hidden">What needs you</h2>
     {(session ?? (card === undefined ? undefined : view)) !== undefined && <PromptDock session={session ?? view} task={task} card={card} detailsHref={details} onDecided={() => { setDecided(decidedWhile(card?.card.createdAt, timeline.events.length + activity.items.length));void query.invalidateQueries({ queryKey: ["session", id] });void query.invalidateQueries({ queryKey: ["decisions"] });void query.invalidateQueries({ queryKey: ["work"] }); }} readFailed={read.failureCount > 0} onCheck={() => { void read.refetch(); }} />}
    </div>
    <div ref={followEnd} className="rv-stream-end" />
   </Stack>
  </Flex>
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

/** The session as it happens: the request, then each line the agent and the system wrote, oldest first. */
function StreamLog({ stage, session, events, activity, loading, failed, onReload, decided, steers }: { /** The stage the task is at now (its workflow), when Code names one. */ stage?: string | undefined; steers?: SteerLookup | undefined; session: ReadSession; events: readonly StreamEvent[]; activity: readonly SessionActivityItem[]; loading: boolean; failed: boolean; onReload: () => void; decided?: DecidedWhile | undefined }) {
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
 const lines: Array<{ at: number; order: number; key: string; node: ReactNode; quiet: boolean; text: string | undefined }> = [
  ...shown.map((event, index) => ({ at: Date.parse(event.at), order: index, key: "t:" + event.eventId, quiet: isHashLine(event.text), text: event.text, node: <TimelineLine key={"t:" + event.eventId} event={event} reviewOver={timelineOver.has(index)} stoppedHere={index === stoppedAt} past={pastStage(event, index)} approvals={approvals} /> })),
  ...groupActivity(once.items, critics, steers, false).flatMap((entry, index) => entry.kind === "meta" ? [] : [{ at: Date.parse(entry.item.at), order: index, key: "a:" + activityKey(entry.item), quiet: isQuietActivity(entry.item, quietContext), text: "text" in entry.item ? entry.item.text : undefined, node: <StreamActivityItem key={"a:" + activityKey(entry.item)} item={entry.item} {...(steers === undefined ? {} : { steers })} critic={critics.has(entry.item.operationId)} retried={retried.has(activityKey(entry.item))} reviewOver={reviewed.has(activityKey(entry.item))} stepFailed={failedOps.has(entry.item.operationId)} times={once.times.get(activityKey(entry.item)) ?? 1} /> }]),
 ].sort((a, b) => (Number.isNaN(a.at) || Number.isNaN(b.at) || a.at === b.at ? 0 : a.at - b.at));
 // "Rovara result: done" is said once in the open; a repeat of it goes behind the scenes with the rest.
 const results = new Set<string>(), plain = lines.map(line => { if (line.text === undefined || !isResultLine(line.text)) return line; const key = line.text.trim().toLowerCase(); if (results.has(key)) return { ...line, quiet: true }; results.add(key);return line; });
 // The agent's prose, its tool calls, its instructions and the hash lines sit behind ONE "Behind the scenes" header for each run of them between two lines in the open: the stage heading and its outcome stay visible.
 const shownLines: ReactNode[] = [];
 let run: typeof plain = [];
 const flush = (): void => { if (run.length === 0) return; shownLines.push(<StreamBehindGroup key={"q:" + run[0]!.key} count={run.length}>{run.map(line => line.node)}</StreamBehindGroup>); run = []; };
 for (const line of plain) { if (line.quiet) run.push(line);else { flush();shownLines.push(line.node); } }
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

/**
 * What the session needs from the person, at the bottom of the page: the agent's questions (as tabs), a decision waiting for them (a plan to approve,
 * review findings, a merge), the pull request's feedback or its merge; otherwise one line on where the task is.
 */
function PromptDock({ session, task, card, detailsHref, onDecided, readFailed, onCheck }: { session: ReadSession; task: ReadTask | undefined; card: ReadDecision | undefined; detailsHref: string; onDecided: () => void; readFailed: boolean; onCheck: () => void }) {
 const actionsFor = useDecisionActions();
 const actions = useMemo(() => {
  if (card === undefined) return undefined;
  const base = actionsFor(card);
  return {
   ...base,
   onApprove: async (...args: Parameters<typeof base.onApprove>) => { const result = await base.onApprove(...args);if (result.kind === "decided") onDecided();return result; },
   onRequestChanges: async (...args: Parameters<typeof base.onRequestChanges>) => { const result = await base.onRequestChanges(...args);if (result.kind === "decided") onDecided();return result; },
   onReject: async (...args: Parameters<typeof base.onReject>) => { const result = await base.onReject(...args);if (result.kind === "decided") onDecided();return result; },
   onChoose: async (...args: Parameters<typeof base.onChoose>) => { await base.onChoose(...args);onDecided(); },
  };
 }, [card, actionsFor, onDecided]);
 if (task !== undefined && openQuestionsOf(task) !== undefined) return <Paper withBorder className="rv-stream-prompt" data-prompt="questions"><UnderstandQuestions session={session} task={task} tabs /></Paper>;
 if (card !== undefined && actions !== undefined) return <Paper withBorder className="rv-stream-prompt" data-prompt="decision"><DecisionCard key={card.card.id} decision={card} actions={actions} context={<ApprovalContext session={session} task={task} decision={card} taskHref={detailsHref} />} /></Paper>;
 if (hasPrFeedback(session)) return <Paper withBorder className="rv-stream-prompt" data-prompt="feedback"><Suspense fallback={null}><PrFeedbackCard sessionId={session.sessionId} session={session} readFailed={readFailed} onCheck={onCheck} /></Suspense></Paper>;
 if (task !== undefined && hasMergeSection(task) && ["WAIT_FOR_MERGE", "MERGED"].includes(task.workflow?.stage ?? "")) return <Paper withBorder className="rv-stream-prompt" data-prompt="merge"><MergeSection sessionId={session.sessionId} task={task} /></Paper>;
 // A stopped task already says so in the notice at the top of the page: the dock does not say it a second time (it keeps the link to what the task made, when it made anything).
 const noticeSaysSo = (session.status === "stopped" || session.status === "cancelled") && taskEnding(session.status, task) !== undefined;
 const ended = noticeSaysSo ? "" : ENDED_WORDS[session.status], made = madeChangesProofOrPullRequest(task);
 if (ended === "" && !made) return null;
 return <div className="rv-stream-status" data-prompt="status" role="status">
  {task?.queueStopped !== undefined ? <p>Nothing was made, so there are no changes, proof or pull request.</p>
   : ended !== undefined ? <p>{ended !== "" && <VisibleText text={ended} />}{made && <>{ended !== "" && " "}<Link to={detailsHref}>See the changes, proof and pull request</Link></>}</p>
   : session.status === "waiting" && task?.queue !== undefined ? <p>Nothing needs you. It starts by itself.</p>
   : WORKING.has(session.status) ? <p>{session.status === "starting" ? "Setting up the workspace. " : ""}Nothing needs you right now.</p>
   : <p><VisibleText text={statusWords(session.status)} />. <Link to={detailsHref}>Open the task's details</Link></p>}
 </div>;
}
