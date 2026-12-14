// GET READY LOCAL AWS (12-13): Cloud hands the Setup tab Code's `localAws` line (state, engine, services, one sentence) and nothing else of Code's test-environment answer; it adds no rule of its own.
import { describe, expect, it, vi } from "vitest";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import { LOCAL_AWS_ROUTES } from "../../packages/cloud-server/src/environment-routes.js";
import { ROUTES, type RouteContext } from "../../packages/cloud-server/src/routes.js";

const [LOCAL_AWS] = LOCAL_AWS_ROUTES as [(typeof LOCAL_AWS_ROUTES)[number]];
const context = (reply: unknown, params: string[] = ["payments"]) => {
  const session = { accessToken: "person" }, json = vi.fn(async () => { if (typeof reply === "function") return (reply as () => never)(); return reply; });
  return { ctx: { client: { json }, session, params, query: new URLSearchParams(""), body: undefined } as unknown as RouteContext, json, session };
};
const available = { state: "available", engine: "1.0.1222", services: ["s3", "dynamodb", "sqs"], notServed: [], words: "Rovara local AWS (AWS Emulator 1.0.1222) is available: Get ready and a task's checks run a test against a local copy of AWS, with no AWS account. For this project: S3, DynamoDB, SQS." };

describe("the local AWS route", () => {
  it("is registered", () => {
    expect(ROUTES.some(route => route.method === "GET" && route.path.test("/projects/payments/environment/local-aws"))).toBe(true);
  });
  it("asks Code's test-environment answer as the person and hands on only `localAws`, unknown members of it included", async () => {
    const c = context({ project: "payments", enabled: true, approved: { revision: 3 }, localAws: { ...available, fromANewerCode: 1 } });
    const answer = await LOCAL_AWS.answer(c.ctx);
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/app/projects/payments/test-environment");
    expect(answer).toEqual({ status: 200, body: { localAws: { ...available, fromANewerCode: 1 } } });
  });
  it("an answer with no localAws (an older Code) is an empty 200; a state this copy does not know reads not_available", async () => {
    expect(await LOCAL_AWS.answer(context({ project: "payments", enabled: true }).ctx)).toEqual({ status: 200, body: {} });
    const odd = await LOCAL_AWS.answer(context({ localAws: { state: "from_the_future", words: "x" } }).ctx);
    expect((odd.body as { localAws: { state: string; services: string[] } }).localAws).toMatchObject({ state: "not_available", services: [] });
  });
  it("an answer that is not an answer is a 502, never a guess; Code's refusal passes through; a project name that cannot be one never reaches Code", async () => {
    expect((await LOCAL_AWS.answer(context("nope").ctx)).status).toBe(502);
    await expect(LOCAL_AWS.answer(context(() => { throw new CodeError(404, { error: { code: "NOT_FOUND", message: "no" } }); }).ctx)).rejects.toMatchObject({ status: 404 });
    const bad = context(available, ["../x"]);
    expect((await LOCAL_AWS.answer(bad.ctx)).status).toBe(404);
    expect(bad.json).not.toHaveBeenCalled();
  });
});
