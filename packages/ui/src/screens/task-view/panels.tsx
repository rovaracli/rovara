// ONE-PLAN 1210 (PLAN.md 7.6 and Appendix C.4): the task page's four tabs. Change first (what was asked, what changed, large before and after pictures, then the files, in the app with GitHub as the
// fallback), then Proof (requirements with their evidence, checks with passes folded and failures open, and the honest "Not checked" list), the Plan, and Activity last (step sentences only).
// Everything is drawn from Code's task view, except what the view points at: the plan document, the diff pages and the activity steps, each read through its existing route.
import { useState } from "react";
import type { OneTaskView, ProofCheck, ProofPicture, ProofSummary } from "@agentx/contracts/web";
import { VisibleText } from "../../design/VisibleText.js";
import { useTaskPlan } from "../../api/work.js";
import { RequestedDiff } from "../session/ChangesTab.js";
import { PlanBody } from "../session/stream/PlanPanel.js";
import { useSessionActivity } from "../session/ActivityPanel.js";
import { stepWords } from "../session/stream/rail-words.js";
import { ActionButton, useSafeLink, type Presser } from "./parts.js";
import { CHECK_WORDS, PROOF_WORDS, agoWords, checkCounts } from "./words.js";
import { SANDBOX_NOTE, requirementResult, usedSandboxAccounts } from "./proof-how.js";

const ASKED_SHOWN = 600;

/** The request word for word, shortened only on screen with the rest one click away. */
function Asked({ text }: { text: string }) {
 const [all, setAll] = useState(false), long = text.length > ASKED_SHOWN;
 return <div className="rv-tv-asked"><span className="rv-tv-label">Asked</span>
  <blockquote><VisibleText text={long && !all ? text.slice(0, ASKED_SHOWN) + "…" : text} /></blockquote>
  {long && <button type="button" className="rv-tv-link" aria-expanded={all} onClick={() => { setAll(!all); }}>{all ? "Show less" : "Show all"}</button>}
 </div>;
}

/** One page's before and after, the same size side by side, the page under them, each opening full size. The text description is on every picture (7.11). */
function PicturePair({ picture, taskId }: { picture: ProofPicture; taskId: string }) {
 const link = useSafeLink(taskId), before = link(picture.before), after = link(picture.after);
 if (after === undefined && before === undefined) return null;
 const side = (label: "Before" | "After", src: string | undefined) => <div className="rv-tv-shot" data-side={label.toLowerCase()}>
  <span className="rv-tv-label">{label}</span>
  {src === undefined ? <div className="rv-tv-shot-none">No picture {label === "Before" ? "before the change" : "after the change"}</div>
   : <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`${label}: ${picture.page}, open full size`}><img src={src} alt={`${label} the change: the page ${picture.page}`} loading="lazy" /></a>}
 </div>;
 return <figure className="rv-tv-pair" data-testid="task-view-pictures">
  <div className="rv-tv-pair-sides">{side("Before", before)}{side("After", after)}</div>
  <figcaption><span className="rv-tv-mono"><VisibleText text={picture.page} /></span> · console errors {picture.consoleErrors.before} → {picture.consoleErrors.after} · failed requests {picture.failedRequests.before} → {picture.failedRequests.after}</figcaption>
 </figure>;
}

/** One pull request's files: in the app (Cloud's diff route), opened on demand; GitHub is always one click away when the app cannot show them. */
function PullRequestFiles({ sessionId, pr }: { sessionId: string; pr: OneTaskView["prs"][number] }) {
 const [open, setOpen] = useState(false), link = useSafeLink(), github = link(pr.url);
 return <div className="rv-tv-files">
  <div className="rv-tv-files-head">
   <button type="button" className="rv-tv-link" aria-expanded={open} onClick={() => { setOpen(!open); }}>{open ? "▾" : "▸"} Files in <VisibleText text={pr.repo} /> #{pr.number}</button>
   {github !== undefined && <a href={github + "/files"} target="_blank" rel="noopener noreferrer">Open the diff on GitHub ↗</a>}
  </div>
  {open && <div className="rv-tv-diff"><RequestedDiff sessionId={sessionId} repository={pr.repo} number={pr.number} /></div>}
 </div>;
}

const PR_WORDS = { draft: "draft", open: "open", merged: "merged", closed: "closed" } as const;

export function ChangePanel({ view, sessionId }: { view: OneTaskView; sessionId: string }) {
 const link = useSafeLink(), changed = view.proof.candidate;
 return <div className="rv-tv-panel" data-testid="task-view-change">
  <Asked text={view.asked} />
  <div className="rv-tv-changed">
   <span className="rv-tv-label">Changed</span>
   <span className="rv-tv-num">{changed === undefined || changed.files === 0 ? (view.outcome === "answered" ? "No code changed." : "Nothing changed yet.") : `${String(changed.files)} ${changed.files === 1 ? "file" : "files"} +${String(changed.plus)} −${String(changed.minus)}`}</span>
   <span className="rv-tv-prs">{view.prs.map(pr => { const href = link(pr.url);return <span key={pr.repo + pr.number}>{href === undefined ? <>Pull request #{pr.number}</> : <a href={href} target="_blank" rel="noopener noreferrer">Pull request #{pr.number} on GitHub ↗</a>} <span className="rv-tv-muted">({PR_WORDS[pr.state]}{view.prs.length > 1 ? <>, <VisibleText text={pr.repo} /></> : null})</span></span>; })}</span>
  </div>
  {view.proof.pictures.map((picture, index) => <PicturePair key={index} picture={picture} taskId={view.id} />)}
  {view.prs.map(pr => <PullRequestFiles key={pr.repo + pr.number} sessionId={sessionId} pr={pr} />)}
  {changed !== undefined && changed.setupFilesExcluded > 0 && <p className="rv-tv-muted" data-testid="task-view-setup-excluded">Setup changed {changed.setupFilesExcluded} {changed.setupFilesExcluded === 1 ? "file" : "files"}. Not part of this change.</p>}
 </div>;
}

/** One check: its plain name and result; the reason and the command behind a fold, the log a link. */
function CheckRow({ check, taskId }: { check: ProofCheck; taskId: string }) {
 const link = useSafeLink(taskId), log = link(check.link);
 return <li className="rv-tv-check" data-result={check.result}>
  <span className="rv-tv-check-name"><VisibleText text={check.name} /></span>
  <span className="rv-tv-check-result">{CHECK_WORDS[check.result]}</span>
  <span className="rv-tv-muted">{check.reason !== undefined && <VisibleText text={check.reason} />}</span>
  <span>{log !== undefined && <a href={log} target="_blank" rel="noopener noreferrer">log ↗</a>}</span>
  {check.command !== undefined && <details className="rv-tv-command"><summary>Command</summary><code><VisibleText text={check.command} /></code></details>}
 </li>;
}

/** The result cell: the word (how it was proven, for a proven requirement) and, for a requirement with a picture and no check, the one sentence that says so. */
function RequirementResult({ requirement }: { requirement: ProofSummary["requirements"][number] }) {
 const result = requirementResult(requirement);
 return <><span className="rv-tv-req-word">{result.word}</span>{result.sentence !== undefined && <span className="rv-tv-muted rv-tv-req-why" data-testid="requirement-why"> {result.sentence}</span>}</>;
}

export function ProofPanel({ view, presser, onWords }: { view: OneTaskView; presser: Presser; onWords: () => void }) {
 const proof: ProofSummary = view.proof, link = useSafeLink(view.id);
 const trouble = proof.checks.filter(check => check.result !== "pass"), passed = proof.checks.filter(check => check.result === "pass");
 const proven = proof.requirements.filter(item => item.status === "proven").length;
 return <div className="rv-tv-panel" data-testid="task-view-proof">
  <p className="rv-tv-proof-head"><strong>{PROOF_WORDS[proof.level]}</strong>{proof.requirements.length > 0 && <> · {proven} of {proof.requirements.length} {proof.requirements.length === 1 ? "requirement" : "requirements"}</>}</p>
  {view.proofHere !== "" && <p className="rv-tv-muted"><VisibleText text={view.proofHere} /></p>}
  {proof.requirements.length > 0 && <table className="rv-tv-reqs">
   <caption className="rv-tv-sr">What was asked, and the evidence for each part</caption>
   <thead><tr><th scope="col">#</th><th scope="col">Requirement</th><th scope="col">Result</th><th scope="col">Evidence</th></tr></thead>
   <tbody>{proof.requirements.map((item, index) => <tr key={item.id} data-status={item.status}>
    <td className="rv-tv-num">{index + 1}</td>
    <td><VisibleText text={item.text} /></td>
    <td><RequirementResult requirement={item} /></td>
    <td>{item.evidence.length === 0 ? <span className="rv-tv-muted">No check covers it</span> : item.evidence.map((evidence, at) => { const href = link(evidence.link);return <span key={at} className="rv-tv-evidence">{href === undefined ? <VisibleText text={evidence.label} /> : <a href={href} target="_blank" rel="noopener noreferrer"><VisibleText text={evidence.label} /> ↗</a>}</span>; })}</td>
   </tr>)}</tbody>
  </table>}
  {usedSandboxAccounts(proof) && <p className="rv-tv-muted" data-testid="task-view-sandbox-note">{SANDBOX_NOTE}</p>}
  <h3 className="rv-tv-h3">Checks <span className="rv-tv-muted rv-tv-num">{checkCounts(proof.checks)}</span></h3>
  {proof.checks.length === 0 ? <p className="rv-tv-muted">No checks have run yet.</p> : <>
   {trouble.length > 0 && <ul className="rv-tv-checks">{trouble.map((check, index) => <CheckRow key={index} check={check} taskId={view.id} />)}</ul>}
   {passed.length > 0 && <details className="rv-tv-passed"><summary>Passed checks ({passed.length})</summary><ul className="rv-tv-checks">{passed.map((check, index) => <CheckRow key={index} check={check} taskId={view.id} />)}</ul></details>}
  </>}
  <h3 className="rv-tv-h3">Not checked</h3>
  {proof.notChecked.length === 0 ? <p className="rv-tv-muted">Nothing left unchecked was recorded.</p> : <ul className="rv-tv-gaps">{proof.notChecked.map((gap, index) => <li key={index}>
   <VisibleText text={gap.what} /> <span className="rv-tv-muted">(<VisibleText text={gap.why} />)</span>
   {gap.fix !== undefined && <ActionButton action={gap.fix} presser={presser} primary={false} onWords={onWords} />}
  </li>)}</ul>}
 </div>;
}

export function PlanPanel({ taskId }: { taskId: string }) {
 const read = useTaskPlan(taskId);
 if (read.isPending) return <p className="rv-tv-muted" role="status">Loading the plan…</p>;
 if (read.isError) return <p className="rv-tv-muted">There is no plan to show for this task.</p>;
 return <div className="rv-tv-panel" data-testid="task-view-plan"><PlanBody plan={read.data} readOnly /></div>;
}

const STEP_STATUS: Record<string, string> = { succeeded: "done", completed: "done", complete: "done", done: "done", failed: "didn't finish", interrupted: "didn't finish", running: "running", queued: "waiting", cancelled: "stopped" };
const stepStatus = (status: string): string => STEP_STATUS[status.trim().toLowerCase()] ?? status.trim().toLowerCase();

/** Activity, last: Rovara's step sentences only, newest last. Tool lines and prompts are not shown here (7.6). */
export function ActivityPanel({ sessionId, visible }: { sessionId: string; visible: boolean }) {
 const activity = useSessionActivity(sessionId, visible);
 const steps = activity.items.filter(item => item.kind === "step");
 if (activity.state.load === "loading" && steps.length === 0) return <p className="rv-tv-muted" role="status">Loading the activity…</p>;
 if (steps.length === 0) return <p className="rv-tv-muted">No steps yet.</p>;
 return <ol className="rv-tv-activity" data-testid="task-view-activity">{steps.map((item, index) => item.kind === "step" && <li key={index}>
  <span><VisibleText text={stepWords(item.label)} /></span>{item.status !== undefined && <span className="rv-tv-muted"> · {stepStatus(item.status)}</span>}<span className="rv-tv-muted rv-tv-when"> {agoWords(item.at)}</span>
 </li>)}</ol>;
}
