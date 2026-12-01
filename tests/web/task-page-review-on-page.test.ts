// @vitest-environment jsdom
// A task stopped by Rovara's review: the owner's decision (the findings, a note box, Send back to coding, Accept) is the card at the top of the main task page,
// beside where the plan card sits, and the page no longer says "can't show its decision here yet" for it.
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionScreen } from "../../packages/ui/src/screens/session/SessionScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { meFixture, navFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { blockedByFindings, FINDINGS, SECURITY } from "./support/review-fixture.js";
import { decisionsView } from "./support/work-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

function mount(raw: unknown, sendBack: { status: number; body: unknown } | Promise<{ status: number; body: unknown }> | undefined = undefined) {
 const session = SessionViewReaderSchema.parse(raw), nav = navFixture();
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path === "/v1/app/nav") return { status: 200, body: nav };
  if (r.path === "/v1/app/decisions") return { status: 200, body: decisionsView([]) };
  if (r.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID && r.method === "GET") return { status: 200, body: { session } };
  if (r.method === "POST" && r.path.endsWith("/send-back")) return sendBack ?? { status: 200, body: { session } };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.endsWith("/events")) return { status: 200, body: { events: [] } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not served" } } };
 });
 const query = createQueryClient();query.setQueryData(["nav"], nav);
 const router = createMemoryRouter([{ path: "/s/:id", element: h(SessionScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID + "?view=details"] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { f, close() { ui.unmount();router.dispose();query.clear(); } };
}

it("shows the security review stop, its note box and both actions at the top of the main task page", async () => {
 const ui = mount(workspaceFixture({ status: "needs_person" }, blockedByFindings([], SECURITY)));
 try {
  const card = await screen.findByRole("region", { name: "Review findings" }, { timeout: 10_000 });
  expect(card.textContent).toContain("The reviews found 1 problem Rovara couldn't fix by itself");
  expect(card.textContent).toContain("A security finding always blocks.");
  // The top of the page, not "More about this task" or any other disclosure.
  expect(card.closest("details")).toBeNull();
  expect(screen.queryByText(/can't show its decision here yet/u)).toBeNull();
  expect(screen.getAllByRole("button", { name: "Send back to coding" })).toHaveLength(1);
  const accept = within(card).getByRole<HTMLButtonElement>("button", { name: "Accept, including the security finding, and open the pull request" });
  expect(accept.disabled).toBe(true);
  fireEvent.change(within(card).getByLabelText("Your note"), { target: { value: "Import blog.css directly." } });
  expect(accept.disabled).toBe(false);
  fireEvent.click(within(card).getByRole("button", { name: "Send back to coding" }));
  await waitFor(() => expect(screen.getByText("Sent back to coding.")).toBeTruthy());
  const sent = ui.f.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && request.path.endsWith("/send-back"));
  expect(sent).toHaveLength(1);
  expect(sent[0]!.body).toMatchObject({ note: "Import blog.css directly." });
 } finally { ui.close(); }
}, 20_000);

it("lists only the blocking findings of a code review on the page", async () => {
 const ui = mount(workspaceFixture({ status: "needs_person" }, blockedByFindings(FINDINGS)));
 try {
  const card = await screen.findByRole("region", { name: "Review findings" }, { timeout: 10_000 });
  expect(card.textContent).toContain("Blog.jsx injects blog.css after first render.");
  expect(card.textContent).not.toContain("advisory note");
  expect(within(card).getByRole("button", { name: "Accept and open the pull request" })).toBeTruthy();
 } finally { ui.close(); }
}, 20_000);

it("shows no review card to someone who is not the owner", async () => {
 const ui = mount(workspaceFixture({ status: "needs_person", you: { level: "view", owner: false, following: false, actions: ["watch"] } }, blockedByFindings(FINDINGS)));
 try {
  await screen.findByTestId("task-page", {}, { timeout: 10_000 });
  expect(screen.queryByRole("region", { name: "Review findings" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Send back to coding" })).toBeNull();
 } finally { ui.close(); }
}, 20_000);

// Beta 2026-11-30 (ses_12hvo...): a refused Send back at Code (a 403) left the card with no words and the person thought it had worked.
it.each([
 [403, "FORBIDDEN", "Today's spending could not be worked out, so nothing new was started. Try again later, or ask whoever runs the install."],
 [402, "BUDGET_EXCEEDED", "This task has reached its spending limit on this install."],
 [403, "FORBIDDEN", "You do not have access to this project."],
])("says in plain words on the top card why Send back was refused (%s %s)", async (status, code, message) => {
 const ui = mount(workspaceFixture({ status: "needs_person" }, blockedByFindings(FINDINGS)), { status, body: { error: { code, message } } });
 try {
  const card = await screen.findByRole("region", { name: "Review findings" }, { timeout: 10_000 });
  fireEvent.click(within(card).getByRole("button", { name: "Send back to coding" }));
  await waitFor(() => expect(within(screen.getByRole("region", { name: "Review findings" })).getByRole("alert").textContent).toContain(message));
  expect(screen.queryByText("Sent back to coding.")).toBeNull();
  // The words stay: the refused press re-reads the task, and the card must not lose them.
  await new Promise(resolve => setTimeout(resolve, 300));
  expect(within(screen.getByRole("region", { name: "Review findings" })).getByRole("alert").textContent).toContain(message);
 } finally { ui.close(); }
}, 20_000);

it("keeps the refusal on the card when the page draws it again (the same findings, a new mount)", async () => {
 const raw = workspaceFixture({ status: "needs_person" }, blockedByFindings(FINDINGS));
 const first = mount(raw, { status: 402, body: { error: { code: "BUDGET_EXCEEDED", message: "This task has reached its spending limit on this install." } } });
 try {
  const card = await screen.findByRole("region", { name: "Review findings" }, { timeout: 10_000 });
  fireEvent.click(within(card).getByRole("button", { name: "Send back to coding" }));
  await waitFor(() => expect(within(screen.getByRole("region", { name: "Review findings" })).getByRole("alert").textContent).toContain("spending limit"));
 } finally { first.close(); }
 const second = mount(raw);
 try {
  const card = await screen.findByRole("region", { name: "Review findings" }, { timeout: 10_000 });
  expect(within(card).getByRole("alert").textContent).toContain("This task has reached its spending limit on this install.");
 } finally { second.close(); }
}, 30_000);

// Beta 2026-11-30 (ses_12hvo..., web v0.13.61): Code took the press and wrote its revisions within 2 s, but the card said "Rovara didn't confirm this yet" while the answer was still on its way.
// The saved request is there from the moment of the press, so the unknown-outcome words belong only to a request whose press is over without an answer.
const UNCONFIRMED = /didn't confirm this yet/u;
it("does not say the press is unconfirmed while Cloud's answer to it is still on its way, and then says it worked", async () => {
 const raw = workspaceFixture({ status: "needs_person" }, blockedByFindings(FINDINGS));
 let answer!: (value: { status: number; body: unknown }) => void;
 const later = new Promise<{ status: number; body: unknown }>(resolve => { answer = resolve; });
 let answered = false;
 const ui = mount(raw, later);
 try {
  const card = await screen.findByRole("region", { name: "Review findings" }, { timeout: 10_000 });
  fireEvent.click(within(card).getByRole("button", { name: "Send back to coding" }));
  await waitFor(() => expect(ui.f.request.mock.calls.some(([request]) => request.method === "POST" && request.path.endsWith("/send-back"))).toBe(true));
  await new Promise(resolve => setTimeout(resolve, 200));
  const now = screen.getByRole("region", { name: "Review findings" });
  expect(now.textContent).not.toMatch(UNCONFIRMED);
  expect(within(now).queryByRole("button", { name: "Check" })).toBeNull();
  // Still locked: a second press cannot be made while the first is out.
  expect(within(now).getByRole<HTMLButtonElement>("button", { name: "Send back to coding" }).disabled).toBe(true);
  answered = true;answer({ status: 200, body: { session: SessionViewReaderSchema.parse(raw) } });
  await waitFor(() => expect(screen.getByText("Sent back to coding.")).toBeTruthy());
  expect(screen.getByRole("region", { name: "Review findings" }).textContent).not.toMatch(UNCONFIRMED);
 } finally { if (!answered) answer({ status: 500, body: {} });ui.close(); }
}, 20_000);

it("still says the outcome is unknown when the press ended without an answer Rovara can read", async () => {
 const ui = mount(workspaceFixture({ status: "needs_person" }, blockedByFindings(FINDINGS)), { status: 502, body: { error: { code: "UPSTREAM", message: "Code did not answer." } } });
 try {
  const card = await screen.findByRole("region", { name: "Review findings" }, { timeout: 10_000 });
  fireEvent.click(within(card).getByRole("button", { name: "Send back to coding" }));
  await waitFor(() => expect(screen.getByRole("region", { name: "Review findings" }).textContent).toMatch(UNCONFIRMED));
  expect(within(screen.getByRole("region", { name: "Review findings" })).getByRole("button", { name: "Check" })).toBeTruthy();
  expect(screen.queryByText("Sent back to coding.")).toBeNull();
 } finally { ui.close(); }
}, 20_000);
