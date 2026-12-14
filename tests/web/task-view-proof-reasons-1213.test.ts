// @vitest-environment jsdom
// Code 7645bec9e (mainline 12-13), brought in by the vendored contracts and gateway client: the Proof tab says the new proof words as Code sends them. "Proven: shown by the run" (#2143), the page-check reasons
// (#2144, #2158: the app was not started, no page to open, no pictures to judge), the gap words (#2155), "being reviewed" (#2156) and the process note (#2143). The words are Code's (pinned by importing them from the vendored
// package, never retyped); this file pins that the page draws each as the row's reason, behind the right state word, and that none of them reads as a plain "Proven".
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { PROVEN_BY_WORDS, TEST_REQUIREMENT_WORDS, parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { PAGE_CHECK_PROOF_WORDS } from "@preplabsai/rovara-contracts/page-checks";
import { testReviewFailureWords } from "@preplabsai/rovara-contracts/test-review-verdict";
import { proofNote } from "@preplabsai/rovara-contracts/proof-notes";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { requirementResult } from "../../packages/ui/src/screens/task-view/proof-how.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const FIXTURE = VIEWS["ready-to-merge-how"] as unknown as { proof: { requirements: Array<Record<string, unknown>> } };
const BASE = FIXTURE.proof.requirements[0]!;
const row = (id: string, over: Record<string, unknown>) => ({ ...BASE, id, text: `Requirement ${id}`, evidence: [], provenBy: undefined, ...over });
const view = (requirements: unknown[]): OneTaskView => {
  const read = parseTaskView({ ...FIXTURE, proof: { ...FIXTURE.proof, requirements } });
  if (read === undefined) throw new Error("the view does not read");
  return read;
};
function openProof(shown: OneTaskView): HTMLElement {
  const fake = fakeHost(async () => ({ status: 200, body: {} }));
  renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client: createQueryClient() }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-13T20:00:00.000Z") })))));
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Proof" }));
  fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
  return screen.getByTestId("task-view-proof");
}
const rowsOf = (proof: HTMLElement) => within(within(proof).getByRole("table")).getAllByRole("row").slice(1);

describe("the Proof tab draws the words Code 7645bec9e sends", () => {
  it("says 'Proven: shown by the run' for a requirement the run record proved, never a plain Proven or a way it cannot name", () => {
    const proof = openProof(view([row("1", { status: "proven", state: "proven", provenBy: "run-record" })]));
    expect(within(rowsOf(proof)[0]!).getAllByRole("cell")[2]!.textContent).toBe("✓Proven: shown by the run");
    expect(PROVEN_BY_WORDS["run-record"]).toBe("Proven: shown by the run");
    expect(rowsOf(proof)[0]!.getAttribute("data-state")).toBe("proven");
    expect(rowsOf(proof)[0]!.textContent).not.toContain("can't show how");
  });
  it.each([
    ["the app was not started", PAGE_CHECK_PROOF_WORDS.app_not_started, "Couldn't check", "Rovara could not start the app"],
    ["no page to open", PAGE_CHECK_PROOF_WORDS.no_page_to_open, "Couldn't check", "Rovara had no page to open for this check"],
    ["no pictures to judge", TEST_REQUIREMENT_WORDS.no_pictures_to_judge, "Couldn't check", "there are no pictures to judge this from"],
  ])("says %s as Couldn't check with Code's one sentence", (_name, reason, word, sentence) => {
    const proof = openProof(view([row("1", { status: "not_checked", state: "could_not_check", reason })]));
    const cell = within(rowsOf(proof)[0]!).getAllByRole("cell")[2]!;
    expect(cell.textContent).toBe(`?${word}: ${sentence}`);
    expect(requirementResult({ ...BASE, state: "could_not_check", reason } as never)).toEqual({ state: "could_not_check", word, sentence });
  });
  it.each(["condition_not_created", "dependency_not_changed", "startup_not_run"] as const)("says the gap %s in Code's fixed words, as the reason it is Not proven", (gap) => {
    const reason = testReviewFailureWords({ checks: { pass: false, reason: "a model's own text, never shown", gap }, failsForRightReason: { pass: true, reason: "" }, real: { pass: true, reason: "" } });
    expect(reason).toMatch(/^Not proven: Rovara's test didn't pass review \(the test never /u);
    expect(reason).not.toContain("a model's own text");
    const proof = openProof(view([row("1", { status: "not_proven", state: "not_proven", reason })]));
    expect(within(rowsOf(proof)[0]!).getAllByRole("cell")[2]!.textContent).toBe(`−Not proven: ${reason.slice("Not proven: ".length)}`);
  });
  it("says 'Rovara's test is being reviewed' alone, with no Couldn't check in front of it, while the review is on its way", () => {
    const proof = openProof(view([row("1", { status: "not_checked", state: "could_not_check", reason: TEST_REQUIREMENT_WORDS.review_not_asked })]));
    const cell = within(rowsOf(proof)[0]!).getAllByRole("cell")[2]!;
    expect(cell.textContent).toBe("?Checking: Rovara's test is waiting for its independent review. This is automatic and takes a few minutes.");
    expect(cell.textContent).not.toMatch(/Couldn't check/u);
    expect(rowsOf(proof)[0]!.getAttribute("data-state")).toBe("could_not_check");
  });
  it("still says Couldn't check for a test review that could not be done", () => {
    const proof = openProof(view([row("1", { status: "not_checked", state: "could_not_check", reason: TEST_REQUIREMENT_WORDS.review_not_checked })]));
    expect(within(rowsOf(proof)[0]!).getAllByRole("cell")[2]!.textContent).toMatch(/^\?Couldn't check: Rovara's test could not be reviewed$/u);
  });
  it("draws the process note beside a requirement only a run can show, as one fixed sentence and never as a verdict", () => {
    const note = proofNote("process_not_by_test");
    expect(note).toBe("a test of the code cannot show this: it asks for something to be run and reported, so only the run itself can");
    const proof = openProof(view([row("1", { status: "not_checked", state: "could_not_check", reason: "Couldn't check: nothing ran the suite", notes: [note] })]));
    expect(within(proof).getAllByTestId("proof-requirement-note").map(each => each.textContent)).toEqual([note]);
    expect(rowsOf(proof)[0]!.getAttribute("data-state")).toBe("could_not_check");
  });
});
