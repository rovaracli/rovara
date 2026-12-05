// The same line Rovara wrote can reach the task's activity more than once (each step that starts says it again), and Code really sent each one, so none is dropped: a line that says the same words again in the same stage
// is shown once with how many times and the latest time, and each time stays one click away. Nothing else changes the order of the lines or the stage headings.
//
// The rule, in full:
//  - Only an open line Rovara wrote itself folds (`words` is set), and only into a line with the same words.
//  - A person's own line (an approval, a message, a steer) and every line of the timeline (a stage line, a result, a failure) is a barrier: it never folds and nothing folds across it.
//  - The same stage is the stretch between two barriers that starts at a stage line. Inside it a line folds into an earlier one only when every step heading between them reads the same (the same step with the same
//    outcome), so a failed step, a step with another result, or another step in between ends the fold. A stretch that does not start at a stage line cannot say which stage its steps belong to, so there a line only folds
//    inside its own step.
//  - A line behind the scenes never folds (its header already counts it).

/** One line of the stream, as the stream builds it, with what the fold needs to know about it. */
export interface RepeatLine {
 key: string;
 quiet: boolean;
 /** A line that is a person's action or another feed's line: nothing folds across it, and it is never folded. */
 barrier: boolean;
 /** A barrier that says a stage began ("Now at PLAN"). */
 stageStart?: boolean | undefined;
 /** A stage heading's words with its outcome ("Checking the plan · done"): the same words again is the same step run again. */
 head?: string | undefined;
 /** What a person reads on an open line Rovara wrote ("Rovara tried the proposed checks on the code as the task started."): the same words again in one stage is the same line. */
 words?: string | undefined;
 /** When the line happened, as sent. */
 iso: string;
}

/** The line the fold writes that is not an original: one line standing for the lines that said the same. */
export interface RepeatMakers<L extends RepeatLine> {
 /** One line standing for `lines` (two or more, oldest first), the latest time on it, each one kept inside it. */
 collapsed: (lines: readonly L[]) => L;
}

/** "2nd", "3rd", "4th": a try as a person counts it. */
export function ordinal(count: number): string {
 const last = count % 10, teen = Math.floor(count / 10) % 10 === 1;
 return String(count) + (teen || last === 0 || last > 3 ? "th" : (["th", "st", "nd", "rd"] as const)[last]!);
}

/** Folds one stretch with no barrier in it. `sameStage` says the stretch began at a stage line, so steps that read the same and sit next to each other are one stage. */
function foldStretch<L extends RepeatLine>(stretch: readonly L[], make: RepeatMakers<L>, sameStage: boolean): L[] {
 // Each step heading starts a block (lines before the first heading are a block without one). Blocks whose headings read the same and are next to each other form one run.
 const runs: Array<{ head: string | undefined; lines: L[] }> = [];
 for (const line of stretch) {
  const last = runs[runs.length - 1];
  if (line.head !== undefined) {
   if (sameStage && last !== undefined && last.head === line.head) last.lines.push(line);
   else runs.push({ head: line.head, lines: [line] });
  } else if (last === undefined) runs.push({ head: undefined, lines: [line] });
  else last.lines.push(line);
 }
 return runs.flatMap(run => foldRun(run.lines, make));
}

/** One run's lines with a line that says what an earlier one said folded into it (kept where the first was). */
function foldRun<L extends RepeatLine>(lines: readonly L[], make: RepeatMakers<L>): L[] {
 const seen = new Map<string, L[]>(), order: Array<L | string> = [];
 for (const line of lines) {
  const same = line.quiet || line.words === undefined ? undefined : line.words.trim().toLowerCase();
  const earlier = same === undefined ? undefined : seen.get(same);
  if (earlier !== undefined) { earlier.push(line);continue; }
  if (same !== undefined) { seen.set(same, [line]);order.push(same); } else order.push(line);
 }
 return order.map(entry => { if (typeof entry !== "string") return entry; const same = seen.get(entry)!; return same.length === 1 ? same[0]! : make.collapsed(same); });
}

/** The stream's lines with the repeats folded (see the top of this file). Lines keep their order. */
export function foldRepeats<L extends RepeatLine>(lines: readonly L[], make: RepeatMakers<L>): L[] {
 const out: L[] = [];
 let stretch: L[] = [], sameStage = false;
 for (const line of lines) {
  if (!line.barrier) { stretch.push(line);continue; }
  out.push(...foldStretch(stretch, make, sameStage), line);
  stretch = [];
  sameStage = line.stageStart === true;
 }
 return [...out, ...foldStretch(stretch, make, sameStage)];
}
