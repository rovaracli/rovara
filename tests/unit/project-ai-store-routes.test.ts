// AI-STORES V3-5a/c: Project AI, the project's own store, in Cloud (product-ai-routes.ts). The same seven providers as Coding AI; a maintainer connects the token keys, only a
// company admin the OpenAI-compatible address; a project never borrows a company key; a stop on one project is said for that project only.
import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { denyNetwork } from "./model-gateway-no-network.js";
import { A, ISS, world, write } from "./product-ai-world.js";
import { LEARNING_OWNER, PRODUCT_COMPANY_OWNER } from "@preplabsai/rovara-gateway-client/product-keys";
import { DynamoGatewayMeterReader, meterPartition } from "../../packages/cloud-server/src/gateway-meter-read.js";
import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { dollarsOf, limitWords } from "../../packages/cloud-server/src/product-ai-routes.js";
import { randomUUID } from "node:crypto";
beforeAll(denyNetwork);

const PATH = "/projects/web/product-ai";
const token = (prefix: string) => `${prefix}${randomBytes(24).toString("base64url")}`;
const ant = () => token("sk-ant-"), oai = () => token("sk-proj-"), orr = () => token("sk-or-v1-");
const endpoint = (more: Record<string, unknown> = {}) => ({ baseUrl: "https://litellm.example.com/v1", key: token("llm-"), models: [{ name: "our-coder", price: { inputMicrosPerMTok: 3_000_000, outputMicrosPerMTok: 15_000_000 } }, { name: "gpt-mini", catalog: { provider: "openai", modelId: "gpt-5-mini" } }], ...more });
const ok = vi.fn(async () => "ok" as const);

describe("Project AI: the project's own token keys", () => {
  it.each([["anthropic", ant], ["openai", oai], ["openrouter", orr]] as const)("a project maintainer connects, rotates and removes its own %s key; the view says connected, never the key", async (provider, make) => {
    const w = world({ keyCheck: ok });
    const pam = await w.signIn("pam");
    const first = make(), second = make();
    const put = await w.call(pam, "PUT", `${PATH}/key`, write(0, { provider, key: first }));
    expect(put.status, put.raw).toBe(200);
    expect(put.body.providers).toMatchObject({ [provider]: { connected: true } });
    const rotated = await w.call(pam, "PUT", `${PATH}/key`, write(1, { provider, key: second }));
    expect(rotated.status).toBe(200);
    for (const text of [put.raw, rotated.raw, ...w.logs, JSON.stringify(await w.audit.read(A, { max: 50 }))]) { expect(text).not.toContain(first); expect(text).not.toContain(second); }
    const removed = await w.call(pam, "DELETE", `${PATH}/key`, write(2, { provider }));
    expect(removed.status).toBe(200);
    expect(removed.body.providers).toMatchObject({ [provider]: { connected: false } });
    expect((await w.call(pam, "GET", PATH)).body.providers).toMatchObject({ [provider]: { connected: false, removedUntil: expect.any(Number) as number } });
  });

  it("the provider is optional (an older page sends none: Gemini), and an unknown one is refused", async () => {
    const w = world({ keyCheck: ok });
    const pam = await w.signIn("pam");
    const gem = ["AI", "za"].join("") + randomBytes(24).toString("base64url").slice(0, 35);
    expect((await w.call(pam, "PUT", `${PATH}/key`, write(0, { key: gem }))).body.key).toMatchObject({ connected: true });
    expect((await w.call(pam, "PUT", `${PATH}/key`, write(1, { provider: "vertex", key: gem }))).status).toBe(400);
    expect((await w.call(pam, "PUT", `${PATH}/key`, write(1, { provider: "endpoint", key: gem }))).status).toBe(400);
  });

  it("refuses a key that plainly belongs to another provider, and spaces in a key, before anything is sent or saved", async () => {
    const check = vi.fn(async () => "ok" as const);
    const w = world({ keyCheck: check });
    const pam = await w.signIn("pam");
    const wrong = await w.call(pam, "PUT", `${PATH}/key`, write(0, { provider: "openai", key: orr() }));
    expect(wrong.status).toBe(400); expect(wrong.body.error?.message).toBe("This looks like an OpenRouter key. Paste it under OpenRouter.");
    const spaced = await w.call(pam, "PUT", `${PATH}/key`, write(0, { provider: "anthropic", key: `${ant()} extra` }));
    expect(spaced.status).toBe(400); expect(spaced.body.error?.message).toBe("A key can't contain spaces or line breaks. Copy just the key.");
    expect(check).not.toHaveBeenCalled();
  });

  it("the provider refusing a key saves nothing and says so; an outage saves nothing and is a 503", async () => {
    for (const [answer, status] of [["refused", 400], ["unavailable", 503]] as const) {
      const w = world({ keyCheck: async () => answer });
      const pam = await w.signIn("pam");
      const put = await w.call(pam, "PUT", `${PATH}/key`, write(0, { provider: "anthropic", key: ant() }));
      expect(put.status, answer).toBe(status);
      expect((await w.call(pam, "GET", PATH)).body).toMatchObject({ revision: 0, providers: { anthropic: { connected: false } } });
    }
  });

  it("a project never borrows the company's key: the coding key sits in the company document and the project sees nothing of it", async () => {
    const w = world({ keyCheck: ok });
    const ada = await w.signIn("ada"); const pam = await w.signIn("pam");
    expect((await w.call(ada, "PUT", "/org/learning-ai/key", write(0, { provider: "anthropic", key: ant() }))).status).toBe(200);
    expect((await w.store.view(ISS, A, LEARNING_OWNER)).sources.map((s) => s.provider)).toEqual(["anthropic"]);
    expect((await w.call(pam, "GET", PATH)).body.providers).toMatchObject({ anthropic: { connected: false } });
  });

  it("only the project's admin or a company admin; another company's project is not found", async () => {
    const w = world({ keyCheck: ok });
    const cal = await w.signIn("cal"); const bob = await w.signIn("bob");
    expect((await w.call(cal, "PUT", `${PATH}/key`, write(0, { provider: "openai", key: oai() }))).status).toBe(403);
    expect((await w.call(bob, "GET", PATH)).body).toMatchObject({ providers: { openai: { connected: false } } });
    expect((await w.call(bob, "PUT", `${PATH}/key`, write(0, { provider: "openai", key: oai() }))).status).toBe(200);
    expect((await w.call(await w.signIn("pam"), "GET", PATH)).body.providers).toMatchObject({ openai: { connected: false } });
  });

  it("audits each change with the provider and never the key", async () => {
    const w = world({ keyCheck: ok });
    const pam = await w.signIn("pam");
    await w.call(pam, "PUT", `${PATH}/key`, write(0, { provider: "openrouter", key: orr() }));
    const rows = (await w.audit.read(A, { max: 50 })).rows;
    expect(rows.map((r) => [r.action, r.subject])).toEqual([["product_ai.key.connected", "project:web:openrouter"]]);
  });
});

describe("Project AI: the project's own OpenAI-compatible address (a company admin only)", () => {
  it("a company admin connects it with a catalog model and a typed price; the view says connected and never the address or the key", async () => {
    const w = world();
    const ada = await w.signIn("ada");
    const body = endpoint();
    const put = await w.call(ada, "PUT", `${PATH}/endpoint`, write(0, body));
    expect(put.status, put.raw).toBe(200);
    expect(put.body.providers).toMatchObject({ endpoint: { connected: true } });
    for (const text of [put.raw, ...w.logs, JSON.stringify(await w.audit.read(A, { max: 50 }))]) { expect(text).not.toContain(body.key); expect(text).not.toContain("litellm.example.com"); }
    expect((await w.audit.read(A, { max: 50 })).rows.map((r) => r.action)).toEqual(["product_ai.endpoint.connected"]);
    const replaced = await w.call(ada, "PUT", `${PATH}/endpoint`, write(1, endpoint({ key: token("llm2-") })));
    expect(replaced.status).toBe(200);
    expect((await w.audit.read(A, { max: 50 })).rows.map((r) => r.action)).toContain("product_ai.endpoint.rotated");
  });

  it("a project maintainer may not connect or replace it (403, fixed words), but may remove it", async () => {
    const w = world();
    const ada = await w.signIn("ada"); const pam = await w.signIn("pam");
    const refused = await w.call(pam, "PUT", `${PATH}/endpoint`, write(0, endpoint()));
    expect(refused.status).toBe(403); expect(refused.body.error?.message).toBe("Only a company admin can connect a project's own OpenAI-compatible address: the app's prompts are sent to it.");
    expect((await w.call(pam, "GET", PATH)).body).toMatchObject({ canConnectEndpoint: false, providers: { endpoint: { connected: false } } });
    expect((await w.call(ada, "GET", PATH)).body).toMatchObject({ canConnectEndpoint: true });
    expect((await w.call(ada, "PUT", `${PATH}/endpoint`, write(0, endpoint()))).status).toBe(200);
    expect((await w.call(pam, "PUT", `${PATH}/endpoint`, write(1, endpoint()))).status).toBe(403);
    expect((await w.call(pam, "DELETE", `${PATH}/endpoint`, write(1))).body.providers).toMatchObject({ endpoint: { connected: false } });
  });

  it("takes 20 models with long names (a body over the 4 KiB the other routes allow), and still refuses a body over 20 KiB with the plain 'too large'", async () => {
    const w = world();
    const ada = await w.signIn("ada");
    const models = Array.from({ length: 20 }, (_, i) => ({ name: `a-very-long-model-name-${String(i).padStart(2, "0")}-${"x".repeat(100)}`, price: { inputMicrosPerMTok: 3_000_000, outputMicrosPerMTok: 15_000_000 } }));
    const big = await w.call(ada, "PUT", `${PATH}/endpoint`, write(0, endpoint({ models })));
    expect(JSON.stringify(endpoint({ models })).length).toBeGreaterThan(4_096);
    expect(big.status, big.raw).toBe(200);
    const huge = await w.call(ada, "PUT", `${PATH}/endpoint`, write(1, endpoint({ models, padding: "p".repeat(21_000) })));
    expect(huge.status).toBe(413);
  });

  it("refuses an address that is not public https on 443, a model with a catalog pointer and a price both, more than 20 models, and a bad price", async () => {
    const w = world();
    const ada = await w.signIn("ada");
    const bad: Array<Record<string, unknown>> = [
      endpoint({ baseUrl: "http://litellm.example.com/v1" }), endpoint({ baseUrl: "https://litellm.example.com:4000/v1" }), endpoint({ baseUrl: "https://169.254.169.254/v1" }),
      endpoint({ models: [{ name: "m" }] }), endpoint({ models: [{ name: "m", catalog: { provider: "openai", modelId: "gpt-5-mini" }, price: { inputMicrosPerMTok: 1, outputMicrosPerMTok: 1 } }] }),
      endpoint({ models: [{ name: "m", price: { inputMicrosPerMTok: -1, outputMicrosPerMTok: 1 } }] }), endpoint({ models: [{ name: "m", price: { inputMicrosPerMTok: 1.5, outputMicrosPerMTok: 1 } }] }),
      endpoint({ models: Array.from({ length: 21 }, (_, i) => ({ name: `m${String(i)}`, catalog: { provider: "openai", modelId: "gpt-5-mini" } })) }), endpoint({ models: [] }), endpoint({ key: "short" }),
    ];
    for (const body of bad) {
      const put = await w.call(ada, "PUT", `${PATH}/endpoint`, write(0, body));
      expect(put.status, JSON.stringify(body).slice(0, 120)).toBe(400);
      expect(put.body.error?.message).toContain("This address can't be used");
      expect(put.raw).not.toContain("169.254");
    }
    expect((await w.call(ada, "GET", PATH)).body).toMatchObject({ revision: 0, providers: { endpoint: { connected: false } } });
  });
});

// gateway-client 0.5: a model's catalog pointer is only a PRICE LOOKUP (the call always goes to the saved address and the receipt says "endpoint"; Code's endpoint-prices tests cover the call-time rule). So the pointer's provider
// is never refused at connect, the dearest matching catalog row prices the call, and a pointer nothing knows is priced at the cautious rate and never refused. Only a pointer of the wrong SHAPE is refused, here, in the page's sentence.
describe("Project AI: a model's catalog pointer is a price lookup, not a route", () => {
  const pointed = (provider: string, modelId: string) => endpoint({ models: [{ name: "m", catalog: { provider, modelId } }] });

  it.each([["bedrock", "anthropic.claude-sonnet-4-5-20250929-v1:0"], ["openrouter", "anthropic/claude-sonnet-4.5"], ["openai", "gpt-5-mini"]])("connects with a %s catalog pointer and keeps it with the model", async (provider, modelId) => {
    const w = world();
    const ada = await w.signIn("ada");
    const put = await w.call(ada, "PUT", `${PATH}/endpoint`, write(0, pointed(provider, modelId)));
    expect(put.status, put.raw).toBe(200);
    expect(put.body.providers).toMatchObject({ endpoint: { connected: true } });
    expect(put.raw).not.toContain("litellm.example.com");
  });

  it("a pointer to a provider Rovara has no price rows for is accepted too: it is priced at the cautious rate at call time (Code's ladder), never refused", async () => {
    const w = world();
    const ada = await w.signIn("ada");
    const put = await w.call(ada, "PUT", `${PATH}/endpoint`, write(0, pointed("acme-cloud", "acme-large")));
    expect(put.status, put.raw).toBe(200);
  });

  it("refuses a pointer of the wrong shape, in the page's sentence: an invalid provider name, an empty or odd model id, an extra key, a non-object", async () => {
    const w = world();
    const ada = await w.signIn("ada");
    const bad = [pointed("Open AI", "gpt-5-mini"), pointed("openai", ""), pointed("openai", "gpt 5 mini"), pointed("", "gpt-5-mini"),
      endpoint({ models: [{ name: "m", catalog: { provider: "openai", modelId: "gpt-5-mini", region: "us" } }] }), endpoint({ models: [{ name: "m", catalog: "openai/gpt-5-mini" }] })];
    for (const body of bad) {
      const put = await w.call(ada, "PUT", `${PATH}/endpoint`, write(0, body));
      expect(put.status, JSON.stringify(body).slice(60, 300)).toBe(400);
      expect(put.body.error?.message).toContain("This address can't be used");
    }
  });
});

describe("Project AI: stop words", () => {
  const rows = (...stops: Array<{ source: "openrouter" | "bedrock_byo"; scope: "project" | "company"; stoppedAt?: number }>) => async () => stops;

  it("nothing stopped: paused is null; no reader: no field", async () => {
    const clear = world({ stops: rows() });
    expect((await clear.call(await clear.signIn("pam"), "GET", PATH)).body.paused).toBeNull();
    const none = world();
    expect("paused" in (await none.call(await none.signIn("pam"), "GET", PATH)).body).toBe(false);
  });

  it("a project's own stop says so in the design's words, naming the source and that other projects are not affected", async () => {
    const w = world({ stops: rows({ source: "openrouter", scope: "project", stoppedAt: 1_800_000_000_000 }) });
    const paused = (await w.call(await w.signIn("pam"), "GET", PATH)).body.paused;
    expect(paused).toEqual({ source: "openrouter", scope: "project", since: 1_800_000_000_000, message: "AI is paused for this project. One call cost more than expected on OpenRouter. Other projects are not affected." });
  });

  it("two sources stopped at once: the words name the other too", async () => {
    const w = world({ stops: rows({ source: "openrouter", scope: "project" }, { source: "bedrock_byo", scope: "project" }) });
    expect(((await w.call(await w.signIn("pam"), "GET", PATH)).body.paused as { message: string }).message).toBe("AI is paused for this project. One call cost more than expected on OpenRouter. Other projects are not affected. It is also paused on your AWS Bedrock role.");
  });

  it("an older company-wide stop says it stops every project, and a project stop wins when both exist", async () => {
    const old = world({ stops: rows({ source: "bedrock_byo", scope: "company" }) });
    expect(((await old.call(await old.signIn("pam"), "GET", PATH)).body.paused as { message: string }).message).toContain("paused for every project");
    const both = world({ stops: rows({ source: "bedrock_byo", scope: "company" }, { source: "openrouter", scope: "project" }) });
    expect((await both.call(await both.signIn("pam"), "GET", PATH)).body.paused).toMatchObject({ scope: "project", source: "openrouter" });
  });

  it("a stop that cannot be read is said to be unknown, never 'nothing is stopped'; the page still answers", async () => {
    const w = world({ stops: async () => { throw new Error("meter unavailable"); } });
    const read = await w.call(await w.signIn("pam"), "GET", PATH);
    expect(read.status).toBe(200);
    expect(read.body.paused).toEqual({ unknown: true });
  });

  it("asks for the caller's own company and project only", async () => {
    const asked: Array<[string, string]> = [];
    const w = world({ stops: async (c, p) => { asked.push([c, p]); return []; } });
    await w.call(await w.signIn("pam"), "GET", PATH);
    await w.call(await w.signIn("bob"), "GET", PATH);
    expect(asked).toEqual([[A, "web"], ["org_bbbbbbbbbbbbbbbbbbbb", "web"]]);
  });
});

describe("Project AI: the limit words (project month, company ceiling)", () => {
  const admin = { id: "d".repeat(64), role: "company_admin" as const };
  const setCeiling = (w: ReturnType<typeof world>, micros: number) => w.store.setCeiling({ iss: ISS, cid: A, owner: PRODUCT_COMPANY_OWNER, requestId: randomUUID(), expectedRevision: 0, actor: admin, ceiling: { companyMonthMicros: micros } });
  const read = async (w: ReturnType<typeof world>) => (await w.call(await w.signIn("pam"), "GET", PATH)).body;

  it("says the project's $50 month while nobody changed it, and its own month once someone did", async () => {
    const w = world();
    expect((await read(w)).projectLimit).toEqual({ monthlyUsdMicros: 50_000_000, isDefault: true, message: "This project: $50 a month unless you change it." });
    const pam = await w.signIn("pam");
    expect((await w.call(pam, "PUT", `${PATH}/key`, write(0, { key: ["AI", "za"].join("") + randomBytes(24).toString("base64url").slice(0, 35) }))).status).toBeLessThan(500);
    await w.store.setCaps({ iss: ISS, cid: A, owner: "web", requestId: randomUUID(), expectedRevision: (await w.store.view(ISS, A, "web")).revision, actor: admin, caps: { taskMicros: 2_000_000, projectMonthMicros: 12_500_000 } });
    expect((await read(w)).projectLimit).toEqual({ monthlyUsdMicros: 12_500_000, isDefault: false, message: "This project: $12.50 a month." });
  });

  it("no ceiling: 'Company limit for app AI: none set.' and never reached, whatever the meter says", async () => {
    const w = world({ productCompanyMonth: async () => ({ spentMicros: 999_000_000 }) });
    expect((await read(w)).companyLimit).toEqual({ monthlyUsdMicros: null, reached: false, message: "Company limit for app AI: none set." });
  });

  it("a ceiling an admin typed in is said, and is reached at the spend the product meter's company row holds (exact keys, the caller's company and month)", async () => {
    const asked: Array<[string, string]> = [];
    let spent = 40_000_000;
    const w = world({ productCompanyMonth: async (c, m) => { asked.push([c, m]); return { spentMicros: spent }; } });
    await setCeiling(w, 100_000_000);
    expect((await read(w)).companyLimit).toEqual({ monthlyUsdMicros: 100_000_000, reached: false, message: "Company limit for app AI: $100 a month." });
    spent = 100_000_000;
    expect((await read(w)).companyLimit).toEqual({ monthlyUsdMicros: 100_000_000, reached: true, message: "Your company's monthly AI limit ($100) is reached. Every project is paused until an admin raises it or the month ends." });
    expect(asked.every(([c, m]) => c === A && m === "2026-11")).toBe(true);
  });

  it("live: with the ProductMeter table read through the real reader, 'reached' shows when the company's month row is at the ceiling and not before", async () => {
    let spent = 99_000_000;
    const row = () => ({ pk: meterPartition(ISS, A), sk: `ROW#${JSON.stringify(["company", "2026-11"])}`, item: "company", company: A, spentMicros: spent, reservedMicros: 0, committed: 3 });
    const db = { async send(command: unknown) {
      if (!(command instanceof GetCommand) || command.input.TableName !== "product-meter") throw new Error("not the product meter GetItem");
      return { Item: row() };
    } } as never;
    const reader = new DynamoGatewayMeterReader(db, "meter", ISS, "product-meter");
    const w = world({ productCompanyMonth: (c, m) => reader.productCompanyMonth(c, m) });
    await setCeiling(w, 100_000_000);
    expect((await read(w)).companyLimit).toMatchObject({ reached: false, message: "Company limit for app AI: $100 a month." });
    spent = 100_000_000;
    expect((await read(w)).companyLimit).toMatchObject({ reached: true, message: "Your company's monthly AI limit ($100) is reached. Every project is paused until an admin raises it or the month ends." });
  });

  it("an absent product meter row is no spend yet; an unreadable one, or no product meter configured, is 'not known', never 'not reached'", async () => {
    const none = world({ productCompanyMonth: async () => undefined });
    await setCeiling(none, 10_000_000);
    expect((await read(none)).companyLimit).toMatchObject({ reached: false, monthlyUsdMicros: 10_000_000 });
    const broken = world({ productCompanyMonth: async () => { throw new Error("meter unavailable"); } });
    await setCeiling(broken, 10_000_000);
    expect((await read(broken)).companyLimit).toMatchObject({ reached: null, message: "Company limit for app AI: $10 a month." });
    const notConfigured = world({ stops: async () => [] });
    await setCeiling(notConfigured, 10_000_000);
    expect((await read(notConfigured)).companyLimit).toMatchObject({ reached: null });
  });

  it("the gateway stops at the smaller of the ceiling and the company's coding month: the words say that figure", () => {
    expect(limitWords({ projectMonthMicros: undefined, ceilingMicros: 100_000_000, codingMonthMicros: 30_000_000, spentMicros: 30_000_000 }).company).toMatchObject({ monthlyUsdMicros: 30_000_000, reached: true });
    expect(limitWords({ projectMonthMicros: undefined, ceilingMicros: 20_000_000, codingMonthMicros: null, spentMicros: 5_000_000 }).company).toMatchObject({ monthlyUsdMicros: 20_000_000, reached: false });
    expect([0, 1_000_000, 12_345_678, 1_234_000_000].map(dollarsOf)).toEqual(["$0", "$1", "$12.35", "$1,234"]);
  });
});
