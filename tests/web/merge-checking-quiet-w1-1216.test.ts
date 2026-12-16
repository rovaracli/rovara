// @vitest-environment jsdom
// Batch C, lane W1 (Code C1 `keepMerge`): a pull request Rovara is still checking keeps a QUIET Merge. Code sends the Checking ask (`state: "checking"`, never one press) together with the Merge action as `secondary`; the card says it is
// checking, draws that Merge as a secondary button, and does not block the press itself (Code decides). The same ask without the action (a test review is pending) still has no Merge. A Review needed card ("couldn't finish checking") says
// Code's headline. Today and the lists never draw a Merge from a not-one-press ask as the blue button or a one-press.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MERGE_PROOF_WORDS, parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { quietMergeOf, quietMergeWhileChecking } from "../../packages/ui/src/api/merge-quiet.js";
import { todayOf } from "../../packages/ui/src/api/today.js";
import { readTask } from "../../packages/ui/src/api/work-read.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { NOW, rowFixture, viewFixture } from "./support/today-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const CHECKING_HEADLINE = "Checking: Rovara is still checking this pull request. Open the task to see it.";
const COULD_NOT_FINISH = "Review needed: Rovara couldn't finish checking this pull request. Open the task to see what it has so far.";
const CHECKING_ASK = { state: "checking", ask: "Checking this pull request", oneTap: false, openLabel: "Open the task" };
const QUIET_MERGE = { id: "task.merge", label: "Merge", allowed: true, kind: "secondary" };
const view = (over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS["mock-06-ready-to-merge"], ...over });if (read === undefined) throw new Error("does not read");return read; };
function draw(shown: OneTaskView) {
 const fake = fakeHost(async request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-16T12:00:00.000Z") })))));
 return fake;
}
const variantOf = (button: HTMLElement): string | null => /rv-button-(primary|secondary|quiet)/u.exec(button.className)?.[1] ?? button.getAttribute("data-rv-button-variant");
const posts = (fake: ReturnType<typeof draw>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST");
const checking = (over: Record<string, unknown> = {}) => view({ headline: CHECKING_HEADLINE, action: QUIET_MERGE, mergeAsk: CHECKING_ASK, mergeApproval: { couldNotCheck: 0, failed: 0, fields: [] }, ...over });

describe("the task card while Rovara is still checking", () => {
 it("says it is checking, in Code's headline, and keeps Merge as a secondary button, never the primary", () => {
  draw(checking());
  expect(screen.getByTestId("task-view-kicker").textContent).toBe("Checking this pull request");
  expect(screen.getByText(CHECKING_HEADLINE)).toBeTruthy();
  expect(screen.queryByText(/Ready to merge/u)).toBeNull();
  const merge = within(screen.getByTestId("task-view-decision")).getByRole("button", { name: "Merge" });
  expect(variantOf(merge)).toBe("secondary");
  expect((merge as HTMLButtonElement).disabled).toBe(false);
 });

 it("draws it quiet even when a Code sends the primary kind beside a Checking ask", () => {
  draw(checking({ action: { ...QUIET_MERGE, kind: "primary" } }));
  expect(variantOf(within(screen.getByTestId("task-view-decision")).getByRole("button", { name: "Merge" }))).toBe("secondary");
 });

 it("does not block the press itself: the Merge is sent, and Code decides", async () => {
  const fake = draw(checking());
  fireEvent.click(within(screen.getByTestId("task-view-decision")).getByRole("button", { name: "Merge" }));
  await waitFor(() => { expect(posts(fake)).toHaveLength(1); });
  expect(posts(fake)[0]!.path).toContain("/actions/task.merge");
 });

 it("a card with no merge approval list is not blocked by the page's own pending-review rule while Code offers the Merge", async () => {
  const fake = draw(checking({ mergeApproval: undefined, proof: { ...(VIEWS["mock-06-ready-to-merge"] as { proof: object }).proof, requirements: [], checks: [] } }));
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(within(screen.getByTestId("task-view-decision")).getByRole("button", { name: "Merge" }));
  await waitFor(() => { expect(posts(fake).length + screen.queryAllByRole("alert").length).toBeGreaterThan(0); });
  // Whatever the press answers (a tick for an unproven part, or Code's own word), it is never the page's "still checking" refusal: Code offered the Merge.
  expect(document.body.textContent).not.toContain(MERGE_PROOF_WORDS.reviewPending);
 });

 it("a Checking ask with no Merge (a test review is pending) has no Merge button, as before", () => {
  draw(view({ action: undefined, headline: "Checking: an independent reviewer is reading Rovara's test", mergeAsk: CHECKING_ASK }));
  expect(within(screen.getByTestId("task-view-decision")).queryByRole("button", { name: "Merge" })).toBeNull();
  expect(screen.getByTestId("task-view-kicker").textContent).toBe("Checking this pull request");
 });

 it("Review needed after Rovara gave up says Code's headline and a quiet Merge", () => {
  draw(view({ headline: COULD_NOT_FINISH, action: QUIET_MERGE, mergeAsk: { state: "could_not_check", ask: "Rovara couldn't check", oneTap: false, openLabel: "Review and merge" }, mergeApproval: { couldNotCheck: 0, failed: 0, fields: [] } }));
  expect(screen.getByText(COULD_NOT_FINISH)).toBeTruthy();
  expect(screen.queryByText(/Ready to merge/u)).toBeNull();
  expect(variantOf(within(screen.getByTestId("task-view-decision")).getByRole("button", { name: "Merge" }))).toBe("secondary");
 });
});

describe("the one rule: a Merge whose ask is not one press is never the primary", () => {
 it("quietMergeOf changes only a primary task.merge beside a not-one-press ask", () => {
  const primary = { id: "task.merge", kind: "primary" as const }, secondary = { id: "task.merge", kind: "secondary" as const };
  expect(quietMergeOf(primary, { oneTap: false }).kind).toBe("secondary");
  expect(quietMergeOf(primary, { oneTap: true })).toBe(primary);
  expect(quietMergeOf(primary, undefined)).toBe(primary);
  expect(quietMergeOf(secondary, { oneTap: false })).toBe(secondary);
  const other = { id: "task.approve", kind: "primary" as const };
  expect(quietMergeOf(other, { oneTap: false })).toBe(other);
 });

 it("quietMergeWhileChecking is the Checking ask with Code's Merge, nothing else", () => {
  expect(quietMergeWhileChecking(checking())).toBe(true);
  expect(quietMergeWhileChecking(view({ action: undefined, mergeAsk: CHECKING_ASK }))).toBe(false);
  expect(quietMergeWhileChecking(view({ action: QUIET_MERGE, mergeAsk: { state: "partly", ask: "Review before merging", oneTap: false, openLabel: "Review and merge" } }))).toBe(false);
  expect(quietMergeWhileChecking(view({ action: QUIET_MERGE }))).toBe(false);
 });
});

describe("Today and the lists", () => {
 const row = (mergeAsk: unknown, action: Record<string, unknown> = { ...QUIET_MERGE, binding: { revision: 3 } }) => {
  const raw = rowFixture("m1aaaaaaaaaaaaaaaaaa", viewFixture("m1", { status: "needs_you", stage: "pull_request", title: "Fix date parsing in reports", move: { who: "you" }, wait: { code: "READY_TO_MERGE" } as never, headline: CHECKING_HEADLINE, action: action as never, mergeAsk: mergeAsk as never }),
   { pullRequests: [{ number: 41, url: "https://github.com/acme/reports-api/pull/41", state: "open", repository: "acme/reports-api" }] });
  return todayOf([readTask(raw)!], new Date(NOW)).needsYou[0]!;
 };

 it("a Checking row asks to open the task, keeps Merge secondary, and is never one press", () => {
  const withMerge = row(CHECKING_ASK);
  expect(withMerge.ask).toBe("Checking this pull request");
  expect(withMerge.openLabel).toBe("Open the task");
  expect(withMerge.action?.kind).toBe("secondary");
  expect(withMerge.direct).toBeUndefined();
 });

 it("a primary Merge beside a not-one-press ask is drawn secondary on the row too", () => {
  expect(row(CHECKING_ASK, { ...QUIET_MERGE, kind: "primary", binding: { revision: 3 } }).action?.kind).toBe("secondary");
  expect(row({ state: "proven", ask: "Merge the pull request", oneTap: true, openLabel: "Merge" }, { id: "task.merge", label: "Merge", allowed: true, kind: "primary", binding: { revision: 3 } }).action?.kind).toBe("primary");
 });
});
