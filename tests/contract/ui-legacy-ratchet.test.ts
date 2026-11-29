import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  BASELINE_PATH,
  compareToBaseline,
  countFile,
  countLegacyCssImports,
  countRvClassNames,
  countTree,
  countUiTree,
  formatBaseline,
  isCountedSource,
  lowerBaseline,
  parseBaseline,
  runRatchet,
  type Counts,
  type RatchetDeps,
} from "../../scripts/ui-legacy-ratchet.js";

// Paths here are made up on purpose, so they never match a real file's baseline entry.
const entry = (rvClassNames: number, cssImports = 0) => ({ rvClassNames, cssImports });

describe("the ratchet compares per-file counts with the baseline", () => {
  const baseline: Counts = { "packages/ui/src/sample/A.tsx": entry(3, 1), "packages/ui/src/sample/B.tsx": entry(2) };

  it("passes with no reminder when every count matches", () => {
    const result = compareToBaseline(baseline, structuredClone(baseline));
    expect(result.pass).toBe(true);
    expect(result.lowered).toEqual([]);
    expect(result.lines.join("\n")).not.toMatch(/Lower the baseline/);
  });

  it("fails when a file's rv- class count goes up, naming the file and both counts", () => {
    const result = compareToBaseline(baseline, { ...baseline, "packages/ui/src/sample/B.tsx": entry(3) });
    expect(result.pass).toBe(false);
    expect(result.raised).toEqual([{ file: "packages/ui/src/sample/B.tsx", metric: "rvClassNames", baseline: 2, current: 3 }]);
    expect(result.lines.join("\n")).toContain("packages/ui/src/sample/B.tsx: rv- class names 2 -> 3");
  });

  it("fails when a file's CSS import count goes up", () => {
    const result = compareToBaseline(baseline, { ...baseline, "packages/ui/src/sample/A.tsx": entry(3, 2) });
    expect(result.pass).toBe(false);
    expect(result.raised).toEqual([{ file: "packages/ui/src/sample/A.tsx", metric: "cssImports", baseline: 1, current: 2 }]);
  });

  it("fails when a file the baseline does not list has an rv- class", () => {
    const result = compareToBaseline(baseline, { ...baseline, "packages/ui/src/sample/New.tsx": entry(1) });
    expect(result.pass).toBe(false);
    expect(result.raised).toEqual([{ file: "packages/ui/src/sample/New.tsx", metric: "rvClassNames", baseline: 0, current: 1 }]);
  });

  it("fails when a file the baseline does not list imports a CSS file", () => {
    const result = compareToBaseline(baseline, { ...baseline, "packages/ui/src/sample/New.tsx": entry(0, 1) });
    expect(result.pass).toBe(false);
    expect(result.raised).toEqual([{ file: "packages/ui/src/sample/New.tsx", metric: "cssImports", baseline: 0, current: 1 }]);
  });

  it("passes and reminds to lower the baseline when a count goes down", () => {
    const result = compareToBaseline(baseline, { ...baseline, "packages/ui/src/sample/A.tsx": entry(1, 1) });
    expect(result.pass).toBe(true);
    expect(result.lowered).toEqual([{ file: "packages/ui/src/sample/A.tsx", metric: "rvClassNames", baseline: 3, current: 1 }]);
    expect(result.lines.join("\n")).toMatch(/npm run ui:ratchet:update/);
  });

  it("passes and reminds when a file has no legacy UI left, or was deleted", () => {
    const result = compareToBaseline(baseline, { "packages/ui/src/sample/A.tsx": entry(3, 1) });
    expect(result.pass).toBe(true);
    expect(result.lowered).toEqual([{ file: "packages/ui/src/sample/B.tsx", metric: "rvClassNames", baseline: 2, current: 0 }]);
  });

  it("still fails on one raised file when another file went down", () => {
    const result = compareToBaseline(baseline, { "packages/ui/src/sample/A.tsx": entry(1, 1), "packages/ui/src/sample/B.tsx": entry(5) });
    expect(result.pass).toBe(false);
    expect(result.raised).toHaveLength(1);
    expect(result.lowered).toHaveLength(1);
  });

  it("tells a renamed file's author to move its baseline entry by hand", () => {
    const result = compareToBaseline(baseline, { "packages/ui/src/sample/Renamed.tsx": entry(3, 1), "packages/ui/src/sample/B.tsx": entry(2) });
    expect(result.pass).toBe(false);
    expect(result.lines.join("\n")).toMatch(/renamed .* move its entry in tests\/ui-legacy-baseline\.json by hand/);
  });
});

describe("regenerating the baseline only ever lowers it", () => {
  const baseline: Counts = { "packages/ui/src/sample/A.tsx": entry(3, 1), "packages/ui/src/sample/B.tsx": entry(2) };

  it("writes the lower counts and drops files with no legacy UI left", () => {
    expect(lowerBaseline(baseline, { "packages/ui/src/sample/A.tsx": entry(1, 0) })).toEqual({ ok: true, baseline: { "packages/ui/src/sample/A.tsx": entry(1, 0) } });
    expect(lowerBaseline(baseline, { "packages/ui/src/sample/A.tsx": entry(0, 0) })).toEqual({ ok: true, baseline: {} });
  });

  it("refuses to raise a count", () => {
    const result = lowerBaseline(baseline, { ...baseline, "packages/ui/src/sample/B.tsx": entry(3) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("packages/ui/src/sample/B.tsx: rv- class names 2 -> 3");
  });

  it("refuses to add a new file", () => {
    const result = lowerBaseline(baseline, { ...baseline, "packages/ui/src/sample/New.tsx": entry(0, 4) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("packages/ui/src/sample/New.tsx: CSS imports 0 -> 4");
  });

  it("refuses to take a file's count over from a renamed file", () => {
    const result = lowerBaseline(baseline, { "packages/ui/src/sample/Renamed.tsx": entry(3, 1), "packages/ui/src/sample/B.tsx": entry(2) });
    expect(result.ok).toBe(false);
  });
});

describe("counting rv- class names", () => {
  it("counts every rv- class in a string className", () => {
    expect(countRvClassNames('<div className="rv-card rv-card-wide ok" />')).toBe(2);
    expect(countRvClassNames("<div class='rv-a' />")).toBe(1);
  });

  it("counts rv- classes in template and expression className values, including nested strings", () => {
    expect(countRvClassNames("<p className={`rv-step ${done ? \"ok\" : \"rv-bad\"}`} />")).toBe(2);
    expect(countRvClassNames('<p className={"rv-x"} />')).toBe(1);
    expect(countRvClassNames('<p className={on ? "rv-a rv-b" : "plain"} />')).toBe(2);
  });

  it("counts a className default, a const and an object key", () => {
    expect(countRvClassNames('function F({ className = "rv-record" }) {}')).toBe(1);
    expect(countRvClassNames("const className = `rv-step ${tone}`;")).toBe(1);
    expect(countRvClassNames('<Panel {...{ className: receipt ? "rv-merge-panel rv-merge-panel-receipt" : "rv-merge-panel" }} />')).toBe(3);
    expect(countRvClassNames('<TextInput labelProps={{ className: "rv-visually-hidden" }} />')).toBe(1);
  });

  it("does not count ids, custom properties, data attributes, aria ids or plain strings", () => {
    expect(countRvClassNames('<h2 id="rv-welcome-heading">x</h2>')).toBe(0);
    expect(countRvClassNames('<Text c="var(--rv-text-muted)" bg="var(--rv-bg-raised)" />')).toBe(0);
    expect(countRvClassNames('const p = { "data-rv-button-variant": "primary" };')).toBe(0);
    expect(countRvClassNames('<section aria-labelledby={`rv-admin-group-${id}`} />')).toBe(0);
    expect(countRvClassNames('const x = "rv-not-a-class";')).toBe(0);
  });

  it("does not count a class name from another family, or a longer word that ends in rv-", () => {
    expect(countRvClassNames('<div className="g5-card bt-x" />')).toBe(0);
    expect(countRvClassNames('<div className="serv-card" />')).toBe(0);
    expect(countRvClassNames('<div className="x--rv-y" />')).toBe(0);
  });

  it("does not count the type of a className prop or Mantine's classNames map", () => {
    expect(countRvClassNames('type P = { className?: string };')).toBe(0);
    expect(countRvClassNames('<Select classNames={{ root: "other" }} />')).toBe(0);
  });

  it("counts a multi-line ternary value, the way Prettier wraps a long one", () => {
    expect(countRvClassNames('const className = on\n  ? "rv-a"\n  : "rv-b";')).toBe(2);
    expect(countRvClassNames('const x = { className: cond ?\n  "rv-a" :\n  "rv-b" };')).toBe(2);
    expect(countRvClassNames('const className = a\n  && "rv-a"\n  || "rv-b";')).toBe(2);
  });

  it("stops a bare value at the end of its statement, so the next line's classes are not read into it", () => {
    expect(countRvClassNames('const className = plain\nconst other = "rv-not-a-class";')).toBe(0);
  });

  it("counts Mantine classNames maps and quoted className keys", () => {
    expect(countRvClassNames('<Select classNames={{ root: "rv-a", input: "rv-b rv-c" }} />')).toBe(3);
    expect(countRvClassNames('const p = { classNames: { root: "rv-a" } };')).toBe(1);
    expect(countRvClassNames('const p = { "className": "rv-a", \'class\': "rv-b" };')).toBe(2);
  });

  it("keeps counting after an expression value, in the same file", () => {
    expect(countRvClassNames('<a className={f("x")}><b className="rv-one" /><c className={`rv-two`} /></a>')).toBe(2);
  });
});

describe("counting legacy CSS imports", () => {
  it("counts imports of the project's own CSS files, side-effect or named", () => {
    expect(countLegacyCssImports('import "./home.css";\nimport "../work/work.css";\nimport styles from "./x.css";\n')).toBe(3);
    expect(countLegacyCssImports("import './single-quoted.css';")).toBe(1);
  });

  it("does not count library styles, commented imports or non-CSS imports", () => {
    expect(countLegacyCssImports('import "@mantine/core/styles.layer.css";\n')).toBe(0);
    expect(countLegacyCssImports('// import "./old.css";\nimport { x } from "./not-css.js";\n')).toBe(0);
  });

  it("counts both kinds in one file", () => {
    expect(countFile('import "./a.css";\nexport const x = <b className="rv-a" />;\n')).toEqual({ rvClassNames: 1, cssImports: 1 });
  });
});

describe("counting a tree", () => {
  const files: Record<string, string> = {
    "packages/ui/src/a/Clean.tsx": "export const A = () => <b />;",
    "packages/ui/src/a/Old.tsx": 'import "./old.css";\nexport const B = () => <b className="rv-x rv-y" />;',
    "packages/ui/src/a/Old.test.tsx": '<b className="rv-in-a-test" />',
    "packages/ui/src/a/types.d.ts": 'declare const x: "className=rv-a";',
    "packages/ui/src/a/old.css": ".rv-x {}",
  };

  it("lists only files with legacy UI, and skips tests, declarations and CSS files", () => {
    expect(countTree(Object.keys(files), (path) => files[path]!)).toEqual({ "packages/ui/src/a/Old.tsx": entry(2, 1) });
  });

  it("counts every script source, and exempts only tests and type declarations", () => {
    for (const ext of ["ts", "tsx", "js", "jsx", "mjs", "cjs", "mts", "cts"]) expect(isCountedSource(`packages/ui/src/a/b.${ext}`), ext).toBe(true);
    expect(isCountedSource("packages/ui/src/a/b.test.tsx")).toBe(false);
    expect(isCountedSource("packages/ui/src/a/b.spec.jsx")).toBe(false);
    expect(isCountedSource("packages/ui/src/a/b.d.ts")).toBe(false);
    expect(isCountedSource("packages/ui/src/a/b.css")).toBe(false);
  });

  it("has no exemption for generated or test-folder paths, which would let new legacy UI hide there", () => {
    expect(isCountedSource("packages/ui/src/generated/b.ts")).toBe(true);
    expect(isCountedSource("packages/ui/src/a/b.generated.ts")).toBe(true);
    expect(isCountedSource("packages/ui/src/__tests__/b.tsx")).toBe(true);
  });
});

describe("the command itself", () => {
  const baselineText = formatBaseline({ "packages/ui/src/sample/A.tsx": entry(3, 1) });
  function deps(current: Counts): RatchetDeps & { written: string[] } {
    const written: string[] = [];
    return { written, readBaseline: () => baselineText, current: () => current, writeBaseline: (text) => { written.push(text); } };
  }

  it("check exits 0 when counts match and writes nothing", () => {
    const d = deps({ "packages/ui/src/sample/A.tsx": entry(3, 1) });
    expect(runRatchet("check", d).code).toBe(0);
    expect(d.written).toEqual([]);
  });

  it("check exits 1 when a count goes up", () => {
    const result = runRatchet("check", deps({ "packages/ui/src/sample/A.tsx": entry(4, 1) }));
    expect(result.code).toBe(1);
    expect(result.err.join("\n")).toContain("rv- class names 3 -> 4");
  });

  it("check exits 1 on an unreadable baseline instead of treating it as empty", () => {
    const result = runRatchet("check", { ...deps({}), readBaseline: () => "not json" });
    expect(result.code).toBe(1);
    expect(result.err.join("\n")).toContain("Could not read the baseline");
  });

  it("update writes the lowered baseline and exits 0", () => {
    const d = deps({ "packages/ui/src/sample/A.tsx": entry(1, 0) });
    expect(runRatchet("update", d).code).toBe(0);
    expect(d.written).toEqual([formatBaseline({ "packages/ui/src/sample/A.tsx": entry(1, 0) })]);
  });

  it("update refuses to raise a count or add a file, and writes nothing", () => {
    const raised = deps({ "packages/ui/src/sample/A.tsx": entry(4, 1) });
    expect(runRatchet("update", raised).code).toBe(1);
    expect(raised.written).toEqual([]);
    const added = deps({ "packages/ui/src/sample/A.tsx": entry(3, 1), "packages/ui/src/sample/New.tsx": entry(1) });
    expect(runRatchet("update", added).code).toBe(1);
    expect(added.written).toEqual([]);
  });
});

describe("the baseline file", () => {
  it("round-trips through format and parse, sorted by path, with a trailing newline", () => {
    const text = formatBaseline({ "packages/ui/src/z.tsx": entry(3), "packages/ui/src/a.tsx": entry(0, 1) });
    expect(text.endsWith("\n")).toBe(true);
    expect(text.indexOf("a.tsx")).toBeLessThan(text.indexOf("z.tsx"));
    expect(parseBaseline(text)).toEqual({ "packages/ui/src/a.tsx": entry(0, 1), "packages/ui/src/z.tsx": entry(3) });
  });

  it("rejects a malformed baseline instead of treating it as empty", () => {
    expect(() => parseBaseline("not json")).toThrow();
    expect(() => parseBaseline("[]")).toThrow(/files/);
    expect(() => parseBaseline('{"files": {}, "extra": 1}')).toThrow(/extra/);
    expect(() => parseBaseline('{"files": {"a.tsx": 2}}')).toThrow(/a\.tsx/);
    expect(() => parseBaseline('{"files": {"a.tsx": {"rvClassNames": 1}}}')).toThrow(/a\.tsx/);
    expect(() => parseBaseline('{"files": {"a.tsx": {"rvClassNames": 1.5, "cssImports": 0}}}')).toThrow(/a\.tsx/);
    expect(() => parseBaseline('{"files": {"a.tsx": {"rvClassNames": -1, "cssImports": 0}}}')).toThrow(/a\.tsx/);
    expect(() => parseBaseline('{"files": {"a.tsx": {"rvClassNames": 0, "cssImports": 0}}}')).toThrow(/remove its entry/);
    expect(() => parseBaseline('{"files": {"a.tsx": {"rvClassNames": 1, "cssImports": 0, "other": 1}}}')).toThrow(/other/);
  });

  it("rejects a key that is not a repository-relative path with forward slashes", () => {
    for (const key of ["/abs/a.tsx", "C:/a.tsx", "ui\\\\a.tsx", "../a.tsx", "ui/../a.tsx", "./a.tsx", ""]) {
      expect(() => parseBaseline(JSON.stringify({ files: { [key]: entry(1) } })), key).toThrow(/repository-relative/);
    }
  });

  it("is committed, parses, and is written the way the update command writes it", async () => {
    const text = await readFile(BASELINE_PATH, "utf8");
    expect(formatBaseline(parseBaseline(text))).toBe(text);
  });
});

describe("the real UI sources against the committed baseline", () => {
  it("no file uses more rv- classes or own CSS imports than the baseline allows, and no new file has any", async () => {
    const baseline = parseBaseline(await readFile(BASELINE_PATH, "utf8"));
    const result = compareToBaseline(baseline, countUiTree());
    if (result.lowered.length > 0) console.warn(result.lines.join("\n"));
    expect(result.raised, result.lines.join("\n")).toEqual([]);
  });
});

describe("wiring", () => {
  it("has an npm script that lowers the baseline", async () => {
    const pkg = JSON.parse(await readFile("package.json", "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts["ui:ratchet:update"]).toBe("node scripts/ui-legacy-ratchet.ts update");
  });
});
