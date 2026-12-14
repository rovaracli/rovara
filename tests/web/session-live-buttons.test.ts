// @vitest-environment jsdom
// The session controls (Follow). "Ask about this task" moved to the task page's side panel (ONE-PLAN 1213 C5): its cases are in task-panel-ask-1213.test.ts.
import { expect, it } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { workspaceFixture as fixture } from "./support/workspace-fixture.js";
import { SessionControls } from "../../packages/ui/src/screens/session/SessionControls.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { h } from "./support/h.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";


function sessionWith(live: { ask?: true; fix?: true } | undefined) {
 const base = fixture();
 return SessionViewReaderSchema.parse({ ...base, you: { ...base.you, ...(live === undefined ? {} : { live }) } });
}
function mount(element: ReturnType<typeof h>, respond: (request: ApiRequest) => Promise<ApiResponse>) {
 const f = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : respond(request)), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...ui, f, close() { ui.unmount(); router.dispose(); query.clear(); } };
}
const controls = (respond: (request: ApiRequest) => Promise<ApiResponse> = async () => ({ status: 404, body: {} })) =>
 mount(h("main", {}, h(SessionControls, { id: SESSION_FIXTURE_ID, agent: "Payments expert", actions: ["watch", "comment", "steer"], following: false, onChanged: async () => undefined })), async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (request.method === "GET" && request.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID) return { status: 200, body: { session: sessionWith(undefined) } };
  return respond(request);
 });

it("keeps an unconfirmed Follow locked until Check reads the changed state", async () => {
 let sends = 0;
 const s = controls(async request => {
  if (request.method === "POST" && request.path.endsWith("/follow")) { sends += 1;return { status: 202, body: { message: "pending" } }; }
  if (request.method === "GET" && request.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID) return { status: 200, body: { session: sessionWith(undefined) } };
  return { status: 404, body: {} };
 });
 fireEvent.click(await screen.findByRole("button", { name: "Follow" }));
 expect(await screen.findByRole("alert")).toBeTruthy();
 expect(screen.getByRole("button", { name: "Follow" }).hasAttribute("disabled")).toBe(true);
 fireEvent.click(screen.getByRole("button", { name: "Check" }));
 expect(await screen.findByText("Rovara still hasn't confirmed this. Check again before trying another action.")).toBeTruthy();
 expect(sends).toBe(1);
 s.close();
});

