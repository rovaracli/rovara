// @vitest-environment jsdom
// DECIDE-LINK-1201 round 2: a HIGH-risk plan (its card has no approve action: Code decides it on the task page, `highOnCard`) is decided on the session page. The card shows "Open the evidence" (never
// an "Open to decide" link back to the same page); Approve is locked until the evidence was opened and Code recorded it for this version; then it is enabled and sends the approve. `?decision=<card>` marks the card.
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

type Card = { id: string; risk: string; friction: unknown; actions: Array<{ kind: string }> };
const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, { cards: Card[] }> };
const CARD = "approve_plan:plan1", EVIDENCE = "/v1/app/decisions/approve_plan/plan1/evidence-opened", APPROVE = "/v1/app/decisions/approve_plan/plan1/approve";
/** What Code sends for a high plan: no approve action, evidence first, and the second-person flag its own tier gives. */
const high = () => { const view = fixture.views["approve_plan"]!; return { ...view, cards: view.cards.map(card => ({ ...card, risk: "high", riskReasons: ["Changes how payments are retried"], friction: { expandEvidenceFirst: true, secondPerson: false }, actions: [...card.actions.filter(action => action.kind !== "approve")] })) }; };

function mount(options: { evidence?: () => { status: number; body: unknown } } = {}) {
 let decided = false;
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path === "/v1/app/decisions") return { status: 200, body: decided ? { ...high(), cards: [], total: 0, details: {}, digests: {} } : high() };
  if (r.path === EVIDENCE && r.method === "POST") return options.evidence?.() ?? { status: 200, body: { cardId: CARD, opened: true, recorded: true } };
  if (r.path === APPROVE && r.method === "POST") { decided = true;return { status: 200, body: { cardId: CARD, outcome: "approved", remainingTabs: [] } }; }
  return { status: 200, body: { session: workspaceFixture() } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID + "?decision=" + encodeURIComponent(CARD)] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, close() { ui.unmount();router.dispose();query.clear(); } };
}
const posts = (f: ReturnType<typeof mount>, path: string) => f.request.mock.calls.filter(([r]) => r.method === "POST" && r.path === path);

it("a high plan is decided on the page: evidence first, then an enabled Approve that sends the approval", async () => {
 const f = mount();
 const dock = await screen.findByTestId("session-dock");
 const summary = await within(dock).findByText("Open the evidence", { selector: "summary" });
 // No link back to the page the person is on, and the card says it is decided here.
 expect(within(dock).queryByRole("link", { name: /Open to decide|Open the details/u })).toBeNull();
 expect(dock.textContent).not.toContain("This decision is made on its own page.");
 // Approve is there but locked until the evidence is opened and recorded; pressing it sends nothing.
 const approve = within(dock).getByRole("button", { name: "Approve" });
 expect((approve as HTMLButtonElement).disabled || approve.getAttribute("aria-disabled") === "true").toBe(true);
 fireEvent.click(approve);
 expect(posts(f, APPROVE)).toHaveLength(0);
 // Opening the evidence records it for this version of the card.
 const panel = summary.closest("details")!;
 panel.open = true;
 fireEvent(panel, new Event("toggle"));
 await waitFor(() => expect(posts(f, EVIDENCE)).toHaveLength(1));
 expect(posts(f, EVIDENCE)[0]![0].body).toMatchObject({ shownDigest: expect.stringMatching(/^[0-9a-f]{64}$/u) as unknown });
 await waitFor(() => { const now = within(dock).getByRole("button", { name: "Approve" }); expect((now as HTMLButtonElement).disabled).toBe(false); });
 fireEvent.click(within(dock).getByRole("button", { name: "Approve" }));
 await waitFor(() => expect(posts(f, APPROVE)).toHaveLength(1));
 const sent = posts(f, APPROVE)[0]![0].body as { shownDigest: string; requestId: string };
 expect(sent.shownDigest).toMatch(/^[0-9a-f]{64}$/u);
 expect(sent.requestId).toMatch(/^[0-9a-f-]{36}$/u);
 await waitFor(() => expect(dock.textContent).toMatch(/Approved by you/u));
 f.close();
});

it("Approve stays locked when Code does not record the evidence", async () => {
 const f = mount({ evidence: () => ({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara is unreachable." } } }) });
 const dock = await screen.findByTestId("session-dock");
 const panel = (await within(dock).findByText("Open the evidence", { selector: "summary" })).closest("details")!;
 panel.open = true;
 fireEvent(panel, new Event("toggle"));
 await waitFor(() => expect(posts(f, EVIDENCE)).toHaveLength(1));
 // The failure is not a recorded open: Approve is gone or locked, never enabled, and nothing was approved.
 await waitFor(() => expect(dock.textContent).toMatch(/didn't confirm|Check/u));
 const approve = within(dock).queryByRole("button", { name: "Approve" });
 if (approve !== null) expect((approve as HTMLButtonElement).disabled || approve.getAttribute("aria-disabled") === "true").toBe(true);
 expect(posts(f, APPROVE)).toHaveLength(0);
 f.close();
});

it("the card the link names (?decision=) is marked", async () => {
 const f = mount();
 const dock = await screen.findByTestId("session-dock");
 await within(dock).findByText("Open the evidence", { selector: "summary" });
 expect(dock.querySelector("[data-focused='true']")).not.toBeNull();
 f.close();
});
