// A project's rules kept in Rovara (Code API 1.21), through Cloud: GET and PUT forwarded as the website person to Code's own route; Cloud writes nothing to the repository, refuses an invented save before
// Code, keeps the answer to its own fields, and never sends a save twice. Also the view's `overlaps` reaching the page, and the blocking rule of review findings (a note never counts as an issue to accept).
import { describe, expect, it, vi } from "vitest";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import { HOW_WE_WORK_FIELDS, howWeWorkView } from "../../packages/cloud-server/src/how-we-work-routes.js";
import { PROJECT_RULES_ANSWERS, PROJECT_RULES_ROUTES, projectRulesView } from "../../packages/cloud-server/src/project-rules-routes.js";
import { ROUTES, type RouteContext } from "../../packages/cloud-server/src/routes.js";
import { blockedReview, openFindings, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { HowWeWorkViewSchema } from "../../packages/contracts/src/how-we-work.js";

const context = (reply: object | Error, body?: unknown, params = ["payments"]) => {
  const session = { accessToken: "website-session" };
  const json = vi.fn(async () => { if (reply instanceof Error) throw reply;return reply; });
  return { ctx: { client: { json }, session, params, query: new URLSearchParams("company=foreign"), body } as unknown as RouteContext, json, session };
};
const [READ, SAVE] = PROJECT_RULES_ROUTES as [(typeof PROJECT_RULES_ROUTES)[number], (typeof PROJECT_RULES_ROUTES)[number]];
const VIEW = { version: 3, rules: [{ id: "r1", text: "Every change adds a test." }, { id: "r2", text: "Use the api formatter.", stage: "build", repo: "api" }], updatedAt: "2026-12-03T10:00:00Z", updatedBy: "Priya" };
const REQUEST = { requestId: "change-0005", expectedVersion: 3, rules: [{ id: "r1", text: "Every change adds a test." }, { text: "Name the check you ran.", stage: "build" }] };

describe("rules kept in Rovara, through Cloud", () => {
  it("registers GET and PUT on the project's rules, and nothing that reaches the repository", () => {
    expect(ROUTES.some((route) => route.method === "GET" && route.path.test("/projects/payments/rules"))).toBe(true);
    expect(ROUTES.some((route) => route.method === "PUT" && route.path.test("/projects/payments/rules"))).toBe(true);
    expect(ROUTES.some((route) => /playbook\.yaml|\/repo(sitory)?\/file/u.test(route.path.source))).toBe(false);
  });
  it("reads Code's rules as the website person, with none of the browser's query, and keeps its own fields", async () => {
    const c = context({ ...VIEW, requestId: "trace", secret: "drop" });
    const result = await READ.answer(c.ctx);
    expect(result).toEqual({ status: 200, body: VIEW });
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/app/projects/payments/rules");
  });
  it("forwards a save once, exactly as it is, to Code's own route", async () => {
    const c = context({ ...VIEW, version: 4 }, REQUEST);
    const result = await SAVE.answer(c.ctx);
    expect(result).toEqual({ status: 200, body: { ...VIEW, version: 4 } });
    expect(c.json).toHaveBeenCalledTimes(1);
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/app/projects/payments/rules", { method: "PUT", body: REQUEST });
  });
  it.each([
    { ...REQUEST, rules: [{ text: "x", from: "app" }] },
    { ...REQUEST, rules: [{ text: "x", stage: "pull_request" }] },
    { ...REQUEST, rules: [{ text: "x", repo: "Not A Repo" }] },
    { ...REQUEST, companyId: "foreign" },
    { ...REQUEST, expectedVersion: -1 },
    { requestId: "short", expectedVersion: 0, rules: [] },
    { ...REQUEST, rules: Array.from({ length: 13 }, () => ({ text: "x" })) },
  ])("refuses an invented save before Code", async (body) => {
    const c = context(VIEW, body);
    expect(await SAVE.answer(c.ctx)).toEqual(PROJECT_RULES_ANSWERS.invalid);
    expect(c.json).not.toHaveBeenCalled();
  });
  it("refuses a project name Code would never take, before Code", async () => {
    for (const route of [READ, SAVE]) {
      const c = context(VIEW, REQUEST, ["../secret"]);
      expect(await route.answer(c.ctx)).toEqual(PROJECT_RULES_ANSWERS.notFound);
      expect(c.json).not.toHaveBeenCalled();
    }
  });
  it("turns Code's not-served answers into 501 NOT_ON_CODE_YET in fixed words", async () => {
    const notYet = new CodeError(404, { error: { code: "NOT_FOUND", message: "route not found" } });
    expect(await READ.answer(context(notYet).ctx)).toEqual(PROJECT_RULES_ANSWERS.notYet);
    expect(await SAVE.answer(context(notYet, REQUEST).ctx)).toEqual(PROJECT_RULES_ANSWERS.notYet);
  });
  it("passes Code's other refusals through in Code's words", async () => {
    const stale = new CodeError(409, { error: { code: "CHANGE_STALE", message: "These rules changed since you opened them. Reload them and try again." } });
    await expect(SAVE.answer(context(stale, REQUEST).ctx)).rejects.toBe(stale);
  });
  it("refuses an unreadable read whole, and calls an unreadable 2xx save an unknown outcome, never a refusal", async () => {
    expect(await READ.answer(context({ version: "x", rules: [] }).ctx)).toEqual(PROJECT_RULES_ANSWERS.unreadable);
    const result = await SAVE.answer(context({ nonsense: true }, REQUEST).ctx);
    expect(result.status).toBe(503);
    expect(result.body).toMatchObject({ error: { code: "RUNTIME_UNAVAILABLE" } });
  });
  it("reads a stage word it does not know, as it is sent", () => {
    expect(projectRulesView({ version: 1, rules: [{ id: "r1", text: "x", stage: "future_stage" }] })).toEqual({ version: 1, rules: [{ id: "r1", text: "x", stage: "future_stage" }] });
  });
});

describe("the How we work view carries what Code now sends", () => {
  const overlaps = [{ scope: "project", note: "The repository's file and Rovara both give instructions here. The agent is told both; check they agree." }];
  const raw = { project: "payments", playbookRevision: 1, process: { kind: "builtin", agentId: "rovara-standard" }, stages: [], rules: [{ value: "x", source: "project", locked: false, from: "app", id: "r1", repo: "api" }], modelsEditable: false, overlaps };
  it("keeps `overlaps` on the way to the page", () => {
    expect(HOW_WE_WORK_FIELDS).toContain("overlaps");
    expect(howWeWorkView(raw, "payments")).toEqual(raw);
    expect(HowWeWorkViewSchema.safeParse(raw).success).toBe(true);
  });
  it("refuses a rule from a place that is neither the repo file nor Rovara", () => {
    expect(HowWeWorkViewSchema.safeParse({ ...raw, rules: [{ ...raw.rules[0], from: "elsewhere" }] }).success).toBe(false);
  });
});

describe("a review note is never an issue to accept", () => {
  const DIGEST = "a".repeat(64);
  const task = (findings: unknown[], role = "CRITIC") => ({ status: "RUNNING", workflow: { stage: "REVIEW", state: "BLOCKED", revision: 4, candidate: { digest: DIGEST }, reviews: [{ role, status: "FINDINGS", candidateDigest: DIGEST, findings }] } }) as unknown as CodeTask;
  const serious = { origin: "INTRODUCED", severity: "MEDIUM", text: "Double charge on retry." }, note = { origin: "INTRODUCED", severity: "LOW", blocking: false, text: "A clearer name." };
  it("counts and lists only the serious findings as open", () => {
    expect(openFindings(task([serious, note])).map((finding) => finding.text)).toEqual([serious.text]);
    expect(blockedReview(task([serious, note]))?.reason).toContain("Reviews found 1 issue");
  });
  it("keeps a HIGH finding and any security finding serious, whatever the reviewer's flag says", () => {
    expect(openFindings(task([{ ...note, severity: "HIGH" }])).length).toBe(1);
    expect(openFindings(task([note], "SECURITY")).length).toBe(1);
  });
});
