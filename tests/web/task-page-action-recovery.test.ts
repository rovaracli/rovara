// @vitest-environment jsdom
import { expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionControls } from "../../packages/ui/src/screens/session/SessionControls.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
const base = workspaceFixture(), settle = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); }); };

it("Opus-6: unknown Retry cannot hold Stop/Close, survives remount and resolves only on a covering read", async () => {
 let moved = false;
 const session = () => ({ ...base, revision: moved ? 2 : 1, status: moved ? "failed" as const : "running" as const, you: { ...base.you, actions: moved ? ["stop", "close"] : ["retry", "stop", "close"] } });
 const f = fakeHost(async r => r.path === "/v1/app/me" ? { status: 200, body: meFixture() } : r.method === "GET" ? { status: 200, body: { session: session() } } : { status: 503, body: { error: { code: "UPSTREAM", message: "Result unknown" } } });
 const query = createQueryClient(), tree = () => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(SessionControls, { id: base.sessionId, agent: "Agent", actions: ["retry", "stop", "close"], following: false, onChanged: async () => undefined }) }) });
 let ui = renderUi(tree());const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry" });await waitFor(() => expect(retry.disabled).toBe(false));fireEvent.click(retry);await screen.findByRole("button", { name: "Check" });
 for (let i = 0; i < 3; i++) { fireEvent.click(screen.getByRole("button", { name: "Check" }));await settle(); }
 expect(screen.getByRole<HTMLButtonElement>("button", { name: "Stop" }).disabled).toBe(false);
 expect(screen.getByRole<HTMLButtonElement>("button", { name: "Close task" }).disabled).toBe(false);
 expect(retry.disabled).toBe(true);ui.unmount();ui = renderUi(tree());await settle();expect(screen.getByRole<HTMLButtonElement>("button", { name: "Retry" }).disabled).toBe(true);
 moved = true;fireEvent.click(screen.getByRole("button", { name: "Check" }));await waitFor(() => expect(screen.queryByRole("button", { name: "Check" })).toBeNull());
 expect(f.request.mock.calls.filter(([r]) => r.method !== "GET")).toHaveLength(1);ui.unmount();query.clear();
});

// Beta 2026-11-30: the saved request is the lock from the moment of the press. While the press still waits for Rovara's answer the page must not say the outcome is unknown.
const UNCONFIRMED = /confirm/iu;
it("Retry: no unconfirmed words or Check while the press is waiting for its answer; an answer lost afterwards shows them", async () => {
 let finish!: (value: { status: number; body: unknown }) => void;
 const session = { ...base, revision: 1, status: "running" as const, you: { ...base.you, actions: ["retry", "stop", "close"] } };
 const f = fakeHost(async r => r.path === "/v1/app/me" ? { status: 200, body: meFixture() } : r.method === "GET" ? { status: 200, body: { session } } : new Promise(resolve => { finish = resolve; }));
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(SessionControls, { id: base.sessionId, agent: "Agent", actions: ["retry", "stop", "close"], following: false, onChanged: async () => undefined }) }) }));
 const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry" });await waitFor(() => expect(retry.disabled).toBe(false));fireEvent.click(retry);
 await waitFor(() => expect(f.request.mock.calls.filter(([r]) => r.method !== "GET")).toHaveLength(1));await settle();
 expect(screen.queryByRole("button", { name: "Check" })).toBeNull();expect(ui.container.textContent).not.toMatch(UNCONFIRMED);expect(retry.disabled).toBe(true);
 finish({ status: 503, body: { error: { code: "UPSTREAM", message: "Result not known." } } });
 await screen.findByRole("button", { name: "Check" });
 ui.unmount();query.clear();
});

it("Follow: no unconfirmed words while the press is waiting for its answer", async () => {
 let finish!: (value: { status: number; body: unknown }) => void;
 const f = fakeHost(async r => r.path === "/v1/app/me" ? { status: 200, body: meFixture() } : r.method === "GET" ? { status: 200, body: { session: base } } : new Promise(resolve => { finish = resolve; }));
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(SessionControls, { id: base.sessionId, agent: "Agent", actions: ["watch"], following: false, onChanged: async () => undefined }) }) }));
 const follow = await screen.findByRole<HTMLButtonElement>("button", { name: "Follow" });await waitFor(() => expect(follow.disabled).toBe(false));fireEvent.click(follow);
 await waitFor(() => expect(f.request.mock.calls.filter(([r]) => r.method !== "GET")).toHaveLength(1));await settle();
 expect(screen.queryByRole("button", { name: "Check" })).toBeNull();expect(screen.queryByRole("alert")).toBeNull();
 finish({ status: 503, body: { error: { code: "UPSTREAM", message: "Result not known." } } });
 await screen.findByRole("button", { name: "Check" });
 ui.unmount();query.clear();
});
