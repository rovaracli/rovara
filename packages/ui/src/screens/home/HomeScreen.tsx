import { Box, Flex, Group, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useAppHost } from "../../host.js";
import { createRealtimeClient } from "../../realtime/client.js";
import { createNoticeInvalidator } from "../../realtime/invalidate.js";
import { Suspense, lazy, useEffect, useRef } from "react";
import { useHome } from "../../api/home.js";
import { homeCardsToDraw, tasksUnread, useNeedsYou } from "../../api/needs-you.js";
import { ApiError } from "../../api/errors.js";
import { lessonsOff, notServed } from "../../api/learned-read.js";
import { useAnnounce } from "../../design/Announcer.js";
import { Button } from "../../design/Button.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { PageHeader } from "../../design/PageHeader.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import { CountChip } from "../../design/CountChip.js";
import { homeCountWords } from "../../shell/count-words.js";
import { HomeCard } from "./HomeCard.js";
import { useNav } from "../account/use-nav.js";
// Decision cards load after the first paint: they bring the cards, the tabs and their contracts, which no other first-page view needs.
const NeedsYou = lazy(async () => ({ default: (await import("./NeedsYou.js")).NeedsYou }));
// The empty state is in the same lazy chunk: it must know whether decision cards wait, and reading them would bring their contracts into the first page.
const NothingNeedsYou = lazy(async () => ({ default: (await import("./NeedsYou.js")).NothingNeedsYou }));
// Understand's questions on the person's own tasks, answered on Home (Code #1057's round on the list row), after the first paint.
const HomeQuestions = lazy(async () => ({ default: (await import("./HomeQuestions.js")).HomeQuestions }));
// Guided onboarding PR 9: "Finish setting up" cards and the no-project empty state, after the first paint.
const FinishSetup = lazy(async () => ({ default: (await import("./FinishSetup.js")).FinishSetup }));
// Guided onboarding PR 13: the teammate's welcome and the admins' "connection needs attention" cards, after the first paint.
const TeammateWelcome = lazy(async () => ({ default: (await import("./TeammateWelcome.js")).TeammateWelcome }));
const IntegrationNoticeCards = lazy(async () => ({ default: (await import("../connect/integration-notices.js")).IntegrationNoticeCards }));
// The tasks the person was added to load after the first paint too (web task channel K4).
const NeedsYouMore = lazy(async () => ({ default: (await import("./NeedsYouMore.js")).NeedsYouMore }));
const InvolvedHome = lazy(async () => ({ default: (await import("./InvolvedHome.js")).InvolvedHome }));
import "./home.css";
function HomeNotices() { const nav = useNav(), host = useAppHost();return <IntegrationNoticeCards admin={host.kind === "web" && (nav?.me.orgRole === "owner" || nav?.me.orgRole === "admin")} />; }
export function HomeScreen() {
 return <MantineDesktopArea><HomeContent /></MantineDesktopArea>;
}

function HomeContent() {
 const host = useAppHost(), query = useQueryClient(), home = useHome(), announce = useAnnounce(), previous = useRef<Array<{ cardId: string; title: string }> | undefined>(undefined);
 const wide = useMediaQuery("(min-width: 1120px)", false, { getInitialValueInEffect: false });
 const { needs, tasks, lessons } = useNeedsYou(), sentAll = home.isError ? undefined : home.data?.cards;
 // A task the person hid (Inbox: Dismiss, Snooze) is not drawn on Home either, nor is its Home card.
 const sent = sentAll === undefined || needs === undefined || needs.hiddenRows.length === 0 ? sentAll : sentAll.filter(card => !needs.hiddenRows.some(row => row.task.sessionId !== undefined && row.task.sessionId === card.sessionId));
 // One count and one list for Home, Inbox and the sidebar (api/needs-you.ts): a task that has its own decision card or question is not drawn twice.
 const cards = sent === undefined ? undefined : needs === undefined ? sent : homeCardsToDraw(sent, needs.rows), total = needs?.count ?? home.data?.total ?? 0, hidden = needs?.hidden ?? 0, ready = cards !== undefined;
 useEffect(() => { if (!ready) return;const invalidator = createNoticeInvalidator(query), realtime = createRealtimeClient(host, { onNotice: notice => invalidator.notice(notice), onStatus: () => undefined, onReset: () => invalidator.reset() });realtime.start();return () => { realtime.stop();invalidator.stop(); }; }, [host, query, ready]);
 useEffect(() => {
 if (cards === undefined) return;
 for (const card of previous.current ?? []) if (!cards.some(next => next.cardId === card.cardId)) announce(card.title + " no longer needs you");
 previous.current = cards;
 }, [cards, announce]);
 return <section className="rv-home" data-testid="home">
  <PageHeader title="Home" {...(cards !== undefined && needs !== undefined && total > 0 ? { meta: <CountChip words={homeCountWords(total)} testId="home-count-label" /> } : {})} />
  <Suspense fallback={null}><TeammateWelcome /></Suspense>
  <Suspense fallback={null}><HomeNotices /></Suspense>
  <Flex direction={wide ? "row" : "column"} gap="xl" align="flex-start">
   <Box flex={wide ? "1 1 0" : undefined} w={wide ? undefined : "100%"} miw={0} className="rv-home-attention">
    <Suspense fallback={null}><NeedsYou showRetry={!home.isError} /></Suspense>
    <Suspense fallback={null}><HomeQuestions /></Suspense>
    {home.isPending && <div data-testid="home-loading"><Text size="sm" c="dimmed" role="status" mb="xs">Loading your work…</Text><Skeleton label="Loading what needs you" /></div>}
    {home.isError && <div className="rv-home-error" role="alert" data-testid="load-error"><p><VisibleText text={home.error instanceof ApiError ? home.error.message : "Couldn't load what needs you. Try again."} /></p><Button onClick={() => { void home.refetch(); }}>Try again</Button></div>}
    {tasksUnread(tasks) && <Stack gap="xs" align="flex-start" role="alert" data-testid="tasks-load-error"><Text size="sm">Couldn't load your tasks, so this list may be missing some. It is not a confirmed all-clear.</Text><Button onClick={() => { void tasks.refetch(); }}>Try again</Button></Stack>}
    {lessons.isError && !lessonsOff(lessons.error) && !notServed(lessons.error) && <Group gap="xs" data-testid="lessons-load-note"><Text size="sm" c="dimmed">Lessons needing your review could not be loaded. This does not mean there are none.</Text><Button variant="quiet" onClick={() => { void lessons.refetch(); }}>Reload lessons</Button></Group>}
    {cards !== undefined && needs !== undefined && total === 0 && <Suspense fallback={null}><NothingNeedsYou /></Suspense>}
    {cards !== undefined && cards.length > 0 && <ol className="rv-attention-list" aria-label="What needs you">{cards.map(card => <HomeCard key={card.cardId} card={card} />)}</ol>}
    {needs !== undefined && <Suspense fallback={null}><NeedsYouMore needs={needs} homeCards={sent ?? []} /></Suspense>}
    {cards !== undefined && hidden > 0 && <div><p className="rv-muted">Showing {total - hidden} of {total}</p><Button onClick={() => { void home.refetch(); }}>Try again</Button></div>}
    {ready && <Suspense fallback={null}><InvolvedHome /></Suspense>}
   </Box>
   <Suspense fallback={null}><FinishSetup compact={wide} /></Suspense>
  </Flex>
 </section>;
}
