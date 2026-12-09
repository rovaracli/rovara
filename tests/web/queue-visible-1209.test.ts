// @vitest-environment jsdom
// A queued task is visible everywhere and says why it waits and what to do (Code's queue block: `{ position, reason, words, holders }`). Cloud reads the block on the list row (server), shows the row under
// "Waiting to start" with its place and reason (not by STARTING or the status line alone), and its page and card show the reason and the tasks that hold the places as links. An older Code that sends no block
// keeps the old behaviour; both are tested.
import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { workTask } from "../../packages/cloud-server/src/work-reads.js";
import { DeveloperTaskViewReaderSchema, DeveloperTaskViewSchema } from "@agentx/contracts/web";
import { readTask, waitsInLine, workRow } from "../../packages/ui/src/api/work.js";
import { readTask as readTaskLite, waitsInLine as waitsInLineLite, workRow as workRowLite } from "../../packages/ui/src/api/work-read.js";
import { QuietCard } from "../../packages/ui/src/screens/work/TaskPane.js";
import { QuietCard as PeekCard } from "../../packages/ui/src/screens/work/work-read-cards.js";
import { QueueHolders, QueuedTaskNotice } from "../../packages/ui/src/screens/session/QueuedTask.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { TaskSlotsProvider } from "../../packages/ui/src/screens/session/task-slots.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { task } from "./support/work-fixture.js";
import { taskFixture } from "./support/session-fixture.js";

const now = new Date("2026-12-09T12:00:00.000Z");
const ID = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455";
const HOLD_A = "ses_aaaaaaaaaaaaaaaaaaaa", HOLD_B = "ses_bbbbbbbbbbbbbbbbbbbb";
const ALL = "Queued (2nd in line). Your 20 open tasks are all waiting on you. Approve, merge or close one and this starts.";
const RUNNING = "Queued (2nd in line). Starts when one of your 20 running tasks finishes.";
const FULL = "Queued (2nd in line). Your company has reached its limit of 50 open tasks; an admin can raise it in Settings.";
const HOLDERS = [
  { taskId: "11111111-1111-4111-8111-111111111111", sessionId: HOLD_A, title: "Fix duplicate refunds", needsPerson: true },
  { taskId: "22222222-2222-4222-8222-222222222222", sessionId: HOLD_B, title: "Add a retry", needsPerson: false },
];
const block = (patch: Record<string, unknown> = {}) => ({ position: 2, reason: "all_need_you", words: ALL, holders: HOLDERS, ...patch });
const row = (patch: Record<string, unknown> = {}) => ({ taskId: ID, title: "Waits", project: "payments", status: "STARTING", ...patch });
const inPage = (...children: unknown[]) => renderUi(h(AppHostProvider, { host: fakeHost(async () => ({ status: 200, body: {} })).host, children: h(MemoryRouter, { initialEntries: ["/here"] }, h(MantineDesktopArea, null, h(TaskSlotsProvider, null, ...(children as [])))) }));

describe("the server reads the queue block on a list row", () => {
  it("says Code's words as sent, with the reason and the holders", () => {
    const read = workTask(row({ queue: block() }))!;
    expect(read["queueLine"]).toBe(ALL);
    expect(read["queuePosition"]).toBe(2);
    expect(read["queueReason"]).toBe("all_need_you");
    expect(read["queueHolders"]).toEqual(HOLDERS);
  });

  it("reads each reason Code names, and passes on one it adds later by its shape only", () => {
    for (const [reason, words] of [["some_running", RUNNING], ["company_full", FULL], ["waiting", "Queued (2nd in line). Starts when a place frees up."]] as const) {
      const read = workTask(row({ queue: block({ reason, words, holders: [] }) }))!;
      expect(read["queueReason"]).toBe(reason);
      expect(read["queueLine"]).toBe(words);
      expect(read).not.toHaveProperty("queueHolders");
    }
    expect(workTask(row({ queue: block({ reason: "new_cause" }) }))!["queueReason"]).toBe("new_cause");
    expect(workTask(row({ queue: block({ reason: "Bad Reason!" }) }))).not.toHaveProperty("queueReason");
  });

  it("reads a task that waits for a place whatever its status, with no help from the status line or STARTING", () => {
    const resumed = workTask(row({ status: "RUNNING", workflow: { stage: "IMPLEMENT", state: "RUNNING", revision: 3, path: "STANDARD" }, queue: block({ words: RUNNING, reason: "some_running" }) }))!;
    expect(resumed["queueLine"]).toBe(RUNNING);
    expect(resumed["queuePosition"]).toBe(2);
  });

  it("keeps only whole holders, a link only to a session id of Code's shape, and at most 20", () => {
    const read = workTask(row({ queue: block({ holders: [
      { taskId: "t1", sessionId: "not-a-session", title: "No link", needsPerson: true },
      { taskId: "t2", title: "No session", needsPerson: false },
      { taskId: "t3", sessionId: HOLD_A, needsPerson: true },
      { taskId: "t4", sessionId: HOLD_A, title: "No flag" },
      "text",
      ...Array.from({ length: 30 }, (_, i) => ({ taskId: "more" + String(i), sessionId: HOLD_B, title: "Task " + String(i), needsPerson: true })),
    ] }) }))!;
    const holders = read["queueHolders"] as Array<{ taskId: string; sessionId?: string; title: string }>;
    expect(holders[0]).toEqual({ taskId: "t1", title: "No link", needsPerson: true });
    expect(holders[1]).toEqual({ taskId: "t2", title: "No session", needsPerson: false });
    expect(holders.length).toBeLessThanOrEqual(20);
    expect(holders.some(holder => holder.taskId === "t3" || holder.taskId === "t4")).toBe(false);
  });

  it("makes the place-in-line line when the block has no words, and drops unsafe words", () => {
    expect(workTask(row({ queue: { position: 3, holders: [] } }))!["queueLine"]).toBe("Queued: starts when one of your tasks finishes (3rd in line)");
    expect(workTask(row({ queue: block({ words: "a‮b" }) }))!["queueLine"]).toBe("ab");
  });

  it("reads a task read's shape too: `queue` as released Codes send it, the cause and the holders as top-level fields", () => {
    const read = workTask(row({ queue: { position: 2, words: ALL, aheadOf: ["Add a retry"], holding: HOLDERS.map((holder) => ({ taskId: holder.taskId, title: holder.title, needsPerson: holder.needsPerson })) }, queueReason: "all_need_you", queueHolders: HOLDERS }))!;
    expect(read["queueLine"]).toBe(ALL);
    expect(read["queuePosition"]).toBe(2);
    expect(read["queueReason"]).toBe("all_need_you");
    expect(read["queueHolders"]).toEqual(HOLDERS);
    // A Code that sends only its older `queue.holding` still names the holders, without a link.
    const older = workTask(row({ queue: { position: 2, words: "Waiting for a free run slot (2nd in line). Starts automatically.", aheadOf: [], holding: [{ taskId: "t1", title: "Fix duplicate refunds", needsPerson: true }] } }))!;
    expect(older["queueHolders"]).toEqual([{ taskId: "t1", title: "Fix duplicate refunds", needsPerson: true }]);
    expect(older).not.toHaveProperty("queueReason");
  });

  it("keeps the old behaviour when an older Code sends no block: the status line reads as it did, and nothing new appears", () => {
    const old = workTask(row({ statusView: { state: "queued", reason: "starts when one of your tasks finishes (2nd in line)" } }))!;
    expect(old["queueLine"]).toBe("Queued: starts when one of your tasks finishes (2nd in line)");
    expect(old).not.toHaveProperty("queuePosition");
    expect(old).not.toHaveProperty("queueReason");
    expect(old).not.toHaveProperty("queueHolders");
    const plain = workTask(row())!;
    expect(plain).not.toHaveProperty("queueLine");
    expect(plain).not.toHaveProperty("queueReason");
  });

  it("is in Cloud's task read contract: `queue` keeps the shape older Codes send, and the cause and the holders are fields of their own", () => {
    const queue = { position: 2, words: ALL, aheadOf: [], holding: [{ taskId: "t1", title: "Fix duplicate refunds", needsPerson: true }] };
    const parsed = DeveloperTaskViewSchema.parse({ ...taskFixture({ status: "STARTING", workflow: undefined }), queue, queueReason: "all_need_you", queueHolders: HOLDERS });
    expect(parsed.queue).toEqual(queue);
    expect(parsed.queueReason).toBe("all_need_you");
    expect(parsed.queueHolders?.[0]?.sessionId).toBe(HOLD_A);
    // The strict `queue` is as it was: a field it does not know is refused, so the new data is never put in it.
    expect(DeveloperTaskViewSchema.safeParse({ ...taskFixture({ status: "STARTING", workflow: undefined }), queue: { ...queue, reason: "all_need_you" } }).success).toBe(false);
    // The task page's readers (the forward reader) take it, and a cause Code adds later.
    const answer = { ...taskFixture({ status: "STARTING", workflow: undefined }), queue, queueReason: "new_cause", queueHolders: HOLDERS };
    expect(DeveloperTaskViewReaderSchema.safeParse(answer).success).toBe(true);
    expect(DeveloperTaskViewReaderSchema.parse(answer).queueHolders).toEqual(HOLDERS);
  });
});

describe.each([["work.ts", readTask, waitsInLine, workRow], ["work-read.ts", readTaskLite, waitsInLineLite, workRowLite]] as const)("the app reads the block (%s)", (_name, read, waits, rowOf) => {
  const served = (patch: Record<string, unknown> = {}) => ({ ...task(ID, "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, ...(workTask(row({ queue: block(), ...patch })) ?? {}) });

  it("takes the place, reason and holders from the served row, and from the task read's own block", () => {
    const fromRow = read(served())!;
    expect(fromRow.queuePosition).toBe(2);
    expect(fromRow.queueReason).toBe("all_need_you");
    expect(fromRow.queueHolders).toEqual(HOLDERS);
    const fromTask = read({ ...task(ID, "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queue: { position: 2, words: ALL, aheadOf: [] }, queueReason: "company_full", queueHolders: HOLDERS })!;
    expect(fromTask.queueReason).toBe("company_full");
    expect(fromTask.queueHolders).toEqual(HOLDERS);
    // An older Code's task read names the holders in `queue.holding`, with no cause and no session.
    const older = read({ ...task(ID, "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queue: { position: 2, aheadOf: [], holding: [{ taskId: "t1", title: "Fix duplicate refunds", needsPerson: true }] } })!;
    expect(older.queueReason).toBeUndefined();
    expect(older.queueHolders).toEqual([{ taskId: "t1", title: "Fix duplicate refunds", needsPerson: true }]);
    expect(fromTask.queueLine).toBe(ALL);
  });

  it("is waiting to start by the block alone, and the row says its place and reason", () => {
    const running = { stage: "IMPLEMENT", state: "RUNNING", revision: 3, path: "STANDARD" };
    const waiting = read(served({ status: "RUNNING", workflow: running }))!;
    expect(waits(waiting)).toBe(true);
    const line = rowOf(waiting, undefined, now);
    expect(line.line).toBe(ALL);
    expect(line.group).toBe("run");
    // Even when the workflow says WAITING (a resumed run that waits for a place), the row is a queued row, not "Waiting".
    const paused = rowOf({ ...waiting, status: "RUNNING", workflow: { stage: "IMPLEMENT", state: "WAITING", revision: 3, path: "STANDARD" } }, undefined, now);
    expect(paused.line).toBe(ALL);
    expect(paused.group).toBe("run");
  });

  it("keeps the old rule for an older Code: only a STARTING task with a queue line waits, and a bare STARTING task is not in line", () => {
    const old = read({ ...task(ID, "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queueLine: "Queued: starts when one of your tasks finishes (2nd in line)" })!;
    expect(old.queuePosition).toBeUndefined();
    expect(old.queueReason).toBeUndefined();
    expect(waits(old)).toBe(true);
    expect(waits({ ...old, status: "RUNNING" })).toBe(false);
    const bare = read({ ...task(ID, "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined })!;
    expect(waits(bare)).toBe(false);
    expect(rowOf(bare, undefined, now).line).not.toMatch(/in line|Queued/u);
  });
});

describe("the card and the page", () => {
  const waiting = () => readTask({ ...task(ID, "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, ...workTask(row({ queue: block() }))! })!;

  it.each([["the task pane", QuietCard], ["the peek", PeekCard]] as const)("the Work card (%s) says the place and reason and links the tasks that wait on the person", (_name, Card) => {
    const view = inPage(h(Card, { row: workRow(waiting(), undefined, now), decisionsError: undefined }));
    expect(screen.getByTestId("decision-quiet").textContent).toContain(ALL);
    const holders = within(screen.getByTestId("queued-holders"));
    expect(holders.getByText("Fix duplicate refunds")).toBeTruthy();
    // A task that does not wait on the person is not listed.
    expect(holders.queryByText("Add a retry")).toBeNull();
    expect(holders.getByTestId("queued-holder-open").getAttribute("href")).toBe("/app/sessions/" + HOLD_A);
    view.unmount();
  });

  it.each([["the task pane", QuietCard, "Nothing needed from you."], ["the peek", PeekCard, "Rovara starts it by itself when one of your tasks finishes."]] as const)("an older Code's row keeps the old card (%s): its own line, no holders", (_name, Card, old) => {
    const line = "Queued: starts when one of your tasks finishes (2nd in line)";
    const row = readTask({ ...task(ID, "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queueLine: line })!;
    const view = inPage(h(Card, { row: workRow(row, undefined, now), decisionsError: undefined }));
    expect(screen.getByTestId("decision-quiet").textContent).toContain(old);
    expect(screen.queryByTestId("queued-holders")).toBeNull();
    view.unmount();
  });

  it.each([["the task pane", QuietCard], ["the peek", PeekCard]] as const)("the Work card (%s) never lists holders to someone who is only involved in the task", (_name, Card) => {
    const row = { ...workRow(waiting(), undefined, now), group: "involved" as const };
    const view = inPage(h(Card, { row, decisionsError: undefined }));
    expect(screen.queryByTestId("queued-holders")).toBeNull();
    view.unmount();
    const bare = inPage(h(QueueHolders, { holders: HOLDERS, mine: false }));
    expect(screen.queryByTestId("queued-holders")).toBeNull();
    bare.unmount();
  });

  it("the task page shows Code's words, the holders as links, and points an admin to Settings when the company limit is why", () => {
    const view = inPage(h(QueuedTaskNotice, { sessionId: "ses_cccccccccccccccccccc", position: 2, words: FULL, reason: "company_full", holders: HOLDERS, aheadOf: [], canCancel: false, mine: true }));
    expect(screen.getByTestId("task-queued-line").textContent).toBe(FULL);
    expect(screen.getByTestId("queued-holder-open").getAttribute("href")).toBe("/app/sessions/" + HOLD_A);
    expect(screen.getByTestId("queued-company-settings").getAttribute("href")).toBe("/app/admin/settings");
    view.unmount();
  });

  it("does not point to Settings for another reason, and shows no holders to someone who does not own the task", () => {
    const own = inPage(h(QueuedTaskNotice, { sessionId: "ses_cccccccccccccccccccc", position: 2, words: ALL, reason: "all_need_you", holders: HOLDERS, aheadOf: [], canCancel: false, mine: true }));
    expect(screen.queryByTestId("queued-company-settings")).toBeNull();
    own.unmount();
    const other = inPage(h(QueuedTaskNotice, { sessionId: "ses_cccccccccccccccccccc", position: 2, words: ALL, reason: "all_need_you", holders: HOLDERS, aheadOf: [], canCancel: false, mine: false }));
    expect(screen.queryByTestId("queued-holders")).toBeNull();
    other.unmount();
  });

  it("lists at most five holders and says how many more, and never links a session id of another shape", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ taskId: "t" + String(i), sessionId: i === 0 ? "../evil" : "ses_" + String(i).repeat(20), title: "Task " + String(i), needsPerson: true }));
    const view = inPage(h(QueuedTaskNotice, { sessionId: "ses_cccccccccccccccccccc", position: 1, holders: many, aheadOf: [], canCancel: false, mine: true }));
    expect(within(screen.getByTestId("queued-holders")).getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByTestId("queued-holders").textContent).toContain("and 3 more");
    expect(screen.getAllByTestId("queued-holder-open")).toHaveLength(4);
    // With no words (an older Code), the page keeps its old line.
    expect(screen.getByTestId("task-queued-line").textContent).toBe("Queued: starts when one of your tasks finishes (1st in line)");
    view.unmount();
  });
});
