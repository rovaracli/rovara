// @vitest-environment jsdom
// One-plan 7.4 (shell lane): Today is one "Needs you" list, then Working, then Recently done, each row Code's task view for this reader, drawn from ONE task-list read.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { TodayScreen } from "../../packages/ui/src/screens/today/TodayScreen.js";
import { todayOf, RECENTLY_DONE_DAYS, TODAY_REFRESH_MS } from "../../packages/ui/src/api/today.js";
import { readTask } from "../../packages/ui/src/api/work-read.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { h } from "./support/h.js";
import { renderUi } from "./support/render.js";
import { NOW, rowFixture, todayRows, viewFixture } from "./support/today-fixture.js";
import { bannedWordsIn } from "./support/banned-words.js";

afterEach(() => { cleanup();vi.useRealTimers(); });
const read = (rows: unknown[]) => rows.flatMap(row => { const task = readTask(row);return task === undefined ? [] : [task]; });

it("groups rows by Code's status word only: needs you and stops first, working apart from waiting on others, done within a week", () => {
 const today = todayOf(read(todayRows()), new Date(NOW));
 expect(today.needsYou.map(row => row.title)).toEqual(["Add CSV export to orders", "Fix date parsing in reports", "Rate limit on /login"]);
 expect(today.needsYou.map(row => row.word)).toEqual(["Needs you", "Needs you", "Stopped"]);
 expect(today.working.map(row => row.word)).toEqual(["Working"]);
 expect(today.waiting.map(row => row.word)).toEqual(["Waiting on someone"]);
 expect(today.done.map(row => row.word)).toEqual(["Done · Merged", "Done · Answered"]);
 expect(today.done.every(row => NOW - Date.parse(row.updatedAt) < RECENTLY_DONE_DAYS * 864e5)).toBe(true);
});

it("W1211-01/02/09: a row carries Code's ROW view (the core only); it is read, listed with the row's own title and project, and a closed row's finished view lands under Recently done", () => {
 const core = { id: "t1", version: 2, stage: "plan", status: "needs_you", headline: "Approve the plan · 3 files", move: { who: "you" }, secondary: [], action: { id: "plan.approve", label: "Approve", allowed: true } };
 const closed = { id: "t2", version: 4, stage: "done", status: "done", outcome: "closed", headline: "Closed.", move: { who: "nobody" }, secondary: [], firstStepStarted: true };
 const tasks = read([{ taskId: "t1aaaaaaaaaaaaaaaaaa", title: "Add /health", project: "fx-db-app", status: "RUNNING", updatedAt: new Date(NOW - 60_000).toISOString(), createdAt: new Date(NOW - 600_000).toISOString(), pullRequests: [], view: core },
  { taskId: "t2aaaaaaaaaaaaaaaaaa", title: "README line", project: "fx-node-small", status: "CLOSED", updatedAt: new Date(NOW - 3_600_000).toISOString(), createdAt: new Date(NOW - 7_200_000).toISOString(), pullRequests: [], view: closed }]);
 expect(tasks.map(task => task.view?.status)).toEqual(["needs_you", "done"]);
 const today = todayOf(tasks, new Date(NOW));
 expect(today.needsYou.map(row => [row.title, row.project, row.word])).toEqual([["Add /health", "fx-db-app", "Needs you"]]);
 expect(today.done.map(row => [row.title, row.word])).toEqual([["README line", "Done · Closed"]]);
});

it("a row whose view does not read is drawn with no status word, never one Cloud worked out", () => {
 const task = readTask(rowFixture("tbad", { ...viewFixture("tbad"), status: "exploded" } as never, { status: "FAILED", workflow: { stage: "BUILD", state: "BLOCKED" } }));
 expect(task?.view).toBeUndefined();
 const today = todayOf(task === undefined ? [] : [task], new Date(NOW));
 expect([...today.needsYou, ...today.working, ...today.done]).toEqual([]);
});

function mount(rows: unknown[] = todayRows(), extra: (path: string) => { status: number; body: unknown } | undefined = () => undefined) {
 const f = fakeHost(async request => {
  const more = extra(request.path);
  if (more !== undefined) return more;
  if (request.path.split("?")[0] === "/v1/app/sessions") return { status: 200, body: { tasks: rows } };
  if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (request.path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 });
 const query = createQueryClient();
 query.setQueryData(["nav"], navFixture());
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app"], children: h(Routes, {}, h(Route, { path: "/app", element: h(TodayScreen, {}) })) }) }) }));
 return f;
}

it("draws the three lists from one read of the task list, with each row's own button", async () => {
 vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
 const f = mount();
 const needs = await screen.findByTestId("today-needs-you");
 expect(within(needs).getByTestId("today-needs-you-count").textContent).toBe("3");
 const rows = within(needs).getAllByTestId("today-row");
 expect(within(rows[0]!).getByTestId("today-action").textContent).toBe("Review plan");
 expect(within(rows[0]!).getByTestId("today-action").getAttribute("href")).toBe("/app/sessions/ses_t1aaaaaaaaaaaaaaaaaa?action=review_plan");
 expect(rows[2]!.getAttribute("data-status")).toBe("stopped");
 // Waiting on someone has its own section (one line, who and what), Working and Recently done are folded to one line each.
 expect(within(screen.getByTestId("today-waiting")).getByTestId("waiting-on").textContent).toBe("Waiting on Sam to approve the plan");
 expect(screen.getByTestId("today-working").textContent).toContain("Working 1");
 expect(screen.queryByText("Add a GET /version endpoint")).toBeNull();
 fireEvent.click(screen.getByRole("button", { name: "Show Recently done" }));
 expect(screen.getByText("Add a GET /version endpoint")).toBeTruthy();
 expect(screen.queryByText("An old finished task")).toBeNull();
 expect(screen.queryByTestId("today-unread")).toBeNull();
 // One read draws the page: the task list. No per-row reads, no Home cards, no decisions. The inbox pairing (what can be snoozed, what is new) and the hidden list load after it.
 const reads = f.request.mock.calls.map(([request]) => request.path).filter(path => path !== "/v1/app/changes" && path !== "/v1/app/me" && !path.startsWith("/v1/app/setup") && !path.startsWith("/v1/app/integrations"));
 expect(reads.filter(path => path.startsWith("/v1/app/sessions"))).toEqual(["/v1/app/sessions?limit=20"]);
 expect(reads.some(path => /^\/v1\/app\/(home|decisions|tasks\/)/u.test(path))).toBe(false);
 expect(reads.filter(path => path.startsWith("/v1/app/inbox")).sort()).toEqual(["/v1/app/inbox?limit=50", "/v1/app/inbox?view=hidden"]);
 expect(bannedWordsIn(document.body.textContent ?? "")).toEqual([]);
});

it("an action this reader may not press says why instead of a button", async () => {
 mount([rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", { status: "stopped", headline: "Your company reached its $500.00 monthly limit.", action: { id: "ask_admin", label: "Raise limit", allowed: false, whyNot: "Only an admin can raise the limit." } }))]);
 expect((await screen.findByTestId("today-action-why-not")).textContent).toBe("Only an admin can raise the limit.");
 expect(screen.queryByTestId("today-action")).toBeNull();
});

it("empty: says nothing needs you and how many tasks are working", async () => {
 mount([rowFixture("t4aaaaaaaaaaaaaaaaaa", viewFixture("t4"))]);
 expect((await screen.findByTestId("today-needs-you-empty")).textContent).toBe("Nothing needs you. 1 task is working.");
});

it("a row with no view is not listed and asks for no other read: the count is the list's own, so the sidebar and the page can never differ (W1211-09)", async () => {
 vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
 const f = mount([...todayRows(), rowFixture("t9aaaaaaaaaaaaaaaaaa", undefined)]);
 const needs = await screen.findByTestId("today-needs-you");
 expect(within(needs).getByTestId("today-needs-you-count").textContent).toBe("3");
 expect(screen.queryByText("A task with no view")).toBeNull();
 expect(f.request.mock.calls.some(([request]) => /^\/v1\/app\/(home|decisions)/u.test(request.path))).toBe(false);
});

it("the Today page reads the list again every 10 s", async () => {
 vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
 const f = mount();
 await screen.findByTestId("today-needs-you");
 const lists = () => f.request.mock.calls.filter(([request]) => request.path === "/v1/app/sessions?limit=20").length;
 expect(lists()).toBe(1);
 await vi.advanceTimersByTimeAsync(TODAY_REFRESH_MS + 50);
 expect(lists()).toBe(2);
});
