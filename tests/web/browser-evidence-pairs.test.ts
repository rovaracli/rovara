// @vitest-environment jsdom
// TE-H1: the task page's Evidence tab draws the before and after pictures of the project's pages (Code maps a browser-evidence pair to one `evidence.browser` row per page: its route is the scenario id, the
// pair's two pictures are the strip's before and after). Each picture is an `<img>` on this origin at Code's file path, which Cloud passes through (cloud-server evidence-file-route.ts).
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { ArtifactLinkSchema } from "@agentx/contracts/web";
import { Workspace } from "../../packages/ui/src/screens/session/Workspace.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { fakeHost } from "./support/fake-host.js";
import { pageProofFixture } from "./support/page-task-proof-fixture.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const taskId = "44444444-4444-4444-8444-444444444444";
const picture = (letter: string, state: "available" | "expired" = "available") => ArtifactLinkSchema.parse({ kind: "jpeg", sha256: letter.repeat(64), bytes: 4096, retentionClass: "evidence-std", state, ...(state === "available" ? { href: `/v1/app/tasks/${taskId}/evidence/${letter.repeat(64)}` } : {}) });
function mount(browser: unknown[]) {
 const base = pageProofFixture();
 const session = pageProofFixture({ evidence: { ...workspaceTask(base)!.evidence!, browser } });
 const f = fakeHost(), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: h("main", {}, h("h1", {}, session.title), h(Workspace, { session })) }], { initialEntries: ["/app/sessions/" + session.sessionId + "#tests"] });
 render(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
}
it("draws a before and an after picture for each page, from Code's file path on this origin", () => {
 mount([
  { scenarioId: "/pricing", strip: { before: [picture("1")], after: [picture("2")] } },
  { scenarioId: "/checkout", strip: { before: [picture("3")], after: [picture("4")] }, consoleErrors: 2 },
 ]);
 const pricing = screen.getByRole("region", { name: "Browser check /pricing" }), checkout = screen.getByRole("region", { name: "Browser check /checkout" });
 // The after picture shows first; the before one is one press away.
 expect(within(pricing).getByRole("img", { name: "/pricing, after screenshot" }).getAttribute("src")).toContain(`/v1/app/tasks/${taskId}/evidence/${"2".repeat(64)}`);
 fireEvent.click(within(pricing).getByRole("button", { name: "/pricing · before" }));
 expect(within(pricing).getByRole("img", { name: "/pricing, before screenshot" }).getAttribute("src")).toContain(`/v1/app/tasks/${taskId}/evidence/${"1".repeat(64)}`);
 expect(within(checkout).getByRole("img", { name: "/checkout, after screenshot" }).getAttribute("src")).toContain("4".repeat(64));
 expect(within(checkout).getByText("2 console errors")).toBeTruthy();
});
it("says a picture past its retention has expired instead of drawing a broken image", () => {
 mount([{ scenarioId: "/pricing", strip: { before: [picture("1", "expired")], after: [picture("2", "expired")] } }]);
 const pricing = screen.getByRole("region", { name: "Browser check /pricing" });
 expect(pricing.querySelector("img")).toBeNull();
 expect(within(pricing).getAllByText(/This evidence link expired\./u).length).toBeGreaterThan(0);
});
