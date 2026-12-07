/// <reference lib="dom" />
// This Node handler test also imports the browser Work reader and its session-safety dependency.
// The Cloud<->Code shape mismatches the 2026-11-18 audit found (audit-cloud-20261118 items 2, 3, 5, 7, 8b, 8c, 9, 10b, 12a, 12b, 12d): each Cloud route here reads Code's REAL
// answer (tests/fixtures/code-answers.ts, produced by Code's own handler code) through Cloud's real handler, so a Cloud reader that drifts from what Code sends fails here.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  CodeClient, LocalCloudAuditStore, LocalCompanyStore, LocalSessionStore, LocalWorkSessionStore, buildAnswer, createCloudHandler, newSessionId, withoutTraceId, type CloudRequest,
} from "../../packages/cloud-server/src/index.js";
import { workPlan, workTask } from "../../packages/cloud-server/src/work-reads.js";
import { CORE_TASK_ROUTES, renamed } from "../fixtures/code-core-task-routes.js";
import { ProjectSetupChecklistSchema } from "../../packages/contracts/src/web.js";
import { readPlan, readTaskList, workRow } from "../../packages/ui/src/api/work.js";
import {
  MODEL_POLICY_READ, MODEL_POLICY_SAVED, LEARNING_MODEL_CLEARED, LEARNING_MODEL_NONE_OFFERED, LEARNING_MODEL_READ_INSTALL, LEARNING_MODEL_SAVED, LESSON_MEASURE, SETUP_STATUS_FAILED_WITH_TABS,
  WIKI_UPKEEP_PAUSED, archiveOutcome, archivePreview, devAnswer, restoreOutcome, restorePreview, takeOwnershipPending, taskListRow, taskPlanAnswer,
} from "../fixtures/code-answers.js";
import { wikiSetupBuildView } from "../support/wiki-setup-fixture.js";

const CODE = "https://code.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa";
const START = Date.parse("2026-11-17T12:00:00.000Z");
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
const ME = "d".repeat(64), OTHER = "e".repeat(64);
type Obj = Record<string, unknown>;

interface Call { method: string; path: string; search: string; body: unknown }
type Code = (call: Call) => Response | undefined;

/** Cloud's real handler over a pretend Code that answers `code` (and Code's access check: the caller is `role` of company A, administering `grants`). */
function setUp(code: Code, options: { role?: "owner" | "admin" | "member"; grants?: Record<string, "administrator" | "developer"> } = {}) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const call: Call = { method: init?.method ?? "GET", path: url.pathname, search: url.search, body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined };
    calls.push(call);
    if (url.pathname === "/v1/auth/token") return json(400, { error: "invalid_grant" });
    if (url.pathname === "/v1/dev/access") {
      return json(200, devAnswer({ developerId: ME, displayName: "Ada", administrator: false, companyId: A, companyRole: options.role ?? "owner", projects: Object.entries(options.grants ?? {}).map(([name, access]) => ({ name, access })), notices: [] }));
    }
    return code(call) ?? json(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  }) as typeof fetch;
  const sessions = new LocalSessionStore(undefined, { now: () => START, environment: {} });
  const work = new LocalWorkSessionStore();
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "https://cloud.example.test/callback", scopes: "", fetch: fetchImpl });
  const handler = createCloudHandler({
    client, store: sessions, work, origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" },
    callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(START), audit: new LocalCloudAuditStore(undefined, {}), company: { store: new LocalCompanyStore(), log: () => undefined },
  });
  const nowS = Math.floor(START / 1000);
  const token = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ sub: ME, iat: nowS, exp: nowS + 3600, jti: "1", step_up_at: nowS - 10, step_up_amr: "passkey" })}.c2ln`;
  const ready = sessions.create("cookie-1", { accessToken: token, refreshToken: "r-1", csrf: "csrf", signedInAt: new Date(START).toISOString(), access: { developerId: ME, displayName: "Ada", administrator: false, companyId: A, companyRole: "owner", projects: [], notices: [] } });
  const send = async (method: string, target: string, body?: unknown) => {
    await ready;
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: { cookie: "rovara_cloud_session=cookie-1", "x-rovara-csrf": "csrf", "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) };
    const answered = (await handler(request))!;
    return { status: answered.status, body: JSON.parse(answered.body) as Record<string, unknown> & { error?: { code: string; message: string } } };
  };
  return { send, calls, work };
}

describe("Code's broker trace id is set aside once (audit items 2 and 3)", () => {
  it("only a /v1/dev answer's top-level string requestId goes; nothing else is touched", () => {
    expect(withoutTraceId("/v1/dev/company/model-policy", devAnswer(MODEL_POLICY_READ))).toEqual(MODEL_POLICY_READ);
    const app = { status: "none", requestId: "kept" };
    expect(withoutTraceId("/v1/app/projects/p/setup-agent", app)).toBe(app);
    const nested = { change: { status: "PENDING", requestId: randomUUID() } };
    expect(withoutTraceId("/v1/dev/tasks/t/people/take-ownership", nested)).toBe(nested);
    const list = [{ requestId: "x" }];
    expect(withoutTraceId("/v1/dev/tasks", list)).toBe(list);
    expect(withoutTraceId("/v1/dev/x", { requestId: 7, a: 1 })).toEqual({ requestId: 7, a: 1 });
  });

  it("the company AI record reads Code's real read and save answers", async () => {
    const w = setUp((call) => call.path === "/v1/dev/company/model-policy" ? json(200, devAnswer(call.method === "GET" ? MODEL_POLICY_READ : MODEL_POLICY_SAVED)) : undefined);
    const read = await w.send("GET", "/v1/web/org/model-policy");
    expect(read).toMatchObject({ status: 200, body: { revision: 3, canChange: true, migratesOnSave: false, rules: { sources: "all", rovaraAi: "fallback" }, pins: { build: { model: "zai.glm-5", by: "Ada Owner" } } } });
    expect(await w.send("PUT", "/v1/web/org/model-policy", { expectedRevision: 3, pins: { build: { model: "zai.glm-5" } } })).toEqual({ status: 200, body: MODEL_POLICY_SAVED });
  });

  it("the company lessons learning-model card reads Code's real read, save, clear and no-Claude-model answers (DEC 254zzz63)", async () => {
    let next: Record<string, unknown> = LEARNING_MODEL_READ_INSTALL;
    const w = setUp((call) => call.path === "/v1/dev/company/learning-model" ? json(200, devAnswer(next as object)) : undefined);
    expect(await w.send("GET", "/v1/web/org/learning-model")).toEqual({ status: 200, body: { ...LEARNING_MODEL_READ_INSTALL, canChange: true } });
    next = LEARNING_MODEL_SAVED;
    expect(await w.send("PUT", "/v1/web/org/learning-model", { model: "claude-sonnet-5-5" })).toEqual({ status: 200, body: { ...LEARNING_MODEL_SAVED, canChange: true } });
    next = LEARNING_MODEL_CLEARED;
    expect(await w.send("PUT", "/v1/web/org/learning-model", { model: null })).toEqual({ status: 200, body: { ...LEARNING_MODEL_CLEARED, canChange: true } });
    next = LEARNING_MODEL_NONE_OFFERED;
    expect(await w.send("GET", "/v1/web/org/learning-model")).toEqual({ status: 200, body: { ...LEARNING_MODEL_NONE_OFFERED, canChange: true } });
  });

  it("archive and restore: the previews, the lifecycle read and both outcomes read Code's real answers", async () => {
    let archived = false;
    const w = setUp((call) => {
      const at = /^\/v1\/dev\/client\/projects\/alpha\/(archive-preview|archive|restore-preview|restore)$/u.exec(call.path)?.[1];
      if (at === "archive-preview") return json(200, devAnswer(archived ? { ...archiveOutcome(A, "alpha").current } : archivePreview(A, "alpha")));
      if (at === "restore-preview") return json(200, devAnswer(archived ? restorePreview(A, "alpha") : { ...restoreOutcome(A, "alpha").current }));
      if (at === "archive") { archived = true; return json(200, devAnswer(archiveOutcome(A, "alpha"))); }
      if (at === "restore") { archived = false; return json(200, devAnswer(restoreOutcome(A, "alpha"))); }
      return undefined;
    });
    const preview = await w.send("GET", "/v1/web/projects/alpha/archive-preview");
    expect(preview.status).toBe(200);
    expect(preview.body).toMatchObject({ project: "alpha", status: "active", expectedRevision: 0, access: { actions: ["archive"] } });
    expect((await w.send("GET", "/v1/web/projects/alpha/lifecycle")).status).toBe(200);
    const archive = await w.send("POST", "/v1/web/projects/alpha/reviewed-archive", { requestId: randomUUID(), expectedRevision: 0, expectedProjectRevision: 1, acknowledgeNewWorkStops: true, expectedOrgId: A });
    expect(archive.status).toBe(200);
    expect(JSON.stringify(archive.body)).not.toContain("requestId");
    const again = await w.send("GET", "/v1/web/projects/alpha/restore-preview");
    expect(again.body).toMatchObject({ status: "archived", access: { actions: ["restore"] } });
    expect((await w.send("POST", "/v1/web/projects/alpha/reviewed-restore", { requestId: randomUUID(), expectedRevision: 1, expectedProjectRevision: 1, acknowledgeNewWorkAllowed: true, expectedOrgId: A })).status).toBe(200);
  });
});

const TASK = "8b579b4b-eaa7-4bf2-87bc-0123456789ab";
describe("the Plan/Spec tab reads Code's {plan:{...}} answer (audit item 5)", () => {
  it("the headline, checks, claims as requirements and decisions as questions come from Code's plan; nothing Code did not send is made up", async () => {
    const w = setUp((call) => call.path === `/v1/dev/tasks/${TASK}/plan` ? json(200, devAnswer(taskPlanAnswer(TASK))) : undefined);
    const answer = await w.send("GET", `/v1/web/tasks/${TASK}/documents/plan`);
    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({
      taskId: TASK, document: "plan", version: 1, versions: [1], approved: false, current: true,
      checkPlan: [{ id: "proposed-2", label: "Unit tests", does: "runs npx vitest run", direction: "should fail now and pass after the change", builtin: false, claims: ["2"] }],
      notChanging: ["The refund flow stays as it is."],
      risks: ["A slow gateway could keep a retry open for a long time."], cited: ["payments/src/charge.ts:10-24"],
      summary: { headline: "Retry failed payments", checks: ["Unit tests"] },
      requirements: [
        { id: "1", title: "Payments that fail with a timeout are retried.", criteria: [{ id: "1.1", when: "", then: "The retry waits longer each time.", taskIds: [] }] },
        { id: "2", title: "A payment is never charged twice.", criteria: [{ id: "2", when: "", then: "A payment is never charged twice.", taskIds: [] }] },
      ],
      questions: [{ questionId: "d1", text: "How many times should a payment be retried?", options: [{ optionId: "three", label: "Three times" }, { optionId: "five", label: "Five times" }], criterionId: "1.1", defaultOptionId: "three" }],
    });
    // The page's own reader draws it: a headline, the checks, two requirements and one question.
    const plan = readPlan(answer.body);
    expect(plan).toMatchObject({ headline: "Retry failed payments", checks: ["Unit tests"], estimate: undefined, runLimitUsd: undefined, tasks: [] });
    expect(plan.requirements.flatMap((one) => one.criteria.map((criterion) => criterion.id))).toEqual(["1.1", "2"]);
    expect(plan.questions[0]?.defaultOptionId).toBe("three");
  });

  it("a decision on any claim Code allows (a parent, or a third-level claim) is asked beside the criterion that claim is shown under", () => {
    const base = taskPlanAnswer(TASK);
    const content = { ...base.plan.content, claims: [{ id: "1", text: "Parent.", children: [{ id: "1.1", text: "Child.", children: [{ id: "1.1.1", text: "Grandchild." }] }, { id: "1.2", text: "Second." }] }], decisions: [
      { id: "d1", claimId: "1", question: "Q1?", options: [{ id: "a", label: "A", consequence: "x" }, { id: "b", label: "B", consequence: "y" }], recommended: "a" },
      { id: "d2", claimId: "1.1.1", question: "Q2?", options: [{ id: "a", label: "A", consequence: "x" }, { id: "b", label: "B", consequence: "y" }], recommended: "b" },
      { id: "d3", claimId: "1.2", question: "Q3?", options: [{ id: "a", label: "A", consequence: "x" }, { id: "b", label: "B", consequence: "y" }], recommended: "a" },
      { id: "d4", claimId: "9", question: "Q4?", options: [{ id: "a", label: "A", consequence: "x" }, { id: "b", label: "B", consequence: "y" }], recommended: "a" },
    ] };
    const plan = workPlan({ plan: { ...base.plan, content } });
    expect((plan["questions"] as Array<{ criterionId?: string }>).map((question) => question.criterionId)).toEqual(["1.1", "1.1", "1.2", undefined]);
  });

  it("G1204-94 the files a design changes, what could go wrong and the code its claims cite are passed on, bounded, with nothing invented", () => {
    const base = taskPlanAnswer(TASK);
    const claims = [{ id: "1", text: "Parent.", evidence: [{ kind: "code", path: "a/b.ts", startLine: 3, endLine: 3 }, { kind: "sketch", language: "ts", code: "x" }], children: [{ id: "1.1", text: "Child.", evidence: [{ kind: "code", path: "a/c.ts", startLine: 5, endLine: 9 }, { kind: "code", path: "a/b.ts", startLine: 3, endLine: 3 }] }] }];
    const served = workPlan({ plan: { ...base.plan, content: { ...base.plan.content, claims, filesChanged: ["a/b.ts", "  ", "a/c.ts", 7], risks: ["It could be slow."] } } });
    expect(served["files"]).toEqual(["a/b.ts", "a/c.ts"]);
    expect(served["risks"]).toEqual(["It could be slow."]);
    expect(served["cited"]).toEqual(["a/b.ts:3", "a/c.ts:5-9"]);
    const bare = workPlan({ plan: { ...base.plan, content: { schemaVersion: 1, title: "T", claims: [{ id: "1", text: "P." }], risks: [], filesChanged: [] } } });
    expect(bare["files"]).toBeUndefined();
    expect(bare["risks"]).toBeUndefined();
    expect(bare["cited"]).toBeUndefined();
  });

  it("an answer that is not Code's plan shape (the old flat one) shows nothing, never a half-read plan", async () => {
    const w = setUp((call) => call.path === `/v1/dev/tasks/${TASK}/plan` ? json(200, devAnswer({ headline: "flat", requirements: [{ id: "R1" }] })) : undefined);
    expect((await w.send("GET", `/v1/web/tasks/${TASK}/documents/plan`)).body).toEqual({});
  });
});

describe("a task row says whether a plan document exists (PLAN-CARD-ABSENT)", () => {
  const row = (workflow: Record<string, unknown>) => ({ taskId: TASK, title: "T", project: "p", status: "RUNNING", workflow });
  const planArtifact = { id: "plan-1", type: "plan", version: 1, sha256: "a".repeat(64) };
  it("planWritten comes from the workflow's artifact list when it is served, and is left out when it is not", () => {
    expect((workTask(row({ stage: "PLAN", state: "RUNNING", artifacts: [] }))!["workflow"] as Record<string, unknown>)["planWritten"]).toBe(false);
    expect((workTask(row({ stage: "PLAN", state: "RUNNING", artifacts: [{ ...planArtifact, type: "requirements" }] }))!["workflow"] as Record<string, unknown>)["planWritten"]).toBe(false);
    expect((workTask(row({ stage: "PLAN", state: "RUNNING", artifacts: [planArtifact] }))!["workflow"] as Record<string, unknown>)["planWritten"]).toBe(true);
    expect("planWritten" in (workTask(row({ stage: "PLAN", state: "RUNNING" }))!["workflow"] as Record<string, unknown>)).toBe(false);
  });
});

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
describe("the Work list and Home rows (audit item 7)", () => {
  // Code #1045 item 5: one detailed list read (`?detail=1`) gives each row its stage, pull requests, cost and limit. A RUNNING row missing its run uses the existing task reader;
  // closed and starting rows need no per-task reads. The rows are Code's real ones (tests/fixtures/code-core-task-routes.json `list`).
  const L = CORE_TASK_ROUTES.list;
  const coreRow = (taskId: string) => renamed((L.detailed.body["tasks"] as Obj[])[0]!, [[L.taskId, taskId]]);
  const plainCoreRow = (taskId: string) => renamed((L.plain.body["tasks"] as Obj[])[0]!, [[L.taskId, taskId]]);
  const workflowlessRow = (taskId: string) => renamed((L.workflowDetailed.body["tasks"] as Obj[])[0]!, [[L.workflowTaskId, taskId]]);

  it("one detailed list read per request (no cursor-following), with a task read only for a running row missing its run; each row carries Code's stage, pull requests, cost and limit", async () => {
    const page1 = [coreRow(id(1)), ...Array.from({ length: 48 }, (_, n) => taskListRow(id(n + 2), { status: "CLOSED" })), workflowlessRow(id(50))];
    const page2 = [taskListRow(id(51), { status: "CLOSED" })];
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? json(200, devAnswer(new URLSearchParams(call.search).get("cursor") === null ? { tasks: page1, nextCursor: "c2" } : { tasks: page2 })) : undefined);
    const answer = await w.send("GET", "/v1/web/sessions");
    expect(answer.status).toBe(200);
    const tasks = answer.body["tasks"] as Array<Record<string, unknown>>;
    expect(tasks).toHaveLength(50);
    expect(answer.body["next"]).toBe("c2");
    expect(w.calls.filter((call) => call.path === "/v1/dev/tasks").map((call) => [new URLSearchParams(call.search).get("detail"), new URLSearchParams(call.search).get("limit"), new URLSearchParams(call.search).get("cursor")])).toEqual([["1", "50", null]]);
    expect(w.calls.filter((call) => /^\/v1\/dev\/tasks\/[0-9a-f-]{36}/u.test(call.path))).toEqual([
      { method: "GET", path: `/v1/dev/tasks/${id(1)}`, search: "?events=0", body: undefined },
    ]);
    // "Show more": the app sends Code's cursor back and gets the next page, with no `next` once Code has no more.
    const more = await w.send("GET", "/v1/web/sessions?cursor=c2");
    expect((more.body["tasks"] as unknown[]).length).toBe(1);
    expect(more.body).not.toHaveProperty("next");
    // Code's upper-case pull request state is the task view's lower-case word, which the app reads.
    expect(tasks[0]).toMatchObject({ workflow: { stage: "PLAN", state: "RUNNING", revision: 1, path: "QUICK" }, pullRequests: [{ repository: "demo", number: 42, url: "https://github.com/example/demo/pull/42", state: "open" }], spent: { usd: 1.25 }, runLimit: { limitUsd: 7.5 } });
    expect(tasks[0]).not.toHaveProperty("detail");
    expect(tasks[49]).toMatchObject({ status: "STARTING", spent: { usd: 0.42 } });
    expect(tasks[49]).not.toHaveProperty("runLimit");
    const rows = readTaskList(answer.body);
    expect(rows[0]).toMatchObject({ spentUsd: 1.25, runLimitUsd: 7.5 });
    expect(workRow(rows[0]!, undefined, new Date(START))).toMatchObject({ group: "run" });
  });

  it("a pull request state Code does not name (UNKNOWN) says nothing; a merged one is the app's 'merged'", async () => {
    const row = { ...coreRow(id(1)), pullRequests: [{ repository: "demo", number: 1, url: "https://github.com/example/demo/pull/1", state: "UNKNOWN" }, { repository: "demo", number: 2, url: "https://github.com/example/demo/pull/2", state: "MERGED" }] };
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? json(200, devAnswer({ tasks: [row] })) : undefined);
    const tasks = (await w.send("GET", "/v1/web/sessions")).body["tasks"] as Array<{ pullRequests: Obj[] }>;
    expect(tasks[0]!.pullRequests).toEqual([{ repository: "demo", number: 1, url: "https://github.com/example/demo/pull/1" }, { repository: "demo", number: 2, url: "https://github.com/example/demo/pull/2", state: "merged" }]);
  });

  it("a Code without the detailed list answers its plain rows: an open SUCCEEDED row is never 'Finished' (unread); a closed one says so; a detailed row with no workflow is a plain task's", async () => {
    const plain = setUp((call) => call.path === "/v1/dev/tasks" ? json(200, devAnswer({ tasks: [{ ...plainCoreRow(id(1)), status: "SUCCEEDED" }, taskListRow(id(2), { status: "CLOSED" })] })) : undefined);
    const plainTasks = (await plain.send("GET", "/v1/web/sessions")).body["tasks"] as Array<Record<string, unknown>>;
    expect(plainTasks[0]).toMatchObject({ detail: "unread" });
    expect(plainTasks[1]).not.toHaveProperty("detail");
    const rows = readTaskList({ tasks: plainTasks });
    expect(workRow(rows[0]!, undefined, new Date(START))).toMatchObject({ group: "run", line: "Open it to see its step" });
    // Code served the detail: a plain task (no workflow) that succeeded is finished.
    const served = setUp((call) => call.path === "/v1/dev/tasks" ? json(200, devAnswer({ tasks: [{ ...workflowlessRow(id(3)), status: "SUCCEEDED" }] })) : undefined);
    const servedRows = readTaskList((await served.send("GET", "/v1/web/sessions")).body);
    expect(workRow(servedRows[0]!, undefined, new Date(START))).toMatchObject({ group: "done", line: "Finished" });
    // A SUCCEEDED row with no detail at all in a served list (Code could not read its detail): never "Finished".
    const bare = setUp((call) => call.path === "/v1/dev/tasks" ? json(200, devAnswer({ tasks: [coreRow(id(4)), { ...plainCoreRow(id(5)), status: "SUCCEEDED" }] })) : undefined);
    const bareTasks = (await bare.send("GET", "/v1/web/sessions")).body["tasks"] as Array<Record<string, unknown>>;
    expect(bareTasks[1]).toMatchObject({ detail: "unread" });
    expect(bareTasks[0]).not.toHaveProperty("detail");
  });

  it("another company's caller: Code lists none of the task, and Cloud adds nothing", async () => {
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? json(200, devAnswer(L.omarDetailed.body)) : undefined);
    expect((await w.send("GET", "/v1/web/sessions")).body).toEqual({ tasks: [] });
  });

  it("take-over: Code's PENDING answer keeps the old owner and asks the person to confirm on the app's own page", async () => {
    const requestId = randomUUID();
    const w = setUp((call) => {
      if (call.path === `/v1/dev/tasks/${TASK}/people/take-ownership`) return json(200, devAnswer(takeOwnershipPending(TASK, requestId)));
      return undefined;
    });
    const sessionId = newSessionId();
    await w.work.put({ sessionId, taskId: TASK, project: "payments", startedBy: { developerId: OTHER, name: "Ben" }, owner: { developerId: OTHER, name: "Ben" }, createdAt: new Date(START).toISOString(), revision: 1, companyId: A });
    const answer = await w.send("POST", `/v1/web/sessions/${sessionId}/take-over`, { requestId, expectedPeopleRevision: 4 });
    expect(answer).toEqual({ status: 202, body: { status: "NEEDS_CONFIRMATION", code: "REAUTH_REQUIRED", confirmUrl: `https://cloud.example.test/app/people/confirm/${TASK}.${requestId}`, changes: ["Make you the owner of this task"] } });
    expect((await w.work.get(sessionId))?.owner.developerId).toBe(OTHER);
  });

  it("once Code names the reader as the owner (they confirmed), the session names them", async () => {
    const w = setUp((call) => call.path === `/v1/dev/tasks/${TASK}` ? json(200, devAnswer({ task: { ...taskListRow(TASK, { status: "RUNNING" }), owner: { developerId: ME, name: "Ada" } } })) : undefined);
    const sessionId = newSessionId();
    await w.work.put({ sessionId, taskId: TASK, project: "payments", startedBy: { developerId: OTHER, name: "Ben" }, owner: { developerId: OTHER, name: "Ben" }, createdAt: new Date(START).toISOString(), revision: 1, companyId: A });
    const read = await w.send("GET", `/v1/web/sessions/${sessionId}`);
    expect(read.status).toBe(200);
    expect(read.body).toMatchObject({ session: { you: { owner: true } } });
    expect((await w.work.get(sessionId))?.owner).toEqual({ developerId: ME, name: "Ada" });
  });

  it("Code naming someone else as owner never moves the session to the reader", async () => {
    const w = setUp((call) => call.path === `/v1/dev/tasks/${TASK}` ? json(200, devAnswer({ task: { ...taskListRow(TASK, { status: "RUNNING" }), owner: { developerId: "f".repeat(64), name: "Cal" } } })) : undefined);
    const sessionId = newSessionId();
    await w.work.put({ sessionId, taskId: TASK, project: "payments", startedBy: { developerId: OTHER, name: "Ben" }, owner: { developerId: OTHER, name: "Ben" }, createdAt: new Date(START).toISOString(), revision: 1, companyId: A });
    await w.send("GET", `/v1/web/sessions/${sessionId}`);
    expect((await w.work.get(sessionId))?.owner.developerId).toBe(OTHER);
  });
});

describe("setup (audit items 8b, 8c, 9, 10b)", () => {
  it("the checklist reads a failed run whose output lines hold TABs, as Code sends them; other control characters are still refused", async () => {
    let lastLines: readonly string[] = SETUP_STATUS_FAILED_WITH_TABS.setupRun.failedCommand.lastLines;
    const w = setUp((call) => call.path === "/v1/dev/client/projects/alpha/setup-status" ? json(200, devAnswer({ ...SETUP_STATUS_FAILED_WITH_TABS, setupRun: { ...SETUP_STATUS_FAILED_WITH_TABS.setupRun, failedCommand: { ...SETUP_STATUS_FAILED_WITH_TABS.setupRun.failedCommand, lastLines } } })) : undefined);
    const answer = await w.send("GET", "/v1/web/projects/alpha/setup-status");
    expect(answer.status).toBe(200);
    expect((answer.body["setupRun"] as { failedCommand: { lastLines: string[] } }).failedCommand.lastLines).toEqual(["FAIL src/a.test.ts", "\texpected 1 to be 2", "\tat src/a.test.ts:4:7"]);
    expect(ProjectSetupChecklistSchema.safeParse(answer.body).success).toBe(true);
    for (const bad of ["a\u0007b", "a\u001bb", "a​b", "a\nb"]) {
      lastLines = [bad];
      expect((await w.send("GET", "/v1/web/projects/alpha/setup-status")).status, JSON.stringify(bad)).toBe(503);
    }
  });

});

describe("lessons measure, wiki build, spend limits (audit items 12a, 12b, 12d)", () => {
  it("the lessons measure reads Code's 'wired'", async () => {
    const w = setUp((call) => call.path === "/v1/dev/projects/payments/lessons/measure" ? json(200, devAnswer(LESSON_MEASURE)) : undefined, { grants: { payments: "administrator" } });
    const answer = await w.send("GET", "/v1/web/projects/payments/lessons/measure");
    expect(answer.status).toBe(200);
    expect(answer.body).toMatchObject({ revertDetection: "wired" });
  });

  it("the wiki-build panel reads a nightly refresh that paused at the upkeep limit", () => {
    const view = { ...wikiSetupBuildView({ status: "stopped", stop: "upkeep_paused", pages: 10, refreshPages: 2, agentsOn: true, aiKey: "connected", mapMade: true, planned: 12, written: 10, upkeepOn: true }, true), ...WIKI_UPKEEP_PAUSED };
    expect(buildAnswer(view)).toMatchObject({ status: "stopped", stop: "upkeep_paused", message: WIKI_UPKEEP_PAUSED.message });
  });

  it("the wiki-build panel reads a build that ended code_moved (Code 0.5.49), with Code's fixed sentence", () => {
    const message = "The code changed while the wiki build was starting, so Rovara could not read the commit it planned from. Nothing was lost. Start the build again and it will plan from the latest code.";
    const view = { ...wikiSetupBuildView({ status: "stopped", stop: "code_moved", pages: 10, refreshPages: 2, agentsOn: true, aiKey: "connected", mapMade: true, planned: 12, written: 10, upkeepOn: true }, true), stop: "code_moved", message };
    expect(buildAnswer(view)).toMatchObject({ status: "stopped", stop: "code_moved", message });
  });

  it("a company owner or admin who is not the project's admin is offered the per-task limit change Code accepts from them; a plain member is not", async () => {
    const settings = { preset: null, overrides: {}, revision: 2, updatedAt: null, updatedBy: null, resolved: {}, values: { model_budget_usd: { value: 50, origin: "company limit" } }, clamped: [] };
    const code: Code = (call) => call.path === "/v1/dev/projects/payments/settings" ? json(200, devAnswer(settings)) : undefined;
    for (const role of ["owner", "admin"] as const) expect((await setUp(code, { role }).send("GET", "/v1/web/projects/payments/spend-limits")).body).toMatchObject({ canChange: true });
    expect((await setUp(code, { role: "member", grants: { payments: "developer" } }).send("GET", "/v1/web/projects/payments/spend-limits")).body).toMatchObject({ canChange: false });
    expect((await setUp(code, { role: "member", grants: { payments: "administrator" } }).send("GET", "/v1/web/projects/payments/spend-limits")).body).toMatchObject({ canChange: true });
  });
});
