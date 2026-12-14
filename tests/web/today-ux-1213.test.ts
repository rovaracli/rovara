// @vitest-environment jsdom
// The 12-13 Today design, steps C1 and C2: Today's shape (summary line, caps, Waiting on others, Finish setting up, the admin section, folds) and snooze, dismiss and Hidden. The Inbox page is deleted; what its tests proved about hiding
// (a refusal puts the row back in words, Undo and Restore bring it back, a spending-limit stop can't be hidden, a Code with no hiding turns the controls off, new activity brings a hidden row back) is proved here against Today's own rows.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { INBOX_HIDE_NOT_AVAILABLE_TEXT, INBOX_HIDDEN_FOR_YOU_WORDS } from "@agentx/contracts/web";
import { expectNoAxeViolations } from "./support/axe.js";
import { bannedWordsIn } from "./support/banned-words.js";
import { ERROR, NOTICE, checklist, NOW, adminNav, memberNav, doneRow, drawnRows, fakeTime, minutesAgo, mountToday, needsRow, phone, sessionOf, stoppedRow, taskId, update, waitingRow, workingRow } from "./support/today-ux-fixture.js";

afterEach(() => { cleanup();vi.useRealTimers();localStorage.clear(); });
const sectionTitles = () => [...document.querySelectorAll("h2")].map(heading => (heading.textContent ?? "").replace(/(Show|Hide)$/u, ""));
const rowsIn = (testId: string) => within(screen.getByTestId(testId)).queryAllByTestId("today-row");
const titlesIn = (testId: string) => rowsIn(testId).map(row => within(row).getAllByRole("link")[0]!.textContent);
const menuOf = (title: string) => screen.getByRole("button", { name: "More for: " + title });
const T = { a: taskId("a", 1), b: taskId("b", 1), c: taskId("c", 1), d: taskId("d", 1), e: taskId("e", 1), f: taskId("f", 1), g: taskId("g", 1) };

describe("C1: Today's shape", () => {
 it("reads top to bottom as act, chase, set up, admin, watch: summary line, Needs you, Waiting on others, Finish setting up, Projects that need an admin, then Working and Recently done folded", async () => {
  fakeTime();
  mountToday({ nav: adminNav(["orders-api"]), notices: [NOTICE("orders-api")], rows: [needsRow(T.a, "Add CSV export", 4), needsRow(T.b, "Fix date parsing", 30), stoppedRow(T.c, "Rate limit login"), waitingRow(T.d, "Rename billing page"), workingRow(T.e, "Add pagination"), doneRow(T.f, "Add a version endpoint")] });
  await screen.findByTestId("today-needs-you");
  await screen.findByTestId("project-notices");await screen.findByTestId("today-finish-setup");
  expect(sectionTitles()).toEqual(["Needs you 3", "Waiting on others 1", "Finish setting up 1", "Projects that need an admin 1", "Working 1", "Recently done 1"]);
  // The summary line is the map of the page: each part is a link to its section, and a part with none is left out.
  const summary = screen.getByTestId("today-summary");
  expect(summary.textContent).toBe("3 need you · 1 waiting on others · 1 project needs an admin");
  expect(within(summary).getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(["#today-needs-you", "#today-waiting", "#today-project-notices"]);
  fireEvent.click(within(summary).getByRole("link", { name: "1 waiting on others" }));
  expect(document.activeElement?.id).toBe("today-waiting");
  // Working and Recently done are folded to one line each; their rows are not drawn until asked for.
  expect(screen.queryByText("Add pagination")).toBeNull();expect(screen.queryByText("Add a version endpoint")).toBeNull();
  expect(bannedWordsIn(document.body.textContent ?? "")).toEqual([]);
 });

 it("says 'Nothing needs you.' when everything is zero, and draws no section that has nothing in it (no Waiting, no admin, no folds)", async () => {
  mountToday({ rows: [] });
  expect((await screen.findByTestId("today-summary")).textContent).toBe("Nothing needs you.");
  expect(sectionTitles()).toEqual(["Needs you 0"]);
  expect(screen.queryByTestId("today-waiting")).toBeNull();expect(screen.queryByTestId("today-working")).toBeNull();expect(screen.queryByTestId("today-done")).toBeNull();expect(screen.queryByTestId("today-hidden")).toBeNull();
 });

 it("Waiting on others: one line per task, who and what in Code's own sentence, oldest first, amber after two working days, and Remind only where Code offers it", async () => {
  fakeTime();
  const remind = { id: "task.remind-admins", label: "Remind the admins", allowed: true };
  const f = mountToday({ rows: [
   waitingRow(T.a, "Rate limit the API", 20),
   // Thursday 10 December: five days earlier is the Saturday, three working days.
   waitingRow(T.b, "Migrate the database", 60 * 24 * 5, { headline: "Waiting on a company admin because the plan is over the limit.", move: { who: "role", role: "a company admin" }, secondary: [remind], adminWait: { words: "Waiting on a company admin.", admins: ["Dana"], lastRemindedAt: minutesAgo(180) } }),
  ] });
  const section = await screen.findByTestId("today-waiting");
  const rows = within(section).getAllByTestId("waiting-row");
  expect(rows.map(row => row.querySelector("[data-testid='waiting-on']")!.textContent)).toEqual(["Waiting on a company admin because the plan is over the limit", "Waiting on Dana to approve the plan"]);
  expect(rows[0]!.textContent).toContain("Migrate the database");
  // Over two working days: amber, and the words say "waiting 3 days" (never colour alone). Under: plain.
  expect(rows[0]!.getAttribute("data-amber")).toBe("true");expect(within(rows[0]!).getByTestId("waiting-age").textContent).toBe("waiting 5 days");
  expect(rows[1]!.getAttribute("data-amber")).toBeNull();expect(within(rows[1]!).getByTestId("waiting-age").textContent).toBe("waiting 20 min");
  // Remind only where Code offers it, saying when the admins were last reminded.
  expect(within(rows[1]!).queryByTestId("waiting-remind")).toBeNull();
  expect(within(rows[0]!).getByTestId("waiting-reminded").textContent).toContain("Reminded 3h ago");
  fireEvent.click(within(rows[0]!).getByTestId("waiting-remind"));
  await waitFor(() => expect(f.writes().map(request => request.path)).toEqual(["/v1/app/sessions/" + sessionOf(T.b) + "/actions/task.remind-admins"]));
  // Waiting tasks are not in Working, and have no snooze or dismiss menu.
  expect(screen.queryByTestId("today-working")).toBeNull();expect(within(section).queryByRole("button", { name: /^More for/u })).toBeNull();
 });

 it("caps Needs you at 5, then 'Show N more' opens the rest in place up to 20 and moves focus to the first new row; past 20 the last line links to Tasks", async () => {
  const rows = Array.from({ length: 34 }, (_, n) => needsRow(taskId("n", n), "Task " + String(n), n + 1));
  mountToday({ rows });
  const section = await screen.findByTestId("today-needs-you");
  expect(within(section).getAllByTestId("today-row")).toHaveLength(5);
  expect(within(section).getByTestId("today-needs-you-count").textContent).toBe("34");
  expect(within(section).queryByTestId("today-see-all")).toBeNull();
  fireEvent.click(within(section).getByRole("button", { name: "Show 15 more" }));
  expect(within(section).getAllByTestId("today-row")).toHaveLength(20);
  expect(document.activeElement).toBe(within(within(section).getAllByTestId("today-row")[5]!).getAllByRole("link")[0]);
  const all = within(section).getByTestId("today-see-all");
  expect(all.textContent).toBe("See all 34 in Tasks");expect(all.getAttribute("href")).toBe("/app/live?filter=needs-someone");
 });

 it("on a phone Needs you shows 3 rows, then 'Show N more'", async () => {
  const undo = phone(true);
  mountToday({ rows: Array.from({ length: 8 }, (_, n) => needsRow(taskId("n", n), "Task " + String(n), n + 1)) });
  const section = await screen.findByTestId("today-needs-you");
  expect(within(section).getAllByTestId("today-row")).toHaveLength(3);
  expect(within(section).getByRole("button", { name: "Show 5 more" })).toBeTruthy();
  undo();
 });

 it("with 40 open tasks (an admin with five notices and three unfinished projects) Today draws at most 14 rows before any press, folds the rest and links to Tasks", async () => {
  fakeTime();
  const rows = [
   ...Array.from({ length: 12 }, (_, n) => needsRow(taskId("n", n), "Needs " + String(n), n + 1)), ...Array.from({ length: 8 }, (_, n) => waitingRow(taskId("w", n), "Waiting " + String(n), n + 30)),
   ...Array.from({ length: 12 }, (_, n) => workingRow(taskId("r", n), "Working " + String(n), n + 1)), ...Array.from({ length: 8 }, (_, n) => doneRow(taskId("d", n), "Done " + String(n), 60 * n + 10)),
  ];
  expect(rows).toHaveLength(40);
  mountToday({ nav: adminNav(["alpha", "beta", "gamma", "delta"]), rows, notices: ["p1", "p2", "p3", "p4", "p5"].map(name => NOTICE(name)) });
  await screen.findByTestId("project-notices");await screen.findByTestId("today-finish-setup");
  expect(screen.getAllByTestId("home-finish-setup")).toHaveLength(3);
  expect(screen.getAllByTestId("project-notice-row")).toHaveLength(3);
  expect(drawnRows()).toBeLessThanOrEqual(14);
  expect(drawnRows()).toBe(5 + 3 + 3 + 3);
  expect(screen.getByTestId("project-notices-more").textContent).toBe("Show 2 more");expect(screen.getByTestId("today-needs-you-more").textContent).toBe("Show 7 more");expect(screen.getByTestId("today-waiting-more").textContent).toBe("Show 5 more");
 });

 it("folds Working and Recently done to one line, and remembers per browser whether the person left one open", async () => {
  const rows = [workingRow(T.a, "Add pagination"), workingRow(T.b, "Add search"), doneRow(T.c, "Add a version endpoint")];
  const first = mountToday({ rows });
  const working = await screen.findByTestId("today-working");
  expect(working.textContent).toContain("Working 2");expect(screen.queryByText("Add pagination")).toBeNull();
  fireEvent.click(within(working).getByRole("button", { name: "Show Working" }));
  expect(screen.getByText("Add pagination")).toBeTruthy();
  first.close();
  mountToday({ rows, storage: { "rovara.today-working-open": "open" } });
  expect(await screen.findByText("Add pagination")).toBeTruthy();expect(screen.queryByText("Add a version endpoint")).toBeNull();
 });

 it("Finish setting up: one line per incomplete project with its next step, only for a person who can do the step, gone once complete, and 'Not now' hides one line for 7 days", async () => {
  fakeTime();
  const f = mountToday({ nav: adminNav(["orders-api", "billing"]), rows: [needsRow(T.a, "Add CSV export")], setup: project => (project === "billing" ? checklist(project, { firstTask: { state: "done", hasTask: true, canStart: false } }) : checklist(project)) });
  const lines = await screen.findAllByTestId("home-finish-setup");
  expect(lines).toHaveLength(1);
  expect(lines[0]!.textContent).toContain("orders-api · 1 of 3 steps done · Next: start your first task");
  expect(within(lines[0]!).getByRole("link", { name: "Continue setup: orders-api" }).getAttribute("href")).toBe("/app/projects/orders-api");
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await user.click(screen.getByRole("button", { name: "More for: orders-api" }));
  await user.click(await screen.findByRole("menuitem", { name: "Not now", hidden: true }));
  await waitFor(() => expect(screen.queryByTestId("today-finish-setup")).toBeNull());
  const until = (JSON.parse(f.storage.get("rovara.finish-setup-not-now")!) as Record<string, number>)["orders-api"]!;
  expect(Math.abs(until - (NOW + 7 * 864e5))).toBeLessThan(5_000);
 });

 it("a member who cannot change setup sees no Finish setting up line and never reads the checklists", async () => {
  const f = mountToday({ nav: { ...adminNav(["orders-api"]), me: { developerId: "a".repeat(64), name: "Priya", orgRole: "member" } }, rows: [needsRow(T.a, "Add CSV export")] });
  await screen.findByTestId("today-needs-you");
  expect(screen.queryByTestId("today-finish-setup")).toBeNull();expect(f.calls("/v1/app/projects")).toHaveLength(0);
 });

 it("a brand-new person with no tasks sees 'Start here' above an empty Needs you", async () => {
  mountToday({ nav: adminNav(["orders-api"]), rows: [] });
  await screen.findByTestId("today-finish-setup");
  expect(sectionTitles().slice(0, 2)).toEqual(["Start here 1", "Needs you 0"]);
  expect(screen.getByTestId("today-needs-you-empty").textContent).toBe("Nothing needs you. When a task needs a decision or an answer, it shows here.");
 });

 it("a person with no project keeps the empty state: Pick repos for an admin, 'Ask your company's admins' for anyone else", async () => {
  const first = mountToday({ nav: adminNav([]), rows: [] });
  expect((await screen.findByRole("link", { name: "Pick repos" })).getAttribute("href")).toBe("/app/onboard?step=repositories");
  first.close();
  mountToday({ nav: memberNav([]), rows: [] });
  expect(await screen.findByText("Ask your company's admins to add you to a project.")).toBeTruthy();
 });

 it("a member never sees the admin section, its heading or an empty state for it, and never asks for the notices", async () => {
  const f = mountToday({ rows: [needsRow(T.a, "Add CSV export")], notices: [NOTICE("payments")] });
  await screen.findByTestId("today-needs-you");
  expect(screen.queryByTestId("project-notices")).toBeNull();expect(screen.queryByTestId("today-admin")).toBeNull();expect(f.calls("/v1/app/inbox/project-notices")).toHaveLength(0);
 });

 it("has no accessibility violations with every section drawn", async () => {
  fakeTime();
  const remind = { id: "task.remind-admins", label: "Remind the admins", allowed: true };
  const rows = [needsRow(T.a, "Add CSV export", 4), stoppedRow(T.c, "Rate limit login"), waitingRow(T.d, "Rename billing page", 60 * 24 * 4, { secondary: [remind] }), workingRow(T.e, "Add pagination"), doneRow(T.f, "Add a version endpoint")];
  const f = mountToday({ nav: adminNav(["orders-api"]), notices: [NOTICE("orders-api")], rows, inbox: [update(T.a, "needs_you", "Add CSV export", 4), update(T.f, "done", "Add a version endpoint", 300)], hidden: [{ id: update(T.g, "done", "x").id, mode: "dismiss" }] });
  await screen.findByTestId("project-notices");await screen.findByTestId("today-finish-setup");await screen.findByTestId("waiting-row");
  fireEvent.click(screen.getByRole("button", { name: "Show Working" }));fireEvent.click(screen.getByRole("button", { name: "Show Recently done" }));
  await expectNoAxeViolations(document.body);
  f.close();
 });
});

describe("C2: snooze, dismiss and Hidden", () => {
 const world = () => ({
  rows: [needsRow(T.a, "Approve the plan", 4), stoppedRow(T.b, "Fix the conflict", 30), stoppedRow(T.c, "Spending limit reached", 50), needsRow(T.d, "No update here", 70)],
  inbox: [update(T.a, "needs_you", "Approve the plan", 4), update(T.b, "failed", "Fix the conflict", 30), update(T.c, "paused", "Spending limit reached", 50)],
 });
 const open = async (title: string) => { const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });await user.click(menuOf(title));return user; };

 it("offers what Code allows on each row: Snooze alone on a decision, Snooze and Dismiss on a stop, neither on a spending-limit stop (and says so), and 'not available' where Code has no update", async () => {
  fakeTime();
  mountToday(world());
  await screen.findByTestId("today-needs-you");await waitFor(() => { expect(menuOf("Approve the plan")).toBeTruthy(); });
  await waitFor(() => { expect(screen.queryByText(/Checking/u)).toBeNull(); });
  const items = async (title: string) => { const user = await open(title);const menu = await screen.findByRole("menu", { hidden: true });const names = within(menu).queryAllByRole("menuitem", { hidden: true }).map(item => item.textContent);const labels = [...menu.querySelectorAll("[data-menu-label], .mantine-Menu-label")].map(label => label.textContent);await user.keyboard("{Escape}");return { names, labels }; };
  const decision = await items("Approve the plan");
  expect(decision.labels).toContain("Snooze until");expect(decision.names).toEqual([expect.stringMatching(/^Later today/u), expect.stringMatching(/^Tomorrow/u), expect.stringMatching(/^Next week/u), "Copy link"]);
  const stop = await items("Fix the conflict");
  expect(stop.names.slice(0, 3).map(name => name?.replace(/(Mon|\d).*$/u, "").trim())).toEqual(["Later today", "Tomorrow", "Next week"]);expect(stop.names.slice(3)).toEqual(["Dismiss", "Copy link"]);
  const limit = await items("Spending limit reached");
  expect(limit.labels).toEqual(["A spending-limit stop can't be hidden."]);expect(limit.names).toEqual(["Copy link"]);
  const none = await items("No update here");
  expect(none.labels).toEqual(["Not available right now."]);
 });

 it("Snooze: the row leaves Needs you at once, Code's own id goes with the time, the count drops, and a toast says it with Undo (the first time it adds the 'hidden for you only' words)", async () => {
  fakeTime();
  const f = mountToday(world());
  await screen.findByTestId("today-needs-you");
  await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  const user = await open("Approve the plan");
  await user.click(await screen.findByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  await waitFor(() => expect(titlesIn("today-needs-you")).not.toContain("Approve the plan"));
  const body = f.writes()[0]!.body as Record<string, unknown>;
  expect(f.writes()[0]!.path).toBe("/v1/app/inbox/hide");
  expect(body).toMatchObject({ ids: [update(T.a, "needs_you", "x", 4).id.replace(/\d+$/u, String(NOW - 4 * 60_000))], mode: "snooze" });
  expect(new Date(body["until"] as string).getHours()).toBe(9);
  expect(screen.getByTestId("today-needs-you-count").textContent).toBe("3");
  const toast = await screen.findByRole("complementary", { name: "Notification" });
  expect(toast.textContent).toContain("Snoozed until Tomorrow 9:00 AM");expect(toast.textContent).toContain(INBOX_HIDDEN_FOR_YOU_WORDS);
  expect(within(toast).getByRole("button", { name: "Undo" })).toBeTruthy();
  // Focus moves to the next row, never left on a row that is gone.
  expect(document.activeElement?.closest("[data-testid='today-row']")).not.toBeNull();
 });

 it("Undo brings the row back and asks Code to unhide that id", async () => {
  fakeTime();
  const f = mountToday(world());
  await screen.findByTestId("today-needs-you");await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  const user = await open("Fix the conflict");
  await user.click(await screen.findByRole("menuitem", { name: "Dismiss", hidden: true }));
  await waitFor(() => expect(titlesIn("today-needs-you")).not.toContain("Fix the conflict"));
  expect(f.writes()[0]!.body).toMatchObject({ mode: "dismiss" });expect("until" in (f.writes()[0]!.body as object)).toBe(false);
  await user.click(await screen.findByRole("button", { name: "Undo" }));
  await waitFor(() => expect(titlesIn("today-needs-you")).toContain("Fix the conflict"));
  expect(f.writes().map(request => request.path)).toEqual(["/v1/app/inbox/hide", "/v1/app/inbox/unhide"]);
 });

 it("when Code refuses a hide the row comes back and one sentence says why", async () => {
  fakeTime();
  const f = mountToday({ ...world(), hide: () => ERROR(403, "FORBIDDEN", "You can't hide this one.") });
  await screen.findByTestId("today-needs-you");await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  const user = await open("Approve the plan");
  await user.click(await screen.findByRole("menuitem", { name: /^Tomorrow/u, hidden: true }));
  expect((await screen.findByTestId("today-hide-failure")).textContent).toContain("is back in your list");
  expect(titlesIn("today-needs-you")).toContain("Approve the plan");
 });

 it("Hidden at the foot says how each item is hidden and Restore brings it back; a snoozed item that still waits says so", async () => {
  fakeTime();
  const snoozed = update(T.a, "needs_you", "Approve the plan", 4), dismissed = update(T.f, "done", "Add a version endpoint", 300);
  const until = new Date(NOW + 20 * 36e5).toISOString();
  const f = mountToday({ rows: [needsRow(T.a, "Approve the plan", 4), doneRow(T.f, "Add a version endpoint")], inbox: [snoozed, dismissed], hidden: [{ id: snoozed.id, mode: "snooze", until }, { id: dismissed.id, mode: "dismiss" }] });
  const fold = await screen.findByTestId("today-hidden");
  expect(within(fold).getByTestId("today-hidden-summary").textContent).toBe("1 snoozed · 1 dismissed");
  // Both are out of their lists.
  expect(titlesIn("today-needs-you")).toEqual([]);expect(screen.queryByTestId("today-done")).toBeNull();
  fireEvent.click(within(fold).getByRole("button", { name: "Show" }));
  const rows = within(fold).getAllByTestId("hidden-row");
  expect(rows[0]!.textContent).toContain("Snoozed until Tomorrow");expect(rows[0]!.textContent).toContain("still needs you");
  expect(rows[1]!.textContent).toContain("Dismissed");expect(rows[1]!.textContent).not.toContain("still needs you");
  fireEvent.click(within(rows[0]!).getByRole("button", { name: "Restore: Approve the plan" }));
  await waitFor(() => expect(titlesIn("today-needs-you")).toEqual(["Approve the plan"]));
  expect(f.writes()[0]).toMatchObject({ path: "/v1/app/inbox/unhide", body: { ids: [snoozed.id] } });
  expect(within(screen.getByTestId("today-hidden")).getByTestId("today-hidden-summary").textContent).toBe("1 dismissed");
 });

 it("a hidden row comes back by itself when Code stops listing it as hidden (the snooze time arrives, or anything new happens on the task)", async () => {
  fakeTime();
  const item = update(T.a, "needs_you", "Approve the plan", 4);
  const f = mountToday({ rows: [needsRow(T.a, "Approve the plan", 4)], inbox: [item], hidden: [{ id: item.id, mode: "snooze", until: new Date(NOW + 3 * 36e5).toISOString() }] });
  await screen.findByTestId("today-hidden");expect(titlesIn("today-needs-you")).toEqual([]);
  // Anything new on the task: Code's hide holds only for the exact item, so its hidden list no longer has it.
  f.hidden.length = 0;
  await act(async () => { await vi.advanceTimersByTimeAsync(31_000); });
  await waitFor(() => expect(titlesIn("today-needs-you")).toEqual(["Approve the plan"]));
  expect(screen.queryByTestId("today-hidden")).toBeNull();
 });

 it("a snooze that has ended no longer hides its row, and the row says 'Back from snooze'", async () => {
  fakeTime();
  const item = update(T.a, "needs_you", "Approve the plan", 4), until = new Date(NOW + 60_000).toISOString();
  const f = mountToday({ rows: [needsRow(T.a, "Approve the plan", 4)], inbox: [item], hidden: [{ id: item.id, mode: "snooze", until }], storage: { "rovara.today-snoozed": JSON.stringify({ [sessionOf(T.a)]: until }) } });
  await screen.findByTestId("today-hidden");
  // Code reads the time itself; the page looks at the clock too, so the row returns even before the next read.
  f.hidden.length = 0;
  await act(async () => { await vi.advanceTimersByTimeAsync(61_000); });
  await waitFor(() => expect(titlesIn("today-needs-you")).toEqual(["Approve the plan"]));
  expect(within(rowsIn("today-needs-you")[0]!).getByTestId("today-back-from-snooze").textContent).toBe("Back from snooze");
 });

 it("a Code with no hiding turns the controls off and draws no Hidden fold; a Code with no inbox says it is not available right now", async () => {
  fakeTime();
  const f = mountToday({ ...world(), hiddenList: "off" });
  await screen.findByTestId("today-needs-you");await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  await open("Approve the plan");
  expect(await screen.findByText(INBOX_HIDE_NOT_AVAILABLE_TEXT)).toBeTruthy();expect(screen.queryByRole("menuitem", { name: /^Tomorrow/u, hidden: true })).toBeNull();expect(screen.queryByTestId("today-hidden")).toBeNull();
  f.close();
  mountToday({ rows: world().rows, inbox: "off" });
  await screen.findByTestId("today-needs-you");
  await waitFor(() => { expect(screen.getAllByRole("button", { name: /^More for/u })).toHaveLength(4); });
  await open("Approve the plan");
  expect(await screen.findByText(INBOX_HIDE_NOT_AVAILABLE_TEXT)).toBeTruthy();
 });

 it("Recently done rows offer Snooze and Dismiss and leave their list when hidden", async () => {
  fakeTime();
  const f = mountToday({ rows: [doneRow(T.f, "Add a version endpoint")], inbox: [update(T.f, "done", "Add a version endpoint", 300)] });
  await screen.findByTestId("today-done");await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  fireEvent.click(screen.getByRole("button", { name: "Show Recently done" }));
  const user = await open("Add a version endpoint");
  expect(await screen.findByRole("menuitem", { name: "Dismiss", hidden: true })).toBeTruthy();
  await user.click(screen.getByRole("menuitem", { name: "Dismiss", hidden: true }));
  await waitFor(() => expect(screen.queryByTestId("today-done")).toBeNull());
  expect(screen.getByTestId("today-hidden-summary").textContent).toBe("1 dismissed");
 });

 // Beta 12-14: every Recently done row said "Not available right now." because the update Code keeps about a finished task sat past the 50 newest updates, the only page Today read.
 it("a finished task whose update is not on the first page still offers Dismiss: Today looks one page further back, only for rows it could not pair, and never asks again for a paired list", async () => {
  fakeTime();
  const needs = [needsRow(T.a, "Approve the plan", 4), needsRow(T.b, "Fix the conflict", 8)];
  const f = mountToday({ rows: [...needs, doneRow(T.f, "Add a version endpoint")], inboxPageSize: 2,
   inbox: [update(T.a, "needs_you", "Approve the plan", 4), update(T.b, "needs_you", "Fix the conflict", 8), update(T.f, "done", "Add a version endpoint", 300)] });
  await screen.findByTestId("today-done");await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  await waitFor(() => { expect(f.calls("/v1/app/inbox?limit=50&cursor=c2")).toHaveLength(1); });
  fireEvent.click(screen.getByRole("button", { name: "Show Recently done" }));
  await waitFor(() => { expect(screen.queryByText(/Checking/u)).toBeNull(); });
  const user = await open("Add a version endpoint");
  expect(await screen.findByRole("menuitem", { name: "Dismiss", hidden: true })).toBeTruthy();
  expect(screen.queryByText("Not available right now.")).toBeNull();
  await user.click(screen.getByRole("menuitem", { name: "Dismiss", hidden: true }));
  await waitFor(() => expect(screen.queryByTestId("today-done")).toBeNull());
  expect(f.writes().map(request => request.path)).toContain("/v1/app/inbox/hide");
 });

 it("reads no further page when every row has its update on the first", async () => {
  fakeTime();
  const f = mountToday({ rows: [needsRow(T.a, "Approve the plan", 4), doneRow(T.f, "Add a version endpoint")], inboxPageSize: 2,
   inbox: [update(T.a, "needs_you", "Approve the plan", 4), update(T.f, "done", "Add a version endpoint", 300), update(T.g, "done", "An older one", 900)] });
  await screen.findByTestId("today-done");await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  await new Promise(resolve => setTimeout(resolve, 50));
  expect(f.calls("/v1/app/inbox?limit=50&cursor")).toHaveLength(0);
 });

 it("on a phone the row menu opens as a sheet with large rows", async () => {
  fakeTime();
  const undo = phone(true);
  const f = mountToday(world());
  await screen.findByTestId("today-needs-you");await waitFor(() => { expect(f.calls("/v1/app/inbox?view=hidden")).toHaveLength(1); });
  fireEvent.click(menuOf("Approve the plan"));
  const sheet = await screen.findByRole("dialog");
  expect(within(sheet).getByRole("button", { name: /^Tomorrow/u })).toBeTruthy();expect(within(sheet).getByRole("button", { name: "Copy link" })).toBeTruthy();
  undo();
 });
});
