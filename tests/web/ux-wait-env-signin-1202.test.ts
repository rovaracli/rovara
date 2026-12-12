// @vitest-environment jsdom
// UX-WAIT-ENV-SIGNIN-1202: what a person sees while Rovara waits, on the Environment page, and when a sign-in is not linked to a company.
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { screen } from "@testing-library/react";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { renderUi } from "./support/render.js";

afterEach(() => { vi.useRealTimers(); });

describe("the project page while its first read is on its way", () => {
  it("draws the page's own layout, and after 3 seconds says what it is waiting for", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const f = fakeHost(async request => request.path.endsWith("/overview") ? new Promise<never>(() => undefined) : { status: 200, body: { notices: [], next: "settled" } });
    const query = createQueryClient();
    renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/payments"], children: h(Announcer, { children: h(Routes, {}, h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) })) }) }) }) }));
    expect(await screen.findByTestId("project-loading")).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "Loading the project" })).toBeTruthy();
    expect(screen.queryByText(/Still loading/u)).toBeNull();
    await vi.advanceTimersByTimeAsync(3_100);
    expect((await screen.findByRole("status")).textContent).toMatch(/Still loading\. Rovara is checking your access to this project/u);
    query.clear();
  });
});
