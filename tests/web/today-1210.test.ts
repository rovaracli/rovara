// @vitest-environment jsdom
// One-plan 7.4 (shell lane): Today is one "Needs you" list, then Working, then Recently done, each row Code's task view for this reader, drawn from ONE task-list read.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { TodayScreen } from "../../packages/ui/src/screens/today/TodayScreen.js";
import { todayOf, proofLine, RECENTLY_DONE_DAYS, TODAY_REFRESH_MS, TODAY_LEGACY_REFRESH_MS } from "../../packages/ui/src/api/today.js";
import { readTask, workRows } from "../../packages/ui/src/api/work-read.js";
import { needsYouOf } from "../../packages/ui/src/api/needs-you.js";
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

it("groups rows by Code's status word only: needs you and stops first, working with its waiting count, done within a week", () => {
 const today = todayOf(read(todayRows()), new Date(NOW));
 expect(today.needsYou.map(row => row.title)).toEqual(["Add CSV export to orders", "Fix date parsing in reports", "Rate limit on /login"]);
 expect(today.needsYou.map(row => row.word)).toEqual(["Needs you", "Needs you", "Stopped"]);
 expect(today.working.map(row => row.word)).toEqual(["Working", "Waiting on someone"]);
 expect(today.waitingOnSomeone).toBe(1);
 expect(today.done.map(row => row.word)).toEqual(["Done · Merged", "Done · Answered"]);
 expect(today.done.every(row => NOW - Date.parse(row.updatedAt) < RECENTLY_DONE_DAYS * 864e5)).toBe(true);
 expect(today.more).toBe(0);
});

it("a merge row carries its proof line; a plan row does not", () => {
 const today = todayOf(read(todayRows()), new Date(NOW));
 expect(today.needsYou.find(row => row.title.startsWith("Fix date"))?.proofLine).toBe("Proven 2 of 2 · 1 not checked");
 expect(today.needsYou.find(row => row.title.startsWith("Add CSV"))?.proofLine).toBeUndefined();
 expect(proofLine(viewFixture("x", { proof: { level: "could_not_run", requirements: [], checks: [], pictures: [], notChecked: [] } }))).toBe("Couldn't check");
});

it("a row whose view does not read is drawn with no status word, never one Cloud worked out", () => {
 const task = readTask(rowFixture("tbad", { ...viewFixture("tbad"), status: "exploded" } as never, { status: "FAILED", workflow: { stage: "BUILD", state: "BLOCKED" } }));
 expect(task?.view).toBeUndefined();
 const today = todayOf(task === undefined ? [] : [task], new Date(NOW));
 expect([...today.needsYou, ...today.working, ...today.done]).toEqual([]);
});

it("ship order: a row with no view is listed under Needs you only when the old count says it needs the person, in that count's words; what the count holds beyond rows is `more`", () => {
 const tasks = read([rowFixture("t1aaaaaaaaaaaaaaaaaa", viewFixture("t1", { status: "needs_you", title: "With a view", move: { who: "you" } })), rowFixture("t9aaaaaaaaaaaaaaaaaa", undefined), rowFixture("t8aaaaaaaaaaaaaaaaaa", undefined, { title: "Running, no view" })]);
 const old = needsYouOf({ tasks, decisions: [], homeCards: [], homeTotal: 0, batches: [], now: new Date(NOW) });
 const legacy = { ...old, rows: [...old.rows, ...workRows(tasks.filter(task => task.taskId.startsWith("t9")), [], new Date(NOW)).map(row => ({ ...row, group: "you" as const, need: "Answer questions", line: "2 questions" }))], count: old.count + 3 };
 const today = todayOf(tasks, new Date(NOW), legacy);
 expect(today.needsYou.map(row => [row.title, row.word, row.headline]).sort()).toEqual([["A task with no view", "Needs you", "Answer questions · 2 questions"], ["With a view", "Needs you", expect.any(String)]]);
 expect(today.working.map(row => row.title)).toEqual([]);
 // Count = rows listed + what the old count holds beyond rows (decision cards, Home cards, lessons): the sidebar and the page say the same number.
 expect(today.needsYou.length + today.more).toBe(legacy.count - legacy.rows.length + today.needsYou.length);
});

function mount(rows: unknown[] = todayRows(), extra: (path: string) => { status: number; body: unknown } | undefined = () => undefined) {
 const f = fakeHost(async request => {
  const more = extra(request.path);
  if (more !== undefined) return more;
  if (request.path === "/v1/app/sessions") return { status: 200, body: { tasks: rows } };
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
 expect(within(rows[1]!).getByTestId("today-proof").textContent).toBe("Proven 2 of 2 · 1 not checked");
 expect(rows[2]!.getAttribute("data-status")).toBe("stopped");
 expect(screen.getByTestId("today-working").textContent).toContain("1 waiting on someone");
 expect(screen.queryByText("Add a GET /version endpoint")).toBeNull();
 fireEvent.click(screen.getByRole("button", { name: "Show" }));
 expect(screen.getByText("Add a GET /version endpoint")).toBeTruthy();
 expect(screen.queryByText("An old finished task")).toBeNull();
 expect(screen.queryByTestId("today-unread")).toBeNull();
 // One read: the task list. No per-row reads, no Home cards, no decisions, no inbox.
 const reads = f.request.mock.calls.map(([request]) => request.path).filter(path => path !== "/v1/app/changes" && path !== "/v1/app/me" && !path.startsWith("/v1/app/setup") && !path.startsWith("/v1/app/integrations"));
 expect(reads.filter(path => path.startsWith("/v1/app/sessions"))).toEqual(["/v1/app/sessions"]);
 expect(reads.some(path => /^\/v1\/app\/(home|decisions|inbox|tasks\/)/u.test(path))).toBe(false);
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

it("ship order: while a row has no view, the old count's reads join in; the count and list include what they say, and there is no 'Waiting for a status' list", async () => {
 vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
 const f = mount([...todayRows(), rowFixture("t9aaaaaaaaaaaaaaaaaa", undefined)], path => path === "/v1/app/home" ? { status: 200, body: { cards: [], total: 2 } } : path === "/v1/app/decisions" ? { status: 200, body: { decisions: [] } } : undefined);
 const needs = await screen.findByTestId("today-needs-you");
 // 3 rows with a view that need you, plus the 2 Home items the old count holds beyond rows.
 expect(within(needs).getByTestId("today-needs-you-count").textContent).toBe("5");
 expect(within(needs).getByTestId("today-needs-you-more").textContent).toContain("2 more need you.");
 expect(screen.queryByText("Waiting for a status")).toBeNull();
 expect(f.request.mock.calls.some(([request]) => request.path === "/v1/app/home")).toBe(true);
});

it("the Today page reads the list again every 10 s, or every 30 s while a row has no view", async () => {
 vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
 const f = mount();
 await screen.findByTestId("today-needs-you");
 const lists = () => f.request.mock.calls.filter(([request]) => request.path === "/v1/app/sessions").length;
 expect(lists()).toBe(1);
 await vi.advanceTimersByTimeAsync(TODAY_REFRESH_MS + 50);
 expect(lists()).toBe(2);
 cleanup();
 const g = mount([rowFixture("t9aaaaaaaaaaaaaaaaaa", undefined)]);
 await screen.findByTestId("today-needs-you");
 const old = () => g.request.mock.calls.filter(([request]) => request.path === "/v1/app/sessions").length;
 const first = old();
 await vi.advanceTimersByTimeAsync(TODAY_REFRESH_MS + 50);
 expect(old()).toBe(first);
 await vi.advanceTimersByTimeAsync(TODAY_LEGACY_REFRESH_MS);
 expect(old()).toBeGreaterThan(first);
});
