// One-plan 6.2 (shell lane): Cloud's read of the project profile for the Setup tab. Code owns the profile and who may read it; Cloud checks the person can see the project,
// passes a profile that reads, and answers a Code that does not serve it yet (or sends something that is not a profile) as 501 NOT_ON_CODE_YET, never a guess.
import { describe, expect, it } from "vitest";
import { ROUTES, type RouteContext } from "../../packages/cloud-server/src/routes.js";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";

const PATH = "/projects/payments/profile";
const PROFILE = { projectId: "payments", version: 2, updatedAt: "2026-12-10T12:00:00.000Z", units: [{ path: ".", language: ["TypeScript"], read: { state: "verified", source: "scan" }, app: { state: "missing", source: "scan", gap: { why: "DATABASE_URL is read at start.", fix: { id: "add_secret", label: "Add DATABASE_URL", allowed: true } } } }] };
function context(answer: () => unknown, projects: Array<{ name: string; access: string }> = [{ name: "payments", access: "member" }]) {
  const calls: string[] = [];
  const value = {
    client: { json: async (_session: unknown, path: string) => { calls.push(path); return answer(); }, access: async () => ({ developerId: "person", displayName: "Person", administrator: false, projects, notices: [] }) },
    session: { accessToken: "t", access: { developerId: "person", displayName: "Person", administrator: false, projects, notices: [] } },
    params: ["payments"], query: new URLSearchParams(), method: "GET",
  } as unknown as RouteContext;
  const route = ROUTES.find(row => row.method === "GET" && row.path.test(PATH));
  if (route === undefined) throw new Error("profile route missing");
  return { answer: () => route.answer(value), calls };
}

describe("GET /projects/<p>/profile", () => {
  it("reads Code's profile as the person and passes it on", async () => {
    const c = context(() => PROFILE);
    expect(await c.answer()).toEqual({ status: 200, body: PROFILE });
    expect(c.calls).toEqual(["/v1/dev/projects/payments/profile"]);
  });
  it.each([404, 501])("a Code that does not serve it (%i) is a calm 501 NOT_ON_CODE_YET", async status => {
    const c = context(() => { throw new CodeError(status, { error: { code: "NOT_FOUND", message: "route not found" } }); });
    expect(await c.answer()).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET" } } });
  });
  it("an answer that is not a profile is never passed on", async () => {
    const c = context(() => ({ projectId: "payments", units: "everything works" }));
    expect(await c.answer()).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET" } } });
  });
  it("a project the person cannot see is not found, and Code's profile is not asked", async () => {
    const c = context(() => PROFILE, []);
    expect((await c.answer()).status).toBe(404);
    expect(c.calls).toEqual([]);
  });
  it("another Code failure is not hidden as 'not checked'", async () => {
    const c = context(() => { throw new CodeError(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "x" } }); });
    await expect(c.answer()).rejects.toBeInstanceOf(CodeError);
  });
});
