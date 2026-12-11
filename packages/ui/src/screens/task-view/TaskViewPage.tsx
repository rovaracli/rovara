// ONE-PLAN 1210 (PLAN.md 7.6 and 7.7): the task page, as one piece, from Code's task view. It answers three questions in order: what to do now (the action box: verdict, one primary action, the proof
// in one line), what was asked and what changed, and is it proven (the Proof tab). Activity comes last. The page computes no status, stage or action of its own (P1); it renders the view.
import { MachineStartNote } from "./MachineStartNote.js";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { OneTaskView, TaskViewAction } from "@agentx/contracts/web";
import { Tabs } from "../../design/Tabs.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";
import { useActionDoor, useTaskView } from "../../api/task-view.js";
import { ApiError } from "../../api/errors.js";
import { usePageVisible } from "../session/presence.js";
import { safeExternalUrl } from "../../text/links.js";
import { TaskMessageBox } from "../session/stream/TaskMessages.js";
import { ASK_FOR_CHANGES_LABEL, MESSAGE_LABEL } from "../session/stream/task-message-words.js";
import { ActionBox, StageTrack, decidesHere, StatusPill, needsWords, type Presser } from "./parts.js";
import { actionLinkOf, useSafeLink } from "./links.js";
import { PlanCardBox } from "./PlanCard.js";
import { DraftReady } from "./DraftReady.js";
import { cardUnavailableOf, planCardOf } from "./plan-card.js";
import { PictureViewer } from "./pictures.js";
import { ActivityPanel, ChangePanel, PlanPanel, ProofPanel } from "./panels.js";
import { agoWords, moneyLine, overrideLine, overridesOf, sourceWords } from "./words.js";
import "./task-view.css";

type Tab = "change" | "proof" | "plan" | "activity";
/**
 * The tab a task opens on (mocks 01, 06, 08): the activity while a plan card waits (the card above already holds the plan) and while the task works (nothing to decide, so the activity fills the page); the plan when a plan waits and Code
 * sent no card (not while the machine starts); the proof when the pull request is ready to merge or the task stopped on its proof; else what changed.
 */
export function firstTab(view: OneTaskView): Tab {
 if (planCardOf(view) !== undefined || (view.status === "working" && !decidesHere(view))) return "activity";
 if (view.stage === "plan" && !startingMachine(view)) return "plan";
 if (view.wait?.code === "READY_TO_MERGE" || (view.status === "stopped" && view.stage === "proof")) return "proof";
 return "change";
}

/**
 * The address a press that only opens something goes to. Any action that carries an `href` is a link (add a secret, reconnect GitHub, open the pull request): it opens that address and never posts. An action with no
 * `href` that is "open the pull request" (an older Code) opens the task's own pull request. `undefined`: this press is not a link.
 */
function openOnly(action: TaskViewAction, view: OneTaskView, origin: string): string | undefined {
 if (action.href !== undefined) {
  const href = actionLinkOf(action.href, origin);
  if (href === undefined) throw new ApiError(400, "LINK_NOT_OPENED", "That link can't be opened from here.");
  return href;
 }
 if (action.id !== "pull-request.open") return undefined;
 const pr = view.prs.find(entry => entry.state === "open" || entry.state === "draft") ?? view.prs[0];
 return pr === undefined ? undefined : safeExternalUrl(pr.url);
}

/** Queued with no step started and not waiting in a line (Code's own wait says that): a machine is starting. Code sends no booting phase, so this is the page's one inference, and it only adds a line. */
const IN_LINE = new Set(["QUEUED_CAPACITY", "TASK_LIMIT_REACHED"]);
/** Members a newer Code adds to the view (Code #2061), read tolerantly: absent means this Code does not say. */
const flag = (view: object, key: "firstStepStarted" | "canMessage"): boolean | undefined => { const value = (view as Record<string, unknown>)[key]; return typeof value === "boolean" ? value : undefined; };
/**
 * A machine is starting: Code says no step has started yet (`firstStepStarted: false`) on a task that has not ended. An older Code that does not say: queued, and not waiting in a line
 * (Code's own wait says that), is the one inference, and it only adds a line.
 */
export const startingMachine = (view: Pick<OneTaskView, "status" | "wait">): boolean => {
 const started = flag(view, "firstStepStarted");
 if (started !== undefined) return !started && view.status !== "done" && view.status !== "stopped" && !(view.wait !== undefined && IN_LINE.has(view.wait.code));
 return view.status === "queued" && !(view.wait !== undefined && IN_LINE.has(view.wait.code));
};
/** Whether this reader may message Rovara: Code's `canMessage` when it says, else the earlier rule (working or needs you). */
export const offersMessage = (view: Pick<OneTaskView, "status">): boolean => flag(view, "canMessage") ?? (view.status === "working" || view.status === "needs_you");

export function TaskViewPage({ view, sessionId, visible, behind, onRefresh, now }: { view: OneTaskView; sessionId: string; visible: boolean; behind: boolean; onRefresh: () => void; now?: Date }) {
 const host = useAppHost(), door = useActionDoor(sessionId), link = useSafeLink();
 // A task whose machine is still starting opens on what was asked: no plan of its own has been made yet, so the line is never shown beside an earlier plan.
 const [tab, setTab] = useState<Tab>(() => firstTab(view)), [picture, setPicture] = useState<number>();
 const box = useRef<HTMLDivElement>(null), tabsRef = useRef<HTMLDivElement>(null);
 useEffect(() => { host.setTitle?.(visibleText(view.title) + " · Rovara");return () => host.setTitle?.("Rovara"); }, [host, view.title]);
 const presser: Presser = {
  refuses: action => action.href !== undefined && actionLinkOf(action.href, host.origin) === undefined,
  press: async (action, confirmed, extras) => {
   const href = openOnly(action, view, host.origin);
   if (href !== undefined) { host.openExternal(href);return undefined; }
   const answer = await door(action.id, view.version, crypto.randomUUID(), confirmed === true, extras);
   const next = answer.href === undefined ? undefined : link(answer.href);
   if (next !== undefined) host.openExternal(next);
   return answer;
  },
 };
 // A press that needs the person's own words (request changes, answer) goes to the message box, which is the action door's text path (5.6).
 // While a card asks for a decision the box is not on the page until "Ask for changes" (or another press that needs words) is pressed; it then opens under the card and takes focus.
 const [asked, setAsked] = useState(false), focusBox = useRef(false);
 const toWords = useCallback(() => { focusBox.current = true;setAsked(true);box.current?.querySelector("textarea")?.focus(); }, []);
 const toProof = useCallback(() => { setTab("proof");tabsRef.current?.scrollIntoView({ block: "start" }); }, []);
 const toPlan = useCallback(() => { setTab("plan");tabsRef.current?.scrollIntoView({ block: "start" }); }, []);
 const card = planCardOf(view), unavailable = cardUnavailableOf(view);
 const money = moneyLine(view.cost), from = sourceWords(view.source.kind), sourceLink = link(view.source.link);
 const asks = [view.action, ...view.secondary].some(action => action !== undefined && needsWords(action));
 const writes = offersMessage(view) || (asks && flag(view, "canMessage") !== false);
 // The message box: under the card that asks for a decision, and only once "Ask for changes" opened it (mocks 01, 06); with nothing to decide (Working, mock 08) it is at the foot of the page as before.
 const decides = card !== undefined || decidesHere(view), showBox = writes && (!decides || asked);
 useEffect(() => { if (showBox && focusBox.current) { focusBox.current = false;box.current?.querySelector("textarea")?.focus();box.current?.scrollIntoView?.({ block: "nearest" }); } });
 const messageBox = <div ref={box} className="rv-tv-message" data-testid="task-view-message"><TaskMessageBox sessionId={sessionId} label={card !== undefined || asks ? ASK_FOR_CHANGES_LABEL : MESSAGE_LABEL} onSent={() => { setAsked(false);onRefresh(); }} /></div>;
 return <article className="rv-tv" data-testid="task-view" aria-labelledby="task-view-title">
  <header className="rv-tv-head">
   <div className="rv-tv-titles">
    <p className="rv-tv-project"><VisibleText text={view.project.name} /></p>
    <h1 id="task-view-title" tabIndex={-1}><VisibleText text={view.title} /></h1>
   </div>
   <StatusPill view={view} />
  </header>
  <p className="rv-tv-meta">
   Asked by <VisibleText text={view.source.requestedBy.name} />{from !== undefined && <> {sourceLink === undefined ? from : <a href={sourceLink} target="_blank" rel="noopener noreferrer">{from}</a>}</>}
   <span aria-hidden="true"> · </span><time dateTime={view.updatedAt}>updated {agoWords(view.updatedAt, now)}</time>
   {money !== undefined && <><span aria-hidden="true"> · </span><span className="rv-tv-num">{money}</span></>}
   {view.approvedBy !== undefined && <><span aria-hidden="true"> · </span><span data-testid="task-view-approved-by">Approved by <VisibleText text={view.approvedBy.by.name} /></span></>}
   {view.queue !== undefined && <><span aria-hidden="true"> · </span><span data-testid="task-view-queue">{view.queue.words ?? `Queued, number ${String(view.queue.place)} in line`}</span></>}
  </p>
  {overridesOf(view).map((record, index) => <p key={index} className="rv-tv-muted rv-tv-override-line" data-testid="task-view-override-line" data-kind={record.kind}><VisibleText text={overrideLine(record)} /></p>)}
  {behind && <p className="rv-tv-muted" role="status" data-testid="task-view-behind">Showing the last update. <button type="button" className="rv-tv-link" onClick={onRefresh}>Check again</button></p>}
  {unavailable !== undefined && <p className="rv-tv-notice" role="status" data-testid="task-view-card-unavailable"><VisibleText text={unavailable} /> <button type="button" className="rv-tv-link" onClick={toPlan}>Read the full plan</button></p>}
  {card === undefined ? <ActionBox view={view} presser={presser} onProof={toProof} onWords={toWords} onPicture={setPicture} /> : <PlanCardBox view={view} card={card} presser={presser} onWords={toWords} onFullPlan={toPlan} />}
  <DraftReady view={view} sessionId={sessionId} />
  {decides && showBox && messageBox}
  {startingMachine(view) && <MachineStartNote startedAt={view.wait?.since ?? view.updatedAt} {...(now === undefined ? {} : { now: now.getTime() })} />}
  <StageTrack view={view} />
  <div ref={tabsRef} className="rv-tv-tabs">
   <Tabs label="Task details" value={tab} onValueChange={value => { setTab(value as Tab); }} items={[
    { value: "change", label: "Change", content: <ChangePanel view={view} sessionId={sessionId} onPicture={setPicture} /> },
    { value: "proof", label: "Proof", content: <ProofPanel view={view} presser={presser} onWords={toWords} onPicture={setPicture} /> },
    { value: "plan", label: "Plan", content: tab === "plan" ? <PlanPanel taskId={view.id} /> : null },
    { value: "activity", label: "Activity", content: tab === "activity" ? <ActivityPanel sessionId={sessionId} visible={visible} /> : null },
   ]} />
  </div>
  {!decides && showBox && messageBox}
  {picture !== undefined && <PictureViewer pictures={view.proof.pictures} index={picture} onIndex={setPicture} onClose={() => { setPicture(undefined); }} taskId={view.id} />}
 </article>;
}

/**
 * The task page of a session: Code's task view when Code serves it, else the earlier task page (`legacy`), until the view is live on every Rovara this app talks to (PLAN Appendix E, M3: then the
 * earlier page and Cloud's own status rules are deleted). While the first read is out the page says it is loading; it never draws the earlier page first and then swaps.
 */
export function OneTaskPage({ sessionId, legacy }: { sessionId: string; legacy: ReactNode }) {
 const visible = usePageVisible(), read = useTaskView(sessionId, visible);
 if (read.state === "absent") return legacy;
 if (read.state === "unreadable") return <section className="rv-tv" data-testid="task-view-unreadable"><p className="rv-tv-notice" role="alert">The task couldn't be read just now. <button type="button" className="rv-tv-link" onClick={read.retry}>Try again</button></p></section>;
 if (read.state === "loading") return <section className="rv-tv" data-testid="task-view-loading" aria-busy="true"><p className="rv-tv-muted" role="status">Loading the task…</p></section>;
 return <TaskViewPage view={read.view} sessionId={sessionId} visible={visible} behind={read.behind} onRefresh={read.refresh} />;
}
