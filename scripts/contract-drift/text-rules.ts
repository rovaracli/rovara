// Contract drift, text half. SINCE 2026-12-03 THE WEBSITE SHOWS WHATEVER USER-FACING TEXT THE ENGINE SENDS: Cloud no longer validates Code's prose against a pinned copy (no sentence whitelist, no end-word list, no
// exact-template parser), so a Code wording change can no longer blank a page and Cloud never has to re-pin Code's sentences. The wiki-build sentence rule and the upkeep-consent rule were removed with the parsers they guarded.
//
// What is left is ADVISORY ONLY: a rule here names a Cloud place that still picks one of Cloud's own sentences by an exact match of Code's refusal message (the member-refusal selectors in member-routes.ts), and
// says so when Code rewords it. A reworded message never refuses or blanks anything there (it falls to the status-based words), so `check` PRINTS these as notes and does NOT fail on them (see scripts/contract-drift.ts).
// Shapes (the schema comparison, compare.ts) are still compared and still fail the check.
//
// A RULE names one such Cloud place, the Code file and the expression that builds the text Code sends (the file is read, not run: see text-eval.ts), and what "Cloud matches it" means.
//
// Not covered, because Code writes them inline with no constant to read: the bare "route not found" 404 message that ~30 Cloud answers map to "not on Code yet", and the task-start-request messages.
// A change to those makes Cloud say "not found" instead of "not available yet"; it never refuses a card.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CODE_NO_PENDING, CODE_NOT_ADMIN } from "../../packages/cloud-server/src/member-routes.js";
import { RETRY_REFUSAL_WORDS } from "../../packages/cloud-server/src/routes.js";
import { evaluateCodeExpression, flatten, Unreadable, type ReadCodeFile } from "./text-eval.js";
import { CLOUD_ROOT } from "./run.js";

export const TEXT_PATH = path.join(CLOUD_ROOT, "tests/fixtures/code-contract-snapshot/code-text.json");

export interface TextValue {
  /** A name inside the rule; an object-valued expression is flattened to `label.member`. */
  readonly label: string;
  /** A TypeScript expression, evaluated in the scope of the rule's Code file. */
  readonly expr: string;
  /** A constant older Code releases do not have: unreadable is fine (the pinned value is then absent), but if Code has it, Cloud must take it. */
  readonly optional?: boolean;
}
export interface TextRule {
  readonly id: string;
  /** Cloud's parser, for the person reading a failure. */
  readonly cloud: string;
  readonly codeFile: string;
  readonly values: readonly TextValue[];
  /** Does Cloud's parser take this Code text? `key` is `label` or `label.member`. */
  readonly accepts: (text: string, key: string) => boolean;
  /** A check over ALL of the rule's values together (a length of words joined, a constant Cloud must have): the failures, as plain sentences. `values` is keyed `label` or `label.member`. */
  readonly check?: (values: Readonly<Record<string, string>>) => string[];
}


const equalsRule = (id: string, cloud: string, codeFile: string, pairs: ReadonlyArray<readonly [label: string, expr: string, cloudText: string]>): TextRule => ({
  id, cloud, codeFile,
  values: pairs.map(([label, expr]) => ({ label, expr })),
  accepts: (text, key) => pairs.some(([label, , cloudText]) => label === key && text === cloudText),
});


export const TEXT_RULES: readonly TextRule[] = [
  equalsRule("member-refusal-words", "packages/cloud-server/src/member-routes.ts CODE_* (exact match of Code's member refusals)", "packages/broker/src/aws/company-member-routes.ts", [
    ["not-admin", "NOT_FOUND", CODE_NOT_ADMIN],
    ["no-pending-handover", "NO_PENDING_HANDOVER", CODE_NO_PENDING],
  ]),
  // The Retry refusal of a task paused at its limit (Code PR 1935): Cloud's retry route and the page pass Code's refusal through only when its words are in RETRY_REFUSAL_WORDS, else they say "didn't confirm". Advisory like the rest.
  {
    id: "retry-refusal-words", cloud: "packages/cloud-server/src/routes.ts RETRY_REFUSAL_WORDS and packages/ui/src/safe-action.ts (a retry refusal passes through only when its words are listed)", codeFile: "packages/broker/src/core/task-flow/owner-round.ts",
    values: [{ label: "paused-at-limit", expr: "PAUSED_AT_LIMIT_REFUSAL" }],
    accepts: (text) => RETRY_REFUSAL_WORDS.includes(text),
  },
];

export interface CodeText {
  readonly format: 1;
  readonly source: { readonly repository: string; readonly ref: string; readonly sha: string };
  /** `<rule id>/<label>[.<member>]` to the text Code builds. */
  readonly values: Readonly<Record<string, string>>;
  /** Values this reader could not evaluate (a Code refactor moved them): each is a failure until the rule is updated. */
  readonly unreadable: Readonly<Record<string, string>>;
}

/** Read the rules' Code text from files (`read`), without running Code. */
export function collectCodeText(read: ReadCodeFile, source: CodeText["source"], rules: readonly TextRule[] = TEXT_RULES): CodeText {
  const values: Record<string, string> = {}, unreadable: Record<string, string> = {};
  for (const rule of rules) {
    for (const value of rule.values) {
      const key = `${rule.id}/${value.label}`;
      try { Object.assign(values, flatten(evaluateCodeExpression(read, rule.codeFile, value.expr), key)); } catch (error) {
        if (!(error instanceof Unreadable)) throw error;
        unreadable[key] = error.message;
      }
    }
  }
  return { format: 1, source, values, unreadable };
}

/** Every Code text a rule names that Cloud's selector no longer matches, or that could not be read. ADVISORY: the check prints these and does not fail on them. Empty means every selector still matches. */
export function textDrifts(code: CodeText, rules: readonly TextRule[] = TEXT_RULES): string[] {
  const out: string[] = [];
  for (const rule of rules) {
    if (rule.check !== undefined) {
      const prefix = `${rule.id}/`;
      const own = Object.fromEntries(Object.entries(code.values).filter(([key]) => key.startsWith(prefix)).map(([key, text]) => [key.slice(prefix.length), text]));
      for (const failure of rule.check(own)) out.push(`TEXT ${rule.id}: ${failure} (${rule.cloud})`);
    }
    for (const value of rule.values) {
      const key = `${rule.id}/${value.label}`;
      const own = Object.keys(code.values).filter((name) => name === key || name.startsWith(`${key}.`));
      const why = code.unreadable[key];
      if (value.optional === true && own.length === 0) continue;
      if (why !== undefined) out.push(`TEXT ${key}: Code's ${value.expr} in ${rule.codeFile} could not be read (${why}); update the rule in scripts/contract-drift/text-rules.ts`);
      else if (own.length === 0) out.push(`TEXT ${key}: the pinned Code text has no value for it; refresh with the snapshot command`);
      for (const name of own) {
        const text = code.values[name]!;
        if (!rule.accepts(text, name.slice(rule.id.length + 1))) out.push(`TEXT ${name}: Code now says ${JSON.stringify(text)}; Cloud's selector no longer matches it and falls back to its status words (${rule.cloud})`);
      }
    }
  }
  return out;
}

export const readPinnedText = (file = TEXT_PATH): CodeText => JSON.parse(readFileSync(file, "utf8")) as CodeText;
export function writePinnedText(text: CodeText, file = TEXT_PATH): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(text, null, 2)}\n`);
}

/** The Code text at a ref of a repository (`git show`, nothing is checked out) or in a working tree. */
export function codeTextFrom(source: { readonly dir: string } | { readonly repo: string; readonly ref: string }, rules: readonly TextRule[] = TEXT_RULES): CodeText {
  const git = (repo: string, args: string[]): string => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
  if ("dir" in source) {
    const root = path.resolve(source.dir);
    return collectCodeText((file) => (existsSync(path.join(root, file)) ? readFileSync(path.join(root, file), "utf8") : undefined), { repository: "PrepLabsAI/Rovara", ref: "working tree", sha: git(root, ["rev-parse", "HEAD"]) }, rules);
  }
  const sha = git(source.repo, ["rev-parse", `${source.ref}^{commit}`]);
  return collectCodeText((file) => { try { return execFileSync("git", ["-C", source.repo, "show", `${sha}:${file}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }); } catch { return undefined; } }, { repository: "PrepLabsAI/Rovara", ref: source.ref, sha }, rules);
}
