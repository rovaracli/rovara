// @vitest-environment jsdom
// The Work page's "Search work" box keeps every key typed fast (beta 2026-12-09: "1209d" typed quickly left "d", and the address became ?q=d). The box shows what is typed at once; the address (?q=) follows after a
// short pause; and an address that changes from outside (Clear filters, a link) is shown in the box. The page runs on a data router, whose address changes land later than the key, as the web app's does.
import { afterEach, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter, useLocation } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { WorkPreviewScreen as WorkScreen } from "../../packages/ui/src/screens/work/WorkPreviewScreen.js";
import { WORK_SEARCH_PAUSE_MS } from "../../packages/ui/src/screens/work/WorkSearchField.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { decisionsView, task } from "./support/work-fixture.js";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const TASKS = [task(id(1), "Retest 1209d on the seller page"), task(id(2), "Retest 1209 login"), task(id(3), "Speed up the index"), task(id(4), "Fix the README typo")];
function Where() { const location = useLocation(); return h("output", { "data-testid": "where" }, location.search); }
function mount(initial = "/app/live") {
 const f = fakeHost(async request => {
  const path = request.path.split("?")[0]!;
  const answers: Record<string, ApiResponse> = {
   "/v1/app/sessions": { status: 200, body: { tasks: TASKS } }, "/v1/app/me": { status: 200, body: meFixture() }, "/v1/app/decisions": { status: 200, body: decisionsView([]) },
   "/v1/app/involved": { status: 200, body: { tasks: [] } }, "/v1/app/home": { status: 200, body: { cards: [], total: 0 } },
   "/v1/app/lessons/inbox": { status: 200, body: { state: "on", batches: [], unavailable: [] } }, "/v1/app/nav": { status: 200, body: navFixture({ projects: [] }) },
  };
  return answers[path] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
 });
 const query = createQueryClient();
 // A route with a loader: a data router lands each address change only after the loader answers (as the web app's routes do), so the address is later than the key.
 const router = createMemoryRouter([{ path: "/app/live", loader: async () => { await new Promise(resolve => setTimeout(resolve, 30)); return null; }, element: h(Announcer, { children: h("div", {}, h(Where), h(WorkScreen)) }) }], { initialEntries: [initial] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { router, close() { view.unmount();query.clear(); } };
}
const box = () => screen.getByRole<HTMLInputElement>("searchbox", { name: "Search work" });
const titles = () => [...document.querySelectorAll<HTMLElement>("table button[data-task-id]")].map(button => (button.textContent ?? "").replace(/web.*$/u, ""));
const where = () => screen.getByTestId("where").textContent;
afterEach(() => { document.body.innerHTML = ""; });

it("typing '1209d' fast keeps every character, and the address follows after the pause with the whole text", async () => {
 const f = mount();
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  const user = userEvent.setup({ delay: null });
  await user.click(box());
  await user.type(box(), "1209d");
  expect(box().value).toBe("1209d");
  // Nothing was written to the address key by key; the pause writes it once, whole.
  expect(where()).toBe("");
  await waitFor(() => expect(where()).toBe("?q=1209d"), { timeout: WORK_SEARCH_PAUSE_MS * 10 });
  expect(box().value).toBe("1209d");
  await waitFor(() => expect(titles()).toEqual(["Retest 1209d on the seller page"]));
 } finally { f.close(); }
});

it("keys typed while an earlier one is still on its way to the address are kept (the pause is shorter than the typing, then longer)", async () => {
 const f = mount();
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  const user = userEvent.setup({ delay: null });
  await user.type(box(), "12");
  await waitFor(() => expect(where()).toBe("?q=12"), { timeout: WORK_SEARCH_PAUSE_MS * 10 });
  // More keys straight after the address took the first part: nothing is overwritten by the earlier value coming back.
  await user.type(box(), "09d");
  expect(box().value).toBe("1209d");
  await waitFor(() => expect(where()).toBe("?q=1209d"), { timeout: WORK_SEARCH_PAUSE_MS * 10 });
  expect(box().value).toBe("1209d");
 } finally { f.close(); }
});

it("fires one change per key with no wait between and ends with the whole text in the box and the address", async () => {
 const f = mount();
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  for (const text of ["1", "12", "120", "1209", "1209d"]) act(() => { fireEvent.change(box(), { target: { value: text } }); });
  expect(box().value).toBe("1209d");
  await waitFor(() => expect(where()).toBe("?q=1209d"), { timeout: WORK_SEARCH_PAUSE_MS * 10 });
  expect(box().value).toBe("1209d");
 } finally { f.close(); }
});

it("an address opened with ?q= shows it in the box, and a change from outside (Clear filters, the address) shows in the box too", async () => {
 const f = mount("/app/live?q=README");
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  expect(box().value).toBe("README");
  expect(titles()).toEqual(["Fix the README typo"]);
  // Clear it from the address, as Clear filters or a link does: the box follows.
  await act(async () => { await f.router.navigate("/app/live?q=index", { replace: true }); });
  await waitFor(() => expect(box().value).toBe("index"));
  await act(async () => { await f.router.navigate("/app/live", { replace: true }); });
  await waitFor(() => expect(box().value).toBe(""));
  expect(titles()).toHaveLength(4);
 } finally { f.close(); }
});

it("emptying the box clears ?q= after the pause", async () => {
 const f = mount("/app/live?q=README");
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  const user = userEvent.setup({ delay: null });
  await user.clear(box());
  expect(box().value).toBe("");
  await waitFor(() => expect(where()).toBe(""), { timeout: WORK_SEARCH_PAUSE_MS * 10 });
  await waitFor(() => expect(titles()).toHaveLength(4));
 } finally { f.close(); }
});
