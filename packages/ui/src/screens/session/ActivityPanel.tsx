import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { SESSION_ACTIVITY_POLL_MAX_MS, SESSION_ACTIVITY_POLL_MIN_MS, sessionActivityView, type ActivityEvent, type ActivityOperation, type SessionActivityItem } from "@agentx/contracts/web";
import { ApiError } from "../../api/errors.js";
import { firstAnswer, type FirstAnswer } from "../../api/first-answer.js";
import { createSessionActivityApi, type ActivityPage } from "../../api/session-activity.js";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { viewerTime } from "../../design/viewer-time.js";
import { usePageVisible } from "./presence.js";
import { TaskMark } from "./task-marks.js";
import { activityErrorWords } from "../../text/failure-words.js";
import { isTechnicalNote, messageParts, plainNote, promptWords, plainAgentWords, stepWords, withoutRepeatedPlanNotes } from "./stream/rail-words.js";
import { Stack, Text } from "@mantine/core";
import { criticOperations, foldedText, TECHNICAL_DETAIL, TECHNICAL_NOTE } from "./stream/critic-text.js";
import { StepStatusText } from "./SetupFailureNotice.js";
import { steerLead, type SteerLookup } from "./stream/steer-lines.js";

/** The most events the panel keeps; the oldest go first (a tool whose start went still shows how it ended). */
export const ACTIVITY_EVENTS_KEPT = 5_000;
/** A tool's arguments or result this long, or on more than one line, start collapsed. */
export const ACTIVITY_INLINE_MAX = 120;
/** How close to the bottom (in pixels) still counts as following the newest. */
const FOLLOW_SLACK = 24;

type Load = "loading" | "ready" | "unavailable" | "hidden";
/** `retrying`: a read failed for a moment and the panel asks again; `stopped`: a read was refused and the panel waits for Try again. */
type Trouble = "none" | "retrying" | "stopped";
interface State { operations: ActivityOperation[]; events: ActivityEvent[]; active: boolean; load: Load; trouble: Trouble }

/** The events kept after a new page: the old ones, then the new ones not already kept (by operation and sequence), at most ACTIVITY_EVENTS_KEPT. */
export function keepEvents(kept: readonly ActivityEvent[], page: readonly ActivityEvent[]): ActivityEvent[] {
 const seen = new Set(kept.map(event => event.operationId + "\u0000" + String(event.sequence)));
 const fresh = page.filter(event => !seen.has(event.operationId + "\u0000" + String(event.sequence)));
 const all = fresh.length === 0 ? [...kept] : [...kept, ...fresh];
 return all.length > ACTIVITY_EVENTS_KEPT ? all.slice(all.length - ACTIVITY_EVENTS_KEPT) : all;
}

/**
 * The formatter's items with a heading for every step in `operations`, in the order the steps ran: a step that has sent no events yet (or whose events are gone) still shows its heading and status.
 * A step's items stay together; items of a step `operations` does not list follow at the end, as they came.
 */
export function withEveryStep(items: readonly SessionActivityItem[], operations: readonly ActivityOperation[]): SessionActivityItem[] {
 const groups = new Map<string, SessionActivityItem[]>();
 for (const item of items) { const group = groups.get(item.operationId);if (group === undefined) groups.set(item.operationId, [item]);else group.push(item); }
 const listed = new Set(operations.map(operation => operation.operationId));
 return [
  ...operations.flatMap((operation): SessionActivityItem[] => groups.get(operation.operationId) ?? [{ kind: "step", operationId: operation.operationId, sequence: 0, at: operation.createdAt, label: operation.step ?? operation.kind, ...(operation.name === undefined ? {} : { name: operation.name }), status: operation.status }]),
  ...items.filter(item => !listed.has(item.operationId)),
 ];
}

/** How long to wait before the next read: at once after a full page, soon after new events, then less often while nothing happens. */
export function nextWait(page: Pick<ActivityPage, "events" | "full">, wait: number, live = false): number {
 if (page.full) return 0;
 const least = live ? SESSION_ACTIVITY_LIVE_POLL_MIN_MS : SESSION_ACTIVITY_POLL_MIN_MS;
 return page.events.length > 0 ? least : Math.min(SESSION_ACTIVITY_POLL_MAX_MS, Math.max(least, Math.round(wait * 1.5)));
}
/** The shortest wait between two activity reads while the live connection is up (a notice then says when something new came in); without it the contract's own 1 s floor stands. */
export const SESSION_ACTIVITY_LIVE_POLL_MIN_MS = 3_000;

/** Once the panel has shown activity, a read of it with no answer for this long is asked again beside it (a stalled connection never answers, and the loop waits on each read): the panel says it is retrying, the old read is not cancelled, and whichever answers first is used. The first read is never given up on. */
export const ACTIVITY_READ_MAX_MS = 60_000;
const STUCK = Symbol("stuck");
function readWithin<T>(read: Promise<T>, ms: number | undefined): Promise<T | typeof STUCK> {
 if (ms === undefined) return read;
 return new Promise((resolve, reject) => {
  const timer = setTimeout(() => { resolve(STUCK); }, ms);
  read.then(value => { clearTimeout(timer);resolve(value); }, (error: unknown) => { clearTimeout(timer);reject(error instanceof Error ? error : new Error("Read failed")); });
 });
}

/** Code (or Cloud) with no activity route yet. */
const notServed = (error: unknown): boolean => error instanceof ApiError && ((error.status === 501 && error.code === "NOT_ON_CODE_YET") || (error.status === 404 && error.code === "NOT_FOUND" && error.message === "route not found"));
/** The person can't see the session (or it is gone): the page itself says so; the panel shows nothing. */
const notYours = (error: unknown): boolean => error instanceof ApiError && (error.status === 403 || error.status === 404);
/** A failure worth asking again for: the network, or Code or Cloud for a moment. */
const passing = (error: unknown): boolean => !(error instanceof ApiError) || error.status === 0 || error.status === 429 || error.status >= 500;

const clock = (at: string): string => (Number.isNaN(new Date(at).getTime()) ? "" : viewerTime(at, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }));
const firstLine = (text: string): string => text.split(/\r?\n/u).find(line => line.trim() !== "") ?? "";
const short = (text: string): boolean => text.length <= ACTIVITY_INLINE_MAX && !text.includes("\n");
const took = (ms: number | undefined): string => (ms === undefined ? "" : ms < 1_000 ? `${String(Math.round(ms))} ms` : `${(ms / 1_000).toFixed(1)} s`);
const TOOL_WORDS = { running: "Running", done: "Done", failed: "Failed" } as const;

/** A text that may be long: inline when short, else collapsed behind its label. Always text, never markup. */
export function Long({ label, text, className, folded = false, preview = true }: { label: string; text: string; className?: string; folded?: boolean; /** Draw the text's first line beside the label. Off for technical detail: its first line is what a person should not have to read. */ preview?: boolean }) {
 if (text === "") return null;
 if (short(text) && !folded) return <div className={"rv-activity-inline " + (className ?? "")}><span className="rv-muted">{label}</span> <code><VisibleText text={text} /></code></div>;
 return <details className={"rv-activity-more " + (className ?? "")}><summary><span className="rv-muted">{label}</span>{preview && <> <span className="rv-activity-preview"><VisibleText text={firstLine(text)} /></span></>}</summary><pre className="rv-activity-pre"><VisibleText text={text} /></pre></details>;
}

function Item({ item, critic, steers }: { item: SessionActivityItem; critic: boolean; steers?: SteerLookup | undefined }) {
 const at = <time className="rv-activity-time" dateTime={item.at}>{clock(item.at)}</time>, steer = item.kind === "message" && item.role === "user" ? steers?.(item.text) : undefined, folded = steer === undefined ? foldedText(item, critic) : undefined;
 if (folded !== undefined) return <Stack gap={2} data-kind={item.kind}>{at}<Text size="sm"><VisibleText text={folded.summary} /></Text><Long label={TECHNICAL_DETAIL} text={folded.detail} folded preview={false} /></Stack>;
 switch (item.kind) {
  case "step": return <h4 className="rv-activity-step" title={item.label}><VisibleText text={stepWords(item.label, item.name)} />{item.status !== undefined && <span className="rv-muted"> · <StepStatusText label={item.label} status={item.status} /></span>}</h4>;
  case "message":
   // A person's own message to the agent is shown in their words, in the open; Rovara's own prompt is a plain line with its text folded.
   if (item.role === "user") return <div className="rv-activity-row" data-kind={steer === undefined ? "given" : "steer"}>{at}<Stack gap={2}>{steer === undefined ? <><Text size="sm"><VisibleText text={promptWords(item.text)} /></Text><Long label={TECHNICAL_DETAIL} text={item.text} folded preview={false} /></> : <Text size="sm"><strong><VisibleText text={steerLead(steer)} /></strong> <span><VisibleText text={steer.text} /></span></Text>}</Stack></div>;
   return <div className="rv-activity-row" data-kind="message">{at}<div className="rv-activity-body">
    {item.thinking !== undefined && <details className="rv-activity-more rv-activity-thinking"><summary><span className="rv-muted">Thinking</span></summary><pre className="rv-activity-pre"><VisibleText text={plainAgentWords(item.thinking)} /></pre></details>}
    {item.text !== "" && messageParts(item.text).map((part, index) => part.kind === "prose" ? <p key={index} className="rv-activity-text"><VisibleText text={part.text} /></p> : <Long key={index} label={part.label} text={part.text} folded preview={false} />)}
   </div></div>;
  case "tool": return <div className="rv-activity-row" data-kind="tool" data-status={item.status}>{at}<div className="rv-activity-body">
   <div className="rv-activity-tool"><code><VisibleText text={item.name} /></code> <span className="rv-activity-tool-status">{TOOL_WORDS[item.status]}{item.durationMs === undefined ? "" : ` · ${took(item.durationMs)}`}</span></div>
   <Long label="Arguments" text={item.args} />
   {item.result !== undefined && <Long label={item.status === "failed" ? "Error" : "Result"} text={item.result} />}
  </div></div>;
  default: return <div className="rv-activity-row" data-kind={item.kind}>{at}{item.kind === "note" && isTechnicalNote(item.text) ? <Long label={TECHNICAL_NOTE} text={item.text} folded preview={false} />
   : <p className="rv-activity-text"><VisibleText text={item.kind === "note" ? plainNote(item.text) : item.kind === "error" ? activityErrorWords(item.text) : item.text} /></p>}</div>;
 }
}

/**
 * The session's activity as it comes in: polls Rovara Code's activity route a page at a time after the last cursor while `visible`, stops when the session has ended or the route
 * refuses, and says how the reading is going. The task page's panel and the session stream both draw from it.
 */
export function useSessionActivity(id: string, visible: boolean, live = false) {
 const host = useAppHost(), api = useMemo(() => createSessionActivityApi(host), [host]);
 const [state, setState] = useState<State>({ operations: [], events: [], active: true, load: "loading", trouble: "none" });
 const cursor = useRef<string | undefined>(undefined), shown = useRef(false), [retry, setRetry] = useState(0), liveNow = useRef(live);
 useEffect(() => { liveNow.current = live; }, [live]);
 const ended = !state.active, stopped = state.load === "unavailable" || state.load === "hidden" || state.trouble === "stopped";
 useEffect(() => {
  if (!visible || ended || stopped) return;
  let gone = false, timer: ReturnType<typeof setTimeout> | undefined, wait = SESSION_ACTIVITY_POLL_MIN_MS, reads: FirstAnswer<ActivityPage> | undefined;
  const tick = async (): Promise<void> => {
   try {
    // A read that is stuck is not cancelled: the next ask is added beside it and the first answer is used. Nothing is given up on before the first answer.
    const ask = api.read(id, cursor.current);
    if (reads === undefined) { const mine = firstAnswer(ask);reads = mine;const clear = () => { if (reads === mine) reads = undefined; };mine.promise.then(clear, clear); } else reads.add(ask);
    const page = await readWithin(reads.promise, shown.current ? ACTIVITY_READ_MAX_MS : undefined);
    if (gone) return;
    if (page === STUCK) { setState(old => ({ ...old, trouble: "retrying" }));timer = setTimeout(() => { void tick(); }, SESSION_ACTIVITY_POLL_MAX_MS);return; }
    shown.current = true;
    cursor.current = page.cursor ?? cursor.current;
    // A full page means more is waiting, so the panel reads on even when the session has ended.
    setState(old => ({ operations: page.operations.length > 0 ? page.operations : old.operations, events: keepEvents(old.events, page.events), active: page.active || page.full, load: "ready", trouble: "none" }));
    if (!page.active && !page.full) return;
    wait = nextWait(page, wait, liveNow.current);
   } catch (error) {
    if (gone) return;
    if (notServed(error)) { setState(old => ({ ...old, load: "unavailable" })); return; }
    if (notYours(error)) { setState(old => ({ ...old, load: "hidden" })); return; }
    if (!passing(error)) { setState(old => ({ ...old, trouble: "stopped" })); return; }
    setState(old => ({ ...old, trouble: "retrying" }));
    wait = SESSION_ACTIVITY_POLL_MAX_MS;
   }
   timer = setTimeout(() => { void tick(); }, wait);
  };
  void tick();
  return () => { gone = true;if (timer !== undefined) clearTimeout(timer); };
 }, [api, id, visible, ended, stopped, retry]);

 // A step's own status ("Step running.") is on its heading already; the line itself says nothing a person needs.
 const items = useMemo(() => withoutRepeatedPlanNotes(withEveryStep(sessionActivityView(state.events, state.operations).filter(item => item.kind !== "status"), state.operations)), [state.events, state.operations]);
 const again = useCallback(() => { setState(old => ({ ...old, trouble: "none" }));setRetry(n => n + 1); }, []);
 return { state, items, ended, retry: again };
}

/**
 * #379: what the task's agent is doing, as it does it: each step, the agent's messages, each tool call and how it ended, retries, notes and errors, oldest at the top. It reads the activity a page at a time
 * after the cursor it was given (soon after new events, less often while quiet, at once while pages come back full), follows the newest unless the person has scrolled up, stops when the session has ended,
 * and catches up from the last cursor when the person comes back to the tab. Every text came from the model or the repository and is shown as text only.
 */
export function ActivityPanel({ id, steers, onUserMessage }: { id: string; /** Called once the feed holds a message to the agent (a person's steer is one of them): the page then reads the session's messages to tell whose it is. */ onUserMessage?: (() => void) | undefined; /** Finds a person's own message to the agent among the user messages (from the session's messages the page already holds): the feed reads it in their words, with who sent it. */ steers?: SteerLookup | undefined }) {
 const [open, setOpen] = useState(true), page = usePageVisible();
 const { state, items, ended, retry: retryRead } = useSessionActivity(id, page && open);
 const box = useRef<HTMLDivElement>(null), following = useRef(true), [behind, setBehind] = useState(false);
 const onScroll = useCallback(() => { const el = box.current;if (el === null) return;following.current = el.scrollHeight - el.scrollTop - el.clientHeight <= FOLLOW_SLACK;if (following.current) setBehind(false); }, []);
 const toNewest = useCallback(() => { const el = box.current;if (el === null) return;el.scrollTop = el.scrollHeight;following.current = true;setBehind(false); }, []);
 const hasUserMessage = items.some(item => item.kind === "message" && item.role === "user");
 useEffect(() => { if (hasUserMessage) onUserMessage?.(); }, [hasUserMessage, onUserMessage]);
 useLayoutEffect(() => { if (items.length === 0) return;if (following.current) { const el = box.current;if (el !== null) el.scrollTop = el.scrollHeight; } else setBehind(true); }, [items]);

 if (state.load === "hidden") return null;
 const critics = criticOperations(items);
 const summary = state.load === "unavailable" ? "Not on this Rovara Code yet" : ended ? "The session has ended" : state.load === "ready" ? "Live: steps, messages and tool calls" : "Steps, messages and tool calls";
 return <details className="rv-task-section rv-activity" open={open} onToggle={event => { setOpen(event.currentTarget.open); }} data-testid="activity">
  <summary><TaskMark kind="chevron" /><strong>What the agent is doing</strong><span className="rv-task-section-summary">{summary}</span></summary>
  <div className="rv-task-section-body">
  {state.load === "unavailable" ? <p className="rv-muted">Live activity isn't on this Rovara Code yet.</p>
   : state.load === "loading" ? (state.trouble === "none" ? <p className="rv-muted">Loading the agent's activity.</p> : null)
   : items.length === 0 ? <p className="rv-muted" data-testid="activity-empty">{ended ? "No activity was recorded for this session. Rovara keeps it for 14 days." : "Nothing yet. The agent's steps, messages and tool calls appear here as it works."}</p>
   : <div ref={box} className="rv-activity-log" role="log" aria-label="Agent activity" tabIndex={0} onScroll={onScroll} data-testid="activity-log">{items.map(item => <Item key={item.operationId + ":" + String(item.sequence) + ":" + item.kind} item={item} steers={steers} critic={critics.has(item.operationId)} />)}</div>}
  {behind && <Button variant="quiet" onClick={toNewest}>Show newest</Button>}
  {state.trouble === "stopped" && <div role="alert" className="rv-activity-error"><p>Couldn't load what the agent is doing.</p><Button onClick={retryRead}>Try again</Button></div>}
  {state.load !== "unavailable" && <p className="rv-muted rv-activity-foot" data-testid="activity-state">{ended ? "The session has ended." : state.trouble === "retrying" ? "Couldn't reach Rovara for a moment. Trying again." : state.load === "ready" && state.trouble === "none" ? (page ? "Live. New steps appear within a few seconds." : "Paused while this tab is in the background.") : ""}</p>}
  </div>
 </details>;
}
