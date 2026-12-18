// @vitest-environment jsdom
// Batch WP: the Proof header counts the same behaviours the merge card counts. When the only rows not proven are implementation details, Code's card says "Proven: 1 of 1 behaviour (1 implementation detail not proven)" (Code #2272),
// so the page's Proof header (the banner line, the summary sentence, the first figure of the Proof tab and the merge box's Proof line) says "1 of 1" and names the detail apart, never "1 of 2". A normal proof (nothing flagged) still counts every row.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, mergeDecidingCounts, type OneTaskView, type ProofSummary } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { proofFigures, proofLine, proofSummaryWords, proofTone } from "../../packages/ui/src/screens/task-view/words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const NOTE = "implementation detail: does not decide the parent";
const proven = (id: string) => ({ id, text: `Behaviour ${id}`, status: "proven", state: "proven", evidence: [{ kind: "check", label: "unit test", link: "" }], provenBy: "test" });
const unproven = (id: string, over: Record<string, unknown> = {}) => ({ id, text: `Row ${id}`, status: "not_proven", state: "not_proven", evidence: [], reason: "Not proven: no check covers it", ...over });
const detail = (id: string) => unproven(id, { notes: [NOTE], implementationDetail: true });
const proofOf = (requirements: unknown[], over: Record<string, unknown> = {}) => ({ level: "partly_proven", requirements, checks: [], pictures: [], notChecked: [], ...over });
const view = (proof: unknown, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS["mock-06-ready-to-merge"], proof, ...over }); if (read === undefined) throw new Error("does not read"); return read; };

function draw(shown: OneTaskView) {
 const fake = fakeHost(async () => ({ status: 200, body: {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-17T20:00:00.000Z") } as never)))));
}
const figure = (proof: ProofSummary) => proofFigures(proof, []).find(each => each.key === "proven");

describe("the Proof header when only implementation details are not proven", () => {
 it("one behaviour proven and one detail not proven: every Proof count says 1 of 1 and names the detail apart", () => {
  const proof = view(proofOf([proven("1"), detail("1.1")])).proof;
  expect(proofLine(proof)).toBe("Proven 1 of 1 · 1 implementation detail not proven");
  expect(proofSummaryWords(proof)).toBe("1 of 1 requirement is proven. 1 implementation detail not proven.");
  expect(figure(proof)).toMatchObject({ big: "1 of 1 proven", small: "1 implementation detail not proven" });
  expect(proofTone(proof)).toBe("ok");
 });

 it("the counts are the ones Code's merge standing reads (mergeDecidingCounts), for one detail, several details, and a passed check beside them", () => {
  for (const [requirements, checks] of [
   [[proven("1"), detail("1.1")], []],
   [[proven("1"), proven("2"), detail("2.1"), detail("2.2")], []],
   [[proven("1"), detail("1.1")], [{ name: "unit tests", result: "pass" }]],
  ] as const) {
   const proof = view(proofOf([...requirements], { checks: [...checks] })).proof, deciding = mergeDecidingCounts(proof);
   expect(proofLine(proof).startsWith(`Proven ${String(deciding.proven)} of ${String(deciding.total)}`)).toBe(true);
   expect(figure(proof)?.big).toBe(`${String(deciding.proven)} of ${String(deciding.total)} proven`);
  }
  expect(proofLine(view(proofOf([proven("1"), detail("1.1"), detail("1.2")])).proof)).toBe("Proven 1 of 1 · 2 implementation details not proven");
 });

 it("the page draws it: the Proof tab's summary and figure, and the merge box's Proof line, none says 1 of 2", () => {
  draw(view(proofOf([proven("1"), detail("1.1")]), { headline: "Ready to merge · 1 of 1 behaviour proven (1 implementation detail not proven)", mergeAsk: { state: "proven", ask: "Merge the pull request", oneTap: true, openLabel: "Merge" } }));
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Proof" }));
  fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
  expect(screen.getByTestId("proof-summary-words").textContent).toBe("1 of 1 requirement is proven. 1 implementation detail not proven.");
  expect(screen.getByTestId("proof-figures").textContent).toContain("1 of 1 proven");
  expect(screen.getByTestId("proof-figures").textContent).not.toContain("1 of 2");
  expect(screen.getByTestId("merge-proof").textContent).toContain("Proof · Proven 1 of 1 · 1 implementation detail not proven");
  expect(document.body.textContent).not.toContain("1 of 2");
 });
});

describe("the Proof header of a normal proof counts every row", () => {
 it("a plain not-proven row (nothing flagged) is counted and named, as before", () => {
  const proof = view(proofOf([proven("1"), unproven("2")])).proof;
  expect(proofLine(proof)).toBe("Proven 1 of 2 · 1 not proven");
  expect(proofSummaryWords(proof)).toBe("1 of 2 requirements are proven. 1 is not proven.");
  expect(figure(proof)).toMatchObject({ big: "1 of 2 proven", small: "1 not proven" });
  expect(proofTone(proof)).toBe("attention");
 });

 it("a detail beside a row that is really not proven (or failed) keeps every row counted: the standing asks something, so the card does too", () => {
  const notProven = view(proofOf([proven("1"), detail("1.1"), unproven("2")])).proof;
  expect(proofLine(notProven)).toBe("Proven 1 of 3 · 2 not proven");
  const failed = view(proofOf([proven("1"), detail("1.1"), unproven("2", { state: "failed" })])).proof;
  expect(proofLine(failed)).toBe("Proven 1 of 3 · 1 failed · 1 not proven");
  expect(proofTone(failed)).toBe("bad");
 });

 it("all proven says nothing about details; a record with no flag reads as an older Code sent it", () => {
  expect(proofLine(view(proofOf([proven("1"), proven("2")], { level: "proven" })).proof)).toBe("Proven 2 of 2");
  expect(figure(view(proofOf([proven("1"), unproven("1.1", { notes: [NOTE] })])).proof)).toMatchObject({ big: "1 of 2 proven", small: "1 not proven" });
 });
});
