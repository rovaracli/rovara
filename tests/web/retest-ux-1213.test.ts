// @vitest-environment jsdom
// Beta retest 2026-12-13 afternoon: the honest-wording gaps on the task page and the start box.
//   R1213-RT7  "2 checks passed" beside "Proven 0 of 6" says how the two relate.
//   R1213-RT8  A refused Merge ends with the pull request as a link, not plain text.
//   R1213-RT11 The start estimate is called a typical range when it is the same for every request.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { parsePreviewV2, type OneTaskView, type PathQuote, type PreviewV2, type TaskViewAction } from "@agentx/contracts/web";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { ActionButton } from "../../packages/ui/src/screens/task-view/parts.js";
import { LinkedText, linkedParts } from "../../packages/ui/src/screens/task-view/LinkedText.js";
import { passedNotProof, proofCounts, proofFigures, proofLinesOf } from "../../packages/ui/src/screens/task-view/words.js";
import { DEFAULT_ESTIMATE_WORDS, startRange, startRangeIsTypical } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { quoteFixture } from "./support/start-preview-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
type Proof = OneTaskView["proof"];
const requirement = (id: string, status: string) => ({ id, text: `Requirement ${id}`, status, evidence: [] });
const proofOf = (statuses: string[], checks: Array<"pass" | "fail">): Proof => ({
  level: "not_proven", requirements: statuses.map((status, index) => requirement(String(index + 1), status)), pictures: [], notChecked: [],
  checks: checks.map((result, index) => ({ name: `check ${String(index)}`, command: "npm test", result, link: "" })),
}) as unknown as Proof;

describe("R1213-RT7: checks that passed beside requirements that are not Proven", () => {
  it("says none of the passing checks show the change is needed when nothing is Proven", () => {
    const proof = proofOf(["not_proven", "not_proven", "not_proven"], ["pass", "pass"]);
    expect(proofLinesOf(proof).find(line => line.key === "checks")).toMatchObject({ mark: "attention", text: "2 checks passed. Passing is not proof: none of them was shown to fail without the change." });
    const checks = proofFigures(proof, []).find(figure => figure.key === "checks")!;
    expect(checks.big).toBe("2 checks passed");
    expect(checks.small).toBe("0 failed. Passing is not proof: none of them was shown to fail without the change.");
  });
  it("says how many are Proven when only some are", () => {
    const proof = proofOf(["proven", "not_proven", "not_proven"], ["pass"]);
    expect(proofLinesOf(proof).find(line => line.key === "checks")?.text).toBe("1 check passed. Passing is not proof: only 1 of 3 requirements are proven.");
  });
  it("adds nothing when no check passed (every check could not run): '0 of 1 checks passed, but none of them show...' would read as nonsense", () => {
    const proof = proofOf(["not_proven", "not_proven"], []);
    (proof as { checks: unknown[] }).checks = [{ name: "go test", command: "go test ./...", result: "could_not_run", link: "" }];
    expect(proofLinesOf(proof).find(line => line.key === "checks")?.text).toBe("0 of 1 checks passed.");
  });
  it("adds nothing when every requirement is Proven, when there are no requirements, or when a check failed", () => {
    expect(proofLinesOf(proofOf(["proven", "proven"], ["pass", "pass"])).find(line => line.key === "checks")).toMatchObject({ mark: "ok", text: "All 2 checks passed." });
    expect(proofLinesOf(proofOf([], ["pass"])).find(line => line.key === "checks")?.text).toBe("All 1 check passed.");
    expect(proofLinesOf(proofOf(["not_proven"], ["pass", "fail"])).find(line => line.key === "checks")).toMatchObject({ mark: "bad", text: "1 of 2 checks passed, 1 failed." });
    expect(passedNotProof(proofCounts(proofOf(["proven"], ["pass"])))).toBeUndefined();
  });
});

describe("R1213-RT8: the pull request address in a refusal is a link", () => {
  const REFUSAL = "GitHub needs an approving review before this can merge, so Rovara can't waive the second approval. Rovara never works around GitHub's rules: get it approved on GitHub. Open the pull request: https://github.com/abhishek255/fx-ci-gated/pull/3";
  it("splits a sentence into text and its github.com address, never taking the sentence's own full stop", () => {
    expect(linkedParts(`${REFUSAL}.`).map(part => part.href)).toEqual([undefined, "https://github.com/abhishek255/fx-ci-gated/pull/3", undefined]);
    expect(linkedParts("Open https://github.com/a/b/pull/3, then retry.")).toEqual([{ text: "Open " }, { text: "https://github.com/a/b/pull/3", href: "https://github.com/a/b/pull/3" }, { text: ", then retry." }]);
  });
  it("makes no link of an address that is not github.com", () => {
    expect(linkedParts("Open https://evil.example/https://github.com/a/b and javascript:alert(1)").some(part => part.href !== undefined && !part.href.startsWith("https://github.com/"))).toBe(false);
    expect(linkedParts("see http://github.com/a/b and https://example.com/x").every(part => part.href === undefined)).toBe(true);
  });
  it("draws the address as an anchor that opens in a new tab", () => {
    renderUi(h(MantineDesktopArea, null, h(LinkedText, { text: REFUSAL })));
    const link = screen.getByRole("link", { name: "https://github.com/abhishek255/fx-ci-gated/pull/3" });
    expect(link.getAttribute("href")).toBe("https://github.com/abhishek255/fx-ci-gated/pull/3");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });
  it("the Merge button's refusal shows the link under the button", async () => {
    const action = { id: "task.merge", label: "Merge", allowed: true } as TaskViewAction;
    const presser = { press: async () => { throw new ApiError(409, "TASK_ACTION_NOT_OFFERED", REFUSAL); } };
    renderUi(h(MantineDesktopArea, null, h(ActionButton, { action, presser, primary: true, onWords: () => undefined })));
    fireEvent.click(screen.getByRole("button", { name: "Merge" }));
    const link = await waitFor(() => screen.getByRole("link", { name: "https://github.com/abhishek255/fx-ci-gated/pull/3" }));
    expect(screen.getByRole("alert").textContent).toContain("Rovara never works around GitHub's rules");
    expect(link.closest("[role=alert]")).not.toBeNull();
  });
});

describe("R1213-RT11: a starting estimate is a typical range, not an estimate for this request", () => {
  const quote = (): PreviewV2 => parsePreviewV2(quoteFixture())!;
  it("knows a quote on the default basis is the same for every request", () => {
    expect((quote().options[0] as PathQuote).basis.kind).toBe("default");
    expect(startRangeIsTypical(quote(), "quick")).toBe(true);
    const history = structuredClone(quote());
    for (const option of history.options as PathQuote[]) option.basis = { ...option.basis, kind: "history", samples: 12, effectiveSamples: 12 };
    expect(startRangeIsTypical(history, "quick")).toBe(false);
  });
  it("says so in the words beside the figure", () => {
    expect(DEFAULT_ESTIMATE_WORDS).toContain("typical range");
    expect(DEFAULT_ESTIMATE_WORDS).toContain("not an estimate for this request");
    expect(startRange(quote(), "quick")).toMatch(/^about \$/u);
  });
});
