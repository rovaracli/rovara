// @vitest-environment jsdom
// Mocks 12-11 frame 05 (Triage #7, owner decision 5): the sign-in ended. A bar above the app says so and when the page stopped updating; reading stays open; every action locks with its reason beside it;
// a page that shows money or secrets also gets a blocking dialog; a network drop is not this (no bar); the tab says "Signed out"; a typed draft is kept on the device.
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { AppHostProvider, type ApiRequest, type ApiResponse, type AppHost } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { createApiClient } from "../../packages/ui/src/api/client.js";
import { Button } from "../../packages/ui/src/design/Button.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { SIGN_IN_AGAIN_TO_DECIDE, showsMoneyOrSecrets, useDeviceDraft } from "../../packages/ui/src/design/sign-in-ended.js";
import { SCROLL_STORAGE_KEY, SessionEnded } from "../../packages/ui/src/shell/SessionEnded.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const PERSON = "a".repeat(64);
const nav = { me: { developerId: PERSON, name: "Priya", orgRole: "admin" }, org: { name: "Example Co" }, projects: [], shared: { agents: [], sessions: [] }, features: { localAgents: false, usage: false, admin: true, chains: false, notices: false, describe: false } };
const refused = (status: number, code: string): ApiResponse => ({ status, body: { error: { code, message: "x" } } });
const off = (element: HTMLElement): boolean => element.hasAttribute("disabled");
afterEach(() => { cleanup();document.title = "Rovara"; });

function mount(children: ReactNode, options: { path?: string; offline?: boolean; extra?: Partial<AppHost> } = {}) {
 let ended = false;
 const f = fakeHost(async (request: ApiRequest) => {
  if (request.path === "/v1/app/nav") return { status: 200, body: nav };
  if (request.path === "/v1/app/projects" && options.offline === true) throw new Error("offline");
  if (request.path === "/v1/app/projects" && ended) return refused(401, "AUTH_REQUIRED");
  return { status: 200, body: {} };
 });
 Object.assign(f.host, { signInInPlace: async () => "signed-in" as const }, options.extra ?? {});
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app"], children: h(MantineDesktopArea, null, h(SessionEnded, { ...(options.path === undefined ? {} : { path: options.path }) }, children)) }) }) }), { theme: "light" });
 const api = createApiClient(f.host);
 const open = async () => { await query.fetchQuery({ queryKey: ["nav"], queryFn: () => api.get("/v1/app/nav", { parse: value => value }) }); };
 const read = () => api.get("/v1/app/projects", { parse: value => value }, undefined, { retry: "never" }).catch(() => undefined);
 return { ...f, query, ui, open, read, end() { ended = true; } };
}

describe("the bar", () => {
 it("shows on a 401: what happened, when the page stopped updating, and one Sign in again; the page stays readable", async () => {
  const m = mount(h("p", { "data-testid": "page" }, "Plan v1"));
  await m.open();
  expect(screen.queryByTestId("session-ended-bar")).toBeNull();
  m.end();await m.read();
  const bar = await screen.findByTestId("session-ended-bar");
  expect(bar.textContent).toContain("Your sign-in ended. This page stopped updating at ");
  expect(bar.textContent).toContain(", so it may be out of date. Anything you typed is kept.");
  expect(within(bar).getByTestId("session-ended-time").textContent).toMatch(/^\d{1,2}:\d{2} [ap]m$/u);
  expect(within(bar).getByTestId("session-ended-sign-in").textContent).toBe("Sign in again");
  expect(screen.getByTestId("page").textContent).toBe("Plan v1");
  // Not a dialog on an ordinary page: reading stays open.
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(m.host.signIn).not.toHaveBeenCalled();
 });

 it("a network drop keeps its own message and never shows the bar", async () => {
  const m = mount(h("p", null, "Plan v1"), { offline: true });
  await m.open();
  await expect(createApiClient(m.host).get("/v1/app/projects", { parse: value => value }, undefined, { retry: "never" })).rejects.toMatchObject({ code: "NETWORK_ERROR", message: "Couldn't reach Rovara. Check your connection and try again." });
  expect(screen.queryByTestId("session-ended-bar")).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
 });

 it("puts Signed out in front of the tab's title, and takes it away after the sign-in", async () => {
  document.title = "Add CSV export to orders · Rovara";
  const m = mount(null, { extra: { signInInPlace: async () => "signed-in" as const } });
  await m.open();
  m.end();await m.read();
  await screen.findByTestId("session-ended-bar");
  expect(document.title).toBe("Signed out · Add CSV export to orders · Rovara");
  fireEvent.click(screen.getByTestId("session-ended-sign-in"));
  await waitFor(() => expect(screen.queryByTestId("session-ended-bar")).toBeNull());
  await waitFor(() => expect(document.title).toBe("Add CSV export to orders · Rovara"));
 });

 it("on a phone the bar is the same bar (two lines, a full-width button by its style rule)", async () => {
  const m = mount(null);
  await m.open();m.end();await m.read();
  const bar = await screen.findByTestId("session-ended-bar");
  expect(bar.hasAttribute("data-ended-bar")).toBe(true);
  expect(bar.querySelector("[data-ended-text]")).not.toBeNull();
  expect(bar.querySelector("[data-ended-buttons]")).not.toBeNull();
 });

 it("blocked windows: the bar offers Sign in on this page, which keeps the scroll place and goes through the sign-in page", async () => {
  const m = mount(null, { extra: { signInInPlace: async () => "blocked" as const } });
  await m.open();m.end();await m.read();
  fireEvent.click(await screen.findByTestId("session-ended-sign-in"));
  expect((await screen.findByTestId("session-ended-blocked")).textContent).toContain("sign in on this page instead");
  fireEvent.click(screen.getByTestId("session-ended-leave"));
  expect(m.host.signIn).toHaveBeenCalledWith("/app/live", { automatic: true });
  expect(JSON.parse(m.storage.get(SCROLL_STORAGE_KEY) ?? "{}")).toMatchObject({ path: "/app/live" });
 });
});

describe("locked actions", () => {
 it("every design button but Sign in again is greyed with the reason beside it, and Sign in again stays pressable", async () => {
  const m = mount(h("div", null, h(Button, { variant: "primary" }, "Approve plan"), h(Button, null, "Ask for changes"), h(Button, { variant: "quiet" }, "Read the plan")));
  await m.open();
  expect(off(screen.getByRole("button", { name: "Approve plan" }))).toBe(false);
  m.end();await m.read();
  await screen.findByTestId("session-ended-bar");
  const approve = screen.getByRole("button", { name: /Approve plan/u });
  expect(off(approve)).toBe(true);
  expect(off(screen.getByRole("button", { name: /Ask for changes/u }))).toBe(true);
  expect(off(screen.getByRole("button", { name: /Read the plan/u }))).toBe(true);
  expect(off(screen.getByTestId("session-ended-sign-in"))).toBe(false);
  // The reason is beside the buttons and read with them.
  expect(screen.getAllByText(SIGN_IN_AGAIN_TO_DECIDE).length).toBeGreaterThan(0);
  expect(document.getElementById(approve.getAttribute("aria-describedby") ?? "")?.textContent).toBe(SIGN_IN_AGAIN_TO_DECIDE);
 });

 it("with the sign-in in place the buttons work again", async () => {
  const m = mount(h(Button, { variant: "primary" }, "Approve plan"), { extra: { signInInPlace: async () => "signed-in" as const } });
  await m.open();m.end();await m.read();
  await screen.findByTestId("session-ended-bar");
  fireEvent.click(screen.getByTestId("session-ended-sign-in"));
  await waitFor(() => expect(off(screen.getByRole("button", { name: "Approve plan" }))).toBe(false));
 });
});

describe("money and secrets pages", () => {
 it("tells which pages are which", () => {
  for (const where of ["/app/admin/money/budgets", "/app/admin/money/limits", "/app/admin/ai-spending", "/app/admin/connections", "/app/admin/product-ai", "/app/projects/orders-web?tab=setup", "/app/projects/orders-web/environment"]) expect(showsMoneyOrSecrets(where), where).toBe(true);
  for (const where of ["/app", "/app/sessions/ses_abc", "/app/projects/orders-web", "/app/projects/orders-web?tab=settings", "/app/admin/people", "/app/admin/audit"]) expect(showsMoneyOrSecrets(where), where).toBe(false);
 });

 it.each(["/app/admin/money/budgets", "/app/projects/orders-web?tab=setup"])("%s: a blocking dialog with Sign in again, as well as the bar", async path => {
  const m = mount(h("p", null, "Spent $412.60"), { path, extra: { signInInPlace: async () => "signed-in" as const } });
  await m.open();m.end();await m.read();
  const dialog = await screen.findByRole("dialog", { name: "Your sign-in ended" });
  expect(dialog.textContent).toContain("shows money or secrets");
  expect(within(dialog).queryByRole("button", { name: "Close dialog" })).toBeNull();
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.getByRole("dialog", { name: "Your sign-in ended" })).toBeTruthy();
  fireEvent.click(within(dialog).getByTestId("session-ended-dialog-sign-in"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
 });
});

describe("a typed draft", () => {
 it("is kept on the device by what it is for, and dropped once sent", () => {
  const f = fakeHost();
  function Box() { const { draft, keep, drop } = useDeviceDraft("task-1"); return h("div", null, h("textarea", { "aria-label": "Message", value: draft, onChange: (event: { target: { value: string } }) => { keep(event.target.value); } }), h("button", { onClick: drop }, "sent")); }
  const first = renderUi(h(AppHostProvider, { host: f.host, children: h(Box) }), { theme: "light" });
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Please keep the column order" } });
  expect(f.storage.get("rovara.draft.task-1")).toBe("Please keep the column order");
  first.unmount();
  renderUi(h(AppHostProvider, { host: f.host, children: h(Box) }), { theme: "light" });
  expect(screen.getByLabelText("Message")).toHaveProperty("value", "Please keep the column order");
  fireEvent.click(screen.getByText("sent"));
  expect(f.storage.get("rovara.draft.task-1")).toBe("");
 });
});

