// ONE-PLAN 1210 (mocks 06 and 07, owner d1210-304 and d1210-310): the before and after pictures of a page, large by default, and the viewer that opens one full size over the page, side by side or one at a time, with what the browser logged
// and requested under it. Everything is drawn from the proof record's pictures. What Code does not send yet (who was signed in, the picture's size and time, the console and network lines themselves) is not drawn: the viewer keeps the counts
// the record has and adds the rest when the view carries it.
import { useState } from "react";
import type { ProofPicture } from "@agentx/contracts/web";
import { Dialog } from "../../design/Dialog.js";
import { VisibleText } from "../../design/VisibleText.js";
import { useSafeLink } from "./links.js";

type Side = "before" | "after";
const SIDE_WORDS: Record<Side, string> = { before: "Before", after: "After" };

/** "Console errors 0 → 0. Failed requests 0 → 0." The record's two counts, before and after the change. */
export const pictureCountsWords = (picture: ProofPicture): string =>
 `Console errors ${String(picture.consoleErrors.before)} → ${String(picture.consoleErrors.after)}. Failed requests ${String(picture.failedRequests.before)} → ${String(picture.failedRequests.after)}.`;

/** One page's before and after, the same size side by side (stacked on a phone), the page and the counts under them, each picture opening full size. The text description is on every picture (7.11). */
export function PicturePair({ picture, taskId, index, onOpen, compact = false }: { picture: ProofPicture; taskId: string; index: number; onOpen: (index: number) => void; compact?: boolean }) {
 const link = useSafeLink(taskId), before = link(picture.before), after = link(picture.after);
 if (after === undefined && before === undefined) return null;
 const side = (label: Side, src: string | undefined) => <div className="rv-tv-shot" data-side={label}>
  <div className="rv-tv-shot-head"><span className="rv-tv-kicker">{SIDE_WORDS[label]}</span>{src !== undefined && <button type="button" className="rv-tv-link" onClick={() => { onOpen(index); }}>Open full size<span className="rv-tv-sr">: {SIDE_WORDS[label]}, {picture.page}</span></button>}</div>
  {src === undefined ? <div className="rv-tv-shot-none">No picture {label === "before" ? "before the change" : "after the change"}</div>
   : <button type="button" className="rv-tv-shot-open" onClick={() => { onOpen(index); }} aria-label={`${SIDE_WORDS[label]}: ${picture.page}, open full size`}><img src={src} alt={`${SIDE_WORDS[label]} the change: the page ${picture.page}`} loading="lazy" /></button>}
 </div>;
 return <figure className="rv-tv-pair" data-testid="task-view-pictures" data-compact={compact || undefined}>
  <div className="rv-tv-pair-sides">{side("before", before)}{side("after", after)}</div>
  <figcaption><strong className="rv-tv-mono"><VisibleText text={picture.page} /></strong> <span className="rv-tv-num">{pictureCountsWords(picture)}</span></figcaption>
 </figure>;
}

/** What the page printed and requested on one visit, as the browser run kept it (never invented: drawn only when the record carries a trace). */
function TraceLines({ side, trace }: { side: Side; trace: NonNullable<ProofPicture["trace"]>[Side] }) {
 if (trace.consoleLines.length === 0 && trace.requests.length === 0) return <p className="rv-tv-muted" data-testid="viewer-trace" data-side={side}>{SIDE_WORDS[side]}: nothing printed, no failed requests.</p>;
 return <div data-testid="viewer-trace" data-side={side}>
  <strong>{SIDE_WORDS[side]}</strong>
  <ul className="rv-tv-trace rv-tv-mono">
   {trace.consoleLines.map((line, index) => <li key={`c${String(index)}`}>{line.level}: <VisibleText text={line.text} />{line.count > 1 && <> ×{line.count}</>}</li>)}
   {trace.requests.map((request, index) => <li key={`r${String(index)}`}>{request.method} <VisibleText text={request.path} /> {request.status === 0 ? "no answer" : request.status}{request.count > 1 && <> ×{request.count}</>}</li>)}
  </ul>
  {trace.truncated && <p className="rv-tv-muted">More happened than the list holds.</p>}
 </div>;
}

type View = "both" | Side;
/** The picture full size over the page: side by side, before only or after only; Previous and Next walk the record's pictures. The console and network counts sit under the picture. */
export function PictureViewer({ pictures, index, onIndex, onClose, taskId }: { pictures: readonly ProofPicture[]; index: number; onIndex: (index: number) => void; onClose: () => void; taskId: string }) {
 const link = useSafeLink(taskId), [view, setView] = useState<View>("both");
 const picture = pictures[index];
 if (picture === undefined) return null;
 const sources: Record<Side, string | undefined> = { before: link(picture.before), after: link(picture.after) };
 const sides: Side[] = view === "both" ? ["before", "after"] : [view];
 return <Dialog open onOpenChange={open => { if (!open) onClose(); }} title={picture.page} description={`Picture ${String(index + 1)} of ${String(pictures.length)}`} className="rv-tv-viewer">
  <div className="rv-tv-viewer-bar">
   <div role="group" aria-label="Which picture" className="rv-tv-seg">
    {([["both", "Side by side"], ["before", "Before"], ["after", "After"]] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={view === value} onClick={() => { setView(value); }}>{label}</button>)}
   </div>
   <div className="rv-tv-seg">
    <button type="button" disabled={index === 0} onClick={() => { onIndex(index - 1); }}>{"‹"} Previous</button>
    <button type="button" disabled={index >= pictures.length - 1} onClick={() => { onIndex(index + 1); }}>Next {"›"}</button>
   </div>
  </div>
  <div className="rv-tv-viewer-sides" data-view={view} data-testid="task-view-viewer">
   {sides.map(side => <div key={side} className="rv-tv-shot" data-side={side}>
    <span className="rv-tv-kicker">{SIDE_WORDS[side]}</span>
    {sources[side] === undefined ? <div className="rv-tv-shot-none">No picture {side === "before" ? "before the change" : "after the change"}</div> : <img src={sources[side]} alt={`${SIDE_WORDS[side]} the change: the page ${picture.page}`} />}
   </div>)}
  </div>
  <div className="rv-tv-viewer-counts">
   <p><strong>Console</strong> <span className="rv-tv-num">{picture.consoleErrors.before} errors before, {picture.consoleErrors.after} after</span></p>
   <p><strong>Network</strong> <span className="rv-tv-num">{picture.failedRequests.before} failed before, {picture.failedRequests.after} after</span></p>
   {picture.signedInAs !== undefined && <p className="rv-tv-muted" data-testid="viewer-signed-in-as">Seen as <VisibleText text={picture.signedInAs} /></p>}
   {picture.capturedAt !== undefined && <p className="rv-tv-muted" data-testid="viewer-captured-at">Taken <time dateTime={picture.capturedAt}>{picture.capturedAt}</time></p>}
   {sides.map(side => picture.trace === undefined ? null : <TraceLines key={side} side={side} trace={picture.trace[side]} />)}
  </div>
 </Dialog>;
}
