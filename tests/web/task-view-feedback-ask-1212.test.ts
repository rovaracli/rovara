// @vitest-environment jsdom
// Beta 2026-12-12: the owner's choice on pull request feedback drew a card with a headline and two buttons ("Fix the recommended feedback" / "Dismiss the comments") and a blank body. The body now shows what the
// comments asked and what Rovara recommends, from Code's feedback read, in the PR feedback card's own rows; the buttons stay the view's.
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { FEEDBACK_ASK_WORDS } from "../../packages/ui/src/screens/task-view/FeedbackAsk.js";
import { VIEWS, baseView } from "./support/task-view-fixtures.js";
import { PRF, completeReview } from "./support/pr-feedback-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const ME = { status: 200, body: { developer: { id: PRF.owner, name: "Priya", orgRole: "member" }, org: { orgId: "o-aaaaaaaaaaaaaaaaaaaa", name: "Example", plan: "starter" }, identities: [] } };
const choice = parseTaskView({
 ...baseView, stage: "pull_request", status: "needs_you", move: { who: "you" }, wait: { code: "REVIEW_FINDINGS" },
 headline: "Rovara read 5 comments and recommends fixing 2 of 4. Fix the recommended feedback, or dismiss the comments.",
 action: { id: "feedback.fix", label: "Fix the recommended feedback", allowed: true }, secondary: [{ id: "feedback.dismiss", label: "Dismiss the comments", allowed: true }],
})!;

function draw(shown: OneTaskView, feedback: () => ApiResponse) {
 const reads: string[] = [];
 const fake = fakeHost(async (request: ApiRequest) => {
  const path = request.path.split("?")[0]!;
  reads.push(path);
  if (path === "/v1/app/me") return ME;
  if (path === "/v1/app/sessions/" + SESSION + "/feedback") return feedback();
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "no" } } };
 });
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client: createQueryClient() }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined })))));
 return reads;
}

it("the feedback choice shows each comment, who wrote it, Rovara's reason, and ticks the findings Fix will fix", async () => {
 draw(choice, () => ({ status: 200, body: completeReview() }));
 const list = await screen.findByTestId("task-view-feedback");
 expect(screen.getByTestId("task-view-box").contains(list)).toBe(true);
 expect(list.textContent).toContain("A second refund request for the same payment goes through.");
 expect(list.textContent).toContain("sam-k");
 expect(list.textContent).toContain("Why f1: the handler doesn't check for an earlier refund.");
 const ticks = within(list).getAllByRole<HTMLInputElement>("checkbox");
 // f1 and f2 are recommended (ticked); f3 is the owner's call (not ticked); f4 is already done (no box). None can be changed here: the view's buttons decide.
 expect(ticks.map(tick => tick.checked)).toEqual([true, true, false]);
 expect(ticks.every(tick => tick.disabled)).toBe(true);
 expect(screen.getByRole("button", { name: "Fix the recommended feedback" })).toBeTruthy();
});

it("a feedback read that fails says so in the card, and a task with no feedback choice never asks for it", async () => {
 draw(choice, () => ({ status: 500, body: { error: { code: "INTERNAL", message: "x" } } }));
 expect((await screen.findByTestId("task-view-feedback-failed")).textContent).toBe(FEEDBACK_ASK_WORDS.failed);
 cleanup();
 const reads = draw(parseTaskView(VIEWS["ready-to-merge"]!)!, () => ({ status: 200, body: completeReview() }));
 await screen.findByTestId("task-view-box");
 expect(reads.some(path => path.endsWith("/feedback"))).toBe(false);
 expect(screen.queryByTestId("task-view-feedback")).toBeNull();
});
