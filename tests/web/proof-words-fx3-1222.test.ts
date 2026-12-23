// @vitest-environment jsdom
// Code batch FX3 (#2322, merged 0cbc1f9e4), brought in by the vendored contracts. Cloud keeps no reason table of its own: the words are Code's (imported from the vendored package, never retyped) and the page draws them as the row's reason
// behind the state word. This file pins that the page draws the new proof reasons (the check ran but could not read one clear result, and the reviewer's rule number) and says "Results are in" in the small word above the headline
// once every result of the proof is in, while a draft's wait for CI is still on.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { RESULTS_ARE_IN_LABEL, CI_SETTLING_WORDS, PULL_REQUEST_OPEN_LABEL } from "@preplabsai/rovara-contracts/task-words";
import { PAGE_MEASURE_PROOF_WORDS, PAGE_MEASURE_REVIEW_RULE_REASONS, pageMeasureReviewReasonOf } from "@preplabsai/rovara-contracts/page-measure-proof";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { kickerOf } from "../../packages/ui/src/screens/task-view/parts.js";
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
  renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client: createQueryClient() }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-22T20:00:00.000Z") })))));
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Proof" }));
  fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
  return screen.getByTestId("task-view-proof");
}
const cellOf = (proof: HTMLElement) => within(within(within(proof).getByRole("table")).getAllByRole("row")[1]!).getAllByRole("cell")[2]!;
const withoutState = (words: string): string => words.replace(/^(?:Couldn't check|Not proven):\s*/u, "");

describe("the Proof tab draws the FX3 reasons in Code's words", () => {
  it.each(["candidate_unreadable", "base_unreadable"] as const)("says %s as Couldn't check, never 'did not run'", (reason) => {
    const words = PAGE_MEASURE_PROOF_WORDS[reason];
    expect(words).toMatch(/^Couldn't check: the browser check ran on the .* but could not read one clear result$/u);
    expect(words).not.toMatch(/did not run|not run/u);
    const text = cellOf(openProof(view([row("1", { status: "not_checked", state: "could_not_check", reason: words })]))).textContent;
    expect(text).toBe(`?Couldn't check: ${withoutState(words)}`);
  });
  it.each(PAGE_MEASURE_REVIEW_RULE_REASONS.map((reason, index) => [index + 1, reason] as const))("says reviewer rule %i (%s) as its own Not proven sentence", (rule, reason) => {
    expect(pageMeasureReviewReasonOf(rule)).toBe(reason);
    const words = PAGE_MEASURE_PROOF_WORDS[reason];
    expect(words).toMatch(/^Not proven: an independent review found /u);
    expect(words).not.toBe(PAGE_MEASURE_PROOF_WORDS.review_disagrees);
    const text = cellOf(openProof(view([row("1", { status: "not_proven", state: "not_proven", reason: words })]))).textContent;
    expect(text).toBe(`−Not proven: ${withoutState(words)}`);
  });
  it("keeps the generic words for no rule, or a number that is not a rule", () => {
    expect(pageMeasureReviewReasonOf(undefined)).toBe("review_disagrees");
    expect(pageMeasureReviewReasonOf(0)).toBe("review_disagrees");
    expect(pageMeasureReviewReasonOf(8)).toBe("review_disagrees");
  });
});

describe("the small word above the headline says 'Results are in' once the proof is final", () => {
  const working = (over: Record<string, unknown>) => parseTaskView({ ...VIEWS["mock-08-working"], stage: "pull_request", pullRequestOpen: "draft", ...over })!;
  const PROVEN = VIEWS["ready-to-merge-how"] as unknown as { proof: Record<string, unknown> & { requirements: Array<Record<string, unknown>> } };
  it("reads 'Results are in' for a draft whose requirements are all in, and Code's own headline is drawn as given", () => {
    const headline = `${RESULTS_ARE_IN_LABEL} · ${CI_SETTLING_WORDS}.`;
    const shown = working({ proof: PROVEN.proof, headline });
    expect(kickerOf(shown)).toBe("Results are in");
    expect(shown.headline).toBe("Results are in · checking whether this repository has CI to wait for.");
  });
  it("keeps 'Draft pull request open' while a requirement still reads Checking, or a fix round is building", () => {
    const checking = { ...PROVEN.proof, requirements: [{ ...PROVEN.proof.requirements[0], state: "checking" }, ...PROVEN.proof.requirements.slice(1)] };
    expect(kickerOf(working({ proof: checking }))).toBe(PULL_REQUEST_OPEN_LABEL.draft);
    expect(kickerOf(working({ proof: { ...PROVEN.proof, earlierVersion: true } }))).toBe(PULL_REQUEST_OPEN_LABEL.draft);
  });
  it("keeps 'Pull request open' for a pull request that is not a draft, and a record with no requirements reads as before", () => {
    expect(kickerOf(working({ pullRequestOpen: "open", proof: PROVEN.proof }))).toBe(PULL_REQUEST_OPEN_LABEL.open);
    expect(kickerOf(working({ proof: { ...PROVEN.proof, requirements: [] } }))).toBe(PULL_REQUEST_OPEN_LABEL.draft);
  });
});
