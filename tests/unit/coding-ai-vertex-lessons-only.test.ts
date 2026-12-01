// AI-STORES V3-5b: Coding AI (the company's `_learning` document) takes Vertex AI beside the four keys, tested by the gateway before it is sealed, and says that Gemini and Vertex
// serve lessons only until agents can run on them (V3-6). Company admins only; a project never sees it.
import { beforeAll, describe, expect, it } from "vitest";
import { denyNetwork } from "./model-gateway-no-network.js";
import { A, ISS, world, write } from "./product-ai-world.js";
import { LEARNING_OWNER } from "@preplabsai/rovara-gateway-client/product-keys";
beforeAll(denyNetwork);

const PATH = "/org/learning-ai";
const FORM = { projectId: "acme-evals", location: "us-central1", audience: "//iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/rovara-pool/providers/rovara-aws", serviceAccount: null as string | null };
const ROLE = "arn:aws:iam::210987654321:role/RovaraVertexFederation-beta";

describe("Coding AI: Vertex AI and the lessons-only words", () => {
  it("lists Vertex beside the keys, and says Gemini and Vertex serve lessons only for now", async () => {
    const w = world({ vertexCheck: async () => "ok", vertexFederationRoleArn: ROLE });
    const read = (await w.call(await w.signIn("ada"), "GET", PATH)).body;
    expect(read).toMatchObject({ vertex: { connected: false }, lessonsOnly: ["gemini", "vertex"], lessonsOnlyWords: "Lessons only for now. Rovara's agents can't run on this yet.", vertexSetup: { awsAccountId: "210987654321", roleName: "RovaraVertexFederation-beta", companyId: A } });
  });

  it("a company admin connects Vertex (tested first), rotates it and removes it; lessons count it as a provider; audited by name", async () => {
    const asked: string[] = [];
    const w = world({ vertexCheck: async (cid) => { asked.push(cid); return "ok"; }, company: true });
    const ada = await w.signIn("ada");
    await w.setCompanySettings(A, (s) => { s.featureGates["lessons"] = true; s.budgets.companyMonthlyUsdMicros = 50_000_000; s.budgets.learningMonthlyUsdMicros = 5_000_000; });
    const put = await w.call(ada, "PUT", `${PATH}/vertex`, write(0, FORM));
    expect(put.status, put.raw).toBe(200);
    expect(put.body).toMatchObject({ vertex: { connected: true, projectId: "acme-evals", location: "us-central1" }, pausedNow: [] });
    expect(asked).toEqual([A]);
    expect((await w.store.view(ISS, A, LEARNING_OWNER)).sources.map((s) => s.provider)).toEqual(["vertex"]);
    expect((await w.call(ada, "PUT", `${PATH}/vertex`, write(1, { ...FORM, location: "europe-west4" }))).body).toMatchObject({ vertex: { location: "europe-west4" } });
    const removed = await w.call(ada, "DELETE", `${PATH}/vertex`, write(2));
    expect(removed.body).toMatchObject({ vertex: { connected: false }, vertexRemovedUntil: expect.any(Number) as number });
    expect((await w.audit.read(A, { max: 50 })).rows.map((r) => `${r.action} ${r.subject}`).sort()).toEqual(["learning_ai.vertex.connected learning_ai:vertex", "learning_ai.vertex.removed learning_ai:vertex", "learning_ai.vertex.rotated learning_ai:vertex"]);
  });

  it("the gateway's test decides: refused, too open and unavailable save nothing, each in its own words with the setup-step reason", async () => {
    for (const [result, status, reason] of [["refused", 400, "vertex_refused"], ["too_open", 400, "vertex_too_open"], ["unavailable", 503, "vertex_unavailable"]] as const) {
      const w = world({ vertexCheck: async () => result });
      const ada = await w.signIn("ada");
      const put = await w.call(ada, "PUT", `${PATH}/vertex`, write(0, FORM));
      expect(put.status, result).toBe(status);
      expect((put.body.error as { reason?: string }).reason).toBe(reason);
      expect((await w.call(ada, "GET", PATH)).body).toMatchObject({ revision: 0, vertex: { connected: false } });
    }
  });

  it("refuses a form that is not the shape, a body with extra fields, and anyone but a company admin (a project admin included)", async () => {
    const w = world({ vertexCheck: async () => "ok" });
    const ada = await w.signIn("ada"); const pam = await w.signIn("pam");
    expect((await w.call(ada, "PUT", `${PATH}/vertex`, write(0, { ...FORM, projectId: "BAD" }))).status).toBe(400);
    expect((await w.call(ada, "PUT", `${PATH}/vertex`, write(0, { ...FORM, extra: 1 }))).status).toBe(400);
    expect((await w.call(pam, "PUT", `${PATH}/vertex`, write(0, FORM))).status).toBe(403);
    expect((await w.call(pam, "DELETE", `${PATH}/vertex`, write(0))).status).toBe(403);
  });

  it("a project never sees it: the company's Vertex is not the project's", async () => {
    const w = world({ vertexCheck: async () => "ok" });
    const ada = await w.signIn("ada"); const pam = await w.signIn("pam");
    expect((await w.call(ada, "PUT", `${PATH}/vertex`, write(0, FORM))).status).toBe(200);
    expect((await w.call(pam, "GET", "/projects/web/product-ai")).body).toMatchObject({ vertex: { connected: false } });
  });
});
