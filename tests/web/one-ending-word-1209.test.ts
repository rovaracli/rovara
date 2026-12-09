// @vitest-environment jsdom
// One word for how a task ended (owner decision 2026-12-09). A task still BLOCKED waits for a person and reads "Stopped" on every surface, even when its last run failed (W-STOP 8c00199c4);
// only a task that truly failed reads "Failed". The page header, the Work list's chip, line, card and detail, and the page's notice must all say the same word: this fails if any one of them differs.
import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { liveTile, sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { readTask, workRow } from "../../packages/ui/src/api/work.js";
import { endedWords } from "../../packages/ui/src/api/ended-words.js";
import { endingWord, taskEnding } from "../../packages/ui/src/api/task-ending.js";
import { QuietCard } from "../../packages/ui/src/screens/work/TaskPane.js";
import { rowDetail } from "../../packages/ui/src/screens/work/WorkPreviewList.js";
import { WorkRowStatus } from "../../packages/ui/src/screens/work/WorkRowStatus.js";
import { SessionHeader } from "../../packages/ui/src/screens/session/SessionHeader.js";
import { TaskEndedNotice } from "../../packages/ui/src/screens/session/TaskEndedNotice.js";
import { ENDED_WORDS } from "../../packages/ui/src/screens/session/stream/NowBar.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { TaskSlotsProvider } from "../../packages/ui/src/screens/session/task-slots.js";
import { SessionTile } from "../../packages/ui/src/screens/live/SessionTile.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { fakeHost } from "./support/fake-host.js";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { LiveTileReaderSchema } from "@agentx/contracts/web";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { workspaceWorkflow } from "./support/workspace-fixture.js";
import { taskFixture, sessionPerson, SESSION_FIXTURE_ID } from "./support/session-fixture.js";

const now = new Date("2026-12-09T12:00:00.000Z");
type Word = "Failed" | "Stopped";
const OTHER: Record<Word, Word> = { Failed: "Stopped", Stopped: "Failed" };
// Each case is a task as Code serves it, and the one word every surface must use for it.
const CASES: ReadonlyArray<{ name: string; patch: Record<string, unknown>; word: Word }> = [
 { name: "failed, workflow gone (truly failed)", patch: { status: "FAILED", workflow: undefined }, word: "Failed" },
 { name: "failed, workflow still BLOCKED (waits for a person)", patch: { status: "FAILED", workflow: { ...workspaceWorkflow(), state: "BLOCKED" } }, word: "Stopped" },
 // The server serves an interrupted task's session status as `failed`; the page still reads the task's own INTERRUPTED status, as the Work list does.
 { name: "interrupted (the server serves session status failed)", patch: { status: "INTERRUPTED", workflow: undefined }, word: "Stopped" },
 { name: "run still going, workflow BLOCKED (waits for a person)", patch: { status: "RUNNING", workflow: { ...workspaceWorkflow(), state: "BLOCKED" } }, word: "Stopped" },
];
const inPage = (...children: unknown[]) => renderUi(h(MemoryRouter, { initialEntries: ["/here"] }, h(MantineDesktopArea, null, h(TaskSlotsProvider, null, ...(children as []))))) ;
const codeTask = (patch: Record<string, unknown>): CodeTask => taskFixture({ title: "Upgrade the date library", updatedAt: "2026-12-08T12:00:00.000Z", ...patch }) as unknown as CodeTask;
const sessionOf = (task: CodeTask) => SessionViewReaderSchema.parse(sessionView({ sessionId: SESSION_FIXTURE_ID, taskId: task.taskId, project: task.project, owner: sessionPerson, startedBy: sessionPerson, createdAt: task.createdAt, revision: 1 }, task, sessionPerson, "https://cell.example"));

describe("a task's ending has one word on every surface", () => {
 it.each(CASES)("$name reads $word in the rule, the Work list, the page header and the notice", ({ patch, word }) => {
  const task = codeTask(patch), read = readTask(task)!, row = workRow(read, undefined, now), session = sessionOf(task);
  const seen: Record<string, string> = {};
  // The rule itself, for the task read and for the session's own read (the page).
  seen["rule (task read)"] = endedWords(read).word;
  seen["rule (page)"] = endingWord(taskEnding(session.status, session.body.kind === "task" ? session.body.task : undefined)!);
  // The Work list: the row's own words, its status chip, its detail line.
  seen["row need"] = row.need ?? "";
  { const view = inPage(h(WorkRowStatus, { row })); seen["row chip"] = screen.getByRole("img").getAttribute("aria-label") ?? ""; view.unmount(); }
  seen["row detail"] = rowDetail(row).split(" · ")[0]!;
  // The card (the quiet step of the peek) starts with the word.
  { const view = inPage(h(QuietCard, { row, decisionsError: undefined, wide: true })); seen["card"] = (screen.getByTestId("decision-quiet").textContent ?? "").match(/^(Failed|Stopped)/u)?.[1] ?? "(none)"; view.unmount(); }
  // The page header's chip.
  { const view = inPage(h(SessionHeader, { session, onAction: () => undefined })); seen["header chip"] = within(screen.getByTestId("session-status")).getAllByRole("img")[0]!.getAttribute("aria-label") ?? ""; view.unmount(); }
  // The notice at the top of the page: "This task failed" / "This task stopped".
  { const ending = taskEnding(session.status, session.body.kind === "task" ? session.body.task : undefined)!; const view = inPage(h(TaskEndedNotice, { ending, hasThread: false, actions: undefined, limit: undefined, mayAnswer: true, onCheck: () => undefined })); seen["notice"] = (screen.getByTestId("task-ended-notice").textContent ?? "").match(/This task (failed|stopped)/u)?.[1]?.replace(/^./u, c => c.toUpperCase()) ?? "(none)"; view.unmount(); }
  expect(seen, JSON.stringify(seen)).toEqual(Object.fromEntries(Object.keys(seen).map(key => [key, word])));
 });

 it("never offers the other word anywhere on the page's header or the row", () => {
  for (const { patch, word } of CASES) {
   const task = codeTask(patch), row = workRow(readTask(task)!, undefined, now), session = sessionOf(task);
   const view = inPage(h("div", null, h(WorkRowStatus, { row }), h(SessionHeader, { session, onAction: () => undefined })));
   expect(document.body.textContent).not.toContain(OTHER[word]);
   expect(document.body.textContent).not.toContain("Blocked");
   view.unmount();
   expect(rowDetail(row)).not.toContain(OTHER[word]);
  }
 });

 it("the Now bar's words for a failed task agree with the notice (a failed task is never 'stopped with an error')", () => {
  expect(ENDED_WORDS["failed"]).toBe("This task failed.");
  expect(ENDED_WORDS["failed"]).not.toMatch(/stopped/u);
 });

 // The Live tile: the server's words for the task, and the tile's chip, say the same word as the page header and the notice.
 it.each(CASES)("$name reads $word on the Live tile (its words and its chip)", ({ patch, word }) => {
  const task = codeTask(patch);
  const tile = LiveTileReaderSchema.parse(liveTile({ sessionId: SESSION_FIXTURE_ID, taskId: task.taskId, project: task.project, owner: sessionPerson, startedBy: sessionPerson, createdAt: task.createdAt, revision: 1 }, task, sessionPerson, "https://cell.example"));
  expect(tile.statusWords).toBe(word === "Stopped" && tile.status === "needs_person" ? "Waiting for you" : word);
  if (tile.status === "needs_person") return;
  const f = fakeHost(async () => ({ status: 200, body: {} }));
  const router = createMemoryRouter([{ path: "/", element: h(SessionTile, { tile, onChanged: async () => undefined }) }]);
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(RouterProvider, { router }) }) }));
  const chip = document.querySelector(".rv-live-progress")!;
  expect(chip.textContent).toContain(word);
  expect(chip.textContent).not.toContain(OTHER[word]);
 });
});
