import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Box, Text } from "@mantine/core";
import { nextWords } from "../../text/task-words.js";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useQueries, useQuery } from "@tanstack/react-query";
import { AppNavReaderSchema } from "@agentx/contracts/web";
import { createReadClient } from "../../api/read-client.js";
import { useDecisions } from "../../api/decisions-read.js";
import { lessonsOff, notServed, useLessonInbox } from "../../api/learned-read.js";
import { setupChecklistKey, useSetupChecklistReads } from "../../api/setup-checklist-read.js";
import { checklistProgress } from "../../api/setup-checklist.js";
import { useWorkTasks, workRows, type WorkRow } from "../../api/work-read.js";
import { useHome, type ReadHomeCard } from "../../api/home.js";
import { needsYouOf } from "../../api/needs-you.js";
import { hideActionsOf, hideTargetOf, sameTask, useHiddenInbox, useHideActions, whenWords, type HideRef, type InboxNotice } from "../../api/inbox-hide.js";
import { INBOX_HIDE_NOT_AVAILABLE_TEXT } from "@agentx/contracts/web";
import { Toast } from "../../design/Toast.js";
import { HiddenTab } from "./HiddenTab.js";
import { HideControls } from "./HideControls.js";
import { plainEngineText } from "../../text/engine-words.js";
import { rovaraWords } from "../../text/rovara-words.js";
import { servedReadState } from "../../api/served-read.js";
import { useAppHost } from "../../host.js";
import { paths } from "../../paths.js";
import { safeAppPath } from "../../text/links.js";
import { DataTable, type Column } from "../../design/DataTable.js";
import { StatusChip } from "../../design/StatusChip.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { cutAtWord } from "../../text/title-words.js";
import { WorkRowStatus } from "../work/WorkRowStatus.js";
import { rowDetail } from "../work/WorkPreviewList.js";
import { ErrorBlock, QueueEmpty, readFailureTodo, readFailureWords, QuietNote, QueuePeek, QueueTabs, shortAge, updatedWords, useNow, type QueueTab } from "../work/queue-preview.js";

type Tab = "needs" | "waiting" | "setup" | "hidden";
export interface AttentionItem { /** Set on the receipt that takes the place of a row once the person decided it here. */ receipt?: true; detail: string; next: string | undefined; id: string; title: string; project: string; status: string; summary: string; at: string; work: WorkRow | undefined; href: string; /** Where to find the inbox update about this row's task, so it can be snoozed here (a row that still waits for the person allows Snooze only, as Code says on the update). */ hideRef?: HideRef }
const NEXT: Readonly<Record<string, string>> = { repos: "add a repo", aiAndSpend: "set up AI and spending", firstTask: "start a task" };

/** A Home card that is not about one of the person's listed tasks, as an item of the list: its words, the project of the task it names when the task list has it, and where its Open button goes. */
function cardItem(card: ReadHomeCard, tasks: readonly { sessionId: string | undefined; project: string }[]): AttentionItem {
 const open = card.buttons.find(button => button.action === "open" && button.href !== undefined), target = open?.href === undefined ? undefined : new URL(open.href).pathname;
 const project = tasks.find(task => task.sessionId !== undefined && task.sessionId === card.sessionId)?.project ?? "";
 const href = target !== undefined && safeAppPath(target) ? target : card.sessionId !== undefined ? paths.session(card.sessionId) : paths.home;
 return { detail: plainEngineText(card.reason), next: undefined, id: "card:" + card.cardId, title: card.title, project, status: "Needs you", summary: plainEngineText(card.reason), at: card.at, work: undefined, href, hideRef: { sessionIds: card.sessionId === undefined ? [] : [card.sessionId], opens: [href] } };
}
const InboxDecision = lazy(() => import("./InboxDecision.js"));
type DecidedOutcome = "approved" | "rejected" | "changes_requested";
const WHAT: Readonly<Record<string, string>> = { approve_requirements: "the requirements", approve_design: "the design", approve_plan: "the plan" };
/** What a row says once the person decided it in the preview: what they did, and what Rovara does next (the card's own words). */
export function receiptOf(item: AttentionItem, outcome: DecidedOutcome): AttentionItem | undefined {
 const card = item.work?.decision?.card;
 if (card === undefined) return undefined;
 const what = WHAT[card.kind] ?? "this", did = outcome === "approved" ? "You approved " + what : outcome === "changes_requested" ? "You asked for changes to " + what : "You turned down " + what;
 const words = did + " just now. Next: " + nextWords(card.next.text).replace(/\.$/u, "") + ".";
 return { receipt: true, detail: words, next: undefined, id: item.id, title: item.title, project: item.project, status: "Decided", summary: words, at: "", work: undefined, href: item.href };
}
/** Attention is a bounded projection of current personal reads, never a company-wide queue or an all-clear. The preview only navigates. */
export function useInboxAttention(noticesFailed: boolean, inboxItems: readonly InboxNotice[] = []) {
 const tasks = useWorkTasks(), decisions = useDecisions(), lessons = useLessonInbox(), home = useHome(), host = useAppHost(), now = useNow(), hiddenList = useHiddenInbox(), hide = useHideActions();
 const api = useMemo(() => createReadClient(host), [host]), setup = useSetupChecklistReads();
 const nav = useQuery({ queryKey: ["nav"], retry: false, queryFn: () => api.get("/v1/app/nav", AppNavReaderSchema) });
 const keptTasks = servedReadState(tasks), keptDecisions = servedReadState(decisions), keptLessons = servedReadState(lessons), keptNav = servedReadState(nav);
 const navFresh = nav.isSuccess && nav.failureCount === 0;
 const projects = keptNav.data !== undefined ? keptNav.data.projects.slice(0, 3) : [];
 const checks = useQueries({ queries: projects.map(project => ({ queryKey: setupChecklistKey(project.name), retry: false, queryFn: () => setup.status(project.name) })) });
 const [params, setParams] = useSearchParams(), tab: Tab = params.get("tab") === "waiting" ? "waiting" : params.get("tab") === "setup" ? "setup" : params.get("tab") === "hidden" ? "hidden" : "needs";
 const selectedId = params.get("item");
 // A row decided in the preview leaves the list at the next read; until the person leaves, a receipt stands in its place, so they see it took.
 const [receipts, setReceipts] = useState<readonly AttentionItem[]>([]);
 const currentTasks = tasks.isSuccess && tasks.failureCount === 0, currentDecisions = decisions.isSuccess && decisions.failureCount === 0;
 const rows = useMemo(() => keptTasks.data !== undefined ? workRows(keptTasks.data, keptDecisions.data ?? [], new Date()) : [], [keptTasks.data, keptDecisions.data]);
 const needs = keptDecisions.data !== undefined ? rows.filter(row => row.group === "you") : [];
 const waiting = keptDecisions.data !== undefined ? rows.filter(row => row.group === "others") : [];
 const batches = useMemo(() => (keptLessons.data?.state === "on" ? keptLessons.data.batches : []), [keptLessons.data]);
 // The same list Home and the sidebar badge count (api/needs-you.ts): Code's own Home cards about something that is not one of these tasks, and the cards Code's Home counted but did not send, are part of "Needs you" too.
 const unified = useMemo(() => needsYouOf({ tasks: keptTasks.data ?? [], decisions: keptDecisions.data ?? [], homeCards: home.isError ? [] : home.data?.cards ?? [], homeTotal: home.isError ? 0 : home.data?.total ?? 0, batches, now: new Date() }), [keptTasks.data, keptDecisions.data, home.data, home.isError, batches]);
 const unfinished = checks.flatMap((read, index) => servedReadState(read).data !== undefined && checklistProgress(servedReadState(read).data!).percent < 100 && checklistProgress(servedReadState(read).data!).next !== undefined ? [{ project: projects[index]!.name, progress: checklistProgress(servedReadState(read).data!) }] : []);
 const toItem = (row: WorkRow): AttentionItem => ({ detail: rowDetail(row, many), next: row.decision === undefined ? undefined : nextWords(row.decision.card.next.text), id: row.id, title: row.title, project: row.project, status: row.need ?? row.line, summary: plainEngineText(row.decision?.card.question ?? (row.task.workflow?.blockReason === undefined ? undefined : rovaraWords(row.task.workflow.blockReason)) ?? row.line), at: row.updatedAt, work: row, href: paths.session(row.task.sessionId ?? row.id), hideRef: { sessionIds: row.task.sessionId === undefined ? [] : [row.task.sessionId], opens: [paths.session(row.task.sessionId ?? row.id), "/t/" + row.task.taskId.toLowerCase()] } });

 const many = new Set(rows.map(row => row.project)).size > 1;
 const attention: AttentionItem[] = (tab === "waiting" ? waiting : tab === "needs" ? needs : []).map(toItem);
 if (tab === "needs") for (const card of unified.cards) attention.push(cardItem(card, keptTasks.data ?? []));
 if (tab === "needs") attention.unshift(...receipts.filter(receipt => !attention.some(item => item.id === receipt.id)));
 if (tab === "needs" && unified.hidden > 0) attention.push({ detail: `${String(unified.hidden)} more waiting for you, shown in Home`, next: undefined, id: "home-more", title: `${String(unified.hidden)} more ${unified.hidden === 1 ? "item" : "items"} waiting`, project: "", status: "Needs you", summary: "Home lists what Rovara could not show here.", at: "", work: undefined, href: paths.home });
 // Decision cards about a task beyond the loaded task list (or about no task) are counted in the tab, so they are listed too: Home draws each card.
 const unpaired = unified.decisions.length;
 if (tab === "needs" && unpaired > 0 && keptTasks.data !== undefined) attention.push({ detail: `${String(unpaired)} ${unpaired === 1 ? "decision" : "decisions"} waiting for you, shown in Home`, next: undefined, id: "home-decisions", title: `${String(unpaired)} ${unpaired === 1 ? "decision" : "decisions"} waiting`, project: "", status: "Needs you", summary: "Home shows every decision waiting for you.", at: "", work: undefined, href: paths.home });
 if (tab === "needs") for (const batch of batches) attention.push({ detail: `${lessonCount(batch.lessons.length)} proposed · Open them in Work to keep or drop each one`, next: undefined, id: "lessons:" + batch.project, title: "Review lessons", project: batch.project, status: `${lessonCount(batch.lessons.length)} proposed`, summary: "Open them in Work to keep or drop each one.", at: "", work: undefined, href: paths.live + "?task=" + encodeURIComponent("lessons:" + batch.project) });
 const selected = attention.find(row => row.id === selectedId);
 // G1204-185: the list waits only for the two reads it is made of (the tasks and their decisions). Home's own cards and the lessons are slower (about 7 s against 2 s on beta) and only add rows, so they
 // join the list when they arrive and never hold it back; `reading` says one of them is still on its way, so the page never calls a list complete or empty before then.
 const pending = tasks.isPending || decisions.isPending, reading = pending || lessons.isPending || home.isPending;
 // A count is shown only when the reads behind it are current; otherwise the tab says it was not fully checked, never "0".
 const checked = currentTasks && currentDecisions && lessons.isSuccess && lessons.failureCount === 0 && home.isSuccess && home.failureCount === 0 && !noticesFailed;
 const needsCount = checked ? unified.count : undefined, waitingCount = currentTasks && currentDecisions ? waiting.length : undefined;
 const setupCount = navFresh && projects.length > 0 && checks.every(read => read.isSuccess && read.failureCount === 0) ? unfinished.length : undefined;
 const tabs: QueueTab[] = [
  { key: "needs", label: "Needs you", count: needsCount !== undefined ? String(needsCount) : reading || tasks.isError || decisions.isError ? undefined : "not fully checked" },
  { key: "waiting", label: "Waiting on others", count: waitingCount !== undefined ? String(waitingCount) : undefined },
  { key: "setup", label: "Finish setting up", count: setupCount !== undefined ? String(setupCount) : undefined },
  ...(hiddenList.canHide ? [{ key: "hidden", label: "Hidden", count: String(hiddenList.items.length) }] : []),
 ];
 function update(key: string, value: string | null) { const next = new URLSearchParams(params);if (value === null) next.delete(key);else next.set(key, value);setParams(next, { replace: true }); }
 function setTab(key: string) { const next = new URLSearchParams(params);next.set("tab", key);next.delete("item");setParams(next, { replace: true }); }
 return { hide, hiddenList, inboxItems, retainedReads: [keptTasks, keptDecisions, keptLessons, keptNav, ...checks.map(read => servedReadState(read))], tasks, decisions, lessons, home, nav, checks, navFresh, projects, tab, tabs, setTab, selected, selectedId, attention, pending, reading, unfinished, update, now, needsCount, params, setParams, decided: (item: AttentionItem, outcome: DecidedOutcome) => { const receipt = receiptOf(item, outcome);if (receipt !== undefined) setReceipts(old => [receipt, ...old.filter(entry => entry.id !== receipt.id)]); } };
}
export type InboxAttentionState = ReturnType<typeof useInboxAttention>;

/** Tabs, then the table of items (or the one block that says why there are none). The project-notices failure joins the empty block, so one block speaks. */
export function InboxAttentionSection({ state, noticesFailed, retryNotices, markOne }: { state: InboxAttentionState; noticesFailed: boolean; retryNotices: () => void; /** Reads one update (opening a snoozed one in the Hidden tab reads it, as opening it in the list does). */ markOne?: (id: string) => void }) {
 const { tasks, decisions, lessons, home, nav, checks, navFresh, projects, tab, tabs, setTab, selected, attention, pending, reading, unfinished, update, now, hide, hiddenList, inboxItems } = state;
 const navigate = useNavigate(), restore = useRef<string | null>(null), [snoozing, setSnoozing] = useState<string | null>(null);
 const status = (row: AttentionItem) => row.work === undefined ? <StatusChip state="needs_you" /> : <WorkRowStatus row={row.work} />;
 // Back (phone) puts focus on the row that was open.
 useEffect(() => {
  if (selected === undefined && restore.current !== null) { const opener = [...document.querySelectorAll<HTMLButtonElement>("button[data-attention-id]")].find(button => button.dataset.attentionId === restore.current);(opener?.closest("tr") ?? opener)?.focus();restore.current = null; }
 }, [selected]);
 useEffect(() => { if (selected !== undefined) restore.current = selected.id; }, [selected]);
 const columns: Column<AttentionItem>[] = [
  { key: "task", title: "Task", render: row => <button type="button" className="rv-qp-row" data-attention-id={row.id} tabIndex={-1} aria-current={selected?.id === row.id ? "true" : undefined} onClick={event => { event.currentTarget.closest("tr")?.focus();update("item", row.id); }}><strong title={visibleText(row.title)}><VisibleText text={cutAtWord(row.title)} /></strong><small><span className="rv-qp-proj"><VisibleText text={row.project} /></span><span className="rv-qp-detail"><VisibleText text={row.detail} /></span>{row.at !== "" && <span className="rv-qp-time-inline"> · {shortAge(row.at, now)}</span>}</small></button> },
  { key: "status", title: "Status", render: status },
  { key: "updated", title: "Updated", render: row => row.at !== "" ? <time dateTime={row.at}>{shortAge(row.at, now)}</time> : null },
 ];
 // A row that still waits for the person offers Snooze when Code's update about its task allows it; once snoozed the row stays (the work still waits and still counts) and says until when the update is hidden.
 // A limit stop on the same task wins over any other update about it: paused rows can never be hidden, so no Snooze is offered while one is in Code's list.
 const noticeOf = (row: AttentionItem) => { if (row.hideRef === undefined || row.receipt === true) return undefined;const same = inboxItems.filter(item => sameTask(item, row.hideRef!));return same.some(item => item.kind === "paused") ? undefined : same.find(item => item.kind === "needs_you"); };
 const snoozedOf = (row: AttentionItem) => row.hideRef === undefined ? undefined : hiddenList.items.find(entry => entry.kind === "needs_you" && entry.hidden.mode === "snooze" && sameTask(entry, row.hideRef!));
 const hideColumn: Column<AttentionItem> = { key: "hide", title: "Snooze", render: row => {
  const snoozed = snoozedOf(row), notice = noticeOf(row);
  if (snoozed !== undefined) return <Text size="sm" c="dimmed" data-testid="attention-snoozed">{snoozed.hidden.until === undefined ? "Snoozed" : `Snoozed until ${whenWords(new Date(snoozed.hidden.until), new Date())}`}</Text>;
  return notice === undefined || !hiddenList.canHide || !hideActionsOf(notice).snooze ? null : <Box data-testid="attention-row-hide"><HideControls target={hideTargetOf(notice)} allowed={hideActionsOf(notice)} actions={hide} menuOpen={snoozing === row.id} onMenuOpen={open => { setSnoozing(open ? row.id : null); }} /></Box>;
 } };
 if (tab === "needs" && attention.some(row => noticeOf(row) !== undefined || snoozedOf(row) !== undefined)) columns.splice(2, 0, hideColumn);
 const empty = !reading && attention.length === 0 && !(tab === "needs" && noticesFailed);
 return <section aria-label="Inbox attention" className="rv-qp-attention" data-testid="inbox-attention">
  <QueueTabs label="Show inbox" value={tab} items={tabs} onSelect={setTab} />
  {hide.failure !== undefined && <Text role="alert" size="sm" c="red.9" my="sm" data-testid="hide-failure"><VisibleText text={hide.failure} /></Text>}
  {hide.toast !== undefined && <Box pos="fixed" bottom={24} left={0} right={0} display="flex" style={{ justifyContent: "center", zIndex: 120, pointerEvents: "none" }} data-testid="hide-toast"><Box style={{ pointerEvents: "auto" }}><Toast message={hide.toast.message} onDismiss={hide.clearToast} onUndo={hide.toast.undo} /></Box></Box>}
  {tab === "hidden" && (hiddenList.query.data?.available === false ? <QuietNote testId="hide-unavailable">{INBOX_HIDE_NOT_AVAILABLE_TEXT}</QuietNote> : hiddenList.query.isPending ? <QuietNote>Reading what you hid…</QuietNote> : hiddenList.query.isError && hiddenList.query.data === undefined ? <ErrorBlock title="Rovara couldn't load what you hid." onRetry={() => { void hiddenList.query.refetch(); }} refCode="INBOX-HIDDEN-UNREAD" todo={readFailureTodo(hiddenList.query.error)}>{readFailureWords(hiddenList.query.error, "")} Items you hid are not shown.</ErrorBlock> : <HiddenTab items={hiddenList.items} actions={hide} now={now} {...(markOne === undefined ? {} : { onOpen: markOne })} />)}
  {tab !== "setup" && tab !== "hidden" && <>
   {tasks.isError && <ErrorBlock title="Rovara couldn't load your tasks." onRetry={() => { void tasks.refetch(); }} refCode="INBOX-TASKS-UNREAD" todo={readFailureTodo(tasks.error)} live="alert">The task list could not be read. {readFailureWords(tasks.error, "")} Rovara can't tell yet what needs you.</ErrorBlock>}
   {decisions.isError && <ErrorBlock title="Rovara couldn't read your decisions." retryLabel="Reload decisions" onRetry={() => { void decisions.refetch(); }} refCode="INBOX-DECISIONS-UNREAD" todo={readFailureTodo(decisions.error)}>Decisions could not be loaded, so this is not a confirmed empty queue. {readFailureWords(decisions.error, "")} Rovara can't tell yet what needs you.</ErrorBlock>}
   {home.isError && <QuietNote actionLabel="Reload" onAction={() => { void home.refetch(); }}>Rovara's own cards could not be loaded. This does not mean nothing else needs you.</QuietNote>}
   {lessons.isError && !lessonsOff(lessons.error) && !notServed(lessons.error) && <QuietNote actionLabel="Reload lessons" onAction={() => { void lessons.refetch(); }}>Lessons needing your review could not be loaded. This does not mean there are none.</QuietNote>}
   {lessons.isSuccess && lessons.data.unavailable.length > 0 && <QuietNote>Some projects' lessons could not be read. Rovara can't tell yet whether more lessons need review.</QuietNote>}
   {pending && <p className="rv-qp-note" role="status">Reading your attention items…</p>}
   {tab === "needs" && noticesFailed && !pending && attention.length === 0 && !reading && !tasks.isError && !decisions.isError && <ErrorBlock title="No task decisions shown. Couldn't check project notices." retryLabel="Check project notices again" onRetry={retryNotices} refCode="INBOX-NOTICES-UNREAD" testId="project-notices-error">Project notices could not be loaded. The inbox may be incomplete, so this is not an all-clear. Rovara can't tell yet whether anything else needs you.</ErrorBlock>}
   {empty && !tasks.isError && !decisions.isError && <QueueEmpty title={navFresh && projects.length === 0 ? "You're not in a project yet" : tab === "waiting" ? "No waiting tasks shown" : "Nothing shown needs you"} link={{ to: paths.live, label: "See Work" }}>{navFresh && projects.length === 0 ? "Work and decisions come from projects. Until an admin adds you to one, nothing can reach this page. " : ""}When a task needs a decision or an answer, it appears here.</QueueEmpty>}
   {attention.length > 0 && <section aria-label="Attention list" className="rv-qp-table"><DataTable caption="Attention items" columns={columns} rows={attention} rowKey={row => row.id} selection={{ ...(selected === undefined ? {} : { selectedKey: selected.id }), onSelect: id => update("item", id), onOpen: id => { const row = attention.find(item => item.id === id);if (row) void navigate(row.href); } }} /></section>}
   {attention.length > 0 && <p className="rv-qp-hint"><kbd>J</kbd> <kbd>K</kbd> move · <kbd>Enter</kbd> open</p>}
   {state.selectedId !== null && selected === undefined && !reading && <QuietNote>Rovara can't tell yet which item this link refers to. Choose an item from the current list.</QuietNote>}
   {/* Below the list, so rows that are already shown never move when it appears or goes. */}
   {reading && !pending && <Text size="sm" c="dimmed" role="status" data-testid="inbox-still-reading">Still checking for more…</Text>}
  </>}
  {tab === "setup" && <section aria-label="Project setup" className="rv-qp-setup">
   {!navFresh && <ErrorBlock title="Rovara couldn't read your projects." retryLabel="Check projects" onRetry={() => { void nav.refetch(); }} refCode="INBOX-PROJECTS-UNREAD" todo={readFailureTodo(nav.error)}>Rovara can't tell yet which project setup you can see. {readFailureWords(nav.error, "")}</ErrorBlock>}
   {navFresh && projects.length === 0 && <><h2>You're not in a project yet</h2><p>Ask your company's admins to add you to a project.</p>{(nav.data?.me.orgRole === "owner" || nav.data?.me.orgRole === "admin") && <Link className="rv-button" to="/app/onboard?step=repositories">Pick repos</Link>}</>}
   {projects.length > 0 && <p className="rv-muted">Setup for up to three projects shown. Rovara can't tell yet whether all company setup is complete.</p>}
   {checks.some(read => read.isPending) && <p role="status">Reading project setup…</p>}
   {checks.some(read => read.isError) && <ErrorBlock title="Rovara couldn't read some project setup." retryLabel="Reload setup" onRetry={() => { for (const read of checks) if (read.isError) void read.refetch(); }} refCode="INBOX-SETUP-UNREAD" todo={readFailureTodo(checks.find(read => read.isError)?.error)}>Some setup could not be read. Rovara can't tell yet what remains.</ErrorBlock>}
   <ol>{unfinished.map(({ project, progress }) => <li key={project}><Link to={paths.project(project)}><VisibleText text={project} /></Link><p>{progress.percent}% done{progress.next === undefined ? "." : " · Next: " + (NEXT[progress.next] ?? "open the checklist")}</p></li>)}</ol>
   {navFresh && projects.length > 0 && checks.every(read => read.isSuccess) && unfinished.length === 0 && <p>No unfinished setup shown in these project reads.</p>}
  </section>}
 </section>;
}

/** "1 lesson", "3 lessons". */
const lessonCount = (count: number) => `${String(count)} ${count === 1 ? "lesson" : "lessons"}`;

/** The short peek of board 2a, and the full-width view with Back of board 2e on a phone. */
export function InboxPeek({ state }: { state: InboxAttentionState }) {
 const { selected, update, now } = state, title = useRef<HTMLHeadingElement | null>(null);
 useEffect(() => { if (selected !== undefined && window.innerWidth < 1024) title.current?.focus(); }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps
 if (selected === undefined) return null;
 const isLesson = selected.id.startsWith("lessons:"), decision = selected.work?.decision;
 return <QueuePeek label="Inbox preview" backLabel="Back to Inbox" onBack={() => update("item", null)} project={selected.project} updated={selected.at !== "" ? updatedWords(selected.at, now) : ""} title={selected.title} titleRef={element => { title.current = element; }}
  status={selected.receipt === true ? <Text component="span" c="green.9" fw={600}><span aria-hidden="true">{"\u2713\u00a0"}</span>Decided</Text> : selected.work === undefined ? <StatusChip state="needs_you" /> : <WorkRowStatus row={selected.work} />} openTo={selected.href} openLabel={isLesson ? "Open lessons" : "Open task"} footnote="Back returns you to this row in Inbox.">
  {/* A row with a decision shows the decision itself, the card Home and the task page draw, with its buttons: it can be decided here. */}
  {decision !== undefined ? <Suspense fallback={<Text size="sm" c="dimmed" role="status">Opening the decision…</Text>}><InboxDecision decision={decision} onDecided={outcome => { state.decided(selected, outcome); }} /></Suspense>
   : <><section className="rv-qp-step" {...(selected.receipt === true ? { "data-testid": "inbox-receipt" } : {})}><h3><VisibleText text={selected.status} /></h3><p><VisibleText text={selected.summary} /></p></section>
    {selected.next !== undefined && selected.next !== selected.summary && <p className="rv-qp-step-next"><VisibleText text={selected.next} /></p>}</>}
 </QueuePeek>;
}
