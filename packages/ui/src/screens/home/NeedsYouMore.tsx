import { Link } from "react-router";
import { paths } from "../../paths.js";
import type { NeedsYou } from "../../api/needs-you.js";
import { otherRowsToDraw } from "../../api/needs-you.js";
import type { ReadHomeCard } from "../../api/home.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { rowDetail } from "../work/WorkPreviewList.js";
import { batchId } from "../work/WorkPreviewList.js";

/**
 * The rest of "Needs you": the tasks that ask for the person but have no card of their own above (a stopped or failed task, a spec to review, a pull request waiting to be reviewed and merged),
 * and the projects' lessons waiting for review. Inbox lists the same items, so the two pages say the same thing.
 */
export function NeedsYouMore({ needs, homeCards }: { needs: NeedsYou; homeCards: readonly ReadHomeCard[] }) {
 const rows = otherRowsToDraw(needs.rows, homeCards), many = new Set(needs.rows.map(row => row.project)).size > 1;
 if (rows.length === 0 && needs.batches.length === 0) return null;
 return <ol className="rv-attention-list" aria-label="Also waiting for you" data-testid="home-more">
  {rows.map(row => <li key={row.id} className="rv-attention-row" data-task-id={row.id}><article>
   <div className="rv-attention-content"><h2 title={visibleText(row.title)}><span className="rv-title-clamp"><VisibleText text={row.title} /></span></h2><p className="rv-attention-reason"><VisibleText text={rowDetail(row, many)} /></p><RelativeTime at={row.waitingSince} /></div>
   <div className="rv-attention-actions"><Link className="rv-attention-open" to={paths.session(row.task.sessionId ?? row.id)} aria-label={"Open task: " + visibleText(row.title)}>Open task<span aria-hidden="true"> →</span></Link></div>
  </article></li>)}
  {needs.batches.map(batch => <li key={batchId(batch.project)} className="rv-attention-row" data-batch={batch.project}><article>
   <div className="rv-attention-content"><h2>Review lessons</h2><p className="rv-attention-reason"><VisibleText text={`${String(batch.lessons.length)} ${batch.lessons.length === 1 ? "lesson" : "lessons"} proposed for ${batch.project}`} /></p></div>
   <div className="rv-attention-actions"><Link className="rv-attention-open" to={paths.live + "?task=" + encodeURIComponent(batchId(batch.project))}>Open lessons<span aria-hidden="true"> →</span></Link></div>
  </article></li>)}
 </ol>;
}
