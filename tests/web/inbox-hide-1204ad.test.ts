// @vitest-environment jsdom
// Batch 1204AD: Inbox dismiss and snooze, hidden for the person only. Only an Updates row Code's own inbox list gives (by exactly its id) and that nothing waits on (a finished-work notice) can be hidden: a plan, a pull
// request, a limit stop or a failure never shows Dismiss or Snooze, and hiding never changes Home's count of waiting work. A refusal puts the row back in words; Undo and Restore bring it back; the controls and the Hidden
// tab exist only while Code answers the hidden list, and nothing unconfirmed is kept when it does not.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, INBOX_HIDDEN_FOR_YOU_WORDS, INBOX_HIDE_NOT_AVAILABLE_TEXT } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { hideActionsOf, hideTargetOf, sameTask, snoozeChoices, whenWords } from "../../packages/ui/src/api/inbox-hide.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { ID, TASKS, decisionsView } from "./support/work-fixture.js";

// Monday 16 November 2026, 10:00 in the viewer's own clock: later today is 1:00 PM, tomorrow 9:00 AM, next week Monday 23 November 9:00 AM.
const NOW = new Date(2026, 10, 16, 10, 0, 0);
beforeEach(() => { vi.setSystemTime(NOW); });
afterEach(() => { vi.useRealTimers();localStorage.clear(); });
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const PLAN = TASKS.find(task => task.taskId === ID.plan)!, MERGE = TASKS.find(task => task.taskId === ID.merge)!;
const SENT = { requestId: expect.stringMatching(/^[0-9a-f-]{36}$/u) as unknown };
const ERROR = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });

// The rows of Code's own inbox list, with the ids Code gives them (`<session>.<kind>.<atMs>`): the page hides a row by exactly that id and never builds one of its own.
const sessionOf = (n: number) => `ses_${String(n).repeat(20)}`;
// What Code allows per row (#1890): a limit stop neither, a row that still waits for the person Snooze only, a notice both. A row with no `allowed` (an older answer) allows neither.
const allowedFor = (kind: string) => (kind === "paused" ? { dismiss: false, snooze: false } : kind === "needs_you" ? { dismiss: false, snooze: true } : { dismiss: true, snooze: true });
const row = (n: number, kind: string, title: string, atMs: number, allowed: { dismiss: boolean; snooze: boolean } | null = allowedFor(kind)) => ({ id: `${sessionOf(n)}.${kind}.${String(atMs)}`, kind, title, status: "Waiting for you.", at: new Date(atMs).toISOString(), read: false, open: `/s/${sessionOf(n)}`, ...(allowed === null ? {} : { allowed }) });
const AT = Date.UTC(2026, 10, 15, 11, 50);
const DONE = row(1, "done", "Shipped the billing retry", AT), DONE2 = row(2, "done", "Shipped the search index", AT + 1000), NEEDS = row(3, "needs_you", "Plan waiting on you", AT + 2000);
const READY = row(4, "ready", "Pull request ready", AT + 3000), PAUSED = row(5, "paused", "Spending limit reached", AT + 4000), FAILED = row(6, "failed", "Upgrade failed", AT + 5000);
const SILENT = row(7, "done", "Old answer with no allowed", AT + 6000, null);
type Row = ReturnType<typeof row>;
interface Hidden { id: string; mode: "dismiss" | "snooze"; until?: string}
const hiddenRow = (entry: Hidden, rows: Row[]) => {
 const found = rows.find(candidate => candidate.id === entry.id) ?? DONE;
 return { ...found, hidden: { mode: entry.mode, ...(entry.until === undefined ? {} : { until: entry.until }), since: NOW.toISOString() } };
};

function mount(options: { rows?: Row[]; hidden?: Hidden[]; hiddenAnswer?: () => ApiResponse; hide?: (request: ApiRequest, hidden: Hidden[]) => ApiResponse | Promise<ApiResponse>; unhide?: (request: ApiRequest, hidden: Hidden[]) => ApiResponse | Promise<ApiResponse>; path?: string } = {}) {
 const hidden = [...(options.hidden ?? [])], rows = (options.rows ?? [DONE, DONE2]).map(item => ({ ...item }));
 const nav = AppNavSchema.parse({ me: { developerId: "a".repeat(64), name: "Priya", orgRole: "member" }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path === "/v1/app/sessions") return { status: 200, body: { tasks: [PLAN, MERGE] } };
  if (r.path === "/v1/app/involved") return { status: 200, body: { tasks: [] } };
  if (r.path === "/v1/app/decisions") return { status: 200, body: decisionsView([]) };
  if (r.path === "/v1/app/lessons/inbox") return { status: 200, body: { state: "on", batches: [], unavailable: [] } };
  if (r.path === "/v1/app/inbox/project-notices") return { status: 200, body: { items: [] } };
  if (r.path === "/v1/app/inbox/read") { const ids = (r.body as { ids: string[] }).ids;for (const item of rows) if (ids.includes(item.id)) item.read = true;return { status: 200, body: { marked: ids.length } }; }
  if (r.path === "/v1/app/inbox/hide") return (options.hide ?? ((request, list) => { const body = request.body as { ids: string[]; mode: "dismiss" | "snooze"; until?: string };list.push({ id: body.ids[0]!, mode: body.mode, ...(body.until === undefined ? {} : { until: body.until }) });return { status: 200, body: { hidden: [{ id: body.ids[0], mode: body.mode, ...(body.until === undefined ? {} : { until: body.until }) }] } }; }))(r, hidden);
  if (r.path === "/v1/app/inbox/unhide") return (options.unhide ?? ((request, list) => { const ids = (request.body as { ids: string[] }).ids;for (const id of ids) list.splice(list.findIndex(entry => entry.id === id), 1);return { status: 200, body: { restored: ids } }; }))(r, hidden);
  if (r.path === "/v1/app/inbox?view=hidden") return options.hiddenAnswer?.() ?? { status: 200, body: { items: hidden.map(entry => hiddenRow(entry, rows)) } };
  // Code's default list leaves out what the person hid, except a limit stop (it keeps blocking).
  if (r.path.startsWith("/v1/app/inbox")) { const shown = rows.filter(candidate => candidate.kind === "paused" || !hidden.some(entry => entry.id === candidate.id && (entry.mode === "dismiss" || entry.until === undefined || Date.parse(entry.until) > NOW.getTime())));const snoozedUnread = rows.filter(candidate => !candidate.read && hidden.some(entry => entry.id === candidate.id && entry.mode === "snooze" && (entry.until === undefined || Date.parse(entry.until) > NOW.getTime()))).length;return { status: 200, body: { items: shown, unread: shown.filter(candidate => !candidate.read).length + snoozedUnread } }; }
  return { status: 200, body: r.path === "/v1/app/nav" ? nav : r.path === "/v1/app/home" ? { cards: [], total: 0 } : { notices: [], next: "settled" } };
 });
 const query = createQueryClient();query.setQueryData(["nav"], nav);f.storage.set("rovara.theme", "light");
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [options.path ?? "/app/inbox"] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 const writes = () => f.request.mock.calls.map(([r]) => r).filter(r => r.method === "POST");
 return { ...f, ...view, query, router, hidden, writes, close: () => { view.unmount();router.dispose();query.clear(); } };
}
const updateRow = (title: string) => [...document.querySelectorAll<HTMLElement>("[data-testid='inbox-row']")].find(item => item.textContent?.includes(title)) ?? null;
const inUpdate = (title: string, name: string) => waitFor(() => { const item = updateRow(title);if (item === null) throw new Error("no update row for " + title);return within(item).getByRole("button", { name }); });
const homeBadge = () => screen.getByRole("link", { name: /^Today, / });
const deferred = () => { let resolve!: (answer: ApiResponse) => void;const promise = new Promise<ApiResponse>(done => { resolve = done; });return { promise, resolve }; };

describe("which updates can be hidden", () => {
 it("is what Code allows per row: both, Snooze only, neither, and neither when Code says nothing", () => {
  expect(hideActionsOf(DONE)).toEqual({ dismiss: true, snooze: true });
  expect(hideActionsOf(NEEDS)).toEqual({ dismiss: false, snooze: true });
  expect(hideActionsOf(PAUSED)).toEqual({ dismiss: false, snooze: false });
  expect(hideActionsOf(SILENT)).toEqual({ dismiss: false, snooze: false });
 });

 it("shows Dismiss and Snooze, Snooze alone, or nothing, as Code allows each row; a row with no `allowed` shows neither", async () => {
  const f = mount({ rows: [DONE, NEEDS, READY, PAUSED, FAILED, SILENT] });
  await inUpdate(DONE.title, "Dismiss");
  const buttons = (title: string) => [...within(updateRow(title)!).queryAllByRole("button")].map(button => button.textContent);
  expect(buttons(DONE.title)).toEqual(["Dismiss", "Snooze"]);expect(buttons(READY.title)).toEqual(["Dismiss", "Snooze"]);expect(buttons(FAILED.title)).toEqual(["Dismiss", "Snooze"]);
  expect(buttons(NEEDS.title)).toEqual(["Snooze"]);
  expect(buttons(PAUSED.title)).toEqual([]);expect(updateRow(PAUSED.title)).not.toBeNull();
  expect(buttons(SILENT.title)).toEqual([]);expect(updateRow(SILENT.title)).not.toBeNull();
  // The tasks that wait for the person (Needs you) carry no controls themselves, not in the table and not in the detail pane.
  f.close();
  const g = mount({ rows: [], path: "/app/inbox?item=" + ID.plan });
  await screen.findByRole("button", { name: "Needs you · 2" });
  await waitFor(() => expect(document.querySelector("[data-testid='inbox-attention']")).not.toBeNull());
  expect(screen.queryByRole("button", { name: /^(Dismiss|Snooze)$/u })).toBeNull();expect(screen.queryByTestId("peek-hide")).toBeNull();g.close();
 });

 it("snoozing a row that still waits for the person hides only the notice: the work stays counted in Needs you and the sidebar count never moves, and the Hidden tab says it still waits", async () => {
  const f = mount({ rows: [NEEDS, DONE] });
  await screen.findByRole("button", { name: "Needs you · 2" });
  // The sidebar's one count is Today's, from the task view (one-plan 7.4); a snooze never moves it.
  const badgeBefore = (await screen.findByRole("link", { name: /^Today, \d+ needs? you$/u })).getAttribute("aria-label");
  fireEvent.click(await inUpdate(NEEDS.title, "Snooze"));
  const menu = await screen.findByRole("menu", { hidden: true });
  fireEvent.click(within(menu).getByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  await waitFor(() => expect(updateRow(NEEDS.title)).toBeNull());
  expect(f.writes()[0]!.body).toEqual({ ...SENT, ids: [NEEDS.id], mode: "snooze", until: new Date(2026, 10, 17, 9, 0).toISOString() });
  expect(screen.getByRole("button", { name: "Needs you · 2" })).toBeTruthy();expect(homeBadge().getAttribute("aria-label")).toBe(badgeBefore);
  fireEvent.click(await screen.findByRole("button", { name: "Hidden · 1" }));
  expect((await screen.findByTestId("hidden-row")).textContent).toContain("Snoozed until Tomorrow 9:00 AM. It still waits for you");f.close();
 });
});

describe("the snooze choices", () => {
 it("are later today, tomorrow 9:00 AM and next Monday 9:00 AM, in the person's own clock, with the time said", () => {
  expect(snoozeChoices(NOW).map(choice => [choice.label, choice.time, choice.until.getTime()])).toEqual([["Later today", "1:00 PM", new Date(2026, 10, 16, 13, 0).getTime()], ["Tomorrow", "9:00 AM", new Date(2026, 10, 17, 9, 0).getTime()], ["Next week", "Mon 9:00 AM", new Date(2026, 10, 23, 9, 0).getTime()]]);
  expect(snoozeChoices(new Date(2026, 10, 16, 21, 15)).map(choice => choice.key)).toEqual(["tomorrow", "week"]);
  expect(snoozeChoices(new Date(2026, 10, 22, 10, 0)).find(choice => choice.key === "week")!.until.getTime()).toBe(new Date(2026, 10, 23, 9, 0).getTime());
  expect(whenWords(new Date(2026, 10, 17, 9, 0), NOW)).toBe("Tomorrow 9:00 AM");expect(whenWords(new Date(2026, 10, 16, 13, 0), NOW)).toBe("Today 1:00 PM");expect(whenWords(new Date(2026, 10, 23, 9, 0), NOW)).toBe("Nov 23 9:00 AM");
 });
});

describe("Dismiss and Snooze on an update", () => {
 it("takes the row out at once, before Code answers; sends Code's own id for the row; the toast says Dismissed with Undo, and Undo brings it back and unhides that id", async () => {
  const slow = deferred(), f = mount({ hide: async (request, list) => { const answer = await slow.promise;list.push({ id: (request.body as { ids: string[] }).ids[0]!, mode: "dismiss" });return answer; } });
  await inUpdate(DONE2.title, "Dismiss");
  fireEvent.click(await inUpdate(DONE.title, "Dismiss"));
  await waitFor(() => expect(updateRow(DONE.title)).toBeNull());
  expect(updateRow(DONE2.title)).not.toBeNull();
  const toast = within(screen.getByTestId("hide-toast"));expect(toast.getByText(/^Dismissed/u)).toBeTruthy();expect(toast.getByRole("button", { name: "Undo" })).toBeTruthy();
  // The id is exactly the one Code's inbox list gave the row: its session, its kind and its own time.
  expect(f.writes()).toEqual([expect.objectContaining({ path: "/v1/app/inbox/hide", body: { ...SENT, ids: [DONE.id], mode: "dismiss" } })]);
  expect(DONE.id).toBe(`${sessionOf(1)}.done.${String(AT)}`);
  expect("until" in (f.writes()[0]!.body as object)).toBe(false);
  await act(async () => { slow.resolve({ status: 200, body: { hidden: [{ id: DONE.id, mode: "dismiss" }] } });await slow.promise; });
  expect(updateRow(DONE.title)).toBeNull();
  fireEvent.click(toast.getByRole("button", { name: "Undo" }));
  await waitFor(() => expect(updateRow(DONE.title)).not.toBeNull());
  await waitFor(() => expect(f.writes().map(call => call.path)).toEqual(["/v1/app/inbox/hide", "/v1/app/inbox/unhide"]));
  expect(f.writes()[1]!.body).toEqual({ ...SENT, ids: [DONE.id] });expect(screen.queryByTestId("hide-toast")).toBeNull();f.close();
 });

 it("never changes the count of waiting work: the Needs you tab and the sidebar's Today count read the same before and after a hide, and on Today", async () => {
  const f = mount();
  await screen.findByRole("button", { name: "Needs you · 2" });
  const badgeBefore = (await screen.findByRole("link", { name: /^Today, \d+ needs? you$/u })).getAttribute("aria-label");
  fireEvent.click(await inUpdate(DONE.title, "Dismiss"));
  await waitFor(() => expect(updateRow(DONE.title)).toBeNull());
  expect(screen.getByRole("button", { name: "Needs you · 2" })).toBeTruthy();expect(homeBadge().getAttribute("aria-label")).toBe(badgeBefore);expect(screen.getByText(/2 items need you/u)).toBeTruthy();
  f.close();
  // Today itself, with a notice already hidden for this person: the same count (a hidden notice is not a task).
  const g = mount({ hidden: [{ id: DONE.id, mode: "dismiss" }], path: "/app" });
  await screen.findByRole("heading", { name: "Today", level: 1 });
  await waitFor(() => expect(homeBadge().getAttribute("aria-label")).toBe(badgeBefore));g.close();
 });

 it("snoozes until the choice the person picks: the menu names each choice with its time, Code gets the end as an ISO time, and the toast says when", async () => {
  const f = mount();
  fireEvent.click(await inUpdate(DONE.title, "Snooze"));
  const menu = await screen.findByRole("menu", { hidden: true });
  // (jsdom has no animation frames, so Mantine leaves the open menu at display: none; a browser spec sees it shown.)
  expect((await within(menu).findAllByRole("menuitem", { hidden: true })).map(item => item.textContent)).toEqual(["Later today1:00 PM", "Tomorrow9:00 AM", "Next weekMon 9:00 AM"]);
  fireEvent.click(within(menu).getByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  await waitFor(() => expect(updateRow(DONE.title)).toBeNull());
  expect(f.writes()[0]!.body).toEqual({ ...SENT, ids: [DONE.id], mode: "snooze", until: new Date(2026, 10, 17, 9, 0).toISOString() });
  expect((await screen.findByTestId("hide-toast")).textContent).toContain("Snoozed until Tomorrow 9:00 AM");f.close();
 });

 it("says once that this is for the person only (the task and pull request don't change), in the first toast and not again", async () => {
  const f = mount();
  fireEvent.click(await inUpdate(DONE.title, "Dismiss"));
  expect((await screen.findByTestId("hide-toast")).textContent).toContain(INBOX_HIDDEN_FOR_YOU_WORDS);
  await waitFor(() => expect(f.storage.get("rovara.inbox-hide-told")).toBe("1"));
  fireEvent.click(await inUpdate(DONE2.title, "Dismiss"));
  await waitFor(() => expect(updateRow(DONE2.title)).toBeNull());
  await waitFor(() => expect(screen.getByTestId("hide-toast").textContent).toContain("Dismissed"));
  expect(screen.getByTestId("hide-toast").textContent).not.toContain("Hidden for you only");f.close();
 });

 it("puts the row back, with words, when Code refuses, and leaves no toast to undo", async () => {
  const f = mount({ hide: () => ERROR(403, "FORBIDDEN", "You can't change that.") });
  fireEvent.click(await inUpdate(DONE.title, "Dismiss"));
  const alert = await screen.findByTestId("hide-failure");
  expect(alert.textContent).toContain("You can't change that.");expect(alert.textContent).toContain("is back in your list");
  expect(updateRow(DONE.title)).not.toBeNull();expect(screen.queryByTestId("hide-toast")).toBeNull();f.close();
 });

 it("keeps the controls and says the item is gone when Code answers NOT_FOUND for the item (a 404 that is not the route)", async () => {
  const f = mount({ hide: () => ERROR(404, "NOT_FOUND", "That item is no longer in your Inbox.") });
  fireEvent.click(await inUpdate(DONE.title, "Dismiss"));
  const alert = await screen.findByTestId("hide-failure");
  expect(alert.textContent).toBe("That item is no longer in your Inbox.");
  expect(screen.queryByTestId("hide-unavailable")).toBeNull();expect(alert.textContent).not.toContain(INBOX_HIDE_NOT_AVAILABLE_TEXT);
  // The other row still has its controls, and the Hidden tab is still there.
  expect(await inUpdate(DONE2.title, "Dismiss")).toBeTruthy();expect(screen.getByRole("button", { name: /^Hidden · / })).toBeTruthy();f.close();
 });

 it("turns the controls off, still puts the row back and keeps nothing, when the hide answers 501 NOT_ON_CODE_YET or a bare 404", async () => {
  for (const answer of [ERROR(501, "NOT_ON_CODE_YET", "Hiding isn't here yet."), { status: 404, body: "" } as ApiResponse]) {
   const f = mount({ hide: () => answer });
   fireEvent.click(await inUpdate(DONE.title, "Dismiss"));
   expect((await screen.findByTestId("hide-failure")).textContent).toContain(INBOX_HIDE_NOT_AVAILABLE_TEXT);
   await waitFor(() => expect(screen.queryByRole("button", { name: "Dismiss" })).toBeNull());
   expect(updateRow(DONE.title)).not.toBeNull();expect(screen.queryByRole("button", { name: /^Hidden/ })).toBeNull();
   // Nothing unconfirmed is saved: no told mark, no hidden entry.
   expect(f.storage.get("rovara.inbox-hide-told")).toBeUndefined();expect(f.hidden).toEqual([]);f.close();
  }
 });
});

describe("the Hidden tab", () => {
 const until = new Date(2026, 10, 17, 9, 0).toISOString();
 it("counts what is hidden and lists each with how: Snoozed until... and Dismissed; hidden notices are out of Updates", async () => {
  const f = mount({ rows: [DONE, DONE2, PAUSED], hidden: [{ id: DONE.id, mode: "snooze", until }, { id: DONE2.id, mode: "dismiss" }, { id: PAUSED.id, mode: "dismiss" }] });
  const tab = await screen.findByRole("button", { name: "Hidden · 3" });
  await waitFor(() => expect(updateRow(DONE.title)).toBeNull());expect(updateRow(DONE2.title)).toBeNull();
  // A limit stop stays in the list even though it is hidden.
  expect(updateRow(PAUSED.title)).not.toBeNull();
  fireEvent.click(tab);
  const rows = await screen.findAllByTestId("hidden-row");
  expect(rows.map(item => item.textContent)).toEqual([expect.stringContaining("Snoozed until Tomorrow 9:00 AM"), expect.stringContaining("Dismissed"), expect.stringContaining("Dismissed")]);
    expect(within(rows[0]!).getByRole("button", { name: `Restore: ${DONE.title}` })).toBeTruthy();f.close();
 });

 it("Restore brings the update back at once and asks Code to unhide that id", async () => {
  const f = mount({ hidden: [{ id: DONE.id, mode: "snooze", until }] });
  fireEvent.click(await screen.findByRole("button", { name: "Hidden · 1" }));
  fireEvent.click(await screen.findByRole("button", { name: `Restore: ${DONE.title}` }));
  await waitFor(() => expect(screen.queryAllByTestId("hidden-row")).toHaveLength(0));
  expect(screen.getByRole("button", { name: "Hidden · 0" })).toBeTruthy();
  await waitFor(() => expect(f.writes()).toEqual([expect.objectContaining({ path: "/v1/app/inbox/unhide", body: { ...SENT, ids: [DONE.id] } })]));
  await waitFor(() => expect(updateRow(DONE.title)).not.toBeNull());f.close();
 });

 it("keeps the item hidden, and says so, when Restore is refused", async () => {
  const f = mount({ hidden: [{ id: DONE.id, mode: "dismiss" }], unhide: () => ERROR(403, "FORBIDDEN", "You can't change that.") });
  fireEvent.click(await screen.findByRole("button", { name: "Hidden · 1" }));
  fireEvent.click(await screen.findByRole("button", { name: `Restore: ${DONE.title}` }));
  expect((await screen.findByTestId("hide-failure")).textContent).toContain("is still hidden");
  expect(screen.getAllByTestId("hidden-row")).toHaveLength(1);f.close();
 });

 it("does not hide a snooze that has ended", async () => {
  const f = mount({ hidden: [{ id: DONE.id, mode: "snooze", until: new Date(2026, 10, 16, 9, 0).toISOString() }] });
  await screen.findByRole("button", { name: "Hidden · 0" });expect(updateRow(DONE.title)).not.toBeNull();f.close();
 });
});

describe("a Code that cannot hide", () => {
 it("shows no Dismiss, no Snooze and no Hidden tab when the hidden list answers 501 NOT_ON_CODE_YET or a bare 404, and the Updates still show", async () => {
  for (const answer of [ERROR(501, "NOT_ON_CODE_YET", "no"), { status: 404, body: "" } as ApiResponse]) {
   const f = mount({ hiddenAnswer: () => answer });
   expect(await screen.findByRole("button", { name: "Needs you · 2" })).toBeTruthy();
   await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/inbox?view=hidden")).toBe(true));
   await waitFor(() => expect(screen.queryByRole("button", { name: /^Hidden/ })).toBeNull());
   expect(screen.queryByRole("button", { name: /^(Dismiss|Snooze)$/ })).toBeNull();
   expect(updateRow(DONE.title)).not.toBeNull();f.close();
  }
 });
});

// G1205 gap 1: the "Needs you" list offers Snooze on a row whose task has an update that Code allows to be snoozed.
describe("Snooze on a row of the Needs you list", () => {
 const PLAN_UPDATE = { ...row(3, "needs_you", PLAN.title, AT + 2000), open: `/t/${ID.plan}` };
 const attentionRow = (title: string) => [...document.querySelectorAll<HTMLElement>("[data-testid='inbox-attention'] tbody tr")].find(item => item.textContent?.includes(title)) ?? null;
 it("offers Snooze on a row Code allows it for, sends that update's own id, and the row stays and says until when", async () => {
  const f = mount({ rows: [PLAN_UPDATE] });
  await screen.findByRole("button", { name: "Needs you · 2" });
  const control = await waitFor(() => { const item = attentionRow(PLAN.title);if (item === null) throw new Error("no row");return within(item).getByRole("button", { name: "Snooze" }); });
  // The other waiting task has no update, so it has no control; and an update row's own control is unchanged.
  expect(within(attentionRow(MERGE.title)!).queryByRole("button", { name: /^(Dismiss|Snooze)$/u })).toBeNull();
  expect(within(attentionRow(PLAN.title)!).queryByRole("button", { name: "Dismiss" })).toBeNull();
  fireEvent.click(control);
  const menu = await screen.findByRole("menu", { hidden: true });
  fireEvent.click(within(menu).getByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  await waitFor(() => expect(f.writes()).toEqual([expect.objectContaining({ path: "/v1/app/inbox/hide", body: { ...SENT, ids: [PLAN_UPDATE.id], mode: "snooze", until: new Date(2026, 10, 17, 9, 0).toISOString() } })]));
  // The work still waits and still counts; the row says the update is snoozed.
  expect((await screen.findByTestId("attention-snoozed")).textContent).toBe("Snoozed until Tomorrow 9:00 AM");
  expect(attentionRow(PLAN.title)).not.toBeNull();expect(screen.getByRole("button", { name: "Needs you · 2" })).toBeTruthy();f.close();
 });

 it("shows no Snooze when Code says the update cannot be snoozed, or says nothing", async () => {
  for (const allowed of [{ dismiss: false, snooze: false }, null]) {
   const f = mount({ rows: [{ ...row(3, "needs_you", PLAN.title, AT + 2000, allowed), open: `/t/${ID.plan}` }] });
   await screen.findByRole("button", { name: "Needs you · 2" });
   await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/inbox?view=hidden")).toBe(true));
   expect(within(attentionRow(PLAN.title)!).queryByRole("button", { name: /^(Dismiss|Snooze)$/u })).toBeNull();f.close();
  }
 });

 it("matches an update to a row by the session id Code gave the task as well", () => {
  expect(sameTask({ id: `${sessionOf(3)}.needs_you.1`, open: "/x" }, { sessionIds: [sessionOf(3)], opens: [] })).toBe(true);
  expect(sameTask({ id: `${sessionOf(3)}.needs_you.1`, open: "/x" }, { sessionIds: [sessionOf(30)], opens: ["/y"] })).toBe(false);
  expect(hideTargetOf(DONE)).toMatchObject({ key: DONE.id, read: false });
 });
});

// G1205 gap 1, the rule: paused rows can never be hidden and a row that waits for the person can only be snoozed, as Code says per update (`allowed`).
describe("Snooze on the Needs you list follows Code's allowed for that task", () => {
 const attentionRow = (title: string) => [...document.querySelectorAll<HTMLElement>("[data-testid='inbox-attention'] tbody tr")].find(item => item.textContent?.includes(title)) ?? null;
 const update = (kind: string, atMs: number, allowed?: { dismiss: boolean; snooze: boolean }) => ({ ...row(3, kind, PLAN.title, atMs, allowed ?? allowedFor(kind)), open: `/t/${ID.plan}` });
 it("a paused (limit stop) task shows no Snooze, and no Dismiss", async () => {
  const f = mount({ rows: [update("paused", AT + 2000)] });
  await screen.findByRole("button", { name: "Needs you · 2" });
  await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/inbox?view=hidden")).toBe(true));
  expect(attentionRow(PLAN.title)).not.toBeNull();
  expect(within(attentionRow(PLAN.title)!).queryByRole("button", { name: /^(Dismiss|Snooze)$/u })).toBeNull();
  f.close();
 });
 it("a task with a limit stop shows no Snooze even when an older update about it allows one: paused wins", async () => {
  const f = mount({ rows: [update("needs_you", AT + 1000), update("paused", AT + 2000)] });
  await screen.findByRole("button", { name: "Needs you · 2" });
  await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/inbox?view=hidden")).toBe(true));
  expect(within(attentionRow(PLAN.title)!).queryByRole("button", { name: /^(Dismiss|Snooze)$/u })).toBeNull();
  f.close();
 });
 it("a needs_you row shows Snooze and never Dismiss, even if the answer wrongly allowed Dismiss for another kind of row on the page", async () => {
  const f = mount({ rows: [update("needs_you", AT + 2000), DONE] });
  await screen.findByRole("button", { name: "Needs you · 2" });
  await waitFor(() => expect(within(attentionRow(PLAN.title)!).getByRole("button", { name: "Snooze" })).toBeTruthy());
  expect(within(attentionRow(PLAN.title)!).queryByRole("button", { name: "Dismiss" })).toBeNull();
  // The Updates list row of a notice still has both.
  expect([...within(updateRow(DONE.title)!).queryAllByRole("button")].map(button => button.textContent)).toEqual(["Dismiss", "Snooze"]);
  f.close();
 });
 it("follows what Code allows for the same task: Code saying snooze is not allowed means no Snooze", async () => {
  const f = mount({ rows: [update("needs_you", AT + 2000, { dismiss: false, snooze: false })] });
  await screen.findByRole("button", { name: "Needs you · 2" });
  await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/inbox?view=hidden")).toBe(true));
  expect(within(attentionRow(PLAN.title)!).queryByRole("button", { name: /^(Dismiss|Snooze)$/u })).toBeNull();
  f.close();
 });
});

// G1205 gap 3: a snooze never reads an update. The unread count keeps it, and only opening it or "Mark all as read" clears it.
describe("Snooze does not read the update", () => {
 it("keeps the unread count while it is snoozed and sends no read mark", async () => {
  const f = mount({ rows: [DONE] });
  expect((await screen.findByTestId("inbox-count-label")).textContent).toContain("1 unread update");
  fireEvent.click(await inUpdate(DONE.title, "Snooze"));
  fireEvent.click(within(await screen.findByRole("menu", { hidden: true })).getByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  await waitFor(() => expect(updateRow(DONE.title)).toBeNull());
  await waitFor(() => expect(f.request.mock.calls.filter(([r]) => r.path.startsWith("/v1/app/inbox") && r.method !== "POST").length).toBeGreaterThan(4));
  expect(screen.getByTestId("inbox-count-label").textContent).toContain("1 unread update");
  // No read mark was sent: only opening an update or "Mark all as read" on the shown ones reads it.
  expect(f.writes().map(call => call.path)).toEqual(["/v1/app/inbox/hide"]);
  f.close();
 });

 // The one rule: unread = every unread update you can still see + every unread update you SNOOZED; a dismissed one is out. Home counts waiting work, which a snooze never changes either.
 it("counts a snoozed unread update the same on the Inbox page and the sidebar badge, while Home's waiting count does not move; a dismissed one is out of both", async () => {
  const f = mount({ rows: [DONE, DONE2] });
  expect((await screen.findByTestId("inbox-count-label")).textContent).toContain("2 unread updates");
  await waitFor(() => expect(screen.getByTestId("inbox-badge").textContent).toBe("2"));
  const home = homeBadge().getAttribute("aria-label");
  fireEvent.click(await inUpdate(DONE.title, "Snooze"));
  fireEvent.click(within(await screen.findByRole("menu", { hidden: true })).getByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  await waitFor(() => expect(updateRow(DONE.title)).toBeNull());
  await waitFor(() => expect(f.writes().map(call => call.path)).toEqual(["/v1/app/inbox/hide"]));
  await waitFor(() => expect(screen.getByTestId("inbox-badge").textContent).toBe("2"));
  expect(screen.getByTestId("inbox-count-label").textContent).toContain("2 unread updates");
  expect(homeBadge().getAttribute("aria-label")).toBe(home);
  fireEvent.click(await inUpdate(DONE2.title, "Dismiss"));
  await waitFor(() => expect(updateRow(DONE2.title)).toBeNull());
  await waitFor(() => expect(screen.getByTestId("inbox-badge").textContent).toBe("1"));
  expect(screen.getByTestId("inbox-count-label").textContent).toContain("1 unread update");
  f.close();
 });

 it("Mark all as read still reads an update that is snoozed, so the count can reach 0", async () => {
  const f = mount({ rows: [DONE, DONE2], hidden: [{ id: DONE.id, mode: "snooze", until: new Date(2026, 10, 17, 9, 0).toISOString() }] });
  expect((await screen.findByTestId("inbox-count-label")).textContent).toContain("2 unread updates");
  fireEvent.click(await screen.findByRole("button", { name: "Mark all as read" }));
  await waitFor(() => expect(f.writes()).toEqual([expect.objectContaining({ path: "/v1/app/inbox/read", body: { ...SENT, ids: [DONE2.id, DONE.id] } })]));
  await waitFor(() => expect(screen.queryByTestId("inbox-count-label")).toBeNull());
  f.close();
 });

 it("Mark all as read is there when the only unread update is a snoozed one", async () => {
  const f = mount({ rows: [DONE], hidden: [{ id: DONE.id, mode: "snooze", until: new Date(2026, 10, 17, 9, 0).toISOString() }] });
  expect((await screen.findByTestId("inbox-count-label")).textContent).toContain("1 unread update");
  fireEvent.click(await screen.findByRole("button", { name: "Mark all as read" }));
  await waitFor(() => expect(f.writes().map(call => call.body)).toEqual([{ ...SENT, ids: [DONE.id] }]));
  await waitFor(() => expect(screen.queryByTestId("inbox-count-label")).toBeNull());
  f.close();
 });

 it("opening a snoozed update from the Hidden tab reads it", async () => {
  const f = mount({ rows: [DONE], hidden: [{ id: DONE.id, mode: "snooze", until: new Date(2026, 10, 17, 9, 0).toISOString() }] });
  fireEvent.click(await screen.findByRole("button", { name: "Hidden · 1" }));
  const link = within(await screen.findByTestId("hidden-row")).getByRole("link", { name: DONE.title });
  fireEvent.click(link);
  await waitFor(() => expect(f.writes()).toEqual([expect.objectContaining({ path: "/v1/app/inbox/read", body: { ...SENT, ids: [DONE.id] } })]));
  f.close();
 });

 it("a restored update is still unread", async () => {
  const f = mount({ rows: [DONE], hidden: [{ id: DONE.id, mode: "snooze", until: new Date(2026, 10, 17, 9, 0).toISOString() }] });
  expect((await screen.findByTestId("inbox-count-label")).textContent).toContain("1 unread update");
  fireEvent.click(await screen.findByRole("button", { name: "Hidden · 1" }));
  fireEvent.click(await screen.findByRole("button", { name: `Restore: ${DONE.title}` }));
  await waitFor(() => expect(updateRow(DONE.title)).not.toBeNull());
  expect(updateRow(DONE.title)!.getAttribute("data-read")).toBe("false");
  expect(screen.getByTestId("inbox-count-label").textContent).toContain("1 unread update");f.close();
 });
});
