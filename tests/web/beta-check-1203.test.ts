// @vitest-environment jsdom
// Beta check 1203 (web): the evidence open never turns Approve into Check, claims read from the document the card approves, the plan check's points under "Why this needs a look",
// no bare task maximum as "limit" before approval, stale step lines left out, Quick words, two-line sidebar titles with the whole title on hover.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import type { SessionActivityItem } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { DecisionCard, EVIDENCE_NOT_RECORDED_WORDS, type DecisionCardActions } from "../../packages/ui/src/design/DecisionCard.js";
import { DecisionProblems } from "../../packages/ui/src/design/DecisionProblems.js";
import { planCheckPointsOf, planCheckPointWords } from "../../packages/ui/src/design/plan-check-points.js";
import { ApprovalContext, requirementLines } from "../../packages/ui/src/screens/session/stream/ApprovalContext.js";
import { costLine } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import { planApproved } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { groupActivity } from "../../packages/ui/src/screens/session/stream/meta-groups.js";
import { plainEventText, shownParts, supersededStepLines, toolSummary, withoutPlanFence } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { Sidebar } from "../../packages/ui/src/shell/Sidebar.js";
import { readTaskList, workRows } from "../../packages/ui/src/api/work.js";
import { NOW, task } from "./support/work-fixture.js";
import { navFixture } from "./support/fixtures.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const planCard = () => readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views["approve_plan_with_choices"]))[0]!;
const AT = "2026-12-03T10:00:00.000Z";

const actionsOf = (overrides: Partial<DecisionCardActions> = {}): DecisionCardActions => ({
 onOpenEvidence: async () => undefined, onApprove: async () => ({ kind: "decided", outcome: "approved" }), onReject: async () => ({ kind: "decided", outcome: "rejected" }), onStale: () => undefined, ...overrides,
});
const draw = (decision: ReturnType<typeof planCard>, actions: DecisionCardActions) => renderUi(h(AppHostProvider, { host: fakeHost(async () => ({ status: 200, body: {} })).host, children: h(MantineDesktopArea, { children: h(MemoryRouterLike, { children: h(DecisionCard, { decision, actions }) }) }) }));
function MemoryRouterLike({ children }: { children: React.ReactNode }) {
 const router = createMemoryRouter([{ path: "*", element: children }], { initialEntries: ["/"] });
 return h(RouterProvider, { router });
}

it("G1203-25 a failed evidence open says so in plain words and leaves Approve as Approve", async () => {
 const base = planCard();
 const decision = { ...base, card: { ...base.card, risk: "medium" as const, friction: { expandEvidenceFirst: true, secondPerson: false } } };
 const view = draw(decision, actionsOf({ onOpenEvidence: async () => { throw new ApiError(409, "APPROVAL_UNKNOWN", "Rovara didn't confirm this yet. Check this decision before trying again."); } }));
 const panel = document.querySelector("details.rv-decision-panel") as HTMLDetailsElement;
 expect(panel).not.toBeNull();
 panel.open = true;
 fireEvent(panel, new Event("toggle"));
 await waitFor(() => expect(document.body.textContent).toContain(EVIDENCE_NOT_RECORDED_WORDS));
 expect(screen.queryByRole("button", { name: "Check" })).toBeNull();
 expect(screen.getAllByRole("button", { name: /^Approve/ }).length).toBeGreaterThan(0);
 view.unmount();
});

it("G1203-26 shortens a long claim and lists the first three requirements", () => {
 const long = "x".repeat(300), req = (id: string, title: string) => ({ id, title, criteria: [] });
 const { lines } = requirementLines([req("1", long), req("2", "b"), req("3", "c"), req("4", "d")]);
 expect(lines[0]!.length).toBe(140);
 expect(lines[0]!.endsWith("…")).toBe(true);
 expect(lines.slice(1)).toEqual(["2 b", "3 c", "and 1 more"]);
});

it("W1211-29 the requirements card lists each requirement's sub-lines and says how many lines are approved", () => {
 const { lines, count } = requirementLines([
  { id: "1", title: "A /health route answers 200.", criteria: [{ id: "1.1", when: "", then: "It needs no database.", taskIds: [] }] },
  { id: "2", title: "A test covers it.", criteria: [{ id: "2.1", when: "the suite runs", then: "the test passes", taskIds: [] }] },
 ]);
 expect(lines).toEqual(["1 A /health route answers 200.", "1.1 It needs no database.", "2 A test covers it.", "2.1 When the suite runs, the test passes"]);
 expect(count).toBe("2 requirements, 4 lines");
});

it("G1203-26 reads the requirements document for a requirements card (a Full task has no plan yet)", async () => {
 const requirements = readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views["approve_plan_with_choices"]))[0]!;
 const decision = { ...requirements, card: { ...requirements.card, kind: "approve_requirements" as const, id: "approve_requirements:" + requirements.card.id.split(":")[1]! } };
 const taskId = "11111111-1111-4111-8111-111111111111";
 const f = fakeHost(async r => r.path.endsWith("/documents/requirements")
  ? { status: 200, body: { taskId, document: "requirements", version: 1, approved: false, current: true, summary: { headline: "R", checks: [] }, requirements: [{ id: "1", title: "Names stay in order", criteria: [{ id: "1", when: "", then: "Names stay in order", taskIds: [] }] }, { id: "2", title: "The count is shown", criteria: [{ id: "2", when: "", then: "The count is shown", taskIds: [] }] }] } }
  : { status: 404, body: {} });
 const query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(ApprovalContext, { session: { money: undefined } as never, task: { taskId, runEstimate: undefined } as never, decision }) }) }) }));
 await waitFor(() => expect(document.body.textContent).toContain("Names stay in order"));
 expect(document.body.textContent).toContain("The count is shown");
 expect(f.request.mock.calls.some(([r]) => r.path.endsWith("/documents/plan"))).toBe(false);
 view.unmount();query.clear();
});

it("G1203-23 reads the plan check's points tolerantly and renders none until Code sends them", () => {
 expect(planCheckPointsOf({})).toEqual([]);
 expect(planCheckPointsOf({ planPoints: "x" })).toEqual([]);
 const points = planCheckPointsOf({ planPoints: [{ text: "No command runs the change.", severity: "blocking", claimId: "1.2", claim: "The change runs" }, { text: "  ", severity: "note" }, { severity: "note" }, { text: "No CI checks.", severity: "note" }] });
 expect(points.map(planCheckPointWords)).toEqual(["Must fix: No command runs the change.", "Worth a look: No CI checks."]);
 expect(points[0]!.claim).toBe("The change runs");
 expect(points[0]!.claimId).toBe("1.2");
 const none = renderUi(h(MantineDesktopArea, { children: h(DecisionProblems, { details: [], tab: undefined, skipReasons: true }) }));
 expect(document.querySelector("[data-testid=decision-problems]")).toBeNull();
 none.unmount();
 const some = renderUi(h(MantineDesktopArea, { children: h(DecisionProblems, { details: [], tab: undefined, skipReasons: true, points }) }));
 expect(document.body.textContent).toContain("Why this needs a look");
 expect(document.body.textContent).toContain("Must fix: No command runs the change.");
 some.unmount();
});

it("G1203-27 (1204U: planning limit) names the number as the planning limit before the plan is approved, never as the limit", () => {
 const estimate = { lowUsd: 1, highUsd: 3, runLimitUsd: 50 };
 expect(costLine(undefined, estimate)).toContain("limit $50.00");
 expect(costLine(undefined, estimate, false)).toContain("planning limit $50.00");
 expect(costLine(undefined, estimate, false)).not.toMatch(/(^|[^g] )limit \$50/u);
 expect(planApproved({ card: { kind: "approve_requirements" } } as never)).toBe(false);
 expect(planApproved({ card: { kind: "approve_plan" } } as never)).toBe(false);
 expect(planApproved({ card: { kind: "merge" } } as never)).toBe(true);
 expect(planApproved(undefined)).toBe(true);
});

it("G1203-29 leaves out a step's waiting or running line once a later line of that step replaced it", () => {
 const lines = ["Prepare · accepted", "Prepare · running", "Task · accepted", "Prepare · succeeded", "Task · failed", "Task · accepted", "Some note"];
 expect([...supersededStepLines(lines)].sort()).toEqual([0, 1, 2]);
 const step = (operationId: string, status: string, sequence: number): SessionActivityItem => ({ kind: "step", operationId, sequence, at: AT, label: "prepare", status });
 const entries = groupActivity([step("op-1", "ACCEPTED", 0), step("op-1", "SUCCEEDED", 1)], new Set());
 expect(entries).toHaveLength(1);
 const only = entries[0]!;
 expect(only.kind === "item" && only.item.kind === "step" && only.item.status).toBe("SUCCEEDED");
});

it("G1203-31 words a Quick task's plan as a plan, never as a spec", () => {
 const quick = (stage: string, state: string) => workRows(readTaskList({ tasks: [task("11111111-1111-4111-8111-111111111111", "Fix a typo", { workflow: { stage, state, revision: 3, path: "QUICK" } }, stage, state)] }), [], NOW)[0]!;
 expect(quick("PLAN_REVIEW", "WAITING").line).toBe("Plan ready for review");
 expect(quick("PLAN_REVIEW", "WAITING").need).toBe("Review plan");
 expect(quick("PLAN", "RUNNING").line).toBe("Working on the plan");
 const full = workRows(readTaskList({ tasks: [task("22222222-2222-4222-8222-222222222222", "Rebuild it", {}, "PLAN_REVIEW", "WAITING")] }), [], NOW)[0]!;
 expect(full.line).toBe("Plan ready for review");
});

it("G1203-32 gives each sidebar task two lines and its whole title on hover", async () => {
 const titles = ["Append the line \"B1\" to the README and then run the whole suite", "Append the line \"B2\" to the README and then run the whole suite"];
 const f = fakeHost(async r => r.path === "/v1/app/sessions" ? { status: 200, body: { tasks: titles.map((title, index) => task("3333333" + String(index) + "-3333-4333-8333-333333333333", title, {}, "IMPLEMENT", "RUNNING", 5 + index)) } } : { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } });
 const query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(Sidebar, { nav: navFixture() }) }) }) }));
 const link = await screen.findByTitle(titles[1]!);
 expect(link.querySelector("[data-line-clamp]")).not.toBeNull();
 expect(screen.getByTitle(titles[0]!)).toBeTruthy();
 view.unmount();query.clear();
});

it("G1203-30 words the activity for a person", () => {
 expect(toolSummary("submit_understanding", "{}")).toBe("Shared its understanding of the request");
 expect(toolSummary("submit_plan", "{}")).toBe("Handed in the plan");
 expect(toolSummary("find", "{\"pattern\":\"**/*\"}")).toBe("Looked through the project's files");
 expect(toolSummary("grep", "{\"pattern\":\"TODO\"}")).toBe("Searched for TODO");
 expect(toolSummary("read", "{\"path\":\"/mnt/workspace/repo/web/src/a.ts\"}", new Map([["web", undefined]]))).toBe("Read src/a.ts");
 expect(toolSummary("read", "{\"path\":\"/mnt/workspace/notes.md\"}")).toBe("Read notes.md");
 expect(plainEventText("Dispatching task to the worker")).toBe("Handing the work to the agent.");
 const message = "Here is the plan.\n\n```agentx-plan\n{\"claims\":[]}\n{\"tasks\":[]}\n```";
 expect(shownParts(message)).toEqual([{ kind: "prose", text: "Here is the plan." }]);
 expect(shownParts("{\"claims\":[" + "x".repeat(200) + "]}")).toEqual([]);
 expect(withoutPlanFence(message)).toBe("Here is the plan.");
});
