// @vitest-environment jsdom
// The Setup tab is gone, but its addresses still work: `/app/projects/<p>/setup` (what Code's website-ask card opens) lands on the project's Environment tab (which replaced the Setup tab), a name that is not a project name is not found, and the project page
// never links to `?tab=setup` or `step=setup`.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryRouter } from "react-router";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture, navFixture } from "./support/fixtures.js";
import { projectFixture } from "./support/project-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const json = (status: number, body: unknown): ApiResponse => ({ status, body });
function mount(initial: string) {
  const nav = navFixture();
  const f = fakeHost(async (request: ApiRequest) => {
    const path = new URL(request.path, "https://x.example").pathname;
    if (path === "/v1/app/me") return json(200, meFixture());
    if (path === "/v1/app/nav") return json(200, nav);
    if (path === "/v1/app/changes") return json(200, { notices: [], next: "settled" });
    if (path.startsWith("/v1/app/projects/payments/overview")) return json(200, projectFixture());
    if (path === "/v1/app/projects/payments/environment") return json(200, { repos: [] });
    return json(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  });
  f.storage.set("rovara.theme", "light");
  const query = createQueryClient();
  query.setQueryData(["nav"], nav);
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [initial] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }) }));
  return { ...f, router, close() { ui.unmount(); router.dispose(); query.clear(); } };
}

describe("the address Code's website-ask card opens", () => {
  it("/app/projects/<p>/setup lands on the project's Environment tab, not a missing page, and the page links to no Setup tab or step", async () => {
    const f = mount("/app/projects/payments/setup");
    await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/projects/payments"));
    expect(f.router.state.location.search).toBe("?tab=setup");
    await screen.findByTestId("environment-tab");
    expect(document.body.innerHTML).not.toContain("tab=setup");
    expect(document.body.innerHTML).not.toContain("step=setup");
    f.close();
  });
  it("a name that is not a project name is not found (never a redirect with its text)", async () => {
    const f = mount("/app/projects/Bad%20Name/setup");
    await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/projects/Bad%20Name/setup"));
    expect(f.router.state.location.hash).toBe("");
    f.close();
  });
});
