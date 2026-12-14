// @vitest-environment jsdom
// Review tests (lead 4 Opus, WIRING-2+3 at 2fb988b47): pins three guards whose single-line mutants survived the lane's suites.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { createDecisionsApi, readDecisions } from "../../packages/ui/src/api/decisions.js";
import "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";

const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const confirmUrl = "https://cell.example/v1/app/approve/apr_aaaaaaaaaaaaaaaaaaaa";
const decisionFor = (operation: "approve" | "changes" | "reject") => readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views[operation === "reject" ? "approve_dependency" : "approve_plan_with_choices"]))[0]!;
function press(host: ReturnType<typeof fakeHost>["host"], operation: "approve" | "changes" | "reject", decision: ReturnType<typeof decisionFor>) {
 const me = meFixture(), identity = { orgId: me.org.orgId, developerId: me.developer.id }, api = createDecisionsApi(host);
 return operation === "approve" ? api.approve(decision, undefined, undefined, undefined, identity) : operation === "changes" ? api.requestChanges(decision, "Please add a regression") : api.reject(decision, "not_now");
}

// 202 needs_confirmation keeps THE SAME request: the frozen decision lock holds exactly the requestId that went on the wire (a fresh id would orphan the server's pending confirmation).
it.each(["approve", "changes", "reject"] as const)("a 202 confirmation to %s keeps the sent requestId in the shared decision lock", async operation => {
 const decision = decisionFor(operation), me = meFixture();
 const f = fakeHost(async r => r.path === "/v1/app/me" ? { status: 200, body: me } : { status: 202, body: { cardId: decision.card.id, outcome: "needs_confirmation", confirmUrl } });
 expect(await press(f.host, operation, decision)).toMatchObject({ kind: "needs_confirmation", confirmUrl });
 const posts = f.request.mock.calls.filter(([r]) => r.method === "POST");
 expect(posts).toHaveLength(1);
 const sent = (posts[0]![0].body as { requestId: string }).requestId;
 const lock = f.storage.get(`rv:decision-approval:${me.org.orgId}:${me.developer.id}:${decision.card.id}`);
 expect(lock).toBeTruthy();
 expect((JSON.parse(lock!) as { requestId: string; body: { requestId: string } }).requestId).toBe(sent);
 expect((JSON.parse(lock!) as { requestId: string; body: { requestId: string } }).body.requestId).toBe(sent);
});

// The decision catches use the ROUTE-BOUND classifier: a 4xx that is not an audited final refusal for THIS route stays unknown with the lock kept.
// IDEMPOTENCY_CONFLICT is final on no decision route; CHANGE_STALE is final on the document gate but NOT on a dependency card's reject.
it.each([["approve", "IDEMPOTENCY_CONFLICT"], ["changes", "IDEMPOTENCY_CONFLICT"], ["reject", "CHANGE_STALE"]] as const)("a non-final 4xx (%s, %s) is APPROVAL_UNKNOWN with the lock kept, never the server's refusal", async (operation, code) => {
 const decision = decisionFor(operation), me = meFixture(), identity = { orgId: me.org.orgId, developerId: me.developer.id };
 const f = fakeHost(async r => r.path === "/v1/app/me" ? { status: 200, body: me } : { status: 409, body: { error: { code, message: "Server words" } } });
 await expect(press(f.host, operation, decision)).rejects.toMatchObject({ code: "APPROVAL_UNKNOWN" });
 expect(await createDecisionsApi(f.host).hasUnknownApproval(decision, identity)).toBe(true);
 expect(f.request.mock.calls.filter(([r]) => r.method === "POST")).toHaveLength(1);
});
