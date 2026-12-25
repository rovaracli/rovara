import { ActionIcon, Anchor, Box, Group, VisuallyHidden } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Search } from "lucide-react";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { QueueActions } from "./QueueActions.js";
import { WorkSearchField } from "./WorkSearchField.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router";
import { useDecisions } from "../../api/decisions-read.js";
import { ApiError, NOT_AVAILABLE_YET } from "../../api/errors.js";
import { involvedRows, useInvolvedTasks, useOrgSpend, useWorkMoreTasks, useWorkTasks, waitsInLine, workRows, type WorkRow } from "../../api/work-read.js";
import { STATUS_LABEL } from "@agentx/contracts/web";
import { useAppHost } from "../../host.js";
import { paths } from "../../paths.js";
import { BudgetBanner } from "../../design/BudgetBanner.js";
import { Button } from "../../design/Button.js";
import { PageHeader } from "../../design/PageHeader.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import { lessonsOff, notServed, useLessonInbox } from "../../api/learned-read.js";
import { servedReadState } from "../../api/served-read.js";
import { StaleReads } from "./StaleReads.js";
import { AgentsRow } from "./AgentsRow.js";
import { LessonBatchCard } from "./LessonBatchCard.js";
import { WorkPreviewList, batchId } from "./WorkPreviewList.js";
import { BackButton, ErrorBlock, readFailureTodo, readFailureWords, QueueEmpty, QueueLayout, QueuePeek, QueueTabs, QuietNote, updatedWords, useNow } from "./queue-preview.js";
import "./work.css";
import "./work-preview.css";

// The filters are Code's six status words (`STATUS_LABEL`, the one vocabulary of every list, tile, Slack and Linear), beside "All". The keys `running`, `waiting` and `finished` are kept for older links; "Queued" is the tasks that wait for a place in line.
const FILTERS = [["all", "All"], ["running", STATUS_LABEL.working], ["waiting", STATUS_LABEL.queued], ["needs-you", STATUS_LABEL.needs_you], ["waiting-on", STATUS_LABEL.waiting], ["finished", STATUS_LABEL.done], ["stopped", STATUS_LABEL.stopped]] as const;
/** The status word a row stands under: the task view's own when Code sent one, else the list group's (an older Code). */
const GROUP_STATUS = { you: "needs_you", run: "working", others: "waiting", stopped: "stopped", done: "done" } as const;
const statusOf = (row: WorkRow): string | undefined => row.task.view?.status ?? (row.group === "involved" ? undefined : GROUP_STATUS[row.group]);
// A task whose machine is starting counts under Running, labelled "Starting" (owner decision 2026-12-11, G1203-62): it is never in no tab. One that waits in a line is under "Waiting to start" alone.
const isStarting = (row: WorkRow) => row.group === "run" && row.task.detailUnread !== true && row.task.status === "STARTING" && !waitsInLine(row.task);
const isRunning = (row: WorkRow) => isStarting(row) || (row.group === "run" && row.task.detailUnread !== true && row.task.status !== "STARTING" && (row.task.workflow?.state === "RUNNING" || row.task.status === "RUNNING"));
// "Waiting to start": the tasks Code says wait for a place in line (its queue block), whatever their status; an older Code that sends no block says it through a STARTING task's queue line.
const isWaiting = (row: WorkRow) => waitsInLine(row.task);
const inFilter = (filter: string, row: WorkRow) => (filter === "running" ? isRunning(row) : filter === "waiting" ? isWaiting(row) : filter === "needs-you" ? statusOf(row) === "needs_you" : filter === "waiting-on" ? statusOf(row) === "waiting" : filter === "stopped" ? statusOf(row) === "stopped" : filter === "finished" ? row.group === "done" : true);

const LOADING_WORDS = "Loading your tasks.", LOADED_WORDS = "Your tasks have loaded.";
/** A tab's count. While Code has more tasks than are loaded no count is the total: "33 or more" says so in words ("33+" read oddly, and "0+" said nothing), and a tab with none loaded shows no number (G1204-97). */
export const tabCount = (loaded: number, more: boolean): string | undefined => !more ? String(loaded) : loaded === 0 ? undefined : `${String(loaded)} or more`;

/**
 * Work (boards 2c and 2f): every task in one table. A task row opens the task page (the Tasks peek is deleted, owner 12-13); a saved `?task=<id>` link opens that page too. A project's lesson batch is the one row that still
 * opens a short peek beside the table (its selection is in the address as `?task=lessons:<project>`). Loading, could-not-load and empty are said in the list; a route Code
 * does not serve yet says so there, never a spinner. The peek and inline questions reuse the live handlers; retained facts never grant write authority.
 */
export function WorkPreviewScreen() { return <MantineDesktopArea><QueueActions><WorkPreviewContent /></QueueActions></MantineDesktopArea>; }
function WorkPreviewContent() {
 const host = useAppHost(), navigate = useNavigate(), [params, setParams] = useSearchParams(), tasks = useWorkTasks(), involved = useInvolvedTasks(), decisions = useDecisions(), inbox = useLessonInbox(), spend = useOrgSpend(host.kind === "web" && host.features.admin), now = useNow();
 const keptTasks = servedReadState(tasks), keptDecisions = servedReadState(decisions), keptInvolved = servedReadState(involved), keptLessons = servedReadState(inbox), keptSpend = servedReadState(spend);
 const query = useQueryClient();
 const [searching, setSearching] = useState(false);
 const narrow = useMediaQuery("(max-width: 639px)", false, { getInitialValueInEffect: false });
 // The ages and the "waiting over a day" rule are worked out against the clock each time the list or the cards are read again.
 const tasksFresh = tasks.isSuccess && tasks.failureCount === 0, decisionsFresh = decisions.isSuccess && decisions.failureCount === 0;
 // "Show more": the first page plus the pages asked for. While Code has more than is loaded, no count claims to be the total.
 const more = useWorkMoreTasks(keptTasks.data), loadedTasks = more.tasks, hasMore = more.hasMore && tasksFresh;
 const own = useMemo(() => (loadedTasks === undefined || decisions.isPending ? [] : workRows(loadedTasks, keptDecisions.data ?? [], new Date())), [loadedTasks, keptDecisions.data, decisions.isPending]);
 // The tasks the person was added to (web task channel K4): they never wait the page, and a task already in the person's own list is not shown twice.
 const added = useMemo(() => { const mine = new Set((loadedTasks ?? []).map(task => task.taskId));return keptInvolved.data === undefined || keptTasks.data === undefined ? [] : involvedRows(keptInvolved.data.filter(task => !mine.has(task.taskId)), new Date()); }, [keptInvolved.data, keptTasks.data, loadedTasks]);
 const rows = useMemo(() => [...own, ...added], [own, added]);
 // The lesson batches (DEC 231b): one row per project. Lessons that are off, or a Code without the lessons API, add no row; any other failure says so quietly.
 const batches = useMemo(() => (keptLessons.data?.state === "on" ? keptLessons.data.batches : []), [keptLessons.data]);
 const wanted = params.get("task"), selectedBatch = batches.find(batch => batchId(batch.project) === wanted);
 const filter = params.get("filter") ?? "all", search = params.get("q") ?? "";
 const matches = (title: string, project: string) => (title + " " + project).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
 const visible = rows.filter(row => inFilter(filter, row) && matches(row.title, row.project)).sort((a, b) => (filter === "waiting" ? (a.task.queuePosition ?? 0) - (b.task.queuePosition ?? 0) : 0));
 const visibleBatches = filter === "running" || filter === "waiting" || filter === "finished" ? [] : batches.filter(batch => matches("Review lessons", batch.project));
 const wantedRow = selectedBatch !== undefined || wanted === null ? undefined : rows.find(row => row.id === wanted);
 const shownBatch = selectedBatch ?? (visible.length === 0 && !tasks.isPending && wanted === null ? visibleBatches[0] : undefined);
 const inboxFailed = inbox.isError && !lessonsOff(inbox.error) && !notServed(inbox.error);
 const restore = useRef<string | null>(null), heading = useRef<HTMLDivElement>(null);
 // The page is a lazy chunk: its heading takes focus when it arrives (unless a task is already open), so a keyboard or screen-reader user starts at the top of the page.
 useEffect(() => { if (wanted === null) heading.current?.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(() => { if (wanted === null && restore.current !== null) { const button = [...document.querySelectorAll<HTMLButtonElement>("button[data-task-id], button[data-batch]")].find(element => element.dataset.taskId === restore.current || "lessons:" + element.dataset.batch === restore.current);(button?.closest("tr") ?? button ?? heading.current)?.focus();restore.current = null; } }, [wanted]);
 function back() { restore.current = wanted;const next = new URLSearchParams(params);next.delete("task");setParams(next, { replace: true }); }
 function updateFilter(key: string, value: string) { const next = new URLSearchParams(params);if (value === "") next.delete(key);else next.set(key, value);setParams(next, { replace: true }); }
 // A task started in Cloud opens by its session's address (the one people share); any other by its task id.
 const fullPage = (row: { id: string; task: { sessionId: string | undefined } }) => paths.session(row.task.sessionId ?? row.id);
 const select = (id: string) => { const next = new URLSearchParams(params);next.set("task", id);setParams(next, { replace: true }); };
 const open = (id: string) => { const row = rows.find(entry => entry.id === id);if (row !== undefined) void navigate(fullPage(row)); };
 // A saved `?task=<id>` link (the peek's address) opens the task page itself.
 useEffect(() => { if (wantedRow !== undefined) void navigate(fullPage(wantedRow), { replace: true }); }, [wantedRow]); // eslint-disable-line react-hooks/exhaustive-deps
 const error = tasks.isError ? tasks.error : undefined, isAdmin = host.kind === "web" && host.features.admin;
 const routeUnavailable = error instanceof ApiError && error.status === 501 && error.code === "NOT_ON_CODE_YET" && error.message === NOT_AVAILABLE_YET;
 // A count is shown only from a current read; a failed or loading list has none.
 const counted = tasksFresh && decisionsFresh && inbox.isSuccess && inbox.failureCount === 0;
 const tabs = FILTERS.map(([key, label]) => ({ key, label, count: counted ? tabCount(rows.filter(row => inFilter(key, row)).length + (key === "all" || key === "needs-you" ? batches.length : 0), hasMore) : undefined }));
 const updated = tasksFresh && tasks.dataUpdatedAt > 0 ? updatedWords(new Date(tasks.dataUpdatedAt).toISOString(), now) : "";
 const shown = visible.length + visibleBatches.length, all = rows.length + batches.length, startingCount = rows.filter(isStarting).length, emptyWaiting = filter === "waiting" && search === "";
 const summary = [counted ? (hasMore ? (shown === all ? `Showing ${String(all)} ${all === 1 ? "task" : "tasks"}, more available` : `${String(shown)} of ${String(all)} loaded tasks shown, more available`) : shown === all ? `${String(all)} ${all === 1 ? "task" : "tasks"} shown` : `${String(shown)} of ${String(all)} tasks shown`) : "", updated].filter(part => part !== "").join(" · ");
 // The list draws only when both reads are in (a row's words and order can change once the decisions arrive, so it is not drawn without them). 12-25: a screen reader hears that it is loading, and when it is done; a failed read says so in its own alert.
 const loading = tasks.isPending || (decisions.isPending && !tasks.isError), said = loading ? LOADING_WORDS : tasks.isError ? "" : LOADED_WORDS;
 const listBody = loading ? <Skeleton label="Loading your work" />
  : error !== undefined && keptTasks.data === undefined ? <ErrorBlock live="alert" testId="load-error" title={error instanceof ApiError && error.status === 501 ? "Work isn't available yet." : "Rovara couldn't load your tasks."} onRetry={() => { void tasks.refetch(); }} refCode="WORK-LIST-UNREAD" todo={readFailureTodo(error)}><VisibleText text={routeUnavailable ? "The Work page is not available on this installation. This does not stop existing tasks. Contact your Rovara administrator." : readFailureWords(error, "The work list could not be refreshed. This read failure does not stop the tasks.")} /></ErrorBlock>
  : rows.length === 0 && batches.length === 0 ? <QueueEmpty testId="work-empty" title="No work yet">Start a task from a project and it shows up here.</QueueEmpty>
  : visible.length === 0 && visibleBatches.length === 0 ? <section className="rv-qp-empty" role="status" data-testid={emptyWaiting ? "work-empty-tab" : undefined}>{emptyWaiting
    ? <><h2>Nothing is queued.</h2>{startingCount > 0 && <p>{startingCount === 1 ? "1 task is" : `${String(startingCount)} tasks are`} starting right now. <Anchor component="button" type="button" fz="inherit" onClick={() => { updateFilter("filter", "running"); }}>See {startingCount === 1 ? "it" : "them"} in {STATUS_LABEL.working}</Anchor></p>}</>
    : <><h2>No tasks match this filter</h2><p>Clear the filter to see every task shown.</p><Button onClick={() => { const next = new URLSearchParams(params);next.delete("filter");next.delete("q");setParams(next, { replace: true }); }}>Clear filters</Button></>}</section>
  : <WorkPreviewList rows={visible} now={now} selectedId={tasksFresh && shownBatch !== undefined ? batchId(shownBatch.project) : undefined} onSelect={select} onOpen={open} lessonBatches={visibleBatches} current={tasksFresh} />;
 const peek = keptTasks.data !== undefined && shownBatch !== undefined ? <QueuePeek key={"lessons:" + shownBatch.project} label="Selected lessons" backLabel="Back to Work" onBack={back} project={shownBatch.project} updated="" title="Review lessons" status={null}><fieldset disabled={!inbox.isSuccess || inbox.failureCount > 0} className="rv-qp-action-fields"><LessonBatchCard batch={shownBatch} frozen={!inbox.isSuccess || inbox.failureCount > 0} onDone={() => { back();void query.invalidateQueries({ queryKey: ["learned", "inbox"] }); }} /></fieldset></QueuePeek>
  : wanted !== null && wantedRow === undefined && tasksFresh && !involved.isPending ? <section className="rv-qp-peek rv-qp-peek-plain" aria-label="Selected task"><BackButton label="Back to Work" onClick={back} /><p role="status" data-testid="work-selection-unavailable">Rovara can't tell yet which task this link refers to. Choose a task from the current list.</p></section> : null;
 const searchExpanded = searching || search !== "";
 const searchField = <WorkSearchField value={search} narrow={narrow} labelProps={{ className: "rv-visually-hidden" }} onCommit={value => updateFilter("q", value)} />;
 const headingContent = <div ref={heading} tabIndex={-1} className="rv-qp-heading">
  <Group justify="space-between" align="flex-start" wrap="nowrap">
   <Box miw={0} flex={1}><PageHeader title="Tasks" {...(summary !== "" ? { description: summary + "." } : {})} /></Box>
   {narrow ? <ActionIcon variant="subtle" size={42} aria-label="Show search" aria-expanded={searchExpanded}
    onClick={() => setSearching(open => !open)}><Search size={19} aria-hidden="true" /></ActionIcon> : searchField}
  </Group>
  {narrow && searchExpanded && searchField}
 </div>;
 return <QueueLayout page="work" heading={headingContent} preview={peek} widePreview={shownBatch !== undefined} detailOpen={wanted !== null && !tasks.isError}>
  <section aria-label="Work list" aria-busy={loading}>
   <VisuallyHidden role="status" aria-live="polite" data-testid="work-loading-live">{said}</VisuallyHidden>
   {(decisions.isError || involved.isError || inboxFailed || (inbox.isSuccess && inbox.data.unavailable.length > 0)) && !tasks.isPending && <div className="rv-qp-notes">
    {decisions.isError && !tasks.isError && <ErrorBlock testId="decisions-unavailable" title="Rovara couldn't read your decisions." retryLabel="Reload decisions" onRetry={() => { void decisions.refetch(); }} refCode="WORK-DECISIONS-UNREAD" todo={readFailureTodo(decisions.error)}><VisibleText text={readFailureWords(decisions.error, "Decisions couldn't be loaded.")} /> This is not a confirmed empty queue.</ErrorBlock>}
    {involved.isError && <QuietNote testId="involved-unavailable" actionLabel="Load shared tasks again" onAction={() => { void involved.refetch(); }}>Tasks you're involved in couldn't be loaded. The rest of the list is incomplete.</QuietNote>}
    {inboxFailed && <QuietNote testId="lessons-unavailable" actionLabel="Reload lessons" onAction={() => { void inbox.refetch(); }}>Lessons needing your review could not be loaded. This does not mean there are none.</QuietNote>}
    {!inboxFailed && inbox.isSuccess && inbox.data.unavailable.length > 0 && <QuietNote testId="lessons-unavailable">Lessons to review couldn't be loaded for <VisibleText text={inbox.data.unavailable.join(", ")} />.</QuietNote>}
   </div>}
   {keptSpend.data !== undefined && <div className="rv-qp-banner"><BudgetBanner remainingUsd={keptSpend.data} canRaise={isAdmin} /></div>}
   <QueueTabs label="Filter work" value={FILTERS.some(([key]) => key === filter) ? filter : "all"} items={tabs} onSelect={key => updateFilter("filter", key)} />
   <AgentsRow />
   <StaleReads reads={[keptTasks, keptDecisions, keptInvolved, keptLessons, keptSpend]} />
   {listBody}
   {hasMore && <Box mt="sm" data-testid="work-more"><Button busy={more.loading} onClick={() => { void more.loadMore(); }}>Show more</Button></Box>}
   {more.failed && <QuietNote testId="work-more-unavailable" actionLabel="Try again" onAction={() => { void more.loadMore(); }}>More tasks couldn't be loaded. The list shows only what has loaded so far.</QuietNote>}
   {tasksFresh && visible.length > 0 && <p className="rv-qp-hint"><kbd>J</kbd> <kbd>K</kbd> move · <kbd>Enter</kbd> / <kbd>O</kbd> open</p>}
  </section>
 </QueueLayout>;
}
