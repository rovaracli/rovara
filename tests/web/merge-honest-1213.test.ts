// @vitest-environment jsdom
// Owner go 2026-12-13 (FABLE-REVIEW-1213B-UIUX U2 to U5, U9 to U11; INTENT I-14): work that is not fully proven is never drawn as a routine merge. Code's ONE merge ask table sends `mergeAsk` and the action's `kind`; Today, the task page and
// the lists draw them and decide nothing of their own. The merge card shows the proof ONCE (the left part), with the tick and Merge in the decision column on the first screen; the strings that read badly are fixed; the request and the pull request are
// near the top; a stop is said once; one status vocabulary.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { STATUS_LABEL, parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage, firstTab } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { TodayRowView } from "../../packages/ui/src/screens/today/TodayRowView.js";
import { askOf, todayOf } from "../../packages/ui/src/api/today.js";
import { GROUPS, readTask } from "../../packages/ui/src/api/work-read.js";
import { fixerWords, passedNotProof, proofCounts, proofLinesOf } from "../../packages/ui/src/screens/task-view/words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { NOW, rowFixture, viewFixture } from "./support/today-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], ...over });if (read === undefined) throw new Error(name + " does not read");return read; };
function draw(shown: OneTaskView) {
 const fake = fakeHost(async request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-11T20:00:00.000Z") } as never)))));
 return fake;
}
const req = (id: string, state: "proven" | "not_proven" | "could_not_check" | "failed", extra: Record<string, unknown> = {}) => ({ id, text: `Requirement ${id}`, status: state === "proven" ? "proven" : "not_proven", state, evidence: state === "proven" ? [{ kind: "check", label: "unit test", link: "" }] : [], ...(state === "proven" ? { provenBy: "test" } : {}), ...extra });
const NOT_PROVEN_REASON = "Not proven: Rovara could not link any test to this requirement. Ask for a test that checks it, or accept it unproven.";
const TICK = { id: "accept_unchecked", kind: "tick", label: "I accept that these 3 requirements are not proven", required: true, value: "3" };
const MERGE = { id: "task.merge", label: "Merge", allowed: true, kind: "secondary", confirm: "Merging puts the code in main. It does not deploy it." };
// What Code sends for a pull request with 3 requirements and none proven: the table's headline, the secondary Merge, the ask, and the one list of what is not proven.
const unproven = (over: Record<string, unknown> = {}) => view("mock-06-ready-to-merge", {
 headline: "Review needed: 0 of 3 requirements proven. Read the proof, then merge, ask for changes, or close.", action: MERGE,
 mergeAsk: { state: "none", ask: "Review before merging", oneTap: false, openLabel: "Review and merge" },
 proof: { level: "not_proven", requirements: [req("1", "not_proven", { reason: NOT_PROVEN_REASON }), req("2", "not_proven", { reason: "Not proven: no check covers it", reviewerWords: "the example only uses spaces" }), req("3", "not_proven")], checks: [{ name: "Unit tests", result: "pass", link: "" }], pictures: [], notChecked: [], candidate: { repos: ["orders-web"], files: 3, plus: 84, minus: 2, setupFilesExcluded: 0 } },
 mergeApproval: { couldNotCheck: 0, notProvenCount: 3, failed: 0, fields: [TICK], form: [TICK], summary: { counts: { total: 3, proven: 0, notProven: 3, couldNotCheck: 0, failed: 0 }, safe: "Look before you merge.", tone: "check" },
  notProven: [{ id: "1", text: "Requirement 1", state: "not_proven", reason: NOT_PROVEN_REASON }, { id: "2", text: "Requirement 2", state: "not_proven", reason: "Not proven: no check covers it", reviewerWords: "the example only uses spaces" }, { id: "3", text: "Requirement 3.", state: "not_proven" }] },
 ...over });
const proven = () => view("mock-06-ready-to-merge", { headline: "Ready to merge: review the pull request and merge it.", action: { id: "task.merge", label: "Merge", allowed: true, kind: "primary" }, mergeAsk: { state: "proven", ask: "Merge the pull request", oneTap: true, openLabel: "Merge" },
 proof: { level: "proven", requirements: [req("1", "proven"), req("2", "proven")], checks: [], pictures: [], notChecked: [] }, mergeApproval: { couldNotCheck: 0, failed: 0, fields: [] } });
const variantOf = (button: HTMLElement): string | null => /rv-button-(primary|secondary|quiet)/u.exec(button.className)?.[1] ?? button.getAttribute("data-rv-button-variant");

describe("the merge card draws Code's ask: unproven work is not a routine merge", () => {
 it("not fully proven: Review before merging, Code's headline, a Merge that is not the blue button", () => {
  draw(unproven());
  expect(screen.getByTestId("task-view-kicker").textContent).toBe("Review before merging");
  expect(screen.getByText(/^Review needed: 0 of 3 requirements proven\./u)).toBeTruthy();
  expect(screen.queryByText(/Ready to merge/u)).toBeNull();
  const merge = within(screen.getByTestId("task-view-decision")).getByRole("button", { name: "Merge" });
  expect(variantOf(merge)).toBe("secondary");
 });

 it("fully proven keeps the routine card: Ready to merge and the primary Merge", () => {
  draw(proven());
  expect(screen.getByTestId("task-view-kicker").textContent).toBe("Ready to merge");
  expect(variantOf(within(screen.getByTestId("task-view-decision")).getByRole("button", { name: "Merge" }))).toBe("primary");
 });

 it("an older Code that sends no kind and no mergeAsk keeps its old card: the one action is the primary", () => {
  draw(view("mock-06-ready-to-merge"));
  expect(variantOf(within(screen.getByTestId("task-view-decision")).getByRole("button", { name: /Merge/u }))).toBe("primary");
 });

 it("beside a failed requirement Code's \"Ask Rovara to fix\" is the primary button and Merge is the quiet one", () => {
  const fix = { id: "work.send-back", label: "Ask Rovara to fix", allowed: true, kind: "primary" };
  draw(unproven({ headline: "Not safe to merge yet: 1 requirement failed. Ask Rovara to fix it, or merge and say why.", action: { ...MERGE, label: "Merge anyway" }, mergeAsk: { state: "failed", ask: "A requirement failed", oneTap: false, openLabel: "Review" },
   mergeApproval: { couldNotCheck: 0, failed: 1, fields: [{ id: "failed_reason", kind: "text", label: "Why is it OK to merge with a failed requirement?", required: true, min: 10, max: 500 }], askToFix: fix, notProven: [{ id: "1", text: "Requirement 1", state: "failed", reason: "Failed: the test failed" }] } }));
  const side = within(screen.getByTestId("task-view-decision"));
  expect(variantOf(side.getByRole("button", { name: "Ask Rovara to fix" }))).toBe("primary");
  expect(variantOf(side.getByRole("button", { name: "Merge anyway" }))).toBe("secondary");
 });
});

describe("the merge card shows the proof once, and the tick and Merge on the first screen", () => {
 it("the not-proven rows are in the left part, each once, with the fixed words; the decision column holds the tick and the buttons", () => {
  draw(unproven());
  const left = screen.getByTestId("merge-proof"), side = screen.getByTestId("task-view-decision");
  expect(within(left).getAllByRole("listitem")).toHaveLength(3);
  expect(left.textContent).toContain("Not proven: Rovara could not link any test to this requirement.");
  // The old joins: "<text>.: Not proven. the test ..." and a sentence that starts in lower case.
  expect(left.textContent).not.toMatch(/\.: Not proven/u);
  expect(left.textContent).toContain("Requirement 3.");
  expect(within(side).queryByTestId("task-view-proof-column")).toBeNull();
  expect(within(side).queryByTestId("merge-proof")).toBeNull();
  expect(within(side).getByRole("checkbox")).toBeTruthy();
  expect(within(side).getByRole("button", { name: "Merge" })).toBeTruthy();
  expect(within(side).getByRole("button", { name: "Ask for changes" })).toBeTruthy();
  // One count: the headline says "0 of 3"; the card does not say it again.
  expect(screen.queryByTestId("task-view-proof-banner")).toBeNull();
  expect(document.body.textContent?.match(/0 of 3/gu)?.length).toBe(1);
 });

 it("the reviewer's own words sit behind a fold marked as the AI reviewer's, never as the reason", () => {
  draw(unproven());
  const fold = screen.getByTestId("proof-why");
  expect(fold.tagName).toBe("DETAILS");
  expect(within(fold).getByText(/AI reviewer's words/u)).toBeTruthy();
  expect(within(fold).getByTestId("proof-why-words").textContent).toBe("the example only uses spaces");
  expect(screen.getByTestId("merge-proof").textContent).toContain("Not proven: No check covers it.");
 });

 it("a pull request that waits to be merged opens on what changed: its proof is already in the card, not open a second time below it", () => {
  expect(firstTab(unproven())).toBe("change");
  expect(firstTab(proven())).toBe("change");
 });

 it("the tick still gates the press: nothing is sent until it is ticked", async () => {
  const fake = draw(unproven());
  const side = within(screen.getByTestId("task-view-decision"));
  fireEvent.click(side.getByRole("button", { name: "Merge" }));
  await waitFor(() => { expect(screen.getByRole("alert").textContent).toMatch(/accept/iu); });
  expect(side.getByRole<HTMLInputElement>("checkbox").checked).toBe(false);
  expect(fake.request.mock.calls.filter(([request]) => request.method === "POST")).toHaveLength(0);
 });
});

describe("the top of the page: the full request, the pull request, the whole title", () => {
 it("shows the request under the title (three lines, Show all) and the pull request link beside the cost", () => {
  const long = "Show each order's status as a coloured badge in the list.\n" + "line two\nline three\nline four\nline five";
  draw(unproven({ asked: long, title: "Show each order's status as a coloured badge on the orders page and in the export file too" }));
  const asked = screen.getByTestId("task-view-asked");
  expect(asked.textContent).toContain("Show each order's status as a coloured badge");
  expect(within(asked).getByRole("button", { name: "Show all" })).toBeTruthy();
  fireEvent.click(within(asked).getByRole("button", { name: "Show all" }));
  expect(within(asked).getByRole("button", { name: "Show less" })).toBeTruthy();
  const pr = screen.getByTestId("task-view-pr-link");
  expect(pr.textContent).toMatch(/Pull request #8/u);
  expect(within(pr).getByRole("link").getAttribute("href")).toMatch(/^https:\/\/github\.com\//u);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Show each order's status as a coloured badge on the orders page and in the export file too");
 });

 it("does not repeat the request when it is the title", () => {
  draw(unproven({ asked: "Add CSV export to the orders page", title: "Add CSV export to the orders page" }));
  expect(screen.queryByTestId("task-view-asked")).toBeNull();
 });
});

describe("words that read badly are fixed", () => {
 it("seven more requirements are not proven, one more is not proven", () => {
  const proof = (count: number) => ({ level: "not_proven" as const, requirements: Array.from({ length: count }, (_, index) => req(String(index + 1), "not_proven")) as never, checks: [], pictures: [], notChecked: [] });
  expect(proofLinesOf(proof(10)).find(line => line.key === "not_proven-more")?.text).toBe("7 more requirements are not proven.");
  expect(proofLinesOf(proof(4)).find(line => line.key === "not_proven-more")?.text).toBe("1 more requirement is not proven.");
 });

 it("a pass is not proof: said as a sentence of its own", () => {
  const counts = proofCounts({ requirements: [req("1", "not_proven"), req("2", "not_proven")] as never });
  expect(passedNotProof(counts)).toBe("Passing is not proof: none of them was shown to fail without the change.");
  const lines = proofLinesOf({ level: "not_proven", requirements: [req("1", "not_proven")] as never, checks: [{ name: "a", result: "pass", link: "" }, { name: "b", result: "pass", link: "" }, { name: "c", result: "pass", link: "" }, { name: "d", result: "pass", link: "" }], pictures: [], notChecked: [] });
  expect(lines.find(line => line.key === "checks")?.text).toBe("4 checks passed. Passing is not proof: none of them was shown to fail without the change.");
 });

 it("who can fix a stop: never \"you\" for a fault on Rovara's side", () => {
  expect(fixerWords("rovara", { who: "you" })).toBe("Rovara. You can retry; if it stops again, send us the reference");
  expect(fixerWords("rovara", { who: "rovara" })).toBe("Rovara (it retries first)");
  expect(fixerWords("requester", { who: "you" })).toBe("you");
  expect(fixerWords("admin", { who: "person", person: { id: "p", name: "Dana" } })).toBe("an admin");
  // With a reference to send (a Rovara fault) the retry and reference words stay; with none (1215c) it says just Rovara.
  draw(view("stopped-platform", { move: { who: "you" } }));
  expect(screen.getByTestId("task-view-stop").textContent).toContain("Who can fix it: Rovara. You can retry; if it stops again, send us the reference.");
  expect(screen.getByTestId("task-view-stop").textContent).not.toContain("Who can fix it: you");
  cleanup();
  draw(view("stopped-model", { move: { who: "you" } }));
  expect(screen.getByTestId("task-view-stop").textContent).toContain("Who can fix it: Rovara.");
  expect(screen.getByTestId("task-view-stop").textContent).not.toMatch(/send us the reference|retries first/u);
  expect(screen.getByTestId("task-view-stop").textContent).not.toContain("Who can fix it: you");
 });
});

describe("Today and the lists draw Code's ask and never merge unproven work in one press", () => {
 const mergeRow = (mergeAsk: unknown, over: Record<string, unknown> = {}) => rowFixture("m1aaaaaaaaaaaaaaaaaa", viewFixture("m1", {
  status: "needs_you", stage: "pull_request", title: "Fix date parsing in reports", move: { who: "you" }, wait: { code: "READY_TO_MERGE" } as never,
  headline: "Review needed: 0 of 10 requirements proven. Read the proof, then merge, ask for changes, or close.",
  action: { id: "task.merge", label: "Merge", allowed: true, kind: "secondary", binding: { revision: 3 } }, mergeAsk: mergeAsk as never, ...over }),
  { pullRequests: [{ number: 41, url: "https://github.com/acme/reports-api/pull/41", state: "open", repository: "acme/reports-api" }] });
 const rowOf = (raw: ReturnType<typeof mergeRow>) => todayOf([readTask(raw)!], new Date(NOW)).needsYou[0]!;

 it("an unproven merge asks for a review in Code's words, with the table's button words", () => {
  const row = rowOf(mergeRow({ state: "none", ask: "Review before merging", oneTap: false, openLabel: "Review and merge" }));
  expect(row.ask).toBe("Review before merging");
  expect(row.headline).toMatch(/^Review needed: 0 of 10 requirements proven/u);
  expect(row.openLabel).toBe("Review and merge");
  expect(row.direct).toBeUndefined();
 });

 it("a press from the row needs the merge ask's one press too: a row Code marks one-press but whose ask is not fully proven opens the task", () => {
  const needs = { reason: "x", actionId: "task.merge", actionLabel: "Merge" };
  expect(rowOf(mergeRow({ state: "partly", ask: "Review before merging", oneTap: false, openLabel: "Review and merge" }, { needs })).direct).toBeUndefined();
  // A state this build does not know is read as couldn't check, so it never merges from the row whatever one-press the sender put beside it.
  expect(rowOf(mergeRow({ state: "half_proven", ask: "Look", oneTap: true, openLabel: "Look" }, { needs })).direct).toBeUndefined();
  expect(rowOf(mergeRow({ state: "proven", ask: "Merge the pull request", oneTap: true, openLabel: "Merge" }, { needs, action: { id: "task.merge", label: "Merge", allowed: true, binding: { revision: 3 } } })).direct).toBe(true);
 });

 it("a fully proven merge keeps the routine ask", () => {
  const row = rowOf(mergeRow({ state: "proven", ask: "Merge the pull request", oneTap: true, openLabel: "Merge" }, { headline: "Ready to merge: review the pull request and merge it.", action: { id: "task.merge", label: "Merge", allowed: true, binding: { revision: 3 } } }));
  expect(row.ask).toBe("Merge pull request #41");
  expect(row.openLabel).toBeUndefined();
 });

 it("a row Code sent with no merge ask (an older Code) keeps the routine ask and its press as before", () => {
  const raw = mergeRow(undefined, { headline: "Ready to merge." });
  expect(rowOf(raw).ask).toBe("Merge pull request #41");
  expect(askOf(readTask(raw)!.view!, { pullRequests: [] })).toBe("Merge the pull request");
 });

 it("the row's button opens the task as \"Review and merge\"; it is not pressed from the list, and it is not the blue button", () => {
  const row = { ...rowOf(mergeRow({ state: "partly", ask: "Review before merging", oneTap: false, openLabel: "Review and merge" })), direct: undefined };
  const fake = fakeHost(async () => ({ status: 200, body: {} })), client = createQueryClient();
  renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(MemoryRouter, { initialEntries: ["/app"] }, h(Routes, {}, h(Route, { path: "/app", element: h(TodayRowView, { row }) })))))));
  const link = screen.getByTestId("today-action");
  expect(link.textContent).toBe("Review and merge");
  expect(link.getAttribute("href")).toContain("action=task.merge");
  expect(screen.queryByTestId("today-action-direct")).toBeNull();
  expect(screen.getByTestId("today-ask").textContent).toBe("Review before merging");
 });

 it("a stop is said once: its few words as the ask, its cause as the line under it, never both full sentences", () => {
  const stopped = rowFixture("s1aaaaaaaaaaaaaaaaaa", viewFixture("s1", { status: "stopped", stage: "pull_request", move: { who: "you" }, headline: "Stopped. The check \"Tests\" failed, and Rovara could not tell whether it was already failing before this change.",
   stop: { code: "CHECK_FAILING_NEW", params: {}, cause: "The check \"Tests\" failed, and Rovara could not tell whether it was already failing before this change.", short: "a check still fails", fixer: "rovara", action: { id: "step.retry", label: "Run the checks again", allowed: true } } as never }));
  const row = rowOf(stopped);
  expect(row.ask).toBe("Stopped: a check still fails");
  expect(row.headline).toBe("The check \"Tests\" failed, and Rovara could not tell whether it was already failing before this change.");
  expect(`${row.ask} ${row.headline}`.match(/Tests/gu)).toHaveLength(1);
 });
});

describe("one status vocabulary", () => {
 it("the Tasks list groups carry Code's six status words", () => {
  const labels = Object.fromEntries(GROUPS.map(entry => [entry.group, entry.label]));
  expect(labels).toMatchObject({ you: STATUS_LABEL.needs_you, run: STATUS_LABEL.working, others: STATUS_LABEL.waiting, stopped: STATUS_LABEL.stopped, done: `${STATUS_LABEL.done} this week` });
 });
});

describe("K4: the findings accepted for this code are drawn on the merge card (Code's mergeApproval.acceptedFindings)", () => {
 const withAccepted = (acceptedFindings: Record<string, unknown>, over: Record<string, unknown> = {}) => { const base = proven(), approval = { ...(base.mergeApproval as object), acceptedFindings };return view("mock-06-ready-to-merge", { ...base, mergeApproval: approval, ...over }); };
 it("says how many were accepted, how many were security, and who accepted them, in the proof column of the card", () => {
  draw(withAccepted({ count: 2, security: 1, by: ["Maya Chen"] }));
  const line = within(screen.getByTestId("merge-proof")).getByTestId("merge-accepted-findings");
  expect(line.textContent).toBe("2 findings accepted, 1 security · by Maya Chen");
  expect(within(screen.getByTestId("task-view-decision")).queryByTestId("merge-accepted-findings")).toBeNull();
 });
 it("one finding with no security one, and two or three names", () => {
  draw(withAccepted({ count: 1, security: 0, by: ["Maya Chen", "Sam Lee"] }));
  expect(screen.getByTestId("merge-accepted-findings").textContent).toBe("1 finding accepted · by Maya Chen and Sam Lee");
  cleanup();
  draw(withAccepted({ count: 3, security: 3, by: ["A One", "B Two", "C Three"] }));
  expect(screen.getByTestId("merge-accepted-findings").textContent).toBe("3 findings accepted, 3 security · by A One, B Two and C Three");
 });
 it("draws nothing when Code sends none (older Code, or nothing was accepted)", () => {
  draw(proven());
  expect(screen.queryByTestId("merge-accepted-findings")).toBeNull();
 });
});
