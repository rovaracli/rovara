import { describe, expect, it } from "vitest";
import { LocalFunnelStore, confirmProof, identifyFunnel, observeRoute, pilotRoster, proofReceipt, withFunnel, type FunnelEvent } from "../../packages/cloud-server/src/funnel.js";
import { pilotReport } from "../../packages/cloud-server/src/funnel-report.js";

const now = Date.now(), day = 86_400_000;
const companyId = "org_" + "c".repeat(20), owner = "a".repeat(64), teammate = "b".repeat(64);
const one = companyId + ":" + owner, pair = one + "," + companyId + ":" + teammate;
describe("pilot measurement", () => {
  it("rejects an entire malformed roster, duplicate or wildcard", () => {
    for (const invalid of [undefined, "", one + ",*", one + "," + one, pair + " ", companyId + ":*", owner]) expect(pilotRoster(invalid).size).toBe(0);
    expect(pilotRoster(pair).size).toBe(2);
  });

  it("activates only the initiator, while counting authorized pilot inspection separately", async () => {
    const store = new LocalFunnelStore(), options = { secret: "sample", store, pilots: pilotRoster(pair) };
    const origin = "https://example.test";
    const req = { method: "POST", path: "/v1/funnel", headers: { origin, "content-type": "application/json" }, query: new URLSearchParams(), body: '{"event":"allow"}' };
    const consent = await withFunnel(options, req, origin, true, now, async () => undefined);
    const cookie = consent!.cookies![0]!.split(";")[0]!;
    const task = "example", view = { id: task, version: 1, source: { kind: "web", requestedBy: { id: owner } }, checked: { candidate: "1".repeat(64), rows: [0] }, proof: { checks: [{ name: "check", result: "pass" }] } };
    const act = async (developerId: string, cb: () => void | Promise<void>) => withFunnel(options, { ...req, path: "/v1/web/actions", headers: { cookie } }, origin, true, now, async () => {
      identifyFunnel({ developerId, companyId, administrator: false, displayName: "actor", companyRole: "member", projects: [], notices: [] });await cb();return undefined;
    });
    await act(owner, () => observeRoute("POST", "/projects/sample/code", {}, { status: 201, body: { task: { taskId: task } } }));
    for (const reader of [owner, teammate, "d".repeat(64)]) {
      let tickets: string[] = [];
      await act(reader, () => { tickets = proofReceipt(view, reader).map(row => row.ticket); });
      expect(tickets).toHaveLength(reader === owner || reader === teammate ? 1 : 0);
      await act(reader, () => confirmProof(view, reader, tickets));
    }
    const events = [...store.events.values()];
    expect(events.filter(row => row.event === "activation_confirmed").map(row => row.cohort)).toEqual(["pilot"]);
    expect(events.filter(row => row.event === "evidence_viewed")).toHaveLength(2);
    for (const raw of [companyId, owner, teammate]) expect(JSON.stringify(events)).not.toContain(raw);
  });

  it("requires two humans, three evidenced tasks and two UTC days together in the last seven days", () => {
    const make = (id: string, task: string, age: number, extra: Partial<FunnelEvent> = {}): FunnelEvent => ({
      id, task, at: new Date(now - age * day).toISOString(), event: "evidence_viewed", outcome: "fail", person: "a", company: "one", candidate: "c", check: "k",
      expiresAt: now / 1000 + 100, journey: "j", cohort: "pilot", source: "direct", surface: "app", ...extra,
    });
    const rows = [make("1", "t1", 1), make("2", "t2", 1), make("3", "t3", 0)];
    const count = (...items: FunnelEvent[]) => pilotReport(items, new Date(now)).qualifiedCompanies;
    for (const event of ["decision_answered", "task_accepted", "evidence_viewed"] as const) expect(count(...rows, make("4", "t1", 0, { event, person: "b" }))).toBe(1);
    const other = make("4", "t1", 0, { event: "decision_answered", person: "b" });
    expect(count(...rows)).toBe(0);
    for (const cohort of ["synthetic", "internal", "returning", "invited", "self_serve"] as const) expect(count(...rows, { ...other, cohort })).toBe(0);
    expect(count(...rows, { ...other, company: "two" })).toBe(0);
    expect(count(...rows, { ...other, event: "auth_completed" })).toBe(0);
    for (const third of [make("3", "t1", 0), make("3", "t3", 1), make("3", "t3", 7), make("3", "t3", 0, { event: "check_recorded" })]) {
      expect(count(rows[0]!, rows[1]!, third, other)).toBe(0);
    }
  });
});
