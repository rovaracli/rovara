// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TicketUpdatesSettings } from "../../packages/ui/src/screens/project/TicketUpdatesSettings.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const view = (canEdit: boolean, level?: "status_only" | "decisions" | "plan_decisions" | "full") => ({ settings: { comments: true, changeStatus: false, statuses: { started: "In Progress" }, ...(level === undefined ? {} : { level }) }, canEdit, access: [] });
function mount(canEdit = true, saved: (request: ApiRequest) => void = () => {}, response?: ApiResponse) {
 const f = fakeHost(async request => {
  if (request.path.endsWith("/intake/updates") && request.method === "GET") return { status: 200, body: view(canEdit) };
  if (request.path.endsWith("/intake/updates") && request.method === "PUT") { saved(request);return response ?? { status: 200, body: view(canEdit, "decisions") }; }
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "not found" } } };
 });
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(TicketUpdatesSettings, { project: "web" }) }) }) }), { theme: "light" });
 return { ...f, close() { ui.unmount();query.clear(); } };
}

describe("Linear ticket sharing settings", () => {
 it("is one list of three choices; a missing level reads as Full updates (Code's own default), and the loose Post comments box is gone", async () => {
  const f = mount();
  const section = await screen.findByTestId("ticket-updates-settings");
  expect(screen.getAllByRole("radio").map(radio => radio.closest("label")?.textContent ?? radio.getAttribute("value"))).toHaveLength(3);
  expect(screen.getByRole<HTMLInputElement>("radio", { name: /Full updates/ }).checked).toBe(true);
  for (const title of ["Nothing", "Short updates", "Full updates"]) expect(screen.getByRole("radio", { name: new RegExp(title) })).toBeTruthy();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(section.textContent).not.toContain("Post comments");
  expect(section.textContent).toContain("Tasks only their owner can see always stay at status-only on Linear.");
  f.close();
 });

 it("saves Short updates as comments on at the status-only level, and Nothing as comments off, keeping everything else the person saved", async () => {
  let put: ApiRequest | undefined;
  const f = mount(true, request => { put = request; });
  fireEvent.click(await screen.findByRole("radio", { name: /Short updates/ }));
  fireEvent.click(screen.getByRole("button", { name: "Save sharing settings" }));
  await waitFor(() => expect(put).toBeDefined());
  expect(put!.method).toBe("PUT");
  expect(put!.path).toBe("/v1/app/projects/web/intake/updates");
  expect(put!.body).toMatchObject({ settings: { comments: true, changeStatus: false, level: "status_only", statuses: { started: "In Progress" } } });
  expect((put!.body as { requestId: string }).requestId).toMatch(/^[0-9a-f-]{36}$/iu);
  f.close();

  put = undefined;
  const off = mount(true, request => { put = request; });
  fireEvent.click(await screen.findByRole("radio", { name: /Nothing/ }));
  fireEvent.click(screen.getByRole("button", { name: "Save sharing settings" }));
  await waitFor(() => expect(put).toBeDefined());
  expect(put!.body).toMatchObject({ settings: { comments: false, changeStatus: false, statuses: { started: "In Progress" } } });
  off.close();
 });

 it("a project saved on an older middle level still shows it, as a fourth row, so the saved choice is never hidden", async () => {
  const f = fakeHost(async request => request.path.endsWith("/intake/updates") && request.method === "GET" ? { status: 200, body: view(true, "plan_decisions") } : { status: 404, body: { error: { code: "NOT_FOUND", message: "not found" } } });
  const query = createQueryClient();
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(TicketUpdatesSettings, { project: "web" }) }) }) }), { theme: "light" });
  await screen.findByTestId("ticket-updates-settings");
  expect(screen.getAllByRole("radio")).toHaveLength(4);
  expect(screen.getByRole<HTMLInputElement>("radio", { name: /Plan and decisions/ }).checked).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Save sharing settings" }).disabled).toBe(true);
  ui.unmount();query.clear();
 });

 it("lets only Code-authorized editors save", async () => {
  const readOnly = mount(false);
  await screen.findByTestId("ticket-updates-settings");
  expect(screen.queryByRole("button", { name: "Save sharing settings" })).toBeNull();
  expect((screen.getByRole("radio", { name: /Full updates/ }).closest("fieldset") as HTMLFieldSetElement).disabled).toBe(true);
  readOnly.close();
 });
});
