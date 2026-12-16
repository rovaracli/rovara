// @vitest-environment jsdom
// Batch C, lane W1 (Code C5): the admin project page says when the project's Get ready start is waiting or was dropped (Code's `getReady` on the project's run read), with a link to the Get ready action on the project's own page.
// A project with none, a run read that fails (an older Code), or an archived project says nothing of it.
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { navFixture, meFixture } from "./support/fixtures.js";

afterEach(cleanup);
const project = { name: "payments", description: "Payment service", status: "active", latestRevision: 3, repositories: [{ fullName: "Acme/payments", defaultBranch: "main" }], myRole: "contributor", setup: { status: "ready" }, settings: { setupCommands: [], testCommands: [], devcontainer: null, allowedDomains: [] }, createdAt: "2026-10-01T00:00:00Z", createdBy: { developerId: "a".repeat(64), name: "Priya" } };
const NONE = { status: "none", repos: [] };
const WORDS = "Rovara did not get this project ready: the sign-in of the person who connected it was revoked. An owner or admin can press Get ready.";

function mount(environment: () => ApiResponse, over: Record<string, unknown> = {}) {
  const me = meFixture(); me.developer.orgRole = "admin";
  const nav = navFixture({ features: { admin: true, localAgents: false, usage: false, chains: false, describe: false, notices: false } });
  const f = fakeHost(async (r) => {
    if (r.path.endsWith("/me")) return { status: 200, body: structuredClone(me) };
    if (r.path.endsWith("/nav")) return { status: 200, body: nav };
    if (r.path.endsWith("/environment/session")) return environment();
    if (r.path.endsWith("/lifecycle")) return { status: 200, body: { status: over["status"] ?? "active", actions: [] } };
    return { status: 200, body: r.path.endsWith("/members") ? { members: [] } : { ...project, ...over } };
  });
  const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/admin/projects/payments"] });
  const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
  return { ...f, close() { view.unmount(); router.dispose(); query.clear(); } };
}
const body = (value: unknown): ApiResponse => ({ status: 200, body: value });

it("says Get ready is waiting, and links to the Get ready page", async () => {
  const f = mount(() => body({ ...NONE, getReady: { state: "waiting", since: "2026-12-16T15:00:00.000Z" } }));
  try {
    const line = await screen.findByTestId("admin-project-get-ready");
    expect(line.textContent).toContain("Get ready waiting…");
    expect(line.querySelector("a")?.getAttribute("href")).toBe("/app/projects/payments?tab=environment");
  } finally { f.close(); }
});

it("says Get ready didn't start in Code's own sentence", async () => {
  const f = mount(() => body({ ...NONE, getReady: { state: "not_started", reason: "revoked", words: WORDS, since: "2026-12-16T15:00:00.000Z" } }));
  try {
    expect((await screen.findByTestId("admin-project-get-ready")).textContent).toContain(WORDS);
  } finally { f.close(); }
});

it("says nothing without getReady, on an unknown state, when the read fails, or for an archived project", async () => {
  const cases: Array<[() => ApiResponse, Record<string, unknown>?]> = [
    [() => body(NONE)],
    [() => body({ ...NONE, getReady: { state: "paused" } })],
    [() => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "no" } } })],
    [() => body({ ...NONE, getReady: { state: "waiting" } }), { status: "archived" }],
  ];
  for (const [environment, over] of cases) {
    const f = mount(environment, over);
    try {
      await screen.findByText(/Revision 3/u);
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(screen.queryByTestId("admin-project-get-ready")).toBeNull();
    } finally { f.close(); cleanup(); }
  }
});
