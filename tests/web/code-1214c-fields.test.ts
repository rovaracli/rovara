// @vitest-environment jsdom
// Batch 1214c: the web draws the new Code fields as Code says them. A pull request whose only unproven rows are implementation details says "Ready to merge · 5 of 5 behaviours proven (1 implementation detail not proven)" (Code's headline, drawn as sent),
// keeps the routine card (the primary Merge, no tick), and a "Not proven" row that is an implementation detail carries Code's note "implementation detail: does not decide the parent" where it is read.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { MergeProofList } from "../../packages/ui/src/screens/task-view/parts.js";
import { isImplementationDetail, proofFigures, proofLine, proofSummaryWords, proofTone, requirementNotes } from "../../packages/ui/src/screens/task-view/words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const NOTE = "implementation detail: does not decide the parent";
const HEADLINE = "Ready to merge · 5 of 5 behaviours proven (1 implementation detail not proven)";
const view = (over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS["mock-06-ready-to-merge"], ...over }); if (read === undefined) throw new Error("does not read"); return read; };
const proven = (id: string) => ({ id, text: `Behaviour ${id}`, status: "proven", state: "proven", evidence: [{ kind: "check", label: "unit test", link: "" }], provenBy: "test" });
const detail = { id: "1.3", text: "It calls the shared helper", status: "not_proven", state: "not_proven", evidence: [], reason: "Not proven: no check covers it", notes: [NOTE], implementationDetail: true };
const withDetail = () => view({
 headline: HEADLINE, action: { id: "task.merge", label: "Merge", allowed: true, kind: "primary" }, mergeAsk: { state: "proven", ask: "Merge the pull request", oneTap: true, openLabel: "Merge" },
 proof: { level: "proven", requirements: ["1", "1.1", "1.2", "2", "3"].map(proven).concat([detail as never]), checks: [], pictures: [], notChecked: [] },
 mergeApproval: { couldNotCheck: 0, failed: 0, fields: [], notProven: [{ id: "1.3", text: detail.text, state: "not_proven", reason: detail.reason }] } });

function draw(shown: OneTaskView) {
 const fake = fakeHost(async () => ({ status: 200, body: {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-14T20:00:00.000Z") } as never)))));
}

describe("Code's implementation-detail words reach the page", () => {
 it("the structural flag and the note survive the parse, and the page reads them", () => {
  const shown = withDetail(), row = shown.proof.requirements.find(requirement => requirement.id === "1.3")!;
  expect(isImplementationDetail(row)).toBe(true);
  expect(isImplementationDetail(shown.proof.requirements[0]!)).toBe(false);
  expect(requirementNotes(row)).toEqual([NOTE]);
 });

 it("the merge card keeps the routine Ready to merge card and draws Code's headline whole", () => {
  draw(withDetail());
  expect(screen.getByTestId("task-view-kicker").textContent).toBe("Ready to merge");
  expect(screen.getByText(HEADLINE)).toBeTruthy();
  expect(screen.queryByTestId("merge-accept-unchecked")).toBeNull();
 });

 it("the Not proven row of an implementation detail says why it does not decide; a plain not-proven row says nothing extra", () => {
  const shown = withDetail();
  renderUi(h(MantineDesktopArea, { children: h(MergeProofList, { view: shown, onProof: () => undefined }) }));
  expect(within(screen.getByTestId("merge-not-proven")).getByTestId("merge-detail-note").textContent).toBe(NOTE);
  cleanup();
  const plain = view({ ...withDetail(), proof: { level: "partly", requirements: [proven("1"), { ...detail, implementationDetail: undefined, notes: [] }], checks: [], pictures: [], notChecked: [] } });
  renderUi(h(MantineDesktopArea, { children: h(MergeProofList, { view: plain, onProof: () => undefined }) }));
  expect(screen.queryByTestId("merge-detail-note")).toBeNull();
 });
 it("the Proof line agrees with the merge card's headline: the implementation detail is said apart, not counted as not proven", () => {
  const shown = withDetail();
  expect(proofLine(shown.proof)).toBe("Proven 5 of 5 · 1 implementation detail not proven");
  expect(proofTone(shown.proof)).toBe("ok");
  expect(proofSummaryWords(shown.proof)).toBe("5 of 5 requirements are proven. 1 implementation detail not proven.");
  expect(proofFigures(shown.proof, []).find(figure => figure.key === "proven")).toMatchObject({ big: "5 of 5 proven", small: "1 implementation detail not proven" });
  draw(shown);
  expect(screen.getByTestId("merge-proof").textContent).toContain("Proof · Proven 5 of 5 · 1 implementation detail not proven");
 });

 it("a detail beside a requirement that is really not proven keeps every row counted, as Code's merge standing does", () => {
  const mixed = withDetail().proof, other = { ...proven("4"), status: "not_proven", state: "not_proven", evidence: [] };
  const shown = view({ proof: { ...mixed, requirements: [...mixed.requirements.filter(requirement => requirement.id !== "3"), other] } });
  expect(proofLine(shown.proof)).toBe("Proven 4 of 6 · 2 not proven");
  expect(proofLine(view({ proof: { level: "proven", requirements: [proven("1"), proven("2")], checks: [], pictures: [], notChecked: [] } }).proof)).toBe("Proven 2 of 2");
 });
});
