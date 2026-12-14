// Today (PLAN.md 7.4): "Needs you", then Working, then Recently done. Every row is Code's task view for this reader, so Today never disagrees with the task page (P1).
// One read (the person's task list) draws the whole page; the row's button opens the task page at its action, where the decision is made with its full context.
import { Suspense, lazy, useEffect, useState } from "react";
import { Link } from "react-router";
import { Anchor, Box, Button as MButton, Group, Stack, Text, UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useAppHost } from "../../host.js";
import { ApiError } from "../../api/errors.js";
import { tasksUnread } from "../../api/needs-you.js";
import { useToday, type TodayRow } from "../../api/today.js";
import { Button } from "../../design/Button.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { PageHeader } from "../../design/PageHeader.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import { TodayRowView } from "./TodayRowView.js";
import { ProjectNotices } from "./ProjectNotices.js";
import { useNav } from "../account/use-nav.js";
import { paths } from "../../paths.js";
// The first-project card and the admins' "connection needs attention" cards load after the first paint: Today's list never waits for them.
const FinishSetup = lazy(async () => ({ default: (await import("../home/FinishSetup.js")).FinishSetup }));
// A teammate who just joined (?joined=1) is welcomed here, once.
const TeammateWelcome = lazy(async () => ({ default: (await import("../home/TeammateWelcome.js")).TeammateWelcome }));
// The fakes waiting for a person (decision cards of kind `approve_fixture_set`): read after the first paint, like the cards above.
const FakesWaiting = lazy(async () => ({ default: (await import("./FakesWaiting.js")).FakesWaiting }));
const IntegrationNoticeCards = lazy(async () => ({ default: (await import("../connect/integration-notices.js")).IntegrationNoticeCards }));

/** A slow first read says so at this point, and offers Retry at the second (PLAN.md C.10 Loading). */
export const STILL_LOADING_MS = 3_000, OFFER_RETRY_MS = 10_000;
export const TODAY_WORDS = Object.freeze({
 title: "Today",
 needsYou: "Needs you",
 working: "Working",
 done: "Recently done",
 nothing: "Nothing needs you.",
 noTasks: "No tasks yet.",
 stillLoading: "Still loading your tasks.",
 slow: "This is taking longer than usual. Rovara may be updating. Try again in a moment.",
});

function Notices() { const nav = useNav(), host = useAppHost();return <IntegrationNoticeCards admin={host.kind === "web" && (nav?.me.orgRole === "owner" || nav?.me.orgRole === "admin")} />; }

export function TodayScreen() { return <MantineDesktopArea><TodayContent /></MantineDesktopArea>; }

function useElapsed(running: boolean): number {
 const [since] = useState(() => Date.now()), [now, setNow] = useState(since);
 useEffect(() => { if (!running) return undefined;const timer = setInterval(() => { setNow(Date.now()); }, 1_000);return () => { clearInterval(timer); }; }, [running]);
 return now - since;
}

const LIST = { listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid var(--rv-border)" } as const;
/** On a phone "Needs you" shows this many rows, then "N more need you" (mocks 12-11 frame 02). */
const PHONE_NEEDS_YOU = 3;

function TodayContent() {
 const { today, tasks } = useToday(true, true), elapsed = useElapsed(today === undefined && tasks.isPending), [showDone, setShowDone] = useState(false);
 const failed = tasksUnread(tasks) && today === undefined;
 const working = today?.working.length ?? 0;
 return <Box component="section" maw={1100} miw={0} data-testid="today" aria-busy={today === undefined && tasks.isPending}>
  <PageHeader title={TODAY_WORDS.title} actions={<MButton component={Link} to={paths.newSession()} size="sm" data-testid="today-give-work">Give work</MButton>} />
  <Suspense fallback={null}><TeammateWelcome /></Suspense>
  <Suspense fallback={null}><Notices /></Suspense>
  {/* Projects that need an admin (setup broken, upkeep paused): moved here from the deleted Inbox page. Read only for a person who administers something. */}
  <ProjectNotices />
  {today === undefined && tasks.isPending && <div data-testid="today-loading">
   <Skeleton label="Loading your tasks" />
   {elapsed >= STILL_LOADING_MS && <Text size="sm" c="dimmed" my="xs" role="status">{TODAY_WORDS.stillLoading}</Text>}
   {elapsed >= OFFER_RETRY_MS && <div data-testid="today-slow"><Text size="sm" my="xs" role="status">{TODAY_WORDS.slow}</Text><Button onClick={() => { void tasks.refetch(); }}>Try again</Button></div>}
  </div>}
  {failed && <div role="alert" data-testid="today-error"><Text mb="xs"><VisibleText text={tasks.error instanceof ApiError ? tasks.error.message : "Couldn't load your tasks."} /></Text><Button onClick={() => { void tasks.refetch(); }}>Try again</Button></div>}
  {today !== undefined && <Stack gap="xl">
   <Section id="needs-you" title={TODAY_WORDS.needsYou} count={today.needsYou.length} rows={today.needsYou}
    empty={working > 0 ? `${TODAY_WORDS.nothing} ${String(working)} ${working === 1 ? "task is" : "tasks are"} working.` : TODAY_WORDS.nothing} />
   <Section id="working" title={TODAY_WORDS.working} count={working} rows={today.working}
    sub={today.waitingOnSomeone > 0 ? `${String(today.waitingOnSomeone)} waiting on someone` : undefined} empty="Nothing is running." />
   <section aria-labelledby="today-done">
    <Heading id="today-done" title={TODAY_WORDS.done} count={today.done.length}>
     {today.done.length > 0 && <UnstyledButton fz="sm" c="var(--rv-accent-text)" aria-expanded={showDone} aria-controls="today-done-list" onClick={() => { setShowDone(open => !open); }}>{showDone ? "Hide" : "Show"}</UnstyledButton>}
    </Heading>
    {showDone && <ol id="today-done-list" style={LIST}>{today.done.map(row => <TodayRowView key={row.id} row={row} />)}</ol>}
    {today.done.length === 0 && <Empty>Nothing finished in the last 7 days.</Empty>}
   </section>
   {today.needsYou.length + today.working.length + today.done.length === 0 && <Text size="sm" c="dimmed" data-testid="today-no-tasks">{TODAY_WORDS.noTasks} <Anchor component={Link} to={paths.newSession()}>Give work</Anchor></Text>}
  </Stack>}
  <Suspense fallback={null}><FakesWaiting /></Suspense>
  <Suspense fallback={null}><FinishSetup compact={false} /></Suspense>
 </Box>;
}

function Heading({ id, title, count, countId, sub, children }: { id: string; title: string; count: number; countId?: string; sub?: string | undefined; children?: React.ReactNode }) {
 return <Group component="h2" id={id} gap="xs" align="baseline" m={0} mb="xs" fz="md" fw={600}>
  {title} <Text span c="dimmed" fw={400} style={{ fontVariantNumeric: "tabular-nums" }} {...(countId === undefined ? {} : { "data-testid": countId })}>{count}</Text>
  {sub !== undefined && <Text span size="sm" c="dimmed" fw={400}>· {sub}</Text>}{children}
 </Group>;
}
function Empty({ children, testId }: { children: React.ReactNode; testId?: string }) {
 return <Text c="dimmed" py="md" px="xs" style={{ borderTop: "1px solid var(--rv-border)" }} {...(testId === undefined ? {} : { "data-testid": testId })}>{children}</Text>;
}

function Section({ id, title, count, rows, empty, sub }: { id: string; title: string; count: number; rows: readonly TodayRow[]; empty: string; sub?: string | undefined }) {
 const phone = useMediaQuery("(max-width: 767px)", false, { getInitialValueInEffect: false }), [all, setAll] = useState(false);
 const folded = id === "needs-you" && phone && !all && rows.length > PHONE_NEEDS_YOU + 1, visibleRows = folded ? rows.slice(0, PHONE_NEEDS_YOU) : rows;
 return <section aria-labelledby={"today-" + id} data-testid={"today-" + id}>
  <Heading id={"today-" + id} title={title} count={count} countId={"today-" + id + "-count"} sub={sub} />
  {rows.length === 0 ? <Empty testId={"today-" + id + "-empty"}>{empty}</Empty> : <ol style={LIST}>{visibleRows.map(row => <TodayRowView key={row.id} row={row} />)}</ol>}
  {folded && <UnstyledButton fz="sm" c="var(--rv-accent-text)" py="sm" ta="center" w="100%" td="underline" data-testid="today-needs-you-fold" onClick={() => { setAll(true); }}>{String(rows.length - PHONE_NEEDS_YOU)} more need you</UnstyledButton>}
 </section>;
}
