// The task page's Activity tab (owner 12-12: the Cursor-like live view, back on the new page with a toggle). By default it lists Rovara's step lines (mock 08). The "Live" switch shows the full
// stream as it happens, drawn by the same renderer: the agent's thoughts and words, each tool call with how long it took, the files it read and edited, the commands it ran, retries and notes,
// approvals and the person's own messages to the agent. It follows the newest line unless the person scrolled up, then offers "N new updates". A prompt Rovara gave the agent, a tool call's raw
// arguments and its output stay behind a per-line Details fold, drawn only once pressed. Everything shown was redacted by Rovara Code before it was sent and is drawn as text (the agent's prose as
// markdown without HTML or images, and a link drawn as its own address: clickable only when the text shown is that address). The person's choice of Live is kept in this browser.
import { useCallback, useEffect, useEffectEvent, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Box, Button, Code, Flex, Group, Stack, Switch, Text } from "@mantine/core";
import type { SessionActivityItem } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../../host.js";
import { SafeMarkdown } from "../../design/SafeMarkdown.js";
import { VisibleText } from "../../design/VisibleText.js";
import { viewerTime } from "../../design/viewer-time.js";
import { useSessionTimeline } from "../../api/sessions.js";
import { useSessionIdentity } from "../../api/session-safety.js";
import { activityErrorWords } from "../../text/failure-words.js";
import { useSessionActivity } from "../session/session-activity.js";
import { activityKey, failureLine, isStepStatusLine, isTechnicalNote, NO_REPOS, plainAgentWords, plainEventText, plainNote, promptWords, repoNamesOf, rovaraWords, shownParts, stepWords, toolSummary, type RepoNames } from "../session/stream/rail-words.js";
import { criticOperations, failedSteps, foldedText, internalFailureWords, isNotFoundMiss, isNothingFound, NOTHING_FOUND_WORDS, retriedFailures, TECHNICAL_NOTE, TOOL_MISUSE_WORDS, toolMisuse } from "../session/stream/critic-text.js";
import { steerLead, steerLookup, type SteerLookup } from "../session/stream/steer-lines.js";
import { tabular } from "./links.js";

/** Where this browser keeps the person's choice of Live ("1" on, "0" off). */
export const LIVE_CHOICE_KEY = "rovara.taskActivity.live";
export const LIVE_HELP = "Shows the agent's thoughts, tool calls and commands as they happen.";

/** The person's choice of Live, kept per browser. Storage that is blocked keeps the choice for this page only. */
export function useLiveChoice(host: Pick<AppHost, "storage">): [boolean, (on: boolean) => void] {
 const [live, setLive] = useState(() => { try { return host.storage.get(LIVE_CHOICE_KEY) === "1"; } catch { return false; } });
 const choose = useCallback((on: boolean) => { setLive(on);try { host.storage.set(LIVE_CHOICE_KEY, on ? "1" : "0"); } catch { /* Kept for this page only. */ } }, [host]);
 return [live, choose];
}

const STEP_STATUS: Record<string, string> = { succeeded: "done", completed: "done", complete: "done", done: "done", failed: "didn't finish", interrupted: "didn't finish", running: "running", queued: "waiting", accepted: "waiting", cancelled: "stopped", canceled: "stopped" };
const stepStatus = (status: string): string => STEP_STATUS[status.trim().toLowerCase()] ?? status.trim().toLowerCase();
const clock = (at: string, seconds = false): string => (Number.isNaN(new Date(at).getTime()) ? "" : viewerTime(at, { hour: "2-digit", minute: "2-digit", ...(seconds ? { second: "2-digit" } : {}), hour12: false }));
/** A note in the task page's words: a model switch reads "Continuing on GLM 4.7." (the page never says "Switched AI model", banned-words.ts). */
const noteWords = (text: string): string => plainNote(text).replace(/^Switched AI model to /u, "Continuing on ");
const took = (ms: number | undefined): string => (ms === undefined ? "" : ms < 1_000 ? `${String(Math.round(ms))} ms` : `${(ms / 1_000).toFixed(1)} s`);

type TimelineEvent = ReturnType<typeof useSessionTimeline>["events"][number];
/** One line of the stream: an activity item, or a line of the task's own timeline (an approval, a stage, a person stopping or retrying the task). */
export type StreamLine = { kind: "item"; key: string; at: string; item: SessionActivityItem } | { kind: "event"; key: string; at: string; text: string; error: boolean };

/**
 * The task's timeline lines the stream shows beside the activity: a person's own action (an approval, a take-over, a stop, a retry; never a comment or a steer, which the activity already
 * says in their words), and Code's progress and error lines, except a step's status (the step line says it) and a line the activity already says.
 */
export function timelineLines(events: readonly TimelineEvent[], items: readonly SessionActivityItem[]): StreamLine[] {
 const said = new Set(items.flatMap(item => (item.kind === "note" || item.kind === "error" ? [item.text.trim().toLowerCase()] : [])));
 return events.flatMap((event): StreamLine[] => {
  const text = event.text.trim(), member = event.actor?.kind === "member", kind = event.codeKind;
  if (text === "" || event.type === "comment" || event.type === "steer" || kind === "tool" || kind === "message") return [];
  if (!member && kind !== "progress" && kind !== "error") return [];
  if (isStepStatusLine(text) || said.has(text.toLowerCase())) return [];
  return [{ kind: "event", key: "t:" + event.eventId, at: event.at, text, error: kind === "error" }];
 });
}

/** The activity in its order, with each timeline line placed before the first activity line that came after it. */
export function mergeLines(items: readonly SessionActivityItem[], events: readonly StreamLine[]): StreamLine[] {
 const later = [...events].sort((a, b) => a.at.localeCompare(b.at)), out: StreamLine[] = [];
 let next = 0;
 for (const item of items) {
  while (next < later.length && Date.parse(later[next]!.at) <= Date.parse(item.at)) out.push(later[next++]!);
  out.push({ kind: "item", key: "a:" + activityKey(item), at: item.at, item });
 }
 return [...out, ...later.slice(next)];
}

/** A Details fold (the task page's one word for it; never "Full text", banned-words.ts): what is inside is not drawn (nor found by a reader scanning the page) until it is pressed. */
export function DetailsFold({ label = "Details", children }: { label?: string; children: ReactNode }) {
 const [open, setOpen] = useState(false), id = useId();
 return <Box data-fold>
  <Button variant="subtle" size="compact-xs" px={4} c="dimmed" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => { setOpen(value => !value); }}>{label}</Button>
  {open && <Stack id={id} gap={4} mt={4}>{children}</Stack>}
 </Box>;
}
const Raw = ({ text }: { text: string }) => <Code block fz="xs" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 320, overflow: "auto" }}><VisibleText text={text} /></Code>;

interface LineContext { critics: ReadonlySet<string>; failedOps: ReadonlySet<string>; retried: ReadonlySet<string>; steers: SteerLookup | undefined; repos: RepoNames }

/** One tool call as a person reads it: what it did and how long it took (or how it failed, with the failure's own first line), and its arguments and result behind Details. */
function ToolLine({ item, context }: { item: Extract<SessionActivityItem, { kind: "tool" }>; context: LineContext }) {
 // A look-up that found nothing, a misused tool the agent recovered from, or a failed try the agent then repeated successfully is not a task error: it reads grey.
 const failed = item.status === "failed", result = item.result ?? "", miss = failed && isNotFoundMiss(item.name, result, item.args), nothing = miss && isNothingFound(item.name, result, item.args);
 const misuse = failed && !context.failedOps.has(item.operationId) ? toolMisuse(result) : undefined, retried = failed && context.retried.has(activityKey(item)), muted = miss || misuse !== undefined || retried;
 const status = failed ? (nothing ? NOTHING_FOUND_WORDS : miss ? "Not found" : misuse !== undefined ? "Not used" : retried ? "Failed, then retried" : "Failed") : item.status === "running" ? "Running" : "Done";
 const slip = failed && result !== "" ? internalFailureWords(result) ?? (misuse === undefined ? undefined : TOOL_MISUSE_WORDS[misuse]) : undefined;
 return <Stack gap={2}>
  <Group gap={8} wrap="wrap" align="baseline">
   <Text span size="sm"><VisibleText text={toolSummary(item.name, item.args, context.repos)} /></Text>
   <Text span size="xs" c={failed && !muted ? "red" : "dimmed"} style={tabular} data-testid="tool-meta">{[status, took(item.durationMs)].filter(part => part !== "").join(" · ")}</Text>
  </Group>
  {failed && !nothing && result !== "" && <Text size="xs" c={muted ? "dimmed" : "red"}><VisibleText text={slip ?? failureLine(result)} /></Text>}
  {(item.args !== "" || result !== "") && <DetailsFold>
   <Text size="xs" c="dimmed">Tool: <VisibleText text={item.name} /></Text>
   {item.args !== "" && <><Text size="xs" c="dimmed">Arguments</Text><Raw text={item.args} /></>}
   {result !== "" && <><Text size="xs" c="dimmed">{failed && !nothing ? "Error" : "Result"}</Text><Raw text={result} /></>}
  </DetailsFold>}
 </Stack>;
}

/** What one activity item says. Returns null for a message that has nothing left to show (only the plan's JSON, which the Plan tab reads). */
function ItemBody({ item, context }: { item: SessionActivityItem; context: LineContext }): ReactNode {
 const steer = item.kind === "message" && item.role === "user" ? context.steers?.(item.text) : undefined, folded = steer === undefined ? foldedText(item, context.critics.has(item.operationId)) : undefined;
 if (steer !== undefined) return <Text size="sm"><Text span inherit fw={600}><VisibleText text={steerLead(steer)} /></Text> <VisibleText text={steer.text} /></Text>;
 if (folded !== undefined) return <Stack gap={2}><Text size="sm"><VisibleText text={folded.summary} /></Text><DetailsFold label="Details"><Raw text={folded.detail} /></DetailsFold></Stack>;
 switch (item.kind) {
  case "step": return <Text size="sm" fw={600}><VisibleText text={stepWords(item.label, item.name)} />{item.status !== undefined && <Text span inherit fw={400} c="dimmed"> · {stepStatus(item.status)}</Text>}</Text>;
  case "message": {
   // Rovara's own prompt to the agent: one plain line, its text behind Details.
   if (item.role === "user") return <Stack gap={2}><Text size="sm" c="dimmed"><VisibleText text={promptWords(item.text)} /></Text><DetailsFold label="Details"><Raw text={item.text} /></DetailsFold></Stack>;
   const parts = shownParts(item.text), thought = item.thinking !== undefined && item.thinking !== "";
   if (parts.length === 0 && !thought) return null;
   return <Stack gap={4}>
    {thought && <DetailsFold label="Thought"><Raw text={plainAgentWords(item.thinking ?? "")} /></DetailsFold>}
    {parts.map((part, index) => part.kind === "prose" ? <Box key={index} fz="sm" style={{ overflowWrap: "anywhere" }} data-testid="activity-prose"><SafeMarkdown markdown={part.text} linkMode="address" /></Box> : <DetailsFold key={index} label={part.label}><Raw text={part.text} /></DetailsFold>)}
   </Stack>;
  }
  case "tool": return <ToolLine item={item} context={context} />;
  case "note": return isTechnicalNote(item.text) ? <DetailsFold label={TECHNICAL_NOTE}><Raw text={item.text} /></DetailsFold> : <Text size="sm" c="dimmed"><VisibleText text={noteWords(item.text)} /></Text>;
  case "error": return <Text size="sm" c="red"><VisibleText text={activityErrorWords(item.text)} /></Text>;
  default: return <Text size="sm" c="dimmed"><VisibleText text={item.text} /></Text>;
 }
}

/** One row of the Activity tab, for a step line and a live line alike: the time on the left, what happened on the right (mock 08). */
function Line({ line, context }: { line: StreamLine; context: LineContext }) {
 const body = line.kind === "item" ? <ItemBody item={line.item} context={context} /> : <Text size="sm" {...(line.error ? { c: "red" } : {})}><VisibleText text={plainEventText(rovaraWords(line.text))} /></Text>;
 if (body === null) return null;
 const time = clock(line.at), kind = line.kind === "item" ? (line.item.kind === "message" && line.item.role === "user" ? (context.steers?.(line.item.text) === undefined ? "given" : "steer") : line.item.kind) : "event";
 return <Flex component="li" gap={12} align="baseline" py={4} data-kind={kind} {...(line.kind === "item" && line.item.kind === "tool" ? { "data-status": line.item.status } : {})}>
  <Text component="time" dateTime={line.at} title={clock(line.at, true)} size="xs" c="dimmed" miw={40} style={{ ...tabular, flex: "none" }}>{time}</Text>
  <Box miw={0} style={{ flex: 1 }}>{body}</Box>
 </Flex>;
}

/**
 * Starts at the newest line when the page opens with Live on, then follows the newest line while the end of the list is on screen; once the person scrolls up it stays put and counts the lines that came in, for a jump back down. The page scrolls, not a box (mock 08).
 */
function useFollow(count: number, on: boolean) {
 const end = useRef<HTMLDivElement>(null), [atEnd, setAtEnd] = useState(false), [unseen, setUnseen] = useState(0), seen = useRef(count);
 useEffect(() => {
  const target = end.current;
  if (!on || target === null || typeof IntersectionObserver === "undefined") return;
  const observer = new IntersectionObserver(entries => { const visible = entries.some(entry => entry.isIntersecting);setAtEnd(visible);if (visible) setUnseen(0); });
  observer.observe(target);return () => { observer.disconnect(); };
 }, [on]);
 const wasOn = useRef(on);
 useLayoutEffect(() => {
  // The first lines read, and the lines Live adds when it is turned on, are not "new": only lines that came in while the person watched are counted.
  const first = seen.current === 0, added = first || wasOn.current !== on ? 0 : count - seen.current;seen.current = count;wasOn.current = on;
  // A page opened with Live already on starts at the newest line.
  if (on && first && count > 0) { end.current?.scrollIntoView?.({ block: "end" });return; }
  if (!on || added <= 0) return;
  if (atEnd) end.current?.scrollIntoView?.({ block: "end" });else setUnseen(old => old + added);
 }, [count, atEnd, on]);
 const jump = useCallback(() => { end.current?.scrollIntoView?.({ block: "end", behavior: "smooth" });setUnseen(0); }, []);
 return { end, unseen: on && !atEnd ? unseen : 0, jump };
}

/**
 * The Activity tab. `version` is the task view's version: when it changes (an approval, a message, a stop) the timeline lines Live shows are read again, so Live adds no poll of its own; the activity
 * keeps its own reading (soon after new events, less often while quiet, paused while the tab is in the background). A person who may not see the session sees nothing here.
 */
export function ActivityPanel({ sessionId, visible, version, repositories = [] }: { sessionId: string; visible: boolean; version?: number | string | undefined; repositories?: readonly string[] }) {
 const host = useAppHost(), [live, setLive] = useLiveChoice(host), helpId = useId();
 const { state, items, ended, retry } = useSessionActivity(sessionId, visible);
 const ready = state.load === "ready";
 const identity = useSessionIdentity(host, live && ready), timeline = useSessionTimeline(sessionId, live && ready && visible);
 const reloadTimeline = useEffectEvent(() => timeline.reload().catch(() => undefined));
 const shownVersion = useRef(version);
 useEffect(() => { if (shownVersion.current === version) return;shownVersion.current = version;if (live && ready) void reloadTimeline(); }, [version, live, ready]);
 const repoKey = repositories.join("\u0000"), repos = useMemo(() => (repoKey === "" ? NO_REPOS : repoNamesOf(repoKey.split("\u0000"))), [repoKey]);
 const steers = useMemo(() => (live ? steerLookup(timeline.messages, identity.data?.personId) : undefined), [live, timeline.messages, identity.data]);
 const context = useMemo<LineContext>(() => ({ critics: criticOperations(items), failedOps: failedSteps(items), retried: retriedFailures(items), steers, repos }), [items, steers, repos]);
 const lines = useMemo(() => (live ? mergeLines(items, timelineLines(timeline.events, items)) : mergeLines(items.filter(item => item.kind === "step"), [])), [live, items, timeline.events]);
 // What is followed and counted is the agent's own activity; a timeline line read beside it (an approval) is placed where it happened, never counted as new.
 const shownItems = useMemo(() => lines.filter(line => line.kind === "item").length, [lines]);
 const { end, unseen, jump } = useFollow(shownItems, live);
 const turn = (on: boolean) => { setLive(on);if (on) requestAnimationFrame(() => { end.current?.scrollIntoView?.({ block: "end" }); }); };

 if (state.load === "hidden") return null;
 const empty = ended ? "No activity was recorded for this session. Rovara keeps it for 14 days." : live ? "Nothing yet. The agent's steps, messages and tool calls appear here as it works." : "No steps yet.";
 const foot = ended ? "The session has ended." : state.trouble === "retrying" ? "Couldn't reach Rovara for a moment. Trying again." : ready && state.trouble === "none" ? (visible ? "Live. New steps appear within a few seconds." : "Paused while this tab is in the background.") : "";
 return <Stack gap={8} pt={12} data-testid="task-view-activity">
  <Flex align="center" justify="space-between" gap={12} wrap="wrap">
   <Switch size="sm" label="Live" checked={live} onChange={event => { turn(event.currentTarget.checked); }} aria-describedby={helpId} data-testid="activity-live" />
   <Text id={helpId} size="xs" c="dimmed">{LIVE_HELP}</Text>
  </Flex>
  {state.load === "unavailable" ? <Text size="sm" c="dimmed">Live activity isn't on this Rovara Code yet.</Text>
   : state.load === "loading" ? (state.trouble === "none" ? <Text size="sm" c="dimmed" role="status">Loading the activity…</Text> : null)
   : lines.length === 0 ? <Text size="sm" c="dimmed" data-testid="activity-empty">{empty}</Text>
   : <Box component="ol" m={0} p={0} style={{ listStyle: "none" }} role={live ? "log" : undefined} aria-label={live ? "Agent activity, live" : "Steps"} data-testid="activity-log" data-live={live ? "on" : "off"}>{lines.map(line => <Line key={line.key} line={line} context={context} />)}</Box>}
  <div ref={end} />
  {unseen > 0 && <Flex justify="center" pos="sticky" bottom={12}><Button size="xs" radius="xl" onClick={jump} data-testid="activity-jump">{unseen === 1 ? "1 new update" : String(unseen) + " new updates"} ↓</Button></Flex>}
  {state.trouble === "stopped" && <Group role="alert" gap={12}><Text size="sm">Couldn't load what the agent is doing.</Text><Button size="xs" variant="default" onClick={retry}>Try again</Button></Group>}
  {live && state.load !== "unavailable" && foot !== "" && <Text size="xs" c="dimmed" data-testid="activity-state">{foot}</Text>}
 </Stack>;
}
