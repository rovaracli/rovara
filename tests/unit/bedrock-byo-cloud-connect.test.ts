// DEC 238 slice 1: connecting "your own Bedrock" from Cloud. Cloud asks the model gateway (a call signed with the product key store's
// KMS HMAC key, service-call.ts) for the company's external id and Rovara's broker role, builds the one CloudShell command, and on
// save asks the gateway to test the role for THIS company (canaries refused) before the store seals it. Company admins only (no
// step-up since owner DEC 254zzz73), audited; a first connect makes it the agents' AI unless the company chose another own source (owner 12-14); two companies never meet.
// The gateway's side of these calls (its signature check, per-company limits and the probe) is Rovara Code's and tested there:
// here a fake gateway checks Cloud's signature and answers, and the tests pin exactly what Cloud sends.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { bedrockView, bedrockSetup, bedrockCommand } from "../../packages/ui/src/api/bedrock.js";
import { describe, expect, it } from "vitest";
import type { BedrockBackend } from "../../packages/cloud-server/src/index.js";
import { BEDROCK_NOT_ENABLED_STEPS, BEDROCK_NO_QUOTA_STEPS } from "../../packages/cloud-server/src/index.js";
import { bedrockConnectionIds, bedrockModelPresets, bedrockSetupCommand, type BedrockConnection } from "@preplabsai/rovara-gateway-client/bedrock-byo";
import type { BedrockProbe } from "@preplabsai/rovara-gateway-client/probe-results";
import { ROVARA_AI_US_MODELS } from "@preplabsai/rovara-gateway-client/rovara-ai-models";
import { gatewayBedrockCheck, gatewayBedrockSetup } from "@preplabsai/rovara-gateway-client/service-call-client";
import { BEDROCK_CHECK_PATH, BEDROCK_SETUP_PATH, SERVICE_CALL_AT_HEADER, SERVICE_CALL_MAC_HEADER, serviceCallMessage, type MacSigner } from "@preplabsai/rovara-gateway-client/service-call-wire";
import { A, B, ISS, START, world, write } from "./product-ai-world.js";

const MAC_KEY = "arn:aws:kms:us-west-2:123456789012:key/00000000-0000-4000-8000-0000000000aa";
const GATEWAY = "https://gateway.example.test";
const BROKER = "arn:aws:iam::123456789012:role/RovaraBedrockBroker-staging";
const TEMPLATE = "https://docs.rovara.example/bedrock/rovara-bedrock-role.json";
const ROLE = (cid: string) => `arn:aws:iam::${cid === A ? "111111111111" : "222222222222"}:role/RovaraBedrockInvoke-${cid}`;
const SONNET = "us.anthropic.claude-sonnet-5-5";
const FORM = (cid: string, over: Record<string, unknown> = {}) => ({ roleArn: ROLE(cid), region: "us-west-2", models: { "claude-sonnet-5-5": SONNET }, allowGlobal: false, ...over });
const extOf = (cid: string) => `rvb-${createHmac("sha256", "ext").update(cid).digest("hex").slice(0, 40)}`;

/** A KMS HMAC key in memory: Cloud's side may only sign (GenerateMac). The fake gateway checks the MAC with the same secret. */
function hmacKms(secret = randomBytes(32)) {
  const mac = (message: Uint8Array) => createHmac("sha256", secret).update(message).digest();
  const signer: MacSigner = { async generateMac(input) { return { Mac: new Uint8Array(mac(input.Message)) }; } };
  return { signer, mac };
}

type Sent = { path: string; headers: Record<string, string>; body: Buffer };
/**
 * A fake gateway over a fake network, and Cloud's side wired to it (as scripts/cloud-lambda.ts wires it). The fake takes a call only
 * when Cloud's MAC covers [purpose, path, time, sha256(body)] for its path (as the gateway's service-call.ts checks it); the set-up
 * path answers the company's external id and the broker role, the check path runs `probe` and answers its result (the shape the
 * gateway's answerBedrockCheck answers: models only with "ok").
 */
function kit(probe: (cid: string, c: BedrockConnection) => BedrockProbe = (_cid, c) => ({ result: "ok", models: Object.fromEntries(Object.values(c.models).map((id) => [id, "ready" as const])) })) {
  const kms = hmacKms();
  const clock = { at: START };
  const probes: Array<{ cid: string; roleArn: string; productModels?: readonly string[] }> = [];
  const sent: Sent[] = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    const body = Buffer.from(init!.body as Uint8Array);
    const headers = init!.headers as Record<string, string>;
    sent.push({ path: url.pathname, headers, body });
    const mac = Buffer.from(headers[SERVICE_CALL_MAC_HEADER] ?? "", "base64url");
    if (init!.method !== "POST" || mac.length !== 32 || !timingSafeEqual(mac, kms.mac(serviceCallMessage(url.pathname, Number(headers[SERVICE_CALL_AT_HEADER]), body)))) return new Response("{}", { status: 401 });
    const input_ = JSON.parse(body.toString("utf8")) as { cid: string; connection?: BedrockConnection };
    if (url.pathname === BEDROCK_SETUP_PATH) return new Response(JSON.stringify({ externalId: extOf(input_.cid), brokerRoleArn: BROKER }));
    const c = input_.connection!;
    probes.push({ cid: input_.cid, roleArn: c.roleArn, ...(c.productModels === undefined ? {} : { productModels: c.productModels }) });
    let got: BedrockProbe;
    try { got = probe(input_.cid, c); } catch { got = { result: "unavailable" }; }
    return new Response(JSON.stringify({ result: got.result, ...(got.result === "ok" && got.models !== undefined ? { models: got.models } : {}) }));
  }) as typeof fetch;
  const options = { address: GATEWAY, issuer: ISS, kms: kms.signer, macKeyId: MAC_KEY, fetch: fetchImpl, now: () => clock.at };
  const setup = gatewayBedrockSetup(options);
  const backend: BedrockBackend = {
    async setup(cid) { const got = await setup(cid); return got === undefined ? undefined : { ...got, templateUrl: TEMPLATE }; },
    command: (made, cid, choice) => bedrockSetupCommand({ ...made, cid, ...choice }),
    presets: (region) => bedrockModelPresets(region, ROVARA_AI_US_MODELS),
  };
  return { kms, clock, probes, sent, backend, check: gatewayBedrockCheck(options), setup, fetchImpl };
}
const headersFor = (k: ReturnType<typeof kit>, path: string, body: Buffer) => ({ "content-type": "application/json", [SERVICE_CALL_AT_HEADER]: String(START), [SERVICE_CALL_MAC_HEADER]: k.kms.mac(serviceCallMessage(path, START, body)).toString("base64url") });

describe("Cloud's Bedrock service calls (service-call.ts gatewayBedrockSetup / gatewayBedrockCheck)", () => {
  it("asks for the set-up with exactly {iss, cid}, signed for the set-up path, and reads each company's own external id and the broker role", async () => {
    const k = kit();
    expect(await k.setup(A)).toEqual({ externalId: extOf(A), brokerRoleArn: BROKER });
    expect(await k.setup(B)).toEqual({ externalId: extOf(B), brokerRoleArn: BROKER });
    expect(k.sent.map((c) => [c.path, JSON.parse(c.body.toString("utf8")) as unknown])).toEqual([[BEDROCK_SETUP_PATH, { iss: ISS, cid: A }], [BEDROCK_SETUP_PATH, { iss: ISS, cid: B }]]);
    expect(k.sent[0]!.headers).toEqual(headersFor(k, BEDROCK_SETUP_PATH, k.sent[0]!.body));
    // A company id that does not read is never sent; an answer that does not read is no set-up.
    expect(await k.setup("org_bad")).toBeUndefined();
    expect(k.sent).toHaveLength(2);
    for (const answer of [{ externalId: "nope", brokerRoleArn: BROKER }, { externalId: extOf(A), brokerRoleArn: "arn:aws:iam::123456789012:role/Other" }, { externalId: extOf(A) }]) {
      const odd = gatewayBedrockSetup({ address: GATEWAY, issuer: ISS, kms: k.kms.signer, macKeyId: MAC_KEY, now: () => START, fetch: async () => new Response(JSON.stringify(answer)) });
      expect(await odd(A)).toBeUndefined();
    }
  });

  it("sends the check exactly the connection, signed for the check path, and reads the fixed result; anything else is unavailable", async () => {
    const k = kit((cid) => cid === A ? { result: "ok", models: { [SONNET]: "not_enabled" } } : { result: "too_open" });
    const conn = (cid: string): BedrockConnection => ({ scheme: "assume_role", roleArn: ROLE(cid), region: "us-west-2", models: { "claude-sonnet-5-5": SONNET }, allowGlobal: false });
    expect(await k.check(A, conn(A))).toEqual({ result: "ok", models: { [SONNET]: "not_enabled" } });
    expect(await k.check(B, conn(B))).toEqual({ result: "too_open" });
    expect(k.probes).toEqual([{ cid: A, roleArn: ROLE(A) }, { cid: B, roleArn: ROLE(B) }]);
    expect(k.sent.map((c) => c.path)).toEqual([BEDROCK_CHECK_PATH, BEDROCK_CHECK_PATH]);
    expect(JSON.parse(k.sent[0]!.body.toString("utf8"))).toEqual({ iss: ISS, cid: A, connection: { scheme: "assume_role", roleArn: ROLE(A), region: "us-west-2", models: { "claude-sonnet-5-5": SONNET }, allowGlobal: false } });
    expect(k.sent[0]!.headers).toEqual(headersFor(k, BEDROCK_CHECK_PATH, k.sent[0]!.body));
    const broken = kit(() => { throw new Error("boom"); });
    expect(await broken.check(A, conn(A))).toEqual({ result: "unavailable" });
    // Signed with another key: the gateway answers 401, which Cloud reads as unavailable.
    const other = gatewayBedrockCheck({ address: GATEWAY, issuer: ISS, kms: hmacKms().signer, macKeyId: MAC_KEY, now: () => START, fetch: k.fetchImpl });
    expect(await other(A, conn(A))).toEqual({ result: "unavailable" });
    expect(k.probes).toHaveLength(2);
    // A model the answer leaves out (or answers with a word Cloud does not know) is unavailable, never ready.
    const partial = gatewayBedrockCheck({ address: GATEWAY, issuer: ISS, kms: k.kms.signer, macKeyId: MAC_KEY, now: () => START, fetch: async () => new Response(JSON.stringify({ result: "ok", models: { [SONNET]: "maybe" } })) });
    expect(await partial(A, conn(A))).toEqual({ result: "ok", models: Object.fromEntries(bedrockConnectionIds(conn(A)).map((id) => [id, "unavailable"])) });
  });

  it("reads a company over the gateway's per-company limit (429) as unavailable, nothing saved (never as a model state)", async () => {
    const k = kit();
    const conn: BedrockConnection = { scheme: "assume_role", roleArn: ROLE(A), region: "us-west-2", models: { "claude-sonnet-5-5": SONNET }, allowGlobal: false };
    const refusing = gatewayBedrockCheck({ address: GATEWAY, issuer: ISS, kms: k.kms.signer, macKeyId: MAC_KEY, now: () => k.clock.at, fetch: async () => new Response(JSON.stringify({ error: { type: "busy" } }), { status: 429 }) });
    expect(await refusing(A, conn)).toEqual({ result: "unavailable" });
  });
});

describe("Cloud: your own Bedrock settings", () => {
  const bedrockWorld = (probe?: Parameters<typeof kit>[0]) => { const k = kit(probe); return { k, w: world({ company: true, bedrock: k.backend, bedrockCheck: k.check }) }; };

  it("a model with no quota room in the company's AWS account is shown as such, with what to do (and the not-enabled steps stay for the other state)", async () => {
    const { w } = bedrockWorld((_cid, c) => ({ result: "ok", models: { [Object.values(c.models)[0]!]: "no_quota" } }));
    const ada = await w.signIn("ada", 30);
    const saved = await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)));
    expect(saved.status).toBe(200);
    expect(bedrockView.safeParse(saved.body).success).toBe(true);
    expect(saved.body.connection).toMatchObject({ models: [{ name: "claude-sonnet-5-5", id: SONNET, state: "no_quota" }], quotaSteps: BEDROCK_NO_QUOTA_STEPS });
    expect((saved.body.connection as Record<string, unknown>).notEnabledSteps).toBeUndefined();
    expect(BEDROCK_NO_QUOTA_STEPS).toMatch(/quota/u);
    const read = await w.call(ada, "GET", "/org/bedrock");
    expect(read.body.connection).toMatchObject({ quotaSteps: BEDROCK_NO_QUOTA_STEPS });
  });

  it("an admin gets the set-up (external id, broker, template, presets) and the one command, then connects; audited; agents can choose it", async () => {
    const { k, w } = bedrockWorld((_cid, c) => ({ result: "ok", models: { [Object.values(c.models)[0]!]: "not_enabled" } }));
    const ada = await w.signIn("ada", 30);
    const setup = await w.call(ada, "GET", "/org/bedrock/setup/eu-west-1");
    expect(setup.status).toBe(200);
    expect(bedrockSetup.safeParse(setup.body).success).toBe(true);
    expect(setup.body).toMatchObject({ externalId: extOf(A), brokerRoleArn: BROKER, templateUrl: TEMPLATE, companyId: A, region: "eu-west-1" });
    expect((setup.body.presets as Record<string, string>)["claude-sonnet-5-5"]).toBe("eu.anthropic.claude-sonnet-5-5");
    const command = await w.call(ada, "POST", "/org/bedrock/setup", { region: "us-west-2", models: { "claude-sonnet-5-5": SONNET }, allowGlobal: false });
    expect(command.status).toBe(200);
    expect(bedrockCommand.safeParse(command.body).success).toBe(true);
    expect(command.body.command).toContain(`ExternalId=${extOf(A)}`);
    expect(command.body.cloudShellUrl).toBe("https://us-west-2.console.aws.amazon.com/cloudshell/home?region=us-west-2");
    // Not chooseable before it is connected.
    expect((await w.call(ada, "PUT", "/org/agent-ai", { expectedVersion: 0, source: "bedrock_byo" })).status).toBe(400);
    const saved = await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)));
    expect(saved.status).toBe(200);
    expect(bedrockView.safeParse(saved.body).success).toBe(true);
    expect(k.probes).toEqual([{ cid: A, roleArn: ROLE(A) }]);
    expect(saved.body.connection).toMatchObject({ connected: true, roleArn: ROLE(A), region: "us-west-2", models: [{ name: "claude-sonnet-5-5", id: SONNET, state: "not_enabled" }], notEnabledSteps: BEDROCK_NOT_ENABLED_STEPS });
    expect(saved.body.usage).toContain("your AWS bill is the record");
    expect((await w.call(ada, "GET", "/org/bedrock")).body.connection).toMatchObject({ roleArn: ROLE(A) });
    const agents = await w.call(ada, "GET", "/org/agent-ai");
    expect(agents.body).toMatchObject({ bedrockConnected: true });
    expect((agents.body.choices as Array<{ source: string; available: boolean }>).find((c) => c.source === "bedrock_byo")?.available).toBe(true);
    // Owner 12-14: the connect itself made the role the agents' AI (no other own choice), with the confirmation line; the Models page can still change it.
    expect(saved.body).toMatchObject({ agentAiAdopted: { source: "bedrock_byo" } });
    expect(await w.companies.agentAi(A)).toMatchObject({ source: "bedrock_byo", version: 1 });
    const actions = (await w.audit.read(A, { max: 50 })).rows.map((r) => r.action).sort();
    expect(actions).toEqual(["agent_ai.bedrock.connected", "agent_ai.source.changed"]);
    // Changing it is a rotate (tested again), removing it leaves a recovery window.
    expect((await w.call(ada, "PUT", "/org/bedrock", write(1, FORM(A, { region: "us-east-2" })))).body.connection).toMatchObject({ region: "us-east-2" });
    expect(k.probes).toHaveLength(2);
    const removed = await w.call(ada, "DELETE", "/org/bedrock", write(2));
    expect(removed.body).toMatchObject({ connection: null });
    expect(bedrockView.safeParse(removed.body).success).toBe(true);
    expect(removed.body.removedUntil).toBeGreaterThan(START);
  });

  it("two companies: each gets its own external id; B can't connect A's role; B's view never shows A's", async () => {
    const { k, w } = bedrockWorld();
    const ada = await w.signIn("ada", 30); const bea = await w.signIn("bea", 30);
    expect((await w.call(bea, "GET", "/org/bedrock/setup/us-west-2")).body.externalId).toBe(extOf(B));
    expect((await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)))).status).toBe(200);
    const taken = await w.call(bea, "PUT", "/org/bedrock", write(0, FORM(B, { roleArn: ROLE(A) })));
    expect(taken.status).toBe(409);
    expect(taken.body.error?.message).toBe("This AWS role is already connected to another Rovara company. Create a role for this company with the setup command.");
    expect(k.probes.map((p) => p.cid)).toEqual([A]);
    expect((await w.call(bea, "GET", "/org/bedrock")).body).toMatchObject({ connection: null });
    expect((await w.call(bea, "PUT", "/org/bedrock", write(0, FORM(B)))).status).toBe(200);
    expect((await w.call(bea, "GET", "/org/bedrock")).body.connection).toMatchObject({ roleArn: ROLE(B) });
    expect((await w.audit.read(B, { max: 50 })).rows.map((r) => r.action).sort()).toEqual(["agent_ai.bedrock.connected", "agent_ai.source.changed"]);
  });

  it("a removal is undone by the company's admin inside its window (same role, still theirs); B can't take the role meanwhile", async () => {
    const { w } = bedrockWorld();
    const ada = await w.signIn("ada", 30); const bea = await w.signIn("bea", 30);
    expect((await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)))).status).toBe(200);
    expect((await w.call(ada, "DELETE", "/org/bedrock", write(1))).body).toMatchObject({ connection: null });
    const again = await w.call(ada, "PUT", "/org/bedrock", write(2, FORM(A)));
    expect(again.status).toBe(409);
    expect(again.body.error?.message).toBe("This connection was removed less than 7 days ago. Recover it, or wait until the 7 days have passed.");
    expect((await w.call(bea, "PUT", "/org/bedrock", write(0, FORM(B, { roleArn: ROLE(A) })))).status).toBe(409);
    // Never B recovering A's (wrong company), never a plain member of A (wrong role); A's admin needs no step-up (owner DEC 254zzz73).
    expect((await w.call(bea, "POST", "/org/bedrock/recover", write(0))).status).toBe(404);
    expect((await w.call(await w.signIn("cal"), "POST", "/org/bedrock/recover", write(2))).status).toBe(403);
    const back = await w.call(await w.signIn("ada", 3600), "POST", "/org/bedrock/recover", write(2));
    expect(back.status).toBe(200);
    expect(back.body.connection).toMatchObject({ roleArn: ROLE(A), connected: true });
    expect((await w.audit.read(A, { max: 50 })).rows.map((r) => r.action).sort()).toEqual(["agent_ai.bedrock.connected", "agent_ai.bedrock.recovered", "agent_ai.bedrock.removed", "agent_ai.source.changed"]);
  });

  it("too open, refused and unavailable save nothing, each in its own words", async () => {
    for (const [result, status, words] of [
      ["too_open", 400, "This AWS role would also trust another Rovara company"],
      ["refused", 400, "AWS refused Rovara for this role"],
      ["unavailable", 503, "Nothing was saved"],
    ] as const) {
      const { w } = bedrockWorld(() => ({ result }));
      const ada = await w.signIn("ada", 30);
      const r = await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)));
      expect(r.status, result).toBe(status);
      expect(r.body.error?.message).toContain(words);
      expect((await w.call(ada, "GET", "/org/bedrock")).body).toMatchObject({ connection: null });
    }
  });

  it("Check again re-runs the test for the SAVED connection (company admin), shows the new time and each model's state, and says when AWS did not answer", async () => {
    let state: "ready" | "no_answer" | "not_enabled" = "no_answer";
    const { k, w } = bedrockWorld((_cid, c) => ({ result: "ok", models: { [Object.values(c.models)[0]!]: state } }));
    const ada = await w.signIn("ada", 30);
    const saved = await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)));
    expect(saved.body.connection).toMatchObject({ checkedAt: START, models: [{ name: "claude-sonnet-5-5", id: SONNET, state: "no_answer" }] });
    // The older reader's contract still parses the new word (shown as a generic one), and the page's words are fixed.
    expect(bedrockView.safeParse(saved.body).success).toBe(true);
    w.advance(45_000); state = "ready";
    const checked = await w.call(ada, "POST", "/org/bedrock/check", write(1));
    expect(checked.status).toBe(200);
    expect(bedrockView.safeParse(checked.body).success).toBe(true);
    expect(k.probes).toEqual([{ cid: A, roleArn: ROLE(A) }, { cid: A, roleArn: ROLE(A) }]);
    expect(checked.body).toMatchObject({ revision: 2, connection: { connected: true, roleArn: ROLE(A), region: "us-west-2", checkedAt: START + 45_000, models: [{ name: "claude-sonnet-5-5", id: SONNET, state: "ready" }] } });
    expect((await w.call(ada, "GET", "/org/bedrock")).body.connection).toMatchObject({ checkedAt: START + 45_000 });
    // Audited like the other changes: who ran calls into the company's AWS account, and when.
    expect((await w.audit.read(A, { max: 50 })).rows.map((r) => r.action).sort()).toEqual(["agent_ai.bedrock.checked", "agent_ai.bedrock.connected", "agent_ai.source.changed"]);
  });

  it("the gateway is told the connection's product models: a connect and a Check again mark a ready product model ready (not unavailable)", async () => {
    const NOVA = "us.amazon.nova-pro-v1:0", TITAN = "amazon.titan-embed-text-v2:0";
    const { k, w } = bedrockWorld((_cid, c) => ({ result: "ok", models: Object.fromEntries(bedrockConnectionIds(c).map((id) => [id, id === TITAN ? "not_enabled" as const : "ready" as const])) }));
    const ada = await w.signIn("ada", 30);
    const saved = await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A, { productModels: [NOVA, TITAN] })));
    expect(saved.status).toBe(200);
    expect(k.probes).toEqual([{ cid: A, roleArn: ROLE(A), productModels: [NOVA, TITAN].sort() }]);
    const states = (body: Record<string, unknown>) => (body.connection as { models: Array<{ state: string }>; productModels: Array<{ id: string; state: string }> });
    expect(states(saved.body).models).toEqual([{ name: "claude-sonnet-5-5", id: SONNET, state: "ready" }]);
    expect(states(saved.body).productModels).toEqual([{ id: TITAN, state: "not_enabled" }, { id: NOVA, state: "ready" }]);
    w.advance(45_000);
    const checked = await w.call(ada, "POST", "/org/bedrock/check", write(1));
    expect(checked.status).toBe(200);
    expect(k.probes[1]).toEqual({ cid: A, roleArn: ROLE(A), productModels: [NOVA, TITAN].sort() });
    expect(states(checked.body).productModels).toEqual([{ id: TITAN, state: "not_enabled" }, { id: NOVA, state: "ready" }]);
    // A product model the gateway did not answer is still unavailable, never assumed ready.
  });

  it("Check again is limited to once per 30 seconds per company, without calling AWS", async () => {
    const { k, w } = bedrockWorld();
    const ada = await w.signIn("ada", 30); const bea = await w.signIn("bea", 30);
    await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)));
    await w.call(bea, "PUT", "/org/bedrock", write(0, FORM(B)));
    w.advance(10_000);
    const early = await w.call(ada, "POST", "/org/bedrock/check", write(1));
    expect(early.status).toBe(429);
    // Says it plainly and gives the time left (the save, 10 seconds ago, was the last check that reached AWS).
    expect(early.body.error).toEqual({ code: "RATE_LIMITED", message: "Checked too often; wait a minute. You can check again in 20 seconds.", reason: "check_too_often" });
    expect(k.probes).toHaveLength(2);
    w.advance(20_000);
    expect((await w.call(ada, "POST", "/org/bedrock/check", write(1))).status).toBe(200);
    expect(k.probes).toHaveLength(3);
    // Straight after, A is limited again; B's own time is its own (it was checked 30 s ago too, so it may check).
    expect((await w.call(ada, "POST", "/org/bedrock/check", write(2))).status).toBe(429);
    expect((await w.call(bea, "POST", "/org/bedrock/check", write(1))).status).toBe(200);
    expect(k.probes.map((p) => p.cid)).toEqual([A, B, A, B]);
  });

  it("a plain read of the saved connection never asks AWS and never uses up the Check again window", async () => {
    const { k, w } = bedrockWorld();
    const ada = await w.signIn("ada", 30);
    await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)));
    const probesAfterSave = k.probes.length;
    // Loading the dialog, the re-read before a save and a page refresh: many reads, in the middle of the window and after it.
    for (let i = 0; i < 8; i++) { expect((await w.call(ada, "GET", "/org/bedrock")).status).toBe(200); w.advance(1_000); }
    expect(k.probes).toHaveLength(probesAfterSave);
    // The window is measured from the last check that reached AWS (the save, 8 seconds ago), not from the reads.
    const early = await w.call(ada, "POST", "/org/bedrock/check", write(1));
    expect(early.status).toBe(429);
    expect((early.body.error as { message: string }).message).toBe("Checked too often; wait a minute. You can check again in 22 seconds.");
    w.advance(22_000);
    // Reads straight before the check do not spend it: the first check after the window goes through.
    for (let i = 0; i < 5; i++) expect((await w.call(ada, "GET", "/org/bedrock")).status).toBe(200);
    expect((await w.call(ada, "POST", "/org/bedrock/check", write(1))).status).toBe(200);
    expect(k.probes).toHaveLength(probesAfterSave + 1);
    // Reads after a check do not move the window either: it ends 30 seconds after the check.
    w.advance(10_000);
    expect((await w.call(ada, "GET", "/org/bedrock")).status).toBe(200);
    w.advance(20_000);
    expect((await w.call(ada, "POST", "/org/bedrock/check", write(2))).status).toBe(200);
    expect(k.probes).toHaveLength(probesAfterSave + 2);
  });

  it("a refused Check again (stale revision, no connection) does not spend the 30 seconds, and writes no audit row", async () => {
    const { k, w } = bedrockWorld();
    const ada = await w.signIn("ada", 30);
    await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)));
    w.advance(40_000);
    // Two tabs: the second one holds an older revision and is refused before AWS is asked. The right one must still go through at once.
    expect((await w.call(ada, "POST", "/org/bedrock/check", write(0))).status).toBe(409);
    expect((await w.call(ada, "POST", "/org/bedrock/check", write(1))).status).toBe(200);
    expect(k.probes).toHaveLength(2);
    expect((await w.audit.read(A, { max: 50 })).rows.map((r) => r.action).sort()).toEqual(["agent_ai.bedrock.checked", "agent_ai.bedrock.connected", "agent_ai.source.changed"]);
  });

  it("Check again needs the same permission as connecting: a company admin only; nobody else reaches AWS", async () => {
    const { k, w } = bedrockWorld();
    const ada = await w.signIn("ada", 30);
    await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)));
    w.advance(60_000);
    for (const who of ["pam", "cal"]) {
      for (const age of [30, undefined]) expect((await w.call(await w.signIn(who, age), "POST", "/org/bedrock/check", write(1))).status, who).toBe(403);
    }
    expect(k.probes).toHaveLength(1);
    // B's admin has no connection: not A's.
    expect((await w.call(await w.signIn("bea", 30), "POST", "/org/bedrock/check", write(0))).status).toBe(404);
    expect(k.probes).toHaveLength(1);
    // An admin with an old step-up needs none (as for connecting).
    expect((await w.call(await w.signIn("ada", 3600), "POST", "/org/bedrock/check", write(1))).status).toBe(200);
  });

  it("Check again refuses a bad body, a stale revision, no saved connection and a Cloud without Bedrock; the role found too open or refused is said in the page's words", async () => {
    let result: "ok" | "too_open" | "refused" | "unavailable" = "ok";
    const { k, w } = bedrockWorld((_cid, c) => result === "ok" ? { result, models: Object.fromEntries(Object.values(c.models).map((id) => [id, "ready" as const])) } : { result });
    const ada = await w.signIn("ada", 30);
    expect((await w.call(ada, "POST", "/org/bedrock/check", write(0))).status).toBe(404);
    await w.call(ada, "PUT", "/org/bedrock", write(0, FORM(A)));
    w.advance(60_000);
    for (const body of [{ requestId: "x", expectedRevision: 1 }, write(1, { extra: 1 }), { expectedRevision: 1 }, write(-1), {}]) expect((await w.call(ada, "POST", "/org/bedrock/check", body)).status).toBe(400);
    expect((await w.call(ada, "POST", "/org/bedrock/check", write(7))).status).toBe(409);
    expect(k.probes).toHaveLength(1);
    for (const [answer, status, words] of [["too_open", 400, "This AWS role would also trust another Rovara company"], ["refused", 400, "AWS refused Rovara for this role"], ["unavailable", 503, "Nothing was saved"]] as const) {
      result = answer; w.advance(31_000);
      const r = await w.call(ada, "POST", "/org/bedrock/check", write(1));
      expect(r.status, answer).toBe(status);
      expect(r.body.error?.message).toContain(words);
    }
    expect((await w.call(ada, "GET", "/org/bedrock")).body).toMatchObject({ revision: 1, connection: { checkedAt: START } });
    // A try that failed counts too: AWS is not asked again inside the 30 seconds, whatever the first answer was.
    w.advance(5_000);
    expect((await w.call(ada, "POST", "/org/bedrock/check", write(1))).status).toBe(429);
    const off = world({ company: true });
    expect((await off.call(await off.signIn("ada", 30), "POST", "/org/bedrock/check", write(0))).status).toBe(501);
  });

  it("company admins only (reads too), with or without a step-up; bad input refused; off without the backend", async () => {
    const { w } = bedrockWorld();
    for (const who of ["pam", "cal"]) {
      const cookie = await w.signIn(who, 30);
      for (const [method, path, body] of [["GET", "/org/bedrock", undefined], ["GET", "/org/bedrock/setup/us-west-2", undefined], ["PUT", "/org/bedrock", write(0, FORM(A))]] as const) {
        expect((await w.call(cookie, method, path, body)).status, `${who} ${method} ${path}`).toBe(403);
      }
    }
    for (const who of ["pam", "cal"]) expect((await w.call(await w.signIn(who), "PUT", "/org/bedrock", write(0, FORM(A)))).status).toBe(403);
    // An admin with an old step-up (or none) gets past the role check: a bad body is the 400, never a step-up answer.
    expect((await w.call(await w.signIn("ada", 3600), "PUT", "/org/bedrock", write(0, { ...FORM(A), extra: 1 }))).status).toBe(400);
    const ada = await w.signIn("ada", 30);
    for (const body of [write(0, FORM(A, { roleArn: "arn:aws:iam::111111111111:role/Admin" })), write(0, FORM(A, { region: "us-gov-west-1" })), write(0, FORM(A, { models: { "claude-x": "meta.llama" } })), write(0, { ...FORM(A), extra: 1 }), { ...FORM(A) }]) {
      expect((await w.call(ada, "PUT", "/org/bedrock", body)).status).toBe(400);
    }
    expect((await w.call(ada, "GET", "/org/bedrock/setup/us-gov-west-1")).status).toBe(400);
    expect((await w.call(ada, "POST", "/org/bedrock/setup", { region: "us-west-2", models: { "claude-x": "us.anthropic.claude-x;rm" }, allowGlobal: false })).status).toBe(400);
    const off = world({ company: true });
    expect((await off.call(await off.signIn("ada", 30), "GET", "/org/bedrock")).status).toBe(501);
  });
});
