// The contract-drift check's text rules (scripts/contract-drift/text-rules.ts): the sentences Rovara Code builds and Cloud parses strictly. The schema comparison cannot see them (a sentence is just a string);
// the rules read the sentences Code builds, and fail when a strict Cloud parser would refuse the current one.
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

  it("FAILS for an equality rule when Code rewords a refusal Cloud matches exactly, and for a sentence the wiki whitelist lacks", () => {
    const memberRules = TEXT_RULES.filter((rule) => rule.id === "member-refusal-words");
    const member = "packages/broker/src/aws/company-member-routes.ts";
    const read = (own: string) => (file: string) => (file === member
      ? `import { MEMBER_ONLY_OWNER } from "./company-member-contract.js";\nexport const OWN_MEMBERSHIP = ${JSON.stringify(own)};\nexport const OWNER_ONLY = MEMBER_ONLY_OWNER;\nexport const NOT_FOUND = "not found";\nexport const NO_PENDING_HANDOVER = "this person has no hand-over waiting to be finished";\nexport const HANDOVER_IN_PROGRESS = "this removal is still being made; try again in a few minutes";`
      : file === "packages/broker/src/aws/company-member-contract.ts" ? `export const MEMBER_ONLY_OWNER = "only an owner can change or remove an owner";` : undefined);
    expect(textDrifts(collectCodeText(read("you cannot change your own role or remove yourself here"), SOURCE, memberRules), memberRules)).toEqual([]);
    const reworded = textDrifts(collectCodeText(read("you can not change your own role"), SOURCE, memberRules), memberRules);
    expect(reworded).toHaveLength(1);
    expect(reworded[0]).toContain("member-refusal-words/own-membership");

    const wikiRules = TEXT_RULES.filter((rule) => rule.id === "wiki-build-words");
    const wiki = "packages/contracts/src/wiki-build.ts";
    const added = textDrifts(collectCodeText((file) => (file === wiki ? `export const WIKI_BUILD_WORDS = { busy: "Rovara is already building this project's wiki.", fresh: "A brand new sentence." } as const;` : undefined), SOURCE, wikiRules), wikiRules);
    expect(added).toHaveLength(1);
    expect(added[0]).toContain("wiki-build-words/words.fresh");
  });

  it("FAILS loudly, naming the rule, when a Code refactor moves a constant out of the reader's reach, and when the pinned text lacks a value", () => {
    const wikiRules = TEXT_RULES.filter((rule) => rule.id === "wiki-build-words");
    const gone = textDrifts(collectCodeText(() => undefined, SOURCE, wikiRules), wikiRules);
    expect(gone.some((line) => line.includes("words") && line.includes("could not be read"))).toBe(true);
    const pinned = readPinnedText();
    const values = Object.fromEntries(Object.entries(pinned.values).filter(([key]) => !key.startsWith("upkeep-consent-words/")));
    expect(textDrifts({ ...pinned, values }).filter((line) => line.includes("upkeep-consent-words")).length).toBe(2);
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
