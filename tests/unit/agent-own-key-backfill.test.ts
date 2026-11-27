// The C-1 own-key backfill (DEC 254zzz279, narrowed by DEC 254zzz525), as Cloud runs it (scripts/agent-own-key-backfill.mjs): what it
// plans, writes and never touches in the Companies table. (How the gateway reads the saved choice is Rovara Code's; Cloud's own read of
// a backfilled row is company-store.ts's, tested with the agent-AI routes.)
import { describe, expect, it } from "vitest";
import { Dynamo } from "../../packages/cloud-server/src/gateway-client/dynamo.js";
import { applyAgentOwnKeyBackfill, planAgentOwnKeyBackfill } from "../../packages/cloud-server/src/gateway-client/agent-own-key-backfill.js";
import { DynamoProductKeyTable } from "../../packages/cloud-server/src/gateway-client/dynamo-product-keys.js";
import { ProductKeySealer } from "../../packages/cloud-server/src/gateway-client/product-seal.js";
import { ProductKeyStore } from "../../packages/cloud-server/src/gateway-client/product-keys.js";
import { WireDynamo } from "./gateway-client-wire-dynamo.js";

const iss = "https://code.example.test";
const A = `org_${"a".repeat(20)}`, B = `org_${"b".repeat(20)}`, C = `org_${"c".repeat(20)}`;
const companyTable = "companies", productTable = "product-keys";
const pk = (cid: string) => `CO#${JSON.stringify([iss, cid])}`;
const denied = async (): Promise<never> => { throw new Error("secret access forbidden"); };
async function world() {
  const wire = new WireDynamo([companyTable, productTable], { namespaceTables: true });
  const db = new Dynamo({ region: "us-east-1", credentials: async () => ({ accessKeyId: "TEST", secretAccessKey: "not-real" }), transport: wire.transport });
  const input = { db, companyTable, productTable, issuer: iss, companies: [A, B, C] };
  const connect = async (cid: string, provider = "anthropic", version = 1, connected = true) => {
    const owner = provider === "bedrock" ? "_company" : "_learning";
    const source = { sourceId: provider === "bedrock" ? "src_bedrock" : "src_anthropic", provider, connectedBy: "d".repeat(64), connectedAt: 1, updatedAt: 1, currentVersion: "00000000-0000-4000-8000-000000000001",
      ...(provider === "bedrock" ? { bedrock: { roleArn: "arn:aws:iam::123456789012:role/RovaraBedrockInvoke-customer", region: "us-east-1", models: { "claude-sonnet-4-5": "us.anthropic.claude-sonnet-4-5-20250929-v1:0" }, allowGlobal: false, checks: {}, checkedAt: 1 } } : {}) };
    await db.put(productTable, { pk: pk(cid), sk: `doc#${owner}`, v: version, f_sources: connected ? [source] : [], f_removed: [] });
  };
  const saved = (cid: string) => db.get(companyTable, { pk: `COMPANY#${cid}`, sk: "AGENT_AI" });
  return { db, wire, input, connect, saved };
}

describe("C-1 own-key backfill", () => {
  it("dry-run lists and counts only connected own-key companies without a choice, without writes or secret reads", async () => {
    const w = await world(); await w.connect(A); await w.connect(B, "bedrock");
    w.wire.calls.length = 0;
    const plan = await planAgentOwnKeyBackfill(w.input);
    // DEC 254zzz525: a company with only a Bedrock role (B) is not a candidate: a role is never written as a choice.
    expect(plan.candidates.map(({ companyId, source }) => ({ companyId, source }))).toEqual([{ companyId: A, source: "anthropic_key" }]);
    expect(plan.candidates).toHaveLength(1);
    expect(w.wire.calls.every((call) => call.operation === "GetItem")).toBe(true);
    expect(w.wire.calls.every((call) => call.keys.every((key) => key.sk === "AGENT_AI" || key.sk.startsWith("doc#")))).toBe(true);
    expect(await w.saved(A)).toBeUndefined(); expect(await w.saved(B)).toBeUndefined(); expect(await w.saved(C)).toBeUndefined();
  });

  it("applies only missing choices; a rerun makes zero write attempts and keeps source/version/timestamp intact", async () => {
    const w = await world(); await w.connect(A); await w.connect(B, "bedrock");
    const plan = await planAgentOwnKeyBackfill(w.input);
    expect(await applyAgentOwnKeyBackfill(w.input, plan)).toEqual({ written: 1, conflicted: 0 });
    const before = await w.saved(A);
    expect(before).toMatchObject({ companyId: A, source: "anthropic_key", version: 1, updatedBy: "backfill:DEC254zzz279" });
    expect(await w.saved(B)).toBeUndefined();
    w.wire.calls.length = 0;
    const again = await planAgentOwnKeyBackfill(w.input);
    expect(again.candidates).toEqual([]);
    expect(await applyAgentOwnKeyBackfill(w.input, again)).toEqual({ written: 0, conflicted: 0 });
    expect(w.wire.calls.every((call) => call.operation === "GetItem")).toBe(true);
    expect(await w.saved(A)).toEqual(before);
    expect(await w.saved(C)).toBeUndefined();
  });

  it("never overwrites any existing choice, including an unreadable row", async () => {
    const w = await world(); await w.connect(A); await w.connect(B);
    const rows = [{ pk: `COMPANY#${A}`, sk: "AGENT_AI", companyId: A, source: "rovara", version: 7, fallback: ["bedrock_byo"] }, { pk: `COMPANY#${B}`, sk: "AGENT_AI", companyId: B, source: "unknown" }];
    for (const row of rows) await w.db.put(companyTable, row);
    const plan = await planAgentOwnKeyBackfill(w.input);
    expect(plan.candidates).toEqual([]);
    expect(await applyAgentOwnKeyBackfill(w.input, plan)).toEqual({ written: 0, conflicted: 0 });
    expect(await w.saved(A)).toEqual(rows[0]); expect(await w.saved(B)).toEqual(rows[1]);
  });

  it("a concurrent saved choice wins over the dry-run plan", async () => {
    const w = await world(); await w.connect(A);
    const plan = await planAgentOwnKeyBackfill(w.input);
    const chosen = { pk: `COMPANY#${A}`, sk: "AGENT_AI", companyId: A, source: "rovara", version: 1 };
    await w.db.put(companyTable, chosen);
    expect(await applyAgentOwnKeyBackfill(w.input, plan)).toEqual({ written: 0, conflicted: 1 });
    expect(await w.saved(A)).toEqual(chosen);
  });

  it("a credential removed after preview prevents application", async () => {
    const w = await world(); await w.connect(A, "anthropic");
    const plan = await planAgentOwnKeyBackfill(w.input);
    await w.connect(A, "anthropic", 2, false);
    expect(await applyAgentOwnKeyBackfill(w.input, plan)).toEqual({ written: 0, conflicted: 1 });
    expect(await w.saved(A)).toBeUndefined();
  });

  it("DEC 254zzz525: the backfill never plans over (or rewrites) a bedrock_byo row the old backfill wrote, a person's own choice or a backfilled anthropic_key row, and a new run writes no bedrock_byo", async () => {
    const w = await world();
    const row = (cid: string, source: string, updatedBy: string) => ({ pk: `COMPANY#${cid}`, sk: "AGENT_AI", companyId: cid, source, version: 1, updatedAt: "2026-11-01T00:00:00.000Z", updatedBy });
    const rows = [row(A, "bedrock_byo", "backfill:DEC254zzz279"), row(B, "bedrock_byo", "d".repeat(64)), row(C, "anthropic_key", "backfill:DEC254zzz279")];
    for (const each of rows) await w.db.put(companyTable, each);
    await w.connect(A, "bedrock"); await w.connect(B); await w.connect(C);
    const plan = await planAgentOwnKeyBackfill(w.input);
    expect(plan.candidates).toEqual([]);
    expect(await applyAgentOwnKeyBackfill(w.input, plan)).toEqual({ written: 0, conflicted: 0 });
    expect([await w.saved(A), await w.saved(B), await w.saved(C)]).toEqual(rows);
  });

  it("Anthropic wins when both are connected; removed or another issuer's keys never qualify a company", async () => {
    const w = await world(); await w.connect(A); await w.connect(A, "bedrock"); await w.connect(B, "anthropic", 2, false);
    const connectedMetadata = await w.db.get(productTable, { pk: pk(A), sk: "doc#_learning" });
    if (connectedMetadata === undefined) throw new Error("fixture metadata missing");
    await w.db.put(productTable, { ...connectedMetadata, pk: `CO#${JSON.stringify(["https://other.example.test", C])}` });
    const plan = await planAgentOwnKeyBackfill(w.input);
    expect(plan.candidates.map(({ companyId, source }) => ({ companyId, source }))).toEqual([{ companyId: A, source: "anthropic_key" }]);
    expect(await applyAgentOwnKeyBackfill(w.input, plan)).toEqual({ written: 1, conflicted: 0 });
    expect(await w.saved(A)).toMatchObject({ companyId: A, source: "anthropic_key", version: 1, updatedBy: "backfill:DEC254zzz279" });
    expect(await w.saved(B)).toBeUndefined(); expect(await w.saved(C)).toBeUndefined();
    // C's connected key is another issuer's: this install's store finds no learning account for C (and never asks for a secret).
    const store = new ProductKeyStore({ table: new DynamoProductKeyTable(w.db, productTable), sealer: new ProductKeySealer({ generateDataKey: denied, unwrapDataKey: denied }), fingerprint: denied });
    expect(await store.learningSource(iss, C, "anthropic")).toBeUndefined();
    expect(await store.learningSource(iss, A, "anthropic")).toMatchObject({ provider: "anthropic", sourceId: "src_anthropic" });
  });

  it("unreadable metadata fails the whole preview before any application", async () => {
    const w = await world(); await w.connect(A);
    await w.db.put(productTable, { pk: pk(B), sk: "doc#_learning", v: 1, f_sources: "broken", f_removed: [] });
    await expect(planAgentOwnKeyBackfill(w.input)).rejects.toThrow();
    expect(await w.saved(A)).toBeUndefined();
  });
});
