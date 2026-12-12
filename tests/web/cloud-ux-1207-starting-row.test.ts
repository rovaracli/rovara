// CLOUD-UX-1207 item 4: a task that is STARTING with no queue line is a machine getting ready, not a wait in line. "In the queue" is only for a real queue line.
import { expect, it } from "vitest";
import { readTask, workRows } from "../../packages/ui/src/api/work-read.js";
import { GETTING_READY_WORDS as STARTING_ROW_WORDS } from "../../packages/ui/src/text/machine-start.js";
import { NOW, task } from "./support/work-fixture.js";

const starting = (extra: Record<string, unknown> = {}) => readTask({ ...task("aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa", "Boots", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, ...extra })!;
it("a starting task with no queue line says Getting ready, never In the queue", () => {
 const [row] = workRows([starting()], [], NOW);
 expect(STARTING_ROW_WORDS).toBe("Getting ready");
 expect(row).toMatchObject({ group: "run", tone: "idle", line: "Getting ready" });
 expect(row!.line).not.toBe("In the queue");
});
it("a starting task with Code's queue line keeps that line: a real wait in line", () => {
 const line = "Queued: starts when one of your tasks finishes (2nd in line)";
 const queued = starting({ queueLine: line });
 expect(queued.queueLine).toBe(line);
 expect(workRows([queued], [], NOW)[0]).toMatchObject({ group: "run", line });
});
