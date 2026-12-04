// @vitest-environment jsdom
// Code keeps one block-reason sentence in its old "AgentX" wording; the Inbox says Rovara, in the item's preview and anywhere else it shows the reason.
import { afterEach, expect, it } from "vitest";
import { screen } from "@testing-library/react";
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
import { sceneReplies, unitScenes } from "./support/work-inbox-scenes.js";
import { ID, decisionsView, task } from "./support/work-fixture.js";
import { meFixture } from "./support/fixtures.js";

const closes: Array<() => void> = [];
afterEach(() => { closes.splice(0).forEach(close => close()); });

it("an Inbox item whose block reason is in the old wording says Rovara, with no AgentX anywhere", async () => {
  const replies: Record<string, ApiResponse> = sceneReplies(unitScenes.find(scene => scene.id === "work-all")!);
  const blocked = task(ID.checks, "Open the pull request", { workflow: { stage: "IMPLEMENT", state: "BLOCKED", revision: 9, path: "STANDARD", blockReason: "AgentX couldn't open the pull request automatically. Use Retry opening the pull request to try again." }, updatedAt: new Date(Date.now() - 90 * 60_000).toISOString() }, "IMPLEMENT", "BLOCKED", 90);
  replies["/v1/app/sessions"] = { status: 200, body: { tasks: [blocked] } };
  replies["/v1/app/decisions"] = { status: 200, body: decisionsView([]) };
  replies["/v1/app/me"] = { status: 200, body: meFixture() };
  const f = fakeHost(async input => replies[input.path.split("?")[0]!] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } });
  const query = createQueryClient(), nav = AppNavReaderSchema.parse(replies["/v1/app/nav"]!.body);
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/inbox?item=" + ID.checks] });
  const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }));
  closes.push(() => { view.unmount(); router.dispose(); query.clear(); });
  expect((await screen.findAllByText(/Rovara couldn't open the pull request automatically/u)).length).toBeGreaterThan(0);
  expect(document.body.textContent ?? "").not.toContain("AgentX");
});
