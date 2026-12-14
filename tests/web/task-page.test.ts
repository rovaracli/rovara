// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { readComments, readPlan, readTaskList, workRows, STOPPED_DROPPED_DAYS, STOPPED_TO_EARLIER_DAYS } from "../../packages/ui/src/api/work.js";
import { CriterionRow } from "../../packages/ui/src/screens/session/CriterionRow.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { createNoticeInvalidator } from "../../packages/ui/src/realtime/invalidate.js";
import { CARDS, ID, NOW, PLAN, TASKS, decisionsView, task } from "./support/work-fixture.js";

afterEach(() => { vi.useRealTimers(); });
const SESSION = "ses_aaaaaaaaaaaaaaaaaaaa";
const rowsOf = (tasks: unknown[], cards = CARDS) => workRows(readTaskList({ tasks }), readDecisions(DecisionCardsViewReaderSchema.parse(decisionsView(cards))), NOW);
const wrap = (element: ReturnType<typeof h>, host = fakeHost()) => renderUi(h(AppHostProvider, { host: host.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, { children: h(Announcer, { children: element }) }) }) }));
const minutesAgo = (days: number) => days * 24 * 60;
it("moves a task stopped for a week out of Needs you into Ended earlier, and drops it after a month", () => {
  const stopped = (days: number, id: string) => task(id, "Stopped " + String(days), { status: "FAILED" }, "IMPLEMENT", "BLOCKED", minutesAgo(days));
  const rows = rowsOf([stopped(2, ID.checks), stopped(STOPPED_TO_EARLIER_DAYS + 1, ID.merge), stopped(STOPPED_DROPPED_DAYS + 1, ID.question)], []);
  const byId = new Map(rows.map(row => [row.id, row]));
  expect(byId.get(ID.checks)).toMatchObject({ group: "you", need: "Stopped" });
  expect(byId.get(ID.merge)).toMatchObject({ group: "stopped", need: undefined, tone: "bad", line: "Stopped 8d ago" });
  expect(byId.has(ID.question)).toBe(false);
  expect(rows.map(row => row.group)).toEqual(["you", "stopped"]);
});
it("ages a stopped task exactly at seven and thirty days", () => {
  const at = (days: number, id: string) => task(id, "S", { status: "FAILED" }, "IMPLEMENT", "BLOCKED", Math.round(days * 24 * 60));
  const group = (days: number) => rowsOf([at(days, ID.checks)], [])[0]?.group;
  expect([group(STOPPED_TO_EARLIER_DAYS - 0.01), group(STOPPED_TO_EARLIER_DAYS), group(STOPPED_DROPPED_DAYS - 0.01), group(STOPPED_DROPPED_DAYS)]).toEqual(["you", "stopped", "stopped", undefined]);
});
it("reads a task's Cloud session id and a comment's reply link", () => {
  expect(readTaskList({ tasks: [{ ...TASKS[1], sessionId: SESSION }] })[0]!.sessionId).toBe(SESSION);
  expect(readTaskList({ tasks: [TASKS[1]] })[0]!.sessionId).toBeUndefined();
  expect(readComments({ comments: [{ commentId: "c2", text: "Yes", at: "x", author: { name: "Sam" }, replyTo: "c1", anchor: "R1.1" }] })[0]).toMatchObject({ replyTo: "c1", anchor: "R1.1" });
});
it("pins a comment to a criterion, threads replies under their comment, and keeps the draft when the route is not connected", async () => {
  const plan = readPlan(PLAN), criterion = plan.requirements[0]!.criteria[0]!;
  const comments = [
    { commentId: "c1", author: "Owen", text: "Count retries", at: "x", resolved: false, anchor: "R1.1", replyTo: undefined },
    { commentId: "c2", author: "Sam", text: "Three is enough", at: "y", resolved: false, anchor: "R1.1", replyTo: "c1" },
  ];
  const onComment = vi.fn<(anchor: string, text: string, replyTo?: string) => Promise<void>>(async () => { throw new Error("/v1/app/tasks/x/comments isn't connected to Rovara Code yet."); });
  const f = wrap(h(CriterionRow, { criterion, comments, onComment }));
  const thread = f.container.querySelector(".rv-criterion-thread")!;
  expect(thread.querySelectorAll("[data-comment]")).toHaveLength(2);expect(thread.querySelector(".reply")?.textContent).toContain("Sam");
  fireEvent.click(screen.getByRole("button", { name: /Reply to Owen/u }));
  fireEvent.change(screen.getByRole("textbox", { name: "Reply about R1.1" }), { target: { value: "Agreed" } });fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect((await screen.findByTestId("comment-error")).textContent).toContain("/v1/app/tasks/x/comments isn't connected to Rovara Code yet.");
  expect(onComment).toHaveBeenCalledWith("R1.1", "Agreed", "c1");expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Reply about R1.1" }).value).toBe("Agreed");
  onComment.mockImplementationOnce(async () => undefined);fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  fireEvent.click(screen.getByRole("button", { name: /Comment on R1.1/u }));expect(screen.getByRole("textbox", { name: "Comment on R1.1" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));expect(screen.queryByRole("textbox")).toBeNull();
  // Without a handler nothing offers to comment.
  f.unmount();wrap(h(CriterionRow, { criterion, comments }));expect(screen.queryByRole("button", { name: /Comment on/u })).toBeNull();
});
it("uses the F318 catalogue notice only for an explicit not-served comment answer", async () => {
  const criterion = readPlan(PLAN).requirements[0]!.criteria[0]!;
  const f = wrap(h(CriterionRow, { criterion, comments: [], onComment: async () => { throw new ApiError(501, "NOT_ON_CODE_YET", "Comments are not available."); } }));
  fireEvent.click(screen.getByRole("button", { name: /Comment on R1.1/u }));
  fireEvent.change(screen.getByRole("textbox", { name: "Comment on R1.1" }), { target: { value: "Please clarify" } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect((await screen.findByTestId("criterion-comment-unavailable")).textContent).toContain("Comments aren't available on this installation yet.");
  expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Comment on R1.1" }).value).toBe("Please clarify");
  f.unmount();
});
// ---- EXACT: Code's served workflow artifacts say whether a plan exists; the stage is only a fallback for an answer that carries none ----
const ART = { id: "plan-1", type: "plan", version: 1, sha256: "a".repeat(64), producer: "agentx-worker-untrusted", objectKey: "tasks/x/plan-1.md", createdAt: "2026-11-23T10:00:00.000Z" };
it("readTask reads whether a plan exists from the served workflow artifacts (or Cloud's planWritten), and nothing when neither is served", () => {
  const read = (workflow: Record<string, unknown>) => readTaskList({ tasks: [task(ID.plan, "T", { workflow })] })[0]!.workflow?.planWritten;
  expect(read({ stage: "PLAN", state: "RUNNING", artifacts: [] })).toBe(false);
  expect(read({ stage: "PLAN", state: "RUNNING", artifacts: [{ ...ART, type: "requirements" }] })).toBe(false);
  expect(read({ stage: "PLAN", state: "RUNNING", artifacts: [ART] })).toBe(true);
  expect(read({ stage: "PLAN", state: "RUNNING", planWritten: true })).toBe(true);
  expect(read({ stage: "PLAN", state: "RUNNING" })).toBeUndefined();
});

it("moves focus into the comment form, and back to its button when it closes", async () => {
  const plan = readPlan(PLAN), criterion = plan.requirements[0]!.criteria[0]!;
  wrap(h(CriterionRow, { criterion, onComment: async () => undefined }));
  fireEvent.click(screen.getByRole("button", { name: "Comment on R1.1" }));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Comment on R1.1" })));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Comment on R1.1" })));
});

it("reads the work again once, after a pause, when a session updates (the build activity, proof and comments change with it)", async () => {
  vi.useFakeTimers();
  const query = createQueryClient(), invalidate = vi.spyOn(query, "invalidateQueries").mockResolvedValue(undefined), apply = createNoticeInvalidator(query);
  for (let revision = 1; revision <= 5; revision++) apply.notice({ type: "session.updated", sessionId: SESSION, revision });
  const calls = (key: string) => invalidate.mock.calls.filter(([input]) => JSON.stringify(input?.queryKey) === JSON.stringify([key])).length;
  expect(calls("work")).toBe(0);
  await vi.advanceTimersByTimeAsync(1000);
  expect(calls("work")).toBe(1);expect(calls("live")).toBe(1);
  apply.stop();query.clear();
});

// ---- REVIEW (Opus, uncommitted): the plan artifact type is matched exactly; "test_plan" (and other types) are not a plan ----
it("REVIEW: a test_plan, answer or review_report artifact is not a plan document (exact type match, not a substring)", () => {
  const read = (workflow: Record<string, unknown>) => readTaskList({ tasks: [task(ID.plan, "T", { workflow })] })[0]!.workflow?.planWritten;
  for (const type of ["test_plan", "answer", "review_report", "Plan", "plan "]) expect(read({ stage: "PLAN", state: "RUNNING", artifacts: [{ ...ART, type }] })).toBe(false);
  expect(read({ stage: "PLAN", state: "RUNNING", artifacts: [{ ...ART, type: "test_plan" }, ART] })).toBe(true);
});
