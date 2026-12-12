import { useState } from "react";
import { Group, List, Stack, Text } from "@mantine/core";
import { Button } from "../../../design/Button.js";
import { DecisionDetailsDrawer } from "../../../design/DecisionDetails.js";
import { useTaskDocument, type ReadPlan } from "../../../api/work.js";
import { repositoryRelative } from "../../../api/plan-design.js";
import { criterionLine, ownCriteria } from "./PlanPanel.js";
import type { ReadDecision } from "../../../api/decisions.js";
import { VisibleText } from "../../../design/VisibleText.js";
import type { ReadSession } from "../SessionHeader.js";
import type { ReadTask } from "../workspace-types.js";
import { runLimitOf } from "../../../api/plan-pick.js";
import { sectionsOfPlan } from "./plan-sections.js";
import { approvalCostLine, planPricedCostLines, pricedFromPlan } from "./StreamCostLine.js";
import { CardComments } from "./CardComments.js";

/** How many claims an approval card lists before "and N more". */
export const CLAIMS_SHOWN = 3;
const APPROVALS: ReadonlySet<string> = new Set(["approve_requirements", "approve_design", "approve_plan"]);

/** The longest a claim runs on a card before it is cut with "…" (the plan document has the whole text). */
export const CLAIM_SHOWN_MAX = 140;
const cut = (title: string): string => { const one = title.replace(/\s+/gu, " ").trim(); return one.length <= CLAIM_SHOWN_MAX ? one : one.slice(0, CLAIM_SHOWN_MAX - 1).trimEnd() + "…"; };

/**
 * W1211-29: the requirements a card approves, each with the sub-lines under it (a person approves those too), the first CLAIMS_SHOWN requirements then "and N more"; and the count of both ("2 requirements, 4 lines").
 * The top line of a requirement whose only criterion says the same thing is not repeated (`ownCriteria`).
 */
export function requirementLines(requirements: ReadPlan["requirements"]): { lines: string[]; count: string } {
 const shown = requirements.slice(0, CLAIMS_SHOWN), more = requirements.length - shown.length;
 const lines = shown.flatMap(requirement => [cut(requirement.id + " " + requirement.title), ...ownCriteria(requirement).map(line => cut(line.id + " " + criterionLine(line.when, line.then)))]);
 const all = requirements.reduce((sum, requirement) => sum + 1 + ownCriteria(requirement).length, 0);
 return { lines: more > 0 ? [...lines, "and " + String(more) + " more"] : lines, count: String(requirements.length) + (requirements.length === 1 ? " requirement, " : " requirements, ") + String(all) + (all === 1 ? " line" : " lines") };
}

/** The files Code's card itself lists ("Files that change"), for a design whose document could not be read or names none. */
function cardFiles(decision: ReadDecision): string[] { return decision.details.find(group => group.tab === undefined && group.title === "Files that change")?.lines ?? []; }
type FacePart = { title: string; testId: string; lines: string[]; more: number; /** One comma-separated line (short names), not a list: the card stays short enough to show its buttons. */ inline?: boolean };
const faceLines = (titles: readonly string[]): { lines: string[]; more: number } => ({ lines: titles.slice(0, CLAIMS_SHOWN).map(cut), more: Math.max(0, titles.length - CLAIMS_SHOWN) });
/**
 * What the design card says about the design (W1211-34): the design record's approach, what changes where, and its risks, the same as the Design panel; never the requirement lines again (the requirements card showed
 * those). A design written before Rovara wrote full designs (no design record) shows its files and what stays. Each part appears only when the design has it; the first three lines show, the rest are "and N more".
 */
function designFaceOf(document: ReadPlan | undefined, decision: ReadDecision): FacePart[] {
 const design = document?.design, sections = document === undefined ? undefined : sectionsOfPlan(document);
 const parts = design !== undefined ? [
  { title: "Approach", testId: "design-approach", ...faceLines(design.approach === undefined ? [] : [design.approach]) },
  { title: "What changes", testId: "design-changes", ...faceLines(design.changes.map(row => repositoryRelative(row.area) + ": " + row.change)) },
  { title: "Risks", testId: "design-risks", ...faceLines((design.risks ?? []).map(row => row.mitigation === undefined ? row.risk : row.risk + " (" + row.mitigation + ")")) },
 ] : [
  { title: "Files that change", testId: "design-files", inline: true, ...faceLines(sections !== undefined && sections.files.length > 0 ? sections.files : cardFiles(decision)) },
  { title: "Not changing", testId: "design-not-changing", inline: true, ...faceLines(sections?.notChanging ?? []) },
 ];
 return parts.filter(part => part.lines.length > 0);
}
/** The design inside the decision card: a small heading and up to three lines per part, and "and N more" opens the details. */
function DesignFace({ parts, decision }: { parts: FacePart[]; decision: ReadDecision }) {
 const [open, setOpen] = useState(false);
 return <>
  {parts.map(part => {
   const more = part.more > 0 && <Button variant="quiet" aria-haspopup="dialog" onClick={() => { setOpen(true); }}>{"and " + String(part.more) + " more"}</Button>;
   return <Stack key={part.title} gap={2} data-testid={part.testId}><Text component="h4" size="xs" fw={600} m={0}>{part.title}</Text>
    {part.inline === true
     ? <Group gap={4} wrap="wrap" role="group" aria-label={part.title}><Text size="sm"><VisibleText text={part.lines.join(part.lines.every(line => /[.!?]$/u.test(line)) ? " " : ", ")} /></Text>{more}</Group>
     : <><List size="sm" spacing={0} aria-label={part.title}>{part.lines.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List>{more}</>}</Stack>;
  })}
  {open && <DecisionDetailsDrawer decision={decision} onClose={() => { setOpen(false); }} />}
 </>;
}

/**
 * What a requirements, design or plan approval card leaves out: the claims being approved (read from the plan document, so the person does not have to open details to see what "1 claim" is),
 * and the task's estimate and limit. Only what was served is shown; nothing is shown when neither is.
 */
export function ApprovalContext({ session, task, decision, taskHref = "" }: { session: ReadSession; task: ReadTask | undefined; decision: ReadDecision; taskHref?: string }) {
 const kind = decision.card.kind, taskId = task?.taskId;
 const wantsClaims = kind === "approve_requirements" || decision.tabs?.some(tab => tab.id === "requirements") === true;
 // The claims live in the document the card approves: a Full task has its requirements long before any plan exists, so reading "the plan" found nothing and the card said only "3 claims".
 const plan = useTaskDocument(wantsClaims ? taskId : undefined, kind === "approve_plan" ? "plan" : "requirements");
 // A design card is approved on the design itself: what it covers, how it works, the files it changes and what it leaves alone (G1204-94). Code serves the design document; the card's own "Files that change" group stands in until it is read.
 const design = useTaskDocument(kind === "approve_design" && decision.tabs === undefined ? taskId : undefined, "design");
 if (!APPROVALS.has(kind)) return null;
 // A design that could not be read still gives the files Code's own card lists (the card hides its "Files named" chip because this block says it).
 const face = design.data !== undefined ? designFaceOf(design.data, decision) : design.isError ? designFaceOf(undefined, decision) : undefined;
 const designFace = face === undefined || face.length === 0 ? undefined : face;
 const approving = wantsClaims && plan.data !== undefined && plan.data.requirements.length > 0 ? requirementLines(plan.data.requirements) : undefined, claims = approving?.lines ?? [];
 // A plan priced from its own plan is the task's `runEstimateFromPlan` (its card's words, "This plan: ...", say the same for a Code that does not serve the field yet). Both shapes work: an older Code's card keeps the one "Estimate" line.
 // The card's own choices already state the limit when it has one (`PlanChoices`), so this block adds it only when the card has none: one limit line, never two.
 // Room for the owner's two coming decisions (a plan above $25 says so plainly and only an owner or admin approves it; "Planning needs more than expected" is its own card kind): their words join `planLines` here once Code's shapes are final.
 const fromPlan = kind === "approve_plan" && pricedFromPlan(task, decision.card.next.text);
 const planLines = fromPlan ? planPricedCostLines(task?.runEstimate, { highUsd: decision.card.next.costUsd, omitLimit: runLimitOf(decision.card) !== undefined }) : [];
 const cost = fromPlan ? undefined : approvalCostLine(session.money, task?.runEstimate, task?.workflow?.path === "QUICK");
 // Each requirement of the document being approved can be commented on, from the card itself (G1204-146).
 const commentOn = taskId !== undefined && session.you?.actions?.includes("comment") === true ? (kind === "approve_design" ? "design" as const : kind === "approve_plan" ? "plan" as const : "requirements" as const) : undefined;
 if (claims.length === 0 && cost === undefined && planLines.length === 0 && designFace === undefined && commentOn === undefined) return null;
 return <Stack gap={4} mt={6} data-testid="approval-context">
  {claims.length > 0 && <Stack gap={2}><Text component="h4" size="xs" fw={600} m={0}>What you are approving<Text span size="xs" c="dimmed" fw={400} data-testid="approving-count">{" · " + approving!.count}</Text></Text>
   <List size="sm" spacing={0} aria-label="What you are approving">{claims.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List>
   {commentOn !== undefined && <CardComments taskId={taskId!} document={commentOn} taskHref={taskHref} />}</Stack>}
  {designFace !== undefined && <DesignFace parts={designFace} decision={decision} />}
  {cost !== undefined && <Text size="xs" c="dimmed" data-testid="approval-cost"><VisibleText text={cost} /></Text>}
  {planLines.length > 0 && <Stack gap={0} data-testid="approval-cost">{planLines.map((line, index) => <Text key={index} size="xs" c="dimmed"><VisibleText text={line} /></Text>)}</Stack>}
  {commentOn !== undefined && claims.length === 0 && <CardComments taskId={taskId!} document={commentOn} taskHref={taskHref} />}
 </Stack>;
}
