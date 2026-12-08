// @vitest-environment jsdom
// A press of Retry on a blocked task page (the Now bar's "Retry planning" / "Retry coding", the notice's "Retry this step") answers beside the button: "Retrying…" and disabled from the press until the page shows
// a change or the request fails; a failure says so with a way to try again; an accepted retry says "Retry asked; Rovara is starting the step." and the page reads the task again until it moves, without a reload.
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { RETRYING_LABEL, RETRY_ASKED_WORDS, RETRY_FAILED_LEAD, TRY_AGAIN_LABEL } from "../../packages/ui/src/screens/session/RetryProgress.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

type Session = ReturnType<typeof workspaceFixture>;
const blocked = (stage: string, revision: number): Session => workspaceFixture({ status: "needs_person", you: { ...workspaceFixture().you, actions: ["retry", "close"] as never } }, {
 status: "RUNNING", workflow: { ...workspaceWorkflow(), state: "BLOCKED", stage, revision, blockReason: "the step did not finish" },
 blocked: { reason: "The step did not finish.", next: "Retry this step, or close the task.", actions: ["step.retry", "task.close"] },
});
const running = (stage: string, revision: number): Session => workspaceFixture({ status: "running" }, { status: "RUNNING", workflow: { ...workspaceWorkflow(), state: "RUNNING", stage, revision } });

/** `post` answers the retry; every read answers the session as `live` now. */
function mount(first: Session, post: (live: { set: (next: Session) => void; reads: () => number }) => Promise<{ status: number; body: unknown }>) {
 let live = first, reads = 0, failing = false;
 const control = { set(next: Session) { live = next; }, reads: () => reads, failReads(on: boolean) { failing = on; } };
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
  if (r.method === "POST") return post(control);
  reads += 1;
  if (failing) return { status: 503, body: { error: { code: "UPSTREAM", message: "Try again" } } };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, query, control, posts: () => f.request.mock.calls.filter(([r]) => r.method === "POST").length, close() { ui.unmount();router.dispose();query.clear(); } };
}
const bar = () => screen.getByTestId("now-blocked-actions");
const press = async (name: string) => { const button = await within(await screen.findByTestId("now-blocked-actions")).findByRole<HTMLButtonElement>("button", { name });await waitFor(() => expect(button.disabled).toBe(false));fireEvent.click(button); };

it("the Now bar's Retry shows Retrying… and is disabled from the press until Code answers", async () => {
 let answer: () => void = () => undefined;
 const f = mount(blocked("PLAN", 16), live => new Promise(resolve => { answer = () => { live.set(blocked("PLAN", 17));resolve({ status: 200, body: { session: blocked("PLAN", 17) } }); }; }));
 await press("Retry planning");
 await waitFor(() => expect(within(bar()).getByRole<HTMLButtonElement>("button", { name: RETRYING_LABEL }).disabled).toBe(true));
 expect(within(bar()).queryByRole("button", { name: "Retry planning" })).toBeNull();
 // A second press while the first is out sends nothing.
 fireEvent.click(within(bar()).getByRole("button", { name: RETRYING_LABEL }));
 expect(f.posts()).toBe(1);
 answer();
 f.close();
});

it("a retry that fails says so beside the button, and the button reads Try again and sends it again", async () => {
 let refuse = true;
 const f = mount(blocked("IMPLEMENT", 16), async live => refuse ? { status: 409, body: { error: { code: "CONFLICT", message: "This step changed since you read it. Read the task again." } } } : (live.set(running("IMPLEMENT", 17)), { status: 200, body: { session: running("IMPLEMENT", 17) } }));
 await press("Retry coding");
 const note = await screen.findByTestId("retry-failed");
 expect(note.textContent).toContain(RETRY_FAILED_LEAD);
 expect(note.textContent).toContain("This step changed since you read it.");
 expect(screen.getByTestId("now-blocked").contains(note)).toBe(true);
 refuse = false;
 await press(TRY_AGAIN_LABEL);
 await waitFor(() => expect(f.posts()).toBe(2));
 f.close();
});

it("a retry Code accepted while the task still reads Blocked says it was asked, and the page moves on its own, without a reload", async () => {
 const f = mount(blocked("PLAN", 16), async live => { live.set(blocked("PLAN", 17));return { status: 200, body: { session: blocked("PLAN", 17) } }; });
 await press("Retry planning");
 expect((await screen.findByTestId("retry-asked")).textContent).toBe(RETRY_ASKED_WORDS);
 expect(within(bar()).getByRole<HTMLButtonElement>("button", { name: RETRYING_LABEL }).disabled).toBe(true);
 expect(f.posts()).toBe(1);
 // Code starts the step a moment later. Nobody reloads: the page reads the task again by itself and the blocked card goes.
 f.control.set(running("PLAN", 18));
 await waitFor(() => expect(screen.queryByTestId("now-blocked")).toBeNull(), { timeout: 8_000 });
 expect(screen.queryByTestId("retry-asked")).toBeNull();
 expect(f.posts()).toBe(1);
 f.close();
}, 15_000);

it("a failed background read of the task keeps the blocked card and its Retry, and a press then still sends one retry", async () => {
 // Beta, 2026-12-08: Code throttled some reads (429); the card and its Retry dropped out while the re-read was failing, and a press in that window was lost.
 const f = mount(blocked("PLAN", 16), async live => { live.set(running("PLAN", 17));return { status: 200, body: { session: running("PLAN", 17) } }; });
 await screen.findByTestId("now-blocked-actions");
 f.control.failReads(true);
 void f.query.invalidateQueries({ queryKey: ["session", SESSION_FIXTURE_ID], exact: true });
 await screen.findByTestId("stream-reconnecting", {}, { timeout: 15_000 });
 // The read is failing now; the last good card is still there, with Retry planning enabled.
 const retry = await within(await screen.findByTestId("now-blocked-actions")).findByRole<HTMLButtonElement>("button", { name: "Retry planning" });
 expect(retry.disabled).toBe(false);
 // Code answers the press's own read again; two quick presses send one retry.
 f.control.failReads(false);
 fireEvent.click(retry);
 fireEvent.click(retry);
 await waitFor(() => expect(f.posts()).toBe(1), { timeout: 8_000 });
 await new Promise(resolve => setTimeout(resolve, 300));
 expect(f.posts()).toBe(1);
 f.close();
}, 30_000);

it("a press while the task still cannot be read says so beside the button instead of doing nothing", async () => {
 const f = mount(blocked("PLAN", 16), async () => ({ status: 200, body: { session: running("PLAN", 17) } }));
 await screen.findByTestId("now-blocked-actions");
 f.control.failReads(true);
 void f.query.invalidateQueries({ queryKey: ["session", SESSION_FIXTURE_ID], exact: true });
 await screen.findByTestId("stream-reconnecting", {}, { timeout: 15_000 });
 await press("Retry planning");
 expect((await screen.findByTestId("retry-failed")).textContent).toContain(RETRY_FAILED_LEAD);
 expect(f.posts()).toBe(0);
 f.close();
}, 30_000);
