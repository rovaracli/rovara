import { VisibleText } from "../../design/VisibleText.js";
import { isGithubUrl, safeExternalUrl } from "../../text/links.js";
import { EarlySignal } from "./EarlySignal.js";
import type { ReadTask } from "./workspace-types.js";
import { MergeSection, hasMergeSection } from "./MergeSection.js";
const states: Record<string, string> = { open: "Open", closed: "Closed", merged: "Merged" };
/**
 * The Pull request panel. With a session id and a merge view it holds the full merge card (the repo card, what would be merged, the lock and every pull request's facts): the task page's Now bar only carries the one
 * compact line (G1204-192). Without them it is the plain list of pull requests.
 */
export function PullRequestTab({ task, sessionId }: { task: ReadTask; sessionId?: string | undefined }) {
 if (sessionId !== undefined && hasMergeSection(task)) return <section aria-label="Pull requests" data-testid="pull-request-merge"><EarlySignal task={task} /><MergeSection sessionId={sessionId} task={task} /></section>;
 // RULING Q34: this summary has repository/number/state, not title or check status.
 return <section aria-label="Pull requests"><EarlySignal task={task} /><ol className="rv-pull-requests">{task.pullRequests?.map(row => <li key={row.repository + ":" + String(row.number)}>{isGithubUrl(row.url) ? <a href={safeExternalUrl(row.url)} target="_blank" rel="noopener noreferrer"><VisibleText text={row.repository + " #" + String(row.number)} /></a> : <span><VisibleText text={row.repository + " #" + String(row.number)} /></span>}<span>{states[row.state] ?? "Status unavailable"}</span></li>)}</ol></section>;
}
