// @vitest-environment jsdom
// TRUTH-BUNDLE (owner DEC 540: the product never claims a protection or shows a control it does not have). Each change has a screen test, and the removed sentence/box must not render.
import { afterEach, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { projectFixture } from "./support/project-fixture.js";
import { identity } from "./read-only/company-admin-read/fixtures.js";
import { mount } from "./read-only/company-admin-read/mount.js";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const missing: ApiResponse = { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };

function project(options: { path?: string; slack?: (request: ApiRequest) => ApiResponse; overview?: unknown } = {}) {
 const f = fakeHost(async request => {
  const path = request.path.split("?")[0];
  if (path === "/v1/app/changes") return ok({ notices: [], next: "settled" });
  if (path?.startsWith("/v1/app/projects/payments/overview")) return ok(options.overview ?? projectFixture());
  if (path === "/v1/app/projects/payments/tasks") return ok({ running: ((options.overview ?? projectFixture()) as { running: unknown[] }).running });
  if (path === "/v1/app/projects/payments/slack/channel" || path === "/v1/app/slack/channels") return options.slack?.(request) ?? missing;
  return missing;
 });
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [options.path ?? "/app/projects/payments"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) }) }) }), { theme: "light" });
 return { ...f, ...ui, query };
}

it("the project page does not say who can see its sessions, and its running list says whose tasks it holds", async () => {
 const f = project();
 await screen.findByRole("heading", { name: "payments" });
 expect(await screen.findByRole("heading", { name: "Tasks" })).toBeTruthy();
 expect(screen.queryByRole("heading", { name: "Running now" })).toBeNull();
 expect(document.body.textContent).not.toMatch(/can see its sessions|Slack channel\./u);
 expect(document.querySelector(".rv-project-visibility")).toBeNull();
 f.unmount();
});

it("with nothing running, the empty line says it is about the person's own tasks", async () => {
 const f = project({ overview: projectFixture({ running: [] }) });
 expect(await screen.findByText("None of your tasks in this project are running right now.")).toBeTruthy();
 expect(screen.queryByText("No sessions are running here right now.")).toBeNull();
 f.unmount();
});

it("the header shows the linked Slack channel from the existing route (name for an editor)", async () => {
 const f = project({ slack: request => request.path.startsWith("/v1/app/slack/channels") ? ok({ channels: [{ id: "C0123ABCD", name: "payments-dev", isPrivate: false }] }) : ok({ connected: true, channels: [{ id: "C0123ABCD" }] }) });
 const channel = await screen.findByTestId("project-slack-channel");
 await waitFor(() => expect(channel.textContent).toBe("#payments-dev"));
 expect(f.request.mock.calls.every(([request]) => request.method === "GET")).toBe(true);
 expect(f.request.mock.calls.some(([request]) => request.path === "/v1/app/projects/payments/slack/channel")).toBe(true);
 f.unmount();
});

it("an editor sees the name the read carries, and #<id> (never blank) when the list does not hold the channel", async () => {
 const named = project({ slack: request => request.path.startsWith("/v1/app/slack/channels") ? ok({ channels: [] }) : ok({ connected: true, channels: [{ id: "C0123ABCD", name: "from-read" }] }) });
 await waitFor(() => expect(screen.getByTestId("project-slack-channel").textContent).toBe("#from-read"));
 named.unmount();
 const missing = project({ slack: request => request.path.startsWith("/v1/app/slack/channels") ? ok({ channels: [{ id: "C0999ZZZZ", name: "other", isPrivate: false }] }) : ok({ connected: true, channels: [{ id: "C0123ABCD" }] }) });
 await waitFor(() => expect(screen.getByTestId("project-slack-channel").textContent).toBe("#C0123ABCD"));
 missing.unmount();
});

it("a person who cannot edit sees #name when the read carries it, and #<id> otherwise, never the old vague line", async () => {
 const f = project({ overview: projectFixture({ you: { role: "contributor", canStartWork: true, canEditSettings: false, canViewSpend: false } }), slack: () => ok({ connected: true, channels: [{ id: "C0123ABCD" }] }) });
 expect((await screen.findByTestId("project-slack-channel")).textContent).toBe("#C0123ABCD");
 expect(document.body.textContent).not.toContain("A linked Slack channel");
 expect(f.request.mock.calls.some(([request]) => request.path === "/v1/app/slack/channels")).toBe(false);
 f.unmount();
 const named = project({ overview: projectFixture({ you: { role: "contributor", canStartWork: true, canEditSettings: false, canViewSpend: false } }), slack: () => ok({ connected: true, channels: [{ id: "C0123ABCD", name: "payments-dev" }] }) });
 expect((await screen.findByTestId("project-slack-channel")).textContent).toBe("#payments-dev");
 expect(named.request.mock.calls.some(([request]) => request.path === "/v1/app/slack/channels")).toBe(false);
 named.unmount();
});

it("no channel is drawn when none is linked, the workspace is not connected, or the read is refused", async () => {
 for (const slack of [() => ok({ connected: true, channels: [] }), () => ok({ connected: false, channels: [{ id: "C0123ABCD" }] }), () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: "no" } } })] as const) {
  const f = project({ slack });
  await screen.findByRole("heading", { name: "payments" });
  await waitFor(() => expect(f.request.mock.calls.some(([request]) => request.path === "/v1/app/projects/payments/slack/channel")).toBe(true));
  expect(screen.queryByTestId("project-slack-channel")).toBeNull();
  f.unmount();
 }
});

it("the company settings page shows the company id from /me with a Copy button", async () => {
 const writeText = vi.fn(async () => undefined);
 vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
 const app = await mount("/app/admin/settings");
 const id = await screen.findByTestId("company-id");
 expect(id.textContent).toBe(identity.org.orgId);
 fireEvent.click(screen.getByRole("button", { name: "Copy the company ID" }));
 await waitFor(() => expect(writeText).toHaveBeenCalledWith(identity.org.orgId));
 expect(await screen.findByText("Copied.")).toBeTruthy();
 expect(app.request.mock.calls.every(([request]) => request.method === "GET")).toBe(true);
 app.close();
});

it("Company ID is the row label, and Copy uses the host's own copy when it has one", async () => {
 const copyText = vi.fn(async () => undefined), writeText = vi.fn(async () => undefined);
 vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
 const app = await mount("/app/admin/settings");
 await screen.findByTestId("company-id");
 const row = screen.getByTestId("company-id").closest("div, li")!;
 expect(row.textContent).toContain("Company ID");
 (app.host as { copyText?: (text: string) => Promise<void> }).copyText = copyText;
 fireEvent.click(screen.getByRole("button", { name: "Copy the company ID" }));
 await waitFor(() => expect(copyText).toHaveBeenCalledWith(identity.org.orgId));
 expect(writeText).not.toHaveBeenCalled();
 expect(await screen.findByText("Copied.")).toBeTruthy();
 expect(screen.queryByRole("alert")).toBeNull();
 app.close();
});

it("a failed copy says so in one sentence", async () => {
 vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: async () => { throw new Error("denied"); } } });
 const app = await mount("/app/admin/settings");
 await screen.findByTestId("company-id");
 fireEvent.click(screen.getByRole("button", { name: "Copy the company ID" }));
 expect((await screen.findByRole("alert")).textContent).toContain("Couldn't copy.");
 app.close();
});
