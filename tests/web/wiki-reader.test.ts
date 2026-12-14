// @vitest-environment jsdom
// WIKI-CLOUD: the wiki reader on the REAL routes (appRoutes + shell): the page tree, the page with numbered source marks, rendered diagrams, the freshness line, the settings drawer, the empty state, search, Ask, and the old addresses.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, configure, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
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
import { howWeWorkView } from "./support/how-we-work-view.js";
import { wikiAnswers, wikiHistory, wikiIndex, wikiPage, wikiSearch, wikiSettings, wikiTree, type WikiFixtureOptions } from "./support/wiki-fixture.js";

configure({ asyncUtilTimeout: 5000 });
globalThis.ResizeObserver ??= class { observe(): void { /* none */ } unobserve(): void { /* none */ } disconnect(): void { /* none */ } };
afterEach(cleanup);
const ROOT = "/v1/app/projects/payments";
const BILLING = "beacon-api--billing";
const json = (status: number, body: unknown): ApiResponse => ({ status, body });
const refuse = (status: number, code: string, message: string) => json(status, { error: { code, message } });
const buildView = (extra: Record<string, unknown> = {}) => ({ status: "built", limits: { pages: 300 }, canManage: true, aiKey: "connected", agents: { on: false }, wiki: { pages: 7, refreshPages: 1 }, ...extra });
const corrections = (page: string) => ({ project: "payments", pageId: page, you: { role: "maintainer", addNote: true, markWrong: true, approveNotes: true, resolveMarks: true, seeDisputed: true }, notes: [] });

interface Options { wiki?: WikiFixtureOptions; build?: Record<string, unknown>; write?: (request: ApiRequest) => ApiResponse | undefined; initial?: string; own?: (path: string, request: ApiRequest) => ApiResponse | undefined; canManage?: boolean }
export function mount(options: Options = {}) {
  const overview = projectFixture();
  overview.project.repositories = [{ name: "beacon-api", fullName: "acme/beacon-api", defaultBranch: "main" }, { name: "beacon-web", fullName: "acme/beacon-web", defaultBranch: "main" }] as unknown as typeof overview.project.repositories;
  const wiki = options.wiki ?? {}, nav = navFixture(), sends: ApiRequest[] = [];
  const f = fakeHost(async (request: ApiRequest) => {
    const url = new URL(request.path, "https://x.example"), path = url.pathname;
    if (request.method !== "GET") { sends.push(request); return options.write?.(request) ?? refuse(404, "NOT_FOUND", "no"); }
    const own = options.own?.(path, request);
    if (own !== undefined) return own;
    if (path === "/v1/app/me") return json(200, meFixture());
    if (path === "/v1/app/nav") return json(200, nav);
    if (path === "/v1/app/changes") return json(200, { notices: [], next: "settled" });
    if (path.startsWith(ROOT + "/overview")) return json(200, overview);
    if (path === ROOT + "/how-we-work") return json(200, howWeWorkView());
    if (path === ROOT + "/wiki") return json(200, wikiIndex("payments", wiki));
    if (path === ROOT + "/wiki/tree") return wiki.legacy === true ? refuse(404, "NOT_FOUND", "route not found") : json(200, wikiTree("payments", wiki));
    if (path === ROOT + "/wiki/history") return wiki.legacy === true ? refuse(404, "NOT_FOUND", "route not found") : json(200, wikiHistory("payments", wiki));
    if (path === ROOT + "/wiki/settings") return wiki.legacy === true ? refuse(404, "NOT_FOUND", "route not found") : json(200, wikiSettings("payments", wiki));
    if (path === ROOT + "/wiki/answers") return json(200, wikiAnswers());
    if (path === ROOT + "/wiki/search") return json(200, wikiSearch("payments", url.searchParams.get("q") ?? ""));
    if (path === ROOT + "/wiki/gaps") return json(200, { project: "payments", more: false, items: [] });
    if (path === ROOT + "/wiki/disputed") return json(200, { project: "payments", more: false, items: [] });
    if (path === ROOT + "/wiki-build") return json(200, buildView({ canManage: options.canManage !== false, ...options.build }));
    if (path === ROOT + "/wiki-map") return json(200, { status: "none", canManage: true });
    if (path === ROOT + "/upkeep") return refuse(404, "NOT_FOUND", "route not found");
    const page = /^\/v1\/app\/projects\/payments\/wiki\/pages\/([^/]+)$/u.exec(path);
    if (page !== null) { const one = wikiPage("payments", page[1]!, wiki); return one === undefined ? refuse(404, "NOT_FOUND", "That wiki page is not there.") : json(200, one); }
    const cor = /^\/v1\/app\/projects\/payments\/wiki\/pages\/([^/]+)\/corrections$/u.exec(path);
    if (cor !== null) return json(200, corrections(cor[1]!));
    if (/\/wiki\/pages\/[^/]+\/lessons$/u.test(path)) return refuse(404, "NOT_FOUND", "route not found");
    return refuse(404, "NOT_FOUND", "route not found");
  });
  f.storage.set("rovara.theme", "light");
  const query = createQueryClient();
  query.setDefaultOptions({ queries: { retry: false, staleTime: 0 } });
  query.setQueryData(["nav"], nav);
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [options.initial ?? `/app/projects/payments/wiki?page=${BILLING}`] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }) }));
  return { ...f, sends, router, query, close() { ui.unmount(); router.dispose(); query.clear(); } };
}

describe("the page tree", () => {
  it("lists the pages in Code's groups, nested by parent and order, with the page being read marked", async () => {
    const f = mount();
    try {
      const tree = await screen.findByRole("navigation", { name: "Wiki pages" });
      const groups = within(tree.parentElement!).getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
      expect(groups).toEqual(["Overview", "Repositories", "How the repos connect"].filter((one) => groups.includes(one)));
      expect(groups).toContain("Overview");
      // The module page nests under its repository page.
      const repo = within(tree).getByRole("link", { name: /^beacon-api$/u }).closest("li")!;
      expect(within(repo).getByRole("link", { name: /^billing/u })).toBeTruthy();
      expect(within(tree).getByRole("link", { name: /billing/u }).getAttribute("aria-current")).toBe("page");
      // A page that needs a look carries a "!" and the words for it.
      expect(within(tree).getByRole("link", { name: /beacon-agents.*Disputed/u })).toBeTruthy();
    } finally { f.close(); }
  });
  it("opens the overview when the address names no page, and a link in the tree opens that page with its address", async () => {
    const f = mount({ initial: "/app/projects/payments/wiki" });
    try {
      expect(await screen.findByRole("heading", { name: "Product overview" })).toBeTruthy();
      fireEvent.click(within(screen.getByRole("navigation", { name: "Wiki pages" })).getByRole("link", { name: /^Glossary/u }));
      expect(await screen.findByRole("heading", { name: "Glossary" })).toBeTruthy();
      expect(f.router.state.location.search).toBe("?page=glossary");
    } finally { f.close(); }
  });
  it("a collapsed branch hides its children and says so to assistive technology", async () => {
    const f = mount();
    try {
      const toggle = await screen.findByRole("button", { name: "Collapse beacon-api" });
      expect(toggle.getAttribute("aria-expanded")).toBe("true");
      fireEvent.click(toggle);
      expect(screen.getByRole("button", { name: "Expand beacon-api" }).getAttribute("aria-expanded")).toBe("false");
      expect(within(screen.getByRole("navigation", { name: "Wiki pages" })).queryByRole("link", { name: /^billing/u })).toBeNull();
    } finally { f.close(); }
  });
  it("a Code with no tree route gets the tree built from the index's parent and order", async () => {
    const f = mount({ wiki: { legacy: true } });
    try {
      const tree = await screen.findByRole("navigation", { name: "Wiki pages" });
      expect(within(within(tree).getByRole("link", { name: /^beacon-api$/u }).closest("li")!).getByRole("link", { name: /^billing/u })).toBeTruthy();
    } finally { f.close(); }
  });
});

describe("numbered source marks", () => {
  it("each sentence ends with a numbered mark; the claim list is not printed again; pressing a mark shows the exact file, lines and commit, with the code-host link", async () => {
    const f = mount();
    try {
      const mark = (await screen.findAllByRole("button", { name: "Source 1: beacon-api/src/billing/charge.ts, lines 42⁠–⁠67" }))[0]!;
      // The old per-section list of claims (with its own chips and file links) is gone: a claim's text is printed once, in the paragraph.
      expect(screen.getAllByText(/Charges go through/u)).toHaveLength(1);
      expect(screen.queryByRole("list", { name: /About the claims in/u })).toBeNull();
      fireEvent.click(mark);
      const card = await screen.findByRole("dialog", { name: /^Source 1/u, hidden: true });
      expect(within(card).getByText("beacon-api/src/billing/charge.ts")).toBeTruthy();
      expect(card.textContent).toMatch(/lines 42.{1,3}67 at [0-9a-f]{7} · Source found/u);
      const link = within(card).getByRole("link", { name: /Open on the code host/u, hidden: true });
      expect(link.getAttribute("href")).toMatch(/^https:\/\/github\.com\/acme\/beacon-api\/blob\/[0-9a-f]{40}\/src\/billing\/charge\.ts#L42-L67$/u);
    } finally { f.close(); }
  });
  it("the right column lists the same numbers as Sources, and the contents link to the sections", async () => {
    const f = mount();
    try {
      const sources = (await screen.findByRole("region", { name: /^Sources \(/u }));
      expect(within(sources).getAllByRole("listitem").length).toBeGreaterThanOrEqual(5);
      expect(within(sources).getByText("beacon-api/src/billing/charge.ts")).toBeTruthy();
      const contents = screen.getByRole("navigation", { name: "On this page" });
      const link = within(contents).getByRole("link", { name: "What it does" });
      expect(link.getAttribute("href")).toMatch(/^#wiki-section-/u);
      expect(document.getElementById(link.getAttribute("href")!.slice(1))).toBeTruthy();
    } finally { f.close(); }
  });
  it("a source number in the right column jumps to the sentence it rests on: the mark is scrolled into view and focused", async () => {
    const f = mount(), scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    try {
      const sources = (await screen.findByRole("region", { name: /^Sources \(/u }));
      const jump = within(sources).getByRole("button", { name: "Go to source 1 in the text" });
      const target = document.querySelector<HTMLElement>('[data-mark-anchor="1"]')!;
      expect(target.getAttribute("aria-label")).toMatch(/^Source 1: /u);
      // One drawing of a number carries the id, even when the number is shown twice (a paragraph and a diagram).
      expect(document.querySelectorAll('[data-mark-anchor="1"]')).toHaveLength(1);
      fireEvent.click(jump);
      expect(scroll).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(target);
      // Every number in the list that is shown in the text can be reached the same way.
      for (const button of within(sources).getAllByRole("button", { name: /^Go to source \d+ in the text$/u })) expect(document.querySelector(`[data-mark-anchor="${/\d+/u.exec(button.getAttribute("aria-label")!)![0]}"]`)).toBeTruthy();
    } finally { f.close(); }
  });
  it("a section that changed says it may be out of date, and a disputed claim marks its section", async () => {
    const f = mount();
    try {
      await screen.findByRole("heading", { name: "billing" });
      expect(screen.getAllByText("May be out of date").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Disputed").length).toBeGreaterThan(0);
    } finally { f.close(); }
  });
  it("a Code that sends no marks still gets numbered marks, counted from the claims", async () => {
    const f = mount({ wiki: { legacy: true } });
    try {
      expect((await screen.findAllByRole("button", { name: /^Source 1: beacon-api\/src\/billing\/charge\.ts/u })).length).toBeGreaterThan(0);
      expect(await screen.findByRole("region", { name: /^Sources \(/u })).toBeTruthy();
    } finally { f.close(); }
  });
});

describe("diagrams", () => {
  it("draws the page's diagram from Code's arrows, each arrow carrying its source mark, with the diagram's text one press away", async () => {
    const f = mount({ initial: "/app/projects/payments/wiki?page=overview" });
    try {
      const figure = await screen.findByTestId("wiki-diagram");
      const svg = figure.querySelector("svg")!;
      expect(svg.getAttribute("role")).toBe("img");
      expect(svg.getAttribute("aria-label")).toContain("web goes to api (calls /v2 [");
      expect(svg.querySelectorAll("g[data-node]")).toHaveLength(3);
      expect(svg.querySelectorAll("g[data-edge]")).toHaveLength(2);
      // No raw text of the diagram is printed until the person asks for it.
      expect(within(figure).getByText("Diagram as text").closest("details")!.open).toBe(false);
      expect(within(figure).getAllByRole("button", { name: /^Source \d+:/u }).length).toBeGreaterThan(0);
    } finally { f.close(); }
  });
  it("a Code that sends no arrows still draws the diagram from its Mermaid flowchart text", async () => {
    const f = mount({ initial: "/app/projects/payments/wiki?page=overview", wiki: { legacy: true } });
    try {
      const figure = await screen.findByTestId("wiki-diagram");
      expect(figure.querySelector("svg")).toBeTruthy();
      expect(figure.querySelectorAll("g[data-node]")).toHaveLength(3);
    } finally { f.close(); }
  });
});

describe("freshness line and Refresh now", () => {
  it("shows Code's sentence and the pages being updated while a build runs", async () => {
    const f = mount({ build: { status: "running", summary: { pagesPlanned: 8, pagesWritten: 3, pagesKeptFromEarlier: 0, claimsKept: 5, claimsDropped: 1 } } });
    try {
      const line = await screen.findByTestId("wiki-freshness");
      expect(line.textContent).toContain("Up to date as of ");
      expect(await screen.findByText(/5 pages updating/u)).toBeTruthy();
    } finally { f.close(); }
  });
  it("says why upkeep did not run in Code's words instead of staying silent", async () => {
    const f = mount({ wiki: { behind: true } });
    try { expect((await screen.findByTestId("wiki-upkeep-reason")).textContent).toContain("Nightly upkeep is off"); } finally { f.close(); }
  });
  it("Refresh now sends one refresh and is not offered to a person who may not manage the wiki", async () => {
    const f = mount({ write: (request) => request.path === ROOT + "/wiki-build/refresh" ? json(200, buildView({ status: "running" })) : undefined });
    try {
      fireEvent.click(await screen.findByRole("button", { name: "Refresh now" }));
      await waitFor(() => expect(f.sends.filter((request) => request.path === ROOT + "/wiki-build/refresh")).toHaveLength(1));
    } finally { f.close(); }
    const reader = mount({ canManage: false });
    try { await screen.findByTestId("wiki-freshness"); expect(screen.queryByRole("button", { name: "Refresh now" })).toBeNull(); expect(screen.queryByRole("button", { name: "Settings" })).toBeNull(); } finally { reader.close(); }
  });
  it("a Code that sends no freshness gets a line counted from the index", async () => {
    const f = mount({ wiki: { legacy: true } });
    try { expect((await screen.findByTestId("wiki-freshness")).textContent).toMatch(/^Written at [0-9a-f]{7}/u); } finally { f.close(); }
  });
});

describe("the settings drawer", () => {
  it("opens from Settings with the estimate, the last build's real cost and the controls, and closes again", async () => {
    const f = mount();
    try {
      fireEvent.click(await screen.findByRole("button", { name: "Settings" }));
      const drawer = await screen.findByRole("dialog", { name: "Wiki settings" });
      expect((await within(drawer).findByTestId("wiki-estimate")).textContent).toContain("measured on 2 earlier builds");
      const last = within(drawer).getByTestId("wiki-last-build");
      expect(last.textContent).toContain("$13.20");
      expect(last.textContent).toContain("212 sentences kept, 18 dropped");
      expect(within(drawer).getByText("Everyone with a role on this project can read the wiki.")).toBeTruthy();
      // The build row's own controls: the give-to-agents switch and Refresh now.
      expect(await within(drawer).findByRole("switch", { name: /Give the wiki to agents/u })).toBeTruthy();
      // The build row is a card like Cost and Freshness (not bare text under them).
      const buildCard = within(drawer).getByRole("heading", { name: "Build and upkeep" }).closest(".rv-wsr-card");
      expect(buildCard).not.toBeNull();
      expect(within(buildCard as HTMLElement).getByRole("switch", { name: /Give the wiki to agents/u })).toBeTruthy();
      fireEvent.click(within(drawer).getByRole("button", { name: "Close the wiki settings" }));
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Wiki settings" })).toBeNull());
    } finally { f.close(); }
  });
  it("shows the automatic upkeep switch with the estimate and who may change it; a person who may not change it sees it disabled", async () => {
    const f = mount({ wiki: { autoSwitch: true, canManage: false } });
    try {
      fireEvent.click(await screen.findByRole("button", { name: "Settings" }));
      const drawer = await screen.findByRole("dialog", { name: "Wiki settings" });
      const box = await within(drawer).findByTestId("wiki-auto-switch");
      const control = within(box).getByRole("switch", { name: "Build and keep this project's wiki up to date automatically" });
      expect(control.getAttribute("aria-checked")).toBe("true");
      expect((control as HTMLButtonElement).disabled).toBe(true);
      expect(within(box).getByTestId("wiki-auto-estimate").textContent).toContain("measured on 2 earlier builds");
      expect(within(box).getByTestId("wiki-auto-who").textContent).toBe("Company owners and admins, and this project's admins, can change this.");
      expect(f.sends).toHaveLength(0);
    } finally { f.close(); }
  });
  it("turning it on sends exactly the id and the choice, one id until it succeeds, and shows the new state; a refusal shows the server's words and keeps the old state", async () => {
    let refuse = true;
    const f = mount({ wiki: { autoSwitch: false }, write: (request) => {
      if (request.path !== ROOT + "/wiki-build/auto") return undefined;
      if (refuse) { refuse = false; return json(403, { error: { code: "FORBIDDEN", message: "Only company owners and admins, or this project's admins, can change this." } }); }
      return json(200, buildView({ auto: { on: true, label: "Build and keep this project's wiki up to date automatically", who: "Company owners and admins, and this project's admins, can change this." } }));
    } });
    try {
      fireEvent.click(await screen.findByRole("button", { name: "Settings" }));
      const drawer = await screen.findByRole("dialog", { name: "Wiki settings" });
      const control = await within(drawer).findByRole("switch", { name: "Build and keep this project's wiki up to date automatically" });
      expect(control.getAttribute("aria-checked")).toBe("false");
      expect(within(drawer).getByTestId("wiki-auto-state").textContent).toContain("Nothing is built or rewritten by itself");
      fireEvent.click(control);
      expect((await within(drawer).findByRole("alert")).textContent).toContain("Only company owners and admins");
      expect(control.getAttribute("aria-checked")).toBe("false");
      fireEvent.click(control);
      await waitFor(() => expect(f.sends.filter((send) => send.path === ROOT + "/wiki-build/auto")).toHaveLength(2));
      const sent = f.sends.filter((send) => send.path === ROOT + "/wiki-build/auto");
      expect(sent[0]!.body).toEqual({ requestId: expect.stringMatching(/^[0-9a-f-]{36}$/u) as string, on: true });
      expect((sent[1]!.body as { requestId: string }).requestId).toBe((sent[0]!.body as { requestId: string }).requestId);
    } finally { f.close(); }
  });
  it("a Code that sends no such switch shows none", async () => {
    const f = mount({ wiki: { autoSwitch: null } });
    try {
      fireEvent.click(await screen.findByRole("button", { name: "Settings" }));
      const drawer = await screen.findByRole("dialog", { name: "Wiki settings" });
      await within(drawer).findByTestId("wiki-estimate");
      expect(within(drawer).queryByTestId("wiki-auto-switch")).toBeNull();
    } finally { f.close(); }
  });
  it("there is no choice of build size: one build writes the whole wiki", async () => {
    const f = mount();
    try {
      fireEvent.click(await screen.findByRole("button", { name: "Settings" }));
      const drawer = await screen.findByRole("dialog", { name: "Wiki settings" });
      expect(within(drawer).queryByText(/Starter|Standard|Deep/u)).toBeNull();
    } finally { f.close(); }
  });
});

describe("history", () => {
  it("lists the builds in the right column with what each wrote and cost; the old 'Older versions' rail is gone", async () => {
    const f = mount();
    try {
      const history = await screen.findByRole("region", { name: "History" });
      expect(within(history).getAllByRole("listitem")).toHaveLength(2);
      expect(history.textContent).toContain("Refreshed");
      expect(history.textContent).toContain("$13.20");
      expect(screen.queryByText("Older versions")).toBeNull();
      expect(screen.queryByText(/Can.t tell yet/u)).toBeNull();
    } finally { f.close(); }
  });
});

describe("empty and building states", () => {
  it("while the first build runs it says 'Building your wiki…' with progress", async () => {
    const f = mount({ wiki: { state: "building" }, build: { status: "running", wiki: { pages: 0, refreshPages: 0 }, summary: { pagesPlanned: 8, pagesWritten: 3, pagesKeptFromEarlier: 0, claimsKept: 5, claimsDropped: 1 } } });
    try {
      expect(await screen.findByRole("heading", { name: "Building your wiki…" })).toBeTruthy();
      expect((await screen.findByTestId("wiki-building-progress")).textContent).toBe("3 of 8 pages");
      expect(screen.getByRole("progressbar", { name: "Wiki build progress" })).toBeTruthy();
    } finally { f.close(); }
  });
  it("with no wiki, a person who may build gets 'Set up the wiki', which opens the drawer where the build starts; others are told who builds it", async () => {
    const f = mount({ wiki: { state: "none" }, build: { status: "none", wiki: { pages: 0, refreshPages: 0 } } });
    try {
      fireEvent.click(await screen.findByRole("button", { name: "Set up the wiki" }));
      expect(await screen.findByRole("dialog", { name: "Wiki settings" })).toBeTruthy();
    } finally { f.close(); }
    const reader = mount({ wiki: { state: "none" }, build: { status: "none", wiki: { pages: 0, refreshPages: 0 } }, canManage: false });
    try { expect(await screen.findByText(/A project admin builds the wiki/u)).toBeTruthy(); expect(screen.queryByRole("button", { name: "Set up the wiki" })).toBeNull(); } finally { reader.close(); }
  });
});

describe("search and Ask", () => {
  it("search is in the top bar: from two characters Code's full-text search answers and a result opens its page", async () => {
    const f = mount();
    try {
      fireEvent.change(await screen.findByRole("searchbox", { name: "Search the wiki" }), { target: { value: "webhook" } });
      const results = await screen.findByTestId("wiki-results");
      fireEvent.click(await within(results).findByRole("link", { name: "billing" }));
      await waitFor(() => expect(f.router.state.location.search).toBe(`?page=${BILLING}`));
    } finally { f.close(); }
  });
  it("Ask opens in the reader with 'This page' chosen, sends one question about this page, and lists the person's earlier questions", async () => {
    const f = mount({ write: (request) => request.path === ROOT + "/answers" ? json(200, { answerId: "answer-0009", threadId: "thread-0009", outcome: "not_found", text: "", honesty: "I couldn't find this in the wiki or the code I can read.", unconfirmed: [], sources: [], wikiPages: [] }) : undefined });
    try {
      fireEvent.click(await screen.findByRole("link", { name: "Ask" }));
      const panel = await screen.findByTestId("wiki-ask");
      expect((within(panel).getByRole<HTMLInputElement>("radio", { name: /This page: billing/u })).checked).toBe(true);
      expect(await within(panel).findByText("How are refunds calculated?")).toBeTruthy();
      fireEvent.change(within(panel).getByRole("textbox"), { target: { value: "Where are refunds retried?" } });
      fireEvent.click(within(panel).getByRole("button", { name: "Ask" }));
      await waitFor(() => expect(f.sends.filter((request) => request.path === ROOT + "/answers")).toHaveLength(1));
      expect((f.sends.find((request) => request.path === ROOT + "/answers")!.body as Record<string, unknown>)["pageId"]).toBe(BILLING);
    } finally { f.close(); }
  });
});

describe("addresses", () => {
  it("the Wiki link in the project header opens the reader; Setup keeps a one-row summary", async () => {
    const f = mount({ initial: "/app/projects/payments" });
    try {
      const link = await screen.findByTestId("project-wiki-link");
      expect(link.getAttribute("href")).toBe("/app/projects/payments/wiki");
      expect(within(await screen.findByRole("tablist", { name: "Project" })).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Tasks", "Setup", "Settings"]);
      const tab = screen.getByRole("tab", { name: "Setup" });
      fireEvent.mouseDown(tab); fireEvent.click(tab);
      const row = await screen.findByTestId("setup-wiki-row");
      expect(within(row).getByTestId("setup-wiki-line").textContent).toMatch(/^7 pages\. Up to date as of /u);
      expect(within(row).getByTestId("setup-wiki-open").getAttribute("href")).toBe("/app/projects/payments/wiki");
    } finally { f.close(); }
  });
  it("the old ?tab=wiki addresses open the reader and keep the page or the list asked for", async () => {
    for (const [from, to] of [["?tab=wiki", "/app/projects/payments/wiki"], [`?tab=wiki&page=${BILLING}`, `/app/projects/payments/wiki?page=${BILLING}`], ["?tab=setup&view=disputed", "/app/projects/payments/wiki?view=disputed"], ["?tab=setup&view=setup", "/app/projects/payments/wiki"]] as const) {
      const f = mount({ initial: "/app/projects/payments" + from });
      try { await waitFor(() => expect(f.router.state.location.pathname + f.router.state.location.search).toBe(to)); } finally { f.close(); }
    }
  });
});

describe("accessibility", () => {
  it("the reader has the landmarks: search, navigation, the page region and a complementary column", async () => {
    const f = mount();
    try {
      await screen.findByRole("heading", { name: "billing" });
      expect(screen.getByRole("navigation", { name: "Wiki pages" })).toBeTruthy();
      expect(screen.getByRole("region", { name: "Wiki page" })).toBeTruthy();
      expect(screen.getByRole("complementary", { name: "About this page" })).toBeTruthy();
      expect(screen.getByRole("search")).toBeTruthy();
      vi.useRealTimers();
    } finally { f.close(); }
  });
});
