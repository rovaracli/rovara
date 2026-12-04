// Queue follow-ups (server): a task that started from the line under a limit lowered while it waited carries Code's own sentences through, the page's on the task view and the card's short line on its Live tile, as Code sent
// them (plain text, capped). A task with no such field, or one Code sent no sentence for, has no line.
import { describe, expect, it } from "vitest";
import { liveTile, sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { LiveTileReaderSchema, SessionViewReaderSchema } from "@agentx/contracts/web";
import { workTask } from "../../packages/cloud-server/src/work-reads.js";
import { readFileSync } from "node:fs";
import type { TaskMoneyV1 } from "../../packages/contracts/src/task-money.js";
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

describe("a Work list row of a task that started under a lowered limit", () => {
  const money = (JSON.parse(readFileSync(new URL("../../contracts/shared/task-money.v1.json", import.meta.url), "utf8")) as { examples: TaskMoneyV1[] }).examples[0]!;
  const row = (patch: Record<string, unknown> = {}) => ({ taskId: money.taskId, title: "Task", project: "payments", status: "RUNNING", updatedAt: money.asOf, limitLoweredWhileQueued: lowered, money, ...patch });

  it("carries Code's short line as sent when the row carries the task's money", () => {
    expect(workTask(row())?.["limitLoweredWords"]).toBe("Limit lowered to $2.50 while it waited");
  });

  it("carries Code's line without an amount for a reader who may not see money, and never an amount on a row with no money", () => {
    const plain = { at: lowered.at, words: "The limit changed while it waited; it runs under the new limit.", cardWords: "Limit lowered while it waited" };
    expect(workTask(row({ money: undefined, limitLoweredWhileQueued: plain }))?.["limitLoweredWords"]).toBe("Limit lowered while it waited");
    // An older Code sent the amount to everyone: with no money on the row it is not shown.
    expect(workTask(row({ money: undefined }))?.["limitLoweredWords"]).toBe("Limit lowered while it waited");
  });

  it("has no line when Code sent no field, no sentence or an empty one, and one plain line otherwise", () => {
    for (const patch of [{ limitLoweredWhileQueued: undefined }, { limitLoweredWhileQueued: { at: lowered.at } }, { limitLoweredWhileQueued: { ...lowered, cardWords: "  " } }, { limitLoweredWhileQueued: { ...lowered, cardWords: 7 } }]) {
      expect(workTask(row(patch))).not.toHaveProperty("limitLoweredWords");
    }
    expect(workTask(row({ limitLoweredWhileQueued: { ...lowered, cardWords: "Limit\nlowered\u202e to $2.50" } }))?.["limitLoweredWords"]).toBe("Limit lowered to $2.50");
  });
});
