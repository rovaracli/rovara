import { List, Stack, Text } from "@mantine/core";
import { useTaskDocument } from "../../../api/work.js";
import type { ReadDecision } from "../../../api/decisions.js";
import { VisibleText } from "../../../design/VisibleText.js";
import type { ReadSession } from "../SessionHeader.js";
import type { ReadTask } from "../workspace-types.js";
import { runLimitOf } from "../../../api/plan-pick.js";
import { approvalCostLine, planPricedCostLines, pricedFromPlan } from "./StreamCostLine.js";

/** How many claims an approval card lists before "and N more". */
export const CLAIMS_SHOWN = 3;
const APPROVALS: ReadonlySet<string> = new Set(["approve_requirements", "approve_design", "approve_plan"]);

/** The longest a claim runs on a card before it is cut with "…" (the plan document has the whole text). */
export const CLAIM_SHOWN_MAX = 140;
const cut = (title: string): string => { const one = title.replace(/\s+/gu, " ").trim(); return one.length <= CLAIM_SHOWN_MAX ? one : one.slice(0, CLAIM_SHOWN_MAX - 1).trimEnd() + "…"; };
/** The claims as the card lists them: the first three (long ones shortened), then "and 2 more". */
export function claimLines(titles: readonly string[]): string[] {
 const shown = titles.slice(0, CLAIMS_SHOWN).map(cut), more = titles.length - shown.length;
 return more > 0 ? [...shown, "and " + String(more) + " more"] : shown;
}

/**
 * What a requirements, design or plan approval card leaves out: the claims being approved (read from the plan document, so the person does not have to open details to see what "1 claim" is),
 * and the task's estimate and limit. Only what was served is shown; nothing is shown when neither is.
 */
export function ApprovalContext({ session, task, decision }: { session: ReadSession; task: ReadTask | undefined; decision: ReadDecision }) {
 const kind = decision.card.kind, taskId = task?.taskId;
 const wantsClaims = kind === "approve_requirements" || decision.tabs?.some(tab => tab.id === "requirements") === true;
 // The claims live in the document the card approves: a Full task has its requirements long before any plan exists, so reading "the plan" found nothing and the card said only "3 claims".
 const plan = useTaskDocument(wantsClaims ? taskId : undefined, kind === "approve_plan" ? "plan" : "requirements");
 if (!APPROVALS.has(kind)) return null;
 const claims = wantsClaims && plan.data !== undefined ? claimLines(plan.data.requirements.map(requirement => requirement.title)) : [];
 // A plan priced from its own plan is the task's `runEstimateFromPlan` (its card's words, "This plan: ...", say the same for a Code that does not serve the field yet). Both shapes work: an older Code's card keeps the one "Estimate" line.
 // The card's own choices already state the limit when it has one (`PlanChoices`), so this block adds it only when the card has none: one limit line, never two.
 // Room for the owner's two coming decisions (a plan above $25 says so plainly and only an owner or admin approves it; "Planning needs more than expected" is its own card kind): their words join `planLines` here once Code's shapes are final.
 const fromPlan = kind === "approve_plan" && pricedFromPlan(task, decision.card.next.text);
 const planLines = fromPlan ? planPricedCostLines(task?.runEstimate, { highUsd: decision.card.next.costUsd, omitLimit: runLimitOf(decision.card) !== undefined }) : [];
 const cost = fromPlan ? undefined : approvalCostLine(session.money, task?.runEstimate);
 if (claims.length === 0 && cost === undefined && planLines.length === 0) return null;
 return <Stack gap={4} mb="sm" data-testid="approval-context">
  {claims.length > 0 && <Stack gap={2}><Text size="xs" c="dimmed">What you are approving</Text>
   <List size="sm" spacing={2} aria-label="What you are approving">{claims.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List></Stack>}
  {cost !== undefined && <Text size="xs" c="dimmed" data-testid="approval-cost"><VisibleText text={cost} /></Text>}
  {planLines.length > 0 && <Stack gap={0} data-testid="approval-cost">{planLines.map((line, index) => <Text key={index} size="xs" c="dimmed"><VisibleText text={line} /></Text>)}</Stack>}
 </Stack>;
}
