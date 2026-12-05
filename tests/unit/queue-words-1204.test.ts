// A task's place in the run-slot line (server): Code's task read may carry `queue.words`, the plain sentence for the status ("Waiting for a free run slot (2nd in line). Starts automatically."). Cloud's strict task read
// accepts it when present, parses exactly as before when an older Code sends none, and still refuses a field it does not know.
import { describe, expect, it } from "vitest";
import { workTask } from "../../packages/cloud-server/src/work-reads.js";
import { sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { DeveloperTaskViewSchema, SessionViewReaderSchema } from "@agentx/contracts/web";
import { DeveloperTaskViewReaderSchema } from "../../packages/contracts/src/session-views.js";
import { taskFixture, sessionPerson, SESSION_FIXTURE_ID } from "../web/support/session-fixture.js";

const WORDS = "Waiting for a free run slot (2nd in line). Starts automatically.";
const record = (taskId: string) => ({ sessionId: SESSION_FIXTURE_ID, taskId, project: "payments", owner: sessionPerson, startedBy: sessionPerson, createdAt: "2026-12-03T12:00:00.000Z", revision: 1 });
const waiting = (queue: Record<string, unknown>): CodeTask => ({ ...taskFixture({ status: "STARTING", workflow: undefined }), queue } as unknown as CodeTask);

describe("queue.words on the task read", () => {
  it("parses when present, with the other queue fields", () => {
    const task = waiting({ position: 2, words: WORDS, aheadOf: ["Add a retry"] });
    expect(DeveloperTaskViewSchema.parse(task).queue).toEqual({ position: 2, words: WORDS, aheadOf: ["Add a retry"] });
    expect(DeveloperTaskViewReaderSchema.parse(task).queue?.words).toBe(WORDS);
  });

  it("parses exactly as before when an older Code sends no words", () => {
    const task = waiting({ position: 2, aheadOf: ["Add a retry"] });
    const parsed = DeveloperTaskViewSchema.parse(task);
    expect(parsed.queue).toEqual({ position: 2, aheadOf: ["Add a retry"] });
    expect(parsed.queue).not.toHaveProperty("words");
  });

  it("refuses words that are not text or are over the cap, and a field it does not know", () => {
    expect(DeveloperTaskViewSchema.safeParse(waiting({ position: 1, words: 5, aheadOf: [] })).success).toBe(false);
    expect(DeveloperTaskViewSchema.safeParse(waiting({ position: 1, words: "x".repeat(201), aheadOf: [] })).success).toBe(false);
    expect(DeveloperTaskViewSchema.safeParse(waiting({ position: 1, aheadOf: [], other: 1 })).success).toBe(false);
  });

  it("goes through the session view Cloud serves, with and without the words", () => {
    for (const [queue, words] of [[{ position: 2, words: WORDS, aheadOf: [] }, WORDS], [{ position: 2, aheadOf: [] }, undefined]] as const) {
      const task = waiting(queue);
      const view = sessionView(record(task.taskId), task, sessionPerson, "https://cell.example");
      const body = SessionViewReaderSchema.parse(view).body as { kind: string; task?: { queue?: { position: number; words?: string } } };
      expect(body.task?.queue?.position).toBe(2);
      expect(body.task?.queue?.words).toBe(words);
    }
  });
});

describe("queue.words on the task list row", () => {
  const WAITS = { taskId: "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", title: "Waits", project: "payments", status: "STARTING" };
  it("says Code's words as sent, and the old line when Code sent none or unreadable words", () => {
    expect(workTask({ ...WAITS, queue: { position: 2, words: WORDS, aheadOf: [] } })!["queueLine"]).toBe(WORDS);
    expect(workTask({ ...WAITS, queue: { position: 3, aheadOf: [] } })!["queueLine"]).toBe("Queued: starts when one of your tasks finishes (3rd in line)");
    expect(workTask({ ...WAITS, queue: { position: 3, words: "  ", aheadOf: [] } })!["queueLine"]).toBe("Queued: starts when one of your tasks finishes (3rd in line)");
    expect(workTask({ ...WAITS, queue: { position: 3, words: 7, aheadOf: [] } })!["queueLine"]).toBe("Queued: starts when one of your tasks finishes (3rd in line)");
  });
  it("keeps markup in the words as inert text, one line, and drops hidden characters", () => {
    expect(workTask({ ...WAITS, queue: { position: 2, words: "Waiting <img src=x onerror=alert(1)>\n(2nd in line)", aheadOf: [] } })!["queueLine"]).toBe("Waiting <img src=x onerror=alert(1)> (2nd in line)");
    expect(workTask({ ...WAITS, queue: { position: 2, words: "a\u202eb", aheadOf: [] } })!["queueLine"]).toBe("ab");
  });
  it("shows words only on a row that waits", () => {
    expect(workTask({ ...WAITS, queue: { position: 0, words: WORDS, aheadOf: [] } })!).not.toHaveProperty("queueLine");
    expect(workTask(WAITS)!).not.toHaveProperty("queueLine");
  });
});
