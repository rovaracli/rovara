// @vitest-environment jsdom
// TASK-READ-FAILED on the live stream (beta, 2026-12-04): one failed background refresh of the task read, or of who you are, replaced the whole page with the error block.
// The stream keeps its last good read (for display only) and says so quietly; the block is for a page that was never read, or for a refusal.
import { expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { meFixture } from "./support/fixtures.js";
import { sessionFixture, SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { decisionsView } from "./support/work-fixture.js";
import { h } from "./support/h.js";

const down = { status: 503, body: { error: { code: "UPSTREAM", message: "Try again" } } };
/** `sessionFails(n)` / `meFails(n)`: whether the n-th read of the task / of who you are fails (n counts from 1). */
function mount(options: { sessionFails?: (n: number) => boolean; sessionRefused?: (n: number) => boolean; meFails?: (n: number) => boolean; decision?: string }) {
 const counts = { me: 0, session: 0 }, session = sessionFixture({ title: "Fix duplicate refunds" });
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") { counts.me++;return options.meFails?.(counts.me) === true ? down : { status: 200, body: meFixture() }; }
  if (r.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID) { counts.session++;if (options.sessionRefused?.(counts.session) === true) return { status: 403, body: { error: { code: "FORBIDDEN", message: "No" } } };return options.sessionFails?.(counts.session) === true ? down : { status: 200, body: { session } }; }
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (r.path === "/v1/app/decisions") return { status: 200, body: decisionsView([]) };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not served" } } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID + (options.decision === undefined ? "" : "?decision=" + options.decision)] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { counts, f, session, query, router, close() { ui.unmount();router.dispose();query.clear(); } };
}
const block = () => screen.queryByText(/TASK-READ-FAILED/u);
const refresh = (ui: ReturnType<typeof mount>) => { void ui.query.invalidateQueries({ queryKey: ["session", SESSION_FIXTURE_ID], exact: true }); };

it("keeps the stream on screen with a quiet note when a refresh of the task fails after it was read, and recovers on the next good read", async () => {
 // The first read is good; the next four (a refresh and its three quiet retries) fail; then it is good again.
 const ui = mount({ sessionFails: n => n >= 2 && n <= 5 });
 try {
  await screen.findByTestId("session-stream", {}, { timeout: 8000 });
  refresh(ui);
  const note = await screen.findByTestId("stream-reconnecting", {}, { timeout: 12_000 });
  expect(note.textContent).toMatch(/^Reconnecting…/u);
  expect(block()).toBeNull();
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  expect(screen.getByTestId("session-title").textContent).toBe(ui.session.title);
  // The refresh and its three quiet retries have all failed; the page is still the kept one.
  await waitFor(() => expect(ui.counts.session).toBe(5), { timeout: 12_000 });
  await waitFor(() => expect(screen.getByRole("button", { name: "Check again" }).hasAttribute("disabled")).toBe(false), { timeout: 8000 });
  expect(block()).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Check again" }));
  await waitFor(() => expect(screen.queryByTestId("stream-reconnecting")).toBeNull(), { timeout: 8000 });
  expect(block()).toBeNull();
  expect(screen.getByTestId("session-stream")).toBeTruthy();
 } finally { ui.close(); }
}, 30_000);

it("never offers a change from the kept read: the controls are the empty set while the refresh is failing", async () => {
 const ui = mount({ sessionFails: n => n >= 2 });
 try {
  await screen.findByTestId("session-stream", {}, { timeout: 8000 });
  refresh(ui);
  await screen.findByTestId("stream-reconnecting", {}, { timeout: 12_000 });
  expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  expect(screen.getByTestId("session-dock").querySelector("[data-prompt]")).toBeNull();
 } finally { ui.close(); }
}, 30_000);

it("still shows the error block when the very first read never worked", async () => {
 const ui = mount({ sessionFails: () => true });
 try {
  expect(await screen.findByText(/TASK-READ-FAILED/u, {}, { timeout: 12_000 })).toBeTruthy();
  expect(screen.queryByTestId("stream-reconnecting")).toBeNull();
 } finally { ui.close(); }
}, 30_000);

it("keeps the stream when a refresh of who you are fails after it was read, and shows no loading page while it retries", async () => {
 const ui = mount({ meFails: n => n >= 2 });
 try {
  await screen.findByTestId("session-stream", {}, { timeout: 8000 });
  await act(async () => { void ui.query.invalidateQueries({ queryKey: ["session-identity"] }); });
  await waitFor(() => expect(ui.counts.me).toBeGreaterThanOrEqual(2), { timeout: 8000 });
  expect(screen.queryByTestId("session-loading")).toBeNull();
  expect(screen.getByTestId("session-stream")).toBeTruthy();
  await waitFor(() => expect(ui.counts.me).toBeGreaterThanOrEqual(5), { timeout: 12_000 });
  await screen.findByTestId("stream-reconnecting", {}, { timeout: 8000 });
  expect(block()).toBeNull();
  expect(screen.queryByText(/TASK-IDENTITY-UNREAD/u)).toBeNull();
 } finally { ui.close(); }
}, 40_000);

it("a refusal still replaces the page at once", async () => {
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID) return { status: 403, body: { error: { code: "FORBIDDEN", message: "No" } } };
  return { status: 200, body: {} };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 try { expect(await screen.findByRole("heading", { name: "You no longer have access to this task" })).toBeTruthy(); } finally { ui.unmount();router.dispose();query.clear(); }
});

it("after a refusal the earlier page never comes back, not even when the next ask fails some other way", async () => {
 // Read 1 is good; read 2 is refused (access removed); every later read fails with a server error. The kept page must not return behind the refusal.
 const ui = mount({ sessionRefused: n => n === 2, sessionFails: n => n >= 3 });
 try {
  await screen.findByTestId("session-stream", {}, { timeout: 8000 });
  refresh(ui);
  expect(await screen.findByRole("heading", { name: "You no longer have access to this task" }, { timeout: 8000 })).toBeTruthy();
  expect(screen.queryByTestId("session-stream")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Check access again" }));
  await waitFor(() => expect(ui.counts.session).toBeGreaterThanOrEqual(3), { timeout: 8000 });
  await waitFor(() => expect(screen.queryByRole("heading", { name: "You no longer have access to this task" })).toBeNull(), { timeout: 12_000 });
  // The server error is the first read of a page with nothing earlier to keep: the error block, never the old task.
  expect(await screen.findByText(/TASK-READ-FAILED/u, {}, { timeout: 12_000 })).toBeTruthy();
  expect(screen.queryByTestId("session-stream")).toBeNull();
  expect(screen.queryByTestId("session-title")).toBeNull();
 } finally { ui.close(); }
}, 40_000);
