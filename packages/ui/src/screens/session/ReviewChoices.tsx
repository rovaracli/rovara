import { createTaskSessionApi } from "../../api/sessions.js";
import { isFinalSessionRefusal } from "../../api/session-safety.js";
import { useTaskAction } from "../../api/task-action.js";
import { TaskActionNotice } from "./TaskActionNotice.js";
// Rovara-cloud#25: what the owner (or a co-owner on the task's People list, DEC 254zzz39 (6)) of a task stopped by review findings can do from Cloud: read the findings, then
// send the code back to coding with a note, or accept the findings (with a reason) so the pull request opens. The server works out which findings and their IDs from Code's task.
// Accepting a SECURITY finding is the same press (owner DEC 254zzz73 removed the step-up it once needed); the owner/co-owner rule and Code's own checks stay on the server.
import { useMemo, useState, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppHost } from "../../host.js";
import { createSessionActions } from "../../api/session-actions.js";
import { ApiError } from "../../api/errors.js";
import { Button } from "../../design/Button.js";
import { DecisionFrame } from "../../design/DecisionFrame.js";
import { TextArea } from "../../design/TextArea.js";
import { VisibleText } from "../../design/VisibleText.js";
import type { ReadSession } from "./SessionHeader.js";
import type { ReadTask } from "./workspace-types.js";

type Finding = { role: "CRITIC" | "SECURITY"; text: string; file?: string | undefined; line?: number | undefined };

/** The blocking findings of the current code, by Code's rule: introduced by this change and not advisory (a security finding always blocks). */
export function blockingFindings(task: ReadTask): Finding[] {
 const workflow = task.workflow as unknown as { candidate?: { digest?: string }; reviews?: Array<{ role?: string; candidateDigest?: string; findings?: Array<{ origin?: string; advisory?: boolean; text?: string; file?: string; line?: number } | string> }> } | undefined;
 const digest = workflow?.candidate?.digest;
 if (digest === undefined) return [];
 const seen = new Set<string>(), out: Finding[] = [];
 for (const review of workflow?.reviews ?? []) {
  if ((review.role !== "CRITIC" && review.role !== "SECURITY") || review.candidateDigest !== digest) continue;
  for (const raw of review.findings ?? []) {
   const finding = typeof raw === "string" ? { text: raw } : raw;
   if (typeof raw !== "string" && !(raw.origin === "INTRODUCED" && (raw.advisory !== true || review.role === "SECURITY"))) continue;
   const key = JSON.stringify([review.role, finding.text ?? "", finding.file ?? "", finding.line ?? 0]);
   if (seen.has(key)) continue;
   seen.add(key);
   out.push({ role: review.role, text: finding.text ?? "", file: finding.file, line: finding.line });
  }
 }
 return out;
}

/** What the panel needs, or undefined when this person or this task shows none: the owner (or a co-owner) of a task stopped at review with blocking findings and a readable revision and candidate. */
export function reviewPanelFacts(session: ReadSession, task: ReadTask): { findings: Finding[]; expectedRevision: number; candidateDigest: string } | undefined {
 if (!(session.you.owner || session.you.coOwner === true) || task.workflow?.stage !== "REVIEW" || task.workflow.state !== "BLOCKED") return undefined;
 const findings = blockingFindings(task), expectedRevision = task.workflow.revision, candidateDigest = task.workflow.candidate?.digest;
 return findings.length === 0 || expectedRevision === undefined || candidateDigest === undefined ? undefined : { findings, expectedRevision, candidateDigest };
}

/**
 * Shown only to the owner (or a co-owner) of a task stopped at review with blocking findings; everyone else, and every other task, sees nothing.
 * `onPage`: the task page draws it at the top, in the same frame as the plan, merge and pull request cards, instead of under "More about this task".
 */
export function ReviewChoices({ session, task, onPage = false }: { session: ReadSession; task: ReadTask; onPage?: boolean }) {
 if (!(session.you.owner || session.you.coOwner === true) || task.workflow?.stage !== "REVIEW" || task.workflow.state !== "BLOCKED") return null;
 if (task.workflow.revision === undefined || task.workflow.candidate?.digest === undefined) return <p>Cannot tell yet</p>;
 const facts = reviewPanelFacts(session, task);
 return facts === undefined ? null : <ReviewChoicesPanel sessionId={session.sessionId} {...facts} onPage={onPage} />;
}

// A refused press says why on the card, and the words outlive the card: the refused press re-reads the task, and a card that draws again (a refetch, a remount, a reload of the same revision) must not lose them,
// or the person reads silence as success (beta 2026-11-30: a Send back refused at Code left no words). Kept per task page and per revision and digest shown, so a change of the findings drops it.
const refusals = new Map<string, string>(), refusalListeners = new Set<() => void>();
const refusalKey = (sessionId: string, revision: number, digest: string) => sessionId + ":" + String(revision) + ":" + digest;
// Only the latest few are kept: the words are fixed rule sentences, and an old page's refusal is of no use once the findings it was about are gone.
const REFUSALS_KEPT = 20;
function setRefusal(key: string, words: string | undefined) {
 if (words === undefined) refusals.delete(key); else { refusals.delete(key); refusals.set(key, words); }
 for (const old of [...refusals.keys()].slice(0, Math.max(0, refusals.size - REFUSALS_KEPT))) refusals.delete(old);
 for (const listener of refusalListeners) listener();
}
function useRefusal(key: string): string | undefined {
 return useSyncExternalStore(listener => { refusalListeners.add(listener); return () => { refusalListeners.delete(listener); }; }, () => refusals.get(key), () => undefined);
}

function ReviewChoicesPanel({ sessionId, findings, expectedRevision, candidateDigest, onPage }: { sessionId: string; findings: Finding[]; expectedRevision: number; candidateDigest: string; onPage: boolean }) {
 const host = useAppHost(), query = useQueryClient(), api = useMemo(() => createSessionActions(host), [host]);
 const [outOfDate, setOutOfDate] = useState(false);
 const [note, setNote] = useState(""), [busy, setBusy] = useState<"send" | "accept">(), [done, setDone] = useState<string>();
 const shown = refusalKey(sessionId, expectedRevision, candidateDigest), error = useRefusal(shown), setError = (words: string | undefined) => setRefusal(shown, words);
 const action = useTaskAction(host, "review:" + sessionId);
 const security = findings.some((finding) => finding.role === "SECURITY");
 async function run(kind: "send" | "accept") {
  // A press the page cannot take says so: a button that does nothing reads as a press that worked.
  if (action.locked) { setError("Rovara can't take this press just now: it is still checking who you are or a request you already sent. Reload the page and try again."); return; }
  setBusy(kind);setError(undefined);setDone(undefined);
  try {
   const requestId = crypto.randomUUID(), trimmed = note.trim();
   const body = { requestId, expectedRevision, candidateDigest, ...(kind === "send" ? (trimmed === "" ? {} : { note: trimmed }) : { reason: trimmed }) };
   const result = await action.run(kind, body, async frozen => {
    const answer = kind === "send" ? await api.sendBack(sessionId, frozen as typeof body) : await api.acceptFindings(sessionId, frozen as { requestId: string; expectedRevision: number; candidateDigest: string; reason: string });
    if (answer.kind !== "done") throw new ApiError(202, "PENDING", "Rovara didn't confirm this yet.");return answer;
   }, async () => {
    const latest = await createTaskSessionApi(host).read(sessionId), task = latest.body.kind === "task" ? latest.body.task : undefined;
    if (!(latest.you.owner || latest.you.coOwner === true) || task === undefined || JSON.stringify(blockingFindings(task)) !== JSON.stringify(findings) || task.workflow?.stage !== "REVIEW" || task.workflow.state !== "BLOCKED") throw new ApiError(403, "FORBIDDEN", "These findings or your permissions changed. Read the current task before deciding.");
   });
   if (result.kind !== "done") throw new ApiError(409, "PENDING", "This is waiting for confirmation. Refresh to check.");
   setDone(kind === "send" ? "Sent back to coding." : "Accepted. Rovara is opening the pull request.");
   await query.invalidateQueries();
  } catch (failure) {
   // Detect only the existing Cloud pre-send validation; a stale candidate or
   // a post-commit Code conflict is not evidence of an old bundle.
   if (failure instanceof ApiError && failure.status === 400 && failure.code === "CONFIG_INVALID" && ["The displayed revision and candidate digest are required.", "This page is out of date. Reload to continue."].includes(failure.message)) setOutOfDate(true);
   else setError(failure instanceof ApiError ? failure.message : "That didn't go through. Try again.");
   if (isFinalSessionRefusal(failure)) void query.invalidateQueries({ queryKey: ["session", sessionId] }).catch(() => undefined);
  }
  finally { setBusy(undefined); }
 }
 const heading = "The reviews found " + (findings.length === 1 ? "1 problem" : String(findings.length) + " problems") + " Rovara couldn't fix by itself";
 const body = <>
  <ul>{findings.map((finding, index) => <li key={index}><span className="rv-muted">{finding.role === "SECURITY" ? "Security review" : "Code review"}{finding.file === undefined ? "" : " · " + finding.file + (finding.line === undefined ? "" : ":" + String(finding.line))}</span> <VisibleText text={finding.text} /></li>)}</ul>
  <TextArea label="Your note" hint="For Send back: what the coding agent should do (optional). For Accept: why these are fine to ship (required)." value={note} maxLength={1000} onChange={event => setNote(event.currentTarget.value)} />
  {outOfDate ? <p role="alert">This page is out of date. Reload to continue. <a href={"/s/" + encodeURIComponent(sessionId)}>Reload</a></p> : <div className="rv-actions">
   <Button busy={busy === "send"} disabled={action.locked || busy !== undefined} onClick={() => { void run("send"); }}>Send back to coding</Button>
   <Button busy={busy === "accept"} disabled={action.locked || busy !== undefined || note.trim() === "" || note.trim().length > 500} onClick={() => { void run("accept"); }}>{security ? "Accept, including the security finding, and open the pull request" : "Accept and open the pull request"}</Button>
  </div>}
  <TaskActionNotice key={action.pendingKey} pending={action.pending} recovery={action.recovery} taskHref={"/app/sessions/" + encodeURIComponent(sessionId)} check={() => query.invalidateQueries({ queryKey: ["session", sessionId] })} />
  {error && <p role="alert"><VisibleText text={error} /></p>}{done && <p role="status"><VisibleText text={done} /></p>}
 </>;
 return onPage ? <DecisionFrame as="section" title={heading} actions={null} aria-label="Review findings" aria-labelledby={undefined} data-testid="review-decision">{body}</DecisionFrame>
  : <section className="rv-review-choices" aria-label="Review findings"><h3>{heading}</h3>{body}</section>;
}
