// @vitest-environment jsdom
// The project page's one address scheme (batch 1203 project frame): every old or unknown address is rewritten to the page it opens, and the tab row is the same on every tab.
import { expect, it, afterEach, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { resolveAddress, wikiAddress } from "../../packages/ui/src/screens/project/project-address.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { projectFixture } from "./support/project-fixture.js";
afterEach(() => { vi.restoreAllMocks(); });

const none = { sources: false, skills: false }, all = { sources: false, skills: true };
const at = (search: string, offered = all, hash = "") => { const result = resolveAddress(new URLSearchParams(search), hash, offered); return result.search + result.hash; };

// One-plan C.3: three tabs. Environment, Wiki and Sources folded into Setup; How we work, Lessons and Skills into Settings.
it("old addresses are rewritten to the new tab and section", () => {
 expect(at("?tab=overview")).toBe("");
 expect(at("?tab=tasks")).toBe("");
 expect(at("?tab=environment")).toBe("?tab=setup");
 expect(at("?tab=skills")).toBe("?tab=settings#skills");
 expect(at("?tab=lessons")).toBe("?tab=settings#learned");
 expect(at("?tab=people")).toBe("?tab=settings#people");
 expect(at("?linear=result")).toBe("?tab=settings&linear=result");
 expect(at("?slack=cancelled")).toBe("?tab=settings&slack=cancelled");
 expect(at("?view=models&tab=how-we-work")).toBe("?tab=settings#how-a-task-runs");
 expect(at("?tab=how-we-work&view=learned")).toBe("?tab=settings#learned");
 expect(at("?tab=how-we-work&view=skills")).toBe("?tab=settings#skills");
 expect(at("?tab=how-we-work&view=rules")).toBe("?tab=settings");
 expect(at("?tab=how-we-work&view=history")).toBe("?tab=settings#history");
 expect(at("?tab=how-we-work&step=build")).toBe("?tab=settings&step=build");
 expect(at("?tab=sources")).toBe("");
 expect(resolveAddress(new URLSearchParams("?tab=sources"), "", { ...all, sources: true }).search).toBe("?tab=setup");
});
it("a valid address is kept as it is, with its own values", () => {
 expect(at("?tab=setup")).toBe("?tab=setup");
 // The wiki is its own page now: its view and page are not the Setup tab's.
 expect(at("?tab=setup&view=ask")).toBe("?tab=setup");
 expect(at("?tab=settings", all, "#limits")).toBe("?tab=settings#limits");
 expect(at("?tab=settings&step=check", all, "#learned")).toBe("?tab=settings&step=check#learned");
 expect(at("", all, "#start-work")).toBe("#start-work");
});
it("an unknown value, or a pill this install does not offer, is dropped", () => {
 expect(at("?tab=bogus")).toBe("");
 expect(at("?tab=wiki", none)).toBe("");
 expect(at("?tab=skills", none)).toBe("?tab=settings");
 expect(at("?tab=how-we-work&view=bogus")).toBe("?tab=settings");
 expect(at("?tab=how-we-work&step=bogus")).toBe("?tab=settings");
 expect(at("?tab=how-we-work&view=skills", none)).toBe("?tab=settings");
 expect(at("?tab=environment&view=learned&page=x")).toBe("?tab=setup");
});

it("the wiki's old addresses open the reader's own page and keep the page or list asked for", () => {
 const to = (search: string) => wikiAddress(new URLSearchParams(search))?.search;
 expect(to("?tab=wiki")).toBe("");
 expect(to("?tab=wiki&page=billing")).toBe("?page=billing");
 expect(to("?tab=wiki&view=ask")).toBe("?view=ask");
 expect(to("?tab=setup&view=disputed")).toBe("?view=disputed");
 expect(to("?tab=setup&page=billing")).toBe("?page=billing");
 expect(to("?tab=setup&view=setup")).toBe("");
 expect(to("?tab=wiki&view=bogus&page=x")).toBe("?page=x");
 expect(to("?tab=setup")).toBeUndefined();
 expect(to("?tab=environment&page=x")).toBeUndefined();
 expect(to("")).toBeUndefined();
});

function Where() { const location = useLocation(); return h("output", { "data-testid": "where" }, location.pathname + location.search + location.hash); }
function mount(path: string, tabs: Array<{ path: RegExp; status: number }> = [{ path: /\/wiki$|\/skills$/u, status: 404 }], overview = projectFixture()) {
 const f = fakeHost(async request => request.path === "/v1/app/changes" ? { status: 200, body: { notices: [], next: "settled" } } : tabs.some(rule => rule.path.test(request.path.split("?")[0]!)) ? { status: 404, body: { error: { code: "NOT_FOUND", message: "no" } } } : request.method === "GET" ? { status: 200, body: overview } : { status: 202, body: {} });
 const query = createQueryClient(), ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [path], children: h(Announcer, { children: h("div", {}, h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }), h(Where, {})) }) }) }) }), { theme: "light" });
 return { ...f, ...ui, close() { ui.unmount(); query.clear(); } };
}
const where = () => screen.getByTestId("where").textContent;

it("the page rewrites an old or unknown address in the address bar", async () => {
 for (const [from, to] of [["?tab=overview", ""], ["?tab=tasks", ""], ["?tab=bogus", ""], ["?tab=environment", "?tab=setup"], ["?tab=people", "?tab=settings#people"]]) {
  const f = mount("/app/projects/payments" + from);
  try {
   await screen.findByRole("heading", { level: 1, name: "payments" });
   await waitFor(() => expect(where(), from).toBe("/app/projects/payments" + to));
  } finally { f.close(); }
 }
});
it("every tab shows the same name and the same tab row: Tasks, Setup, Settings", async () => {
 for (const address of ["", "?tab=setup", "?tab=environment", "?tab=settings"]) {
  const f = mount("/app/projects/payments" + address);
  try {
   await screen.findByRole("heading", { level: 1, name: "payments" });
   expect(within(screen.getByRole("tablist", { name: "Project" })).getAllByRole("tab").map(tab => tab.textContent), address).toEqual(["Tasks", "Setup", "Settings"]);
   expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
   expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).toBeNull();
   expect((await screen.findByTestId("project-role")).textContent).toBe("You: Maintainer");
   expect(screen.queryByRole("tab", { name: "Overview" })).toBeNull();
  } finally { f.close(); }
 }
});
it("pressing a tab changes the address to its own address", async () => {
 const f = mount("/app/projects/payments");
 try {
  await screen.findByRole("heading", { level: 1, name: "payments" });
  screen.getByRole("tab", { name: "Setup" }).click();
  await waitFor(() => expect(where()).toBe("/app/projects/payments?tab=setup"));
  screen.getByRole("tab", { name: "Tasks" }).click();
  await waitFor(() => expect(where()).toBe("/app/projects/payments"));
 } finally { f.close(); }
});

it("a project with no agents shows no empty 'Agents on this project' card, and one with agents shows it", async () => {
 const none = mount("/app/projects/payments", undefined, projectFixture({ agents: [] }));
 try {
  await screen.findByRole("heading", { level: 1, name: "payments" });
  expect(screen.queryByRole("heading", { name: "Agents on this project" })).toBeNull();
 } finally { none.close(); }
 const f = mount("/app/projects/payments");
 try {
  await screen.findByRole("heading", { level: 1, name: "payments" });
  expect(await screen.findByRole("heading", { name: "Agents on this project" })).toBeTruthy();
 } finally { f.close(); }
});
