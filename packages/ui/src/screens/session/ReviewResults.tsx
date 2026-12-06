import type { CSSProperties } from "react";
import { VisibleText } from "../../design/VisibleText.js";
import { MUST_FIX, NOTES, STILL_OPEN, reviewResults, roleWords, securityTierOf, securityTierWords, stoppedWords, type EarlierResult, type ResultFinding } from "./review-results.js";
import type { ReadReviewGate } from "../../api/work.js";
import type { ReadTask } from "./workspace-types.js";

const MUTED: CSSProperties = { color: "var(--rv-text-muted)" }, LIST: CSSProperties = { margin: "4px 0 0", paddingLeft: 20 }, BOX: CSSProperties = { border: "1px solid var(--rv-border)", borderRadius: 8, padding: "12px 16px", margin: "12px 0" };
const CHIP: CSSProperties = { display: "inline-block", padding: "0 8px", borderRadius: 999, fontSize: "var(--rv-font-xs, 12px)", fontWeight: 600, lineHeight: "20px", whiteSpace: "nowrap" };
const FIXED: CSSProperties = { ...CHIP, color: "var(--rv-status-done)", background: "var(--rv-status-done-bg)" }, NOT_FIXED: CSSProperties = { ...CHIP, color: "var(--rv-status-failed)", background: "var(--rv-status-failed-bg)" };
const where = (finding: { file?: string | undefined; line?: number | undefined }, role: string) => role + (finding.file === undefined ? "" : " · " + finding.file + (finding.line === undefined ? "" : ":" + String(finding.line)));
function Findings({ items, label }: { items: readonly ResultFinding[]; label: string }) {
 return <ul aria-label={label} style={LIST}>{items.map((finding, index) => <li key={index} data-testid="review-finding"><span style={MUTED}>{where(finding, roleWords(finding.role))}</span> <VisibleText text={finding.text} />{finding.accepted && <span style={MUTED}> (accepted by the owner)</span>}</li>)}</ul>;
}
function Earlier({ items }: { items: readonly EarlierResult[] }) {
 return <ul aria-label="Earlier serious findings" style={LIST}>{items.map(item => <li key={item.role + String(item.n)} data-testid="review-earlier" data-status={item.status}>
  <span style={item.status === "fixed" ? FIXED : NOT_FIXED}>{item.status === "fixed" ? "Fixed" : "Not fixed"}</span> <span style={MUTED}>{where(item, roleWords(item.role))}</span> <VisibleText text={item.text ?? "An earlier serious finding"} />
  <br /><span style={MUTED}>Evidence: <VisibleText text={item.evidence} /></span></li>)}</ul>;
}
/**
 * The results of the reviews of the task's current code, for anyone who can read the task: serious findings (sent back to Build) apart from notes (added to the pull request); in round two each earlier serious
 * finding as Fixed or Not fixed with the reviewer's evidence; and, for a task stopped with serious findings open, a plain "Stopped" line. It never says the work is clean when serious findings are open.
 */
export function ReviewResults({ task, gates }: { task: ReadTask; gates?: readonly ReadReviewGate[] | undefined }) {
 const model = reviewResults(task, gates);
 if (model === undefined) return null;
 // On a stopped task nothing was sent back to Build: what is left is still open.
 const heading = model.stopped === undefined ? MUST_FIX : STILL_OPEN;
 return <section style={BOX} aria-labelledby="review-results-title" data-testid="review-results" data-round={model.round}>
  <h3 id="review-results-title">Review results</h3>
  <p style={MUTED}>{model.round > 1 || model.earlier.length > 0 ? `Round ${String(model.round)}. The reviewers checked each earlier serious finding.` : "Round 1."}</p>
  {model.stopped !== undefined && <p role="status" data-testid="review-stopped"><strong><VisibleText text={stoppedWords(model.stopped.atLimit ? model.stopped.rounds : undefined)} /></strong></p>}
  {model.earlier.length > 0 && <div><h4>Earlier serious findings</h4><Earlier items={model.earlier} /></div>}
  {(model.mustFix.length > 0 || model.stopped === undefined || model.unfinished) && <div><h4>{heading}</h4>{model.mustFix.length === 0 ? <p style={MUTED}>{model.unfinished ? "None found, but a review did not finish." : "None."}</p> : <Findings items={model.mustFix} label={heading} />}</div>}
  {model.notes.length > 0 && <div><h4>{NOTES}</h4><Findings items={model.notes} label={NOTES} /></div>}
  {model.gated.map(review => <div key={review.role} data-testid="review-gated"><h4>{review.heading}</h4><p style={MUTED}><VisibleText text={review.line} /></p>{review.notes.length > 0 && <Findings items={review.notes} label={review.heading} />}</div>)}
  {model.unfinished && <p style={MUTED}>A review of this code did not finish, so these lists may be incomplete.</p>}
 </section>;
}

/** How deep the security review went and why, from the task's own record (`flow.securityReview`); nothing when the task has none. */
export function SecurityTierLine({ task }: { task: ReadTask }) {
 const tier = securityTierOf(task);
 return tier === undefined ? null : <p style={MUTED} data-testid="security-tier"><VisibleText text={securityTierWords(tier)} /></p>;
}
