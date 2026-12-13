import { Fragment, useState } from "react";
import { Box, Group, Stack, Text, Title } from "@mantine/core";
import type { WikiBlock, WikiPageResponse, WikiShownClaim } from "../../api/wiki.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { MarkForm, PageMark, PageNotes, type CorrectionsView } from "../project/wiki/WikiCorrections.js";
import { hostLink } from "../project/wiki/wiki-model.js";
import { T } from "../project/wiki/wiki-text.js";
import { Card, Chip, Notice, day } from "../wiki-skills-read/parts.js";
import { FlowDiagram } from "./FlowDiagram.js";
import { placeMarks } from "./marks.js";
import type { PageView, ViewMark } from "./page-view.js";
import { SourceMark } from "./SourceMark.js";

export type Repositories = ReadonlyArray<{ name?: string | undefined; fullName: string }>;
export type Section = { id: string; title?: string; blocks: WikiBlock[] };

/** Headings open a section; text before the first heading forms an untitled opening section. */
export function sectionsOf(blocks: readonly WikiBlock[]): Section[] {
  const out: Section[] = [];
  for (const block of blocks) {
    if (block.kind === "heading") out.push({ id: block.blockId, title: block.text, blocks: [] });
    else { let last = out[out.length - 1]; if (last === undefined) { last = { id: block.blockId, blocks: [] }; out.push(last); } last.blocks.push(block); }
  }
  return out;
}
/** The address fragment a contents link points to: a section is named by its heading's block. */
export const sectionAnchor = (id: string) => "wiki-section-" + id;

/** The numbered marks of one block; a number that first appears in this block (`view.anchors`) carries the id the Sources list jumps to. */
function Marks({ marks, repositories, view, blockId }: { marks: readonly ViewMark[]; repositories: Repositories; view: PageView; blockId: string }) {
  return <>{marks.map((mark) => <SourceMark key={mark.n} cite={mark} href={hostLink(repositories, mark)} anchor={view.anchors.get(mark.n) === blockId} />)}</>;
}

/** A paragraph with its numbered marks after the sentence each rests on (all at the end when a sentence cannot be told apart in the text). */
function Paragraph({ block, claims, view, repositories }: { block: Extract<WikiBlock, { kind: "paragraph" }>; claims: ReadonlyMap<string, WikiShownClaim>; view: PageView; repositories: Repositories }) {
  const pieces = placeMarks(block.text, block.claimIds, claims), stale = view.stale.has(block.blockId);
  return <Text component="p" m={0} data-stale={stale || undefined} style={{ lineHeight: 1.6, overflowWrap: "anywhere" }}>{pieces.map((piece, index) => piece.kind === "text" ? <VisibleText key={index} text={piece.text} /> : <Fragment key={index}><Marks marks={((mark) => (mark === undefined ? [] : [mark]))(view.markOfClaim(piece.claimId))} repositories={repositories} view={view} blockId={block.blockId} /></Fragment>)}
    {stale && <> <Chip icon="clock">May be out of date</Chip></>}</Text>;
}

export function PageBody({ data, view, corrections, marked, project, repositories }: { data: WikiPageResponse; view: PageView; corrections: CorrectionsView | undefined; marked: boolean; project: string; repositories: Repositories }) {
  const [marking, setMarking] = useState<string>();
  const claims = new Map(data.page.claims.map((claim) => [claim.claimId, claim]));
  const sections = sectionsOf(data.page.blocks);
  const claimIdsOf = (section: Section) => [...new Set(section.blocks.flatMap((block) => (block.kind === "heading" ? [] : block.claimIds)))];
  const claimsOf = (section: Section) => claimIdsOf(section).flatMap((id) => { const claim = claims.get(id); return claim === undefined ? [] : [claim]; });
  // Mark wrong: the section's claims that are not already marked are listed to tick; one mark for each ticked claim.
  const toMark = (section: Section) => claimIdsOf(section).filter((id) => claims.get(id)?.flagged === false);
  return <>
    <Stack component="header" gap="xs">
      <Group gap="sm" align="center" wrap="wrap"><Title order={2} size="h3" tabIndex={-1} id="wiki-page-title"><VisibleText text={data.page.title} /></Title>{data.openFlags > 0 && <Chip tone="attention">{String(data.openFlags) + " open disputed " + (data.openFlags === 1 ? "mark" : "marks")}</Chip>}</Group>
      <Text c="dimmed" m={0}><VisibleText text={data.page.summary} /></Text>
      <Group component="p" gap="xs" m={0} c="dimmed" data-testid="wiki-page-meta" style={{ fontSize: "var(--rv-font-md)" }}><span>{data.freshness === undefined ? <>Written <time dateTime={data.page.writtenAt}>{day(data.page.writtenAt)}</time></> : <VisibleText text={data.freshness.line} />}</span>{data.page.repos.map((revision) => <span key={revision.repo + ":" + revision.commit}>· {revision.repo} at <abbr title={revision.commit}>{revision.commit.slice(0, 7)}</abbr></span>)}</Group>
      <PageMark project={project} res={data} view={corrections} marked={marked} />
    </Stack>
    {sections.map((section) => {
      const own = claimsOf(section), disputed = own.some((claim) => claim.flagged), changed = own.some((claim) => claim.source === "changed"), missing = own.some((claim) => claim.source === "not_found");
      const found = own.length > 0 && own.every((claim) => claim.source === "found"), mark = toMark(section);
      const chip = disputed ? <Chip tone="attention">Disputed</Chip> : changed ? <Chip icon="clock">May be out of date</Chip> : missing ? <Chip icon="dash" dashed>Source not found</Chip> : found ? <Chip tone="ok">Sources found</Chip> : undefined;
      return <Box key={section.id} id={sectionAnchor(section.id)} style={{ scrollMarginTop: "var(--rv-space-6)" }}><Card level={3} {...(section.title === undefined ? {} : { title: section.title })} {...(disputed ? { tone: "attention" as const } : {})} {...(chip === undefined ? {} : { chip })}>
        {section.blocks.map((block) => block.kind === "paragraph" ? <Paragraph key={block.blockId} block={block} claims={claims} view={view} repositories={repositories} />
          : block.kind === "diagram" ? <FlowDiagram key={block.blockId} source={block.mermaid} edges={view.edgesOf(block.blockId)} label={"Diagram" + (section.title === undefined ? "" : ": " + section.title)} marks={<Group gap={4} m={0} c="dimmed" style={{ fontSize: "var(--rv-font-sm)" }}><span>Sources</span><Marks marks={view.marksOfBlock(block.blockId)} repositories={repositories} view={view} blockId={block.blockId} /></Group>} />
          : null)}
        {disputed && <Text size="sm" c="dimmed" m={0}>The section stays marked Disputed until a maintainer decides.</Text>}
        {corrections?.you.markWrong === true && mark.length > 0 && (marking === section.id
          ? <MarkForm project={project} id={data.page.pageId} claimIds={mark} choices={mark.map((claimId) => ({ claimId, text: claims.get(claimId)?.text ?? claimId }))} onDone={() => { setMarking(undefined); }} />
          : <Group gap="xs"><Button variant="quiet" aria-label={T.MARK_WRONG + ": " + (section.title ?? "this page")} onClick={() => { setMarking(section.id); }}>{T.MARK_WRONG}</Button></Group>)}
      </Card></Box>;
    })}
    {sections.length === 0 && <Notice>This page has no text yet.</Notice>}
    <section aria-label="Existing corrections"><PageNotes project={project} res={data} view={corrections} /></section>
    <Text size="sm" c="dimmed" m={0}>{data.trustLine}</Text>
  </>;
}
