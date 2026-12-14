// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { sceneReplies, unitScenes } from "./support/work-inbox-scenes.js";
import { NOW } from "./support/work-fixture.js";

beforeEach(() => { vi.setSystemTime(NOW); });
afterEach(() => { vi.useRealTimers();localStorage.clear(); });
function mount(path: string, sceneId = "work-all") {
 const scene = unitScenes.find(item => item.id === sceneId)!;
 const replies: Record<string, ApiResponse> = { ...sceneReplies(scene), "/v1/app/me": { status: 200, body: meFixture() } };
 const f = fakeHost(async request => {
  if (request.method === "POST" && request.path === "/v1/app/inbox/read") {
   replies["/v1/app/inbox"] = { status: 200, body: { items: [], unread: 0 } };
   return { status: 200, body: { marked: 1 } };
  }
  return replies[request.path.split("?")[0]!] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "not served" } } };
 });
 const nav = AppNavReaderSchema.parse(replies["/v1/app/nav"]!.body), query = createQueryClient();
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [path] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }));
 return { ...f, router, close() { view.unmount();router.dispose();query.clear(); } };
}
it("the real Work route keeps lessons Keep, Edit, Drop and the batch send", async () => {
 const f = mount("/app/live?task=lessons%3Aweb", "work-lessons-batch");
 try {
  const batch = await screen.findByTestId("lesson-batch");
  expect(await within(batch).findByRole("radio", { name: /Keep/u })).toBeTruthy();
  fireEvent.click(within(batch).getByRole("radio", { name: /Edit/u }));
  expect(within(batch).getByRole("textbox", { name: "Title" })).toBeTruthy();
  fireEvent.click(within(batch).getByRole("radio", { name: /Drop/u }));
  fireEvent.change(within(batch).getByRole("combobox", { name: "Why drop it" }), { target: { value: "too_narrow" } });
  expect(within(batch).getByRole("button", { name: "Send decision" }).hasAttribute("disabled")).toBe(false);
 } finally { f.close(); }
});
it("the real Work route mounts the rebuilt page (search box and the one Work tasks table), and every nav link goes to the real route", async () => {
 const f = mount("/app/live");
 try {
  await screen.findByRole("searchbox", { name: "Search work" });
  expect(await screen.findByRole("table", { name: "Work tasks" })).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Rovara is working" })).toBeNull();
  expect(f.router.state.location.pathname).toBe("/app/live");
  const nav = await screen.findByRole("navigation", { name: "Workspace" });
  expect(nav.querySelectorAll('a[href^="/app/previews/"]')).toHaveLength(0);
  await waitFor(() => expect(nav.querySelector('a[href="/app/live"]')).toBeTruthy());
  expect(document.querySelector(".rv-inbox-row")).toBeNull();
  // The Inbox is gone from the nav (owner 12-13): Today and Tasks are the two daily places.
  expect(nav.querySelector('a[href="/app/inbox"]')).toBeNull();
 } finally { f.close(); }
});
// Beta 12-14: /app/tasks said "Not found" while the Tasks page lives at /app/live (the app's own words say "Tasks").
it("/app/tasks redirects to the Tasks page at /app/live and keeps its query and fragment", async () => {
 const suffix = "?filter=needs-someone#top";
 const f = mount("/app/tasks" + suffix);
 try {
  await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/live"));
  expect(f.router.state.location.search + f.router.state.location.hash).toBe(suffix);
  await screen.findByRole("searchbox", { name: "Search work" });
 } finally { f.close(); }
});
it("the unlinked /app/previews/work address redirects to /app/live and keeps its query and fragment", async () => {
 const suffix = "?task=lessons%3Aweb&filter=needs-someone#top";
 const f = mount("/app/previews/work" + suffix);
 try {
  await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/live"));
  expect(f.router.state.location.search + f.router.state.location.hash).toBe(suffix);
  await screen.findByRole("searchbox", { name: "Search work" });
  expect(f.request.mock.calls.every(([request]) => request.method === "GET")).toBe(true);
 } finally { f.close(); }
});
