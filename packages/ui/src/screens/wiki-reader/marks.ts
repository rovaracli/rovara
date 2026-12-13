// Numbered source marks inside a paragraph. The page model numbers each distinct file and line range in reading order; a mark sits right after the
// sentence (claim) it rests on when that sentence can be found in the paragraph, else at the end of the paragraph. Nothing here trusts the text.
import type { WikiShownClaim } from "../../api/wiki.js";

export type Piece = { kind: "text"; text: string } | { kind: "marks"; claimId: string };

/** Cuts a paragraph after each claim's own sentence, in claim order. When a claim's text is not found, in order, all marks go to the end. */
export function placeMarks(text: string, claimIds: readonly string[], claims: ReadonlyMap<string, WikiShownClaim>): Piece[] {
  const known = claimIds.filter((id) => claims.has(id));
  if (known.length === 0) return [{ kind: "text", text }];
  const pieces: Piece[] = [];
  let at = 0;
  for (const id of known) {
    const sentence = claims.get(id)!.text.trim();
    const found = sentence === "" ? -1 : text.indexOf(sentence, at);
    if (found < 0) return [{ kind: "text", text }, ...known.map((claimId): Piece => ({ kind: "marks", claimId }))];
    const end = found + sentence.length;
    pieces.push({ kind: "text", text: text.slice(at, end) }, { kind: "marks", claimId: id });
    at = end;
  }
  if (at < text.length) pieces.push({ kind: "text", text: text.slice(at) });
  return pieces;
}
