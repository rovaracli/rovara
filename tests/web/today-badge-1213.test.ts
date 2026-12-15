// @vitest-environment jsdom
// The 12-13 Today design, step C3: the one badge on "Today" and "new". The badge counts what waits for this person on Today (Needs you not hidden, plus an admin's projects that need an admin), is solid while something is new and
// grey once it has all been seen; "new" is Code's own unread mark and clears after 2 s on screen or when the task is opened; the tab title says how many are new ("(1) Today · Rovara") only while something is new.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { SEEN_AFTER_MS } from "../../packages/ui/src/api/inbox-seen.js";
import { noteInboxChanged } from "../../packages/ui/src/api/inbox-changed.js";
import { badgeNumber } from "../../packages/ui/src/api/today-attention.js";
import { openedSession } from "../../packages/ui/src/shell/TodayAttentionEffects.js";
import { adminNav, doneRow, fakeTime, mountToday, needsRow, NOTICE, sessionOf, stoppedRow, taskId, update, waitingRow, workingRow } from "./support/today-ux-fixture.js";

beforeEach(() => { document.title = "Rovara"; });
afterEach(() => { cleanup();vi.useRealTimers();localStorage.clear();document.title = "Rovara";Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" }); });
const T = (n: number, prefix = "n") => taskId(prefix, n);
const sidebar = () => document.querySelector<HTMLElement>(".rv-shell-sidebar")!;
const badge = () => within(sidebar()).getByTestId("today-badge");
const readPosts = (f: ReturnType<typeof mountToday>) => f.writes().filter(request => request.path === "/v1/app/inbox/read").map(request => (request.body as { ids: string[] }).ids);
const settle = async (ms = 0) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };

describe("what the badge counts", () => {
 const world = () => ({
  rows: [needsRow(T(1), "Approve the plan", 4), needsRow(T(2), "Answer a question", 8), stoppedRow(T(3), "Fix the conflict", 30), waitingRow(T(4, "w"), "Rename billing", 40), workingRow(T(5, "r"), "Add pagination"), doneRow(T(6, "d"), "Add a version endpoint")],
  inbox: [update(T(1), "needs_you", "Approve the plan", 4, { read: true }), update(T(2), "needs_you", "Answer a question", 8, { read: true }), update(T(3), "failed", "Fix the conflict", 30, { read: true }), update(T(6, "d"), "done", "Add a version endpoint", 300, { read: true })],
 });

 it("is the Needs you rows only (a stop included): not Waiting on others, Working or Recently done; grey, with a spoken name, when all of it has been seen; and the page's summary says the same number", async () => {
  fakeTime();
  mountToday({ ...world(), shell: true });
  await screen.findByRole("complementary");
  const today = await within(sidebar()).findByRole("link", { name: "Today, 3 things need you" });
  expect(within(today).getByRole("img", { name: "3 things need you" }).textContent).toBe("3");
  expect(badge().getAttribute("data-fresh")).toBeNull();
  expect(screen.getByTestId("today-summary").textContent).toContain("3 need you");
  expect(screen.getByTestId("today-needs-you-count").textContent).toBe("3");
  // It is the one number: nothing else in the sidebar carries a count.
  expect(within(sidebar()).queryAllByTestId("today-badge")).toHaveLength(1);expect(within(sidebar()).queryByRole("link", { name: /Inbox/u })).toBeNull();
 });

 it("adds an admin's projects that need an admin", async () => {
  fakeTime();
  mountToday({ ...world(), shell: true, nav: adminNav(["orders-api", "billing"]), notices: [NOTICE("orders-api"), NOTICE("billing", "upkeep_paused")] });
  await screen.findByRole("complementary");
  expect(await within(sidebar()).findByRole("link", { name: "Today, 5 things need you" })).toBeTruthy();
  expect(screen.getByTestId("today-summary").textContent).toContain("2 projects need an admin");
 });

 it("drops by one when a row is snoozed or dismissed, and never counts what is hidden (a snooze or a dismiss alike)", async () => {
  fakeTime();
  const f = mountToday({ ...world(), shell: true });
  await screen.findByRole("complementary");
  await within(sidebar()).findByRole("link", { name: "Today, 3 things need you" });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  await user.click(screen.getByRole("button", { name: "More for: Fix the conflict" }));
  await user.click(await screen.findByRole("menuitem", { name: "Dismiss", hidden: true }));
  await within(sidebar()).findByRole("link", { name: "Today, 2 things need you" });
  await user.click(screen.getByRole("button", { name: "More for: Approve the plan" }));
  await user.click(await screen.findByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  await within(sidebar()).findByRole("link", { name: "Today, 1 thing needs you" });
  expect(screen.getByTestId("today-summary").textContent).toContain("1 needs you");
 });

 it("shows no badge when nothing needs the person, and 99+ past 99", async () => {
  fakeTime();
  mountToday({ rows: [workingRow(T(1, "r"), "Add pagination")], shell: true });
  await screen.findByRole("complementary");
  await waitFor(() => { expect(within(sidebar()).queryByTestId("home-count-loading")).toBeNull(); });
  expect(within(sidebar()).queryByTestId("today-badge")).toBeNull();
  expect(badgeNumber(7)).toBe("7");expect(badgeNumber(99)).toBe("99");expect(badgeNumber(100)).toBe("99+");
 });
});

describe("new", () => {
 const rows = [needsRow(T(1), "Approve the plan", 4), needsRow(T(2), "Answer a question", 8)];
 const unread = () => [update(T(1), "needs_you", "Approve the plan", 4, { read: false }), update(T(2), "needs_you", "Answer a question", 8, { read: true })];

 it("makes the badge solid while something is new, and says how many are new in its spoken name; a new row has a dot, a bold ask and hidden words, never colour alone", async () => {
  fakeTime();
  mountToday({ rows, inbox: unread(), shell: true });
  await screen.findByRole("complementary");
  const today = await within(sidebar()).findByRole("link", { name: "Today, 2 things need you, 1 new" });
  expect(badge().getAttribute("data-fresh")).toBe("true");
  expect(within(today).getByRole("img", { name: "2 things need you, 1 new" })).toBeTruthy();
  const row = screen.getAllByTestId("today-row")[0]!;
  expect(row.getAttribute("data-new")).toBe("true");expect(within(row).getByTestId("today-new-dot")).toBeTruthy();expect(row.textContent).toContain("New.");
  expect(screen.getAllByTestId("today-row")[1]!.getAttribute("data-new")).toBeNull();
 });

 it("clears after the row has been on screen for 2 seconds: one batched read mark, the badge turns grey and the dot goes", async () => {
  fakeTime();
  const f = mountToday({ rows, inbox: unread(), shell: true });
  await screen.findByRole("complementary");
  await within(sidebar()).findByRole("link", { name: "Today, 2 things need you, 1 new" });
  await settle(SEEN_AFTER_MS - 200);
  expect(readPosts(f)).toEqual([]);
  await settle(400);
  await waitFor(() => { expect(readPosts(f)).toEqual([[update(T(1), "needs_you", "x", 4).id]]); });
  await within(sidebar()).findByRole("link", { name: "Today, 2 things need you" });
  expect(badge().getAttribute("data-fresh")).toBeNull();expect(screen.queryByTestId("today-new-dot")).toBeNull();
 });

 it("marks nothing while the tab is hidden, and a row under 'Show N more' stays new until it is shown (the fold line says so)", async () => {
  fakeTime();
  const many = Array.from({ length: 7 }, (_, n) => needsRow(T(n), "Task " + String(n), n + 1));
  const inbox = many.map((_, n) => update(T(n), "needs_you", "Task " + String(n), n + 1, { read: n < 5 ? false : n !== 6 }));
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
  const f = mountToday({ rows: many, inbox });
  await screen.findByTestId("today-needs-you-more");
  expect(screen.getByTestId("today-needs-you-more").textContent).toBe("Show 2 more · 1 new");
  await settle(SEEN_AFTER_MS + 500);
  expect(readPosts(f)).toEqual([]);
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  await act(async () => { document.dispatchEvent(new Event("visibilitychange"));await vi.advanceTimersByTimeAsync(SEEN_AFTER_MS + 200); });
  await waitFor(() => { expect(readPosts(f)).toHaveLength(1); });
  // Only the five rows drawn are marked; the sixth and seventh are not on screen.
  expect(readPosts(f)[0]!.sort()).toEqual(many.slice(0, 5).map((_, n) => update(T(n), "needs_you", "x", n + 1).id).sort());
 });

 it("clears when the task is opened from its row", async () => {
  fakeTime();
  const f = mountToday({ rows, inbox: unread() });
  const link = await screen.findByRole("link", { name: "Approve the plan" });
  await waitFor(() => { expect(screen.getAllByTestId("today-row")[0]!.getAttribute("data-new")).toBe("true"); });
  fireEvent.click(link);
  await waitFor(() => { expect(readPosts(f)).toEqual([[update(T(1), "needs_you", "x", 4).id]]); });
 });

 it("clears when the task is opened from anywhere (a link, the Tasks page): the shell reads its update", async () => {
  fakeTime();
  const f = mountToday({ rows, inbox: unread(), shell: true });
  await screen.findByRole("complementary");
  await within(sidebar()).findByRole("link", { name: "Today, 2 things need you, 1 new" });
  expect(openedSession("/app/sessions/" + sessionOf(T(1)))).toBe(sessionOf(T(1)));expect(openedSession("/s/" + sessionOf(T(1)))).toBe(sessionOf(T(1)));
  expect(openedSession("/app/sessions/new")).toBeUndefined();expect(openedSession("/app")).toBeUndefined();expect(openedSession("/app/live")).toBeUndefined();
  await act(async () => { await f.router!.navigate("/s/" + sessionOf(T(1))); });
  await waitFor(() => { expect(readPosts(f)).toEqual([[update(T(1), "needs_you", "x", 4).id]]); });
 });

 it("a snooze never reads: a snoozed row comes back still new", async () => {
  fakeTime();
  const f = mountToday({ rows: [rows[0]!], inbox: [update(T(1), "needs_you", "Approve the plan", 4, { read: false })], shell: true });
  await screen.findByRole("complementary");
  await within(sidebar()).findByRole("link", { name: "Today, 1 thing needs you, 1 new" });
  // Hide before the two seconds pass: nothing is marked read by hiding.
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  await user.click(screen.getByRole("button", { name: "More for: Approve the plan" }));
  await user.click(await screen.findByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  await settle(SEEN_AFTER_MS + 500);
  expect(readPosts(f)).toEqual([]);
  expect(f.writes().map(request => request.path)).toEqual(["/v1/app/inbox/hide"]);
 });

 // Beta 12-14: the title said the whole total ("(37) Rovara"), the number the badge already carries, and never "Today".
 it("says in the tab title how many are NEW, as '(1) Today · Rovara', only while something is new (not the total that waits)", async () => {
  fakeTime();
  mountToday({ rows, inbox: unread(), shell: true });
  await screen.findByRole("complementary");
  await within(sidebar()).findByRole("link", { name: "Today, 2 things need you, 1 new" });
  await waitFor(() => { expect(document.title).toBe("(1) Today · Rovara"); });
  await settle(SEEN_AFTER_MS + 500);
  await waitFor(() => { expect(document.title).toBe("Rovara"); });
 });
 it("a standing pile with nothing new leaves the title alone", async () => {
  fakeTime();
  mountToday({ rows, inbox: [update(T(1), "needs_you", "Approve the plan", 4, { read: true }), update(T(2), "needs_you", "Answer a question", 8, { read: true })], shell: true });
  await screen.findByRole("complementary");
  await within(sidebar()).findByRole("link", { name: "Today, 2 things need you" });
  expect(document.title).toBe("Rovara");
 });

 it("says '· 2 new' on the folded Recently done line, in plain text, and never in the sidebar", async () => {
  fakeTime();
  const done = [doneRow(T(1, "d"), "Shipped one"), doneRow(T(2, "d"), "Shipped two"), doneRow(T(3, "d"), "Shipped three")];
  mountToday({ rows: done, inbox: [update(T(1, "d"), "done", "Shipped one", 300), update(T(2, "d"), "done", "Shipped two", 301), update(T(3, "d"), "done", "Shipped three", 302, { read: true })], shell: true });
  await screen.findByRole("complementary");
  const fold = await screen.findByTestId("today-done");
  await waitFor(() => { expect(fold.textContent).toContain("· 2 new"); });
  await waitFor(() => { expect(within(sidebar()).queryByTestId("today-badge")).toBeNull(); });
 });

 it("the collapsed rail shows a dot on Today: solid when something is new, grey when all is seen", async () => {
  fakeTime();
  mountToday({ rows, inbox: unread(), shell: true });
  await screen.findByRole("complementary");
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await within(sidebar()).findByRole("link", { name: "Today, 2 things need you, 1 new" });
  await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
  const rail = await screen.findByRole("navigation", { name: "Workspace shortcuts" });
  expect(within(rail).getByRole("link", { name: "Today, 2 things need you, 1 new" })).toBeTruthy();
  expect(within(rail).getByTestId("today-rail-dot").getAttribute("data-fresh")).toBe("true");
  await settle(SEEN_AFTER_MS + 500);
  await waitFor(() => { expect(within(rail).getByTestId("today-rail-dot").getAttribute("data-fresh")).toBeNull(); });
 });
});

describe("reads", () => {
 const rows = [needsRow(T(1), "Approve the plan", 4), doneRow(T(2, "d"), "Add a version endpoint")];
 const inbox = () => [update(T(1), "needs_you", "Approve the plan", 4, { read: true })];
 const reads = (f: ReturnType<typeof mountToday>, path: string) => f.calls(path).filter(request => request.method === "GET").length;

 it("Today's load asks for the task list, the inbox page and the hidden list once each (the sidebar, the tab title and the page share them), and a minute of polling stays small", async () => {
  fakeTime();
  const f = mountToday({ rows, inbox: inbox(), shell: true });
  await screen.findByTestId("today-needs-you");
  await settle(1_000);
  // Today's own list is the page of 20 (12-14: Code's list cost grows with the rows); the sidebar's active list is the page of 50, read once and not polled.
  expect([reads(f, "/v1/app/sessions?limit=20"), reads(f, "/v1/app/sessions") - reads(f, "/v1/app/sessions?limit=20"), reads(f, "/v1/app/inbox?limit=50"), reads(f, "/v1/app/inbox?view=hidden")]).toEqual([1, 1, 1, 1]);
  // A member never asks for notices.
  expect(reads(f, "/v1/app/inbox/project-notices")).toBe(0);
  await settle(60_000);
  // The task list every 10 s (as before this page); the two added reads every 30 s, never faster.
  expect(reads(f, "/v1/app/sessions?limit=20")).toBeLessThanOrEqual(8);
  expect(reads(f, "/v1/app/sessions") - reads(f, "/v1/app/sessions?limit=20")).toBe(1);
  expect(reads(f, "/v1/app/inbox?limit=50")).toBeLessThanOrEqual(3);
  expect(reads(f, "/v1/app/inbox?view=hidden")).toBeLessThanOrEqual(3);
 });

 it("the badge keeps reading again after an accepted write once Today has been left (the sidebar and the tab title still depend on it)", async () => {
  fakeTime();
  const f = mountToday({ rows, inbox: inbox(), shell: true });
  await screen.findByTestId("today-needs-you");
  await settle(1_000);
  await act(async () => { await f.router!.navigate("/app/live");await vi.advanceTimersByTimeAsync(1_000); });
  await act(async () => { await f.router!.navigate("/app");await vi.advanceTimersByTimeAsync(1_000); });
  await act(async () => { await f.router!.navigate("/app/live");await vi.advanceTimersByTimeAsync(1_000); });
  const before = reads(f, "/v1/app/inbox?limit=50");
  await act(async () => { noteInboxChanged();await vi.advanceTimersByTimeAsync(1_000); });
  expect(reads(f, "/v1/app/inbox?limit=50")).toBeGreaterThan(before);
 });
});
