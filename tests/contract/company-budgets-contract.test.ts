// The budgets and lessons switch the Cloud company backend writes for the model gateway to read (PrepLabsAI/Rovara-cloud#52, DEC 226). The
// backend's own store (DynamoCompanyStore) writes a company's settings as one item, COMPANY#<org> / SETTINGS, with the budgets under
// `settings.budgets` and the lessons switch at `settings.featureGates.lessons`. The key, field names, ceiling and "null means no cap of this
// kind" are what the gateway's reader (Rovara Code's company-caps.ts CompanyBudgetCaps and CompanyLessonsSwitch) reads, so they are pinned
// here as written.
import { describe, expect, it } from "vitest";
import { COMPANY_SETTINGS_LIMITS, DEFAULT_COMPANY_SETTINGS, DynamoCompanyStore, defaultCompanySettings, validateCompanySettings } from "../../packages/cloud-server/src/index.js";
import { FakeDynamoDb } from "../support/fake-dynamodb.js";

const TABLE = "cloud-companies";
const cid = `org_${"c".repeat(20)}`;
const other = `org_${"d".repeat(20)}`;
const by = "a".repeat(64);
// What the gateway reads (the gateway's deploy.ts): GATEWAY_COMPANY_SETTINGS, GATEWAY_COMPANY_BUDGET_FIELDS with
// GATEWAY_COMPANY_LEARNING_BUDGET_FIELD, GATEWAY_COMPANY_BUDGET_MAX, GATEWAY_COMPANY_LESSONS_GATE; and learning-route.ts LEARNING_DEFAULT_MONTH_MICROS.
const SETTINGS_KEY = (company: string) => ({ pk: `COMPANY#${company}`, sk: "SETTINGS" });
const BUDGET_FIELDS = ["companyMonthlyUsdMicros", "memberMonthlyUsdMicros", "projectMonthlyUsdMicros", "taskUsdMicros", "learningMonthlyUsdMicros"];
const BUDGET_MAX = 1_000_000_000_000;
const LESSONS_GATE = "lessons";
const LEARNING_DEFAULT_MONTH_MICROS = 20_000_000;

function companies() {
  const fake = new FakeDynamoDb();
  const store = new DynamoCompanyStore(fake as never, TABLE);
  const item = (company = cid) => fake.get(SETTINGS_KEY(company));
  return { fake, store, item };
}
const valid = (settings: unknown) => {
  const read = validateCompanySettings(settings);
  if (!read.ok) throw new Error(read.problem);
  return read.settings;
};

describe("the budgets the company backend writes", () => {
  it("names the budget fields, the ceiling and the $20 learning default the gateway reads", () => {
    expect(Object.keys(DEFAULT_COMPANY_SETTINGS.budgets).sort()).toEqual([...BUDGET_FIELDS].sort());
    expect(DEFAULT_COMPANY_SETTINGS.budgets.learningMonthlyUsdMicros).toBe(LEARNING_DEFAULT_MONTH_MICROS);
    expect(COMPANY_SETTINGS_LIMITS.usdMicrosMax).toBe(BUDGET_MAX);
  });

  it("writes the budgets an admin saved as this company's own settings item (another company has none)", async () => {
    const { store, item } = companies();
    // What the backend's route stores is the validated document (the learning cap normalised to the $20 default).
    const settings = valid({ ...defaultCompanySettings(), budgets: { companyMonthlyUsdMicros: 500_000_000, memberMonthlyUsdMicros: 50_000_000, projectMonthlyUsdMicros: 100_000_000, taskUsdMicros: 2_000_000 } });
    await store.putSettings(cid, settings, 0, by, "2026-11-15T12:00:00.000Z");
    expect(item()).toMatchObject({ ...SETTINGS_KEY(cid), companyId: cid, version: 1, updatedBy: by, updatedAt: "2026-11-15T12:00:00.000Z" });
    expect((item()!.settings as { budgets: unknown }).budgets).toEqual({ companyMonthlyUsdMicros: 500_000_000, memberMonthlyUsdMicros: 50_000_000, projectMonthlyUsdMicros: 100_000_000, taskUsdMicros: 2_000_000, learningMonthlyUsdMicros: LEARNING_DEFAULT_MONTH_MICROS });
    expect(item(other)).toBeUndefined();
  });

  it("the backend's default settings write every budget but learning as null (no company cap: the gateway refuses, fail closed)", async () => {
    const { store, item } = companies();
    await store.putSettings(cid, defaultCompanySettings(), 0, by, "2026-11-15T12:00:00.000Z");
    expect((item()!.settings as { budgets: unknown }).budgets).toEqual({ companyMonthlyUsdMicros: null, memberMonthlyUsdMicros: null, projectMonthlyUsdMicros: null, taskUsdMicros: null, learningMonthlyUsdMicros: LEARNING_DEFAULT_MONTH_MICROS });
  });

  it("under a company cap, null task/project/member caps are written as null (no cap of that kind)", async () => {
    const { store, item } = companies();
    await store.putSettings(cid, valid({ ...defaultCompanySettings(), budgets: { companyMonthlyUsdMicros: BUDGET_MAX, memberMonthlyUsdMicros: null, projectMonthlyUsdMicros: null, taskUsdMicros: null } }), 0, by, "2026-11-15T12:00:00.000Z");
    expect((item()!.settings as { budgets: unknown }).budgets).toEqual({ companyMonthlyUsdMicros: BUDGET_MAX, memberMonthlyUsdMicros: null, projectMonthlyUsdMicros: null, taskUsdMicros: null, learningMonthlyUsdMicros: LEARNING_DEFAULT_MONTH_MICROS });
  });

  it("the learning cap an admin saves is written as is, and never above the company's cap", async () => {
    const { store, item } = companies();
    const settings = (companyMonthlyUsdMicros: number | null, learningMonthlyUsdMicros: number) => ({ ...defaultCompanySettings(), budgets: { companyMonthlyUsdMicros, memberMonthlyUsdMicros: null, projectMonthlyUsdMicros: null, taskUsdMicros: null, learningMonthlyUsdMicros } });
    await store.putSettings(cid, valid(settings(500_000_000, 3_000_000)), 0, by, "2026-11-15T12:00:00.000Z");
    expect((item()!.settings as { budgets: { learningMonthlyUsdMicros: number } }).budgets.learningMonthlyUsdMicros).toBe(3_000_000);
    expect(validateCompanySettings(settings(1_000_000, 1_000_001)).ok).toBe(false);
    await store.putSettings(cid, valid(settings(500_000_000, LEARNING_DEFAULT_MONTH_MICROS)), 1, by, "2026-11-15T12:02:00.000Z");
    expect((item()!.settings as { budgets: { learningMonthlyUsdMicros: number } }).budgets.learningMonthlyUsdMicros).toBe(20_000_000);
  });
});

describe("the lessons switch the company backend writes (DEC 226)", () => {
  const gates = (item: Record<string, unknown> | undefined) => (item?.settings as { featureGates?: Record<string, unknown> } | undefined)?.featureGates;
  it("the gate name is one the backend accepts", () => {
    expect(validateCompanySettings({ ...defaultCompanySettings(), featureGates: { [LESSONS_GATE]: true } }).ok).toBe(true);
  });
  it("exactly true after an admin saves it on; absent by default, false when saved off; never on another company's item", async () => {
    const { store, item } = companies();
    await store.putSettings(cid, defaultCompanySettings(), 0, by, "2026-11-15T12:00:00.000Z");
    expect(gates(item())).not.toHaveProperty(LESSONS_GATE);
    await store.putSettings(cid, { ...defaultCompanySettings(), featureGates: { [LESSONS_GATE]: true } }, 1, by, "2026-11-15T12:01:00.000Z");
    expect(gates(item())?.[LESSONS_GATE]).toBe(true);
    expect(item()).toMatchObject({ ...SETTINGS_KEY(cid), companyId: cid });
    expect(item(other)).toBeUndefined();
    await store.putSettings(cid, { ...defaultCompanySettings(), featureGates: { [LESSONS_GATE]: false } }, 2, by, "2026-11-15T12:02:00.000Z");
    expect(gates(item())?.[LESSONS_GATE]).toBe(false);
  });
});

// The gateway's `GATEWAY_COMPANY_TASK_DEFAULT_FIELD` (deploy.ts, Code PR 1923): the company's default task limit, a sixth budget in the same item. Whole micro-dollars up to the ceiling, absent or null for none,
// never above the hard cap `taskUsdMicros`. It is not a cap: no call is held to it.
describe("the company's default task limit the gateway reads", () => {
  const TASK_DEFAULT_FIELD = "taskDefaultUsdMicros";
  const budgetsOf = (item: Record<string, unknown> | undefined) => (item!.settings as { budgets: Record<string, unknown> }).budgets;
  it("is written under the budgets of the settings item when a company saves one, and left out when it saves none", async () => {
    const { store, item } = companies();
    const base = defaultCompanySettings();
    await store.putSettings(cid, valid({ ...base, budgets: { ...base.budgets, companyMonthlyUsdMicros: BUDGET_MAX, taskUsdMicros: 50_000_000, [TASK_DEFAULT_FIELD]: 30_000_000 } }), 0, by, "2026-11-15T12:00:00.000Z");
    expect(budgetsOf(item())[TASK_DEFAULT_FIELD]).toBe(30_000_000);
    await store.putSettings(cid, valid({ ...base, budgets: { ...base.budgets, companyMonthlyUsdMicros: BUDGET_MAX } }), 1, by, "2026-11-15T12:01:00.000Z");
    expect(budgetsOf(item())).not.toHaveProperty(TASK_DEFAULT_FIELD);
  });
  it("is whole micro-dollars up to the ceiling, above 0, and not above the hard cap per task", () => {
    const base = defaultCompanySettings();
    const check = (value: unknown, taskUsdMicros: number | null = null) => validateCompanySettings({ ...base, budgets: { ...base.budgets, taskUsdMicros, [TASK_DEFAULT_FIELD]: value } }).ok;
    expect(check(1)).toBe(true);
    expect(check(null)).toBe(true);
    expect(check(BUDGET_MAX)).toBe(true);
    for (const bad of [0, -1, 1.5, BUDGET_MAX + 1, "5", true]) expect(check(bad), String(bad)).toBe(false);
    expect(check(30_000_000, 30_000_000)).toBe(true);
    expect(check(30_000_001, 30_000_000)).toBe(false);
  });
});
