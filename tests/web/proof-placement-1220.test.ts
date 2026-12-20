// @vitest-environment jsdom
// Batch PS-C2 (DEEP-CHECK 1220 Issue 2d, Code #2309 and #2310): a placement requirement ("the tests are in test/x.test.js") is proven by the change's own file list, and the row says so in Code's words:
// "Proven: the change adds <path>" (or "edits" when the file was there before). Cloud draws Code's `provenByWordFor` with the requirement's `placedPaths` / `placedEdited`; it keeps no wording of its own, and a placement row never reads as
// a plain "Proven" or as a way this page cannot name.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { PROVEN_BY, PROVEN_BY_SHORT_WORDS, PROVEN_BY_WORDS, parseTaskView, proofCountLine, provenByWordFor, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { distinctWays, howLine, provenByOf, requirementResult } from "../../packages/ui/src/screens/task-view/proof-how.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const evidence = [{ kind: "check", label: "the change's files", link: "" }];
const placed = (id: string, over: Record<string, unknown> = {}) => ({ id, text: `The tests are in test/clamp.test.js (${id})`, status: "proven", state: "proven", evidence, provenBy: "change-files", placedPaths: ["test/clamp.test.js"], ...over });
const tested = (id: string) => ({ id, text: `Behaviour ${id}`, status: "proven", state: "proven", evidence: [{ kind: "check", label: "unit test", link: "" }], provenBy: "test" });
const proofOf = (requirements: unknown[]) => ({ level: "proven", requirements, checks: [], pictures: [], notChecked: [] });
const view = (proof: unknown, base = "mock-08-working"): OneTaskView => { const read = parseTaskView({ ...VIEWS[base], proof }); if (read === undefined) throw new Error("does not read"); return read; };
function draw(shown: OneTaskView) {
 const fake = fakeHost(async () => ({ status: 200, body: {} }));
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client: createQueryClient() }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-20T17:00:00.000Z") })))));
}
const resultCells = (proof: HTMLElement) => within(within(proof).getByRole("table")).getAllByRole("row").slice(1).map(row => within(row).getAllByRole("cell")[2]!);

describe("a placement row says what the change did, in Code's words", () => {
 it("the vendored contracts know change-files, and every table keyed by a way has its entry", () => {
  expect(PROVEN_BY).toContain("change-files");
  // file-read stays the weakest, change-files sits just above it.
  expect(PROVEN_BY.indexOf("change-files")).toBe(PROVEN_BY.indexOf("file-read") - 1);
  for (const way of PROVEN_BY) { expect(PROVEN_BY_WORDS[way]).toMatch(/^Proven: /u); expect(PROVEN_BY_SHORT_WORDS[way].length).toBeGreaterThan(0); }
  expect(distinctWays({ requirements: view(proofOf([placed("1")])).proof.requirements })).toEqual(["change-files"]);
 });

 it("an added file reads 'Proven: the change adds <path>'", () => {
  const row = view(proofOf([placed("1")])).proof.requirements[0]!;
  expect(provenByOf(row)).toBe("change-files");
  expect(requirementResult(row)).toEqual({ state: "proven", word: "Proven: the change adds test/clamp.test.js" });
  expect(provenByWordFor("change-files", [row])).toBe("Proven: the change adds test/clamp.test.js");
 });

 it("a file that was there before reads 'Proven: the change edits <path>'", () => {
  const row = view(proofOf([placed("1", { placedEdited: true })])).proof.requirements[0]!;
  expect(requirementResult(row).word).toBe("Proven: the change edits test/clamp.test.js");
 });

 it("a placement row that names no path says the fixed line, never a path it did not get", () => {
  const row = view(proofOf([placed("1", { placedPaths: undefined })])).proof.requirements[0]!;
  expect(requirementResult(row).word).toBe(PROVEN_BY_WORDS["change-files"]);
  expect(requirementResult(row).word).not.toContain("test/");
 });

 it("the Proof tab draws each row's own path, beside a test-proven row", () => {
  draw(view(proofOf([placed("1"), placed("2", { placedPaths: ["src/clamp.js"], placedEdited: true }), tested("3")])));
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Proof" }));
  fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
  const cells = resultCells(screen.getByTestId("task-view-proof")).map(cell => cell.textContent ?? "");
  expect(cells.some(text => text.includes("Proven: the change adds test/clamp.test.js"))).toBe(true);
  expect(cells.some(text => text.includes("Proven: the change edits src/clamp.js"))).toBe(true);
  expect(cells.some(text => text.includes("Proven: test") && !text.includes("the change"))).toBe(true);
  for (const text of cells) expect(text).not.toContain("can't show how");
 });

 it("the count line folds the way in as Code words it, and the how-line keeps one sentence per way", () => {
  const shown = view(proofOf([placed("1"), tested("2")]));
  expect(proofCountLine(shown.proof)).toBe("Proven 2 of 2 by test and the change's files");
  expect(howLine({ requirements: shown.proof.requirements })).toBe("Proven: test. Proven: the change adds test/clamp.test.js.");
 });
});
