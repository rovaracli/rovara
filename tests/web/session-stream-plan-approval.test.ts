// @vitest-environment jsdom
// The plan card in the session page's dock, right after Approve: it settles at once into "Approved by you" and cannot be pressed twice, even while Code still
// lists the plan as waiting for a moment (Code answers the approval before its next read shows the plan moved on).
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, { cards: Array<{ id: string }> }> };
const APPROVE = "/v1/app/decisions/approve_plan/plan1/approve";

/** `stillListed`: Code's next reads keep showing the plan as waiting (it has not moved on yet). */
function mount(stillListed: boolean) {
 let decided = false;
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path === "/v1/app/decisions") return { status: 200, body: decided && !stillListed ? { ...fixture.views["approve_plan"], cards: [], total: 0, details: {}, digests: {} } : fixture.views["approve_plan"] };
  if (r.path === APPROVE && r.method === "POST") { decided = true;return { status: 200, body: { cardId: "approve_plan:plan1", outcome: "approved", remainingTabs: [] } }; }
  return { status: 200, body: { session: workspaceFixture() } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, close() { ui.unmount();router.dispose();query.clear(); } };
}
const approvals = (f: ReturnType<typeof mount>) => f.request.mock.calls.filter(([r]) => r.method === "POST" && r.path === APPROVE).length;

it("settles the plan card into 'Approved by you' at once while Code still lists the plan, with no second Approve to press", async () => {
 const f = mount(true);
 const dock = await screen.findByTestId("session-dock");
 fireEvent.click(await within(dock).findByRole("button", { name: "Approve" }));
 await waitFor(() => expect(approvals(f)).toBe(1));
 await waitFor(() => expect(dock.textContent).toMatch(/Approved by you/u));
 expect(within(dock).queryByRole("button", { name: /^Approve/u })).toBeNull();
 expect(within(dock).queryByRole("button", { name: "Request changes" })).toBeNull();
 expect(approvals(f)).toBe(1);
 f.close();
});

it("takes the card away once Code's next read no longer lists the plan", async () => {
 const f = mount(false);
 const dock = await screen.findByTestId("session-dock");
 fireEvent.click(await within(dock).findByRole("button", { name: "Approve" }));
 await waitFor(() => expect(within(dock).queryByRole("button", { name: /^Approve/u })).toBeNull());
 expect(dock.textContent).not.toContain("Approve this plan and start the build?");
 expect(approvals(f)).toBe(1);
 f.close();
});
