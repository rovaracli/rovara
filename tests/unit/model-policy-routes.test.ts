// Model system slice 7: Cloud's four routes for the company's AI record (model-policy-routes.ts). The person's own role is checked first (a member is
// refused with Code not asked), the browser's draft is checked strictly before Code sees it, Code's answers are read strictly, a Code 404 is the plain
// "not available yet", and "Test this model" shows the cost first and runs only on the one confirm.
import { describe, expect, it } from "vitest";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import {
  MODEL_POLICY_ANSWERS, MODEL_POLICY_CODE_PATH, MODEL_POLICY_ROUTES, TEST_MODEL_CODE_PATH, modelPolicyRefusal, policyCurrentOf, policyDraftOf, previewOf, testModelAnswerOf, testModelRefusal,
} from "../../packages/cloud-server/src/index.js";

const RULES = { sources: "all", rovaraAi: "fallback", makersAllowed: "all", minimumTier: "small" };
const RECORD = { revision: 3, rules: RULES, pins: {} };
const CONFIRM = "0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d";
const PREVIEW = { state: "preview", provider: "openai", model: "gpt-5", maxCostMicros: 12000, maxCostUsd: 0.012, confirmId: CONFIRM, validUntil: "2099-01-01T00:00:00.000Z", note: "One short question on your own key." };

type Call = { path: string; method?: string; body?: unknown };
function run(role: "owner" | "admin" | "member", route: [string, RegExp] , body: unknown, code: (call: Call) => unknown) {
  const calls: Call[] = [];
  const found = MODEL_POLICY_ROUTES.find(entry => entry.method === route[0] && entry.path.source === route[1].source)!;
  const client = {
    access: async () => ({ developerId: "a".repeat(64), displayName: "Ada", administrator: false, companyId: "org_aaaaaaaaaaaaaaaaaaaa", companyRole: role, projects: [] }),
    json: async (_session: unknown, path: string, init: { method: string; body?: unknown }) => {
      calls.push({ path, method: init.method, body: init.body });
      const answer = code({ path, method: init.method, body: init.body });
      if (answer instanceof CodeError) throw answer;
      return answer;
    },
  };
  const context = { client, session: {}, params: [], query: new URLSearchParams(), body, org: {}, now: () => new Date("2026-12-06T12:00:00Z"), work: {} } as never;
  return found.answer(context).then(answer => ({ answer, calls }));
}
const GET: [string, RegExp] = ["GET", /^\/org\/model-policy$/u];
const PREVIEW_ROUTE: [string, RegExp] = ["POST", /^\/org\/model-policy\/preview$/u];
const PUT: [string, RegExp] = ["PUT", /^\/org\/model-policy$/u];
const TEST: [string, RegExp] = ["POST", /^\/org\/test-model$/u];

describe("reading the AI record", () => {
  it("passes Code's record with canChange from the person's role", async () => {
    for (const [role, canChange] of [["owner", true], ["admin", true], ["member", false]] as const) {
      const { answer, calls } = await run(role, GET, undefined, () => ({ record: { ...RECORD, migratesOnSave: false } }));
      expect(answer.status).toBe(200);
      expect(answer.body).toEqual({ ...RECORD, migratesOnSave: false, canChange });
      expect(calls).toEqual([{ path: MODEL_POLICY_CODE_PATH, method: "GET" }]);
    }
  });
  it("says 'not available yet' for an older Code (404) and refuses an answer it cannot read", async () => {
    expect((await run("owner", GET, undefined, () => new CodeError(404, {}))).answer).toBe(MODEL_POLICY_ANSWERS.notYet);
    expect((await run("owner", GET, undefined, () => ({ record: { revision: "x" } }))).answer).toBe(MODEL_POLICY_ANSWERS.unavailable);
    expect((await run("owner", GET, undefined, () => ({ record: { ...RECORD } }))).answer).toBe(MODEL_POLICY_ANSWERS.unavailable);
  });
});

describe("preview and save", () => {
  const draft = { expectedRevision: 3, rules: { ...RULES, minimumTier: "standard" }, pins: { build: { model: "gpt-5" }, plan: null } };
  const view = { revision: 3, before: RECORD, after: { ...RECORD, rules: draft.rules }, changes: [{ what: "Rules", before: "Small", after: "Standard", effects: [] }] };
  it("previews a checked draft without changing anything", async () => {
    const { answer, calls } = await run("member", PREVIEW_ROUTE, draft, () => ({ preview: view, lessSafe: true }));
    expect(answer.status).toBe(200);
    expect(answer.body).toMatchObject({ revision: 3, lessSafe: true, changes: view.changes });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.method).toBe("GET");
    expect(calls[0]!.path.startsWith(`${MODEL_POLICY_CODE_PATH}/preview?draft=`)).toBe(true);
  });
  it("saves a checked draft for an owner or admin with the revision it was made from", async () => {
    for (const role of ["owner", "admin"] as const) {
      const { answer, calls } = await run(role, PUT, draft, () => ({ ok: true, revision: 4, lessSafe: false, changes: view.changes }));
      expect(answer).toEqual({ status: 200, body: { ok: true, revision: 4, lessSafe: false, changes: view.changes } });
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({ path: MODEL_POLICY_CODE_PATH, method: "PUT", body: { expectedRevision: 3 } });
    }
  });
  it("refuses a member's save before Code is asked", async () => {
    const { answer, calls } = await run("member", PUT, draft, () => ({ ok: true, revision: 4 }));
    expect(answer).toBe(MODEL_POLICY_ANSWERS.notAdmin);
    expect(calls).toEqual([]);
  });
  it("refuses a draft this page could not make, before Code is asked", async () => {
    for (const bad of [null, [], { pins: {} }, { expectedRevision: -1, pins: {} }, { expectedRevision: 1, pins: { nonsense: null } }, { expectedRevision: 1, pins: { build: { model: "bad model!" } } }, { expectedRevision: 1, pins: {}, extra: 1 }, { expectedRevision: 1, rules: { sources: "all" }, pins: {} }, { expectedRevision: 1, pins: { build: { model: "gpt-5", accept: false } } }]) {
      const { answer, calls } = await run("owner", PUT, bad, () => ({ ok: true, revision: 2 }));
      expect(answer).toBe(MODEL_POLICY_ANSWERS.invalid);
      expect(calls).toEqual([]);
    }
  });
  it("shows a stale save, a missing route and an unreadable answer in fixed words", async () => {
    expect((await run("owner", PUT, draft, () => new CodeError(409, { error: { code: "CHANGE_STALE", message: "x" } }))).answer).toBe(MODEL_POLICY_ANSWERS.stale);
    expect((await run("owner", PUT, draft, () => new CodeError(404, {}))).answer).toBe(MODEL_POLICY_ANSWERS.notYet);
    expect((await run("owner", PUT, draft, () => ({ ok: false }))).answer).toBe(MODEL_POLICY_ANSWERS.unavailable);
  });
  it("keeps the owner's accept in the draft Code sees", () => {
    expect(policyDraftOf({ expectedRevision: 1, pins: { build: { model: "gpt-5", accept: true } } })).toEqual({ expectedRevision: 1, pins: { build: { model: { provider: "openai", modelId: "gpt-5" }, accept: true } } });
  });
});

describe("Test this model", () => {
  it("shows the cost first and sends nothing to run", async () => {
    const { answer, calls } = await run("owner", TEST, { provider: "openai", model: "gpt-5" }, () => PREVIEW);
    expect(answer).toEqual({ status: 200, body: PREVIEW });
    expect(calls).toEqual([{ path: TEST_MODEL_CODE_PATH, method: "POST", body: { provider: "openai", model: "gpt-5" } }]);
  });
  it("runs only with the one confirm it was given", async () => {
    const done = { state: "done", provider: "openai", model: "gpt-5", passed: true, result: "answered_correctly", costMicros: 3000, costUsd: 0.003 };
    const { answer, calls } = await run("admin", TEST, { confirm: CONFIRM }, () => done);
    expect(answer).toEqual({ status: 200, body: done });
    expect(calls).toEqual([{ path: TEST_MODEL_CODE_PATH, method: "POST", body: { confirm: CONFIRM } }]);
  });
  it("refuses a member, and a request that is not a provider and model or a confirm, before Code is asked", async () => {
    const member = await run("member", TEST, { provider: "openai", model: "gpt-5" }, () => PREVIEW);
    expect(member.answer).toBe(MODEL_POLICY_ANSWERS.testNotAdmin);
    for (const bad of [{ provider: "amazon-bedrock", model: "x" }, { provider: "openai" }, { confirm: "not-an-id" }, { provider: "openai", model: "gpt-5", confirm: CONFIRM }, "go"]) {
      const sent = await run("owner", TEST, bad, () => PREVIEW);
      expect(sent.answer).toBe(MODEL_POLICY_ANSWERS.testInvalid);
      expect(sent.calls).toEqual([]);
    }
    expect(member.calls).toEqual([]);
  });
  it("reads Code's refusals and unknown answers plainly", async () => {
    expect((await run("owner", TEST, { provider: "openai", model: "gpt-5" }, () => new CodeError(404, {}))).answer).toBe(MODEL_POLICY_ANSWERS.testNotYet);
    expect((await run("owner", TEST, { provider: "openai", model: "gpt-5" }, () => ({ state: "something-else" }))).answer).toBe(MODEL_POLICY_ANSWERS.testUnavailable);
  });
});

describe("readers and refusals", () => {
  it("reads the three test answers and the moved price, and nothing else", () => {
    expect(testModelAnswerOf(PREVIEW)).toEqual(PREVIEW);
    expect(testModelAnswerOf({ state: "refused", reason: "confirm_used_or_expired" })).toEqual({ state: "refused", reason: "confirm_used_or_expired" });
    expect(testModelAnswerOf({ state: "price_changed", maxCostMicros: 20000, maxCostUsd: 0.02 })).toEqual({ state: "price_changed", maxCostMicros: 20000, maxCostUsd: 0.02 });
    expect(testModelAnswerOf({ ...PREVIEW, confirmId: "x" })).toBeUndefined();
    expect(testModelAnswerOf({ ...PREVIEW, extraField: 1 })).toEqual(PREVIEW);
  });
  it("reads the record and the preview strictly", () => {
    expect(policyCurrentOf({ record: { ...RECORD, migratesOnSave: true } })).toMatchObject({ revision: 3, migratesOnSave: true });
    expect(policyCurrentOf({ record: { ...RECORD, rules: { ...RULES, minimumTier: "huge" }, migratesOnSave: false } })).toBeUndefined();
    expect(previewOf({ preview: { revision: 3, before: RECORD, after: RECORD }, lessSafe: false })).toBeUndefined();
  });
  it("maps a Code answer to fixed words", () => {
    expect(modelPolicyRefusal(new CodeError(403, {}))).toBe(MODEL_POLICY_ANSWERS.notAdmin);
    expect(modelPolicyRefusal(new CodeError(500, {}))).toBe(MODEL_POLICY_ANSWERS.unavailable);
    expect(testModelRefusal(new CodeError(403, {}))).toBe(MODEL_POLICY_ANSWERS.testNotAdmin);
    expect(testModelRefusal(new CodeError(500, {}))).toBe(MODEL_POLICY_ANSWERS.testUnavailable);
  });
});
