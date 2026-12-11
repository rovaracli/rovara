// @vitest-environment jsdom
import { expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { SessionControls } from "../../packages/ui/src/screens/session/SessionControls.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
const settle = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); }); };

it("Low-1: stale-CSRF Follow releases busy before identity recovery finishes", async () => {
 let sent = false, finish: ((value: ApiResponse) => void) | undefined;
 const base = workspaceFixture(), session = { ...base, you: { ...base.you, actions: ["watch"] } };
 const f = fakeHost(async r => r.path === "/v1/app/me" ? sent ? new Promise(resolve => { finish = resolve; }) : { status: 200, body: meFixture() } : r.method === "GET" ? { status: 200, body: { session } } : (sent = true, { status: 403, body: { error: { code: "CSRF_INVALID", message: "Check identity" } } }));
 const query = createQueryClient(), ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(SessionControls, { id: base.sessionId, agent: "Agent", actions: ["watch"], following: false, onChanged: async () => undefined }) }) }));
 const follow = await screen.findByRole<HTMLButtonElement>("button", { name: "Follow" });await waitFor(() => expect(follow.disabled).toBe(false));fireEvent.click(follow);await waitFor(() => expect(finish).toBeTypeOf("function"));await settle();
 expect(follow.disabled).toBe(false);expect(screen.getByRole("alert").textContent).toContain("Nothing was sent");finish!({ status: 200, body: meFixture() });ui.unmount();query.clear();
});
