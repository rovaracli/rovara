// What a page read becomes on screen: numbered source marks (one per claim, in reading order), the marks at the end of each block, the contents, the blocks that may be out of date and the diagrams' arrows.
// Code sends all of these (the view contract); a Code that does not yet gets the same picture counted here from the claims, so the reader never depends on the newer fields being there.
import type { WikiBlock, WikiPageResponse, WikiShownClaim, WikiSourceState } from "../../api/wiki.js";
import { placeMarks } from "./marks.js";

export interface ViewMark { n: number; claimId: string; repo: string; path: string; line: number; lineEnd?: number | undefined; commit: string; source: WikiSourceState; flagged: boolean }
export interface DiagramEdge { from: string; to: string; label: string; mark: number }
export interface PageView {
  marks: readonly ViewMark[];
  /** The mark of one claim (its first citation). */
  markOfClaim(claimId: string): ViewMark | undefined;
  /** The marks at the end of a paragraph or diagram. */
  marksOfBlock(blockId: string): ViewMark[];
  contents: ReadonlyArray<{ blockId: string; level: 2 | 3; text: string }>;
  stale: ReadonlySet<string>;
  /** The arrows Code gave for a diagram block, when it gave any. */
  edgesOf(blockId: string): readonly DiagramEdge[] | undefined;
  /** Where each mark number first appears in the text (its paragraph or diagram block): the target of the number in the Sources list. A mark that appears nowhere is not in the map. */
  anchors: ReadonlyMap<number, string>;
}

/** What the first drawing of mark `n` carries (a data attribute: the popover owns the button's id), so the Sources list can jump to the sentence it rests on. */
export const MARK_ANCHOR = "data-mark-anchor";
export const markAnchorSelector = (n: number) => `[${MARK_ANCHOR}="${String(n)}"]`;

const claimIdsOf = (block: WikiBlock): readonly string[] => (block.kind === "heading" ? [] : block.claimIds);

export function pageViewOf(data: WikiPageResponse): PageView {
  const claims = new Map<string, WikiShownClaim>(data.page.claims.map((claim) => [claim.claimId, claim]));
  let marks: ViewMark[];
  if (data.marks !== undefined) marks = data.marks.map((mark) => ({ n: mark.n, claimId: mark.claimId, repo: mark.repo, path: mark.path, line: mark.line, lineEnd: mark.lineEnd, commit: mark.commit, source: mark.state, flagged: mark.flagged }));
  else {
    marks = [];
    const seen = new Set<string>();
    for (const block of data.page.blocks) for (const id of claimIdsOf(block)) {
      const claim = claims.get(id), first = claim?.citations[0];
      if (claim === undefined || first === undefined || seen.has(id)) continue;
      seen.add(id);
      marks.push({ n: marks.length + 1, claimId: id, repo: first.repo, path: first.path, line: first.line, lineEnd: first.lineEnd, commit: first.commit, source: claim.source, flagged: claim.flagged });
    }
  }
  const byClaim = new Map(marks.map((mark) => [mark.claimId, mark])), byNumber = new Map(marks.map((mark) => [mark.n, mark]));
  const blockMarks = (blockId: string, block: WikiBlock | undefined): ViewMark[] => {
    const given = data.blockMarks?.[blockId];
    if (given !== undefined) return given.flatMap((n) => { const mark = byNumber.get(n); return mark === undefined ? [] : [mark]; });
    return block === undefined ? [] : claimIdsOf(block).flatMap((id) => { const mark = byClaim.get(id); return mark === undefined ? [] : [mark]; });
  };
  const blocks = new Map(data.page.blocks.map((block) => [block.blockId, block]));
  const contents = data.contents ?? data.page.blocks.flatMap((block) => (block.kind === "heading" ? [{ blockId: block.blockId, level: block.level, text: block.text }] : []));
  const stale = new Set(data.staleBlockIds ?? data.page.blocks.filter((block) => claimIdsOf(block).some((id) => claims.get(id)?.source === "changed")).map((block) => block.blockId));
  const diagrams = new Map((data.diagrams ?? []).map((diagram) => [diagram.blockId, diagram.edges]));
  // The paragraph text puts a mark after its own sentence (placeMarks); a diagram draws its block's marks under the picture. The first block to show a number owns it.
  const anchors = new Map<number, string>();
  for (const block of data.page.blocks) {
    const shown = block.kind === "paragraph" ? placeMarks(block.text, block.claimIds, claims).flatMap((piece) => (piece.kind === "marks" ? [byClaim.get(piece.claimId)?.n] : [])) : block.kind === "diagram" ? blockMarks(block.blockId, block).map((mark) => mark.n) : [];
    for (const n of shown) if (n !== undefined && !anchors.has(n)) anchors.set(n, block.blockId);
  }
  return { marks, markOfClaim: (id) => byClaim.get(id), marksOfBlock: (blockId) => blockMarks(blockId, blocks.get(blockId)), contents, stale, edgesOf: (blockId) => diagrams.get(blockId), anchors };
}
