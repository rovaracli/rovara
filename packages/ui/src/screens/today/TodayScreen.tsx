// Today (PLAN.md 7.4): "Needs you", then Working, then Recently done. Every row is Code's task view for this reader, so Today never disagrees with the task page (P1).
// One read (the person's task list) draws the whole page; the row's button opens the task page at its action, where the decision is made with its full context.
import { Suspense, lazy, useEffect, useState } from "react";
import { Link } from "react-router";
import { Anchor, Box, Button as MButton, Group, Stack, Text, UnstyledButton } from "@mantine/core";
import { useAppHost } from "../../host.js";
import { ApiError } from "../../api/errors.js";
import { tasksUnread } from "../../api/needs-you.js";
import { useToday, type TodayRow } from "../../api/today.js";
import { Button } from "../../design/Button.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { PageHeader } from "../../design/PageHeader.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import { useNav } from "../account/use-nav.js";
import { paths } from "../../paths.js";
// The first-project card and the admins' "connection needs attention" cards load after the first paint: Today's list never waits for them.
const FinishSetup = lazy(async () => ({ default: (await import("../home/FinishSetup.js")).FinishSetup }));
// A teammate who just joined (?joined=1) is welcomed here, once.
const TeammateWelcome = lazy(async () => ({ default: (await import("../home/TeammateWelcome.js")).TeammateWelcome }));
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
 unread: "Waiting for a status",
 unreadNote: "Rovara has not sent a status for these tasks yet. Open one to see where it is.",
});

function Notices() { const nav = useNav(), host = useAppHost();return <IntegrationNoticeCards admin={host.kind === "web" && (nav?.me.orgRole === "owner" || nav?.me.orgRole === "admin")} />; }

export function TodayScreen() { return <MantineDesktopArea><TodayContent /></MantineDesktopArea>; }

function useElapsed(running: boolean): number {
 const [since] = useState(() => Date.now()), [now, setNow] = useState(since);
 useEffect(() => { if (!running) return undefined;const timer = setInterval(() => { setNow(Date.now()); }, 1_000);return () => { clearInterval(timer); }; }, [running]);
 return now - since;
}

/** Status by word and dot together, never colour alone. */
const DOT: Readonly<Record<string, string>> = { needs_you: "var(--rv-status-needs-you)", stopped: "var(--rv-status-stopped, var(--rv-status-failed))", done: "var(--rv-status-done)", working: "var(--rv-status-running)" };
const LIST = { listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid var(--rv-border)" } as const;

function TodayContent() {
 const { today, tasks } = useToday(), elapsed = useElapsed(today === undefined && tasks.isPending), [showDone, setShowDone] = useState(false);
 const failed = tasksUnread(tasks) && today === undefined;
 const working = today?.working.length ?? 0;
 return <Box component="section" maw={1100} miw={0} data-testid="today" aria-busy={today === undefined && tasks.isPending}>
  <PageHeader title={TODAY_WORDS.title} actions={<MButton component={Link} to={paths.newSession()} size="sm" data-testid="today-give-work">Give work</MButton>} />
  <Suspense fallback={null}><TeammateWelcome /></Suspense>
  <Suspense fallback={null}><Notices /></Suspense>
  {today === undefined && tasks.isPending && <div data-testid="today-loading">
   <Skeleton label="Loading your tasks" />
   {elapsed >= STILL_LOADING_MS && <Text size="sm" c="dimmed" my="xs" role="status">{TODAY_WORDS.stillLoading}</Text>}
   {elapsed >= OFFER_RETRY_MS && <Button onClick={() => { void tasks.refetch(); }}>Retry</Button>}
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
    {showDone && <ol id="today-done-list" style={LIST}>{today.done.map(row => <Row key={row.id} row={row} />)}</ol>}
    {today.done.length === 0 && <Empty>Nothing finished in the last 7 days.</Empty>}
   </section>
   {today.unread.length > 0 && <section aria-labelledby="today-unread" data-testid="today-unread">
    <Heading id="today-unread" title={TODAY_WORDS.unread} count={today.unread.length} />
    <Text size="sm" c="dimmed" mb="xs">{TODAY_WORDS.unreadNote}</Text>
    <ol style={LIST}>{today.unread.map(row => <Row key={row.id} row={row} />)}</ol>
   </section>}
   {today.needsYou.length + today.working.length + today.done.length + today.unread.length === 0 && <Text size="sm" c="dimmed" data-testid="today-no-tasks">{TODAY_WORDS.noTasks} <Anchor component={Link} to={paths.newSession()}>Give work</Anchor></Text>}
  </Stack>}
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
 return <section aria-labelledby={"today-" + id} data-testid={"today-" + id}>
  <Heading id={"today-" + id} title={title} count={count} countId={"today-" + id + "-count"} sub={sub} />
  {rows.length === 0 ? <Empty testId={"today-" + id + "-empty"}>{empty}</Empty> : <ol style={LIST}>{rows.map(row => <Row key={row.id} row={row} />)}</ol>}
 </section>;
}

/** One task: its status word, title and project, the headline (and the proof line on a merge), then the one button. A button this reader may not press says why instead.
 * The row wraps to one column on a narrow screen (Group wrap), so nothing scrolls sideways at 390 wide. */
function Row({ row }: { row: TodayRow }) {
 const action = row.action;
 return <Group component="li" data-status={row.status} data-testid="today-row" wrap="wrap" gap="md" align="center" py="sm" px="xs" style={{ rowGap: "var(--mantine-spacing-xs)", borderBottom: "1px solid var(--rv-border)" }}>
  {/* A fixed status column; no responsive style props (Mantine writes those as a style tag by innerHTML, which Trusted Types blocks). The row wraps on a narrow screen. */}
  <Group gap={8} wrap="nowrap" fz="sm" fw={600} style={{ whiteSpace: "nowrap", flex: "0 0 9.5rem" }}>
   {row.word !== "" && <Box aria-hidden="true" w={8} h={8} style={{ borderRadius: "50%", flexShrink: 0, background: DOT[row.status ?? ""] ?? "var(--rv-text-muted)" }} />}{row.word}
  </Group>
  <Box miw={0} flex="1 1 16rem">
   <Group gap="sm" align="baseline" wrap="wrap" miw={0}>
    <Anchor component={Link} to={row.to} title={row.title} c="var(--rv-text)" fw={500} miw={0} style={{ overflowWrap: "anywhere" }}><VisibleText text={row.title} /></Anchor>
    <Text span size="sm" c="dimmed"><VisibleText text={row.project} /></Text>
   </Group>
   {(row.headline !== "" || row.proofLine !== undefined) && <Text size="sm" c="dimmed" mt={2} style={{ overflowWrap: "anywhere" }}>
    {row.headline !== "" && <VisibleText text={row.headline} />}{row.proofLine !== undefined && <> · <span style={{ fontVariantNumeric: "tabular-nums" }} data-testid="today-proof">{row.proofLine}</span></>}
   </Text>}
  </Box>
  <Group gap="sm" wrap="nowrap" fz="sm" c="dimmed">
   <RelativeTime at={row.updatedAt} />
   {action !== undefined && (action.allowed
    ? <MButton component={Link} size="xs" to={row.to + "?action=" + encodeURIComponent(action.id)} data-testid="today-action"><VisibleText text={action.label} /></MButton>
    : <Text span size="sm" c="dimmed" data-testid="today-action-why-not"><VisibleText text={action.whyNot ?? "Someone else decides this."} /></Text>)}
   {action === undefined && <MButton component={Link} size="xs" variant="default" to={row.to} aria-label={"Open " + row.title}>Open</MButton>}
  </Group>
 </Group>;
}
