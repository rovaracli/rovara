// @vitest-environment jsdom
// Batch CW-C (DEEP-CHECK 1220 Issue 3, Code Batch CW): wording only. A merge card row that Code marks `checking: true` says "Checking: <reason>", never "Couldn't check" (Code keeps its state could_not_check so Merge and the tick do not move);
// and while a fix round builds (Code marks the record `earlierVersion`) the counts say they are the last version's. A record from an older Code (neither flag) reads exactly as before.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { MergeProofList } from "../../packages/ui/src/screens/task-view/parts.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { proofLine } from "../../packages/ui/src/screens/task-view/words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const REVIEWING = "Rovara's test is being reviewed";
const evidence = [{ kind: "check", label: "unit test", link: "" }];
const proven = (id: string) => ({ id, text: `Behaviour ${id}`, status: "proven", state: "proven", evidence, provenBy: "test" });
const couldNot = (id: string, reason = "the app did not start") => ({ id, text: `Behaviour ${id}`, status: "not_checked", state: "could_not_check", reason, evidence: [] });
const proofOf = (requirements: unknown[], over: Record<string, unknown> = {}) => ({ level: "partly_proven", requirements, checks: [], pictures: [], notChecked: [], ...over });
const view = (over: Record<string, unknown>, base: string): OneTaskView => { const read = parseTaskView({ ...VIEWS[base], ...over }); if (read === undefined) throw new Error("does not read"); return read; };
const mergeView = (notProven: unknown[], proof: unknown) => view({
 proof, mergeAsk: { state: "partly", ask: "Review before merging", oneTap: false, openLabel: "Review and merge" },
 mergeApproval: { couldNotCheck: notProven.length, failed: 0, fields: [], summary: { counts: { total: 3, proven: 1, notProven: 0, couldNotCheck: notProven.length, failed: 0 }, safe: "Look before you merge.", tone: "check" }, notProven },
}, "mock-06-ready-to-merge");
const drawList = (shown: OneTaskView) => renderUi(h(MantineDesktopArea, { children: h(MergeProofList, { view: shown, onProof: () => undefined }) }));
function draw(shown: OneTaskView) {
 const fake = fakeHost(async () => ({ status: 200, body: {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-11T17:00:00.000Z") })))));
}
const row = (id: string, over: Record<string, unknown> = {}) => ({ id, text: `Behaviour ${id}`, state: "could_not_check", reason: REVIEWING, ...over });

describe("the merge card list says Checking for a row still being checked", () => {
 it("a row Code marks `checking` reads 'Checking: <reason>' and is not called Couldn't check; a final row still is", () => {
  drawList(mergeView([row("2", { checking: true }), row("3", { reason: "the app did not start" })], proofOf([proven("1"), couldNot("2", REVIEWING), couldNot("3")])));
  const [checking, final] = Array.from(screen.getByTestId("merge-not-proven").querySelectorAll("li"));
  expect(checking?.getAttribute("data-state")).toBe("checking");
  expect(checking?.textContent).toContain("Checking: Rovara's test is being reviewed");
  expect(checking?.textContent).not.toMatch(/couldn'?t check/iu);
  expect(final?.getAttribute("data-state")).toBe("could_not_check");
  expect(final?.textContent).toContain("Couldn't check: The app did not start");
 });

 it("an older Code sends no flag: the same row reads as it always did", () => {
  drawList(mergeView([row("2")], proofOf([proven("1"), couldNot("2", REVIEWING)])));
  expect(screen.getByTestId("merge-not-proven").textContent).toContain("Couldn't check: ");
 });

 it("gating does not move: the tick for what was not checked is still asked, and counts the Checking row", () => {
  draw(mergeView([row("2", { checking: true })], proofOf([proven("1"), { id: "2", text: "Behaviour 2", status: "not_checked", state: "checking", reason: REVIEWING, evidence: [] }])));
  expect(screen.getByTestId("merge-accept-unchecked").textContent).toContain("1");
 });
});

describe("a fix round: the counts are the last version's", () => {
 const record = (over: Record<string, unknown> = {}) => proofOf([proven("1"), couldNot("2"), couldNot("3")], over);
 it("the compact line says 'Last version: ... · building a fix' while Code marks the record, and the plain counts otherwise", () => {
  const building = view({ proof: record({ earlierVersion: true }) }, "mock-08-working");
  expect(proofLine(building.proof)).toBe("Last version: Proven 1 of 3 · 2 couldn't check · building a fix");
  draw(building);
  expect(screen.getByText(/Last version: Proven 1 of 3 by test · 2 couldn't check · building a fix/u)).toBeTruthy();
  cleanup();
  const older = view({ proof: record() }, "mock-08-working");
  expect(proofLine(older.proof)).toBe("Proven 1 of 3 · 2 couldn't check");
  draw(older);
  expect(screen.queryByText(/Last version/u)).toBeNull();
  expect(screen.getByText(/Proven 1 of 3 by test · 2 couldn't check/u)).toBeTruthy();
 });
});
