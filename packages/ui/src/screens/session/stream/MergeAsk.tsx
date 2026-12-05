import { Group, Button as LinkButton } from "@mantine/core";
import { Link } from "react-router";
import type { ReadDecision } from "../../../api/decisions.js";
import { DecisionFrame } from "../../../design/DecisionFrame.js";
import { DecisionDetailsButton } from "../../../design/DecisionDetails.js";
import { InlineFacts } from "../../../design/DecisionCard.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { isGithubUrl, safeExternalUrl } from "../../../text/links.js";
import { draftWords, useMergeReadinessView } from "../MergeSection.js";
import { mergeAskWords } from "./merge-ask-state.js";
import { pullRowsOf, type PullRow } from "../merge-facts.js";
import type { ReadTask } from "../workspace-types.js";

/** What the bar says about merging: Rovara's hosted app never merges for a person, so the way to merge is GitHub, and the words say so. */
export const MERGE_ON_GITHUB_WORDS = "Rovara doesn't merge here. Merging puts the code in main; it doesn't deploy it.";
/** The label of the one button: it opens the pull request, and its words say what it is for. */
export const OPEN_TO_MERGE_LABEL = "Open on GitHub to merge";
const HELD_PREFIX = /^held\b/iu;

/** The open pull requests of the task, with a github.com link when Code sent one. */
export function openPulls(task: ReadTask | undefined): Array<{ row: PullRow; url: string | undefined }> {
 return (task === undefined ? [] : pullRowsOf(task, undefined)).filter(row => row.state === "open").map(row => ({ row, url: row.url !== undefined && isGithubUrl(row.url) ? safeExternalUrl(row.url) : undefined }));
}

/**
 * A merge card as the Now bar and the Inbox draw it (Batch 1204Y fixes): never "Merge this pull request?" with an Approve button, because Rovara does not merge. It says "Ready to merge" only when the Merge section's own
 * facts say so (the same merge read, the task's tracking and Code's proof hold: see `mergeAskWords`). A draft, a wait for someone else's approval, failing checks or held proof say that, with the Merge section's lock line, and
 * offer no merge at all. In the Inbox (no task read here) it claims nothing and sends the person to the task. `details` is false where the page already has its own "Open task" button.
 */
export function MergeAsk({ decision, task, taskHref = "", sessionId, details = true }: { decision: ReadDecision; task?: ReadTask | undefined; taskHref?: string; sessionId?: string | undefined; details?: boolean }) {
 const { card } = decision, pulls = openPulls(task);
 const { view, reading } = useMergeReadinessView(sessionId ?? "", sessionId === undefined ? undefined : task);
 const held = card.riskReasons.find(reason => HELD_PREFIX.test(reason.trim()));
 const words = mergeAskWords({ pulls: pulls.map(pull => pull.row), merge: task?.merge, view, reading: sessionId !== undefined && reading, held, draftReason: count => draftWords(count).replace(/^(?:The pull request is still a draft|\d+ pull requests are still drafts)\.\s*/u, "") });
 const ready = words.kind === "ready", reason = ready ? card.recommended.why : words.reason;
 const links = pulls.filter(pull => pull.url !== undefined);
 const label = ready ? OPEN_TO_MERGE_LABEL : "Open on GitHub";
 return <DecisionFrame as="section" title={card.title} actions={null} data-risk={card.risk} data-compact="" data-merge-ask={words.kind} data-testid="merge-ask">
  <p data-decision-question=""><VisibleText text={words.question} /></p>
  {reason !== undefined && <p data-decision-reason=""><VisibleText text={reason} /></p>}
  {words.lock !== undefined && <p data-decision-lock="" data-testid="merge-ask-lock"><VisibleText text={words.lock} /></p>}
  {ready && <InlineFacts chips={card.evidence} risk={card.risk} />}
  {ready && <p data-decision-next=""><VisibleText text={MERGE_ON_GITHUB_WORDS} /></p>}
  <Group gap="sm" data-decision-actions="">
   {links.map(pull => <LinkButton key={pull.row.key} component="a" href={pull.url} target="_blank" rel="noopener noreferrer" aria-label={links.length > 1 ? label + ": " + pull.row.label : undefined}>{links.length > 1 ? label + ": " + pull.row.label : label}</LinkButton>)}
   {links.length === 0 && taskHref !== "" && task !== undefined && <LinkButton component={Link} to={taskHref + "#pull-request"}>Open the task to merge on GitHub</LinkButton>}
   {details && <DecisionDetailsButton decision={decision} label="Open the details" />}
  </Group>
 </DecisionFrame>;
}
