// DEC 254t (a), row A2 in Cloud: "AI for your agents" offers the company's own OpenAI and OpenRouter keys only where the install switched
// the kind on, and only once that provider's key is connected. The OpenAI key is the company's existing sealed OpenAI account; the
// OpenRouter key joins the same write-only learning document (company admins, audited, never answered), is connectable
// only where its kind is on, and never makes lessons usable. The sealed key these routes save opens to exactly the key sent. Two companies never meet.
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { LEARNING_OWNER } from "@preplabsai/rovara-gateway-client/product-keys";
import { learningKeyOf } from "./gateway-client-fixture.js";
import { A, B, ISS, world, write } from "./product-ai-world.js";

const AGENT = "/org/agent-ai";
const KEYS = "/org/learning-ai";
const openaiKey = () => ["sk", "proj", randomBytes(16).toString("hex")].join("-");
const routerKey = () => ["sk", "or", "v1", randomBytes(24).toString("hex")].join("-");
const both = new Set(["openai", "openrouter"]);

describe("own OpenAI / OpenRouter keys for agents (Cloud)", () => {
  it("listed only where the kind is switched on; choosable only once its key is connected; saved and audited", async () => {
    const w = world({ company: true, aiSourceKinds: both });
    const ada = await w.signIn("ada", 30);
    const before = await w.call(ada, "GET", AGENT);
    expect(before.body).toMatchObject({
      choices: [{ source: "rovara", available: true }, { source: "anthropic_key", available: true }, { source: "bedrock_byo", available: false }, { source: "openai_key", available: false }, { source: "openrouter_key", available: false }],
      openaiKeyConnected: false, openrouterKeyConnected: false,
    });
    const early = await w.call(ada, "PUT", AGENT, { expectedVersion: 0, source: "openai_key" });
    expect(early.status).toBe(400);
    expect(early.body.error?.message).toBe("Connect that provider's key first (Settings, AI keys), then choose it here.");
    const key = openaiKey();
    const connect = await w.call(ada, "PUT", `${KEYS}/key`, write(0, { provider: "openai", key }));
    expect(connect.status).toBe(200);
    // AI-ALLOWANCE 1214: connecting it with no other own choice made it the agents' AI (version 1, audited).
    expect(connect.body).toMatchObject({ agentAiAdopted: { source: "openai_key" } });
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "openai_key", version: 1 });
    // It is choosable now: an explicit save at the current version is saved and audited too.
    const saved = await w.call(ada, "PUT", AGENT, { expectedVersion: 1, source: "openai_key" });
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({ source: "openai_key", version: 2, openaiKeyConnected: true });
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "openai_key", version: 2 });
    expect((await w.audit.read(A, { max: 50 })).rows.filter((r) => r.action === "agent_ai.source.changed").map((r) => r.subject)).toEqual(["agent_ai:openai_key", "agent_ai:openai_key"]);
    expect(saved.raw).not.toContain(key);
    expect(connect.raw).not.toContain(key);
  });

  it("the served default leaves own-source eligibility unchanged when kinds are off", async () => {
    const today = world({ company: true });
    const on = world({ company: true, aiSourceKinds: new Set(["anthropic", "bedrock"]) });
    for (const w of [today, on]) {
      const ada = await w.signIn("ada", 30);
      const read = await w.call(ada, "GET", AGENT);
      expect(read.body).toEqual({ source: null, version: 0, effectiveSource: "rovara", sourceIsDefault: true, canChange: true, anthropicKeyConnected: false, bedrockConnected: null, choices: [{ source: "rovara", available: true }, { source: "anthropic_key", available: true }, { source: "bedrock_byo", available: false }] });
      await w.call(ada, "PUT", `${KEYS}/key`, write(0, { provider: "openai", key: openaiKey() }));
      for (const source of ["openai_key", "openrouter_key"]) {
        const refused = await w.call(ada, "PUT", AGENT, { expectedVersion: 0, source });
        expect(refused.status).toBe(400);
        expect(refused.body.error?.message).toBe("This AI source isn't switched on for this Cloud yet.");
      }
      expect(await w.companies.agentAi(A)).toBeUndefined();
    }
  });

  it("an OpenRouter credential connects only with its kind enabled; choosing it still requires agent eligibility, and it stays write-only and audited", async () => {
    const off = world({ company: true });
    const adaOff = await off.signIn("ada", 30);
    expect((await off.call(adaOff, "GET", KEYS)).body.accounts).not.toHaveProperty("openrouter");
    const refused = await off.call(adaOff, "PUT", `${KEYS}/key`, write(0, { provider: "openrouter", key: routerKey() }));
    expect(refused.status).toBe(400);
    expect((await off.call(adaOff, "PUT", AGENT, { expectedVersion: 0, source: "openrouter_key" })).status).toBe(400);
    expect(await off.store.view(ISS, A, "_learning")).toMatchObject({ sources: [] });
    expect((await off.store.view(ISS, A, "_learning")).revision).toBe(0);
    expect((await off.audit.read(A, { max: 50 })).rows).toEqual([]);

    const w = world({ company: true, aiSourceKinds: new Set(["openrouter"]) });
    const ada = await w.signIn("ada", 30);
    const key = routerKey();
    const put = await w.call(ada, "PUT", `${KEYS}/key`, write(0, { provider: "openrouter", key }));
    expect(put.status).toBe(200);
    expect((await w.store.view(ISS, A, "_learning")).sources).toHaveLength(1);
    expect(put.raw).not.toContain(key);
    // OpenRouter is the agents' only: it never makes lessons usable.
    expect(put.body).toMatchObject({ accounts: { openrouter: { connected: true }, anthropic: { connected: false } }, pausedNow: expect.arrayContaining(["no_provider"]) as unknown });
    const saved = await w.store.learningSource(ISS, A, "openrouter");
    expect(saved).toMatchObject({ owner: LEARNING_OWNER, provider: "openrouter" });
    expect(await w.store.useKey(ISS, A, saved!)).toBe(key);
    expect(await learningKeyOf(w.store, ISS, B, "openrouter")).toBeUndefined();
    expect((await w.audit.read(A, { max: 50 })).rows.map((r) => [r.action, r.subject])).toEqual(expect.arrayContaining([["learning_ai.key.connected", "learning_ai:openrouter"]]));
    for (const text of [JSON.stringify(await w.audit.read(A, { max: 50 })), ...w.logs]) expect(text).not.toContain(key);
    // AI-ALLOWANCE 1214: the connect (its kind on, no other own choice) made it the agents' AI; it stays choosable by an explicit save at the current version.
    expect(put.body).toMatchObject({ agentAiAdopted: { source: "openrouter_key" } });
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "openrouter_key", version: 1 });
    const chosen = await w.call(ada, "PUT", AGENT, { expectedVersion: 1, source: "openrouter_key" });
    expect(chosen.status).toBe(200);
    // Removed: no longer choosable.
    expect((await w.call(ada, "DELETE", `${KEYS}/key`, write(1, { provider: "openrouter" }))).status).toBe(200);
    expect(await learningKeyOf(w.store, ISS, A, "openrouter")).toBeUndefined();
    expect(await w.store.useKey(ISS, A, saved!)).toBeUndefined();
    expect((await w.call(ada, "GET", AGENT)).body).toMatchObject({ openrouterKeyConnected: false });
  });

  it("REVIEW-1 L3: once the openrouter kind is switched off, a stored OpenRouter key is still shown and can still be removed (never gated)", async () => {
    const kinds = new Set(["openrouter"]);
    const w = world({ company: true, aiSourceKinds: kinds });
    const ada = await w.signIn("ada", 30);
    const key = routerKey();
    expect((await w.call(ada, "PUT", `${KEYS}/key`, write(0, { provider: "openrouter", key }))).status).toBe(200);
    const connected = await w.store.learningSource(ISS, A, "openrouter");
    kinds.delete("openrouter");
    expect((await w.call(ada, "GET", KEYS)).body).toMatchObject({ accounts: { openrouter: { connected: true } } });
    // The connect adopted it while the kind was on (AI-ALLOWANCE 1214: version 1); with the kind off, choosing it again is refused at the current version too.
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "openrouter_key", version: 1 });
    expect((await w.call(ada, "PUT", AGENT, { expectedVersion: 1, source: "openrouter_key" })).status).toBe(400);
    // Connecting or replacing stays gated, and cannot mutate the stored credential or audit.
    expect((await w.call(ada, "PUT", `${KEYS}/key`, write(1, { provider: "openrouter", key: routerKey() }))).status).toBe(400);
    expect(await w.store.learningSource(ISS, A, "openrouter")).toEqual(connected);
    expect(await learningKeyOf(w.store, ISS, A, "openrouter")).toBe(key);
    expect((await w.audit.read(A, { max: 50 })).rows.map((r) => r.action).sort()).toEqual(["agent_ai.source.changed", "learning_ai.key.connected"]);
    // ...removing never is.
    const removed = await w.call(ada, "DELETE", `${KEYS}/key`, write(1, { provider: "openrouter" }));
    expect(removed.status).toBe(200);
    expect(removed.raw).not.toContain(key);
    expect(await learningKeyOf(w.store, ISS, A, "openrouter")).toBeUndefined();
    expect((await w.audit.read(A, { max: 50 })).rows.map((r) => [r.action, r.subject])).toEqual(expect.arrayContaining([["learning_ai.key.removed", "learning_ai:openrouter"]]));
    // An enabled install lists the disconnected credential even before the first connection.
    const fresh = world({ company: true, aiSourceKinds: new Set(["openrouter"]) });
    expect((await fresh.call(await fresh.signIn("ada", 30), "GET", KEYS)).body.accounts).toHaveProperty("openrouter", { connected: false });
    const neverConnected = world({ company: true });
    expect((await neverConnected.call(await neverConnected.signIn("ada", 30), "GET", KEYS)).body.accounts).not.toHaveProperty("openrouter");
  });

  it("two companies: one company's key never makes another's source choosable", async () => {
    const w = world({ company: true, aiSourceKinds: both });
    const ada = await w.signIn("ada", 30); const bea = await w.signIn("bea", 30);
    expect((await w.call(ada, "PUT", `${KEYS}/key`, write(0, { provider: "openai", key: openaiKey() }))).status).toBe(200);
    // A's connect makes it A's agents' AI (AI-ALLOWANCE 1214) and A's alone; A can also save it explicitly at its current version.
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "openai_key", version: 1 });
    expect((await w.call(ada, "PUT", AGENT, { expectedVersion: 1, source: "openai_key" })).status).toBe(200);
    // B: no choice written, nothing audited, its source not choosable.
    expect(await w.companies.agentAi(B)).toBeUndefined();
    expect((await w.audit.read(B, { max: 50 })).rows).toEqual([]);
    expect((await w.call(bea, "GET", AGENT)).body).toMatchObject({ source: null, openaiKeyConnected: false });
    expect((await w.call(bea, "PUT", AGENT, { expectedVersion: 0, source: "openai_key" })).status).toBe(400);
    expect(await w.companies.agentAi(B)).toBeUndefined();
  });

  it("non-admins can neither read nor change it, with or without a step-up; an admin needs none (owner DEC 254zzz73)", async () => {
    const w = world({ company: true, aiSourceKinds: both });
    for (const age of [30, undefined]) expect((await w.call(await w.signIn("pam", age), "PUT", `${KEYS}/key`, write(0, { provider: "openrouter", key: routerKey() }))).status).toBe(403);
    expect((await w.store.view(ISS, A, "_learning")).sources).toEqual([]);
    // Past the role check with an old step-up: a malformed write is the 400, never a step-up answer.
    expect((await w.call(await w.signIn("ada", 3600), "PUT", `${KEYS}/key`, { ...write(0, { provider: "openrouter", key: routerKey() }), extra: 1 })).status).toBe(400);
  });
});
