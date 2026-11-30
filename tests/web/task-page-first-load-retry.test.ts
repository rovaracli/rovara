// @vitest-environment jsdom
// A task link opened cold: the one-shot reads of who you are and of the task must try once more, quietly, before "Rovara couldn't load this task" shows
// (TASK-IDENTITY-UNREAD on the full page, TASK-READ-FAILED on the stream and after a failed task read). A refusal is final and is never tried again.
import { expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionScreen } from "../../packages/ui/src/screens/session/SessionScreen.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { quietRetry } from "../../packages/ui/src/api/session-safety.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { meFixture, navFixture } from "./support/fixtures.js";
import { sessionFixture, SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

type Fault = "none" | "503-once" | "network-once" | "503-always" | "401-always";
function mount(fault: { me: Fault; session: Fault }, screen: "details" | "stream" = "details") {
 const counts = { me: 0, session: 0 }, session = sessionFixture({ title: "Fix duplicate refunds" });
 const answer = (kind: Fault, count: number) => kind === "503-once" && count === 1 ? { status: 503, body: { error: { code: "UPSTREAM", message: "Try again" } } }
  : kind === "503-always" ? { status: 503, body: { error: { code: "UPSTREAM", message: "Try again" } } }
  : kind === "401-always" ? { status: 401, body: { error: { code: "AUTH_REQUIRED", message: "Sign in" } } } : undefined;
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") { counts.me++;if (fault.me === "network-once" && counts.me === 1) throw new Error("offline");return answer(fault.me, counts.me) ?? { status: 200, body: meFixture() }; }
  if (r.path === "/v1/app/nav") return { status: 200, body: navFixture() };
  if (r.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID) { counts.session++;return answer(fault.session, counts.session) ?? { status: 200, body: { session } }; }
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path === "/v1/app/decisions") return { status: 200, body: { decisions: [] } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not served" } } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(screen === "details" ? SessionScreen : SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { counts, f, session, close() { ui.unmount();router.dispose();query.clear(); } };
}
const blocks = () => ({ read: screen.queryByText(/TASK-READ-FAILED/u), identity: screen.queryByText(/TASK-IDENTITY-UNREAD/u) });

it.each([["a server fault", "503-once"], ["no answer at all", "network-once"]] as const)("tries the identity read once more, quietly, after %s on the full task page", async (_name, fault) => {
 const ui = mount({ me: fault, session: "none" });
 try {
  await screen.findByRole("heading", { name: ui.session.title }, { timeout: 8000 });
  expect(blocks()).toEqual({ read: null, identity: null });
  expect(ui.counts.me).toBeGreaterThanOrEqual(2);
 } finally { ui.close(); }
}, 15_000);

it("tries the identity read once more on the stream page, which says TASK-READ-FAILED when it cannot read who you are", async () => {
 const ui = mount({ me: "503-once", session: "none" }, "stream");
 try {
  await waitFor(() => expect(ui.counts.session).toBe(1), { timeout: 8000 });
  expect(blocks()).toEqual({ read: null, identity: null });
  expect(ui.counts.me).toBeGreaterThanOrEqual(2);
 } finally { ui.close(); }
}, 15_000);

it("tries the task read once more, quietly, when its first read fails", async () => {
 const ui = mount({ me: "none", session: "503-once" });
 try {
  await screen.findByRole("heading", { name: ui.session.title }, { timeout: 8000 });
  expect(blocks()).toEqual({ read: null, identity: null });
  expect(ui.counts.session).toBe(2);
 } finally { ui.close(); }
}, 15_000);

it("shows the error only after the one automatic retry also failed, ", async () => {
 const ui = mount({ me: "503-always", session: "none" });
 try {
  expect(await screen.findByText(/TASK-IDENTITY-UNREAD/u, {}, { timeout: 8000 })).toBeTruthy();
  expect(ui.counts.me).toBe(2);
 } finally { ui.close(); }
}, 15_000);

it("never tries a refusal again: access lost shows at once after one read", async () => {
 const ui = mount({ me: "401-always", session: "none" });
 try {
  expect(await screen.findByRole("heading", { name: "You no longer have access to this task" })).toBeTruthy();
  expect(ui.counts.me).toBe(1);
 } finally { ui.close(); }
});

it("quietRetry: one try, only for failures that can pass by themselves", () => {
 const e = (status: number) => new ApiError(status, "X", "x");
 expect([e(0), e(500), e(502), e(503), e(408), e(429)].map(error => quietRetry(0, error))).toEqual([true, true, true, true, true, true]);
 expect([e(400), e(401), e(403), e(404), e(409), e(501)].map(error => quietRetry(0, error))).toEqual([false, false, false, false, false, false]);
 expect(quietRetry(1, e(503))).toBe(false);
});
