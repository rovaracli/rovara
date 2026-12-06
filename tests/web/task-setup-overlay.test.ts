// @vitest-environment jsdom
// A new task that is not set up yet covers the task page with the setup screen: it closes by itself when the workspace is ready, and turns into an error when setup fails or the task can't be read.
import { expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionScreen } from "../../packages/ui/src/screens/session/SessionScreen.js";
import { SETUP_FAILED, SETUP_LATE, SETUP_STEP, SETUP_TITLE, SETUP_UNREAD, STOPPED_TITLE } from "../../packages/ui/src/screens/session/TaskSetupOverlay.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

type Session = ReturnType<typeof workspaceFixture>;
const starting = () => workspaceFixture({ status: "starting", createdAt: new Date(Date.now() - 150_000).toISOString() }, { status: "STARTING" });

function mount(first: Session | "unreadable") {
 let live: Session | "unreadable" = first;
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path.endsWith("/journal")) return { status: 503, body: {} };
  if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
  if (live === "unreadable") return { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Code is unavailable." } } };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 const reread = async () => { await act(async () => { await query.invalidateQueries({ queryKey: ["session", SESSION_FIXTURE_ID], exact: true }); }); };
 return { ...f, query, reread, set(next: Session | "unreadable") { live = next; }, close() { ui.unmount();router.dispose();query.clear(); } };
}

it("shows the setup inside the page, with the step and an estimated percentage, and leaves the rest of the page reachable", async () => {
 const f = mount(starting());
 const panel = await screen.findByRole("region", { name: SETUP_TITLE });
 expect(panel.textContent).toContain(SETUP_STEP);
 const now = Number(screen.getByRole("progressbar").getAttribute("aria-valuenow"));
 expect(now).toBeGreaterThanOrEqual(44);expect(now).toBeLessThan(95);
 // Not a modal: nothing is hidden or locked, so the app's frame and the task's own heading stay usable.
 expect(screen.queryByRole("dialog")).toBeNull();
 expect(screen.getByRole("heading", { name: "Fix duplicate refunds" })).toBeTruthy();
 f.close();
});

it("says it is taking longer than usual, with no frozen percentage, once the usual setup time has passed", async () => {
 const f = mount(workspaceFixture({ status: "starting", createdAt: new Date(Date.now() - 500_000).toISOString() }, { status: "STARTING" }));
 const panel = await screen.findByRole("region", { name: SETUP_TITLE });
 expect(panel.textContent).toContain(SETUP_LATE);
 expect(panel.textContent).not.toContain("%");
 expect(panel.textContent).not.toContain(SETUP_STEP);
 f.close();
});

it("closes by itself when the workspace is ready", async () => {
 const f = mount(starting());
 await screen.findByRole("region", { name: SETUP_TITLE });
 f.set(workspaceFixture({ status: "running" }, { status: "RUNNING" }));
 await f.reread();
 await waitFor(() => expect(screen.queryByRole("region", { name: SETUP_TITLE })).toBeNull());
 expect(screen.getByRole("heading", { name: "Fix duplicate refunds" })).toBeTruthy();
 f.close();
});

it("asks Code again on its own while setting up, in case a notice is missed", async () => {
 const f = mount(starting());
 await screen.findByRole("region", { name: SETUP_TITLE });
 const reads = () => f.request.mock.calls.filter(([r]) => r.method === "GET" && r.path.split("?", 1)[0] === "/v1/app/sessions/" + SESSION_FIXTURE_ID).length;
 const before = reads();
 await waitFor(() => expect(reads()).toBeGreaterThan(before), { timeout: 7_000 });
 f.close();
}, 10_000);

it("turns into an error when setup fails, with a way back to the task and no Retry that would do nothing", async () => {
 const f = mount(starting());
 await screen.findByRole("region", { name: SETUP_TITLE });
 f.set(workspaceFixture({ status: "failed" }, { status: "FAILED" }));
 await f.reread();
 expect((await screen.findByTestId("blocking-progress-error")).textContent).toBe(SETUP_FAILED);
 // G1204-90: setup finished and a later step failed in the walk; the panel never says "Stopped: Getting the repository...", it says the task stopped.
 const panel = screen.getByRole("region", { name: STOPPED_TITLE });
 expect(panel.textContent).toContain("The task stopped");
 expect(panel.textContent).not.toContain(SETUP_STEP);
 expect(panel.textContent).not.toContain(SETUP_TITLE);
 expect(panel.textContent).not.toMatch(/Stopped:|workspace was ready/u);
 expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
 fireEvent.click(screen.getByRole("button", { name: "Show the task" }));
 await waitFor(() => expect(screen.queryByRole("region", { name: STOPPED_TITLE })).toBeNull());
 f.close();
});

it("G1204-41 keeps the last setup state when a read fails: no \"Stopped\", no full-page error, one automatic retry, then a quiet notice with Check again", async () => {
 const f = mount(starting());
 await screen.findByRole("region", { name: SETUP_TITLE });
 const reads = () => f.request.mock.calls.filter(([r]) => r.method === "GET" && r.path.split("?", 1)[0] === "/v1/app/sessions/" + SESSION_FIXTURE_ID).length;
 f.set("unreadable");
 await f.reread();
 // Right after the first failure the page says nothing yet: the automatic retry comes first.
 expect(screen.queryByTestId("blocking-progress-unread")).toBeNull();
 const afterFirst = reads();
 const notice = await screen.findByTestId("blocking-progress-unread", {}, { timeout: 15_000 });
 expect(reads()).toBeGreaterThan(afterFirst);
 expect(notice.textContent).toContain(SETUP_UNREAD);
 const panel = screen.getByRole("region", { name: SETUP_TITLE });
 expect(panel.textContent).toContain(SETUP_STEP);
 expect(panel.textContent).not.toContain("Stopped");
 expect(screen.queryByTestId("blocking-progress-error")).toBeNull();
 expect(screen.queryByText("Rovara couldn't load this task")).toBeNull();
 f.set(workspaceFixture({ status: "running" }, { status: "RUNNING" }));
 fireEvent.click(screen.getByRole("button", { name: "Check again" }));
 await waitFor(() => expect(screen.queryByRole("region", { name: SETUP_TITLE })).toBeNull());
 expect(await screen.findByRole("heading", { name: "Fix duplicate refunds" })).toBeTruthy();
 f.close();
}, 40_000);

it("G1204-41 retries a failed setup read once on its own, and a read that then works shows no notice", async () => {
 const f = mount(starting());
 await screen.findByRole("region", { name: SETUP_TITLE });
 f.set("unreadable");
 await f.reread();
 f.set(starting());
 await waitFor(() => expect(screen.getByRole("region", { name: SETUP_TITLE }).getAttribute("aria-busy")).toBe("true"), { timeout: 10_000 });
 await new Promise(resolve => setTimeout(resolve, 500));
 expect(screen.queryByTestId("blocking-progress-unread")).toBeNull();
 f.close();
}, 40_000);

it("G1204-41 shows the full-page error only when no earlier task state exists", async () => {
 const f = mount("unreadable");
 expect(await screen.findByText("Rovara couldn't load this task", {}, { timeout: 15_000 })).toBeTruthy();
 expect(screen.queryByTestId("blocking-progress-unread")).toBeNull();
 f.close();
}, 40_000);

it("does not cover a task that had already failed when the page opened", async () => {
 const f = mount(workspaceFixture({ status: "failed" }, { status: "FAILED" }));
 await screen.findByRole("heading", { name: "Fix duplicate refunds" });
 expect(screen.queryByRole("region", { name: SETUP_TITLE })).toBeNull();
 f.close();
});
