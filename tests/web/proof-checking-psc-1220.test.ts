// @vitest-environment jsdom
// Batch PS-C (DEEP-CHECK 1220 Issue 3c, Code #2307): while a task's results are still coming in, the card says Checking, never "couldn't check". The fifth proof state, `checking`, is Code's: Cloud draws it in a neutral tone on the compact
// proof line, the proof banner, the Proof tab and the Today work-list row, and leaves the merge card as it was (Merge folds Checking back into Couldn't check, as Code does with `proofMergeCounts`). A final couldn't-check still reads
// Couldn't check; a record from an older Code (no `checking` anywhere) reads exactly as before.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { PROOF_SHOWN_STATES, PROOF_SHOWN_WORDS, parseTaskView, proofCountLine, proofMergeCounts, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { todayOf } from "../../packages/ui/src/api/today.js";
import { readTask } from "../../packages/ui/src/api/work-read.js";
import { TodayRowView } from "../../packages/ui/src/screens/today/TodayRowView.js";
import { ProofColumn } from "../../packages/ui/src/screens/task-view/parts.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { requirementResult } from "../../packages/ui/src/screens/task-view/proof-how.js";
import { proofCounts, proofFigures, proofLine, proofLinesOf, proofSummaryWords, proofTone } from "../../packages/ui/src/screens/task-view/words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { NOW, rowFixture, viewFixture } from "./support/today-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const RUNNING = "its checks are still running";
const REVIEWING = "Rovara's test is being reviewed";
const evidence = [{ kind: "check", label: "unit test", link: "" }];
const proven = (id: string) => ({ id, text: `Behaviour ${id}`, status: "proven", state: "proven", evidence, provenBy: "test" });
const checking = (id: string, reason = RUNNING) => ({ id, text: `Behaviour ${id}`, status: "not_checked", state: "checking", reason, evidence: [] });
const couldNot = (id: string, reason = "the app did not start") => ({ id, text: `Behaviour ${id}`, status: "not_checked", state: "could_not_check", reason, evidence: [] });
const failed = (id: string) => ({ id, text: `Behaviour ${id}`, status: "not_proven", state: "failed", reason: "a check failed", evidence: [] });
const proofOf = (requirements: unknown[], over: Record<string, unknown> = {}) => ({ level: "partly_proven", requirements, checks: [], pictures: [], notChecked: [], ...over });
const view = (proof: unknown, over: Record<string, unknown> = {}, base = "mock-08-working"): OneTaskView => { const read = parseTaskView({ ...VIEWS[base], proof, ...over }); if (read === undefined) throw new Error("does not read"); return read; };
const midRun = () => proofOf([proven("1"), proven("2"), checking("3"), checking("4"), checking("5", REVIEWING)], { notChecked: [] });

function draw(shown: OneTaskView) {
 const fake = fakeHost(async () => ({ status: 200, body: {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-11T17:00:00.000Z") })))));
}
const COULDNT = /couldn'?t (be )?check/iu;

describe("mid-run: the card shows Checking, never couldn't check", () => {
 it("the vendored contracts carry the fifth state and Code's words", () => {
  expect(PROOF_SHOWN_STATES).toContain("checking");
  expect(PROOF_SHOWN_WORDS.checking).toBe("Checking");
 });

 it("the compact line is Code's count line, with HOW folded in: no stray 'Proven: test.' and no couldn't check", () => {
  const shown = view(midRun());
  draw(shown);
  const text = screen.getByTestId("task-view-box").textContent ?? "";
  expect(text).toContain(proofCountLine(shown.proof));
  expect(proofCountLine(shown.proof)).toBe("Still checking: results for 2 of 5 requirements · 2 proven by test");
  expect(text).not.toContain("Proven: test");
  expect(screen.queryByTestId("task-view-how")).toBeNull();
  expect(text).not.toMatch(COULDNT);
 });

 it("the compact line of a finished proof also loses the stray fragment", () => {
  const shown = view(proofOf([proven("1"), proven("2"), couldNot("3")]));
  draw(shown);
  const text = screen.getByTestId("task-view-box").textContent ?? "";
  expect(text).toContain("Proven 2 of 3 by test · 1 couldn't check");
  expect(text).not.toContain("Proven: test");
 });

 it("the proof box (banner and lines) reads Checking in a neutral tone, and counts no row as couldn't check", () => {
  const shown = view(midRun());
  const counts = proofCounts(shown.proof);
  expect(counts).toMatchObject({ proven: 2, checking: 3, could_not_check: 0, total: 5 });
  expect(proofLine(shown.proof)).toBe("Still checking: results for 2 of 5 requirements · 2 proven by test");
  expect(proofTone(shown.proof)).toBe("neutral");
  expect(proofSummaryWords(shown.proof)).toBe("2 of 5 requirements are proven. 3 are still being checked.");
  expect(proofLinesOf(shown.proof).find(line => line.key === "checking-3")).toMatchObject({ mark: "checking", text: `Requirement 3 is being checked: ${RUNNING}.` });
  expect(proofFigures(shown.proof, []).find(figure => figure.key === "proven")).toMatchObject({ big: "2 of 5 proven", small: "3 checking" });
  renderUi(h(MantineDesktopArea, null, h(ProofColumn, { proof: shown.proof })));
  const banner = screen.getByTestId("task-view-proof-banner");
  expect(banner.getAttribute("data-tone")).toBe("neutral");
  expect(banner.textContent).toBe("Still checking: results for 2 of 5 requirements · 2 proven by test");
  expect(screen.getByTestId("task-view-proof-column").textContent).not.toMatch(COULDNT);
 });

 it("a failure is always said first and keeps the red tone, even with results still coming in", () => {
  const proof = view(proofOf([proven("1"), failed("2"), checking("3")])).proof;
  expect(proofTone(proof)).toBe("bad");
  expect(proofLine(proof)).toContain("1 failed");
  expect(proofLine(proof)).not.toMatch(COULDNT);
 });

 it("the Proof tab row says Checking and Code's reason; its chip is neutral, not the warning of Couldn't check", () => {
  const rows = view(midRun()).proof.requirements;
  expect(requirementResult(rows[2]!)).toEqual({ state: "checking", word: "Checking", sentence: RUNNING });
  expect(requirementResult(rows[4]!)).toEqual({ state: "checking", word: "Checking", sentence: REVIEWING });
  draw(view(midRun()));
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Proof" }));
  fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
  const results = screen.getAllByTestId("requirement-why").map(node => node.closest("span")?.parentElement?.textContent ?? "");
  expect(results.length).toBeGreaterThanOrEqual(3);
  for (const text of results) expect(text).not.toMatch(COULDNT);
  expect(results.some(text => text.includes(`Checking: ${RUNNING}`))).toBe(true);
  expect(results.some(text => text.includes(`Checking: ${REVIEWING}`))).toBe(true);
  expect(screen.getByTestId("proof-summary-words").textContent).toContain("3 are still being checked");
  expect(screen.getByTestId("proof-summary-words").textContent).not.toMatch(COULDNT);
 });
});

describe("a final couldn't-check is still couldn't-check", () => {
 it("a check that could not run reads Couldn't check on the row, the line and the banner", () => {
  const proof = view(proofOf([proven("1"), couldNot("2")])).proof;
  expect(requirementResult(proof.requirements[1]!)).toEqual({ state: "could_not_check", word: "Couldn't check", sentence: "the app did not start" });
  expect(proofLine(proof)).toBe("Proven 1 of 2 · 1 couldn't check");
  expect(proofTone(proof)).toBe("attention");
  expect(proofCounts(proof)).toMatchObject({ could_not_check: 1, checking: 0 });
  expect(proofSummaryWords(proof)).toBe("1 of 2 requirements are proven. 1 couldn't be checked.");
  expect(proofCountLine(proof)).toBe("Proven 1 of 2 by test · 1 couldn't check");
 });

 it("Checking and a final couldn't-check side by side stay two different counts", () => {
  const proof = view(proofOf([proven("1"), checking("2"), couldNot("3")])).proof;
  expect(proofCounts(proof)).toMatchObject({ checking: 1, could_not_check: 1 });
  expect(proofLine(proof)).toContain("1 couldn't check");
  expect(proofLine(proof)).toContain("Still checking: results for 2 of 3 requirements");
 });
});

describe("an old Code with no `checking` falls back correctly", () => {
 it("a record with no checking row reads as it always did", () => {
  const proof = view(proofOf([proven("1"), couldNot("2"), { id: "3", text: "x", status: "not_proven", evidence: [] }])).proof;
  expect(proofCounts(proof)).toMatchObject({ proven: 1, could_not_check: 1, not_proven: 1, checking: 0, total: 3 });
  expect(proofLine(proof)).toBe("Proven 1 of 3 · 1 not proven · 1 couldn't check");
  expect(proofTone(proof)).toBe("attention");
 });

 it("a row an older Code sends as Couldn't check with the review reason keeps its review wording; a status-only row falls back to its status", () => {
  const waiting = view(proofOf([couldNot("1", REVIEWING)])).proof.requirements[0]!;
  expect(requirementResult(waiting).word).toContain("Checking: Rovara's test is waiting for its independent review");
  const bare = view(proofOf([{ id: "1", text: "x", status: "not_checked", evidence: [] }])).proof;
  expect(proofCounts(bare)).toMatchObject({ not_proven: 1, checking: 0 });
 });

 it("the merge counts fold Checking into couldn't check, so the merge card sees the old reading", () => {
  const proof = view(midRun()).proof;
  expect(proofMergeCounts(proof)).toMatchObject({ couldNotCheck: 3, proven: 2, total: 5 });
 });

 it("the merge card is unchanged mid-run: Merge still asks for the tick for the rows not in yet", () => {
  const shown = view(proofOf([proven("1"), checking("2")]), { mergeAsk: { state: "proven", ask: "Merge the pull request", oneTap: false, openLabel: "Merge" } }, "mock-06-ready-to-merge");
  draw(shown);
  expect(screen.getByTestId("merge-accept-unchecked").textContent).toContain("1");
 });
});

describe("the work-list row (Today)", () => {
 const rowWith = (counts: Record<string, number>) => {
  const merge = readTask(rowFixture("t2aaaaaaaaaaaaaaaaaa", { ...viewFixture("t2", { status: "needs_you", stage: "pull_request", headline: "Ready to merge.", move: { who: "you" }, wait: { code: "READY_TO_MERGE" } }), rowProof: { level: "partly_proven", counts } } as never));
  const rows = todayOf([merge!], new Date(NOW)).needsYou;
  const fake = fakeHost();
  renderUi(h(AppHostProvider, { host: fake.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, {}, h(MantineDesktopArea, null, ...rows.map(row => h(TodayRowView, { key: row.id, row })))) }) }));
  return within(screen.getByTestId("today-proof-counts")).getAllByRole("listitem");
 };

 it("a row with results still coming in shows a neutral Checking chip and does not call them couldn't check", () => {
  const chips = rowWith({ total: 5, proven: 2, notProven: 0, couldNotCheck: 0, failed: 0, checking: 3 });
  expect(chips.map(item => item.textContent)).toEqual(["Proven 2", "Not proven 0", "Checking 3", "Couldn't check 0", "Failed 0"]);
  expect(chips.find(item => item.getAttribute("data-state") === "checking")?.style.color).toBe("var(--rv-text-muted)");
  expect(chips.find(item => item.getAttribute("data-state") === "couldNotCheck")?.style.color).not.toBe("var(--rv-status-needs-you)");
 });

 it("a row from an older Code (no checking) shows the four chips it always showed", () => {
  const chips = rowWith({ total: 3, proven: 2, notProven: 1, couldNotCheck: 0, failed: 0 });
  expect(chips.map(item => item.textContent)).toEqual(["Proven 2", "Not proven 1", "Couldn't check 0", "Failed 0"]);
 });

 it("a row still checking is not ranked as fully proven", () => {
  const read = (id: string, counts: Record<string, number>) => readTask(rowFixture(id, { ...viewFixture(id.slice(0, 2), { status: "needs_you", stage: "pull_request", headline: "Ready to merge.", move: { who: "you" }, wait: { code: "READY_TO_MERGE" } }), rowProof: { level: "partly_proven", counts } } as never))!;
  const rows = todayOf([read("t2aaaaaaaaaaaaaaaaaa", { total: 2, proven: 1, notProven: 0, couldNotCheck: 0, failed: 0, checking: 1 }), read("t3aaaaaaaaaaaaaaaaaa", { total: 2, proven: 2, notProven: 0, couldNotCheck: 0, failed: 0 })], new Date(NOW)).needsYou;
  expect(rows.map(row => row.id)[0]).toBe("t3aaaaaaaaaaaaaaaaaa");
 });
});
