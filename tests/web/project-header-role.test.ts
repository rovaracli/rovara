// @vitest-environment jsdom
// The project header names the highest role that applies: a company owner or admin is not called "a maintainer".
import { expect, it, afterEach, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppMeResponseReaderSchema } from "@agentx/contracts/web";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { projectFixture } from "./support/project-fixture.js";
import { meFixture } from "./support/fixtures.js";

afterEach(() => { vi.restoreAllMocks(); });
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const missing: ApiResponse = { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
function project(orgRole: "owner" | "admin" | "member" | undefined, projectRole: "maintainer" | "contributor" | "viewer" = "maintainer") {
 const f = fakeHost(async request => {
  const path = request.path.split("?")[0];
  if (path === "/v1/app/changes") return ok({ notices: [], next: "settled" });
  if (path?.startsWith("/v1/app/projects/payments/overview")) return ok(projectFixture({ you: { role: projectRole, canStartWork: true, canEditSettings: projectRole === "maintainer", canViewSpend: false } }));
  if (path === "/v1/app/me") return orgRole === undefined ? { status: 500, body: {} } : ok(AppMeResponseReaderSchema.parse(meFixture({ developer: { ...meFixture().developer, orgRole } })));
  return missing;
 });
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/payments"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) }) }) }), { theme: "light" });
 return { ...f, ...ui, query };
}
const role = () => screen.getByTestId("project-role").textContent;

it("a company owner who maintains the project is shown as Company owner", async () => {
 const f = project("owner");
 await screen.findByRole("heading", { name: "payments" });
 await waitFor(() => expect(role()).toBe("You: Company owner"));
 f.unmount();
});
it("a company admin is shown as Company admin", async () => {
 const f = project("admin");
 await screen.findByRole("heading", { name: "payments" });
 await waitFor(() => expect(role()).toBe("You: Company admin"));
 f.unmount();
});
it("an ordinary member shows the role they hold in the project", async () => {
 const f = project("member", "contributor");
 await screen.findByRole("heading", { name: "payments" });
 await waitFor(() => expect(f.request.mock.calls.some(([request]) => request.path === "/v1/app/me")).toBe(true));
 expect(role()).toBe("You: Contributor");
 expect(document.body.textContent).not.toMatch(/You are a/);
 f.unmount();
});
it("when the company role cannot be read, the header falls back to the project role and says nothing false", async () => {
 const f = project(undefined);
 await screen.findByRole("heading", { name: "payments" });
 await waitFor(() => expect(f.request.mock.calls.some(([request]) => request.path === "/v1/app/me")).toBe(true));
 expect(role()).toBe("You: Maintainer");
 f.unmount();
});
