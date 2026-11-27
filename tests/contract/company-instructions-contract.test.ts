// L4-HW3c contract, Cloud's side: the company's standing instructions Cloud's settings write (COMPANY#<org> / SETTINGS, `settings.instructions`)
// are what the model gateway answers to Rovara Code's `company-instructions` HTTP adapter (the gateway's route and its token are Rovara Code's,
// tested there). Code's rule schema and limits below are COPIED from PrepLabsAI/Rovara branch pr/l4-company-instructions-hosted at b594d6166
// (packages/contracts/src/standing-instructions.ts). If Code changes them, this test is the place to change first.
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { COMPANY_SETTINGS_LIMITS, defaultCompanySettings, validateCompanySettings } from "../../packages/cloud-server/src/company-settings.js";

// ---- Code's contract (b594d6166) -----------------------------------------------------------------------------------------------
const CompanyRuleSchema = z.object({ text: z.string().min(1), priority: z.enum(["required", "preferred"]) }).strict();
// Code's COMPANY_RULE_LIMITS (packages/contracts/src/standing-instructions.ts).
const CODE_LIMITS = { maxRules: 30, maxRuleCharacters: 600, maxTotalCharacters: 12_000 };
const RulesSchema = z.array(CompanyRuleSchema).max(CODE_LIMITS.maxRules);

describe("Cloud's settings and Code's company rules agree", () => {
  it("Cloud's limits are Code's", () => {
    expect({ maxRules: COMPANY_SETTINGS_LIMITS.instructionsMax, maxRuleCharacters: COMPANY_SETTINGS_LIMITS.instructionChars, maxTotalCharacters: COMPANY_SETTINGS_LIMITS.instructionsTotalChars }).toEqual(CODE_LIMITS);
  });
  it("the instructions Cloud's validator keeps are exactly the rules, each one Code's rule shape", () => {
    const rules = [{ text: "Never commit secrets.", priority: "required" }, { text: "Small pull requests.", priority: "preferred" }];
    const checked = validateCompanySettings({ ...defaultCompanySettings(), instructions: rules });
    if (!checked.ok) throw new Error("fixture");
    expect(checked.settings.instructions).toEqual(rules);
    expect(RulesSchema.parse(checked.settings.instructions)).toEqual(rules);
    expect(defaultCompanySettings().instructions).toEqual([]);
  });
  it("whatever Cloud's validator accepts at its limits is still Code's rule shape (30 rules, 600 characters, 12,000 in all)", () => {
    const wide = validateCompanySettings({ ...defaultCompanySettings(), instructions: Array.from({ length: 20 }, () => ({ text: "w".repeat(600), priority: "required" })) });
    if (!wide.ok) throw new Error("fixture");
    expect(RulesSchema.parse(wide.settings.instructions)).toHaveLength(20);
    const many = validateCompanySettings({ ...defaultCompanySettings(), instructions: Array.from({ length: 30 }, (_, i) => ({ text: `rule ${String(i)}`, priority: "preferred" })) });
    if (!many.ok) throw new Error("fixture");
    expect(RulesSchema.parse(many.settings.instructions)).toHaveLength(30);
  });
});
