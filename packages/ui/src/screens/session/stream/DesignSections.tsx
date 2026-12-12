import { Badge, Group, List, Stack, Text } from "@mantine/core";
import { Link, useInRouterContext } from "react-router";
import type { ReadComment, ReadRequirement } from "../../../api/work.js";
import { repositoryRelative, type ReadDesign } from "../../../api/plan-design.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { CriterionRow } from "../CriterionRow.js";
import { WHOLE_DOCUMENT, commentsOn, type PostComment } from "../plan-comment.js";

/** The line a design written before Rovara wrote full designs carries under its requirements. */
export const OLD_DESIGN_NOTE = "This design was written before Rovara wrote full designs.";
/** What Code's activity feed says when a new design still had no design section after the one more try (Code's own sentence, matched by its start). */
export const DESIGN_KEPT_OLD_MARK = "The design still has no design section.";

const Heading = ({ children }: { children: string }) => <Text component="h3" size="xs" c="dimmed" fw={600} m={0}>{children}</Text>;

/** A requirement's words by id, at any depth: a requirement's title, a criterion's sentence, or for a deeper id the nearest line above it. */
function requirementName(requirements: readonly ReadRequirement[], id: string): string | undefined {
 for (let at = id; at !== ""; at = at.includes(".") ? at.slice(0, at.lastIndexOf(".")) : "") {
  for (const requirement of requirements) { if (requirement.id === at) return requirement.title; const criterion = requirement.criteria.find(line => line.id === at); if (criterion !== undefined) return criterion.then; }
 }
 return undefined;
}

/** One chip that opens a requirement in the Requirements panel (the address names the panel and the requirement). */
function RequirementChip({ id, hash, title, name }: { id: string; hash: string; title: string | undefined; /** The requirement's own words (W1211-35: the chip said only "Requirement 1.1"). */ name: string | undefined }) {
 const inRouter = useInRouterContext(), label = name === undefined ? "Requirement " + id : id + " " + (name.length > 60 ? name.slice(0, 59).trimEnd() + "…" : name);
 return inRouter
  ? <Badge component={Link} to={{ hash }} preventScrollReset variant="light" title={title} data-requirement-chip={id} style={{ cursor: "pointer", textTransform: "none" }}>{label}</Badge>
  : <Badge component="a" href={"#" + hash} variant="light" title={title} data-requirement-chip={id} style={{ cursor: "pointer", textTransform: "none" }}>{label}</Badge>;
}

/**
 * A design's own design, as sections in order: Approach, What changes, Interfaces (only when it names some), Considered and not chosen, Risks, and Covers requirements (chips that open each requirement
 * in the Requirements panel). A section the design does not have is not drawn. Paths are shown repository-relative. `requirementHash` is the address (without `#`) of a requirement in the Requirements panel.
 *
 * Comments: Code anchors a comment to a numbered claim of the document (`claim:<id>`), a decision, a check, or the whole document, and a design's sections (approach, changes, interfaces, alternatives, risks) have no
 * ids of their own. So each requirement the design covers takes comments on that requirement's claim, and the design as a whole takes one box (`document`). With no `onComment` (a reader who cannot comment, or
 * an installation without comments) no box is drawn, and a thread that is already there still reads.
 */
export function DesignSections({ design, requirements, requirementHash, comments = [], onComment }: { design: ReadDesign; requirements: readonly ReadRequirement[]; requirementHash: (id: string) => string; comments?: readonly ReadComment[]; onComment?: PostComment | undefined }) {
 const whole = commentsOn(comments, "design", WHOLE_DOCUMENT);
 const covered = design.covers.map(cover => ({ cover, thread: commentsOn(comments, "design", cover.requirementId) })).filter(entry => onComment !== undefined || entry.thread.length > 0);
 return <Stack gap="sm" data-testid="design-sections">
  {design.approach !== undefined && <Stack gap={2} data-testid="design-approach"><Heading>Approach</Heading><Text size="sm"><VisibleText text={design.approach} /></Text></Stack>}
  {design.changes.length > 0 && <Stack gap={2} data-testid="design-changes"><Heading>What changes</Heading>
   <List size="sm" spacing={4} aria-label="What changes">{design.changes.map((row, index) => <List.Item key={index}>
    <Text size="sm" component="span"><strong><VisibleText text={repositoryRelative(row.area)} /></strong>{": "}<VisibleText text={row.change} /></Text>
    {row.why !== undefined && <Text size="xs" c="dimmed"><VisibleText text={row.why} /></Text>}
   </List.Item>)}</List></Stack>}
  {design.interfaces !== undefined && <Stack gap={2} data-testid="design-interfaces"><Heading>Interfaces</Heading>
   <List size="sm" spacing={4} aria-label="Interfaces">{design.interfaces.map((row, index) => <List.Item key={index}><Text size="sm" component="span"><strong><VisibleText text={row.what} /></strong>{row.change === undefined ? null : <>{": "}<VisibleText text={row.change} /></>}</Text></List.Item>)}</List></Stack>}
  {design.alternatives !== undefined && <Stack gap={2} data-testid="design-alternatives"><Heading>Considered and not chosen</Heading>
   <List size="sm" spacing={4} aria-label="Considered and not chosen">{design.alternatives.map((row, index) => <List.Item key={index}>
    <Text size="sm" component="span"><strong><VisibleText text={row.option} /></strong></Text>
    {row.whyNot !== undefined && <Text size="xs" c="dimmed"><VisibleText text={"Not chosen: " + row.whyNot} /></Text>}
   </List.Item>)}</List></Stack>}
  {design.risks !== undefined && <Stack gap={2} data-testid="design-risks"><Heading>Risks</Heading>
   <List size="sm" spacing={4} aria-label="Risks">{design.risks.map((row, index) => <List.Item key={index}>
    <Text size="sm" component="span"><strong><VisibleText text={row.risk} /></strong></Text>
    {row.mitigation !== undefined && <Text size="xs" c="dimmed"><VisibleText text={"How it is handled: " + row.mitigation} /></Text>}
   </List.Item>)}</List></Stack>}
  {design.covers.length > 0 && <Stack gap={4} data-testid="design-covers"><Heading>Covers requirements</Heading>
   <Group gap={6} role="group" aria-label="Covers requirements">{design.covers.map(cover => <RequirementChip key={cover.requirementId} id={cover.requirementId} hash={requirementHash(cover.requirementId)} name={requirementName(requirements, cover.requirementId)} title={[requirements.find(requirement => requirement.id === cover.requirementId)?.title, cover.how].filter((part): part is string => part !== undefined).join(": ") || undefined} />)}</Group></Stack>}
 {covered.length > 0 && <Stack gap={4} data-testid="design-cover-comments"><Text size="xs" c="dimmed" fw={600}>Comments on the requirements it covers</Text>
   {covered.map(({ cover, thread }) => <CriterionRow key={cover.requirementId} criterion={{ id: cover.requirementId, when: "", then: cover.how ?? requirements.find(requirement => requirement.id === cover.requirementId)?.title ?? "", taskIds: [] }} comments={thread} onComment={onComment} />)}</Stack>}
  {(onComment !== undefined || whole.length > 0) && <Stack gap={4} data-testid="design-comments"><Text size="xs" c="dimmed" fw={600}>Comments on the whole design</Text>
   <CriterionRow criterion={{ id: WHOLE_DOCUMENT, when: "", then: "The design as a whole", taskIds: [] }} name="the design" comments={whole} onComment={onComment} /></Stack>}
 </Stack>;
}
