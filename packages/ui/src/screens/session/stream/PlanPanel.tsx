import { useEffect, useState } from "react";
import { useInRouterContext, useLocation } from "react-router";
import { Badge, Button, Group, List, Loader, Stack, Text } from "@mantine/core";
import { useTaskComments, useTaskDocument, type ReadComment, type ReadPlan, type ReadPlannedCheck } from "../../../api/work.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { CriterionRow } from "../CriterionRow.js";
import { CommentScopeProvider } from "../CommentScopeProvider.js";
import { COMMENTS_READ_ONLY, commentCount, commentHeader, commentsOn, useCommentScope, type CommentDocument, type PostComment } from "../plan-comment.js";
import { PlanSection, onlyCited } from "./PlanSections.js";
import { planChanges } from "./plan-diff.js";
import { DesignSections, OLD_DESIGN_NOTE } from "./DesignSections.js";
import { repositoryRelative } from "../../../api/plan-design.js";

/** The line over a document's requirement list, in the words of the approval card: what the requirements say, how the design works, what the plan does. */
const LIST_HEADINGS: Record<CommentDocument, string> = { requirements: "What it must do", design: "How it will work", plan: "What it will do" };
const ITEM_WORDS = { todo: "Not started", running: "Working", done: "Done", blocked: "Blocked" } as const;

/** One acceptance line. An empty condition leaves out the "When" prefix, so there is no stray "When , ". */
export function criterionLine(when: string, then: string): string {
 const condition = when.trim();
 return condition === "" ? then : "When " + condition + ", " + then;
}
/**
 * The criteria to list under a claim's heading. A claim with no sub-claims is its own one criterion (Cloud serves it so), whose words are the heading's: it shows once, as the heading, not again as a bullet (G1204-72).
 * A criterion that repeats the heading is left out; the others stay.
 */
export function ownCriteria(requirement: ReadPlan["requirements"][number]): ReadPlan["requirements"][number]["criteria"] {
 const same = (criterion: { when: string; then: string }): boolean => criterionLine(criterion.when, criterion.then).trim() === requirement.title.trim();
 return requirement.criteria.filter(criterion => !same(criterion));
}

/** The checks that prove a requirement: those naming it or one of its criteria (or a claim deeper under it). */
export function checksFor(plan: ReadPlan, requirementId: string): ReadPlannedCheck[] {
 return (plan.checkPlan ?? []).filter(check => check.claims.some(claim => claim === requirementId || claim.startsWith(requirementId + ".")));
}
/** The checks that name no requirement of the plan (they prove something Not changing, or Code named no claim). */
export function otherChecks(plan: ReadPlan): ReadPlannedCheck[] {
 const ids = plan.requirements.map(requirement => requirement.id);
 return (plan.checkPlan ?? []).filter(check => !check.claims.some(claim => ids.some(id => claim === id || claim.startsWith(id + "."))));
}

/** One planned check in plain words: its name, what it runs, and what it should do before the change. */
function CheckLine({ check }: { check: ReadPlannedCheck }) {
 const does = check.does === undefined || check.does === "" ? "" : check.does.charAt(0).toUpperCase() + check.does.slice(1) + ".";
 return <List.Item data-check={check.id}><Text size="xs" component="span"><strong><VisibleText text={check.label} /></strong>{does !== "" && <>: <VisibleText text={does} /></>}{check.direction !== undefined && <> <VisibleText text={check.direction.charAt(0).toUpperCase() + check.direction.slice(1) + "."} /></>}{check.other.length > 0 && <> Also covers <VisibleText text={check.other.join(", ")} />.</>}</Text></List.Item>;
}
export function CheckList({ checks, label }: { checks: readonly ReadPlannedCheck[]; label: string }) {
 if (checks.length === 0) return null;
 return <Stack gap={2} data-testid="plan-checks-for"><Text size="xs" c="dimmed">{label}</Text><List size="xs" spacing={2} aria-label={label}>{checks.map((check, index) => <CheckLine key={(check.id ?? "") + ":" + String(index)} check={check} />)}</List></Stack>;
}

/** The address (without `#`) of one requirement in the Requirements panel: the panel's hash, then the requirement's number. */
export const requirementAddress = (id: string): string => "requirements/" + encodeURIComponent(id);
/** The id of a requirement's row in the Requirements document, which the chips of a design link to. */
export const requirementRowId = (id: string): string => "requirements-requirement-" + id;

/** Opens the row a link such as `#requirements/2` (or `#doc-requirements/2` on the task page) names: it scrolls into view and is outlined. */
function LinkedRequirement() {
 const hash = useLocation().hash;
 useEffect(() => {
  const match = /^#(?:doc-)?requirements\/(.+)$/u.exec(hash);
  if (match === null) return undefined;
  let id: string;
  try { id = decodeURIComponent(match[1]!); } catch { return undefined; }
  const row = globalThis.document.getElementById(requirementRowId(id));
  if (row === null) return undefined;
  row.scrollIntoView?.({ block: "center" });
  row.setAttribute("data-linked", "true");
  const previous = row.style.outline;
  row.style.outline = "2px solid var(--mantine-primary-color-filled, #228be6)";
  return () => { row.removeAttribute("data-linked"); row.style.outline = previous; };
 }, [hash]);
 return null;
}

/** What a plan version is, in the words of the panel: the plan's headline, requirements with their planned checks, steps, files, risks and estimate. `onComment` adds the comment box on each requirement. */
export function PlanBody({ plan, label = "Plan", document = "plan", comments = [], onComment, readOnly = false, requirementHash = requirementAddress, keptOldLine }: { plan: ReadPlan; label?: string; document?: CommentDocument; comments?: readonly ReadComment[]; onComment?: PostComment | undefined; readOnly?: boolean; /** The address of a requirement in the Requirements panel (the design's chips link to it). */ requirementHash?: (id: string) => string; /** What the feed said when the design was kept in the older form after its one more try. */ keptOldLine?: string | undefined }) {
 const { standing } = useCommentScope(), canComment = onComment !== undefined && !readOnly, count = commentCount(comments, document), others = otherChecks(plan), inRouter = useInRouterContext();
 // A design that carries its own design shows it instead of the requirements again; one written before that (or kept in the older form) shows the requirements as it always did, with a quiet note.
 const design = document === "design" ? plan.design : undefined, olderDesign = document === "design" && design === undefined;
 // The words about who reads a comment sit only where a box does: a requirement row, or (a design with its own design) a covered requirement or the design as a whole.
 const hasBoxes = canComment && (design !== undefined || plan.requirements.length > 0);
 return <Stack gap="sm" data-testid={"plan-body-" + document}>
  <Group gap="xs"><Text fw={600} size="sm">{plan.version === undefined ? label : label + " v" + String(plan.version)}</Text>
   {plan.approved !== undefined && <Badge variant="light" color={plan.approved ? "green" : "gray"} style={{ color: "var(--rv-text)" }}>{plan.approved ? "Approved" : "Not approved yet"}</Badge>}
   {!readOnly && <Text size="xs" c="dimmed" data-testid="comment-count">{count === 0 ? "No comments" : count === 1 ? "1 comment" : String(count) + " comments"}</Text>}</Group>
  {plan.headline !== undefined && <Text size="sm"><VisibleText text={plan.headline} /></Text>}
  {hasBoxes && <Text size="xs" c="dimmed" data-testid="comment-who-reads-panel">{commentHeader(standing)}</Text>}
  {!readOnly && onComment === undefined && standing.role === "viewer" && <Text size="xs" c="dimmed" data-testid="comments-read-only">{COMMENTS_READ_ONLY}</Text>}
  {document === "requirements" && inRouter && <LinkedRequirement />}
  {olderDesign && keptOldLine !== undefined && <Text size="sm" data-testid="design-kept-old"><VisibleText text={keptOldLine} /></Text>}
  {olderDesign && <Text size="xs" c="dimmed" data-testid="design-old-note">{OLD_DESIGN_NOTE}</Text>}
  {design !== undefined && <DesignSections design={design} requirements={plan.requirements} requirementHash={requirementHash} comments={comments} onComment={canComment ? onComment : undefined} />}
  {design === undefined && plan.requirements.length > 0 && <Text size="xs" c="dimmed" fw={600} data-testid="plan-list-heading">{LIST_HEADINGS[document]}</Text>}
  {design === undefined && plan.requirements.map(requirement => { const lines = ownCriteria(requirement), proving = checksFor(plan, requirement.id); return <Stack key={requirement.id} gap={4} data-requirement={requirement.id} {...(document === "requirements" ? { id: requirementRowId(requirement.id) } : {})}>
   <CriterionRow criterion={{ id: requirement.id, when: "", then: requirement.title, taskIds: [] }} comments={commentsOn(comments, document, requirement.id)} onComment={canComment ? onComment : undefined} />
   {lines.map(criterion => <CriterionRow key={criterion.id} criterion={criterion} comments={commentsOn(comments, document, criterion.id)} onComment={canComment ? onComment : undefined} />)}
   <CheckList checks={proving} label={"Checks for requirement " + requirement.id} />
  </Stack>; })}
  <CheckList checks={others} label={plan.requirements.length === 0 ? "Checks planned" : "Also checked"} />
  {plan.requirements.length === 0 && plan.checkPlan === undefined && plan.checks.length > 0 && <Stack gap={2}><Text size="xs" c="dimmed">Checks planned</Text><List size="xs" spacing={2}>{plan.checks.map((check, index) => <List.Item key={index}><VisibleText text={check} /></List.Item>)}</List></Stack>}
  {plan.steps !== undefined && <Stack gap={2} data-testid="plan-steps"><Text size="xs" c="dimmed">Steps</Text><List type="ordered" size="xs" spacing={2} aria-label="Steps">{plan.steps.map((step, index) => <List.Item key={index}><strong><VisibleText text={step.title} /></strong>{step.description !== undefined && <>: <VisibleText text={step.description} /></>}</List.Item>)}</List></Stack>}
  {plan.tasks.length > 0 && <Stack gap={2}><Text size="xs" c="dimmed">Progress</Text><List type="ordered" size="xs" spacing={2}>{plan.tasks.map(task => <List.Item key={task.id}><VisibleText text={task.title + " · " + ITEM_WORDS[task.status]} /></List.Item>)}</List></Stack>}
  {design === undefined && <PlanSection title="Files that change" items={(plan.files ?? []).map(repositoryRelative)} testId="plan-files" />}
  {plan.notChanging !== undefined && plan.notChanging.length > 0 && <Stack gap={2} data-testid="plan-not-changing"><Text size="xs" c="dimmed">Not changing</Text><List size="xs" spacing={2}>{plan.notChanging.map((item, index) => <List.Item key={index}><VisibleText text={item} /></List.Item>)}</List></Stack>}
  {design === undefined && <PlanSection title="Risks to know" items={plan.risks ?? []} testId="plan-risks" />}
  <PlanSection title="Files it touches" items={onlyCited(design === undefined ? plan.files : undefined, plan.cited).map(repositoryRelative)} testId="plan-cited" />
  {plan.estimate !== undefined && <Text size="xs" c="dimmed">Estimate: <VisibleText text={plan.estimate} /></Text>}
 </Stack>;
}

/** The version before this one, from the versions Code keeps (or one less, when it names none). */
export function previousVersion(plan: ReadPlan): number | undefined {
 if (plan.version === undefined || plan.version <= 1) return undefined;
 const earlier = (plan.versions ?? []).filter(version => version < plan.version!);
 return earlier.length === 0 ? plan.version - 1 : Math.max(...earlier);
}

/** Under a plan that was rewritten: what changed from the version before (a sentence each), and that version behind a toggle. */
function EarlierVersion({ taskId, plan, document, version }: { taskId: string; plan: ReadPlan; document: CommentDocument; version: number }) {
 const [shown, setShown] = useState(false), earlier = useTaskDocument(taskId, document, version);
 if (earlier.isPending) return <Group gap="xs" role="status"><Loader size="xs" /><Text size="xs" c="dimmed">Loading v{version}</Text></Group>;
 if (earlier.isError) return <Text size="xs" c="dimmed">Version {version} can't be shown.</Text>;
 const changes = planChanges(earlier.data, plan);
 return <Stack gap={4} data-testid="plan-versions">
  <Text size="xs" c="dimmed">{"What changed from v" + String(version)}</Text>
  {changes.length === 0 ? <Text size="xs">{"Nothing in the requirements, checks or files differs from v" + String(version) + "."}</Text> : <List size="xs" spacing={2} aria-label={"What changed from v" + String(version)}>{changes.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List>}
  <Button variant="subtle" size="compact-xs" aria-expanded={shown} onClick={() => setShown(open => !open)}>{shown ? "Hide v" + String(version) : "Show v" + String(version)}</Button>
  {shown && <Stack gap="xs" pl="xs" data-testid="plan-earlier-version"><PlanBody plan={earlier.data} document={document} label={document === "plan" ? "Plan" : document === "design" ? "Design" : "Requirements"} readOnly /></Stack>}
 </Stack>;
}

/**
 * A document the task kept (the plan, the design or the requirements) with its comment boxes, its planned checks and, when it was rewritten, what changed. The comment boxes know who the reader is: a People viewer reads the
 * threads and cannot add to them, and a Code without comment routes shows no boxes. `waiting` is the task's word that its review is waiting, when the page has it.
 */
export function PlanView({ taskId, plan, label, document = "plan", onComment, notice, waiting, requirementHash, keptOldLine }: { taskId: string; plan: ReadPlan; label?: string; document?: CommentDocument; onComment?: PostComment | undefined; notice?: React.ReactNode; waiting?: boolean | undefined; requirementHash?: ((id: string) => string) | undefined; keptOldLine?: string | undefined }) {
 return <CommentScopeProvider taskId={taskId} document={document} plan={plan} waiting={waiting}><PlanViewBody taskId={taskId} plan={plan} {...(label === undefined ? {} : { label })} document={document} onComment={onComment} notice={notice} requirementHash={requirementHash} keptOldLine={keptOldLine} /></CommentScopeProvider>;
}
function PlanViewBody({ taskId, plan, label, document, onComment, notice, requirementHash, keptOldLine }: { taskId: string; plan: ReadPlan; label?: string; document: CommentDocument; onComment?: PostComment | undefined; notice?: React.ReactNode; requirementHash?: ((id: string) => string) | undefined; keptOldLine?: string | undefined }) {
 const comments = useTaskComments(taskId), before = previousVersion(plan), { standing } = useCommentScope();
 return <Stack gap="sm">
  {notice}
  <PlanBody plan={plan} {...(label === undefined ? {} : { label })} document={document} comments={comments.data ?? []} onComment={standing.mayComment ? onComment : undefined} {...(requirementHash === undefined ? {} : { requirementHash })} keptOldLine={keptOldLine} />
  {before !== undefined && <EarlierVersion taskId={taskId} plan={plan} document={document} version={before} />}
 </Stack>;
}
