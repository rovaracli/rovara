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
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { renderUi } from "./support/render.js";
import { FIRST_UPDATE_LATE_WORDS, FIRST_UPDATE_WORDS, FirstUpdateNote, RESTART_WORDS, RestartNote, decidedWhile } from "../../packages/ui/src/screens/session/stream/WaitingNotes.js";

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

describe("a task that has no line yet, or whose worker restarts after an approval wait", () => {
  const NOW = Date.parse("2026-12-02T12:00:00.000Z"), at = (msAgo: number) => new Date(NOW - msAgo).toISOString();
  it("says a new machine is starting and about how long, then that it is taking longer than usual", () => {
    vi.useFakeTimers({ now: NOW });
    const first = renderUi(h(MantineDesktopArea, { children: h(FirstUpdateNote, { startedAt: at(30_000) }) }));
    expect(screen.getByTestId("session-stream-empty").textContent).toBe(FIRST_UPDATE_WORDS);
    // Beta 1210: a fresh machine takes about 5 minutes, so the line says so and turns "longer than usual" only after 10.
    expect(FIRST_UPDATE_WORDS).toMatch(/Starting a machine for this work.*about 5 minutes/u);
    first.unmount();
    const six = renderUi(h(MantineDesktopArea, { children: h(FirstUpdateNote, { startedAt: at(6 * 60_000) }) }));
    expect(screen.getByTestId("session-stream-empty").textContent).toBe(FIRST_UPDATE_WORDS);
    six.unmount();
    renderUi(h(MantineDesktopArea, { children: h(FirstUpdateNote, { startedAt: at(11 * 60_000) }) }));
    expect(screen.getByTestId("session-stream-empty").textContent).toBe(FIRST_UPDATE_LATE_WORDS);
  });

  it("says a new machine may start after an approval that came after a long wait, until the next line arrives", () => {
    vi.useFakeTimers({ now: NOW });
    const decided = decidedWhile(at(8 * 60_000), 4, NOW);
    const waiting = renderUi(h(MantineDesktopArea, { children: h(RestartNote, { decided, lines: 4 }) }));
    expect(screen.getByTestId("session-stream-restarting").textContent).toBe(RESTART_WORDS);
    waiting.unmount();
    // A new line has come in: the worker is back.
    const back = renderUi(h(MantineDesktopArea, { children: h(RestartNote, { decided, lines: 5 }) }));
    expect(screen.queryByTestId("session-stream-restarting")).toBeNull();
    back.unmount();
    // A quick approval: the worker was still there.
    renderUi(h(MantineDesktopArea, { children: h(RestartNote, { decided: decidedWhile(at(2 * 60_000), 4, NOW), lines: 4 }) }));
    expect(screen.queryByTestId("session-stream-restarting")).toBeNull();
  });
});
