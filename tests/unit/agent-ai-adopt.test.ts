// AI-ALLOWANCE 1214 (owner 12-14): once a company connects its OWN AI, Rovara's AI is never its silent payer. Connecting a company AI account (Admin > Models and
// spending > Connect company AI, which the setup step's "Connect your own AI" opens) while the company has no explicit choice other than Rovara's makes that account
// "AI for your agents" in the same request, with a one-line confirmation; a task paused at a used-up allowance then continues on the key (the gateway reads the choice
// on every call: Rovara Code's model-gateway-rovara-ai.test.ts proves Continue runs on it with no second pause). An explicit choice of another own source stands, a
// rotation changes nothing, a kind this install has not switched on is never chosen, and the Models page can still change it.
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { A, world, write } from "./product-ai-world.js";
import { adoptedLineOf } from "../../packages/ui/src/screens/admin/ai-spending/connection-change.js";

const PATH = "/org/agent-ai";
const anthropicKey = () => ["sk", "ant", randomBytes(16).toString("hex")].join("-");
const openaiKey = () => `sk-proj-${randomBytes(24).toString("hex")}`;
const ALL_KINDS: ReadonlySet<string> = new Set(["anthropic", "openai", "openrouter", "bedrock", "endpoint"]);

describe("connecting the company's own AI makes it the agents' AI", () => {
  it("with no saved choice (the Rovara AI default): the new key becomes the agents' AI, audited, and the answer carries the confirmation line", async () => {
    const w = world({ company: true, aiSourceKinds: ALL_KINDS });
    const ada = await w.signIn("ada", 30);
    const connect = await w.call(ada, "PUT", "/org/learning-ai/key", write(0, { provider: "openai", key: openaiKey() }));
    expect(connect.status).toBe(200);
    expect(connect.body).toMatchObject({ agentAiAdopted: { source: "openai_key", words: "Your agents now use OpenAI." } });
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "openai_key", version: 1 });
    expect((await w.audit.read(A, { max: 50 })).rows.filter((r) => r.action === "agent_ai.source.changed").map((r) => [r.subject, r.detail])).toEqual([["agent_ai:openai_key", "connected:own_account"]]);
    expect(adoptedLineOf(connect.body)).toBe("Your agents now use OpenAI.");
  });

  it("over an explicit Rovara AI choice too (Rovara must not stay the payer once the company has a key); the Models page can change it back", async () => {
    const w = world({ company: true, aiSourceKinds: ALL_KINDS });
    const ada = await w.signIn("ada", 30);
    expect((await w.call(ada, "PUT", PATH, { expectedVersion: 0, source: "rovara" })).status).toBe(200);
    await w.call(ada, "PUT", "/org/learning-ai/key", write(0, { provider: "anthropic", key: anthropicKey() }));
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "anthropic_key", version: 2 });
    expect((await w.call(ada, "PUT", PATH, { expectedVersion: 2, source: "rovara" })).body).toMatchObject({ source: "rovara", version: 3 });
  });

  it("with no saved choice a connected Anthropic key is already the agents' AI (R-1): nothing is written, the line is still said", async () => {
    const w = world({ company: true, aiSourceKinds: ALL_KINDS });
    const ada = await w.signIn("ada", 30);
    const connect = await w.call(ada, "PUT", "/org/learning-ai/key", write(0, { provider: "anthropic", key: anthropicKey() }));
    expect(connect.body).toMatchObject({ agentAiAdopted: { source: "anthropic_key", words: "Your agents now use Anthropic." } });
    expect(await w.companies.agentAi(A)).toBeUndefined();
    expect((await w.call(ada, "GET", PATH)).body).toMatchObject({ source: null, effectiveSource: "anthropic_key", sourceIsDefault: true });
  });

  it("an explicit choice of another own source stands, and a rotation (the key was already connected) changes nothing", async () => {
    const w = world({ company: true, aiSourceKinds: ALL_KINDS });
    const ada = await w.signIn("ada", 30);
    await w.call(ada, "PUT", "/org/learning-ai/key", write(0, { provider: "openai", key: openaiKey() }));
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "openai_key", version: 1 });
    const second = await w.call(ada, "PUT", "/org/learning-ai/key", write(1, { provider: "anthropic", key: anthropicKey() }));
    expect(second.body).not.toHaveProperty("agentAiAdopted");
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "openai_key", version: 1 });
    // Back to Rovara by hand, then a rotation of the OpenAI key: the deliberate choice made since stands.
    expect((await w.call(ada, "PUT", PATH, { expectedVersion: 1, source: "rovara" })).status).toBe(200);
    const rotated = await w.call(ada, "PUT", "/org/learning-ai/key", write(2, { provider: "openai", key: openaiKey() }));
    expect(rotated.status).toBe(200);
    expect(rotated.body).not.toHaveProperty("agentAiAdopted");
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "rovara", version: 2 });
  });

  it("a kind this install has not switched on is never chosen (the gateway would refuse it): the key is saved, the choice is unchanged", async () => {
    const w = world({ company: true, aiSourceKinds: new Set(["anthropic"]) });
    const ada = await w.signIn("ada", 30);
    const connect = await w.call(ada, "PUT", "/org/learning-ai/key", write(0, { provider: "openai", key: openaiKey() }));
    expect(connect.status).toBe(200);
    expect(connect.body).not.toHaveProperty("agentAiAdopted");
    expect(await w.companies.agentAi(A)).toBeUndefined();
  });

  it("owner 12-14: connecting the company's own Bedrock adopts it too, audited, under the same rules (no other own choice, switched on, never on a rotation)", async () => {
    const model = "us.anthropic.claude-sonnet-5-5";
    const bedrock = { bedrock: { setup: async () => undefined, command: () => { throw new Error("not used"); }, presets: () => ({}) }, bedrockCheck: async () => ({ result: "ok" as const, models: { [model]: "ready" as const } }) };
    const form = (revision: number) => write(revision, { roleArn: "arn:aws:iam::111111111111:role/RovaraBedrockInvoke-test", region: "us-west-2", models: { "claude-sonnet-5-5": model }, allowGlobal: false });
    // No saved choice (Rovara's default): adopted, audited, the line said.
    const w = world({ company: true, aiSourceKinds: ALL_KINDS, ...bedrock });
    const ada = await w.signIn("ada", 30);
    const connect = await w.call(ada, "PUT", "/org/bedrock", form(0));
    expect(connect.status).toBe(200);
    expect(connect.body).toMatchObject({ agentAiAdopted: { source: "bedrock_byo", words: "Your agents now use your own Bedrock." } });
    expect(adoptedLineOf(connect.body)).toBe("Your agents now use your own Bedrock.");
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "bedrock_byo", version: 1 });
    expect((await w.audit.read(A, { max: 50 })).rows.filter((r) => r.action === "agent_ai.source.changed").map((r) => [r.subject, r.detail])).toEqual([["agent_ai:bedrock_byo", "connected:own_account"]]);
    // A rotation (the role was already connected) after a deliberate choice of Rovara: the choice stands.
    expect((await w.call(ada, "PUT", PATH, { expectedVersion: 1, source: "rovara" })).status).toBe(200);
    const rotated = await w.call(ada, "PUT", "/org/bedrock", form(1));
    expect(rotated.status).toBe(200);
    expect(rotated.body).not.toHaveProperty("agentAiAdopted");
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "rovara", version: 2 });
    // An explicit choice of another own source stands.
    const other = world({ company: true, aiSourceKinds: ALL_KINDS, ...bedrock });
    const ada2 = await other.signIn("ada", 30);
    await other.call(ada2, "PUT", "/org/learning-ai/key", write(0, { provider: "openai", key: openaiKey() }));
    const second = await other.call(ada2, "PUT", "/org/bedrock", form(0));
    expect(second.status).toBe(200);
    expect(second.body).not.toHaveProperty("agentAiAdopted");
    expect(await other.companies.agentAi(A)).toMatchObject({ source: "openai_key", version: 1 });
    // Bedrock not switched on for this install: the role is saved, the choice is unchanged.
    const off = world({ company: true, aiSourceKinds: new Set(["anthropic", "openai"]), ...bedrock });
    const ada3 = await off.signIn("ada", 30);
    const notOn = await off.call(ada3, "PUT", "/org/bedrock", form(0));
    expect(notOn.body).not.toHaveProperty("agentAiAdopted");
    expect(await off.companies.agentAi(A)).toBeUndefined();
  });

  it("the app shows only the fixed confirmation sentence", () => {
    expect(adoptedLineOf({ agentAiAdopted: { source: "openrouter_key", words: "Your agents now use OpenRouter." } })).toBe("Your agents now use OpenRouter.");
    expect(adoptedLineOf({ agentAiAdopted: { words: "<script>" } })).toBeUndefined();
    expect(adoptedLineOf({})).toBeUndefined();
    expect(adoptedLineOf(null)).toBeUndefined();
  });
});
