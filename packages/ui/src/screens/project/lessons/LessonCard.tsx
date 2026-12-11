// One lesson waiting for a decision, as a card (mocks 12-11 frame 07): a title, one sentence, one meta line and one button set (Approve, Edit, Reject). Source, cited code and history are one click in, under Details.
// Code still says who may approve or reject; a button is drawn only for what this person may do. Every write is sent once and the outcome is said in words.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../../api/errors.js";
import { REJECT_REASONS, citationWords, expiryWords, relationWords, useLearnedApi, type LessonItem } from "../../../api/learned.js";
import { useAnnounce } from "../../../design/Announcer.js";
import { Button } from "../../../design/Button.js";
import { Select } from "../../../design/Select.js";
import { TextArea } from "../../../design/TextArea.js";
import { TextField } from "../../../design/TextField.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { WriteRegion } from "../write-freeze.js";
import { BothPlaces } from "./BothPlaces.js";
import { failureWords, refreshLessons } from "./graduation-shared.js";
import { metaLine } from "./lessons-v2.js";

type Mode = { kind: "idle" } | { kind: "editing"; title: string; description: string } | { kind: "rejecting"; reason: string } | { kind: "busy" } | { kind: "done"; text: string } | { kind: "error"; text: string };

export function LessonCard({ project, lesson }: { project: string; lesson: LessonItem }) {
 const api = useLearnedApi(), query = useQueryClient(), announce = useAnnounce(), [mode, setMode] = useState<Mode>({ kind: "idle" }), [details, setDetails] = useState(false), [now] = useState(() => Date.now());
 async function run(write: () => Promise<string>) {
  setMode({ kind: "busy" });
  try { const text = await write();setMode({ kind: "done", text });announce(`${lesson.title}: ${text}`);refreshLessons(query, project); }
  catch (failure) { setMode({ kind: "error", text: failureWords(failure, "That didn't go through. Reload to check where it stands.") });if (failure instanceof ApiError && (failure.status === 404 || failure.status === 409 || failure.status === 412)) refreshLessons(query, project); }
 }
 const approve = (edit?: { title: string; description: string }) => run(async () => (await api.keep(project, lesson.id, lesson.version, edit === undefined ? undefined : { title: edit.title.trim(), description: edit.description.trim(), body: lesson.body })).status === "pending" ? "Approved. It waits for one more person before Rovara uses it." : "Approved. Rovara uses it in tasks from now on.");
 const expiry = expiryWords(lesson.expiresAt, now), warnings = [...relationWords(lesson, () => undefined).map(words => words.split(/(?<=\.) /u)[0] ?? words), ...(expiry.soon ? [expiry.text] : [])];
 const busy = mode.kind === "busy", hasDetails = lesson.body !== "" || lesson.citations.length > 0 || lesson.from.length > 0 || lesson.contradicts !== undefined || warnings.length > 0;
 return <li><article className="les2-card" aria-labelledby={"les2-" + lesson.id} data-lesson-id={lesson.id}>
  <div className="les2-card-main">
   <h3 id={"les2-" + lesson.id}><VisibleText text={lesson.title} /></h3>
   {lesson.description !== "" && <p className="les2-sentence"><VisibleText text={lesson.description} /></p>}
   <p className="les2-meta" data-testid="lesson-meta"><VisibleText text={metaLine(lesson)} /></p>
   {warnings.length > 0 && <p className="les2-warn">{warnings.map((warning, index) => <span key={index}>{index > 0 && " · "}<VisibleText text={warning} /></span>)}</p>}
  </div>
  {mode.kind === "done" ? <p role="status" className="les2-done">{mode.text}</p> : mode.kind === "editing" ? null : mode.kind === "rejecting" ? null
   : <WriteRegion><div className="les2-actions">
    {lesson.canApprove && <Button variant="primary" busy={busy} aria-label={`Approve: ${lesson.title}`} onClick={() => { void approve(); }}>Approve</Button>}
    {lesson.canApprove && <Button disabled={busy} aria-label={`Edit: ${lesson.title}`} onClick={() => { setMode({ kind: "editing", title: lesson.title, description: lesson.description }); }}>Edit</Button>}
    {lesson.canReject && <Button disabled={busy} aria-label={`Reject: ${lesson.title}`} onClick={() => { setMode({ kind: "rejecting", reason: "" }); }}>Reject</Button>}
   </div></WriteRegion>}
  {mode.kind === "editing" && <WriteRegion><div className="les2-form">
   <TextField label="Title" value={mode.title} onChange={event => { setMode({ ...mode, title: event.target.value }); }} />
   <TextArea label="What Rovara should do" rows={3} value={mode.description} onChange={event => { setMode({ ...mode, description: event.target.value }); }} />
   <div className="les2-actions"><Button variant="primary" disabled={mode.title.trim() === "" || mode.description.trim() === ""} onClick={() => { void approve({ title: mode.title, description: mode.description }); }}>Approve with changes</Button><Button variant="quiet" onClick={() => { setMode({ kind: "idle" }); }}>Cancel</Button></div></div></WriteRegion>}
  {mode.kind === "rejecting" && <WriteRegion><div className="les2-form">
   <Select label={`Why reject "${lesson.title}"`} value={mode.reason} placeholder="Choose a reason" options={REJECT_REASONS} onValueChange={reason => { setMode({ kind: "rejecting", reason }); }} />
   <div className="les2-actions"><Button variant="danger" disabled={mode.reason === ""} onClick={() => { const reason = REJECT_REASONS.find(entry => entry.value === mode.reason); if (reason !== undefined) void run(async () => { await api.drop(project, lesson.id, lesson.version, reason.value);return "Rejected."; }); }}>Reject lesson</Button><Button variant="quiet" onClick={() => { setMode({ kind: "idle" }); }}>Cancel</Button></div></div></WriteRegion>}
  {mode.kind === "error" && <p role="alert" className="les2-bad"><VisibleText text={mode.text} /></p>}
  {hasDetails && <div className="les2-detail"><button type="button" className="les2-link" aria-expanded={details} aria-controls={"les2-d-" + lesson.id} onClick={() => { setDetails(!details); }}>Details</button>
   <div id={"les2-d-" + lesson.id} hidden={!details}>
    {lesson.body !== "" && lesson.body !== lesson.description && <p><VisibleText text={lesson.body} /></p>}
    {lesson.from.length > 0 && <p>Came from <VisibleText text={lesson.from.map(person => person.name).join(", ")} />.</p>}
    {relationWords(lesson, () => undefined).map(words => <p key={words}><VisibleText text={words} /></p>)}
    {lesson.citations.slice(0, 3).map((one, index) => { const words = citationWords(one); return <p key={index}>{words.href === undefined ? <code><VisibleText text={words.text} /></code> : <a href={words.href} target="_blank" rel="noreferrer">{words.text}</a>}</p>; })}
    {lesson.canApprove && lesson.contradicts !== undefined && mode.kind === "idle" && <WriteRegion><BothPlaces project={project} lesson={lesson} /></WriteRegion>}
   </div></div>}
 </article></li>;
}
