// Code 1.21 (queue, server): a task that waits in its person's line reads "waiting" with the words "Queued" (never starting, never running, never ended), can be cancelled with Stop but not
// closed, shows on the Live board with those words, and its list row carries Code's own line; every other task reads as it did.
import { describe, expect, it } from "vitest";
import { liveTile, sessionRunning, sessionStatus, sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { workTask } from "../../packages/cloud-server/src/work-reads.js";
import { SessionViewReaderSchema, LiveTileReaderSchema } from "@agentx/contracts/web";
import { placeInLine, queuedConfirmation, queuedLine } from "@agentx/contracts";
import { taskFixture, sessionPerson, SESSION_FIXTURE_ID } from "../web/support/session-fixture.js";

const record = (taskId: string) => ({ sessionId: SESSION_FIXTURE_ID, taskId, project: "payments", owner: sessionPerson, startedBy: sessionPerson, createdAt: "2026-12-03T12:00:00.000Z", revision: 1 });
const queued = (patch: Record<string, unknown> = {}): CodeTask => ({ ...taskFixture({ status: "STARTING", workflow: undefined }), queue: { position: 2, aheadOf: ["Add a retry"] }, ...patch } as unknown as CodeTask);

describe("a task that waits in line", () => {
  it("is waiting, not starting or running, until it is closed or cancelled", () => {
    expect(sessionStatus(queued())).toBe("waiting");
    expect(sessionStatus(queued({ status: "CLOSED" }))).toBe("stopped");
    expect(sessionStatus(queued({ status: "CANCELLED" }))).toBe("cancelled");
    // The same task without a place in line is what it always was.
    expect(sessionStatus({ ...queued(), queue: undefined } as unknown as CodeTask)).toBe("starting");
  });

  it("offers Stop (the cancel) and not Close to its owner, and Follow and comment to anyone", () => {
    const task = queued();
    const view = sessionView(record(task.taskId), task, sessionPerson, "https://cell.example");
    expect(view.status).toBe("waiting");
    expect(view.you.actions).toContain("stop");
    expect(view.you.actions).not.toContain("close");
    expect("endedAt" in view).toBe(false);
    expect(SessionViewReaderSchema.parse(view).status).toBe("waiting");
    // Someone it is only shared with cannot cancel it.
    const reader = sessionView(record(task.taskId), task, { developerId: "other-developer", name: "Grace" }, "https://cell.example");
    expect(reader.you.actions).not.toContain("stop");
    expect(reader.you.actions).not.toContain("close");
  });

  it("is on the Live board as Queued", () => {
    const task = queued();
    expect(sessionRunning(task)).toBe(true);
    const tile = liveTile(record(task.taskId), task, sessionPerson, "https://cell.example");
    expect(tile).toMatchObject({ status: "waiting", statusWords: "Queued" });
    expect(LiveTileReaderSchema.parse(tile).statusWords).toBe("Queued");
  });

  it("says its place in line on its Live tile, and no other tile does", () => {
    const task = queued();
    expect(LiveTileReaderSchema.parse(liveTile(record(task.taskId), task, sessionPerson, "https://cell.example")).queuePosition).toBe(2);
    const running = taskFixture({ status: "RUNNING" }) as unknown as CodeTask;
    expect(liveTile(record(running.taskId), running, sessionPerson, "https://cell.example")).not.toHaveProperty("queuePosition");
    // A cancelled one has left the line.
    const left = queued({ status: "CANCELLED" });
    expect(liveTile(record(left.taskId), left, sessionPerson, "https://cell.example")).not.toHaveProperty("queuePosition");
  });

  it("says the place in line in Code's own words", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(placeInLine)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st", "111th"]);
    expect(queuedLine(2)).toBe("Queued: starts when one of your tasks finishes (2nd in line)");
    expect(queuedConfirmation(2)).toBe("Queued, 2nd in line");
  });
});

describe("the task list row of a task that waits", () => {
  const raw = (patch: Record<string, unknown> = {}) => ({ taskId: "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", title: "Waits", project: "payments", status: "STARTING", ...patch });

  it("carries Code's own line, made from the place in line or from Code's status line", () => {
    expect(workTask(raw({ queue: { position: 3, aheadOf: [] } }))!["queueLine"]).toBe("Queued: starts when one of your tasks finishes (3rd in line)");
    expect(workTask(raw({ statusView: { state: "queued", reason: "starts when one of your tasks finishes (2nd in line)" } }))!["queueLine"]).toBe("Queued: starts when one of your tasks finishes (2nd in line)");
    expect(workTask(raw({ statusView: { state: "queued" } }))!["queueLine"]).toBe("Queued: starts when one of your tasks finishes");
  });

  it("carries its place in line, for ordering the waiting tasks", () => {
    expect(workTask(raw({ queue: { position: 3, aheadOf: [] } }))!["queuePosition"]).toBe(3);
    expect(workTask(raw({ queue: { position: 0, aheadOf: [] } }))!).not.toHaveProperty("queuePosition");
    expect(workTask(raw())!).not.toHaveProperty("queuePosition");
  });

  it("carries nothing for a task that is not waiting, whatever else it holds", () => {
    expect(workTask(raw())!).not.toHaveProperty("queueLine");
    expect(workTask(raw({ statusView: { state: "running", reason: "x" } }))!).not.toHaveProperty("queueLine");
    expect(workTask(raw({ queue: { position: 0, aheadOf: [] } }))!).not.toHaveProperty("queueLine");
    expect(workTask(raw({ queue: { position: 1.5, aheadOf: [] } }))!).not.toHaveProperty("queueLine");
    expect(workTask(raw({ queue: "2nd" }))!).not.toHaveProperty("queueLine");
  });
});
