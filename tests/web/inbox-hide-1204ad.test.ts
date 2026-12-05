// @vitest-environment jsdom
// Batch 1204AD: Inbox dismiss and snooze, hidden for the person only. A hide takes the row out of the shared "Needs you" list at once (Inbox, the Home count and the sidebar) and tells Code; a refusal puts the
// row back in words; Undo and Restore bring it back; the controls and the Hidden tab exist only while Code answers the hidden list; E and S work on the focused row beside J, K and Enter.
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, INBOX_HIDDEN_FOR_YOU_WORDS, INBOX_HIDE_NOT_AVAILABLE_TEXT } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { codeSessionIdOf, hideKeyOf, sha256Hex } from "../../packages/ui/src/api/inbox-hide-key.js";
import { snoozeChoices, whenWords } from "../../packages/ui/src/api/inbox-hide.js";
import { needsYouOf } from "../../packages/ui/src/api/needs-you.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { CARDS, ID, TASKS, decisionsView } from "./support/work-fixture.js";

// Monday 16 November 2026, 10:00 in the viewer's own clock: later today is 1:00 PM, tomorrow 9:00 AM, next week Monday 23 November 9:00 AM.
const NOW = new Date(2026, 10, 16, 10, 0, 0);
beforeEach(() => { vi.setSystemTime(NOW); });
afterEach(() => { vi.useRealTimers();localStorage.clear(); });
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const PLAN = TASKS.find(task => task.taskId === ID.plan)!, MERGE = TASKS.find(task => task.taskId === ID.merge)!;
const keyOf = (task: { taskId: string; updatedAt: string }) => `${codeSessionIdOf(task.taskId)}.needs_you.${String(Date.parse(task.updatedAt))}`;
const PLAN_KEY = keyOf(PLAN), MERGE_KEY = keyOf(MERGE);
const SENT = { requestId: expect.stringMatching(/^[0-9a-f-]{36}$/u) as unknown };
const ERROR = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });

interface Hidden { id: string; mode: "dismiss" | "snooze"; until?: string; stillBlocking?: boolean }
const hiddenRow = (entry: Hidden) => {
 const task = [PLAN, MERGE].find(candidate => keyOf(candidate) === entry.id)!;
 return { id: entry.id, kind: "needs_you", title: task.title, status: "Waiting for you.", at: "2026-11-15T11:50:00.000Z", read: true, open: `/t/${task.taskId}`, hidden: { mode: entry.mode, ...(entry.until === undefined ? {} : { until: entry.until }), since: NOW.toISOString() }, ...(entry.stillBlocking === true ? { stillBlocking: true } : {}) };
};

function mount(options: { cards?: typeof CARDS; hidden?: Hidden[]; hiddenAnswer?: () => ApiResponse; hide?: (request: ApiRequest, hidden: Hidden[]) => ApiResponse | Promise<ApiResponse>; unhide?: (request: ApiRequest, hidden: Hidden[]) => ApiResponse | Promise<ApiResponse>; path?: string } = {}) {
 const hidden = [...(options.hidden ?? [])];
 const nav = AppNavSchema.parse({ me: { developerId: "a".repeat(64), name: "Priya", orgRole: "member" }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path === "/v1/app/sessions") return { status: 200, body: { tasks: [PLAN, MERGE] } };
  if (r.path === "/v1/app/involved") return { status: 200, body: { tasks: [] } };
  if (r.path === "/v1/app/decisions") return { status: 200, body: decisionsView(options.cards ?? []) };
  if (r.path === "/v1/app/lessons/inbox") return { status: 200, body: { state: "on", batches: [], unavailable: [] } };
  if (r.path === "/v1/app/inbox/project-notices") return { status: 200, body: { items: [] } };
  if (r.path === "/v1/app/inbox/hide") return (options.hide ?? ((request, list) => { const body = request.body as { ids: string[]; mode: "dismiss" | "snooze"; until?: string };list.push({ id: body.ids[0]!, mode: body.mode, ...(body.until === undefined ? {} : { until: body.until }) });return { status: 200, body: { hidden: [{ id: body.ids[0], mode: body.mode, ...(body.until === undefined ? {} : { until: body.until }) }] } }; }))(r, hidden);
  if (r.path === "/v1/app/inbox/unhide") return (options.unhide ?? ((request, list) => { const ids = (request.body as { ids: string[] }).ids;for (const id of ids) list.splice(list.findIndex(entry => entry.id === id), 1);return { status: 200, body: { restored: ids } }; }))(r, hidden);
  if (r.path === "/v1/app/inbox?view=hidden") return options.hiddenAnswer?.() ?? { status: 200, body: { items: hidden.map(hiddenRow) } };
  if (r.path.startsWith("/v1/app/inbox")) return { status: 200, body: { items: [], unread: 0 } };
  return { status: 200, body: r.path === "/v1/app/nav" ? nav : r.path === "/v1/app/home" ? { cards: [], total: 0 } : { notices: [], next: "settled" } };
 });
 const query = createQueryClient();query.setQueryData(["nav"], nav);f.storage.set("rovara.theme", "light");
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [options.path ?? "/app/inbox"] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 const writes = () => f.request.mock.calls.map(([r]) => r).filter(r => r.method === "POST");
 return { ...f, ...view, query, router, hidden, writes, close: () => { view.unmount();router.dispose();query.clear(); } };
}
const inRow = (title: string, name: string) => waitFor(() => { const row = rowOf(title)?.closest("tr");if (row === null || row === undefined) throw new Error("no row for " + title);return within(row).getByRole("button", { name }); });
const dismissButton = (title: string) => inRow(title, "Dismiss");
const snoozeButton = (title: string) => inRow(title, "Snooze");
const rowOf = (title: string) => [...document.querySelectorAll<HTMLButtonElement>("button[data-attention-id]")].find(button => button.textContent?.includes(title)) ?? null;
const homeBadge = () => screen.getByRole("link", { name: /^Home, / });
const deferred = () => { let resolve!: (answer: ApiResponse) => void;const promise = new Promise<ApiResponse>(done => { resolve = done; });return { promise, resolve }; };

describe("the key a row is hidden by", () => {
 it("is Code's own session sum, worked out in the page: sha256 matches node's, and so does the id of a task's session", () => {
  for (const text of ["", "abc", "task-session\n" + ID.plan, "é".repeat(40), "x".repeat(55), "y".repeat(56), "z".repeat(64), "w".repeat(300)]) expect(sha256Hex(text), text.slice(0, 8)).toBe(createHash("sha256").update(text, "utf8").digest("hex"));
  expect(codeSessionIdOf(ID.plan)).toBe(`ses_${createHash("sha256").update(`task-session\n${ID.plan}`, "utf8").digest("hex").slice(0, 20)}`);
  expect(hideKeyOf({ task: { taskId: ID.plan }, waitingSince: "2026-11-15T11:58:00.000Z" })).toBe(`${codeSessionIdOf(ID.plan)}.needs_you.${String(Date.parse("2026-11-15T11:58:00.000Z"))}`);
  // A task that waits again, for something new, is another key, so it shows again.
  expect(hideKeyOf({ task: { taskId: ID.plan }, waitingSince: "2026-11-15T12:30:00.000Z" })).not.toBe(hideKeyOf({ task: { taskId: ID.plan }, waitingSince: "2026-11-15T11:58:00.000Z" }));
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

describe("Needs you without what the person hid", () => {
 it("drops a hidden row from the list and the count, and neither its decision nor its Home card comes back as an item of its own", () => {
  const now = NOW, tasks = [PLAN, MERGE] as never[], rowsFor = (hiddenKeys?: Set<string>) => needsYouOf({ tasks, decisions: [], homeCards: [], homeTotal: 0, batches: [], now, ...(hiddenKeys === undefined ? {} : { hiddenKeys }) });
  const all = rowsFor(), plan = all.rows.find(row => row.task.taskId === ID.plan)!;
  expect(all.count).toBe(2);expect(hideKeyOf(plan)).toBe(PLAN_KEY);
  const some = rowsFor(new Set([PLAN_KEY]));
  expect(some.count).toBe(1);expect(some.rows.map(row => row.task.taskId)).toEqual([ID.merge]);expect(some.hiddenRows.map(row => row.task.taskId)).toEqual([ID.plan]);
  // A decision card of the hidden task is not counted again on its own, and a Home card about it is not an item either.
  const decisions = [{ card: CARDS[0]!, digest: "b".repeat(64) }] as never[];
  const withCard = needsYouOf({ tasks, decisions, homeCards: [{ cardId: "card:1", sessionId: "ses_zzzzzzzzzzzzzzzzzzzz", title: "x", reason: "y", at: "2026-11-15T11:00:00.000Z", buttons: [] }] as never[], homeTotal: 1, batches: [], now, hiddenKeys: new Set([PLAN_KEY]) });
  expect(withCard.decisions).toEqual([]);expect(withCard.count).toBe(2);
  // Nothing hidden matches nothing.
  expect(rowsFor(new Set(["ses_aaaaaaaaaaaaaaaaaaaa.needs_you.1"])).count).toBe(2);
 });
});

describe("Dismiss and Snooze on a Needs-you row", () => {
 it("takes the row out at once, before Code answers, and every count with it; the toast says Dismissed with Undo and Undo brings the row back", async () => {
  const slow = deferred(), f = mount({ hide: async (request, list) => { const answer = await slow.promise;list.push({ id: (request.body as { ids: string[] }).ids[0]!, mode: "dismiss" });return answer; } });
  await screen.findByRole("button", { name: "Needs you · 2" });await screen.findByRole("link", { name: "Home, 2 waiting" });
  fireEvent.click(await dismissButton(PLAN.title));
  // Gone and counted out while Code has not answered yet.
  await waitFor(() => expect(rowOf(PLAN.title)).toBeNull());
  expect(screen.getByRole("button", { name: "Needs you · 1" })).toBeTruthy();expect(homeBadge().getAttribute("aria-label")).toBe("Home, 1 waiting");expect(screen.getByText(/1 item needs you/u)).toBeTruthy();
  const toast = within(screen.getByTestId("hide-toast"));expect(toast.getByText(/^Dismissed/u)).toBeTruthy();expect(toast.getByRole("button", { name: "Undo" })).toBeTruthy();
  expect(f.writes()).toEqual([expect.objectContaining({ path: "/v1/app/inbox/hide", body: { ...SENT, ids: [PLAN_KEY], mode: "dismiss" } })]);
  expect("until" in (f.writes()[0]!.body as object)).toBe(false);
  await act(async () => { slow.resolve({ status: 200, body: { hidden: [{ id: PLAN_KEY, mode: "dismiss" }] } });await slow.promise; });
  expect(rowOf(PLAN.title)).toBeNull();
  // Undo: the row is back at once and Code is asked to unhide that one id.
  fireEvent.click(toast.getByRole("button", { name: "Undo" }));
  await waitFor(() => expect(rowOf(PLAN.title)).not.toBeNull());
  expect(screen.getByRole("button", { name: "Needs you · 2" })).toBeTruthy();expect(homeBadge().getAttribute("aria-label")).toBe("Home, 2 waiting");
  await waitFor(() => expect(f.writes().map(call => call.path)).toEqual(["/v1/app/inbox/hide", "/v1/app/inbox/unhide"]));
  expect(f.writes()[1]!.body).toEqual({ ...SENT, ids: [PLAN_KEY] });expect(screen.queryByTestId("hide-toast")).toBeNull();f.close();
 });

 it("snoozes until the choice the person picks: the menu names each choice with its time, Code gets the end as an ISO time, and the toast says when", async () => {
  const f = mount();
  fireEvent.click(await snoozeButton(PLAN.title));
  const menu = await screen.findByRole("menu", { hidden: true });
  // (jsdom has no animation frames, so Mantine leaves the open menu at display: none; a browser spec sees it shown.)
  expect((await within(menu).findAllByRole("menuitem", { hidden: true })).map(item => item.textContent)).toEqual(["Later today1:00 PM", "Tomorrow9:00 AM", "Next weekMon 9:00 AM"]);
  fireEvent.click(within(menu).getByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  await waitFor(() => expect(rowOf(PLAN.title)).toBeNull());
  expect(f.writes()[0]!.body).toEqual({ ...SENT, ids: [PLAN_KEY], mode: "snooze", until: new Date(2026, 10, 17, 9, 0).toISOString() });
  expect((await screen.findByTestId("hide-toast")).textContent).toContain("Snoozed until Tomorrow 9:00 AM");
  expect(screen.getByRole("button", { name: "Needs you · 1" })).toBeTruthy();f.close();
 });

 it("says once that this is for the person only (the task and pull request don't change), in the first toast and not again", async () => {
  const f = mount();
  fireEvent.click(await dismissButton(PLAN.title));
  expect((await screen.findByTestId("hide-toast")).textContent).toContain(INBOX_HIDDEN_FOR_YOU_WORDS);
  fireEvent.click(await dismissButton(MERGE.title));
  await waitFor(() => expect(rowOf(MERGE.title)).toBeNull());
  await waitFor(() => expect(screen.getByTestId("hide-toast").textContent).toContain("Dismissed"));
  expect(screen.getByTestId("hide-toast").textContent).not.toContain("Hidden for you only");f.close();
 });

 it("puts the row back, with words, when Code refuses, and leaves no toast to undo", async () => {
  const f = mount({ hide: () => ERROR(403, "FORBIDDEN", "You can't change that.") });
  await screen.findByRole("button", { name: "Needs you · 2" });
  fireEvent.click(await dismissButton(PLAN.title));
  const alert = await screen.findByTestId("hide-failure");
  expect(alert.textContent).toContain("You can't change that.");expect(alert.textContent).toContain("is back in your list");
  expect(rowOf(PLAN.title)).not.toBeNull();expect(screen.getByRole("button", { name: "Needs you · 2" })).toBeTruthy();expect(homeBadge().getAttribute("aria-label")).toBe("Home, 2 waiting");expect(screen.queryByTestId("hide-toast")).toBeNull();f.close();
 });

 it("turns the controls off, and still puts the row back, when the hide answers 501 NOT_ON_CODE_YET", async () => {
  const f = mount({ hide: () => ERROR(501, "NOT_ON_CODE_YET", "Hiding isn't here yet.") });
  fireEvent.click(await dismissButton(PLAN.title));
  expect((await screen.findByTestId("hide-failure")).textContent).toContain(INBOX_HIDE_NOT_AVAILABLE_TEXT);
  await waitFor(() => expect(screen.queryByRole("button", { name: "Dismiss" })).toBeNull());
  expect(rowOf(PLAN.title)).not.toBeNull();expect(screen.queryByRole("button", { name: /^Hidden/ })).toBeNull();f.close();
 });

 it("is also in the detail pane, and a hide there closes the pane", async () => {
  const f = mount({ path: "/app/inbox?item=" + ID.plan });
  const peek = await screen.findByTestId("peek-hide");
  fireEvent.click(within(peek).getByRole("button", { name: "Dismiss" }));
  await waitFor(() => expect(rowOf(PLAN.title)).toBeNull());
  expect(screen.queryByTestId("peek-hide")).toBeNull();expect(screen.queryByText(/Rovara can't tell yet which item this link refers to/u)).toBeNull();
  expect(f.writes()[0]!.body).toEqual({ ...SENT, ids: [PLAN_KEY], mode: "dismiss" });f.close();
 });
});

describe("the Hidden tab", () => {
 const until = new Date(2026, 10, 17, 9, 0).toISOString();
 it("counts what is hidden and lists each with how: Snoozed until..., Dismissed, and Still blocking spend when the item says so; hidden rows are out of Needs you", async () => {
  const f = mount({ hidden: [{ id: PLAN_KEY, mode: "snooze", until }, { id: MERGE_KEY, mode: "dismiss", stillBlocking: true }] });
  const tab = await screen.findByRole("button", { name: "Hidden · 2" });
  expect(screen.getByRole("button", { name: "Needs you · 0" })).toBeTruthy();expect(rowOf(PLAN.title)).toBeNull();
  fireEvent.click(tab);
  const rows = await screen.findAllByTestId("hidden-row");
  expect(rows.map(row => row.textContent)).toEqual([expect.stringContaining("Snoozed until Tomorrow 9:00 AM"), expect.stringContaining("Dismissed")]);
  expect(within(rows[1]!).getByTestId("still-blocking").textContent).toBe("Still blocking spend");expect(within(rows[0]!).queryByTestId("still-blocking")).toBeNull();
  expect(within(rows[0]!).getByRole("button", { name: `Restore: ${PLAN.title}` })).toBeTruthy();f.close();
 });

 it("Restore brings the row back to Needs you at once and asks Code to unhide it", async () => {
  const f = mount({ hidden: [{ id: PLAN_KEY, mode: "snooze", until }] });
  fireEvent.click(await screen.findByRole("button", { name: "Hidden · 1" }));
  fireEvent.click(await screen.findByRole("button", { name: `Restore: ${PLAN.title}` }));
  await waitFor(() => expect(screen.queryAllByTestId("hidden-row")).toHaveLength(0));
  expect(screen.getByRole("button", { name: "Hidden · 0" })).toBeTruthy();expect(screen.getByRole("button", { name: "Needs you · 2" })).toBeTruthy();expect(homeBadge().getAttribute("aria-label")).toBe("Home, 2 waiting");
  await waitFor(() => expect(f.writes()).toEqual([expect.objectContaining({ path: "/v1/app/inbox/unhide", body: { ...SENT, ids: [PLAN_KEY] } })]));
  fireEvent.click(screen.getByRole("button", { name: /^Needs you/ }));expect(await dismissButton(PLAN.title)).toBeTruthy();f.close();
 });

 it("keeps the item hidden, and says so, when Restore is refused", async () => {
  const f = mount({ hidden: [{ id: PLAN_KEY, mode: "dismiss" }], unhide: () => ERROR(403, "FORBIDDEN", "You can't change that.") });
  fireEvent.click(await screen.findByRole("button", { name: "Hidden · 1" }));
  fireEvent.click(await screen.findByRole("button", { name: `Restore: ${PLAN.title}` }));
  expect((await screen.findByTestId("hide-failure")).textContent).toContain("is still hidden");
  expect(screen.getAllByTestId("hidden-row")).toHaveLength(1);f.close();
 });

 it("does not hide a snooze that has ended", async () => {
  const f = mount({ hidden: [{ id: PLAN_KEY, mode: "snooze", until: new Date(2026, 10, 16, 9, 0).toISOString() }] });
  await screen.findByRole("button", { name: "Hidden · 0" });expect(rowOf(PLAN.title)).not.toBeNull();expect(screen.getByRole("button", { name: "Needs you · 2" })).toBeTruthy();f.close();
 });

 it("takes a hidden task's decision card off Home too", async () => {
  const card = CARDS.find(entry => entry.taskId === ID.plan)!;
  const f = mount({ cards: [card], path: "/app" });
  await waitFor(() => expect(within(screen.getByTestId("home")).queryByText(card.title)).not.toBeNull());f.close();
  const g = mount({ cards: [card], hidden: [{ id: PLAN_KEY, mode: "dismiss" }], path: "/app" });
  await waitFor(() => expect(screen.getByTestId("home-count-label").textContent).toContain("1 thing needs you"));
  expect(within(screen.getByTestId("home")).queryByText(card.title)).toBeNull();g.close();
 });

 it("takes a hidden task off Home too: its count, and its row", async () => {
  const f = mount({ hidden: [{ id: PLAN_KEY, mode: "dismiss" }], path: "/app" });
  await waitFor(() => expect(screen.getByTestId("home-count-label").textContent).toContain("1 thing needs you"));
  expect(within(screen.getByTestId("home")).queryByText(PLAN.title)).toBeNull();f.close();
 });
});

describe("a Code that cannot hide", () => {
 it("shows no Dismiss, no Snooze, no Hidden tab and no shortcut hint when the hidden list answers 501 NOT_ON_CODE_YET or 404", async () => {
  for (const status of [501, 404]) {
   const f = mount({ hiddenAnswer: () => ERROR(status, "NOT_ON_CODE_YET", "no") });
   expect(await screen.findByRole("button", { name: "Needs you · 2" })).toBeTruthy();
   await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/inbox?view=hidden")).toBe(true));
   await new Promise(done => setTimeout(done, 20));
   expect(screen.queryByRole("button", { name: /^(Dismiss|Snooze)$/ })).toBeNull();expect(screen.queryByRole("button", { name: /^Hidden/ })).toBeNull();expect(screen.queryByText("dismiss", { selector: "p *" })).toBeNull();
   expect(rowOf(PLAN.title)).not.toBeNull();f.close();
  }
 });
});

describe("the keyboard", () => {
 it("E dismisses the focused row and focus moves on to its neighbour; the hint names both keys", async () => {
  const f = mount();
  await waitFor(() => expect(document.body.textContent).toContain("E dismiss · S snooze"));
  const rows = await screen.findAllByRole("row"), row = rows.find(candidate => candidate.textContent?.includes(PLAN.title))!;
  row.focus();fireEvent.keyDown(row, { key: "e" });
  await waitFor(() => expect(rowOf(PLAN.title)).toBeNull());
  expect(f.writes()).toEqual([expect.objectContaining({ path: "/v1/app/inbox/hide", body: { ...SENT, ids: [PLAN_KEY], mode: "dismiss" } })]);
  await waitFor(() => expect(document.activeElement?.textContent).toContain(MERGE.title));f.close();
 });

 it("S opens the snooze menu of the focused row, and J, K and Enter still work", async () => {
  const f = mount();
  const rows = await screen.findAllByRole("row"), row = rows.find(candidate => candidate.textContent?.includes(PLAN.title))!;
  row.focus();fireEvent.keyDown(row, { key: "s" });
  const menu = await screen.findByRole("menu", { hidden: true });expect(await within(menu).findByRole("menuitem", { name: /^Tomorrow/u, hidden: true })).toBeTruthy();expect(f.writes()).toEqual([]);
  fireEvent.keyDown(menu, { key: "Escape" });await waitFor(() => expect(screen.queryByRole("menu", { hidden: true })).toBeNull());
  // A letter typed inside a control is the control's own.
  const button = await dismissButton(PLAN.title);button.focus();fireEvent.keyDown(button, { key: "e" });expect(f.writes()).toEqual([]);
  fireEvent.keyDown(row, { key: "j" });await waitFor(() => expect(f.router.state.location.search).toContain("item="));f.close();
 });
});
