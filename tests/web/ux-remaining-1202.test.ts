// @vitest-environment jsdom
// UX-REMAINING-1202: the session page's header and tab title are cut at a whole word, with the full title on hover.
import { expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { FIRST_UPDATE_LATE_WORDS, FIRST_UPDATE_WORDS } from "../../packages/ui/src/screens/session/stream/WaitingNotes.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { understandSession } from "./support/understand-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

type Session = ReturnType<typeof workspaceFixture>;
const evt = (n: number) => "evt_" + n.toString(16).padStart(24, "0");
const line = (n: number, codeKind: string, text: string, type = codeKind === "status" || codeKind === "error" ? "status" : "step") => ({ eventId: evt(n), at: `2026-11-27T10:0${String(n)}:00.000Z`, type, actor: { kind: type === "status" ? "system" : "agent" }, codeKind, text });

function mount(first: Session, options: { events?: unknown[]; path?: string; answers?: () => { status: number; body: unknown }; activity?: unknown } = {}) {
 let live: Session = first, events = options.events ?? [];
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return options.activity === undefined ? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } } : { status: 200, body: options.activity };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events } };
  if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
  if (r.path.endsWith("/answers") && r.method === "POST") return options.answers?.() ?? { status: 200, body: { session: live } };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: [options.path ?? "/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, query, router, set(next: Session) { live = next; }, push(next: unknown[]) { events = next; }, close() { ui.unmount();router.dispose();query.clear(); } };
}

it("TITLE-CUT-1202 cuts a long task title at a word in the page header and the tab title, with the full title on hover", async () => {
 const title = "Add the retry logic to the payment webhook handler and make it safe to run twice for the same event id, then document how the retries are counted";
 const f = mount(workspaceFixture({ status: "running", title }, { status: "RUNNING" }), { events: [] });
 const heading = await screen.findByTestId("session-title");
 expect(heading.getAttribute("title")).toBe(title);
 expect(heading.textContent!.endsWith("…")).toBe(true);
 expect(heading.textContent!.length).toBeLessThanOrEqual(100);
 expect(title.startsWith(heading.textContent!.slice(0, -1))).toBe(true);
 expect(title.charAt(heading.textContent!.length - 1)).toBe(" ");
 await waitFor(() => expect(f.host.setTitle).toHaveBeenCalled());
 const tab = vi.mocked(f.host.setTitle!).mock.calls.map(call => call[0]).find(name => name.endsWith(" · Rovara") && name !== "Rovara")!;
 const tabTitle = tab.slice(0, -" · Rovara".length);
 expect(tabTitle.length).toBeLessThanOrEqual(60);
 expect(tabTitle.endsWith("…")).toBe(true);
 expect(title.charAt(tabTitle.length - 1)).toBe(" ");
 f.close();
});
