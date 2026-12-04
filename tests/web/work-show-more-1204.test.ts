// @vitest-environment jsdom
// Work's "Show more" (beta slow-diagnosis 2026-12-04): Cloud answers one page of the person's tasks and its cursor as `next`; the list asks for the next page on a press, adds the rows
// after the ones it has, never twice, and never claims a total it does not have while Code has more.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { WorkPreviewScreen as WorkScreen } from "../../packages/ui/src/screens/work/WorkPreviewScreen.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { NOW, decisionsView, task } from "./support/work-fixture.js";

beforeEach(() => { vi.setSystemTime(NOW); });
afterEach(() => { vi.useRealTimers();localStorage.clear(); });
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const rows = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => task(id(from + i), `Task number ${String(from + i)}`, { status: "SUCCEEDED", workflow: { stage: "MERGED", state: "COMPLETE", revision: 5, path: "QUICK", outcome: "MERGED" } }, "MERGED", "COMPLETE", 30 + from + i));
/** `pages`: the answer to no cursor, then to each cursor; the cursor in a path picks the page. */
function mount(pages: Record<string, ApiResponse | (() => ApiResponse)>) {
 const asked: string[] = [];
 const f = fakeHost(async request => {
  const [path, queryString] = request.path.split("?") as [string, string | undefined];
  if (path === "/v1/app/sessions") { const cursor = new URLSearchParams(queryString).get("cursor") ?? "", page = pages[cursor];asked.push(cursor);return typeof page === "function" ? page() : page ?? { status: 404, body: {} }; }
  const other: Record<string, ApiResponse> = {
   "/v1/app/me": { status: 200, body: meFixture() }, "/v1/app/decisions": { status: 200, body: decisionsView([]) }, "/v1/app/involved": { status: 200, body: { tasks: [] } },
   "/v1/app/home": { status: 200, body: { cards: [], total: 0 } }, "/v1/app/lessons/inbox": { status: 200, body: { state: "on", batches: [], unavailable: [] } },
   "/v1/app/nav": { status: 200, body: navFixture({ projects: [] }) },
  };
  return other[path] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
 });
 const query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/live"], children: h(Announcer, { children: h(Routes, {}, h(Route, { path: "/app/live", element: h(WorkScreen) })) }) }) }) }));
 return { ...f, ...view, asked, query, close() { view.unmount();query.clear(); } };
}
const titles = () => [...document.querySelectorAll("table button[data-task-id]")].map(button => button.textContent ?? "");

it("shows no button when Code has no more, and counts are exact", async () => {
 const f = mount({ "": { status: 200, body: { tasks: rows(1, 3) } } });
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  expect(screen.getByRole("button", { name: "All · 3" })).toBeTruthy();
 } finally { f.close(); }
});

it("shows 'Show more' when the answer has `next`, adds the next page's rows after the first and sends the cursor", async () => {
 const f = mount({ "": { status: 200, body: { tasks: rows(1, 3), next: "cur-2" } }, "cur-2": { status: 200, body: { tasks: rows(4, 5) } } });
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  expect(titles()).toHaveLength(3);
  fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
  await waitFor(() => expect(titles()).toHaveLength(5));
  expect(titles().map(text => /Task number (\d+)/u.exec(text)![1])).toEqual(["1", "2", "3", "4", "5"]);
  expect(f.asked).toEqual(["", "cur-2"]);
  expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  expect(screen.getByRole("button", { name: "All · 5" })).toBeTruthy();
  // The loaded page is kept by its cursor, so a queue action on one of its tasks can check and re-read it (queue-action-reads.ts).
  expect((f.query.getQueryData(["work", "tasks-page", "cur-2"]) as Array<{ taskId: string }>).map(item => item.taskId)).toEqual([id(4), id(5)]);
 } finally { f.close(); }
});

it("never claims a total while there is more: counts read 3 or more and the summary says more is available", async () => {
 const f = mount({ "": { status: 200, body: { tasks: rows(1, 3), next: "cur-2" } } });
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  expect(screen.getByRole("button", { name: "All · 3 or more" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Finished · 3 or more" })).toBeTruthy();
  expect(document.body.textContent).toContain("Showing 3 tasks, more available");
  expect(document.body.textContent).not.toContain("3 tasks shown");
 } finally { f.close(); }
});

it("a task that is on both pages shows once, and a further `next` keeps the button", async () => {
 const f = mount({ "": { status: 200, body: { tasks: rows(1, 3), next: "cur-2" } }, "cur-2": { status: 200, body: { tasks: rows(3, 5), next: "cur-3" } }, "cur-3": { status: 200, body: { tasks: rows(5, 6) } } });
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
  await waitFor(() => expect(titles()).toHaveLength(5));
  expect(new Set(titles()).size).toBe(5);
  fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
  await waitFor(() => expect(titles()).toHaveLength(6));
  expect(new Set(titles()).size).toBe(6);
  expect(f.asked).toEqual(["", "cur-2", "cur-3"]);
  expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
 } finally { f.close(); }
});

it("a failed 'Show more' says so, keeps the rows it has and can be tried again", async () => {
 let attempts = 0;
 const f = mount({ "": { status: 200, body: { tasks: rows(1, 3), next: "cur-2" } }, "cur-2": () => (++attempts === 1 ? { status: 403, body: { error: { code: "FORBIDDEN", message: "Read refused." } } } : { status: 200, body: { tasks: rows(4, 4) } }) });
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
  const note = await screen.findByTestId("work-more-unavailable");
  expect(titles()).toHaveLength(3);
  fireEvent.click(within(note).getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(titles()).toHaveLength(4));
  expect(screen.queryByTestId("work-more-unavailable")).toBeNull();
 } finally { f.close(); }
});

it("when the first page's tasks change the extra pages are dropped, so a task is never skipped", async () => {
 let first = { tasks: rows(1, 3), next: "cur-2" };
 const f = mount({ "": () => ({ status: 200, body: first }), "cur-2": { status: 200, body: { tasks: rows(4, 5) } } });
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
  await waitFor(() => expect(titles()).toHaveLength(5));
  first = { tasks: [...rows(9, 9), ...rows(1, 2)], next: "cur-2b" };
  await act(async () => { await f.query.invalidateQueries({ queryKey: ["work", "tasks"] }); });
  await waitFor(() => expect(titles()).toHaveLength(3));
  expect(await screen.findByRole("button", { name: "Show more" })).toBeTruthy();
 } finally { f.close(); }
});

it("a one-off lookup by id (a task action) still sees the second page: the first page, then Cloud's `next`, each task once", async () => {
 const f = mount({ "": { status: 200, body: { tasks: rows(1, 3), next: "cur-2" } }, "cur-2": { status: 200, body: { tasks: rows(3, 5), next: "cur-3" } }, "cur-3": { status: 200, body: { tasks: rows(6, 6) } } });
 try {
  const { renderHook } = await import("@testing-library/react");
  const { useWorkReads } = await import("../../packages/ui/src/api/work-read.js");
  const hook = renderHook(() => useWorkReads(), { wrapper: ({ children }) => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: f.query, children }) }) });
  await screen.findByRole("table", { name: "Work tasks" });
  const before = f.asked.length;
  const found = await hook.result.current.tasks();
  expect(found.map(row => row.taskId)).toEqual([1, 2, 3, 4, 5].map(id));
  expect(f.asked.slice(before)).toEqual(["", "cur-2"]);
  hook.unmount();
 } finally { f.close(); }
});
