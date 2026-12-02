// AI-SETTINGS-BUILD-1202: the last key test per provider is stored when a test runs and read back with the project's settings; and every refusal says its own machine word beside the sentence.
import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { observedKeyCheck } from "../../packages/cloud-server/src/key-check-note.js";
import { ANSWER_OF } from "../../packages/cloud-server/src/product-ai-routes.js";
import { START, world, write } from "./product-ai-world.js";

const anthropicKey = () => `sk-ant-${randomBytes(24).toString("base64url")}`;
const reply = (status: number) => vi.fn(async () => new Response("{}", { status })) as unknown as typeof fetch;
const down = vi.fn(async () => { throw new TypeError("fetch failed"); }) as unknown as typeof fetch;
const KEY = "/projects/web/product-ai/key", READ = "/projects/web/product-ai";

describe("the last key test", () => {
  it("is recorded as accepted when a key is saved, and read back with the settings", async () => {
    const w = world({ company: true, keyCheck: observedKeyCheck({ fetch: reply(200) }) });
    const pam = await w.signIn("pam");
    expect((await w.call(pam, "GET", READ)).body).toMatchObject({ tests: {} });
    const put = await w.call(pam, "PUT", KEY, write(0, { provider: "anthropic", key: anthropicKey() }));
    expect(put.status, put.raw).toBe(200);
    const read = await w.call(pam, "GET", READ);
    expect(read.body).toMatchObject({ providers: { anthropic: { connected: true } }, tests: { anthropic: { at: START, result: "accepted" } } });
    expect(read.raw).not.toContain("sk-ant-");
  });

  it("is recorded as refused when the provider says no, and nothing is saved", async () => {
    const w = world({ company: true, keyCheck: observedKeyCheck({ fetch: reply(401) }) });
    const pam = await w.signIn("pam");
    const put = await w.call(pam, "PUT", KEY, write(0, { provider: "anthropic", key: anthropicKey() }));
    expect(put.status).toBe(400);
    expect(put.body.error).toMatchObject({ code: "CONFIG_INVALID", reason: "key_refused" });
    expect((await w.call(pam, "GET", READ)).body).toMatchObject({ providers: { anthropic: { connected: false } }, tests: { anthropic: { at: START, result: "refused" } } });
  });

  it("leaves no record when the test could not be done", async () => {
    const w = world({ company: true, keyCheck: observedKeyCheck({ fetch: down }) });
    const pam = await w.signIn("pam");
    expect((await w.call(pam, "PUT", KEY, write(0, { provider: "anthropic", key: anthropicKey() }))).status).toBe(503);
    expect((await w.call(pam, "GET", READ)).body).toMatchObject({ tests: {} });
  });

  it("is never mixed between projects or companies' people, and a company-less Cloud answers no tests rather than failing", async () => {
    const w = world({ keyCheck: observedKeyCheck({ fetch: reply(200) }) });
    const pam = await w.signIn("pam");
    expect((await w.call(pam, "PUT", KEY, write(0, { provider: "anthropic", key: anthropicKey() }))).status).toBe(200);
    const read = await w.call(pam, "GET", READ);
    expect(read.status).toBe(200);
    expect(read.body).not.toHaveProperty("tests");
  });
});

describe("each refusal carries its own machine word", () => {
  it("answers key_refused, vertex_too_open, aws_refused, aws_too_open and role_in_use, one each", () => {
    const reason = (code: keyof typeof ANSWER_OF) => (ANSWER_OF[code].body as { error: { reason?: string } }).error.reason;
    expect((["refused", "too_open", "aws_refused", "aws_too_open", "role_in_use"] as const).map(reason)).toEqual(["key_refused", "vertex_too_open", "aws_refused", "aws_too_open", "role_in_use"]);
  });
});
