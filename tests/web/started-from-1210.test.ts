// @vitest-environment jsdom
// "Started from Slack": the task read's optional `startedFrom` (Code's words for where the task came from) reaches the server's list row, the app's readers and the task page's "About this task" line.
// Absent says nothing (no "unknown"); an odd value is plain, capped text.
import { describe, expect, it } from "vitest";
import { DeveloperTaskViewSchema, SessionViewReaderSchema } from "@agentx/contracts/web";
import { workTask, detailedRow } from "../../packages/cloud-server/src/work-reads.js";
import { sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { readTask } from "../../packages/ui/src/api/work.js";
import { readTask as readTaskLite } from "../../packages/ui/src/api/work-read.js";
import { STARTED_FROM_MAX, startedFromLine, startedFromText } from "../../packages/ui/src/api/started-from.js";
import { sessionPerson, SESSION_FIXTURE_ID, taskFixture } from "./support/session-fixture.js";

const base = { taskId: "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", title: "Fix refunds", project: "payments", status: "RUNNING", updatedAt: "2026-12-10T12:00:00.000Z" };

describe("the readers keep `startedFrom` as plain, capped text", () => {
  it.each(["Slack", "the web app", "the CLI", "Linear", "Jira", "GitHub", "rovara_start_task"])("passes %s on as sent", (value) => {
    expect(workTask({ ...base, startedFrom: value })!["startedFrom"]).toBe(value);
    expect(readTask({ ...base, startedFrom: value })!.startedFrom).toBe(value);
    expect(readTaskLite({ ...base, startedFrom: value })!.startedFrom).toBe(value);
    expect(DeveloperTaskViewSchema.parse(taskFixture({ startedFrom: value })).startedFrom).toBe(value);
  });

  it("leaves it out when Code does not send it or sends something unreadable", () => {
    for (const bad of [undefined, null, 7, true, ["Slack"], { name: "Slack" }, "", "   ", "\u0000‮"]) {
      const raw = { ...base, startedFrom: bad };
      expect(workTask(raw)).not.toHaveProperty("startedFrom");
      expect(readTask(raw)).not.toHaveProperty("startedFrom");
      expect(readTaskLite(raw)).not.toHaveProperty("startedFrom");
    }
    expect(workTask(base)).not.toHaveProperty("startedFrom");
    expect(DeveloperTaskViewSchema.parse(taskFixture({ startedFrom: 7 })).startedFrom).toBeUndefined();
    expect(DeveloperTaskViewSchema.parse(taskFixture()).startedFrom).toBeUndefined();
  });

  it("keeps markup as inert text on one line and cuts a long value", () => {
    expect(startedFromText("<img src=x onerror=alert(1)>\nSlack‮")).toBe("<img src=x onerror=alert(1)> Slack");
    const long = "x".repeat(500);
    for (const value of [startedFromText(long), workTask({ ...base, startedFrom: long })!["startedFrom"], readTask({ ...base, startedFrom: long })!.startedFrom]) {
      expect([...(value as string)]).toHaveLength(STARTED_FROM_MAX);
      expect(value).toMatch(/…$/u);
    }
  });

  it("makes the line, and none for a task that does not say", () => {
    expect(startedFromLine({ startedFrom: "Slack" })).toBe("Started from Slack");
    expect(startedFromLine({ startedFrom: "the web app" })).toBe("Started from the web app");
    expect(startedFromLine({})).toBeUndefined();
  });
});

describe("the server paths", () => {
  it("the session read Cloud serves keeps `startedFrom` on the task, and an older Code's task reads as before", () => {
    const record = { sessionId: SESSION_FIXTURE_ID, taskId: base.taskId, project: "payments", owner: sessionPerson, startedBy: sessionPerson, createdAt: "2026-12-10T12:00:00.000Z", revision: 1 };
    for (const [value, said] of [["Slack", "Slack"], [undefined, undefined]] as const) {
      const task = { ...taskFixture({ ...(value === undefined ? {} : { startedFrom: value }) }), taskId: base.taskId } as unknown as CodeTask;
      const body = SessionViewReaderSchema.parse(sessionView(record, task, sessionPerson, "https://cell.example")).body as { task?: { startedFrom?: string } };
      expect(body.task?.startedFrom).toBe(said);
    }
  });

  it("the detailed list row keeps it too (Code's detail list rows are passed on whole)", () => {
    expect((detailedRow({ ...base, startedFrom: "Linear" }) as Record<string, unknown>)["startedFrom"]).toBe("Linear");
  });
});
