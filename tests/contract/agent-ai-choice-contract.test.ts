// DEC 240: the agent AI choice Cloud's company backend writes for the model gateway to read. Cloud's own store (DynamoCompanyStore) saves
// a company's choice as one item, COMPANY#<org> / AGENT_AI, with the source in `source`. The key, the field and the source names are what
// the gateway's reader (Rovara Code's agent-ai.ts CompanyAgentAiSource) reads, so they are pinned here as written. Two companies never see
// each other's choice.
import { describe, expect, it } from "vitest";
import { AGENT_AI_SOURCES, DynamoCompanyStore } from "../../packages/cloud-server/src/index.js";
import { FakeDynamoDb } from "../support/fake-dynamodb.js";

const TABLE = "cloud-companies";
const A = `org_${"a".repeat(20)}`;
const B = `org_${"b".repeat(20)}`;
const at = "2026-11-15T12:00:00.000Z";
// What the gateway reads: deploy.ts GATEWAY_COMPANY_AGENT_AI's key, agent-ai.ts AGENT_AI_SOURCES' names.
const KEY = (company: string) => ({ pk: `COMPANY#${company}`, sk: "AGENT_AI" });
const SOURCES = ["rovara", "anthropic_key", "bedrock_byo", "openai_key", "openrouter_key", "custom_endpoint"];

function companies() {
  const fake = new FakeDynamoDb();
  const store = new DynamoCompanyStore(fake as never, TABLE);
  return { fake, store, item: (company: string) => fake.get(KEY(company)) };
}

describe("the agent AI choice Cloud's company store writes", () => {
  it("names the sources the gateway reads", () => {
    expect([...AGENT_AI_SOURCES]).toEqual(SOURCES);
  });

  it("writes each company's own saved choice as exactly one item; a change is the next item read (two companies)", async () => {
    const { store, item } = companies();
    expect(item(A)).toBeUndefined();
    await store.putAgentAi({ companyId: A, source: "rovara", updatedAt: at, updatedBy: "d".repeat(64) }, 0);
    expect(item(A)).toEqual({ ...KEY(A), companyId: A, source: "rovara", version: 1, updatedAt: at, updatedBy: "d".repeat(64) });
    expect(item(B)).toBeUndefined();
    await store.putAgentAi({ companyId: B, source: "anthropic_key", updatedAt: at, updatedBy: "e".repeat(64) }, 0);
    await store.putAgentAi({ companyId: A, source: "anthropic_key", updatedAt: at, updatedBy: "d".repeat(64) }, 1);
    expect(item(A)).toMatchObject({ companyId: A, source: "anthropic_key", version: 2 });
    expect(item(B)).toMatchObject({ companyId: B, source: "anthropic_key", version: 1 });
    expect(await store.agentAi(A)).toMatchObject({ companyId: A, source: "anthropic_key", version: 2 });
    // A stale write is refused, leaving the saved choice as it was.
    await expect(store.putAgentAi({ companyId: A, source: "rovara", updatedAt: at, updatedBy: "d".repeat(64) }, 1)).rejects.toThrow();
    expect(item(A)).toMatchObject({ source: "anthropic_key", version: 2 });
  });

  it("a row that names another company, or an unknown source, fails closed in Cloud (unavailable, never \"none saved\")", async () => {
    const { fake, store } = companies();
    fake.set({ ...KEY(A), companyId: B, source: "rovara", version: 1, updatedAt: at, updatedBy: "d".repeat(64) });
    await expect(store.agentAi(A)).rejects.toThrow();
    fake.set({ ...KEY(B), companyId: B, source: "openai", version: 1, updatedAt: at, updatedBy: "e".repeat(64) });
    await expect(store.agentAi(B)).rejects.toThrow();
  });
});
