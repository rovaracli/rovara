import { List, Stack, Text } from "@mantine/core";
import { useTaskDocument } from "../../../api/work.js";
import type { ReadDecision } from "../../../api/decisions.js";
import { VisibleText } from "../../../design/VisibleText.js";
import type { ReadSession } from "../SessionHeader.js";
import type { ReadTask } from "../workspace-types.js";
import { runLimitOf } from "../../../api/plan-pick.js";
import { sectionsOfPlan } from "./plan-sections.js";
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

/** The files Code's card itself lists ("Files that change"), for a design whose document could not be read or names none. */
function cardFiles(decision: ReadDecision): string[] { return decision.details.find(group => group.tab === undefined && group.title === "Files that change")?.lines ?? []; }
/** What the design card says about the design: the claims it covers, how they work, the files and what stays. Each part appears only when the design has it; long parts are cut with "and N more". */
function designFaceOf(sections: ReturnType<typeof sectionsOfPlan>, decision: ReadDecision): Array<{ title: string; testId: string; lines: string[] }> {
 const files = sections.files.length > 0 ? sections.files : cardFiles(decision);
 const parts = [
  { title: "What you are approving", testId: "design-covers", lines: claimLines(sections.claims.map(claim => claim.text)) },
  { title: "How it will work", testId: "design-how", lines: claimLines(sections.claims.flatMap(claim => claim.how)) },
  { title: "Files that change", testId: "design-files", lines: claimLines(files) },
  { title: "Not changing", testId: "design-not-changing", lines: claimLines(sections.notChanging) },
 ];
 return parts.filter(part => part.lines.length > 0);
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
 // A design card is approved on the design itself: what it covers, how it works, the files it changes and what it leaves alone (G1204-94). Code serves the design document; the card's own "Files that change" group stands in until it is read.
 const design = useTaskDocument(kind === "approve_design" && decision.tabs === undefined ? taskId : undefined, "design");
 if (!APPROVALS.has(kind)) return null;
 const designFace = design.data === undefined ? undefined : designFaceOf(sectionsOfPlan(design.data), decision);
 const claims = wantsClaims && plan.data !== undefined ? claimLines(plan.data.requirements.map(requirement => requirement.title)) : [];
 // A plan priced from its own plan is the task's `runEstimateFromPlan` (its card's words, "This plan: ...", say the same for a Code that does not serve the field yet). Both shapes work: an older Code's card keeps the one "Estimate" line.
 // The card's own choices already state the limit when it has one (`PlanChoices`), so this block adds it only when the card has none: one limit line, never two.
 // Room for the owner's two coming decisions (a plan above $25 says so plainly and only an owner or admin approves it; "Planning needs more than expected" is its own card kind): their words join `planLines` here once Code's shapes are final.
 const fromPlan = kind === "approve_plan" && pricedFromPlan(task, decision.card.next.text);
 const planLines = fromPlan ? planPricedCostLines(task?.runEstimate, { highUsd: decision.card.next.costUsd, omitLimit: runLimitOf(decision.card) !== undefined }) : [];
 const cost = fromPlan ? undefined : approvalCostLine(session.money, task?.runEstimate);
 if (claims.length === 0 && cost === undefined && planLines.length === 0 && designFace === undefined) return null;
 return <Stack gap={4} mb="sm" data-testid="approval-context">
  {claims.length > 0 && <Stack gap={2}><Text size="xs" c="dimmed">What you are approving</Text>
   <List size="sm" spacing={2} aria-label="What you are approving">{claims.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List></Stack>}
  {designFace?.map(part => <Stack key={part.title} gap={2} data-testid={part.testId}><Text size="xs" c="dimmed">{part.title}</Text>
   <List size="sm" spacing={2} aria-label={part.title}>{part.lines.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List></Stack>)}
  {cost !== undefined && <Text size="xs" c="dimmed" data-testid="approval-cost"><VisibleText text={cost} /></Text>}
  {planLines.length > 0 && <Stack gap={0} data-testid="approval-cost">{planLines.map((line, index) => <Text key={index} size="xs" c="dimmed"><VisibleText text={line} /></Text>)}</Stack>}
 </Stack>;
}
