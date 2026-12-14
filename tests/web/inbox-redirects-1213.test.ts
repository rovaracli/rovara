// @vitest-environment jsdom
// Owner 12-13: the Inbox page and the old details page are deleted. Every address that used to open them still lands somewhere real: the Inbox addresses on Today (query and fragment kept),
// the old details link (`&legacy=1`) on the one task page.
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture } from "./support/fixtures.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(() => { cleanup(); });
const children = () => appRoutes(navFixture().features).find(route => route.path === "/app")!.children!;
const SESSION = "ses_" + "a".repeat(20);

for (const [from, search, hash] of [["/app/inbox", "", ""], ["/app/inbox", "?tab=waiting&item=abc", "#row"], ["/app/previews/inbox", "", ""], ["/app/previews/inbox", "?item=x", "#y"]] as const) {
 it(`${from}${search}${hash} lands on Today and keeps the query and the fragment`, async () => {
  const wanted = children().find(route => route.path === from.slice("/app/".length))!;
  expect(wanted).toBeDefined();
  const router = createMemoryRouter([{ path: "/app", element: h("p", { "data-testid": "today-stand-in" }, "Today") }, { ...wanted, path: from }], { initialEntries: [from + search + hash] });
  const ui = renderUi(h(RouterProvider, { router }));
  try {
   await screen.findByTestId("today-stand-in");
   expect(router.state.location.pathname).toBe("/app");
   expect(router.state.location.search).toBe(search);
   expect(router.state.location.hash).toBe(hash);
  } finally { ui.unmount();router.dispose(); }
 });
}

it("the real route table has no Inbox page: /app/inbox and /app/previews/inbox are redirects, not lazy screens", () => {
 for (const path of ["inbox", "previews/inbox"]) {
  const route = children().find(entry => entry.path === path)!;
  expect(route.lazy).toBeUndefined();
  expect(route.element).toBeDefined();
 }
});

it("an old details link (`?view=details&legacy=1`) draws the same one task page as `?view=details`", async () => {
 const mountAt = async (search: string) => {
  const f = fakeHost(async () => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } }));
  const router = createMemoryRouter([{ path: "/app/sessions/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/app/sessions/" + SESSION + search] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(RouterProvider, { router }) }) }));
  await new Promise(resolve => setTimeout(resolve, 50));
  const testIds = [...document.querySelectorAll("[data-testid]")].map(node => node.getAttribute("data-testid"));
  const paths = f.request.mock.calls.map(([request]) => request.method + " " + request.path).sort();
  const answer = { testIds, paths, pathname: router.state.location.pathname };
  ui.unmount();router.dispose();cleanup();
  return answer;
 };
 const plain = await mountAt("?view=details"), legacy = await mountAt("?view=details&legacy=1");
 expect(legacy).toEqual(plain);
 expect(legacy.pathname).toBe("/app/sessions/" + SESSION);
 // It is the one task page: it asks Code for the task's view, and the fake answers 404, so the page says Not found.
 expect(legacy.paths).toContain("GET /v1/app/sessions/" + SESSION + "/view");
});
