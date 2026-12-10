// @vitest-environment jsdom
// The session page's Proof panel (the right-hand "checks" stage) draws the before and after pictures of the changed pages from the session read's `task.evidence.browser`, side by side per page path, and draws nothing when the task has none.
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { ArtifactLinkSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { pageProofFixture } from "./support/page-task-proof-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const picture = (letter: string, taskId: string, state: "available" | "expired" = "available") => ArtifactLinkSchema.parse({ kind: "jpeg", sha256: letter.repeat(64), bytes: 4096, retentionClass: "evidence-std", state, ...(state === "available" ? { href: `/v1/app/tasks/${taskId}/evidence/${letter.repeat(64)}` } : {}) });
const PROOF = { items: [{ id: "c1", sha256: "a".repeat(64), title: "Unit tests", kind: "test_report", verdict: "pass", criterionIds: [], stale: false }] };

function mount(browser: (taskId: string) => unknown[]) {
 const base = pageProofFixture(), baseTask = workspaceTask(base)!, taskId = baseTask.taskId;
 const live = pageProofFixture({ evidence: { ...baseTask.evidence!, browser: browser(taskId) } });
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return { status: 200, body: { operations: [], active: false, events: [] } };
  if (path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path === "/v1/app/decisions") return { status: 404, body: {} };
  if (path === "/v1/app/tasks/" + taskId + "/evidence") return { status: 200, body: PROOF };
  if (path.endsWith("/people")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + live.sessionId] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { taskId, close() { ui.unmount();router.dispose();query.clear(); } };
}
async function openProof() {
 const row = await screen.findByTestId("stage-row");
 fireEvent.click(within(row).getByRole("tab", { name: /^Proof/u }));
 const rail = await screen.findByRole("complementary", { name: "About this session" });
 const panel = await within(rail).findByRole("region", { name: "Proof" });
 await waitFor(() => expect(panel.textContent).toContain("recorded result"));
 return panel;
}

it("the Proof panel shows the Before and After picture of each changed page, next to the checks", async () => {
 const m = mount(taskId => [{ scenarioId: "/", strip: { before: [picture("1", taskId)], after: [picture("2", taskId)] } }, { scenarioId: "/pricing", strip: { before: [picture("3", taskId)], after: [picture("4", taskId)] } }]);
 const panel = await openProof();
 expect(panel.textContent).toContain("Unit tests");
 const pictures = within(panel).getByRole("region", { name: "Screenshots of the changed pages" });
 expect(within(pictures).getByRole("heading", { name: "Screenshots of the changed pages" })).toBeTruthy();
 expect(within(pictures).getByRole("img", { name: "Before: /" }).getAttribute("src")).toContain(`/v1/web/tasks/${m.taskId}/evidence/${"1".repeat(64)}`);
 expect(within(pictures).getByRole("img", { name: "After: /" }).getAttribute("src")).toContain(`/v1/web/tasks/${m.taskId}/evidence/${"2".repeat(64)}`);
 expect(within(pictures).getByRole("img", { name: "Before: /pricing" }).getAttribute("src")).toContain("3".repeat(64));
 expect(within(pictures).getByRole("img", { name: "After: /pricing" }).getAttribute("src")).toContain("4".repeat(64));
 m.close();
});
it("draws only the available pictures: an expired one leaves no broken image", async () => {
 const m = mount(taskId => [{ scenarioId: "/", strip: { before: [picture("1", taskId, "expired")], after: [picture("2", taskId)] } }]);
 const panel = await openProof();
 expect(within(panel).queryByRole("img", { name: "Before: /" })).toBeNull();
 expect(within(panel).getByRole("img", { name: "After: /" })).toBeTruthy();
 m.close();
});
it("shows no pictures section when the task has no browser evidence", async () => {
 const m = mount(() => []);
 const panel = await openProof();
 expect(panel.textContent).toContain("Unit tests");
 expect(panel.querySelector("img")).toBeNull();
 expect(within(panel).queryByText("Screenshots of the changed pages")).toBeNull();
 m.close();
});
