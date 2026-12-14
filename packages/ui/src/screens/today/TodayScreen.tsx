// Today (PLAN.md 7.4; the 12-13 Today design, steps C1 to C3). The page reads top to bottom as: act, chase, set up, admin, watch.
//   summary line · Needs you (5 rows, 3 on a phone, then "Show N more") · Waiting on others (3, only when there is one) · Finish setting up (only while incomplete; "Start here" for a new person) ·
//   Projects that need an admin (admins only) · Working and Recently done (folded) · Hidden for you (folded, only when something is hidden).
// At most 14 rows before any press, and past 20 a line links to Tasks. Every row is Code's task view for this reader, so Today never disagrees with the task page (P1). The first paint is the one task-list read; the inbox pairing
// (what can be snoozed or dismissed, and what is new), the hidden list, the setup checklists and the admin notices load after it and never move a row already drawn.
import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Anchor, Box, Button as MButton, Group, Stack, Text, UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useAppHost } from "../../host.js";
import { ApiError } from "../../api/errors.js";
import { tasksUnread } from "../../api/needs-you.js";
import type { TodayRow } from "../../api/today.js";
import { useTodayAttention } from "../../api/today-attention.js";
import { forgetSnooze, snoozeReturned, useHideActions } from "../../api/inbox-hide.js";
import { useMarkInboxRead, useSeenAfterTwoSeconds } from "../../api/inbox-seen.js";
import { Button } from "../../design/Button.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { PageHeader } from "../../design/PageHeader.js";
import { Skeleton } from "../../design/Skeleton.js";
import { Toast } from "../../design/Toast.js";
import { VisibleText } from "../../design/VisibleText.js";
import { TodayRowView } from "./TodayRowView.js";
import { WaitingRow } from "./WaitingRow.js";
import { RowMenu } from "./RowMenu.js";
import { HiddenFold } from "./HiddenFold.js";
import { ProjectNotices } from "./ProjectNotices.js";
import { administersAnything } from "./administers.js";
import { FinishSetupSection, useFinishSetup } from "../home/FinishSetup.js";
import { useNav } from "../account/use-nav.js";
import { paths } from "../../paths.js";
// A teammate who just joined (?joined=1) is welcomed here, once.
const TeammateWelcome = lazy(async () => ({ default: (await import("../home/TeammateWelcome.js")).TeammateWelcome }));
// The fakes waiting for a person (decision cards of kind `approve_fixture_set`): read after the first paint.
const FakesWaiting = lazy(async () => ({ default: (await import("./FakesWaiting.js")).FakesWaiting }));
// The admins' "connection needs attention" cards: read after the first paint, and drawn with the admin section.
const IntegrationNoticeCards = lazy(async () => ({ default: (await import("../connect/integration-notices.js")).IntegrationNoticeCards }));

/** A slow first read says so at this point, and offers Retry at the second (PLAN.md C.10 Loading). */
export const STILL_LOADING_MS = 3_000, OFFER_RETRY_MS = 10_000;
export const TODAY_WORDS = Object.freeze({
 title: "Today",
 needsYou: "Needs you",
 waiting: "Waiting on others",
 working: "Working",
 done: "Recently done",
 nothing: "Nothing needs you.",
 nothingNew: "Nothing needs you. When a task needs a decision or an answer, it shows here.",
 noTasks: "No tasks yet.",
 stillLoading: "Still loading your tasks.",
 slow: "This is taking longer than usual. Rovara may be updating. Try again in a moment.",
 backFromSnooze: "Back from snooze",
});
/** How many rows each list draws before the person asks for more; "Show N more" opens the rest up to MOST_ROWS, and past that a line links to Tasks. */
export const TODAY_CAPS = Object.freeze({ needsYou: 5, needsYouPhone: 3, waiting: 3, opened: 5 });
export const MOST_ROWS = 20;
const FOLD_KEYS = { working: "rovara.today-working-open", done: "rovara.today-done-open" } as const;

export function TodayScreen() { return <MantineDesktopArea><TodayContent /></MantineDesktopArea>; }

function useElapsed(running: boolean): number {
 const [since] = useState(() => Date.now()), [now, setNow] = useState(since);
 useEffect(() => { if (!running) return undefined;const timer = setInterval(() => { setNow(Date.now()); }, 1_000);return () => { clearInterval(timer); }; }, [running]);
 return now - since;
}

const LIST = { listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid var(--rv-border)" } as const;
const tasksTo = (filter: string): string => paths.live + "?filter=" + filter;

/** A fold that remembers, per browser, whether this person left it open. */
function useRemembered(key: string): [boolean, (open: boolean) => void] {
 const host = useAppHost(), [open, setOpen] = useState(() => { try { return host.storage.get(key) === "open"; } catch { return false; } });
 return [open, next => { setOpen(next);try { host.storage.set(key, next ? "open" : "closed"); } catch { /* A blocked store only forgets the fold. */ } }];
}

function jumpTo(id: string) { const target = document.getElementById(id);target?.scrollIntoView?.({ block: "start" });target?.focus(); }

function TodayContent() {
 const host = useAppHost(), nav = useNav(), administers = host.kind === "web" && administersAnything(nav);
 const attention = useTodayAttention(true, true, administers), { today, tasks } = attention, hide = useHideActions(), markRead = useMarkInboxRead(), setup = useFinishSetup();
 const elapsed = useElapsed(today === undefined && tasks.isPending), phone = useMediaQuery("(max-width: 767px)", false, { getInitialValueInEffect: false });
 const [needsAll, setNeedsAll] = useState(false), [waitingAll, setWaitingAll] = useState(false), [workingOpen, setWorkingOpen] = useRemembered(FOLD_KEYS.working), [doneOpen, setDoneOpen] = useRemembered(FOLD_KEYS.done);
 const failed = tasksUnread(tasks) && today === undefined;
 const needsCap = phone ? TODAY_CAPS.needsYouPhone : TODAY_CAPS.needsYou;
 const needsShown = needsAll ? attention.needs.slice(0, MOST_ROWS) : attention.needs.slice(0, needsCap), doneShown = attention.done.slice(0, TODAY_CAPS.opened), workingShown = today?.working.slice(0, TODAY_CAPS.opened) ?? [];
 // "New" clears once the rows drawn have been on screen for two seconds (the row under a fold is not on screen, so it stays new until shown).
 useSeenAfterTwoSeconds(attention.unread([...needsShown, ...(doneOpen ? doneShown : [])]), today !== undefined);
 // After a row is hidden focus moves to the next row, or to the section's heading when there is none.
 const after = useRef<{ next: string | undefined; heading: string } | undefined>(undefined);
 useEffect(() => {
  const wanted = after.current;
  if (wanted === undefined) return;
  after.current = undefined;
  const link = wanted.next === undefined ? undefined : [...document.querySelectorAll<HTMLElement>("[data-row-id]")].find(one => one.dataset["rowId"] === wanted.next)?.querySelector<HTMLElement>("a");
  (link ?? document.getElementById(wanted.heading))?.focus();
 }, [attention.needs, attention.done]);
 const hidingFrom = (rows: readonly TodayRow[], heading: string) => (rowId: string) => { const index = rows.findIndex(row => row.id === rowId);after.current = { next: (rows[index + 1] ?? rows[index - 1])?.id, heading }; };
 const needsWords = today === undefined ? "" : today.working.length + today.waiting.length === 0 ? TODAY_WORDS.nothing : today.working.length > 0 ? `${TODAY_WORDS.nothing} ${String(today.working.length)} ${today.working.length === 1 ? "task is" : "tasks are"} working.` : TODAY_WORDS.nothing;
 const brandNew = today !== undefined && today.needsYou.length + today.working.length + today.waiting.length + today.done.length === 0;
 const lead = brandNew && setup !== undefined && !setup.noProjects && setup.lines.length > 0;
 const rowFor = (row: TodayRow, section: "needs" | "done", rows: readonly TodayRow[]): ReactNode => {
  const pair = attention.inboxOf(row), returned = section === "needs" && pair !== undefined && snoozeReturned(host, pair.id, attention.now);
  return <TodayRowView key={row.id} row={row} isNew={pair?.isNew === true}
   {...(returned ? { note: TODAY_WORDS.backFromSnooze } : {})}
   onOpen={() => { if (pair !== undefined) { forgetSnooze(host, pair.id);if (pair.isNew) markRead([pair.id]); } }}
   menu={host.kind === "web" ? <RowMenu row={row} inbox={pair} state={attention.hideState} hide={hide} onHide={hidingFrom(rows, section === "needs" ? "today-needs-you" : "today-done")} /> : undefined} />;
 };
 const summary = today === undefined ? undefined : [
  { id: "today-needs-you", words: `${String(attention.needs.length)} ${attention.needs.length === 1 ? "needs" : "need"} you`, n: attention.needs.length },
  { id: "today-waiting", words: `${String(today.waiting.length)} waiting on others`, n: today.waiting.length },
  { id: "today-project-notices", words: `${String(attention.adminCount)} ${attention.adminCount === 1 ? "project needs" : "projects need"} an admin`, n: attention.adminCount },
 ].filter(part => part.n > 0);
 const finish = setup === undefined ? null : <FinishSetupSection state={setup} lead={lead} />;
 return <Box component="section" maw={1100} miw={0} data-testid="today" aria-busy={today === undefined && tasks.isPending}>
  <PageHeader title={TODAY_WORDS.title} actions={<MButton component={Link} to={paths.newSession()} size="sm" data-testid="today-give-work">Give work</MButton>} />
  {summary !== undefined && <Text size="sm" c="dimmed" mt={-8} mb="md" data-testid="today-summary">{summary.length === 0 ? TODAY_WORDS.nothing : summary.map((part, index) => <span key={part.id}>{index > 0 && " · "}<Anchor href={"#" + part.id} size="sm" onClick={event => { event.preventDefault();jumpTo(part.id); }}>{part.words}</Anchor></span>)}</Text>}
  <Suspense fallback={null}><TeammateWelcome /></Suspense>
  {today === undefined && tasks.isPending && <div data-testid="today-loading">
   <Skeleton label="Loading your tasks" />
   {elapsed >= STILL_LOADING_MS && <Text size="sm" c="dimmed" my="xs" role="status">{TODAY_WORDS.stillLoading}</Text>}
   {elapsed >= OFFER_RETRY_MS && <div data-testid="today-slow"><Text size="sm" my="xs" role="status">{TODAY_WORDS.slow}</Text><Button onClick={() => { void tasks.refetch(); }}>Try again</Button></div>}
  </div>}
  {failed && <div role="alert" data-testid="today-error"><Text mb="xs"><VisibleText text={tasks.error instanceof ApiError ? tasks.error.message : "Couldn't load your tasks."} /></Text><Button onClick={() => { void tasks.refetch(); }}>Try again</Button></div>}
  {today !== undefined && <Stack gap="xl">
   {lead && finish}
   <Section id="needs-you" title={TODAY_WORDS.needsYou} count={attention.needs.length} empty={brandNew ? TODAY_WORDS.nothingNew : needsWords} total={attention.needs.length}
    cap={needsCap} all={needsAll} onAll={() => { setNeedsAll(true); }} tasksTo={tasksTo("needs-someone")} moreNew={attention.unread(attention.needs.slice(needsCap)).length}>
    {needsShown.map(row => rowFor(row, "needs", needsShown))}
   </Section>
   {today.waiting.length > 0 && <Section id="waiting" title={TODAY_WORDS.waiting} count={today.waiting.length} empty="" total={today.waiting.length}
    cap={TODAY_CAPS.waiting} all={waitingAll} onAll={() => { setWaitingAll(true); }} tasksTo={tasksTo("needs-someone")}>
    {(waitingAll ? today.waiting.slice(0, MOST_ROWS) : today.waiting.slice(0, TODAY_CAPS.waiting)).map(row => <WaitingRow key={row.id} row={row} now={attention.now} />)}
   </Section>}
   {!lead && finish}
   {administers && <Box data-testid="today-admin">
    <ProjectNotices items={attention.notices.items} failed={attention.notices.failed} retry={attention.notices.retry} />
    <Suspense fallback={null}><IntegrationNoticeCards admin={host.kind === "web" && (nav?.me.orgRole === "owner" || nav?.me.orgRole === "admin")} /></Suspense>
   </Box>}
   {today.working.length > 0 && <Fold id="working" title={TODAY_WORDS.working} count={today.working.length} sub={today.working.some(row => row.status === "queued") ? `${String(today.working.filter(row => row.status === "queued").length)} queued` : undefined} open={workingOpen} onToggle={setWorkingOpen}>
    <ol id="today-working-list" style={LIST}>{workingShown.map(row => <TodayRowView key={row.id} row={row} />)}</ol>
    {today.working.length > TODAY_CAPS.opened && <SeeAll count={today.working.length} to={tasksTo("running")} />}
   </Fold>}
   {attention.done.length > 0 && <Fold id="done" title={TODAY_WORDS.done} count={attention.done.length} sub={attention.newDone > 0 ? `${String(attention.newDone)} new` : undefined} open={doneOpen} onToggle={setDoneOpen}>
    <ol id="today-done-list" style={LIST}>{doneShown.map(row => rowFor(row, "done", doneShown))}</ol>
    {attention.done.length > TODAY_CAPS.opened && <SeeAll count={attention.done.length} to={tasksTo("finished")} />}
   </Fold>}
   {attention.needs.length + today.working.length + today.waiting.length + attention.done.length === 0 && attention.hidden.length === 0 && <Text size="sm" c="dimmed" data-testid="today-no-tasks">{TODAY_WORDS.noTasks} <Anchor component={Link} to={paths.newSession()}>Give work</Anchor></Text>}
  </Stack>}
  <Suspense fallback={null}><FakesWaiting /></Suspense>
  {today !== undefined && attention.hidden.length > 0 && <Box mt="xl"><HiddenFold items={attention.hidden} actions={hide} onOpen={id => { markRead([id]); }} /></Box>}
  {hide.failure !== undefined && <Text size="sm" role="alert" mt="sm" data-testid="today-hide-failure"><VisibleText text={hide.failure} /></Text>}
  {hide.toast !== undefined && <Toast message={hide.toast.message} onDismiss={hide.clearToast} onUndo={hide.toast.undo} />}
 </Box>;
}

function Heading({ id, title, count, countId, sub, children }: { id: string; title: string; count: number; countId?: string; sub?: string | undefined; children?: ReactNode }) {
 return <Group component="h2" id={id} tabIndex={-1} gap="xs" align="baseline" m={0} mb="xs" fz="md" fw={600} style={{ outline: "none" }}>
  {title} <Text span c="dimmed" fw={400} style={{ fontVariantNumeric: "tabular-nums" }} {...(countId === undefined ? {} : { "data-testid": countId })}>{count}</Text>
  {sub !== undefined && <Text span size="sm" c="dimmed" fw={400}>· {sub}</Text>}{children}
 </Group>;
}
function Empty({ children, testId }: { children: ReactNode; testId?: string }) {
 return <Text c="dimmed" py="md" px="xs" style={{ borderTop: "1px solid var(--rv-border)" }} {...(testId === undefined ? {} : { "data-testid": testId })}>{children}</Text>;
}

/** A capped list: `cap` rows, then "Show N more" (opens up to MOST_ROWS in place, focus on the first new row); past MOST_ROWS the last line links to Tasks. */
function Section({ id, title, count, total, empty, cap, all, onAll, tasksTo: to, moreNew = 0, children }: { id: string; title: string; count: number; total: number; empty: string; cap: number; all: boolean; onAll: () => void; tasksTo: string; moreNew?: number; children: ReactNode }) {
 const list = useRef<HTMLOListElement>(null), before = useRef(cap);
 useEffect(() => { if (all) (list.current?.children[before.current]?.querySelector<HTMLElement>("a, button"))?.focus(); }, [all]);
 const extra = Math.min(total, MOST_ROWS) - cap;
 return <section aria-labelledby={"today-" + id} data-testid={"today-" + id}>
  <Heading id={"today-" + id} title={title} count={count} countId={"today-" + id + "-count"} />
  {total === 0 ? <Empty testId={"today-" + id + "-empty"}>{empty}</Empty> : <ol ref={list} style={LIST}>{children}</ol>}
  {!all && total > cap && <UnstyledButton fz="sm" c="var(--rv-accent-text)" py="sm" ta="center" w="100%" td="underline" data-testid={"today-" + id + "-more"} onClick={() => { before.current = cap;onAll(); }}>Show {String(extra)} more{moreNew > 0 ? ` · ${String(moreNew)} new` : ""}</UnstyledButton>}
  {all && total > MOST_ROWS && <SeeAll count={total} to={to} />}
 </section>;
}
function SeeAll({ count, to }: { count: number; to: string }) {
 return <Anchor component={Link} to={to} fz="sm" py="sm" ta="center" display="block" data-testid="today-see-all">See all {String(count)} in Tasks</Anchor>;
}
/** A list folded to one line ("Working 6 · 2 queued   Show"). It remembers, per browser, whether this person left it open. */
function Fold({ id, title, count, sub, open, onToggle, children }: { id: string; title: string; count: number; sub?: string | undefined; open: boolean; onToggle: (open: boolean) => void; children: ReactNode }) {
 return <section aria-labelledby={"today-" + id} data-testid={"today-" + id}>
  <Heading id={"today-" + id} title={title} count={count} countId={"today-" + id + "-count"} sub={sub}>
   <UnstyledButton fz="sm" c="var(--rv-accent-text)" aria-expanded={open} aria-controls={`today-${id}-list`} aria-label={`${open ? "Hide" : "Show"} ${title}`} onClick={() => { onToggle(!open); }}>{open ? "Hide" : "Show"}</UnstyledButton>
  </Heading>
  {open && children}
 </section>;
}
