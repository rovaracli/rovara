// A company's settings and rules (company-settings.ts): every field validated at run time with a fixed problem and no echo; the
// conservative "does this loosen anything" check; what the policy hook answers from; the settings decision under the CURRENT rules;
// and the legacy step-up fields an older document may still carry (owner DEC 254zzz73 removed step-up).
import { describe, expect, it } from "vitest";
import {
  COMPANY_SETTINGS_LIMITS, DEFAULT_COMPANY_SETTINGS, LEARNING_DEFAULT_MONTHLY_USD_MICROS, answerFor, defaultCompanySettings, gateChange, hookRulesOf, loosens, settingsDecision,
  validateCompanySettings, type CompanySettings,
} from "../../packages/cloud-server/src/index.js";

const base = (): CompanySettings => defaultCompanySettings();
const withPart = (part: Partial<CompanySettings>): CompanySettings => ({ ...base(), ...part });

describe("validateCompanySettings", () => {
  it("reads the defaults, unchanged (golden)", () => {
    expect(validateCompanySettings(structuredClone(DEFAULT_COMPANY_SETTINGS))).toEqual({ ok: true, settings: DEFAULT_COMPANY_SETTINGS });
    expect(DEFAULT_COMPANY_SETTINGS.decisions).toEqual([{ what: "setting.loosen", secondPerson: true }]);
    expect(DEFAULT_COMPANY_SETTINGS.start).toEqual({ allow: true, maxEstimateUsdMicros: null });
    expect(Object.keys(DEFAULT_COMPANY_SETTINGS)).not.toContain("freshSignInSeconds");
  });

  it("reads a full document, folding instructions", () => {
    const settings = {
      ...base(), featureGates: { slack: true, auto_merge: false }, websiteCeiling: { mode: "listed", hosts: ["github.com", "*.npmjs.org"] },
      instructions: [{ text: "  Use​  British\tEnglish  ", priority: "preferred" }], evalBudgetUsdMicros: 5_000_000, freshSignInSeconds: 120,
      start: { allow: true, maxEstimateUsdMicros: 3_000_000 }, decisions: [{ what: "setting.*", deciders: ["dev_1", "dev_2"], signInMaxAgeSeconds: 300 }, { what: "merge", minApprovers: 2 }],
      locks: { real_check: "their_ci_fix", ci_fix_rounds: 2, extra_review: true, model_budget_usd: null }, budgets: { companyMonthlyUsdMicros: 100_000_000, memberMonthlyUsdMicros: null, projectMonthlyUsdMicros: 10, taskUsdMicros: 0, learningMonthlyUsdMicros: 20_000_000 },
    };
    const read = validateCompanySettings(settings);
    expect(read.ok).toBe(true);
    if (read.ok) expect(read.settings.instructions).toEqual([{ text: "Use British English", priority: "preferred" }]);
  });

  const SECRET = "SECRET-VALUE-xyz";
  const refusals: Array<[string, (s: Record<string, unknown>) => unknown]> = [
    ["not an object", () => [SECRET]],
    ["an unknown field", (s) => ({ ...s, companyId: SECRET })],
    ["a missing field", (s) => { const rest = { ...s }; delete rest["locks"]; return rest; }],
    ["a gate name with capitals", (s) => ({ ...s, featureGates: { [SECRET]: true } })],
    ["a gate value not a boolean", (s) => ({ ...s, featureGates: { slack: SECRET } })],
    ["too many gates", (s) => ({ ...s, featureGates: Object.fromEntries(Array.from({ length: COMPANY_SETTINGS_LIMITS.featureGatesMax + 1 }, (_, i) => [`g${String(i)}`, true])) })],
    ["a bad host", (s) => ({ ...s, websiteCeiling: { mode: "listed", hosts: [SECRET] } })],
    ["a repeated host", (s) => ({ ...s, websiteCeiling: { mode: "listed", hosts: ["a.com", "a.com"] } })],
    ["an unknown ceiling mode", (s) => ({ ...s, websiteCeiling: { mode: SECRET } })],
    ["extra ceiling keys", (s) => ({ ...s, websiteCeiling: { mode: "any", hosts: [] } })],
    ["too many hosts", (s) => ({ ...s, websiteCeiling: { mode: "listed", hosts: Array.from({ length: 51 }, (_, i) => `h${String(i)}.com`) } })],
    ["an empty instruction", (s) => ({ ...s, instructions: [{ text: " ​ ", priority: "required" }] })],
    ["a long instruction", (s) => ({ ...s, instructions: [{ text: "x".repeat(601), priority: "required" }] })],
    ["a huge instruction", (s) => ({ ...s, instructions: [{ text: SECRET.repeat(100_000), priority: "required" }] })],
    ["too much instruction text in all", (s) => ({ ...s, instructions: Array.from({ length: 21 }, () => ({ text: "y".repeat(600), priority: "preferred" })) })],
    ["an unknown priority", (s) => ({ ...s, instructions: [{ text: "a", priority: SECRET }] })],
    ["too many instructions", (s) => ({ ...s, instructions: Array.from({ length: 31 }, () => ({ text: "a", priority: "preferred" })) })],
    ["a fractional eval budget", (s) => ({ ...s, evalBudgetUsdMicros: 1.5 })],
    ["a negative eval budget", (s) => ({ ...s, evalBudgetUsdMicros: -1 })],
    ["a legacy step-up window that never read (over Code's)", (s) => ({ ...s, freshSignInSeconds: 601 })],
    ["a legacy step-up window that never read (under a minute)", (s) => ({ ...s, freshSignInSeconds: 59 })],
    ["start without allow", (s) => ({ ...s, start: { maxEstimateUsdMicros: null } })],
    ["a decision rule with an unknown key", (s) => ({ ...s, decisions: [{ what: "merge", [SECRET]: 1 }] })],
    ["a decision rule with a bad kind", (s) => ({ ...s, decisions: [{ what: SECRET }] })],
    ["a decision rule asking 11 approvers", (s) => ({ ...s, decisions: [{ what: "merge", minApprovers: 11 }] })],
    ["empty deciders", (s) => ({ ...s, decisions: [{ what: "merge", deciders: [] }] })],
    ["a rule freezing settings (allow false)", (s) => ({ ...s, decisions: [{ what: "setting.*", allow: false }] })],
    ["a rule freezing settings (three approvers)", (s) => ({ ...s, decisions: [{ what: "setting.change", minApprovers: 3 }] })],
    ["a rule freezing every settings change (setting.change allow false)", (s) => ({ ...s, decisions: [{ what: "setting.change", allow: false }] })],
    ["a legacy sign-in age that never read", (s) => ({ ...s, decisions: [{ what: "setting.*", signInMaxAgeSeconds: 2_592_001 }] })],
    ["a prefix rule handing settings to one decider", (s) => ({ ...s, decisions: [{ what: "setting.*", deciders: ["dev_1"] }] })],
    ["a rule handing settings to one decider", (s) => ({ ...s, decisions: [{ what: "setting.change", deciders: ["dev_1"] }] })],
    ["a lock Code doesn't have", (s) => ({ ...s, locks: { [SECRET.toLowerCase()]: 1 } })],
    ["Code's preset lock, which Code refuses in an answer", (s) => ({ ...s, locks: { preset_level: "careful" } })],
    ["a lock value out of range", (s) => ({ ...s, locks: { ci_fix_rounds: 4 } })],
    ["a lock value of the wrong kind", (s) => ({ ...s, locks: { real_check: SECRET } })],
    ["a budget field missing", (s) => ({ ...s, budgets: { companyMonthlyUsdMicros: null } })],
    ["a learning cap that is null", (s) => ({ ...s, budgets: { ...(s["budgets"] as object), learningMonthlyUsdMicros: null } })],
    ["a learning cap that is a string", (s) => ({ ...s, budgets: { ...(s["budgets"] as object), learningMonthlyUsdMicros: SECRET } })],
    ["a negative learning cap", (s) => ({ ...s, budgets: { ...(s["budgets"] as object), learningMonthlyUsdMicros: -1 } })],
    ["a fractional learning cap", (s) => ({ ...s, budgets: { ...(s["budgets"] as object), learningMonthlyUsdMicros: 1.5 } })],
    ["a learning cap over the most", (s) => ({ ...s, budgets: { ...(s["budgets"] as object), learningMonthlyUsdMicros: 1_000_000_000_001 } })],
    ["a learning cap above the company monthly cap", (s) => ({ ...s, budgets: { ...(s["budgets"] as object), companyMonthlyUsdMicros: 5_000_000, learningMonthlyUsdMicros: 5_000_001 } })],
    ["an unknown budget field next to the learning cap", (s) => ({ ...s, budgets: { ...(s["budgets"] as object), learningMonthlyUsdMicros: 1, [SECRET.toLowerCase()]: 1 } })],
    ["a budget over the most", (s) => ({ ...s, budgets: { ...(s["budgets"] as object), taskUsdMicros: 1_000_000_000_001 } })],
  ];
  for (const [name, make] of refusals) {
    it(`refuses ${name}, in fixed words`, () => {
      const read = validateCompanySettings(make(base() as unknown as Record<string, unknown>));
      expect(read.ok).toBe(false);
      if (!read.ok) {
        expect(read.problem).not.toContain(SECRET);
        expect(read.problem).not.toContain(SECRET.toLowerCase());
      }
    });
  }

  describe("the learning cap (DEC 226: $20 a month by default, never above the company's monthly cap)", () => {
    const budgets = (over: Record<string, unknown>) => ({ ...base().budgets, ...over });
    const read = (b: Record<string, unknown>) => { const answer = validateCompanySettings({ ...base(), budgets: b }); if (!answer.ok) throw new Error(answer.problem); return answer.settings.budgets; };
    it("defaults to $20 a month", () => {
      expect(DEFAULT_COMPANY_SETTINGS.budgets.learningMonthlyUsdMicros).toBe(20_000_000);
      expect(LEARNING_DEFAULT_MONTHLY_USD_MICROS).toBe(20_000_000);
    });
    it("a document without it (an older stored row, an older client) reads as the default, held under the company monthly cap", () => {
      const four = (over: Record<string, unknown> = {}) => ({ companyMonthlyUsdMicros: null, memberMonthlyUsdMicros: null, projectMonthlyUsdMicros: null, taskUsdMicros: null, ...over });
      expect(read(four()).learningMonthlyUsdMicros).toBe(20_000_000);
      expect(read(four({ companyMonthlyUsdMicros: 100_000_000 })).learningMonthlyUsdMicros).toBe(20_000_000);
      expect(read(four({ companyMonthlyUsdMicros: 5_000_000 })).learningMonthlyUsdMicros).toBe(5_000_000);
      expect(read(four({ companyMonthlyUsdMicros: 0 })).learningMonthlyUsdMicros).toBe(0);
    });
    it("keeps a value up to the company monthly cap (equal is allowed), or up to the most when the company has no cap yet", () => {
      expect(read(budgets({ companyMonthlyUsdMicros: 50_000_000, learningMonthlyUsdMicros: 50_000_000 })).learningMonthlyUsdMicros).toBe(50_000_000);
      expect(read(budgets({ companyMonthlyUsdMicros: 50_000_000, learningMonthlyUsdMicros: 0 })).learningMonthlyUsdMicros).toBe(0);
      expect(read(budgets({ companyMonthlyUsdMicros: null, learningMonthlyUsdMicros: COMPANY_SETTINGS_LIMITS.usdMicrosMax })).learningMonthlyUsdMicros).toBe(COMPANY_SETTINGS_LIMITS.usdMicrosMax);
    });
    it("names the problem in fixed words that echo nothing", () => {
      const answer = validateCompanySettings({ ...base(), budgets: budgets({ companyMonthlyUsdMicros: 5, learningMonthlyUsdMicros: 6 }) });
      expect(answer).toEqual({ ok: false, problem: "budgets: the learning cap is a whole number of micro-dollars, never above the company monthly cap" });
    });
  });

  it("still reads a stored document from before DEC 254zzz73: the old step-up window is dropped, an old sign-in age on a rule reads but is dropped, so the rule editor never shows it (review L2)", () => {
    const old = { ...base(), freshSignInSeconds: 120, decisions: [{ what: "setting.*", signInMaxAgeSeconds: 0 }] };
    const read = validateCompanySettings(old);
    expect(read.ok).toBe(true);
    if (read.ok) {
      expect(Object.keys(read.settings)).not.toContain("freshSignInSeconds");
      expect(read.settings.decisions).toEqual([{ what: "setting.*" }]);
      expect(JSON.stringify(read.settings)).not.toContain("signInMaxAgeSeconds");
      // A zero age once refused every step-up; now it changes nothing: the settings decision is the same as without it.
      expect(settingsDecision(read.settings, false, "verdict", "dev")).toEqual({ allow: true, secondPerson: false });
      expect(answerFor("decide", { what: "setting.change", stage: "verdict", per: "dev" }, hookRulesOf(read.settings))).not.toHaveProperty("signInMaxAgeSeconds");
    }
  });

  it("lets a company forbid loosening its settings (a ratchet), which never freezes them", () => {
    for (const rule of [{ what: "setting.loosen", allow: false }, { what: "setting.loosen", minApprovers: 3 }, { what: "setting.loosen", deciders: ["dev_1"] }, { what: "setting.change", signInMaxAgeSeconds: 60 }]) {
      const read = validateCompanySettings({ ...base(), decisions: [rule] });
      expect(read.ok).toBe(true);
    }
  });

  it("still refuses a malformed old sign-in age on a rule (the field is read before it is dropped)", () => {
    for (const bad of [-1, 1.5, "60", 2_592_001]) expect(validateCompanySettings({ ...base(), decisions: [{ what: "setting.*", signInMaxAgeSeconds: bad }] }).ok).toBe(false);
  });

  it("refuses an object that isn't plain (a class instance, a null prototype)", () => {
    expect(validateCompanySettings(Object.assign(Object.create(null) as object, base())).ok).toBe(false);
    expect(validateCompanySettings({ ...base(), featureGates: Object.assign(Object.create(null) as object, { a: true }) }).ok).toBe(false);
  });
});

describe("loosens", () => {
  it("counts no change, and every stricter change, as not loosening", () => {
    const current = withPart({
      featureGates: { slack: true }, websiteCeiling: { mode: "listed", hosts: ["a.com", "b.com"] }, evalBudgetUsdMicros: 10,
      start: { allow: true, maxEstimateUsdMicros: 100 }, budgets: { companyMonthlyUsdMicros: 100, memberMonthlyUsdMicros: null, projectMonthlyUsdMicros: 50, taskUsdMicros: 5, learningMonthlyUsdMicros: 100 },
    });
    expect(loosens(current, structuredClone(current))).toBe(false);
    expect(loosens(current, { ...current, featureGates: { slack: false, newgate: false } })).toBe(false);
    expect(loosens(current, { ...current, websiteCeiling: { mode: "listed", hosts: ["a.com"] } })).toBe(false);
    expect(loosens(current, { ...current, evalBudgetUsdMicros: 5, start: { allow: false, maxEstimateUsdMicros: 50 } })).toBe(false);
    expect(loosens(current, { ...current, decisions: [...current.decisions, { what: "merge", minApprovers: 2 }] })).toBe(false);
    expect(loosens(current, { ...current, budgets: { companyMonthlyUsdMicros: 10, memberMonthlyUsdMicros: 1, projectMonthlyUsdMicros: 50, taskUsdMicros: 0, learningMonthlyUsdMicros: 10 } })).toBe(false);
    expect(loosens(base(), withPart({ websiteCeiling: { mode: "listed", hosts: [] } }))).toBe(false);
    // The learning cap may fall (or stay) without a second admin.
    expect(loosens(current, { ...current, budgets: { ...current.budgets, learningMonthlyUsdMicros: 99 } })).toBe(false);
    expect(loosens(current, { ...current, budgets: { ...current.budgets, learningMonthlyUsdMicros: 0 } })).toBe(false);
  });

  const current = withPart({
    featureGates: { slack: false, beta: true }, websiteCeiling: { mode: "listed", hosts: ["a.com"] }, instructions: [{ text: "Be careful", priority: "required" }],
    evalBudgetUsdMicros: 10, start: { allow: false, maxEstimateUsdMicros: 100 }, locks: { extra_review: true },
    budgets: { companyMonthlyUsdMicros: 100, memberMonthlyUsdMicros: 100, projectMonthlyUsdMicros: 100, taskUsdMicros: 100, learningMonthlyUsdMicros: 100 },
  });
  const looser: Array<[string, Partial<CompanySettings>]> = [
    ["a gate turned on", { featureGates: { slack: true, beta: true } }],
    ["a gate removed", { featureGates: { beta: true } }],
    ["a new gate turned on", { featureGates: { slack: false, beta: true, other: true } }],
    ["a ceiling host added", { websiteCeiling: { mode: "listed", hosts: ["a.com", "b.com"] } }],
    ["the ceiling lifted", { websiteCeiling: { mode: "any" } }],
    ["an instruction changed", { instructions: [{ text: "Be careful.", priority: "required" }] }],
    ["an instruction added", { instructions: [{ text: "Be careful", priority: "required" }, { text: "More", priority: "required" }] }],
    ["the eval budget raised", { evalBudgetUsdMicros: 11 }],
    ["the eval budget removed", { evalBudgetUsdMicros: null }],
    ["starts allowed", { start: { allow: true, maxEstimateUsdMicros: 100 } }],
    ["the start estimate cap raised", { start: { allow: false, maxEstimateUsdMicros: 101 } }],
    ["the start estimate cap removed", { start: { allow: false, maxEstimateUsdMicros: null } }],
    ["the second-person rule removed", { decisions: [] }],
    ["a decision rule changed", { decisions: [{ what: "setting.loosen", secondPerson: false }] }],
    ["a rule on settings changes added", { decisions: [...current.decisions, { what: "setting.*", deciders: ["dev_1", "dev_2"] }] }],
    ["a stricter-looking rule on loosening added", { decisions: [...current.decisions, { what: "setting.loosen", minApprovers: 2 }] }],
    ["a lock changed", { locks: { extra_review: false } }],
    ["a lock added", { locks: { extra_review: true, ci_fix_rounds: 0 } }],
    ["a company cap raised", { budgets: { ...current.budgets, companyMonthlyUsdMicros: 101 } }],
    ["a member cap removed", { budgets: { ...current.budgets, memberMonthlyUsdMicros: null } }],
    ["a project cap raised", { budgets: { ...current.budgets, projectMonthlyUsdMicros: 101 } }],
    ["a task cap raised", { budgets: { ...current.budgets, taskUsdMicros: 101 } }],
    ["the learning cap raised", { budgets: { ...current.budgets, learningMonthlyUsdMicros: 101 } }],
  ];
  for (const [name, part] of looser) it(`counts ${name} as loosening`, () => { expect(loosens(current, { ...current, ...part })).toBe(true); });
});

describe("what the hook answers from, and the settings decision", () => {
  it("maps the settings to the hook's rules", () => {
    const settings = withPart({ start: { allow: false, maxEstimateUsdMicros: 7 }, decisions: [{ what: "merge", deciders: ["a"] }], locks: { extra_review: true } });
    expect(hookRulesOf(settings)).toEqual({ start: { allow: false, maxEstimateUsdMicros: 7 }, decisions: [{ what: "merge", deciders: ["a"] }], locks: { extra_review: true } });
    expect(hookRulesOf(base()).start).toEqual({ allow: true });
    expect(answerFor("decide", { what: "setting.loosen", stage: "requirement" }, hookRulesOf(base()))).toMatchObject({ allow: true, secondPerson: true });
  });

  it("asks for a second admin to loosen under the defaults, not to tighten", () => {
    expect(settingsDecision(base(), true, "requirement", "dev")).toEqual({ allow: true, secondPerson: true });
    expect(settingsDecision(base(), false, "verdict", "dev")).toEqual({ allow: true, secondPerson: false });
  });

  it("follows the company's own rules: deciders, a refusal, two approvals, more than two", () => {
    const deciders = withPart({ decisions: [{ what: "setting.change", deciders: ["boss"] }] });
    expect(settingsDecision(deciders, false, "verdict", "dev")).toEqual({ allow: false });
    expect(settingsDecision(deciders, false, "verdict", "boss")).toMatchObject({ allow: true });
    expect(settingsDecision(withPart({ decisions: [{ what: "setting.loosen", allow: false }] }), true, "requirement", "dev")).toEqual({ allow: false });
    expect(settingsDecision(withPart({ decisions: [{ what: "setting.change", minApprovers: 2 }] }), false, "requirement", "dev")).toMatchObject({ allow: true, secondPerson: true });
    expect(settingsDecision(withPart({ decisions: [{ what: "setting.change", minApprovers: 3 }] }), false, "requirement", "dev")).toEqual({ allow: false });
  });
});

describe("gateChange (what the Lessons switch's audit line names)", () => {
  it("names the one gate a change flips, and nothing for a change that touches anything else or more than one gate", () => {
    const current = withPart({ featureGates: { beta: true } });
    expect(gateChange(current, { ...current, featureGates: { beta: true, lessons: true } })).toEqual({ gate: "lessons", on: true });
    expect(gateChange(current, { ...current, featureGates: { beta: false } })).toEqual({ gate: "beta", on: false });
    expect(gateChange(current, { ...current, featureGates: {} })).toEqual({ gate: "beta", on: false });
    expect(gateChange(current, structuredClone(current))).toBeUndefined();
    expect(gateChange(current, { ...current, featureGates: { beta: false, lessons: true } })).toBeUndefined();
    expect(gateChange(current, { ...current, featureGates: { beta: true, lessons: true }, evalBudgetUsdMicros: 5 })).toBeUndefined();
  });
});
