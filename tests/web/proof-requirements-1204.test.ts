// @vitest-environment jsdom
// G1204-100/109: the task page shows the count of "requirements proven" that Rovara Code sends in the evidence index (Code API 1.24), the same count as the pull request description's Proven line, and never counts again itself.
// With no count (an older Code) both places say exactly what they said before. Light and dark screenshots of the two places: /private/tmp/claude-501/-Users-abhishekgarg/62f6081e-6a09-481a-8061-66c5e1ca6549/scratchpad/reqs1204/.
import { expect, it } from "vitest";
import { readProofIndex, requirementsWords } from "../../packages/ui/src/api/work.js";
import { PROOF } from "./support/work-fixture.js";

// Code's own example (its tests/fixtures/pr-body/green.md): the description's Proven line for three requirements, one proven and two passed.
const BODY_LINE = "**Proven** 1 of 3 requirements proven. 2 passed their checks.";
const GREEN = { total: 3, proven: 1, results: [{ id: "1", result: "proven" }, { id: "2", result: "passed" }, { id: "3", result: "passed" }] };
// Code's table (requirement-proof.ts): result words are the description's: a pass that does not prove the change is "passed", a claim no check names is "not_tested".
const MIXED = { total: 3, proven: 1, results: [{ id: "1", result: "passed" }, { id: "1.1", result: "proven", basis: "file_content" }, { id: "2", result: "not_tested" }] };
const wordsOf = (line: string): string => /(\d+ of \d+) requirements proven/u.exec(line)![1]!;

it("reads the requirements count as Code sent it, and none when Code sent none or sent a count that cannot be true", () => {
  expect(readProofIndex({ ...PROOF, requirements: GREEN }).requirements).toEqual({ total: 3, proven: 1, results: GREEN.results });
  // Each requirement's result is kept as Code sent it (with its basis); a malformed row is left out, and an unknown member is dropped.
  expect(readProofIndex({ ...PROOF, requirements: MIXED }).requirements?.results).toEqual([{ id: "1", result: "passed" }, { id: "1.1", result: "proven", basis: "file_content" }, { id: "2", result: "not_tested" }]);
  expect(readProofIndex({ ...PROOF, requirements: { total: 2, proven: 1, results: [{ id: "1", result: "proven", extra: 1 }, { id: 2, result: "proven" }, "x", null, { id: "2" }] } }).requirements).toEqual({ total: 2, proven: 1, results: [{ id: "1", result: "proven" }] });
  // An older Code 1.24 with no list: the count alone.
  expect(readProofIndex({ ...PROOF, requirements: { total: 2, proven: 1 } }).requirements).toEqual({ total: 2, proven: 1, results: [] });
  expect(readProofIndex(PROOF)).not.toHaveProperty("requirements");
  for (const bad of [{ total: 3 }, { proven: 1 }, { total: "3", proven: 1 }, { total: 2, proven: 3 }, { total: 3, proven: -1 }, { total: 2.5, proven: 1 }, "3 of 3", 3, null, []]) expect(readProofIndex({ ...PROOF, requirements: bad })).not.toHaveProperty("requirements");
});

it("says the same count as the pull request description, in plain words", () => {
  expect(requirementsWords({ total: 3, proven: 1, results: [] })).toBe("1 of 3 requirements proven by Rovara's checks");
  expect(wordsOf(requirementsWords({ total: 3, proven: 1, results: [] }))).toBe(wordsOf(BODY_LINE));
});


