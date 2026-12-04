// @vitest-environment jsdom
// `?decision=<card id>` names the card the person came to decide. Once that card is decided (or no longer waiting) the address stops naming it (replace, not a new history entry),
// and the Plan panel is read again after an approval so it does not keep saying "Not approved yet" (G1204-106).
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
const CARD = "approve_plan:plan1", APPROVE = "/v1/app/decisions/approve_plan/plan1/approve";

function mount(search: string) {
 let decided = false;
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path.endsWith("/documents/plan")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "No plan" } } };
  if (path === "/v1/app/decisions") return { status: 200, body: decided ? { ...fixture.views["approve_plan"], cards: [], total: 0, details: {}, digests: {} } : fixture.views["approve_plan"] };
  if (path === APPROVE && r.method === "POST") { decided = true;return { status: 200, body: { cardId: CARD, outcome: "approved", remainingTabs: [] } }; }
  return { status: 200, body: { session: workspaceFixture() } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID + search] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 const planReads = () => f.request.mock.calls.filter(([r]) => r.method === "GET" && r.path.split("?", 1)[0]!.endsWith("/documents/plan")).length;
 return { ...f, router, planReads, close() { ui.unmount();router.dispose();query.clear(); } };
}

it("drops ?decision= from the address, by replacing it, once the card was approved", async () => {
 const f = mount("?decision=" + encodeURIComponent(CARD));
 const dock = await screen.findByTestId("session-dock");
 expect(f.router.state.location.search).toBe("?decision=" + encodeURIComponent(CARD));
 fireEvent.click(await within(dock).findByRole("button", { name: "Approve" }));
 await waitFor(() => expect(f.router.state.location.search).toBe(""), { timeout: 8000 });
 expect(f.router.state.historyAction).toBe("REPLACE");
 expect(f.router.state.location.pathname).toBe("/s/" + SESSION_FIXTURE_ID);
 f.close();
});

it("keeps ?decision= while its card still waits", async () => {
 const f = mount("?decision=" + encodeURIComponent(CARD));
 const dock = await screen.findByTestId("session-dock");
 await within(dock).findByRole("button", { name: "Approve" });
 await new Promise(resolve => setTimeout(resolve, 600));
 expect(f.router.state.location.search).toBe("?decision=" + encodeURIComponent(CARD));
 f.close();
});

it("drops a ?decision= that names a card which is not waiting, and keeps the other parts of the address", async () => {
 const f = mount("?tab=a&decision=" + encodeURIComponent("approve_plan:gone") + "#top");
 await screen.findByTestId("session-dock");
 await waitFor(() => expect(f.router.state.location.search).toBe("?tab=a"), { timeout: 8000 });
 expect(f.router.state.location.hash).toBe("#top");
 expect(f.router.state.historyAction).toBe("REPLACE");
 f.close();
});

it("G1204-106: reads the Plan panel again after an approval", async () => {
 const f = mount("");
 const dock = await screen.findByTestId("session-dock");
 fireEvent.click(await screen.findByRole("button", { name: /^Plan/u }));
 await waitFor(() => expect(f.planReads()).toBeGreaterThanOrEqual(1), { timeout: 8000 });
 const before = f.planReads();
 fireEvent.click(await within(dock).findByRole("button", { name: "Approve" }));
 await waitFor(() => expect(f.planReads()).toBeGreaterThan(before), { timeout: 8000 });
 f.close();
});
