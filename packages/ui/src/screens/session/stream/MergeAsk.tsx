import { Group, Button as LinkButton } from "@mantine/core";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { ReadDecision } from "../../../api/decisions.js";
import { DecisionFrame } from "../../../design/DecisionFrame.js";
import { DecisionDetailsButton } from "../../../design/DecisionDetails.js";
import { InlineFacts } from "../../../design/DecisionCard.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { isGithubUrl, safeExternalUrl } from "../../../text/links.js";
import { draftWords, useMergeReadinessView } from "../MergeSection.js";
import { DraftLines } from "../../task-view/DraftReady.js";
import type { DraftLineView } from "../../../api/session-actions.js";
import { askMergeConfirm } from "../merge-open-request.js";
import { mergeAskWords, type MergeAskWords } from "./merge-ask-state.js";
import { pullRowsOf, type PullRow } from "../merge-facts.js";
import type { ReadTask } from "../workspace-types.js";

/** What the bar says where merging in Rovara is not available for this person (the Merge section's merge read says `mayMerge` is false): the way to merge is GitHub, and the words say so. */
export const MERGE_ON_GITHUB_WORDS = "Rovara doesn't merge here. Merging puts the code in main; it doesn't deploy it.";
/** The label of the one button where merging is on GitHub: it opens the pull request, and its words say what it is for. */
export const OPEN_TO_MERGE_LABEL = "Open on GitHub to merge";
/** What a merged task's bar says under "Merged on GitHub". */
export const NOT_DEPLOYED_WORDS = "Merging puts the code in main. It doesn't deploy it.";
const HELD_PREFIX = /^held\b/iu;
/** The label of the bar's button where this person can merge in Rovara: it opens the Merge section's own confirm. */
export const mergeNowLabel = (pulls: ReadonlyArray<{ row: PullRow }>): string => pulls.length === 1 ? "Merge #" + String(pulls[0]!.row.number) : "Merge " + String(pulls.length) + " pull requests";

/** The open pull requests of the task, with a github.com link when Code sent one. */
export function openPulls(task: ReadTask | undefined): Array<{ row: PullRow; url: string | undefined }> {
 return (task === undefined ? [] : pullRowsOf(task, undefined)).filter(row => row.state === "open").map(row => ({ row, url: row.url !== undefined && isGithubUrl(row.url) ? safeExternalUrl(row.url) : undefined }));
}

/** What the bar can do about a failed merge read: read again, through the very query the Merge section's "Read again" runs. */
export interface MergeAskView extends MergeAskWords { readAgain: (() => void) | undefined; fetching: boolean; /** Code's draft lines (why each draft is one, and whether Mark ready is offered), for a draft. */ draft: readonly DraftLineView[]; readAgainDraft: () => void }

/**
 * The merge facts every place reads the same way (the Now bar, the Inbox card and the Pull request stage's mark and badge): the open pull requests and what `mergeAskWords` says of them, from the one merge read the Merge
 * section in the Pull request panel also uses (same query key). A failed read is `read_failed` here exactly when the panel shows its "couldn't read" block, so the bar, the badge and the panel never disagree.
 */
export function useMergeAsk(task: ReadTask | undefined, sessionId: string | undefined, card?: ReadDecision["card"]): MergeAskView {
 const pulls = openPulls(task), { view, reading, failed, accepted, readAgain, fetching } = useMergeReadinessView(sessionId ?? "", sessionId === undefined ? undefined : task);
 const held = card?.riskReasons.find(reason => HELD_PREFIX.test(reason.trim()));
 const partlyMerged = task !== undefined && pullRowsOf(task, undefined).some(row => row.state === "merged");
 const words = mergeAskWords({ pulls: pulls.map(pull => pull.row), merge: task?.merge, view, reading: sessionId !== undefined && reading, readFailed: failed && !partlyMerged, accepted, held, draftReason: count => draftWords(count).replace(/^(?:The pull request is still a draft|\d+ pull requests are still drafts)\.\s*/u, "") });
 return { ...words, readAgain: words.kind === "read_failed" ? readAgain : undefined, fetching, draft: words.kind === "draft" ? view?.draft ?? [] : [], readAgainDraft: readAgain };
}

/** The compact bar (G1204-192): one line for the state, one line for what holds it, and "Open on GitHub" as the one action. The full merge card is in the Pull request panel. */
function MergeBar({ words, line, label, links, taskHref, hasTask, facts, readAgain, fetching, mergeNow }: { /** Set only for a ready pull request this person can merge in Rovara: the one button, which opens the Merge section's own confirm (the same press path, never a second one). */ mergeNow?: { label: string; sessionId: string } | undefined; /** Set only when the merge read failed: the button that reads it again. */ readAgain?: (() => void) | undefined; fetching?: boolean | undefined; /** The decision's evidence on one line, for a merge card that is ready. */ facts?: ReactNode; words: MergeAskWords; line: string | undefined; label: string; links: Array<{ row: PullRow; url: string | undefined }>; taskHref: string; hasTask: boolean }) {
 const lock = line !== undefined && line === words.lock;
 return <section data-merge-ask={words.kind} data-merge-bar="" data-compact="" data-testid="merge-ask" aria-label="Pull request">
  <p data-decision-question=""><VisibleText text={words.question} /></p>
  {line !== undefined && <p data-decision-reason="" {...(lock ? { "data-decision-lock": "", "data-testid": "merge-ask-lock" } : {})}><VisibleText text={line} /></p>}
  {facts}
  <Group gap="sm" data-decision-actions="">
   {readAgain !== undefined && <LinkButton type="button" data-testid="merge-ask-read-again" aria-busy={fetching === true ? true : undefined} onClick={() => { if (fetching !== true) readAgain(); }}>Read again</LinkButton>}
   {mergeNow !== undefined && <LinkButton component={Link} to={taskHref + "#pull-request"} data-testid="merge-ask-merge" onClick={() => { askMergeConfirm(mergeNow.sessionId); }}>{mergeNow.label}</LinkButton>}
   {mergeNow === undefined && links.map(pull => <LinkButton key={pull.row.key} component="a" href={pull.url} target="_blank" rel="noopener noreferrer" aria-label={links.length > 1 ? label + ": " + pull.row.label : undefined}>{links.length > 1 ? label + ": " + pull.row.label : label}</LinkButton>)}
   {mergeNow === undefined && links.length === 0 && taskHref !== "" && hasTask && <LinkButton component={Link} to={taskHref + "#pull-request"}>Open the pull request panel</LinkButton>}
  </Group>
 </section>;
}

/** The pull requests' github.com links by state (a merged task's receipt is in the panel; the bar only links to it). */
const linksOf = (task: ReadTask | undefined, state: "open" | "merged") => (task === undefined ? [] : pullRowsOf(task, undefined)).filter(row => row.state === state).map(row => ({ row, url: row.url !== undefined && isGithubUrl(row.url) ? safeExternalUrl(row.url) : undefined })).filter(pull => pull.url !== undefined);

/**
 * The Now bar while the task waits for a merge and no Rovara card asks anything (G1204-192): a compact bar for every merge state (draft, a wait for approval, failing checks, held proof, ready), from the same merge read as the
 * Pull request stage's mark. A merged task says so in one line. The full merge card (repo card, what would be merged, the lock) lives in the Pull request panel.
 */
export function MergeWaitBar({ task, taskHref, sessionId }: { task: ReadTask; taskHref: string; sessionId: string }) {
 const words = useMergeAsk(task, sessionId);
 if (task.workflow?.stage === "MERGED") return <MergeBar words={{ kind: "ready", question: "Merged on GitHub.", reason: undefined, lock: undefined }} line={NOT_DEPLOYED_WORDS} label="Open on GitHub" links={linksOf(task, "merged")} taskHref={taskHref} hasTask />;
 const links = linksOf(task, "open"), here = words.mergeHere === true && words.kind === "ready" && taskHref !== "";
 // A draft Code explains says Code's sentence with its button (DraftLines), never Cloud's own draft sentence beside no button.
 const explained = words.draft.length > 0;
 return <MergeBar words={words} facts={explained ? <DraftLines sessionId={sessionId} lines={words.draft} onDone={words.readAgainDraft} /> : undefined} line={words.kind === "merged" ? NOT_DEPLOYED_WORDS : words.kind === "ready" ? (here ? NOT_DEPLOYED_WORDS : MERGE_ON_GITHUB_WORDS) : explained ? words.lock : words.reason ?? words.lock} label={words.kind === "ready" && !here ? OPEN_TO_MERGE_LABEL : "Open on GitHub"} links={links} taskHref={taskHref} hasTask readAgain={words.readAgain} fetching={words.fetching} mergeNow={here ? { label: mergeNowLabel(openPulls(task)), sessionId } : undefined} />;
}

/**
 * A merge card as the Now bar and the Inbox draw it (Batch 1204Y fixes): never "Merge this pull request?" with an Approve button, because Rovara does not merge. It says "Ready to merge" only when the Merge section's own
 * facts say so (the same merge read, the task's tracking and Code's proof hold: see `mergeAskWords`). A draft, a wait for someone else's approval, failing checks or held proof say that, with the Merge section's lock line, and
 * offer no merge at all. In the Inbox (no task read here) it claims nothing and sends the person to the task. `details` is false where the page already has its own "Open task" button. `bar` is the compact form the task
 * page's Now bar uses (G1204-192): the state line, one reason line and "Open on GitHub".
 */
export function MergeAsk({ decision, task, taskHref = "", sessionId, details = true, bar = false }: { decision: ReadDecision; task?: ReadTask | undefined; taskHref?: string; sessionId?: string | undefined; details?: boolean; bar?: boolean }) {
 const { card } = decision, pulls = openPulls(task);
 const words = useMergeAsk(task, sessionId, card);
 const ready = words.kind === "ready", here = ready && words.mergeHere === true && taskHref !== "" && sessionId !== undefined, reason = ready ? card.recommended.why : words.reason;
 const links = pulls.filter(pull => pull.url !== undefined);
 const label = ready && !here ? OPEN_TO_MERGE_LABEL : "Open on GitHub", mergeNow = here ? { label: mergeNowLabel(pulls), sessionId } : undefined;
 const explained = words.draft.length > 0 && sessionId !== undefined;
 if (bar) return <MergeBar words={words} line={words.kind === "merged" ? NOT_DEPLOYED_WORDS : ready ? reason ?? (here ? NOT_DEPLOYED_WORDS : MERGE_ON_GITHUB_WORDS) : explained ? words.lock : words.reason ?? words.lock} label={label} links={links} taskHref={taskHref} hasTask={task !== undefined} facts={ready ? <InlineFacts chips={card.evidence} risk={card.risk} /> : explained ? <DraftLines sessionId={sessionId} lines={words.draft} onDone={words.readAgainDraft} /> : undefined} readAgain={words.readAgain} fetching={words.fetching} mergeNow={mergeNow} />;
 return <DecisionFrame as="section" title={card.title} actions={null} data-risk={card.risk} data-compact="" data-merge-ask={words.kind} data-testid="merge-ask">
  <p data-decision-question=""><VisibleText text={words.question} /></p>
  {reason !== undefined && <p data-decision-reason=""><VisibleText text={reason} /></p>}
  {words.lock !== undefined && <p data-decision-lock="" data-testid="merge-ask-lock"><VisibleText text={words.lock} /></p>}
  {ready && <InlineFacts chips={card.evidence} risk={card.risk} />}
  {ready && <p data-decision-next=""><VisibleText text={here ? NOT_DEPLOYED_WORDS : MERGE_ON_GITHUB_WORDS} /></p>}
  <Group gap="sm" data-decision-actions="">
   {mergeNow !== undefined && <LinkButton component={Link} to={taskHref + "#pull-request"} data-testid="merge-ask-merge" onClick={() => { askMergeConfirm(mergeNow.sessionId); }}>{mergeNow.label}</LinkButton>}
   {mergeNow === undefined && links.map(pull => <LinkButton key={pull.row.key} component="a" href={pull.url} target="_blank" rel="noopener noreferrer" aria-label={links.length > 1 ? label + ": " + pull.row.label : undefined}>{links.length > 1 ? label + ": " + pull.row.label : label}</LinkButton>)}
   {mergeNow === undefined && links.length === 0 && taskHref !== "" && task !== undefined && <LinkButton component={Link} to={taskHref + "#pull-request"}>Open the task to merge on GitHub</LinkButton>}
   {details && <DecisionDetailsButton decision={decision} label="Open the details" />}
  </Group>
 </DecisionFrame>;
}
