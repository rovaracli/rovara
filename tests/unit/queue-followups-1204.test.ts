// Queue follow-ups (server): a task that started from the line under a limit lowered while it waited carries Code's own sentences through, the page's on the task view and the card's short line on its Live tile, as Code sent
// them (plain text, capped). A task with no such field, or one Code sent no sentence for, has no line.
import { describe, expect, it } from "vitest";
import { liveTile, sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { LiveTileReaderSchema, SessionViewReaderSchema } from "@agentx/contracts/web";
import { taskFixture, sessionPerson, SESSION_FIXTURE_ID } from "../web/support/session-fixture.js";

const record = (taskId: string) => ({ sessionId: SESSION_FIXTURE_ID, taskId, project: "payments", owner: sessionPerson, startedBy: sessionPerson, createdAt: "2026-12-03T12:00:00.000Z", revision: 1 });
const lowered = { at: "2026-12-03T12:05:00.000Z", limitMicros: 2_500_000, words: "The limit changed to $2.50 while it waited; it runs under $2.50.", cardWords: "Limit lowered to $2.50 while it waited" };
const started = (patch: Record<string, unknown> = {}): CodeTask => ({ ...taskFixture({ status: "RUNNING" }), queuedStart: { queuedAt: "2026-12-03T12:00:00.000Z" }, limitLoweredWhileQueued: lowered, ...patch } as unknown as CodeTask);

describe("a task that started under a limit lowered while it waited", () => {
  it("has Code's short line on its Live tile", () => {
    const task = started();
    const tile = liveTile(record(task.taskId), task, sessionPerson, "https://cell.example");
    expect(tile.limitLoweredWords).toBe("Limit lowered to $2.50 while it waited");
    expect(LiveTileReaderSchema.parse(tile).limitLoweredWords).toBe("Limit lowered to $2.50 while it waited");
  });

  it("passes Code's page sentence through on the task view", () => {
    const task = started();
    const view = sessionView(record(task.taskId), task, sessionPerson, "https://cell.example");
    const body = SessionViewReaderSchema.parse(view).body as { kind: string; task?: { limitLoweredWhileQueued?: typeof lowered } };
    expect(body.kind).toBe("task");
    expect(body.task?.limitLoweredWhileQueued).toEqual(lowered);
  });

  it("shows the sentence as Code sent it (one plain line, capped), whatever Code worded it", () => {
    const task = started({ limitLoweredWhileQueued: { ...lowered, cardWords: "The cap\nwas moved‮ to $1." + "x".repeat(300) } });
    const words = liveTile(record(task.taskId), task, sessionPerson, "https://cell.example").limitLoweredWords!;
    expect(words).toMatch(/^The cap was moved to \$1\.x+…$/u);
    expect([...words].length).toBeLessThanOrEqual(200);
    expect(words).not.toMatch(/[\n‮]/u);
  });

  it("has no line when Code sent no field, no sentence, or an empty one", () => {
    for (const patch of [{ limitLoweredWhileQueued: undefined }, { limitLoweredWhileQueued: { at: lowered.at, limitMicros: 1 } }, { limitLoweredWhileQueued: { ...lowered, cardWords: "  " } }, { limitLoweredWhileQueued: { ...lowered, cardWords: 7 } }]) {
      const task = started(patch);
      expect(liveTile(record(task.taskId), task, sessionPerson, "https://cell.example")).not.toHaveProperty("limitLoweredWords");
    }
  });
});
