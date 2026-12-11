// @vitest-environment jsdom
// CLOUD-UX-1207 item 1: the Work list preview of a task waiting at "Approve the requirements" (or the design) never shows a plan error.
// There is no plan to read yet at those decisions, so a plan read that fails (or is absent) must not become "Plan unavailable / Read the plan again".
import { afterEach, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { readTaskList, workRows } from "../../packages/ui/src/api/work.js";
import { TaskPane, planNotExpectedYet } from "../../packages/ui/src/screens/work/TaskPane.js";
import { documentDecisionKind } from "../../packages/ui/src/screens/work/DocumentReadyNote.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { CARDS, EVENTS, ID, NOW, PROOF, decisionsView, task } from "./support/work-fixture.js";

const closers: Array<() => void> = [];
afterEach(() => { while (closers.length > 0) closers.pop()!(); });

const kindCard = (kind: "approve_requirements" | "approve_design" | "approve_plan") => ({ ...CARDS[0]!, kind, id: `${kind}:${ID.plan}` });
const taskAt = (extra: Record<string, unknown> = {}) => task(ID.plan, "Add a retry to the billing webhook", { sessionId: "ses_aaaaaaaaaaaaaaaaaaaa", workflow: { stage: "PLAN_REVIEW", state: "WAITING", revision: 4, path: "STANDARD", ...extra } }, "PLAN_REVIEW", "WAITING", 2);
const rowOf = (kind: Parameters<typeof kindCard>[0], extra: Record<string, unknown> = {}) => workRows(readTaskList({ tasks: [taskAt(extra)] }), readDecisions(DecisionCardsViewReaderSchema.parse(decisionsView([kindCard(kind)]))), NOW)[0]!;

function peek(kind: Parameters<typeof kindCard>[0], planAnswer: () => never, extra: Record<string, unknown> = {}) {
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (request.path.endsWith("/documents/plan")) return planAnswer();
  if (request.path.endsWith("/evidence")) return { status: 200, body: PROOF };
  if (request.path.endsWith("/events")) return { status: 200, body: EVENTS };
  if (request.path.endsWith("/comments")) return { status: 200, body: { comments: [] } };
  return { status: 200, body: { lessons: [] } };
 });
 const query = createQueryClient(), row = rowOf(kind, extra);
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(TaskPane, { compact: true, row, decisionsError: undefined, onDecided: () => undefined }) }) }) }));
 closers.push(() => { ui.unmount(); query.clear(); });
 return { ...ui, row };
}
const unreadable = (): never => { throw new ApiError(502, "INVALID_RESPONSE", "Rovara returned an unreadable response. Reload this page."); };
const noPlan = (): never => { throw new ApiError(409, "CONFLICT", "no plan at this step"); };

it("at the requirements approval the preview says the requirements are ready and offers Open, whatever the plan read says", async () => {
 for (const answer of [unreadable, noPlan]) {
  const ui = peek("approve_requirements", answer);
  expect(ui.row.need).toBe("Approve the requirements");
  const note = await screen.findByTestId("document-ready-note");
  expect(note.textContent).toContain("Requirements ready for review");
  const open = note.querySelector("a")!;
  expect(open.textContent).toBe("Open");
  expect(open.getAttribute("href")).toBe("/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa");
  // The failure that used to show here: never a plan error, never a button to read the plan again.
  expect(screen.queryByText("Plan unavailable")).toBeNull();
  expect(screen.queryByText(/The latest plan couldn't be read/u)).toBeNull();
  expect(screen.queryByRole("button", { name: "Read the plan again" })).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
  // The decision is made on the task page (owner pick 6, 12-11): the peek offers no Approve button, only the Open link above, and a plan that cannot be read changes nothing about that.
  expect(screen.queryByRole("button", { name: /Approve and build/u })).toBeNull();
  ui.unmount(); closers.pop();
 }
});
it("the same for the design approval", async () => {
 peek("approve_design", unreadable);
 expect((await screen.findByTestId("document-ready-note")).textContent).toContain("Design ready for review");
 expect(screen.queryByText("Plan unavailable")).toBeNull();
 expect(screen.queryByRole("button", { name: "Read the plan again" })).toBeNull();
});
it("a plan approval still reads the plan: an unreadable plan is still said (the fix does not hide a real plan failure)", async () => {
 peek("approve_plan", unreadable);
 await screen.findByText("Plan unavailable");
 expect(screen.queryByTestId("document-ready-note")).toBeNull();
 expect(screen.getByRole("button", { name: "Read the plan again" })).toBeTruthy();
});
it("planNotExpectedYet: no plan artifact at a requirements or design decision means no plan is expected; a plan decision always expects one", () => {
 const decisionOf = (kind: Parameters<typeof kindCard>[0]) => rowOf(kind).decision;
 const read = (extra: Record<string, unknown>) => readTaskList({ tasks: [taskAt(extra)] })[0]!;
 for (const kind of ["approve_requirements", "approve_design"] as const) {
  expect(planNotExpectedYet(read({}), decisionOf(kind))).toBe(true);
  expect(planNotExpectedYet(read({ artifacts: [] }), decisionOf(kind))).toBe(true);
 }
 expect(planNotExpectedYet(read({}), decisionOf("approve_plan"))).toBe(false);
 expect(planNotExpectedYet(read({ planWritten: true }), decisionOf("approve_requirements"))).toBe(false);
 expect(documentDecisionKind("approve_requirements")).toBe("approve_requirements");
 expect(documentDecisionKind("approve_plan")).toBeUndefined();
 expect(documentDecisionKind(undefined)).toBeUndefined();
});
