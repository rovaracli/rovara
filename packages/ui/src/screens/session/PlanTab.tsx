import { lazy, Suspense } from "react";
import { List } from "@mantine/core";
import { useAppHost } from "../../host.js";
import { IconButton } from "../../design/IconButton.js";
import { Button } from "../../design/Button.js";
import { Money } from "../../design/Money.js";
import { CRITIC_NOT_CHECKED_LINE, planTooBigSentence, estimateWords, formatMinutes, limitWords, microsOfUsd, planEstimateWords } from "@agentx/contracts/web";
import { LIMIT_IF_APPROVED_WORDS, pricedFromPlan } from "./stream/StreamCostLine.js";
import type { MarkdownComment } from "../../design/SafeMarkdown.js";
import { planParts } from "./plan-parts.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import type { ReadSession } from "./SessionHeader.js";
import { visibleAnchor, workflowStateWords, type ReadTask, type CommentOnPart } from "./workspace-types.js";
const Markdown = lazy(async () => ({ default: (await import("../../design/SafeMarkdown.js")).SafeMarkdown }));
/** The plan on one screen (Decisions D5): Code built it from the plan document (the plan card's shape), so this only shows it. A plan too big for one screen says so. */
export function OneScreen({ one }: { one: NonNullable<ReadTask["planOneScreen"]> }) {
 return <section className="rv-plan-one" aria-label="Plan on one screen">
  <h2>Plan on one screen</h2>
  {one.tooBig && <p role="status">{planTooBigSentence()}</p>}
  <dl><dt>Problem</dt><dd><VisibleText text={one.asked} /></dd>
   <dt>Approach</dt><dd><ul><li><VisibleText text={one.willDo} /></li>{one.requirements.map(item => <li key={item.id}><VisibleText text={item.text} /></li>)}</ul></dd>
   {one.notInPlan !== undefined && one.notInPlan.length > 0 && <><dt>Not in this plan</dt><dd data-testid="plan-not-in-plan"><List size="sm" withPadding>{one.notInPlan.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List></dd></>}
   <dt>Files that change</dt><dd><VisibleText text={one.rows.changes} /></dd>
   <dt>Biggest risk</dt><dd><VisibleText text={one.rows.risk} /></dd>
   {one.rows.cost !== undefined && <><dt>Cost and time</dt><dd><VisibleText text={one.rows.cost} /></dd></>}
   <dt>How we'll know</dt><dd><ul>{one.requirements.map(item => <li key={item.id}><VisibleText text={item.text + ": " + item.how} /></li>)}</ul></dd></dl>
 </section>;
}
export function PlanTab({ session, task, onComment }: { session: ReadSession; task: ReadTask; onComment?: CommentOnPart | undefined }) {
 const host = useAppHost(), workflow = task.workflow, estimate = task.runEstimate;
 if (workflow?.planContent === undefined) return <p>No plan is available yet.</p>;
 const unchecked = workflow.critique?.status === "done" && workflow.critique.critiques.length === 0;
 const parts = planParts(workflow.planContent), version = workflow.artifacts.filter(artifact => artifact.type === "plan").reduce<number | undefined>((latest, artifact) => latest === undefined || artifact.version > latest ? artifact.version : latest, undefined);
 const comments: MarkdownComment[] = [];
 if (onComment !== undefined && version !== undefined) for (const candidate of session.anchors ?? []) {
  if (candidate.target !== "plan_block") continue;
  const anchor = visibleAnchor(session, "plan_block", candidate.targetId), index = /^p([1-9][0-9]{0,2})$/.exec(candidate.targetId)?.[1];
  const part = index === undefined ? undefined : parts[Number(index) - 1];
  if (anchor === undefined || part === undefined || anchor.revision !== "v" + String(version)) continue;
  // RULING Q35: attach only where a real id and an exact rendered block agree; never split Markdown or manufacture paragraph ids.
  comments.push({ ...part, control: <IconButton variant="quiet" label={"Comment on plan paragraph " + index} onClick={event => onComment(anchor, event.currentTarget)}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M4 4h12v9H9l-5 3V4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg></IconButton> });
 }
 const one = task.planOneScreen, full = <Suspense fallback={<Skeleton label="Loading the plan" />}><Markdown markdown={workflow.planContent} comments={comments} /></Suspense>;
 const awaiting = workflow.state === "WAITING" && (workflow.stage === "PLAN" || workflow.stage === "PLAN_REVIEW"), review = session.you.owner && awaiting;
 // The plan's own price is the task's `runEstimateFromPlan` (the one-screen plan's cost words, "This plan: ...", say the same for a Code that does not serve the field yet). Before the plan is approved the limit is what approving sets: spent so far plus up to.
 // The plan above $25 notice (owner or admin approves) will sit beside these lines once Code's decision-item shape is final.
 const fromPlan = pricedFromPlan(task, one?.rows.cost);
 const costWords = estimate === undefined || estimate.highUsd === undefined || Number.isNaN(microsOfUsd(estimate.highUsd)) ? undefined : fromPlan ? planEstimateWords(estimate.lowUsd, estimate.highUsd) : undefined;
 const limitUsd = estimate?.runLimitUsd;
 // The session's own approval page for this plan (Cloud's /v1/app/approve/plan-<session>); Code's task page only when there is none.
 const reviewUrl = session.approvals.find(each => each.approvalId === "plan-" + session.sessionId)?.confirmUrl ?? host.origin + "/review/" + encodeURIComponent(task.taskId) + "/task";
 return <section aria-label="Plan evidence"><div className="rv-plan-context"><p>{workflowStateWords(workflow.state)}</p>{estimate && <>{costWords !== undefined ? <p data-testid="plan-cost">{costWords}</p> : estimate.lowUsd !== undefined && estimate.highUsd !== undefined && <p>Estimated cost: {estimateWords(Math.round(estimate.lowUsd * 1e6), Math.round(estimate.highUsd * 1e6))}</p>}{limitUsd !== undefined && (fromPlan && awaiting && !Number.isNaN(microsOfUsd(limitUsd)) ? <p data-testid="plan-limit">{LIMIT_IF_APPROVED_WORDS}: {limitWords(microsOfUsd(limitUsd))} (spent so far plus up to)</p> : <p>Task limit: <Money usd={limitUsd} /></p>)}{estimate.minutes && <p>{"Estimated time: " + formatMinutes(estimate.minutes.low, estimate.minutes.high) + " to a pull request."}</p>}</>}{unchecked && <p>{CRITIC_NOT_CHECKED_LINE}</p>}{review && <Button variant="primary" onClick={() => host.openExternal(reviewUrl)}>Review and approve the plan</Button>}</div>{one && <OneScreen one={one} />}{one ? <details className="rv-plan-details"><summary>Details</summary>{full}</details> : full}</section>;
}
