// The legacy-UI ratchet (setup redesign, M1). packages/ui is moving from hand-written `rv-*` class
// names and per-screen CSS files to Mantine components. This script counts, per source file in
// packages/ui/src, (a) `rv-` class names used in `className`/`class` values and (b) imports of the
// project's own CSS files, and compares them with tests/ui-legacy-baseline.json: a count that goes up,
// or a new file with any, fails; a count that goes down passes with a reminder to lower the baseline.
// `update` rewrites the baseline, but only ever lowers it. A renamed file keeps its counts under its new
// path: move its entry in the baseline by hand. The test is tests/contract/ui-legacy-ratchet.test.ts.
// This is a tripwire, not a full parser or proof. It reads `className`/`class`/`classNames` values as text,
// so a class name built elsewhere (a variable, a helper's return value, `el.className = ...`,
// `classList.add(...)`) is not counted, and a CSS file reached by a form other than a static relative
// import is not counted either. Do not read a clean count as "no legacy UI".
// Node runs this file directly: node scripts/ui-legacy-ratchet.ts check|update, from the repository root.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

export const BASELINE_PATH = "tests/ui-legacy-baseline.json";
export const UI_SOURCE_DIR = "packages/ui/src";
export const METRICS = ["rvClassNames", "cssImports"] as const;
export type Metric = (typeof METRICS)[number];
export type FileCounts = Record<Metric, number>;
export type Counts = Record<string, FileCounts>;
export interface Change { file: string; metric: Metric; baseline: number; current: number }
export interface Comparison { pass: boolean; raised: Change[]; lowered: Change[]; lines: string[] }

const METRIC_LABEL: Record<Metric, string> = { rvClassNames: "rv- class names", cssImports: "CSS imports" };

// ---- Counting one source file ------------------------------------------------------------------------

/** Index after the string literal that starts at `start` (a quote or a backtick), `${}` parts included. */
function skipString(source: string, start: number): number {
  const quote = source[start]!;
  let i = start + 1;
  while (i < source.length) {
    const char = source[i]!;
    if (char === "\\") { i += 2; continue; }
    if (char === quote) return i + 1;
    if (quote === "`" && char === "$" && source[i + 1] === "{") { i = skipBraces(source, i + 1); continue; }
    if (quote !== "`" && char === "\n") return i; // An unterminated quote: stop at the line end.
    i += 1;
  }
  return source.length;
}

/** Index after the `{ ... }` group that starts at `start`, skipping strings inside it. */
function skipBraces(source: string, start: number): number {
  let depth = 0;
  let i = start;
  while (i < source.length) {
    const char = source[i]!;
    if (char === "\"" || char === "'" || char === "`") { i = skipString(source, i); continue; }
    if (char === "{") depth += 1;
    else if (char === "}") { depth -= 1; if (depth === 0) return i + 1; }
    i += 1;
  }
  return source.length;
}

/** True when the expression goes on across a line break: the line ends in, or the next line starts with, an operator. */
function continuesAcrossNewline(source: string, newline: number): boolean {
  let before = newline - 1;
  while (before >= 0 && /[ \t\r]/.test(source[before]!)) before -= 1;
  let after = newline + 1;
  while (after < source.length && /\s/.test(source[after]!)) after += 1;
  return "?:&|+=.".includes(source[before] ?? "") || "?:&|+.".includes(source[after] ?? "");
}

/** End of a bare expression value (`className: cond ? "rv-a" : "rv-b",`): the first `,` `;` `)` `}` outside strings and brackets, or a newline where the statement ends. */
function skipBareExpression(source: string, start: number): number {
  let depth = 0;
  let i = start;
  while (i < source.length) {
    const char = source[i]!;
    if (char === "\"" || char === "'" || char === "`") { i = skipString(source, i); continue; }
    if (char === "(" || char === "[" || char === "{") depth += 1;
    else if (char === ")" || char === "]" || char === "}") { if (depth === 0) return i; depth -= 1; }
    else if ((char === "," || char === ";") && depth === 0) return i;
    else if (char === "\n" && depth === 0 && !continuesAcrossNewline(source, i)) return i;
    i += 1;
  }
  return source.length;
}

// A class-name value starts after `className=`, `class=`, `className =` (a default or a const), `className:` or `"className":` (an object key),
// or the same with `classNames` (Mantine's map of class names per part). `className?:` (a type) and `.className =` (a member) do not match.
const CLASS_VALUE_START = /(?<![\w$.-])["']?(?:classNames|className|class)["']?\s*(?:=(?!=)|:)\s*/g;
// `rv-` at the start of a class name: not part of `--rv-` (a custom property), `data-rv-` or a longer word.
const RV_CLASS = /(?<![\w-])rv-[A-Za-z0-9]/g;

/** How many `rv-` class names the `className`/`class` values of one source file use. Ids, custom properties and data attributes are not class names. */
export function countRvClassNames(source: string): number {
  let count = 0;
  CLASS_VALUE_START.lastIndex = 0;
  for (let match = CLASS_VALUE_START.exec(source); match !== null; match = CLASS_VALUE_START.exec(source)) {
    const start = match.index + match[0].length;
    const first = source[start];
    let end: number;
    if (first === "\"" || first === "'" || first === "`") end = skipString(source, start);
    else if (first === "{") end = skipBraces(source, start);
    else end = skipBareExpression(source, start);
    count += source.slice(start, end).match(RV_CLASS)?.length ?? 0;
    CLASS_VALUE_START.lastIndex = Math.max(end, match.index + match[0].length);
  }
  return count;
}

// An import of one of the project's own CSS files (relative path): `import "./x.css"` or `import x from "../x.css"`.
// Library styles such as `@mantine/core/styles.layer.css` are not legacy.
const CSS_IMPORT = /^[ \t]*import\s+(?:[\w*${}\s,]+\s+from\s+)?["'](\.{1,2}\/[^"']*\.css)["']/gm;

/** How many imports of the project's own CSS files one source file has. */
export function countLegacyCssImports(source: string): number {
  return source.match(CSS_IMPORT)?.length ?? 0;
}

/** Both counts for one source file. */
export function countFile(source: string): FileCounts {
  return { rvClassNames: countRvClassNames(source), cssImports: countLegacyCssImports(source) };
}

// ---- Comparing with the baseline ---------------------------------------------------------------------

function changes(baseline: Counts, current: Counts): { raised: Change[]; lowered: Change[] } {
  const raised: Change[] = [];
  const lowered: Change[] = [];
  for (const file of [...new Set([...Object.keys(baseline), ...Object.keys(current)])].sort()) {
    for (const metric of METRICS) {
      const was = baseline[file]?.[metric] ?? 0;
      const now = current[file]?.[metric] ?? 0;
      if (now > was) raised.push({ file, metric, baseline: was, current: now });
      else if (now < was) lowered.push({ file, metric, baseline: was, current: now });
    }
  }
  return { raised, lowered };
}

const describeChange = (change: Change): string => `  ${change.file}: ${METRIC_LABEL[change.metric]} ${change.baseline} -> ${change.current}`;

function totals(counts: Counts): string {
  const sum = (metric: Metric): number => Object.values(counts).reduce((total, file) => total + file[metric], 0);
  return `${sum("rvClassNames")} rv- class names and ${sum("cssImports")} CSS imports in ${Object.keys(counts).length} files`;
}

/** Compares the current counts with the baseline: any raised count, or any count in a file the baseline does not list, fails. */
export function compareToBaseline(baseline: Counts, current: Counts): Comparison {
  const { raised, lowered } = changes(baseline, current);
  const lines = [`Legacy UI (${UI_SOURCE_DIR}): ${totals(current)} (baseline: ${totals(baseline)}).`];
  if (raised.length > 0) {
    lines.push(
      "",
      "These files use more legacy UI than the baseline allows. Build with Mantine components instead of rv- classes and your own CSS files:",
      ...raised.map(describeChange),
      `If you renamed a file that already had legacy UI, move its entry in ${BASELINE_PATH} by hand.`,
    );
  }
  if (lowered.length > 0) {
    lines.push("", "These files use less legacy UI than the baseline. Lower the baseline with `npm run ui:ratchet:update` and commit it:", ...lowered.map(describeChange));
  }
  return { pass: raised.length === 0, raised, lowered, lines };
}

/** The new baseline after legacy UI was removed; refuses to raise any count or add any file. */
export function lowerBaseline(baseline: Counts, current: Counts): { ok: true; baseline: Counts } | { ok: false; reason: string } {
  const { raised } = changes(baseline, current);
  if (raised.length > 0) {
    return {
      ok: false,
      reason: [
        "The baseline can only go down. Remove this legacy UI instead of adding it to the baseline:",
        ...raised.map(describeChange),
        `If you renamed a file that already had legacy UI, move its entry in ${BASELINE_PATH} by hand.`,
      ].join("\n"),
    };
  }
  return { ok: true, baseline: withoutEmpty(current) };
}

function withoutEmpty(counts: Counts): Counts {
  return Object.fromEntries(Object.entries(counts).filter(([, file]) => METRICS.some((metric) => file[metric] > 0)).map(([path, file]) => [path, { ...file }]));
}

// ---- The baseline file -------------------------------------------------------------------------------

const REPO_PATH = /^[^/\\:][^\\:]*$/;

export function formatBaseline(counts: Counts): string {
  const files = Object.fromEntries(Object.keys(withoutEmpty(counts)).sort().map((path) => [path, { rvClassNames: counts[path]!.rvClassNames, cssImports: counts[path]!.cssImports }]));
  return `${JSON.stringify({ files }, null, 2)}\n`;
}

export function parseBaseline(text: string): Counts {
  const value: unknown = JSON.parse(text);
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`${BASELINE_PATH} must be an object with a "files" map`);
  const extra = Object.keys(value).filter((key) => key !== "files");
  if (extra.length > 0) throw new Error(`${BASELINE_PATH} has unknown keys: ${extra.join(", ")}`);
  const files = (value as { files?: unknown }).files;
  if (typeof files !== "object" || files === null || Array.isArray(files)) throw new Error(`${BASELINE_PATH} must have a "files" map`);
  const counts: Counts = {};
  for (const [path, entry] of Object.entries(files) as [string, unknown][]) {
    if (!REPO_PATH.test(path) || path.split("/").some((part) => part === "." || part === "..")) {
      throw new Error(`${BASELINE_PATH}: "${path}" must be a repository-relative path with forward slashes`);
    }
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) throw new Error(`${BASELINE_PATH}: ${path} must be an object with ${METRICS.join(" and ")}`);
    const unknownMetrics = Object.keys(entry).filter((key) => !(METRICS as readonly string[]).includes(key));
    if (unknownMetrics.length > 0) throw new Error(`${BASELINE_PATH}: ${path} has unknown keys: ${unknownMetrics.join(", ")}`);
    const fileCounts = {} as FileCounts;
    for (const metric of METRICS) {
      const count = (entry as Record<string, unknown>)[metric];
      if (typeof count !== "number" || !Number.isInteger(count) || count < 0) throw new Error(`${BASELINE_PATH}: ${path} ${metric} must be a whole number of at least 0`);
      fileCounts[metric] = count;
    }
    if (METRICS.every((metric) => fileCounts[metric] === 0)) throw new Error(`${BASELINE_PATH}: ${path} has no legacy UI left, so remove its entry`);
    counts[path] = fileCounts;
  }
  return counts;
}

// ---- Reading the tree --------------------------------------------------------------------------------

/** Source files that are counted: every script file (.ts .tsx .js .jsx .mjs .cjs) under the UI source folder except tests and type declarations. No folder is exempt: if a real generated folder appears, add its exact path here with the reason. */
export function isCountedSource(path: string): boolean {
  if (!/\.[cm]?[jt]sx?$/.test(path) || /\.d\.[cm]?ts$/.test(path)) return false;
  return !/\.(test|spec)\.[cm]?[jt]sx?$/.test(path);
}

/** Per-file counts for every counted source file; files with no legacy UI are left out. */
export function countTree(files: readonly string[], read: (path: string) => string): Counts {
  const counts: Counts = {};
  for (const path of files) {
    if (!isCountedSource(path)) continue;
    const fileCounts = countFile(read(path));
    if (METRICS.some((metric) => fileCounts[metric] > 0)) counts[path] = fileCounts;
  }
  return counts;
}

/** Repository-relative paths (forward slashes) of every file under the UI source folder. */
export function listUiSources(root = "."): string[] {
  const prefix = root === "." ? "" : `${root}/`;
  return readdirSync(`${prefix}${UI_SOURCE_DIR}`, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `${UI_SOURCE_DIR}/${entry.parentPath.slice(`${prefix}${UI_SOURCE_DIR}`.length).replace(/^[/\\]/, "").replaceAll("\\", "/")}/${entry.name}`.replace("//", "/"))
    .sort();
}

/** The current counts of the real tree. */
export function countUiTree(root = "."): Counts {
  const prefix = root === "." ? "" : `${root}/`;
  return countTree(listUiSources(root), (path) => readFileSync(`${prefix}${path}`, "utf8"));
}

// ---- The command -------------------------------------------------------------------------------------

export interface RatchetDeps {
  readBaseline(): string;
  current(): Counts;
  writeBaseline(text: string): void;
}
export interface RatchetResult { code: 0 | 1; out: string[]; err: string[] }

/** The whole command, with its side effects passed in: `check` compares, `update` lowers the baseline. */
export function runRatchet(mode: "check" | "update", deps: RatchetDeps): RatchetResult {
  let baseline: Counts;
  try {
    baseline = parseBaseline(deps.readBaseline());
  } catch (error) {
    return { code: 1, out: [], err: [`Could not read the baseline: ${error instanceof Error ? error.message : String(error)}`] };
  }
  const current = deps.current();
  if (mode === "check") {
    const result = compareToBaseline(baseline, current);
    return result.pass ? { code: 0, out: result.lines, err: [] } : { code: 1, out: [], err: result.lines };
  }
  const lowered = lowerBaseline(baseline, current);
  if (!lowered.ok) return { code: 1, out: [], err: [lowered.reason] };
  deps.writeBaseline(formatBaseline(lowered.baseline));
  return { code: 0, out: [`Wrote ${BASELINE_PATH}: ${totals(lowered.baseline)} (was ${totals(baseline)}).`], err: [] };
}

function main(): void {
  const mode = process.argv[2];
  if (mode !== "check" && mode !== "update") { console.error("Usage: node scripts/ui-legacy-ratchet.ts check|update"); process.exitCode = 1; return; }
  const result = runRatchet(mode, {
    readBaseline: () => readFileSync(BASELINE_PATH, "utf8"),
    current: () => countUiTree(),
    writeBaseline: (text) => { writeFileSync(BASELINE_PATH, text); },
  });
  if (result.out.length > 0) console.log(result.out.join("\n"));
  if (result.err.length > 0) console.error(result.err.join("\n"));
  process.exitCode = result.code;
}

if (process.argv[1]?.endsWith("ui-legacy-ratchet.ts")) main();
