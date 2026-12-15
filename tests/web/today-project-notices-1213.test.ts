// @vitest-environment jsdom
// Owner 12-13: the Inbox page is deleted, so "Projects that need an admin" (Code's notices "Setup needs repair" and "Nightly upkeep paused", which only the Inbox drew) now show on Today, for a person who
// administers something. Same facts as the Inbox rows had: the project, the kind in words, Code's sentence, the time, and where it opens (the project's page).
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { ProjectNoticesSchema } from "@agentx/contracts/web";
import { TodayScreen } from "../../packages/ui/src/screens/today/TodayScreen.js";
import { PROJECT_NOTICES_WORDS } from "../../packages/ui/src/screens/today/ProjectNotices.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { h } from "./support/h.js";
import { renderUi } from "./support/render.js";
import { expectNoAxeViolations } from "./support/axe.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";

afterEach(() => { cleanup(); });
const NOTICE = (project: string, kind: "setup_broken" | "upkeep_paused" = "setup_broken", extra: Record<string, unknown> = {}) => ({ id: `${kind}.1763380800000.${project}`, kind, project, status: kind === "setup_broken" ? "Setup needs repair. Fix setup on the setup page." : "Nightly upkeep is paused: this month's upkeep limit is used up.", at: "2026-11-17T11:00:00.000Z", ...extra });
const NOTICES_PATH = "/v1/app/inbox/project-notices";
const ERROR = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const admin = () => navFixture({ me: { developerId: "a".repeat(64), name: "Ada", orgRole: "admin" } });
const projectAdmin = () => navFixture({ projects: [{ name: "payments", agents: [], myRole: "maintainer" }] });
const Where = () => { const at = useLocation();return h("p", { "data-testid": "where" }, at.pathname); };

function mount(options: { nav?: ReturnType<typeof navFixture>; notices?: (request: ApiRequest) => ApiResponse } = {}) {
 const f = fakeHost(async request => {
  if (request.path === NOTICES_PATH) return (options.notices ?? (() => ({ status: 200, body: { items: [] } })))(request);
  if (request.path.split("?")[0] === "/v1/app/sessions") return { status: 200, body: { tasks: [] } };
  if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (request.path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 });
 const query = createQueryClient();
 query.setQueryData(["nav"], options.nav ?? admin());
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app"], children: h(Routes, {}, h(Route, { path: "/app", element: h(TodayScreen, {}) }), h(Route, { path: "*", element: h(Where, {}) })) }) }) }));
 return { ...f, query, noticeCalls: () => f.request.mock.calls.map(([request]) => request).filter(request => request.path === NOTICES_PATH) };
}

it("shows the project notices on Today for an admin: the project, the kind in words, Code's sentence and the time, each opening the project's page", async () => {
 const f = mount({ notices: () => ({ status: 200, body: ProjectNoticesSchema.parse({ items: [NOTICE("payments"), NOTICE("beacon-api", "upkeep_paused")] }) }) });
 const section = await screen.findByTestId("project-notices");
 expect(section.querySelector("h2")?.textContent).toContain(PROJECT_NOTICES_WORDS.title);
 const rows = await within(section).findAllByTestId("project-notice-row");
 expect(rows).toHaveLength(2);
 expect(rows.map(row => within(row).getByTestId("project-notice-project").getAttribute("href"))).toEqual(["/app/projects/payments", "/app/projects/beacon-api"]);
 expect(rows.map(row => within(row).getByTestId("project-notice-open").getAttribute("href"))).toEqual(["/app/projects/payments", "/app/projects/beacon-api"]);
 expect(within(rows[0]!).getByTestId("project-notice-kind").textContent).toBe("Setup needs repair");
 expect(within(rows[0]!).getByTestId("project-notice-status").textContent).toBe("Setup needs repair. Fix setup on the setup page.");
 expect(within(rows[1]!).getByTestId("project-notice-kind").textContent).toBe("Nightly upkeep paused");
 expect(within(rows[1]!).getByTestId("project-notice-status").textContent).toBe("Nightly upkeep is paused: this month's upkeep limit is used up.");
 expect(rows[0]!.querySelector("time")?.getAttribute("datetime")).toBe("2026-11-17T11:00:00.000Z");
 // Asked once, with no query (nothing about a person or a company is sent), and the page is still Today.
 expect(f.noticeCalls()).toHaveLength(1);
 expect(f.noticeCalls()[0]).toMatchObject({ method: "GET", path: NOTICES_PATH });
 expect(screen.getByTestId("today")).toBeTruthy();
});

it("the Open project button goes to the project's page", async () => {
 mount({ notices: () => ({ status: 200, body: { items: [NOTICE("payments")] } }) });
 fireEvent.click(await screen.findByTestId("project-notice-open"));
 expect((await screen.findByTestId("where")).textContent).toBe("/app/projects/payments");
});

it("a project's administrator who is not a company admin is asked too (Code answers only a notice about a project they administer)", async () => {
 const f = mount({ nav: projectAdmin(), notices: () => ({ status: 200, body: { items: [NOTICE("payments")] } }) });
 expect(await screen.findByTestId("project-notice-row")).toBeTruthy();
 expect(f.noticeCalls()).toHaveLength(1);
});

it("a person who administers nothing never asks for the notices and sees no section", async () => {
 const f = mount({ nav: navFixture(), notices: () => ({ status: 200, body: { items: [NOTICE("payments")] } }) });
 await screen.findByTestId("today");
 await waitFor(() => { expect(screen.getByTestId("today-needs-you")).toBeTruthy(); });
 expect(f.noticeCalls()).toHaveLength(0);
 expect(screen.queryByTestId("project-notices")).toBeNull();
});

it("shows no section when there is no notice", async () => {
 const f = mount();
 await screen.findByTestId("today-needs-you");
 await waitFor(() => { expect(f.noticeCalls().length).toBeGreaterThan(0); });
 expect(screen.queryByTestId("project-notices")).toBeNull();
 expect(screen.queryByTestId("project-notices-error")).toBeNull();
});

it("draws the project's name and Code's sentence as text, never as markup, and builds the link from the name alone", async () => {
 mount({ notices: () => ({ status: 200, body: { items: [NOTICE("payments", "setup_broken", { status: "<img src=x onerror=alert(1)> Setup needs repair." })] } }) });
 expect(await screen.findByText(/<img src=x onerror=alert\(1\)> Setup needs repair\./u)).toBeTruthy();
 expect(document.querySelector("img")).toBeNull();
 expect(screen.getByTestId("project-notice-project").getAttribute("href")).toBe("/app/projects/payments");
});

it("draws a notice kind it does not know as a plain update", async () => {
 mount({ notices: () => ({ status: 200, body: { items: [NOTICE("payments", "setup_broken", { kind: "billing_paused", id: "billing_paused.1763380800000.payments" })] } }) });
 expect((await screen.findByTestId("project-notice-kind")).textContent).toBe("Update");
});

it("a failed read is never an all-clear: it says the notices could not be loaded and offers to check again, and the tasks are unchanged", async () => {
 let fail = true;
 const f = mount({ notices: () => fail ? ERROR(502, "RUNTIME_UNAVAILABLE", "Rovara Code sent an inbox answer Cloud couldn't read.") : { status: 200, body: { items: [NOTICE("payments")] } } });
 const error = await screen.findByTestId("project-notices-error");
 expect(error.textContent).toContain("Rovara couldn't load project notices.");
 expect(error.getAttribute("role")).toBe("alert");
 expect(screen.queryByTestId("project-notices")).toBeNull();
 expect(await screen.findByTestId("today-needs-you")).toBeTruthy();
 fail = false;
 fireEvent.click(within(error).getByRole("button", { name: "Check project notices again" }));
 expect(await screen.findByTestId("project-notice-row")).toBeTruthy();
 expect(screen.queryByTestId("project-notices-error")).toBeNull();
 expect(f.noticeCalls().length).toBeGreaterThan(1);
});

it("a notices answer Cloud rejects (a notice it cannot read) is a failed read, not an empty one", async () => {
 mount({ notices: () => ({ status: 200, body: { items: [{ id: "x" }] } }) });
 expect(await screen.findByTestId("project-notices-error")).toBeTruthy();
 expect(screen.queryByTestId("project-notices")).toBeNull();
});

it("reads the notices again every 30 seconds", async () => {
 const f = mount({ notices: () => ({ status: 200, body: { items: [NOTICE("payments")] } }) });
 await screen.findByTestId("project-notice-row");
 const observer = f.query.getQueryCache().find({ queryKey: ["inbox", "project-notices"] })!.observers[0]!;
 expect(observer.options.refetchInterval).toBe(30_000);
});

it("has no accessibility violations with notices on Today", async () => {
 mount({ notices: () => ({ status: 200, body: { items: [NOTICE("payments"), NOTICE("payments", "upkeep_paused")] } }) });
 await screen.findAllByTestId("project-notice-row");
 await expectNoAxeViolations(document.body);
});
