// @vitest-environment jsdom
// ONE-PLAN 1210 (owner 2026-12-10, Fable F2, Code #2062): the task page says HOW each requirement was proven, in the owner's exact words, and says "Not proven" with its picture and one sentence. The words are pinned here
// are Code's (`PROVEN_BY_WORDS` in the vendored contracts) and this file pins them as the page draws them, with the four states and the reason beside each.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { PROVEN_BY, PROVEN_BY_WORDS, TEST_REQUIREMENT_WORDS, parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { PICTURE_ONLY_WORDS, SANDBOX_NOTE, howLine, isBeingReviewed, provenByOf, requirementResult, REVIEW_WAITING_WORDS } from "../../packages/ui/src/screens/task-view/proof-how.js";
import { bannedWordsIn } from "../../packages/ui/src/text/banned-words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], ...over });if (read === undefined) throw new Error(name + " does not read");return read; };
function draw(shown: OneTaskView) {
 const fake = fakeHost(async () => ({ status: 200, body: {} }));
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client: createQueryClient() }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-10T20:00:00.000Z") })))));
}
const openProof = () => { fireEvent.mouseDown(screen.getByRole("tab", { name: "Proof" }));fireEvent.click(screen.getByRole("tab", { name: "Proof" }));return screen.getByTestId("task-view-proof"); };
const resultCells = (proof: HTMLElement) => within(within(proof).getByRole("table")).getAllByRole("row").slice(1).map(row => within(row).getAllByRole("cell")[2]!);

describe("the words of how a requirement was proven", () => {
 it("are exactly the owner's words, strongest first, file contents read the weakest (Code #2062 43a7d1d48)", () => {
  expect(PROVEN_BY.map(way => PROVEN_BY_WORDS[way]).filter(words => !words.includes("sign-in service"))).toEqual(["Proven: signed-in browser check", "Proven: browser check (signed out)", "Proven: test (sign-in simulated)", "Proven: test", "Proven: old and new prompt run on the same inputs; old failed, new passed", "Proven: shown by the run", "Proven: the change adds the file it names", "Proven: file contents read"]);
  expect(SANDBOX_NOTE).toBe("Signed in with accounts Rovara made in its own sandbox. Not your live site.");
  expect(PICTURE_ONLY_WORDS).toBe("No check asserts this. Picture attached.");
 });
 it("read no value as not said, and a value this page does not know as unable to show how, never a plain Proven", () => {
  const read = view("ready-to-merge-how").proof.requirements;
  expect(read.map(provenByOf)).toEqual(["browser-signed-in", "test", "test-simulated-sign-in", "browser-signed-out", undefined]);
  expect(provenByOf({ ...read[0]!, provenBy: "magic" } as never)).toBe("unknown");
  expect(howLine({ requirements: read })).toBe("Proven: signed-in browser check. Proven: browser check (signed out). Proven: test (sign-in simulated). Proven: test.");
  expect(howLine({ requirements: view("ready-to-merge").proof.requirements })).toBeUndefined();
 });
 it("show file-read in its own words, and an unknown way as 'can't show how', ranked weakest", () => {
  const [first] = view("ready-to-merge-how").proof.requirements;
  const CANT = "Proven (this page can't show how; reload for the latest version)";
  expect(requirementResult({ ...first!, provenBy: "file-read" } as never)).toEqual({ state: "proven", word: "Proven: file contents read" });
  expect(requirementResult({ ...first!, provenBy: "magic" } as never)).toEqual({ state: "proven", word: CANT });
  expect(requirementResult({ ...first!, provenBy: "" } as never)).toEqual({ state: "proven", word: CANT });
  const rows = [{ ...first!, id: "a", provenBy: "magic" }, { ...first!, id: "b", provenBy: "file-read" }, { ...first!, id: "c", provenBy: "test" }] as never;
  expect(howLine({ requirements: rows })).toBe(`Proven: test. Proven: file contents read. ${CANT}`);
 });
 it("show a requirement the run record proved as 'Proven: shown by the run', between the prompt check and the file read (Code #2143)", () => {
  const [first] = view("ready-to-merge-how").proof.requirements;
  expect(PROVEN_BY).toContain("run-record");
  expect(provenByOf({ ...first!, provenBy: "run-record" } as never)).toBe("run-record");
  expect(requirementResult({ ...first!, provenBy: "run-record" } as never)).toEqual({ state: "proven", word: "Proven: shown by the run" });
  const rows = [{ ...first!, id: "a", provenBy: "file-read" }, { ...first!, id: "b", provenBy: "run-record" }, { ...first!, id: "c", provenBy: "test" }] as never;
  expect(howLine({ requirements: rows })).toBe("Proven: test. Proven: shown by the run. Proven: file contents read.");
 });
 it("say 'being reviewed' alone for a test that is still being reviewed, never behind Couldn't check, and keep its state (Code #2156)", () => {
  const [first] = view("ready-to-merge-how").proof.requirements;
  const waiting = { ...first!, status: "not_checked", state: "could_not_check", provenBy: undefined, reason: "Couldn't check: " + TEST_REQUIREMENT_WORDS.review_not_asked } as never;
  expect(TEST_REQUIREMENT_WORDS.review_not_asked).toBe("Rovara's test is being reviewed");
  expect(isBeingReviewed("could_not_check", (waiting as { reason: string }).reason)).toBe(true);
  expect(isBeingReviewed("could_not_check", undefined)).toBe(false);
  expect(requirementResult({ ...(waiting as object), reason: TEST_REQUIREMENT_WORDS.review_not_asked } as never)).toEqual({ state: "could_not_check", word: REVIEW_WAITING_WORDS });
  expect(requirementResult({ ...(waiting as object), reason: "Couldn't check: Rovara's test could not be reviewed" } as never)).toEqual({ state: "could_not_check", word: "Couldn't check", sentence: "Rovara's test could not be reviewed" });
  expect(requirementResult({ ...(waiting as object), state: "not_proven", reason: TEST_REQUIREMENT_WORDS.review_not_asked } as never).word).toBe("Not proven");
 });
 it("say Not proven with the picture and one sentence, and a plain Proven only for a Code that does not say how", () => {
  const [signedIn, , , , picture] = view("ready-to-merge-how").proof.requirements;
  expect(requirementResult(signedIn!)).toEqual({ state: "proven", word: "Proven: signed-in browser check" });
  expect(requirementResult(picture!)).toEqual({ state: "not_proven", word: "Not proven", sentence: "No check asserts this. Picture attached." });
  expect(requirementResult({ id: "x", text: "t", status: "not_checked", evidence: [] })).toEqual({ state: "not_proven", word: "Not proven" });
  expect(requirementResult({ id: "x", text: "t", status: "proven", evidence: [] })).toEqual({ state: "proven", word: "Proven" });
 });
});

describe("the Proof tab", () => {
 it("shows beside every requirement how it was proven, in the owner's words", () => {
  draw(view("ready-to-merge-how"));
  const proof = openProof();
  expect(resultCells(proof).map(cell => cell.textContent)).toEqual([
   "✓Proven: signed-in browser check", "✓Proven: test", "✓Proven: test (sign-in simulated)", "✓Proven: browser check (signed out)", "−Not proven: No check asserts this. Picture attached.",
  ]);
 });
 it("shows a requirement with a picture and no check as Not proven, with the picture and one sentence, never as proven", () => {
  draw(view("ready-to-merge-how"));
  const proof = openProof(), cell = resultCells(proof)[4]!;
  expect(within(cell).getByTestId("requirement-why").textContent?.replace(/^:\s*/u, "").trim()).toBe("No check asserts this. Picture attached.");
  const row = cell.closest<HTMLElement>("[role=row]")!;
  expect(row.getAttribute("data-status")).toBe("not_checked");
  expect(within(row).getByRole("link", { name: /picture \(after\)/u }).getAttribute("href")).toContain("/evidence/");
  expect(row.textContent).not.toMatch(/Proven/u);
 });
 it("says the sandbox line once a signed-in browser check proved something, and not before", () => {
  draw(view("ready-to-merge-how"));
  expect(text(openProof())).toContain("Signed in with accounts Rovara made in its own sandbox. Not your live site.");
  cleanup();
  draw(view("ready-to-merge"));
  expect(screen.queryByText(/sandbox/u)).toBeNull();
 });
 it("keeps a plain Proven for a Code that does not say how (the earlier record), with no sandbox line", () => {
  draw(view("ready-to-merge"));
  expect(resultCells(openProof()).map(cell => cell.textContent)).toEqual(["✓Proven", "✓Proven", "✓Proven"]);
 });
});

describe("the decision column", () => {
 it("says the proof count in its banner, each state with its reason on its own line, and the sandbox line under them", () => {
  draw(view("ready-to-merge-how"));
  const column = within(screen.getByTestId("task-view-box")).getByTestId("task-view-proof-column");
  expect(within(column).getByTestId("task-view-proof-banner").textContent).toBe("Proven 4 of 5 · 1 not proven");
  expect(within(column).getByTestId("task-view-box-sandbox-note").textContent).toBe("Signed in with accounts Rovara made in its own sandbox. Not your live site.");
 });
 it("the four states each say their reason in the row (mock 06 and 09)", () => {
  draw(view("mock-09-stopped"));
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Proof" }));
  fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
  const rows = within(within(screen.getByTestId("task-view-proof")).getByRole("table")).getAllByRole("row").slice(1);
  expect(rows.map(row => row.getAttribute("data-state"))).toEqual(["proven", "not_proven", "failed", "proven", "could_not_check"]);
  expect(text(rows[1])).toMatch("Not proven: the check ran but no file was downloaded in the test browser");
  expect(text(rows[2])).toMatch("Failed: the file has 5 columns and the table has 6. Status is missing.");
  expect(text(rows[4])).toMatch("Couldn't check: the test data has 3 orders, so 10,000 can't be timed here");
  expect(text(screen.getByTestId("proof-summary-words"))).toMatch(/2 of 5.*proven|failed|couldn't/iu);
 });
 it("says nothing of how for a record that does not say, and never says it on a plan waiting for approval", () => {
  draw(view("plan-approval"));
  expect(screen.queryByTestId("task-view-proof-column")).toBeNull();
  expect(screen.queryByTestId("task-view-how")).toBeNull();
 });
 it("has no word a person must never see", () => {
  draw(view("ready-to-merge-how"));
  const seen = [document.body.textContent ?? "", openProof().textContent ?? ""];
  expect(bannedWordsIn(seen.join("\n"))).toEqual([]);
 });
});

function text(element: Element | null | undefined): string { return element?.textContent ?? ""; }
