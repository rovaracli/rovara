import { describe, expect, it } from "vitest";
import { DeveloperTaskViewSchema, DeveloperTaskViewReaderSchema, SessionResponseReaderSchema, TASK_MESSAGE_MAX_CHARS, TaskMessageViewSchema } from "@agentx/contracts/web";
import { sessionFixture, taskFixture } from "../web/support/session-fixture.js";

// Batch 1204AE: Rovara Code (#1883) adds an OPTIONAL `messages` list to its task read (the messages people sent to Rovara during a build, each `sent` or `seen`). Cloud has to accept the field BEFORE Code
// merges it, and a field it cannot read must never fail the task answer.
const message = { messageId: "msg_1", source: "web", author: { developerId: "a".repeat(64), name: "Priya" }, text: "Use the new retry helper.", at: "2026-12-05T21:10:00.000Z", state: "seen", seenAt: "2026-12-05T21:14:00.000Z" };
const base = { taskId: "11111111-1111-4111-8111-111111111111", title: "Fix duplicate refunds", project: "payments", status: "RUNNING", startingRevision: 1, client: "app", shared: false, createdAt: "2026-12-05T21:00:00.000Z", updatedAt: "2026-12-05T21:00:00.000Z", events: [] };

describe("the task read accepts Code's optional `messages`", () => {
  it("keeps a message list Code sends, with its source, state and seenAt", () => {
    const task = DeveloperTaskViewSchema.parse({ ...base, messages: [message, { ...message, messageId: "msg_2", source: "slack", state: "sent", seenAt: undefined, detail: "Waiting for the next step." }] });
    expect(task.messages).toHaveLength(2);
    expect(task.messages?.[0]).toMatchObject({ source: "web", state: "seen", seenAt: "2026-12-05T21:14:00.000Z" });
    expect(task.messages?.[1]).toMatchObject({ source: "slack", state: "sent" });
  });

  it("reads a task with no `messages` exactly as before (the field is optional, from an older Code too)", () => {
    expect(DeveloperTaskViewSchema.parse(base).messages).toBeUndefined();
    expect(DeveloperTaskViewReaderSchema.parse(base).messages).toBeUndefined();
  });

  it("never fails the task answer for a `messages` value it cannot read (a new source, a new state, a new key, a bad shape)", () => {
    for (const bad of [[{ ...message, source: "teams" }], [{ ...message, state: "archived" }], [{ ...message, extraKey: 1 }], [{ ...message, text: "x".repeat(TASK_MESSAGE_MAX_CHARS + 1) }], "nope", { not: "a list" }, 7, null, Array.from({ length: 101 }, () => message)]) {
      const task = DeveloperTaskViewSchema.safeParse({ ...base, messages: bad });
      expect(task.success, JSON.stringify(bad).slice(0, 60)).toBe(true);
      expect(task.data?.messages).toBeUndefined();
      expect(DeveloperTaskViewReaderSchema.safeParse({ ...base, messages: bad }).success).toBe(true);
    }
  });

  it("never fails a whole session read for it: the session answer keeps the task and the rest", () => {
    const view = sessionFixture({ kind: "task", status: "running", body: { kind: "task", task: taskFixture({ messages: [message] }) } });
    const read = SessionResponseReaderSchema.parse({ session: view });
    expect(read.session.body.kind === "task" && read.session.body.task.messages).toHaveLength(1);
    const broken = JSON.parse(JSON.stringify({ session: view })) as { session: { body: { task: Record<string, unknown> } } };
    broken.session.body.task["messages"] = [{ source: "carrier-pigeon" }];
    const tolerant = SessionResponseReaderSchema.safeParse(broken);
    expect(tolerant.success).toBe(true);
  });

  it("names the limit Code refuses past (2,000 characters)", () => {
    expect(TASK_MESSAGE_MAX_CHARS).toBe(2000);
    expect(TaskMessageViewSchema.safeParse({ ...message, text: "x".repeat(2000) }).success).toBe(true);
    expect(TaskMessageViewSchema.safeParse({ ...message, text: "x".repeat(2001) }).success).toBe(false);
  });
});
