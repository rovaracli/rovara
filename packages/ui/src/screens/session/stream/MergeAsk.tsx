import { Group, Button as LinkButton } from "@mantine/core";
import { Link } from "react-router";
import type { ReadDecision } from "../../../api/decisions.js";
import { DecisionFrame } from "../../../design/DecisionFrame.js";
import { DecisionDetailsButton } from "../../../design/DecisionDetails.js";
import { InlineFacts } from "../../../design/DecisionCard.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { isGithubUrl, safeExternalUrl } from "../../../text/links.js";
import { draftWords } from "../MergeSection.js";
import { pullRowsOf, type PullRow } from "../merge-facts.js";
import type { ReadTask } from "../workspace-types.js";

/** What the bar says about merging: Rovara's hosted app never merges for a person, so the way to merge is GitHub, and the words say so. */
export const MERGE_ON_GITHUB_WORDS = "Rovara doesn't merge here. Merging puts the code in main; it doesn't deploy it.";
/** The label of the one button: it opens the pull request, and its words say what it is for. */
export const OPEN_TO_MERGE_LABEL = "Open on GitHub to merge";
const HELD_PREFIX = /^held as a draft/iu;

/** The open pull requests of the task, with a github.com link when Code sent one. */
export function openPulls(task: ReadTask | undefined): Array<{ row: PullRow; url: string | undefined }> {
 return (task === undefined ? [] : pullRowsOf(task, undefined)).filter(row => row.state === "open").map(row => ({ row, url: row.url !== undefined && isGithubUrl(row.url) ? safeExternalUrl(row.url) : undefined }));
}

/**
 * A merge card as the Now bar and the Inbox draw it (Batch 1204Y fixes): never "Merge this pull request?" with an Approve button, because Rovara does not merge. A pull request that is ready says so and
 * opens on GitHub ("Open on GitHub to merge"); a draft says it is a draft, with Code's proof-hold words when the change proof is holding it, and offers no merge at all.
 */
export function MergeAsk({ decision, task, taskHref = "" }: { decision: ReadDecision; task?: ReadTask | undefined; taskHref?: string }) {
 const { card } = decision, pulls = openPulls(task), draft = pulls.length > 0 && pulls.every(pull => pull.row.tracked?.draft === true);
 const held = card.riskReasons.find(reason => HELD_PREFIX.test(reason.trim()));
 const question = draft ? (pulls.length === 1 ? "The pull request is still a draft." : String(pulls.length) + " pull requests are still drafts.") : "Ready to merge. Merge it on GitHub.";
 const reason = draft ? (held === undefined ? draftWords(pulls.length).replace(/^(?:The pull request is still a draft|\d+ pull requests are still drafts)\.\s*/u, "") : held.trim() + " Mark it ready on GitHub if you have checked it, or ask for changes.") : card.recommended.why;
 const links = pulls.filter(pull => pull.url !== undefined);
 const label = draft ? "Open on GitHub" : OPEN_TO_MERGE_LABEL;
 return <DecisionFrame as="section" title={card.title} actions={null} data-risk={card.risk} data-compact="" data-merge-ask={draft ? "draft" : "ready"} data-testid="merge-ask">
  <p data-decision-question=""><VisibleText text={question} /></p>
  <p data-decision-reason=""><VisibleText text={reason} /></p>
  {!draft && <InlineFacts chips={card.evidence} risk={card.risk} />}
  {!draft && <p data-decision-next=""><VisibleText text={MERGE_ON_GITHUB_WORDS} /></p>}
  <Group gap="sm" data-decision-actions="">
   {links.map(pull => <LinkButton key={pull.row.key} component="a" href={pull.url} target="_blank" rel="noopener noreferrer" aria-label={links.length > 1 ? label + ": " + pull.row.label : undefined}>{links.length > 1 ? label + ": " + pull.row.label : label}</LinkButton>)}
   {links.length === 0 && taskHref !== "" && <LinkButton component={Link} to={taskHref + "#pull-request"}>Open the task to merge on GitHub</LinkButton>}
   <DecisionDetailsButton decision={decision} label="Open the details" />
  </Group>
 </DecisionFrame>;
}
