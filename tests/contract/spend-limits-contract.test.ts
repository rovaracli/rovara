// Lead 3 B1: the per-project and per-person limits (and the gateway-enforced upkeep and answers limits) Cloud's company store writes for the
// model gateway to read. Cloud's own store (DynamoCompanyStore) saves an override as exactly one item under COMPANY#<org> / <prefix><id>; the
// keys, field names, ceiling and id formats below are what the gateway's reader (Rovara Code's company-caps.ts readSpendLimit) reads, so they are
// pinned here as written. Two companies never see each other's limits.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DynamoCompanyStore, SPEND_LIMIT_KINDS, SPEND_LIMIT_MICROS_MAX, SPEND_LIMIT_SCOPES, defaultCompanySettings, spendLimitDef, validateCompanySettings,
} from "../../packages/cloud-server/src/index.js";
import { ANSWERS_DEFAULT_MONTH_MICROS, UPKEEP_DEFAULT_MONTH_MICROS } from "../../packages/cloud-server/src/company-store.js";
import { COMPANY, PERSON, PROJECT } from "../../packages/cloud-server/src/gateway-client/model-gateway-token.js";
import { SPEND_LIMIT_TABLES } from "../../packages/ui/src/api/admin-spend-limits.js";
import { FakeDynamoDb } from "../support/fake-dynamodb.js";

const TABLE = "cloud-companies";
const A = `org_${"a".repeat(20)}`;
const B = `org_${"b".repeat(20)}`;
const P1 = "1".repeat(64);
const at = "2026-11-17T12:00:00.000Z";
const by = "d".repeat(64);
/** The kinds' keys as the gateway reads them (the gateway's deploy.ts GATEWAY_COMPANY_SPEND_LIMITS, partition prefix COMPANY#). */
const WIRE_KINDS = [
  { kind: "project_month", scope: "project", sortPrefix: "SPEND_LIMIT#PROJECT#" },
  { kind: "person_month", scope: "person", sortPrefix: "SPEND_LIMIT#PERSON#" },
  { kind: "upkeep_month", scope: "project", sortPrefix: "SPEND_LIMIT#UPKEEP#" },
  { kind: "answers_month", scope: "company", sortPrefix: "SPEND_LIMIT#ANSWERS#" },
];
/** The backend's ceiling for one limit, $1,000,000 in micro-dollars (the gateway's deploy.ts GATEWAY_COMPANY_BUDGET_MAX). */
const BUDGET_MAX = 1_000_000_000_000;

function companies() {
  const fake = new FakeDynamoDb();
  const store = new DynamoCompanyStore(fake as never, TABLE);
  const settings = async (companyId: string) => {
    const read = validateCompanySettings({ ...defaultCompanySettings(), budgets: { companyMonthlyUsdMicros: 500_000_000, memberMonthlyUsdMicros: 50_000_000, projectMonthlyUsdMicros: 100_000_000, taskUsdMicros: 2_000_000 } });
    if (!read.ok) throw new Error(read.problem);
    await store.putSettings(companyId, read.settings, 0, by, at);
  };
  return { fake, store, settings };
}

describe("the limits' ids and ceiling", () => {
  it("names the backend's ceiling, and the token's id format for each scope", () => {
    expect(SPEND_LIMIT_MICROS_MAX).toBe(BUDGET_MAX);
    expect(SPEND_LIMIT_SCOPES.project.id.source).toBe(PROJECT.source);
    expect(SPEND_LIMIT_SCOPES.person.id.source).toBe(PERSON.source);
    expect(`^${SPEND_LIMIT_SCOPES.project.idSource}$`).toBe(PROJECT.source);
    expect(`^${SPEND_LIMIT_SCOPES.person.idSource}$`).toBe(PERSON.source);
    expect(SPEND_LIMIT_SCOPES.company.id.source).toBe(COMPANY.source);
    expect(`^${SPEND_LIMIT_SCOPES.company.idSource}$`).toBe(COMPANY.source);
  });

  it("the gateway-enforced kinds allow $25 (upkeep) and $20 (answers) without an override (the gateway's upkeep-cap.ts and answers-route.ts defaults)", () => {
    expect(UPKEEP_DEFAULT_MONTH_MICROS).toBe(25_000_000);
    expect(ANSWERS_DEFAULT_MONTH_MICROS).toBe(20_000_000);
    expect(spendLimitDef("upkeep_month").defaultOf(defaultCompanySettings().budgets)).toBe(25_000_000);
    expect(spendLimitDef("answers_month").defaultOf(defaultCompanySettings().budgets)).toBe(20_000_000);
  });

  it("writes each company's own overrides; a change or a removal is the next item read (two companies)", async () => {
    const { fake, store, settings } = companies();
    await settings(A); await settings(B);
    const project = (company: string) => fake.get(`COMPANY#${company}`, "SPEND_LIMIT#PROJECT#web");
    await store.putSpendLimit({ companyId: A, kind: "project_month", id: "web", monthlyUsdMicros: 7_000_000, updatedAt: at, updatedBy: by }, { override: undefined, settingsVersion: 1 });
    await store.putSpendLimit({ companyId: A, kind: "person_month", id: P1, monthlyUsdMicros: 3_000_000, updatedAt: at, updatedBy: by }, { override: undefined, settingsVersion: 1 });
    expect(project(A)).toEqual({ pk: `COMPANY#${A}`, sk: "SPEND_LIMIT#PROJECT#web", companyId: A, kind: "project_month", id: "web", monthlyUsdMicros: 7_000_000, version: 1, updatedAt: at, updatedBy: by });
    expect(fake.get(`COMPANY#${A}`, `SPEND_LIMIT#PERSON#${P1}`)).toMatchObject({ companyId: A, kind: "person_month", id: P1, monthlyUsdMicros: 3_000_000, version: 1 });
    // Company B, same project name and same person: nothing of A's.
    expect(project(B)).toBeUndefined();
    expect(fake.get(`COMPANY#${B}`, `SPEND_LIMIT#PERSON#${P1}`)).toBeUndefined();
    await store.putSpendLimit({ companyId: B, kind: "project_month", id: "web", monthlyUsdMicros: 9_000_000, updatedAt: at, updatedBy: by }, { override: undefined, settingsVersion: 1 });
    expect([project(A)?.monthlyUsdMicros, project(B)?.monthlyUsdMicros]).toEqual([7_000_000, 9_000_000]);
    // Lower, then remove: the item follows.
    await store.putSpendLimit({ companyId: A, kind: "project_month", id: "web", monthlyUsdMicros: 1_000_000, updatedAt: at, updatedBy: by }, { override: { version: 1, monthlyUsdMicros: 7_000_000 }, settingsVersion: 1 });
    expect(project(A)).toMatchObject({ monthlyUsdMicros: 1_000_000, version: 2 });
    await store.removeSpendLimit(A, "project_month", "web", { override: { version: 2, monthlyUsdMicros: 1_000_000 }, settingsVersion: 1 });
    expect(project(A)).toBeUndefined();
    expect(project(B)).toMatchObject({ monthlyUsdMicros: 9_000_000 });
  });

  it("an item another company's key holds (attribute names the other company) is an outage in Cloud; the company's other items still read", async () => {
    const { fake, store, settings } = companies();
    await settings(A);
    fake.set({ pk: `COMPANY#${A}`, sk: "SPEND_LIMIT#PROJECT#web", companyId: B, kind: "project_month", id: "web", monthlyUsdMicros: 1, version: 1, updatedAt: at, updatedBy: by });
    await expect(store.spendLimit(A, "project_month", "web")).rejects.toThrow();
    expect(await store.spendLimit(A, "project_month", "api")).toBeUndefined();
  });
});

// ---- Every kind in the tables: a new kind is an entry in each table, and these walk them all ----
const EXAMPLE_ID = { project: "web", person: "1".repeat(64) } as const;
/** The id a kind's item has for a company: a company-wide kind (scope company) is about the company itself, so its id is the company's own. */
const idOf = (scope: keyof typeof EXAMPLE_ID | "company", company: string): string => (scope === "company" ? company : EXAMPLE_ID[scope]);
const DEFS = SPEND_LIMIT_KINDS.map((def) => def);

describe("the tables of limit kinds", () => {
  it("list the kinds, scopes and key prefixes the gateway reads; no prefix begins another; names, list members and paths are unique", () => {
    expect(DEFS.map(({ kind, scope, sortPrefix }) => ({ kind, scope, sortPrefix }))).toEqual(WIRE_KINDS);
    const prefixes = DEFS.map((def) => def.sortPrefix);
    for (const one of prefixes) for (const other of prefixes) if (one !== other) expect(one.startsWith(other), `${other} begins ${one}`).toBe(false);
    for (const field of ["kind", "listKey", "segment", "sortPrefix"] as const) expect(new Set(DEFS.map((def) => def[field])).size, field).toBe(DEFS.length);
    for (const def of DEFS) {
      expect(def.sortPrefix).toMatch(/^SPEND_LIMIT#[A-Z_]+#$/u);
      expect(def.max).toBeGreaterThan(0);
      expect(def.kind).toMatch(/^[a-z][a-z_]{0,40}$/u);
    }
  });

  it("have their how-to-add doc committed (a file CI sees), naming Cloud's tables", () => {
    expect(existsSync("docs/spend-limits.md")).toBe(true);
    const doc = readFileSync("docs/spend-limits.md", "utf8");
    expect(doc).toContain("Adding a kind");
    for (const table of ["SPEND_LIMIT_KINDS", "SPEND_LIMIT_TABLES"]) expect(doc, table).toContain(table);
    expect(readFileSync(".gitignore", "utf8")).toContain("!docs/spend-limits.md");
  });

  it("are drawn by the page's table: one entry for each kind, with the same list member, path segment and scope", () => {
    expect(SPEND_LIMIT_TABLES.map(({ listKey, segment, scope }) => ({ listKey, segment, scope }))).toEqual(DEFS.map(({ listKey, segment, scope }) => ({ listKey, segment, scope })));
  });

  for (const def of DEFS) {
    describe(`kind ${def.kind}`, () => {
      const id = idOf(def.scope, A);
      const item = (company: string, more: Record<string, unknown> = {}) => ({ pk: `COMPANY#${company}`, sk: `${def.sortPrefix}${idOf(def.scope, company)}`, companyId: company, kind: def.kind, id: idOf(def.scope, company), monthlyUsdMicros: 4_000_000, version: 1, updatedAt: at, updatedBy: by, ...more });

      it("is written under COMPANY#<org> / <prefix><id> as exactly the item the gateway reads, per company", async () => {
        const { fake, store } = companies();
        const read = (company: string) => fake.get(`COMPANY#${company}`, `${def.sortPrefix}${idOf(def.scope, company)}`);
        expect(read(A)).toBeUndefined();
        await store.putSpendLimit({ companyId: A, kind: def.kind, id, monthlyUsdMicros: 4_000_000, updatedAt: at, updatedBy: by }, { override: undefined, settingsVersion: 0 });
        expect(read(A)).toEqual(item(A));
        // Company B has the same id and none of A's limit.
        expect(read(B)).toBeUndefined();
        await store.putSpendLimit({ companyId: B, kind: def.kind, id: idOf(def.scope, B), monthlyUsdMicros: 9, updatedAt: at, updatedBy: by }, { override: undefined, settingsVersion: 0 });
        expect([read(A), read(B)]).toEqual([item(A), item(B, { monthlyUsdMicros: 9 })]);
        expect((await store.spendLimits(A)).limits[def.kind].map((l) => [l.companyId, l.monthlyUsdMicros])).toEqual([[A, 4_000_000]]);
        // Other kinds' lists are untouched by this kind's item.
        for (const other of DEFS.filter((d) => d.kind !== def.kind)) expect((await store.spendLimits(A)).limits[other.kind]).toEqual([]);
        await store.removeSpendLimit(A, def.kind, id, { override: { version: 1, monthlyUsdMicros: 4_000_000 }, settingsVersion: 0 });
        expect(read(A)).toBeUndefined();
        expect(read(B)).toEqual(item(B, { monthlyUsdMicros: 9 }));
      });

      it("fails closed in Cloud (throws) on an item that does not read as exactly this company's, kind's and id's", async () => {
        const otherKind = DEFS.find((d) => d.kind !== def.kind)?.kind ?? "another_kind";
        const damages: Array<[string, Record<string, unknown>]> = [
          ["another company's attribute", { companyId: B }], ["another kind", { kind: otherKind }], ["no kind", { kind: undefined }], ["another id", { id: def.scope === "company" ? B : id === "web" ? "api" : "2".repeat(64) }],
          ["no id", { id: undefined }], ["a negative amount", { monthlyUsdMicros: -1 }], ["a fraction", { monthlyUsdMicros: 1.5 }], ["a text amount", { monthlyUsdMicros: "5" }], ["no amount", { monthlyUsdMicros: undefined }],
          ["an amount past the ceiling", { monthlyUsdMicros: BUDGET_MAX + 1 }], ["no version", { version: undefined }], ["version 0", { version: 0 }],
          // The author and time Cloud writes are required (the gateway's reader requires them too).
          ["no author", { updatedBy: undefined }], ["no time", { updatedAt: undefined }], ["a numeric author", { updatedBy: 7 }],
        ];
        for (const [label, change] of damages) {
          const { fake, store } = companies();
          const row: Record<string, unknown> = { ...item(A), ...change };
          for (const key of Object.keys(row)) if (row[key] === undefined) delete row[key];
          fake.set(row);
          await expect(store.spendLimit(A, def.kind, id), label).rejects.toThrow();
          await expect(store.spendLimits(A), label).rejects.toThrow();
        }
      });
    });
  }
});
