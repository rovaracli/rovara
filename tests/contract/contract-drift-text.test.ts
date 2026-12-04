// The contract-drift check's text rules (scripts/contract-drift/text-rules.ts). Since 2026-12-03 Cloud shows whatever sentence Code sends (no pinned copy of Code's prose is checked at run time), so the wiki-build and
// upkeep-consent rules are gone and what is left (the member-refusal selectors) is ADVISORY: textDrifts lists a reworded message as a note and scripts/contract-drift.ts does not fail on it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { collectCodeText, readPinnedText, TEXT_RULES, textDrifts } from "../../scripts/contract-drift/text-rules.js";
import { evaluateCodeExpression, flatten, Unreadable } from "../../scripts/contract-drift/text-eval.js";

const SOURCE = { repository: "PrepLabsAI/Rovara", ref: "fake", sha: "0".repeat(40) };

describe("contract drift: text rules", () => {
  it("passes for the Code text pinned in the snapshot and covers every rule value", () => {
    const pinned = readPinnedText();
    expect(pinned.source.sha).toMatch(/^[a-f0-9]{40}$/u);
    expect(pinned.unreadable).toEqual({});
    expect(textDrifts(pinned)).toEqual([]);
    for (const rule of TEXT_RULES) for (const value of rule.values) if (value.optional !== true) expect(Object.keys(pinned.values).some((key) => key.startsWith(`${rule.id}/${value.label}`)), `${rule.id}/${value.label}`).toBe(true);
  });

  it("notes (advisory) an equality rule when Code rewords a refusal Cloud's selector matches exactly; the wiki sentences are no longer a rule at all", () => {
    const memberRules = TEXT_RULES.filter((rule) => rule.id === "member-refusal-words");
    const member = "packages/broker/src/aws/company-member-routes.ts";
    const read = (own: string) => (file: string) => (file === member
      ? `import { MEMBER_ONLY_OWNER } from "./company-member-contract.js";\nexport const OWN_MEMBERSHIP = ${JSON.stringify(own)};\nexport const OWNER_ONLY = MEMBER_ONLY_OWNER;\nexport const NOT_FOUND = "not found";\nexport const NO_PENDING_HANDOVER = "this person has no hand-over waiting to be finished";\nexport const HANDOVER_IN_PROGRESS = "this removal is still being made; try again in a few minutes";`
      : file === "packages/broker/src/aws/company-member-contract.ts" ? `export const MEMBER_ONLY_OWNER = "only an owner can change or remove an owner";` : undefined);
    expect(textDrifts(collectCodeText(read("you cannot change your own role or remove yourself here"), SOURCE, memberRules), memberRules)).toEqual([]);
    const reworded = textDrifts(collectCodeText(read("you can not change your own role"), SOURCE, memberRules), memberRules);
    expect(reworded).toHaveLength(1);
    expect(reworded[0]).toContain("member-refusal-words/own-membership");

    // No rule asks Cloud to re-pin Code's wiki-build sentences or the upkeep consent words: a new Code sentence can never be a drift.
    expect(TEXT_RULES.map((rule) => rule.id)).toEqual(["member-refusal-words"]);
  });

  it("the CLI check prints text drifts as NOTE lines and does not let them decide the exit code", () => {
    const source = readFileSync("scripts/contract-drift.ts", "utf8");
    expect(source).toContain("NOTE ${failure}");
    expect(source).not.toMatch(/textFailures\.length\s*>\s*0\s*\?\s*1/u);
    expect(source).toContain("process.exitCode = result.unaccepted.length > 0 || result.staleAccepted.length > 0 ? 1 : 0;");
  });

  it("Notes, naming the rule, when a Code refactor moves a constant out of the reader's reach, and when the pinned text lacks a value", () => {
    const gone = textDrifts(collectCodeText(() => undefined, SOURCE));
    expect(gone.some((line) => line.includes("member-refusal-words/own-membership") && line.includes("could not be read"))).toBe(true);
    const pinned = readPinnedText();
    const values = Object.fromEntries(Object.entries(pinned.values).filter(([key]) => !key.startsWith("member-refusal-words/own-membership")));
    expect(textDrifts({ ...pinned, values }).filter((line) => line.includes("member-refusal-words/own-membership")).length).toBe(1);
  });

  it("every Cloud strict parser it covers is registered with a Code file and an expression, once", () => {
    expect(new Set(TEXT_RULES.map((rule) => rule.id)).size).toBe(TEXT_RULES.length);
    for (const rule of TEXT_RULES) {
      expect(rule.codeFile, rule.id).toMatch(/^packages\/.+\.ts$/u);
      expect(rule.cloud, rule.id).toMatch(/packages\/cloud-server\/src\//u);
      expect(rule.values.length, rule.id).toBeGreaterThan(0);
    }
  });
});

describe("contract drift: reading Code's constants without running Code", () => {
  const files: Record<string, string> = {
    "a/one.ts": `import { SHARED, twice } from "./two.js";\nexport const LOCAL = "x" + "y";\nexport const WORDS = { a: LOCAL, b: \`\${SHARED}!\` } as const;\nexport const card = (step: string) => ({ body: \`(\${step}) \${twice(step)}\` });`,
    "a/two.ts": `export const SHARED = "shared";\nexport const twice = (s: string): string => { return s + s; };`,
  };
  const read = (file: string) => files[file];
  it("evaluates literals, templates, objects, imports and small functions", () => {
    expect(evaluateCodeExpression(read, "a/one.ts", "WORDS")).toEqual({ a: "xy", b: "shared!" });
    expect(flatten(evaluateCodeExpression(read, "a/one.ts", "WORDS"), "w")).toEqual({ "w.a": "xy", "w.b": "shared!" });
    expect(evaluateCodeExpression(read, "a/one.ts", `card("s").body`)).toBe("(s) ss");
  });
  it("evaluates the number formatting Code's labels use (remainder, division, conditional, toFixed, String, Object.freeze)", () => {
    const code: Record<string, string> = {
      "b/x.ts": "export const dollars = (c: number): string => `$${c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2)}`;\nexport const W = Object.freeze({ a: dollars(400), b: dollars(150) });",
    };
    expect(evaluateCodeExpression((file) => code[file], "b/x.ts", "W")).toEqual({ a: "$4", b: "$1.50" });
  });
  it("throws Unreadable for anything it does not follow, instead of guessing", () => {
    expect(() => evaluateCodeExpression(read, "a/one.ts", "Math.random()")).toThrow(Unreadable);
    expect(() => evaluateCodeExpression(read, "a/one.ts", "MISSING")).toThrow(Unreadable);
    expect(() => evaluateCodeExpression(read, "a/none.ts", "LOCAL")).toThrow(Unreadable);
    expect(() => flatten(evaluateCodeExpression(read, "a/one.ts", "card"), "c")).toThrow(Unreadable);
  });
});
