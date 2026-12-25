// @vitest-environment jsdom
// 12-25: while the Tasks list loads, the list region says it is busy and a screen reader hears one polite line (nothing new is drawn); when the list is in, the region is no longer busy and the line says so.
// Also: the status badge keeps its full width (the words never give way to a title or a narrow column).
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { MantineProvider } from "@mantine/core";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { WorkPreviewScreen } from "../../packages/ui/src/screens/work/WorkPreviewScreen.js";
import { TaskStatusWord } from "../../packages/ui/src/screens/task-view/TaskStatusWord.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { NOW, TASKS, decisionsView } from "./support/work-fixture.js";
import { VIEWS } from "./support/task-view-fixtures.js";

beforeEach(() => { vi.setSystemTime(NOW); });
afterEach(() => { vi.useRealTimers();localStorage.clear(); });

it("the list region is busy with one polite line while the tasks and decisions load, and says when they are in", async () => {
 let release: () => void = () => undefined;
 const gate = new Promise<void>(resolve => { release = resolve; });
 const replies: Record<string, ApiResponse> = {
  "/v1/app/me": { status: 200, body: meFixture() },
  "/v1/app/sessions": { status: 200, body: { tasks: TASKS } },
  "/v1/app/decisions": { status: 200, body: decisionsView() },
  "/v1/app/involved": { status: 200, body: { tasks: [] } },
  "/v1/app/lessons/inbox": { status: 200, body: { state: "on", batches: [], unavailable: [] } },
  "/v1/app/nav": { status: 200, body: navFixture({ projects: [] }) },
 };
 const f = fakeHost(async request => { const path = request.path.split("?")[0]!;if (path === "/v1/app/decisions") await gate;return replies[path] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "not served" } } }; });
 const query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/live"], children: h(Announcer, { children: h(Routes, {}, h(Route, { path: "/app/live", element: h(WorkPreviewScreen) })) }) }) }) }));
 const region = await screen.findByRole("region", { name: "Work list" });
 const live = screen.getByTestId("work-loading-live");
 expect(region.getAttribute("aria-busy")).toBe("true");
 // One line, polite, said to a screen reader only (Mantine's VisuallyHidden); the visible list is still the one grey bar.
 expect(live.getAttribute("role")).toBe("status");expect(live.getAttribute("aria-live")).toBe("polite");expect(live.className).toContain("VisuallyHidden");
 expect(live.textContent).toBe("Loading your tasks.");
 expect(screen.getAllByRole("progressbar")).toHaveLength(1);
 await act(async () => { release(); });
 await waitFor(() => expect(region.getAttribute("aria-busy")).toBe("false"));
 await waitFor(() => expect(live.textContent).toBe("Your tasks have loaded."));
 expect(document.querySelectorAll("button[data-task-id]").length).toBeGreaterThan(1);
 view.unmount();query.clear();
});

it("a list that could not be read is announced by its alert only, never as loaded", async () => {
 const replies: Record<string, ApiResponse> = {
  "/v1/app/me": { status: 200, body: meFixture() },
  "/v1/app/sessions": { status: 403, body: { error: { code: "FORBIDDEN", message: "no" } } },
  "/v1/app/decisions": { status: 200, body: decisionsView() },
  "/v1/app/nav": { status: 200, body: navFixture({ projects: [] }) },
 };
 const f = fakeHost(async request => replies[request.path.split("?")[0]!] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "not served" } } });
 const query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/live"], children: h(Announcer, { children: h(Routes, {}, h(Route, { path: "/app/live", element: h(WorkPreviewScreen) })) }) }) }) }));
 await screen.findByTestId("load-error");
 expect(screen.getByTestId("work-loading-live").textContent).toBe("");
 expect(screen.getByRole("region", { name: "Work list" }).getAttribute("aria-busy")).toBe("false");
 view.unmount();query.clear();
});

it("the status badge keeps its full width, so a long title or a narrow column never cuts the words", () => {
 const { container } = render(h(MantineProvider, {}, h(TaskStatusWord, { view: VIEWS["plan-approval"] as never })));
 const badge = container.querySelector<HTMLElement>("[data-testid=task-status-word]")!;
 expect(badge.textContent).toBe("Needs you");
 expect(badge.style.minWidth).toBe("max-content");
 expect(badge.style.flex).toBe("0 0 auto");
});
