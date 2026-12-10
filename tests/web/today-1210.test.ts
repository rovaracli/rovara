// @vitest-environment jsdom
// One-plan 7.4 (shell lane): Today is one "Needs you" list, then Working, then Recently done, each row Code's task view for this reader, drawn from ONE task-list read.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { TodayScreen } from "../../packages/ui/src/screens/today/TodayScreen.js";
import { todayOf, proofLine, RECENTLY_DONE_DAYS } from "../../packages/ui/src/api/today.js";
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

it("groups rows by Code's status word only: needs you and stops first, working with its waiting count, done within a week, rows without a view apart", () => {
 const today = todayOf(read(todayRows()), new Date(NOW));
 expect(today.needsYou.map(row => row.title)).toEqual(["Add CSV export to orders", "Fix date parsing in reports", "Rate limit on /login"]);
 expect(today.needsYou.map(row => row.word)).toEqual(["Needs you", "Needs you", "Stopped"]);
 expect(today.working.map(row => row.word)).toEqual(["Working", "Waiting on someone"]);
 expect(today.waitingOnSomeone).toBe(1);
 expect(today.done.map(row => row.word)).toEqual(["Done · Merged", "Done · Answered"]);
 expect(today.done.every(row => NOW - Date.parse(row.updatedAt) < RECENTLY_DONE_DAYS * 864e5)).toBe(true);
 expect(today.unread.map(row => row.word)).toEqual([""]);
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
 expect(today.needsYou).toEqual([]);
 expect(today.unread.map(row => row.title)).toEqual(["Add CSV export to orders"]);
});

function mount(rows: unknown[] = todayRows()) {
 const f = fakeHost(async request => {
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
 expect(screen.getByTestId("today-unread").textContent).toContain("A task with no view");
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
