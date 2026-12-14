// AI-ALLOWANCE 1214: a new company's ONE-TIME Rovara AI allowance on Cloud. The gateway (Rovara Code) enforces it; Cloud stores it, reports it, and lets only Rovara's operator change it.
//   - the read route's figures and its warn (80%) / used-up arithmetic; a member gets no figures (Z117);
//   - NO app route writes the allowance: an owner's or admin's settings save cannot carry it, and every other method on its address is refused; the stored item is unchanged;
//   - the operator tool writes the item and its audit record in ONE transaction, conditional on the version read, and refuses any input that is not an operator's;
//   - the Dynamo store's create-if-absent and its reads, the meter read of the allowance row.
import { describe, expect, it, vi } from "vitest";
import type { GetCommand, TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import {
  CodeClient, DynamoCompanyStore, LocalCloudAuditStore, LocalCompanyStore, LocalSessionStore, LocalWorkSessionStore, defaultCompanySettings, rovaraAiAllowanceDefault, type CloudRequest,
} from "../../packages/cloud-server/src/index.js";
import { allowanceState } from "../../packages/cloud-server/src/ai-allowance-routes.js";
import { readCompanyAllowance, writeCompanyAllowance } from "../../packages/cloud-server/src/rovara-ai-allowance-operator.js";
import { DynamoGatewayMeterReader, allowanceRowSort, meterPartition } from "../../packages/cloud-server/src/gateway-meter-read.js";
import { DynamoCloudAuditStore } from "../../packages/cloud-server/src/dynamo-stores.js";
import { buildAuditRecord } from "../../packages/cloud-server/src/audit-log.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { FakeDynamoDb } from "../support/fake-dynamodb.js";

const ORIGIN = "https://cloud.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa";
const B = "org_bbbbbbbbbbbbbbbbbbbb";
const ROLES = { oz: "owner", ada: "admin", cal: "member" } as const;
const ID = (who: keyof typeof ROLES) => (who === "oz" ? "7" : who === "ada" ? "a" : "c").repeat(64);
const OPERATOR = "arn:aws:iam::123456789012:user/operator";
const allowanceItem = (amount = 50_000_000, version = 1) => ({ companyId: A, allowanceUsdMicros: amount, version, updatedAt: "2026-12-14T00:00:00.000Z", updatedBy: "system:new-company-default" });

function world(options: { meter?: boolean } = {}) {
  const clock = Date.parse("2026-12-14T12:00:00.000Z");
  const tokens = new Map<string, keyof typeof ROLES>();
  const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const who = tokens.get(((init?.headers as Record<string, string> | undefined)?.authorization ?? "").replace(/^Bearer /u, ""));
    if (who === undefined) return respond(401, { error: { code: "AUTH_REQUIRED" } });
    if (url.pathname === "/v1/dev/access") return respond(200, { developerId: ID(who), displayName: who, administrator: false, projects: [], notices: [], companyId: A, companyRole: ROLES[who] });
    return respond(404, {});
  }) as typeof fetch;
  const sessions = new LocalSessionStore(undefined, { now: () => clock, environment: {} });
  const client = new CodeClient({ baseUrl: "https://code.example.test", clientId: "rovara-cloud", clientSecret: "secret", redirectUri: `${ORIGIN}/callback`, scopes: "", fetch: fetchImpl });
  const store = new LocalCompanyStore();
  const spent = { micros: 0 };
  const handler = createCloudHandler({
    client, store: sessions, org: { orgId: "rovara", name: "Rovara", plan: "cloud" }, callbackPath: "/callback", secureCookies: false, work: new LocalWorkSessionStore(), origin: ORIGIN,
    company: { store, log: () => undefined, ...(options.meter === false ? {} : { allowanceSpend: { rovaraAllowanceSpent: async () => spent.micros } }) },
    now: () => new Date(clock), log: () => undefined, audit: new LocalCloudAuditStore(undefined, {}),
  });
  let n = 0;
  const signIn = async (who: keyof typeof ROLES) => {
    n += 1;
    const nowS = Math.floor(clock / 1000), enc = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
    const token = `${enc({ alg: "RS256", typ: "JWT" })}.${enc({ sub: ID(who), iat: nowS, exp: nowS + 3600, jti: String(n) })}.c2ln`;
    tokens.set(token, who);
    const cookie = `cookie-${String(n)}`;
    await sessions.create(cookie, { accessToken: token, access: { developerId: ID(who), displayName: who, administrator: false, projects: [], notices: [] }, csrf: `csrf-${cookie}`, signedInAt: new Date(clock).toISOString() });
    return { cookie };
  };
  const call = async (as: { cookie: string }, method: string, path: string, body?: unknown) => {
    const request: CloudRequest = { method, path: `/v1/web${path}`, query: new URLSearchParams(), headers: { cookie: `rovara_cloud_session=${as.cookie}`, "x-rovara-csrf": `csrf-${as.cookie}`, "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) };
    const answer = await handler(request);
    return { status: answer!.status, body: JSON.parse(answer!.body) as Record<string, unknown> };
  };
  return { call, signIn, store, spent };
}

describe("the allowance read", () => {
  it("says none for a company with no allowance (every company made before it)", async () => {
    const w = world();
    expect((await w.call(await w.signIn("ada"), "GET", "/org/ai-allowance")).body).toEqual({ state: "none" });
  });

  it("gives an owner or admin the figures, with warn at 80% and used up at 100%", async () => {
    const w = world();
    w.store.setRovaraAiAllowanceItem(A, allowanceItem());
    const ada = await w.signIn("ada"), oz = await w.signIn("oz");
    w.spent.micros = 39_990_000;
    expect((await w.call(ada, "GET", "/org/ai-allowance")).body).toEqual({ state: "set", warn: false, usedUp: false, allowanceUsdMicros: 50_000_000, spentMicros: 39_990_000 });
    w.spent.micros = 40_000_000;
    expect((await w.call(oz, "GET", "/org/ai-allowance")).body).toMatchObject({ state: "set", warn: true, usedUp: false });
    w.spent.micros = 50_000_000;
    expect((await w.call(ada, "GET", "/org/ai-allowance")).body).toMatchObject({ warn: true, usedUp: true, spentMicros: 50_000_000 });
  });

  it("gives a member only warn and used up, never the company's figures", async () => {
    const w = world();
    w.store.setRovaraAiAllowanceItem(A, allowanceItem());
    w.spent.micros = 45_000_000;
    expect((await w.call(await w.signIn("cal"), "GET", "/org/ai-allowance")).body).toEqual({ state: "set", warn: true, usedUp: false });
  });

  it("once the agents run on the company's own AI it says which (also to a member: a name, no figure), and nothing about it under 80%", async () => {
    const w = world();
    w.store.setRovaraAiAllowanceItem(A, allowanceItem());
    await w.store.putAgentAi({ companyId: A, source: "openai_key", updatedAt: "2026-12-14T00:00:00.000Z", updatedBy: ID("ada") }, 0);
    w.spent.micros = 50_000_000;
    expect((await w.call(await w.signIn("ada"), "GET", "/org/ai-allowance")).body).toMatchObject({ usedUp: true, agentsUse: "OpenAI" });
    expect((await w.call(await w.signIn("cal"), "GET", "/org/ai-allowance")).body).toEqual({ state: "set", warn: true, usedUp: true, agentsUse: "OpenAI" });
    w.spent.micros = 1_000_000;
    expect((await w.call(await w.signIn("ada"), "GET", "/org/ai-allowance")).body).not.toHaveProperty("agentsUse");
    // A saved choice of Rovara's AI: no name; the paused words stay.
    await w.store.putAgentAi({ companyId: A, source: "rovara", updatedAt: "2026-12-14T00:00:00.000Z", updatedBy: ID("ada") }, 1);
    w.spent.micros = 50_000_000;
    expect((await w.call(await w.signIn("ada"), "GET", "/org/ai-allowance")).body).not.toHaveProperty("agentsUse");
  });

  it("with no meter, says the amount and never a guessed spend; a stored item that does not read is an outage", async () => {
    const w = world({ meter: false });
    w.store.setRovaraAiAllowanceItem(A, allowanceItem());
    expect((await w.call(await w.signIn("ada"), "GET", "/org/ai-allowance")).body).toEqual({ state: "set", warn: false, usedUp: false, allowanceUsdMicros: 50_000_000 });
    w.store.setRovaraAiAllowanceItem(A, { ...allowanceItem(), companyId: B });
    expect((await w.call(await w.signIn("ada"), "GET", "/org/ai-allowance")).status).toBe(503);
  });

  it("the arithmetic: an allowance of 0 is used up from the start", () => {
    expect(allowanceState(0, 0)).toEqual({ warn: true, usedUp: true });
    expect(allowanceState(100, 79)).toEqual({ warn: false, usedUp: false });
    expect(allowanceState(100, 80)).toEqual({ warn: true, usedUp: false });
  });
});

describe("a company's own owner or admin cannot raise it", () => {
  it("no method on the allowance's address writes it, and a settings save that carries it is refused; the item is unchanged", async () => {
    const w = world();
    w.store.setRovaraAiAllowanceItem(A, allowanceItem());
    for (const who of ["oz", "ada"] as const) {
      const as = await w.signIn(who);
      for (const method of ["PUT", "POST", "PATCH", "DELETE"]) {
        const answer = await w.call(as, method, "/org/ai-allowance", { allowanceUsdMicros: 1_000_000_000 });
        expect([404, 405, 501], `${who} ${method}`).toContain(answer.status);
      }
      // The settings document has no allowance field: a save that adds one does not read.
      const current = (await w.call(as, "GET", "/org/settings")).body as { version: number; settings: Record<string, unknown> };
      const base = defaultCompanySettings();
      for (const settings of [{ ...base, rovaraAiAllowanceUsdMicros: 1_000_000_000 }, { ...base, budgets: { ...base.budgets, companyMonthlyUsdMicros: 500_000_000, rovaraAiAllowanceUsdMicros: 1_000_000_000 } }]) {
        const saved = await w.call(as, "PUT", "/org/settings", { expectedVersion: current.version, settings });
        expect(saved.status, who).toBe(400);
      }
    }
    expect(await w.store.rovaraAiAllowance(A)).toMatchObject({ allowanceUsdMicros: 50_000_000, version: 1 });
  });
});

describe("the operator tool", () => {
  const tables = { companies: "companies", audit: "state" };
  const at = new Date("2026-12-14T13:00:00.000Z");

  it("writes the item and its audit record in ONE transaction, conditional on the version read", async () => {
    const send = vi.fn().mockResolvedValue({});
    expect(await writeCompanyAllowance({ send }, tables, { companyId: A, allowanceUsdMicros: 100_000_000, operatorArn: OPERATOR, expectedVersion: 1 }, () => at)).toBe(2);
    expect(send).toHaveBeenCalledTimes(1);
    const writes = (send.mock.calls[0]![0] as TransactWriteCommand).input.TransactItems!;
    expect(writes).toHaveLength(3);
    expect(writes[0]!.Put).toMatchObject({ TableName: "companies", Item: { pk: `COMPANY#${A}`, sk: "ROVARA_AI_ALLOWANCE", companyId: A, allowanceUsdMicros: 100_000_000, version: 2, updatedBy: OPERATOR }, ConditionExpression: "#version = :version", ExpressionAttributeValues: { ":version": 1 } });
    expect(writes[1]!.Put).toMatchObject({ TableName: "state", Item: { pk: `AUDIT#${A}#2026-12`, record: { companyId: A, action: "company.rovara_ai_allowance.changed", actor: { developerId: "operator", name: OPERATOR, type: "operator" } } } });
    expect(writes[2]!.Put?.Item?.["pk"]).toMatch(new RegExp(`^AUDITID#${A}#aud_`, "u"));
  });

  it("applies and audits against a real table: a company that had none gets one; a second change needs the version it read", async () => {
    const db = new FakeDynamoDb();
    expect(await readCompanyAllowance(db, tables, A)).toBeUndefined();
    await writeCompanyAllowance(db, tables, { companyId: A, allowanceUsdMicros: 75_000_000, operatorArn: OPERATOR, expectedVersion: 0 }, () => at);
    expect(await readCompanyAllowance(db, tables, A)).toMatchObject({ allowanceUsdMicros: 75_000_000, version: 1 });
    await expect(writeCompanyAllowance(db, tables, { companyId: A, allowanceUsdMicros: 1, operatorArn: OPERATOR, expectedVersion: 0 }, () => at)).rejects.toThrow();
    expect(await readCompanyAllowance(db, tables, A)).toMatchObject({ allowanceUsdMicros: 75_000_000, version: 1 });
    const rows = (await new DynamoCloudAuditStore(db, "state", () => at.getTime() + 1000).read(A, { max: 10 })).rows;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ action: "company.rovara_ai_allowance.changed", actor: { type: "operator", developerId: "operator" } });
    // The store the app reads sees the operator's amount.
    expect(await new DynamoCompanyStore(db, "companies").rovaraAiAllowance(A)).toMatchObject({ allowanceUsdMicros: 75_000_000 });
  });

  it.each([
    { companyId: "org_short", allowanceUsdMicros: 1, operatorArn: OPERATOR, expectedVersion: 0 },
    { companyId: A, allowanceUsdMicros: -1, operatorArn: OPERATOR, expectedVersion: 0 },
    { companyId: A, allowanceUsdMicros: 2_000_000_000_000, operatorArn: OPERATOR, expectedVersion: 0 },
    { companyId: A, allowanceUsdMicros: 1, operatorArn: "operator", expectedVersion: 0 },
    { companyId: A, allowanceUsdMicros: 1, operatorArn: "arn:aws:iam::123456789012:root", expectedVersion: 0 },
    { companyId: A, allowanceUsdMicros: 1, operatorArn: OPERATOR, expectedVersion: -1 },
  ])("refuses input that is not an operator's change before touching storage (%j)", async input => {
    const send = vi.fn();
    await expect(writeCompanyAllowance({ send }, tables, input, () => at)).rejects.toThrow("operator setting refused");
    expect(send).not.toHaveBeenCalled();
  });

  it("no unaudited fallback: a failed transaction writes nothing", async () => {
    const send = vi.fn().mockRejectedValue(new Error("audit unavailable"));
    await expect(writeCompanyAllowance({ send }, tables, { companyId: A, allowanceUsdMicros: 1, operatorArn: OPERATOR, expectedVersion: 2 }, () => at)).rejects.toThrow("audit unavailable");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("the audit action is the operator's alone: a person cannot record it, and an operator cannot record any other company action", () => {
    expect(() => buildAuditRecord({ companyId: A, actor: { developerId: ID("oz"), name: "oz" }, action: "company.rovara_ai_allowance.changed" }, at)).toThrow();
    expect(() => buildAuditRecord({ companyId: A, actor: { developerId: "operator", name: OPERATOR, type: "operator" }, action: "company.budget.changed" }, at)).toThrow();
    expect(buildAuditRecord({ companyId: A, actor: { developerId: "operator", name: OPERATOR, type: "operator" }, action: "company.rovara_ai_allowance.changed" }, at).action).toBe("company.rovara_ai_allowance.changed");
  });
});

describe("the stores and the meter read", () => {
  it("Dynamo: create-if-absent never replaces an amount; an item of another company is an outage", async () => {
    const db = new FakeDynamoDb(), store = new DynamoCompanyStore(db, "companies");
    expect(await store.rovaraAiAllowance(A)).toBeUndefined();
    expect(await store.createRovaraAiAllowance({ companyId: A, allowanceUsdMicros: 50_000_000, updatedAt: "2026-12-14T00:00:00.000Z", updatedBy: "system:new-company-default" })).toBe(true);
    expect(await store.createRovaraAiAllowance({ companyId: A, allowanceUsdMicros: 1, updatedAt: "2026-12-14T00:00:00.000Z", updatedBy: "system:new-company-default" })).toBe(false);
    expect(await store.rovaraAiAllowance(A)).toMatchObject({ allowanceUsdMicros: 50_000_000, version: 1 });
    const local = new LocalCompanyStore();
    local.setRovaraAiAllowanceItem(A, { ...allowanceItem(), version: 0 });
    await expect(local.rovaraAiAllowance(A)).rejects.toThrow();
  });

  it("the install default: $50 unless set, `off` for none, anything else refused", () => {
    expect(rovaraAiAllowanceDefault(undefined)).toBe(50_000_000);
    expect(rovaraAiAllowanceDefault("120")).toBe(120_000_000);
    expect(rovaraAiAllowanceDefault("off")).toBeUndefined();
    for (const bad of ["-1", "1.5", "50usd", "2000000"]) expect(() => rovaraAiAllowanceDefault(bad)).toThrow();
  });

  it("the meter read: one exact key, settled spend, an absent row is nothing used, a foreign row throws", async () => {
    const issuer = "https://code.example.test/v1/auth";
    const send = vi.fn().mockResolvedValueOnce({}).mockResolvedValueOnce({ Item: { pk: meterPartition(issuer, A), sk: allowanceRowSort, item: "allowance", company: A, spentMicros: 41_000_000, reservedMicros: 2_000_000, committed: 43_000_000, overrun: false } })
      .mockResolvedValueOnce({ Item: { pk: meterPartition(issuer, A), sk: allowanceRowSort, item: "allowance", company: B, spentMicros: 1, reservedMicros: 0, committed: 1 } });
    const reader = new DynamoGatewayMeterReader({ send }, "meter", issuer);
    expect(await reader.rovaraAllowanceSpent(A)).toBe(0);
    expect(await reader.rovaraAllowanceSpent(A)).toBe(41_000_000);
    await expect(reader.rovaraAllowanceSpent(A)).rejects.toThrow();
    expect((send.mock.calls[0]![0] as GetCommand).input).toEqual({ TableName: "meter", Key: { pk: meterPartition(issuer, A), sk: 'ROW#["allowance","rovara_ai"]' }, ConsistentRead: true });
  });
});
