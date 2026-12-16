// X11 (14 Dec complete retest): the task page said "none of them was shown to fail without the change" while the pull request said two checks fail on the original code and pass now. The record carries the pull request's own test proof
// lines (`proof.testProof`, from Code), and the page renders them in place of its own sentence.
import { describe, expect, it } from "vitest";
import { ProofSummarySchema, type OneTaskView } from "@agentx/contracts/web";
import { passedNotProof, proofCounts, proofFigures, proofLinesOf } from "../../packages/ui/src/screens/task-view/words.js";

type Proof = OneTaskView["proof"];
const PR_LINE = "Test proof: 2 checks fail on the original code and pass now.";
const requirement = (id: string, status: string) => ({ id, text: `Requirement ${id}`, status, evidence: [] });
const proofOf = (statuses: string[], extra: { testProof?: string[]; checks?: Array<"pass" | "fail"> } = {}): Proof => ({
  level: "not_proven", requirements: statuses.map((status, index) => requirement(String(index + 1), status)), pictures: [], notChecked: [],
  checks: (extra.checks ?? ["pass", "pass"]).map((result, index) => ({ name: `check ${String(index)}`, command: "npm test", result, link: "" })),
  ...(extra.testProof === undefined ? {} : { testProof: extra.testProof }),
}) as unknown as Proof;

describe("X11: the task page says what the pull request says about the new tests", () => {
  it("reads the test proof lines from the record Code sends (the vendored schema keeps them)", () => {
    const read = ProofSummarySchema.parse(proofOf(["not_proven"], { testProof: [PR_LINE] }));
    expect(read.testProof).toEqual([PR_LINE]);
  });

  it("renders them instead of 'none of them was shown to fail' when nothing is Proven", () => {
    const proof = proofOf(["not_proven", "not_proven"], { testProof: [PR_LINE] });
    expect(passedNotProof(proofCounts(proof), proof.testProof)).toBe(PR_LINE);
    const line = proofLinesOf(proof).find(entry => entry.key === "checks");
    expect(line?.text).toBe(`2 checks passed. ${PR_LINE}`);
    expect(line?.text).not.toContain("none of them was shown to fail");
    expect(proofFigures(proof, []).find(figure => figure.key === "checks")?.small).toBe(`0 failed. ${PR_LINE}`);
  });

  it("joins several lines in the order Code sent them (the new tests that did not prove the change are named there)", () => {
    const lines = [PR_LINE, "New tests did not prove the change: test_rounding still passes on the original code."];
    expect(proofLinesOf(proofOf(["not_proven"], { testProof: lines })).find(entry => entry.key === "checks")?.text).toBe(`2 checks passed. ${lines.join(" ")}`);
  });

  it("with no test proof the page keeps its own sentence; an empty list or blank lines are no test proof", () => {
    const own = "2 checks passed. Passing is not proof: none of them was shown to fail without the change.";
    expect(proofLinesOf(proofOf(["not_proven"])).find(entry => entry.key === "checks")?.text).toBe(own);
    expect(proofLinesOf(proofOf(["not_proven"], { testProof: [] })).find(entry => entry.key === "checks")?.text).toBe(own);
    expect(proofLinesOf(proofOf(["not_proven"], { testProof: ["  "] })).find(entry => entry.key === "checks")?.text).toBe(own);
  });

  it("changes nothing when some requirements are Proven (its own count sentence stays), when all are, or when a check failed", () => {
    const some = proofOf(["proven", "not_proven"], { testProof: [PR_LINE] });
    expect(passedNotProof(proofCounts(some), some.testProof)).toBe("Passing is not proof: only 1 of 2 requirements are proven.");
    const all = proofOf(["proven"], { testProof: [PR_LINE] });
    expect(passedNotProof(proofCounts(all), all.testProof)).toBeUndefined();
    expect(proofLinesOf(proofOf(["not_proven"], { testProof: [PR_LINE], checks: ["pass", "fail"] })).find(entry => entry.key === "checks")?.text).toBe("1 of 2 checks passed, 1 failed.");
  });
  // 1215d: the Proof tab shows the test proof lines in every case, so "No clean re-run: ..." is not hidden when every requirement is Proven.
  const NOTE = "No clean re-run: the original code could not be run, so the new tests were not shown to fail on it.";
  const checksFigure = (proof: Proof) => proofFigures(proof, []).find(figure => figure.key === "checks")?.small;

  it("1215d: a fully proven task shows its test proof note on the Proof tab", () => {
    const proof = proofOf(["proven", "proven"], { testProof: [PR_LINE, NOTE] });
    expect(checksFigure(proof)).toBe(`0 failed. ${PR_LINE} ${NOTE}`);
    // The decision column's own line keeps its wording (All N checks passed) for a fully proven task.
    expect(proofLinesOf(proof).find(entry => entry.key === "checks")?.text).toBe("All 2 checks passed.");
  });

  it("1215d: a partly proven task shows its own count sentence once, and a note it sent is not lost", () => {
    const proof = proofOf(["proven", "not_proven"], { testProof: [NOTE] });
    expect(checksFigure(proof)).toBe("0 failed. Passing is not proof: only 1 of 2 requirements are proven.");
    expect(proofLinesOf(proof).find(entry => entry.key === "checks")?.text).toBe("2 checks passed. Passing is not proof: only 1 of 2 requirements are proven.");
  });

  it("1215d: a task with nothing proven shows the lines once; with no note a fully proven task shows nothing extra", () => {
    expect(checksFigure(proofOf(["not_proven"], { testProof: [NOTE] }))).toBe(`0 failed. ${NOTE}`);
    expect(checksFigure(proofOf(["proven"]))).toBe("0 failed");
    expect(checksFigure(proofOf(["proven"], { testProof: ["  "] }))).toBe("0 failed");
  });

  it("1215d: a failed check keeps its count and still carries the note", () => {
    expect(checksFigure(proofOf(["proven"], { testProof: [NOTE], checks: ["pass", "fail"] }))).toBe(`1 failed. ${NOTE}`);
  });
});
