// @vitest-environment jsdom
// The full task page (`?view=details&legacy=1`) says a task failed at its top, and never offers an action the page does not have.
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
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

function mount(session: ReturnType<typeof workspaceFixture>, path: string) {
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
  return { status: 200, body: { session } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: [path] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { close() { ui.unmount();router.dispose();query.clear(); } };
}

it("TASK-ENDED-TOP-1202 says 'This task failed' on the full task page too, and never offers an action the page does not have", async () => {
 const f = mount(workspaceFixture({ status: "failed", you: { ...workspaceFixture().you, actions: [] } }, { status: "FAILED" }), "/s/" + SESSION_FIXTURE_ID + "?view=details&legacy=1");
 const notice = await screen.findByTestId("task-ended-notice");
 expect(screen.getAllByTestId("task-ended-notice")).toHaveLength(1);
 expect(notice.textContent).toContain("This task failed");
 expect(notice.textContent).toContain("Rovara didn't say why.");
 expect(notice.textContent).toContain("Start a new task if you still need this done.");
 expect(notice.textContent).not.toContain("retry");
 f.close();
});

