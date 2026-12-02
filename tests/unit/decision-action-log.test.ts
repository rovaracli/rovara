// APPROVE-STUCK-1201: a decision write that ended without a final answer left nothing in Cloud's logs. Each decision POST now logs one fixed-shape line: action, card kind, Code's status and its error code.
import { describe, expect, it, vi } from "vitest";
import { ROUTES, type RouteContext } from "../../packages/cloud-server/src/routes.js";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";

const requestId = "22222222-2222-4222-8222-222222222222", subject = "11111111-1111-4111-8111-111111111111";
async function press(action: string, outcome: () => Promise<unknown>) {
  const log = vi.fn<(event: Record<string, unknown>) => void>(), json = vi.fn(outcome);
  const route = ROUTES.find(r => r.method === "POST" && r.path.test(`/decisions/approve_plan/${subject}/${action}`))!;
  const params = route.path.exec(`/decisions/approve_plan/${subject}/${action}`)!.slice(1);
  const context = { client: { json }, session: {}, params, query: new URLSearchParams(), body: { requestId, shownDigest: "d".repeat(64) }, log } as unknown as RouteContext;
  let result: unknown, failure: unknown;
  try { result = await route.answer(context); } catch (error) { failure = error; }
  return { log, result, failure };
}

describe("decision write logging", () => {
  it("logs the status and Code's error code of a 5xx, and rethrows it unchanged", async () => {
    const error = new CodeError(503, { error: { code: "UNAVAILABLE", message: "token=SECRET-VALUE try later" } });
    const s = await press("approve", async () => { throw error; });
    expect(s.failure).toBe(error);
    expect(s.log.mock.calls).toEqual([[{ event: "cloud.decision_action", action: "approve", kind: "approve_plan", status: 503, code: "UNAVAILABLE" }]]);
    expect(JSON.stringify(s.log.mock.calls)).not.toMatch(/SECRET-VALUE|11111111|dddddddd/u);
  });
  it("logs a refusal, an unreadable error body and a failure that is not Code's answer (a timeout) as fixed words", async () => {
    expect((await press("approve", async () => { throw new CodeError(409, { error: { code: "CHANGE_STALE" } }); })).log.mock.calls[0]![0]).toMatchObject({ status: 409, code: "CHANGE_STALE" });
    const odd = (await press("reject", async () => { throw new CodeError(502, "<html>bad gateway</html>"); })).log.mock.calls[0]![0];
    expect(odd).toEqual({ event: "cloud.decision_action", action: "reject", kind: "approve_plan", status: 502, code: "UNKNOWN" });
    const timeout = Object.assign(new Error("took 30000 ms for the person's task"), { name: "TimeoutError" });
    expect((await press("approve", async () => { throw timeout; })).log.mock.calls[0]![0]).toEqual({ event: "cloud.decision_action", action: "approve", kind: "approve_plan", status: 0, code: "TimeoutError" });
  });
  it("logs a final answer with its status and no code", async () => {
    const s = await press("approve", async () => ({ cardId: `approve_plan:${subject}`, outcome: "approved" }));
    expect(s.result).toMatchObject({ status: 200 });
    expect(s.log.mock.calls).toEqual([[{ event: "cloud.decision_action", action: "approve", kind: "approve_plan", status: 200 }]]);
  });
});
