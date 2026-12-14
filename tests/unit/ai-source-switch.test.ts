// DEC 254t (a): the per-install switch for company AI source kinds. The code supports five kinds (the contracts' SOURCE_KINDS_AT_LAUNCH);
// each install names the kinds its owner switched on after the kind's real-key check passed, in Cloud (CLOUD_AI_SOURCE_KINDS: what an
// admin may choose) from one CDK context value. Default: none. The two sources that were live before the switch (own Anthropic key, own
// Bedrock) and Rovara's AI keep working exactly as before. (The gateway's own switch, GATEWAY_AI_SOURCE_KINDS, is Rovara Code's.)
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { App } from "aws-cdk-lib";
import { Code } from "aws-cdk-lib/aws-lambda";
import { Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import { PRODUCTION_SOURCE_KINDS, PRODUCTION_SOURCE_KINDS_REFUSAL, SOURCE_KINDS_AT_LAUNCH, parseSourceKindsSwitch, productionSourceKindsAllowed } from "../../packages/contracts/src/model-sources.js";
import {
  AGENT_SOURCE_OF_KIND as CLOUD_SOURCE_OF_KIND, AI_SOURCE_KINDS as CLOUD_KINDS, PRE_SWITCH_AGENT_SOURCES as CLOUD_PRE_SWITCH,
  agentSourceSwitchedOn as cloudSwitchedOn, parseAiSourceKinds as parseCloudKinds,
} from "../../packages/cloud-server/src/index.js";
import { AI_SOURCE_KINDS_CONTEXT_KEY, aiSourceKindsContext } from "../../infra/lib/app.js";
import { CLOUD_AI_SOURCE_KINDS_ENV, CloudWebStack } from "../../infra/lib/cloud-web.js";
import { loadSwitches } from "../../ops/pipeline/switches.js";
import { A, world } from "./product-ai-world.js";

const BAD = ["OpenAI", "openai,", ",openai", "openai,openai", "openai, openrouter", "rovara", "personal-chatgpt", "gemini", "openai;openrouter", " openai", "openai,openrouter,anthropic,bedrock,endpoint,openai", "sk-ant-api03-looks-like-a-key"];

describe("one list of supported kinds, held equal in contracts and Cloud", () => {
  it("contracts and Cloud name the same five kinds, and Cloud the agent source for each", () => {
    expect([...CLOUD_KINDS]).toEqual([...SOURCE_KINDS_AT_LAUNCH]);
    expect(CLOUD_SOURCE_OF_KIND).toEqual({ anthropic: "anthropic_key", openai: "openai_key", openrouter: "openrouter_key", bedrock: "bedrock_byo", endpoint: "custom_endpoint" });
    expect([...CLOUD_PRE_SWITCH]).toEqual(["anthropic_key", "bedrock_byo"]);
  });

  it("the two parsers accept and refuse exactly the same values, with fixed words", () => {
    for (const good of [undefined, "", "openai", "openrouter,anthropic", "anthropic,openai,openrouter,bedrock,endpoint"]) {
      expect([...parseCloudKinds(good)]).toEqual(parseSourceKindsSwitch(good));
    }
    for (const bad of BAD) {
      for (const parse of [parseCloudKinds, parseSourceKindsSwitch]) {
        let thrown: unknown;
        try { parse(bad); } catch (error) { thrown = error; }
        expect(String(thrown)).toBe("Error: invalid AI source kinds");
      }
    }
  });
});

describe("which saved sources a switch lets through", () => {
  it("Rovara's AI and the pre-switch sources always; a new source only when its kind is on; anything unknown never", () => {
    const switchedOn = cloudSwitchedOn;
    const none = new Set<string>();
    for (const source of ["rovara", "anthropic_key", "bedrock_byo"]) expect(switchedOn(source, none)).toBe(true);
    // DEC 254zzz520: own Bedrock for the AGENTS is pre-switch only on an install that names no kinds. Once kinds are named (beta and production
    // always are), it needs `bedrock` among them; the own Anthropic key and Rovara's AI stay exempt.
    const production = new Set(["openai"]);
    expect(switchedOn("bedrock_byo", production)).toBe(false);
    expect(switchedOn("bedrock_byo", new Set(["openai", "bedrock"]))).toBe(true);
    expect(switchedOn("anthropic_key", production)).toBe(true);
    expect(switchedOn("rovara", production)).toBe(true);
    for (const source of ["openai_key", "openrouter_key", "custom_endpoint"]) expect(switchedOn(source, none)).toBe(false);
    expect(switchedOn("openai_key", new Set(["openai"]))).toBe(true);
    expect(switchedOn("openrouter_key", new Set(["openai"]))).toBe(false);
    expect(switchedOn("custom_endpoint", new Set(["endpoint"]))).toBe(true);
    // A kind name is not a source name, and nothing else passes.
    for (const source of ["openai", "endpoint", "", "OPENAI_KEY", "personal-chatgpt", "__proto__"]) expect(switchedOn(source, new Set(CLOUD_KINDS))).toBe(false);
  });
});

describe("AI for your agents with the switch (Cloud)", () => {
  it("today's choices and answers are byte-identical with no switch, an empty one and every kind on", async () => {
    const answers: string[] = [];
    // Switching on only the pre-switch kinds lists nothing new; a new kind adds its own choice (A2), never changes these.
    for (const aiSourceKinds of [undefined, new Set<string>(), new Set<string>(["anthropic", "bedrock"])]) {
      const w = world({ company: true, ...(aiSourceKinds === undefined ? {} : { aiSourceKinds }) });
      const ada = await w.signIn("ada", 30);
      const read = await w.call(ada, "GET", "/org/agent-ai");
      const saved = await w.call(ada, "PUT", "/org/agent-ai", { expectedVersion: 0, source: "anthropic_key" });
      expect(saved.status).toBe(200);
      expect(await w.companies.agentAi(A)).toMatchObject({ source: "anthropic_key", version: 1 });
      answers.push(`${read.raw}\n${saved.raw}`);
    }
    expect(new Set(answers).size).toBe(1);
  });

  it("owner 12-14: connecting a Bedrock role makes it the agents' choice only where `bedrock` is on; elsewhere Rovara's AI stays the default and the choice stays closed", async () => {
    const model = "us.anthropic.claude-sonnet-5-5";
    const connect = { bedrock: { setup: async () => undefined, command: () => { throw new Error("not used"); }, presets: () => ({}) }, bedrockCheck: async () => ({ result: "ok" as const, models: { [model]: "ready" as const } }) };
    const body = (expectedRevision: number) => ({ requestId: crypto.randomUUID(), expectedRevision, roleArn: "arn:aws:iam::111111111111:role/RovaraBedrockInvoke-test", region: "us-west-2", models: { "claude-sonnet-5-5": model }, allowGlobal: false });
    // DEC 254zzz524: the kinds beta names (ops/pipeline/switches.json; production joins in its own commit) are one of the cases, so the row is what is tested.
    const rowKinds = (env: "beta" | "production") => new Set(loadSwitches().environments[env].aiSourceKinds.split(","));
    for (const [kinds, billedDefault] of [[new Set(["openai"]), true], [undefined, false], [new Set(["bedrock"]), false], [rowKinds("beta"), false]] as const) {
      const w = world({ company: true, ...(kinds === undefined ? {} : { aiSourceKinds: kinds }), ...connect });
      const ada = await w.signIn("ada");
      // The company's role connects (that is the product route's, DEC 254zzz520) ...
      expect((await w.call(ada, "PUT", "/org/bedrock", body(0))).status).toBe(200);
      const read = await w.call(ada, "GET", "/org/agent-ai");
      // ... and (owner 12-14, replacing DEC 254zzz525 for a connect) the connect itself makes it the agents' saved choice where `bedrock` is on; elsewhere the agents stay on
      // Rovara's AI as the default and the choice stays closed.
      if (billedDefault) {
        expect(read.body).toMatchObject({ bedrockConnected: true, source: null, effectiveSource: "rovara", sourceIsDefault: true });
        expect((await w.call(ada, "PUT", "/org/agent-ai", { expectedVersion: 0, source: "bedrock_byo" })).status).toBe(400);
        expect(await w.companies.agentAi(A)).toBeUndefined();
      } else {
        expect(read.body).toMatchObject({ bedrockConnected: true, source: "bedrock_byo", version: 1 });
        expect(Object.keys(read.body)).not.toContain("sourceIsDefault");
        expect(await w.companies.agentAi(A)).toMatchObject({ source: "bedrock_byo", version: 1 });
      }
    }
  });

  it("DEC 254zzz525: a bedrock_byo row the old backfill wrote is not a choice: it reads as no choice (Rovara's AI), keeps its version for the next save, and a real save replaces it", async () => {
    const model = "us.anthropic.claude-sonnet-5-5";
    const connect = { bedrock: { setup: async () => undefined, command: () => { throw new Error("not used"); }, presets: () => ({}) }, bedrockCheck: async () => ({ result: "ok" as const, models: { [model]: "ready" as const } }) };
    const w = world({ company: true, aiSourceKinds: new Set(["openai", "bedrock"]), ...connect });
    const ada = await w.signIn("ada");
    expect((await w.call(ada, "PUT", "/org/bedrock", { requestId: crypto.randomUUID(), expectedRevision: 0, roleArn: "arn:aws:iam::111111111111:role/RovaraBedrockInvoke-test", region: "us-west-2", models: { "claude-sonnet-5-5": model }, allowGlobal: false })).status).toBe(200);
    // The connect adopted the role (owner 12-14: version 1, by the person); the row is then overwritten as the old backfill wrote it, to read that row.
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "bedrock_byo", version: 1 });
    await w.companies.putAgentAi({ companyId: A, source: "bedrock_byo", updatedAt: "2026-11-01T00:00:00.000Z", updatedBy: "backfill:DEC254zzz279" }, 1);
    const read = await w.call(ada, "GET", "/org/agent-ai");
    expect(read.body).toMatchObject({ source: null, version: 2, effectiveSource: "rovara", sourceIsDefault: true, bedrockConnected: true });
    // The order screen shows no order; its revision is the row's.
    expect((await w.call(ada, "GET", "/org/model-sources")).body).toMatchObject({ order: [], revision: 2 });
    // A company's own save (the same source, by a person) is then a real choice.
    const put = await w.call(ada, "PUT", "/org/agent-ai", { expectedVersion: 2, source: "bedrock_byo" });
    expect(put.status).toBe(200);
    expect(put.body).toMatchObject({ source: "bedrock_byo", version: 3 });
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "bedrock_byo", version: 3 });
    expect((await w.call(ada, "GET", "/org/agent-ai")).body).toMatchObject({ source: "bedrock_byo" });
  });

  it("a kind's name, an unbuilt source, or an own-key source without its key is never choosable, switched on or not", async () => {
    const w = world({ company: true, aiSourceKinds: new Set<string>(CLOUD_KINDS) });
    const ada = await w.signIn("ada", 30);
    for (const source of ["openai", "openai_key", "openrouter_key", "custom_endpoint"]) {
      const refused = await w.call(ada, "PUT", "/org/agent-ai", { expectedVersion: 0, source });
      expect(refused.status).toBe(400);
      expect(refused.raw).not.toContain(source);
    }
    expect(await w.companies.agentAi(A)).toBeUndefined();
  });
});

// ---- infra: the context value on Cloud's stack (the gateway, deployed by Code, takes the same value as GATEWAY_AI_SOURCE_KINDS)

type Resource = { Type: string; Properties: Record<string, unknown> };
// Cloud's stack straight from its class with a stand-in app and code (as cloud-web.test.ts does), with what app.ts passes for the context.
const built = (() => { const dir = mkdtempSync(join(tmpdir(), "ai-source-switch-app-")); mkdirSync(join(dir, "assets")); writeFileSync(join(dir, "index.html"), "<!doctype html>"); writeFileSync(join(dir, "assets", "index-abc.js"), "export {};"); return dir; })();
const cloudEnv = (context: Record<string, string>, env = "staging") => {
  const stack = new CloudWebStack(new App(), "RovaraCloudWeb", { environmentName: env, env: { region: "us-east-1" }, appDirectory: built, code: Code.fromInline("export const handler = async () => ({});"), ...aiSourceKindsContext(context[AI_SOURCE_KINDS_CONTEXT_KEY]) });
  const t = Template.fromStack(stack).toJSON() as { Resources: Record<string, Resource> };
  const server = Object.entries(t.Resources).find(([id, r]) => r.Type === "AWS::Lambda::Function" && id.startsWith("Server"))![1];
  return (server.Properties.Environment as { Variables: Record<string, unknown> }).Variables;
};

describe(`-c ${AI_SOURCE_KINDS_CONTEXT_KEY}`, () => {
  it("absent: Cloud's stack sets nothing (the template as before)", () => {
    expect(aiSourceKindsContext(undefined)).toEqual({});
    expect(cloudEnv({})[CLOUD_AI_SOURCE_KINDS_ENV]).toBeUndefined();
  });

  it("set: the value reaches Cloud's server", () => {
    expect(CLOUD_AI_SOURCE_KINDS_ENV).toBe("CLOUD_AI_SOURCE_KINDS");
    const context = { [AI_SOURCE_KINDS_CONTEXT_KEY]: "openai,openrouter" };
    expect(cloudEnv(context)[CLOUD_AI_SOURCE_KINDS_ENV]).toBe("openai,openrouter");
  });

  it("refuses a malformed value, and production", () => {
    for (const bad of BAD) expect(() => aiSourceKindsContext(bad)).toThrow(`${AI_SOURCE_KINDS_CONTEXT_KEY} must be AI source kinds`);
    expect(() => aiSourceKindsContext(1)).toThrow(AI_SOURCE_KINDS_CONTEXT_KEY);
    for (const kinds of ["bedrock,endpoint", "endpoint", "anthropic", "openai,anthropic", "openai,bedrock,openrouter,endpoint"]) {
      expect(() => cloudEnv({ [AI_SOURCE_KINDS_CONTEXT_KEY]: kinds }, "production"), kinds).toThrow(PRODUCTION_SOURCE_KINDS_REFUSAL);
    }
  });

  it("Rovara-cloud#308 + DEC 254zzz524: production may switch on OpenAI, the company's own Bedrock and OpenRouter (agents), and the value reaches Cloud's server", () => {
    expect(PRODUCTION_SOURCE_KINDS).toEqual(["openai", "bedrock", "openrouter"]);
    expect(productionSourceKindsAllowed("bedrock")).toBe(true);
    expect(productionSourceKindsAllowed("openai,bedrock")).toBe(true);
    expect(productionSourceKindsAllowed("bedrock,endpoint")).toBe(false);
    const both = { [AI_SOURCE_KINDS_CONTEXT_KEY]: "openai,bedrock" };
    expect(cloudEnv(both, "production")[CLOUD_AI_SOURCE_KINDS_ENV]).toBe("openai,bedrock");
    expect(productionSourceKindsAllowed(undefined)).toBe(true);
    expect(productionSourceKindsAllowed("")).toBe(true);
    expect(productionSourceKindsAllowed("openai")).toBe(true);
    expect(productionSourceKindsAllowed("openai,openrouter")).toBe(true);
    expect(productionSourceKindsAllowed("openai,anthropic")).toBe(false);
    const context = { [AI_SOURCE_KINDS_CONTEXT_KEY]: "openai" };
    expect(cloudEnv(context, "production")[CLOUD_AI_SOURCE_KINDS_ENV]).toBe("openai");
    // Owner go 2026-12-03: production's own row, as switches.json holds it.
    expect(cloudEnv({ [AI_SOURCE_KINDS_CONTEXT_KEY]: "openai,openrouter" }, "production")[CLOUD_AI_SOURCE_KINDS_ENV]).toBe("openai,openrouter");
  });
});
