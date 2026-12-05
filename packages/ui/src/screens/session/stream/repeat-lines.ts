// A plan that Rovara re-writes runs the same stages again: the task's activity then says the same line, and shows the same stage heading with its own "Behind the scenes", once for every try. Code really sent each
// of those lines (they are separate events of separate steps), so none of them is dropped: the repeats are folded into one line with a count and the heading into one block marked with its try, and each occurrence stays
// one click away. Only lines Rovara wrote itself fold. A person's own line (an approval, a message, a steer) never does, and no fold crosses one.

/** One line of the stream, as the stream builds it, with what the fold needs to know about it. */
export interface RepeatLine {
 key: string;
 quiet: boolean;
 /** A line that is a person's action or another feed's line: nothing folds across it, and it is never folded. */
 barrier: boolean;
 /** A stage heading's words with its outcome ("Checking the plan · done"): the same words again is the same stage run again. */
 head?: string | undefined;
 /** What a person reads on an open line Rovara wrote ("Rovara tried the proposed checks on the code as the task started."): the same words again in one stage is the same line. */
 words?: string | undefined;
 /** When the line happened, as sent. */
 iso: string;
}

/** The two lines the fold writes that are not an original: the folded line of a repeat, and the stage heading of a stage that ran more than once. */
export interface RepeatMakers<L extends RepeatLine> {
 /** One line standing for `lines` (two or more, oldest first), the latest time on it, each one kept inside it. */
 collapsed: (lines: readonly L[]) => L;
 /** The heading of a stage that ran `tries` times (this is the latest heading), and whether it ran again because the plan was re-written. */
 heading: (latest: L, tries: number, afterRewrite: boolean) => L;
 /** Whether a stage heading's words are the plan check's. */
 isPlanCheck: (head: string) => boolean;
}

interface Block<L> { head: L | undefined; body: L[] }

/** "2nd", "3rd", "4th": a try as a person counts it. */
export function ordinal(count: number): string {
 const last = count % 10, teen = Math.floor(count / 10) % 10 === 1;
 return String(count) + (teen || last === 0 || last > 3 ? "th" : (["th", "st", "nd", "rd"] as const)[last]!);
}

/** Folds one stretch of lines with no person's line in it: each stage that ran more than once becomes one block, and each line that repeats inside a block one line. */
function foldStretch<L extends RepeatLine>(stretch: readonly L[], make: RepeatMakers<L>): L[] {
 const blocks: Block<L>[] = [];
 for (const line of stretch) {
  if (line.head !== undefined) blocks.push({ head: line, body: [] });
  else { if (blocks.length === 0) blocks.push({ head: undefined, body: [] });blocks[blocks.length - 1]!.body.push(line); }
 }
 const groups: Block<L>[][] = [], byHead = new Map<string, Block<L>[]>();
 for (const block of blocks) {
  const name = block.head?.head;
  const group = name === undefined ? undefined : byHead.get(name);
  if (group !== undefined) { group.push(block);continue; }
  const created = [block];
  groups.push(created);
  if (name !== undefined) byHead.set(name, created);
 }
 const afterRewrite = [...byHead].some(([name, group]) => make.isPlanCheck(name) && group.length > 1);
 return groups.flatMap(group => {
  const first = group[0]!, tries = group.length, body = foldBody(group.flatMap(block => block.body), make, tries > 1);
  if (first.head === undefined) return body;
  return [tries > 1 ? make.heading(group[tries - 1]!.head!, tries, afterRewrite) : first.head, ...body];
 });
}

/** One block's lines with a line that says what an earlier one said folded into it (kept where the first was), and, when anything folded or the stage ran again, its quiet lines gathered under one header. */
function foldBody<L extends RepeatLine>(body: readonly L[], make: RepeatMakers<L>, ranAgain: boolean): L[] {
 const seen = new Map<string, L[]>(), order: Array<L | string> = [];
 for (const line of body) {
  const same = line.quiet || line.words === undefined ? undefined : "\u0000" + line.words.trim().toLowerCase();
  const earlier = same === undefined ? undefined : seen.get(same);
  if (earlier !== undefined) { earlier.push(line);continue; }
  if (same !== undefined) { seen.set(same, [line]);order.push(same); } else order.push(line);
 }
 const kept = order.map(entry => { if (typeof entry !== "string") return entry; const lines = seen.get(entry)!; return lines.length === 1 ? lines[0]! : make.collapsed(lines); });
 if (!ranAgain && kept.length === body.length) return kept;
 const quiet = kept.filter(line => line.quiet), at = kept.findIndex(line => line.quiet);
 return at < 0 ? kept : [...kept.slice(0, at), ...quiet, ...kept.slice(at).filter(line => !line.quiet)];
}

/** The stream's lines with the repeats folded (see the top of this file). Lines keep their order, except that a stage that ran again is gathered into the place of its first run. */
export function foldRepeats<L extends RepeatLine>(lines: readonly L[], make: RepeatMakers<L>): L[] {
 const out: L[] = [];
 let stretch: L[] = [];
 for (const line of lines) {
  if (!line.barrier) { stretch.push(line);continue; }
  out.push(...foldStretch(stretch, make), line);
  stretch = [];
 }
 return [...out, ...foldStretch(stretch, make)];
}
