import type { CSSProperties } from "react";
import { VisibleText } from "../../design/VisibleText.js";
import { MUST_FIX, NOTES, reviewResults, roleWords, stoppedWords, type EarlierResult, type ResultFinding } from "./review-results.js";
import type { ReadTask } from "./workspace-types.js";

const MUTED: CSSProperties = { color: "var(--rv-text-muted)" }, LIST: CSSProperties = { margin: "4px 0 0", paddingLeft: 20 }, BOX: CSSProperties = { border: "1px solid var(--rv-border)", borderRadius: 8, padding: "12px 16px", margin: "12px 0" };
const where = (finding: { file?: string | undefined; line?: number | undefined }, role: string) => role + (finding.file === undefined ? "" : " · " + finding.file + (finding.line === undefined ? "" : ":" + String(finding.line)));
function Findings({ items, label }: { items: readonly ResultFinding[]; label: string }) {
 return <ul aria-label={label} style={LIST}>{items.map((finding, index) => <li key={index} data-testid="review-finding"><span style={MUTED}>{where(finding, roleWords(finding.role))}</span> <VisibleText text={finding.text} />{finding.accepted && <span style={MUTED}> (accepted by the owner)</span>}</li>)}</ul>;
}
function Earlier({ items }: { items: readonly EarlierResult[] }) {
 return <ul aria-label="Earlier serious findings" style={LIST}>{items.map(item => <li key={item.role + String(item.n)} data-testid="review-earlier" data-status={item.status}>
  <strong>{item.status === "fixed" ? "Fixed" : "Not fixed"}</strong> <span style={MUTED}>{where(item, roleWords(item.role))}</span> <VisibleText text={item.text ?? "An earlier serious finding"} />
  <br /><span style={MUTED}>Evidence: <VisibleText text={item.evidence} /></span></li>)}</ul>;
}
/**
 * The results of the reviews of the task's current code, for anyone who can read the task: serious findings (sent back to Build) apart from notes (added to the pull request); in round two each earlier serious
 * finding as Fixed or Not fixed with the reviewer's evidence; and, for a task stopped with serious findings open, a plain "Stopped" line. It never says the work is clean when serious findings are open.
 */
export function ReviewResults({ task }: { task: ReadTask }) {
 const model = reviewResults(task);
 if (model === undefined) return null;
 return <section style={BOX} aria-labelledby="review-results-title" data-testid="review-results" data-round={model.round}>
  <h3 id="review-results-title">Review results</h3>
  <p style={MUTED}>{model.round > 1 || model.earlier.length > 0 ? `Round ${String(model.round)}. The reviewers checked each earlier serious finding.` : "Round 1."}</p>
  {model.stopped !== undefined && <p role="status" data-testid="review-stopped"><strong><VisibleText text={stoppedWords(model.stopped.atLimit ? model.stopped.rounds : undefined)} /></strong></p>}
  {model.earlier.length > 0 && <div><h4>Earlier serious findings</h4><Earlier items={model.earlier} /></div>}
  <div><h4>{MUST_FIX}</h4>{model.mustFix.length === 0 ? <p style={MUTED}>{model.unfinished ? "None found, but a review did not finish." : "None."}</p> : <Findings items={model.mustFix} label={MUST_FIX} />}</div>
  <div><h4>{NOTES}</h4>{model.notes.length === 0 ? <p style={MUTED}>None.</p> : <Findings items={model.notes} label={NOTES} />}</div>
  {model.unfinished && <p style={MUTED}>A review of this code did not finish, so these lists may be incomplete.</p>}
 </section>;
}
