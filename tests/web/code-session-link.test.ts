// @vitest-environment jsdom
// DECIDE-LINK-1201: an old link that names Code's own session id (`/app/sessions/ses_<hex>?decision=...`, from Slack, email or a notification sent before the fix) has no Cloud session behind it
// ("Not found"). Where the session read says so, the page asks Cloud to open the task by that Code session id and goes to the person's own session, keeping the decision focus.
import { expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";

const CODE_SESSION = "ses_d3be1ae2e5d7d3ba10b8", CLOUD_SESSION = "ses_ztyhecyb37thgi28dl5j", DECISION = "approve_plan%3A1fb4970d-945e-470a-bbae-21f0ab9bcdfd";
const MISSING = { status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "That session doesn't exist, or you can't see it." } } };

function mount(open: ApiResponse, path = `/app/sessions/${CODE_SESSION}?decision=${DECISION}`) {
 const f = fakeHost(async (r: ApiRequest) => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path === `/v1/app/code-sessions/${CODE_SESSION}/open` && r.method === "POST") return open;
  return MISSING;
 });
 const navigate = vi.spyOn(f.host, "navigate"), query = createQueryClient();
 const router = createMemoryRouter([{ path: "/app/sessions/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: [path] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, navigate, close() { ui.unmount();router.dispose();query.clear(); } };
}

it("goes from Code's session id to the person's own session, keeping the decision", async () => {
 const f = mount({ status: 200, body: { sessionId: CLOUD_SESSION, sessionUrl: "https://cell.example/s/" + CLOUD_SESSION } });
 await waitFor(() => expect(f.navigate).toHaveBeenCalledWith(`/s/${CLOUD_SESSION}?decision=${DECISION}`));
 expect(f.request.mock.calls.filter(call => call[0].method === "POST")).toHaveLength(1);
 f.close();
});

it("a session Cloud cannot place reads as not found, and nothing is opened", async () => {
 const f = mount(MISSING);
 expect(await screen.findByTestId("not-found")).toBeTruthy();
 expect(f.navigate).not.toHaveBeenCalled();
 f.close();
});

it("Rovara being unreachable, or the sign-in having ended, is said so and is not 'not found'", async () => {
 const down = mount({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara Code is unavailable." } } });
 expect(await screen.findByTestId("open-code-session-unreachable")).toBeTruthy();
 expect(screen.queryByTestId("not-found")).toBeNull();
 expect(down.navigate).not.toHaveBeenCalled();
 down.close();
 const out = mount({ status: 401, body: { error: { code: "SESSION_EXPIRED", message: "Sign in again." } } });
 expect(await screen.findByTestId("open-code-session-signin")).toBeTruthy();
 expect(screen.queryByTestId("not-found")).toBeNull();
 out.close();
});
