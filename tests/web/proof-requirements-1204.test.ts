// @vitest-environment jsdom
// G1204-100/109: the task page shows the count of "requirements proven" that Rovara Code sends in the evidence index (Code API 1.24), the same count as the pull request description's Proven line, and never counts again itself.
// With no count (an older Code) both places say exactly what they said before. Light and dark screenshots of the two places: /private/tmp/claude-501/-Users-abhishekgarg/62f6081e-6a09-481a-8061-66c5e1ca6549/scratchpad/reqs1204/.
import { expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { proofRows, readPlan, readProofIndex, requirementsWords } from "../../packages/ui/src/api/work.js";
import { ProofStep } from "../../packages/ui/src/screens/session/ProofStep.js";
import { RailChecks } from "../../packages/ui/src/screens/session/stream/RailPanels.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { h } from "./support/h.js";
import { PLAN, PROOF } from "./support/work-fixture.js";

const TASK_ID = "11111111-1111-4111-8111-111111111111";
// Code's own example (its tests/fixtures/pr-body/green.md): the description's Proven line for three requirements, one proven and two passed.
const BODY_LINE = "**Proven** 1 of 3 requirements proven. 2 passed their checks.";
const GREEN = { total: 3, proven: 1, results: [{ id: "1", result: "proven" }, { id: "2", result: "passed" }, { id: "3", result: "passed" }] };
// The case from the controller's screenshot: Code counts EVERY claim of the plan (a parent and each sub-claim), so a plan with claim 1 (sub-claim 1.1) and claim 2 is three requirements, but the page's criteria table has only two rows (1.1 and 2).
// Code's plan claims, as Cloud serves them (work-reads.ts requirementOf): a claim with sub-claims is a requirement whose criteria are the sub-claims; a claim with none is its own one criterion.
const CLAIMS_PLAN = { ...PLAN, requirements: [
  { id: "1", title: "Retries back off", criteria: [{ id: "1.1", when: "", then: "The retry waits longer each time.", taskIds: [] }] },
  { id: "2", title: "A payment is never charged twice", criteria: [{ id: "2", when: "", then: "A payment is never charged twice", taskIds: [] }] },
] };
const CLAIM_ITEMS = { ...PROOF, items: [
  { sha256: "d".repeat(64), title: "Unit tests", kind: "test_report", verdict: "pass", criterionIds: ["1", "1.1"], commit: "c".repeat(40) },
  { sha256: "f".repeat(64), title: "Type check", kind: "check_result", verdict: "pass", criterionIds: [] },
] };
// Code's table (requirement-proof.ts): result words are the description's: a pass that does not prove the change is "passed", a claim no check names is "not_tested".
const MIXED = { total: 3, proven: 1, results: [{ id: "1", result: "passed" }, { id: "1.1", result: "proven", basis: "file_content" }, { id: "2", result: "not_tested" }] };
const wordsOf = (line: string): string => /(\d+ of \d+) requirements proven/u.exec(line)![1]!;

const wrap = (element: ReturnType<typeof h>, host = fakeHost()) => renderUi(h(AppHostProvider, { host: host.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, { children: h(MantineDesktopArea, { children: element }) }) }) }));
const stepWith = (body: unknown, plan: unknown = PLAN) => {
  const index = readProofIndex(body), read = readPlan(plan);
  return h(ProofStep, { rows: proofRows(read.requirements, index.items, read.tasks), items: index.items, requirements: index.requirements, plan: read.requirements });
};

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

it("ProofStep: present shows Code's count (not the page's own criteria count) and one row for every requirement Code counted", () => {
  // The page's own rule would say 1 of 2 criteria; Code's count says 1 of 3 requirements. Code's wins and is never recomputed, and the table lists all three so the rows add up to the count.
  const f = wrap(stepWith({ ...PROOF, requirements: GREEN }));
  expect(f.container.textContent).toContain("1 of 3 requirements proven by Rovara's checks");
  expect(f.container.textContent).not.toContain("criteria proven");
  expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(4);
  expect(f.container.textContent).not.toContain("Still running");
});

const rowsOf = (container: HTMLElement) => [...container.querySelectorAll("tr[data-requirement]")].map(row => ({ id: row.getAttribute("data-requirement"), result: row.getAttribute("data-result"), text: row.textContent ?? "" }));

it("ProofStep: the screenshot case: 1 of 3 shows all three rows, the proven one once, and says plainly why each other one is not proven", () => {
  const f = wrap(stepWith({ ...CLAIM_ITEMS, requirements: MIXED }, CLAIMS_PLAN));
  const rows = rowsOf(f.container);
  expect(rows.map(row => [row.id, row.result])).toEqual([["1", "passed"], ["1.1", "proven"], ["2", "not_tested"]]);
  // Exactly as many "Proven" results as the count says, and as many rows as its total.
  expect(rows.filter(row => row.result === "proven")).toHaveLength(1);
  expect(rows).toHaveLength(3);
  expect(rows[0]!.text).toContain("Retries back off");
  expect(rows[0]!.text).toContain("Not proven");
  expect(rows[0]!.text).toContain("Checked, but this kind of check can't prove it");
  expect(rows[1]!.text).toContain("The retry waits longer each time.");
  expect(rows[1]!.text).toContain("Proven");
  expect(rows[1]!.text).toContain("Proven by reading the file");
  expect(rows[2]!.text).toContain("A payment is never charged twice");
  expect(rows[2]!.text).toContain("Not proven");
  expect(rows[2]!.text).toContain("No check covered it");
});

it("ProofStep: a check that passed but did not prove its requirement is never a green Pass", () => {
  const f = wrap(stepWith({ ...CLAIM_ITEMS, requirements: MIXED }, CLAIMS_PLAN));
  expect(f.container.textContent).not.toContain("Pass");
  const pills = [...f.container.querySelectorAll("tr[data-requirement] [data-tone]")].map(pill => [pill.closest("tr")!.getAttribute("data-requirement"), pill.getAttribute("data-tone"), pill.textContent]);
  expect(pills).toEqual([["1", "idle", "Not proven"], ["1.1", "ok", "Proven"], ["2", "idle", "Not proven"]]);
  // The passing check is still named beside the requirement it spoke to, so the person sees what ran.
  expect(rowsOf(f.container)[0]!.text).toContain("Unit tests");
});

it("ProofStep: failed and partly tested requirements are said plainly too; a requirement the plan does not name still has its row", () => {
  const sent = { total: 4, proven: 0, results: [{ id: "1", result: "failed" }, { id: "1.1", result: "partly_tested" }, { id: "2", result: "not_tested" }, { id: "9", result: "not_tested" }] };
  const f = wrap(stepWith({ ...CLAIM_ITEMS, requirements: sent }, CLAIMS_PLAN));
  const rows = rowsOf(f.container);
  expect(rows.map(row => row.id)).toEqual(["1", "1.1", "2", "9"]);
  expect(rows[0]!.text).toContain("Failed");
  expect(rows[1]!.text).toContain("Partly tested");
  expect(rows[1]!.text).toContain("Part of it was not checked");
  expect(rows[3]!.text).toContain("Requirement 9");
  expect(rows[3]!.text).toContain("No check covered it");
  expect(f.container.textContent).toContain("0 of 4 requirements proven by Rovara's checks");
});

it("ProofStep: when Code lists fewer requirements than it counted, the page says how many are not listed instead of letting the count disagree", () => {
  const f = wrap(stepWith({ ...CLAIM_ITEMS, requirements: { total: 5, proven: 1, results: MIXED.results } }, CLAIMS_PLAN));
  expect(rowsOf(f.container)).toHaveLength(3);
  expect(f.container.textContent).toContain("2 more requirements are counted but not listed here");
});

it("ProofStep: missing keeps today's words exactly", () => {
  const f = wrap(stepWith(PROOF));
  expect(f.container.textContent).toContain("1 of 2 criteria proven");
  expect(f.container.textContent).not.toContain("requirements proven");
});

it("ProofStep: partial (proven below total) shows the count and a quiet tone; all proven shows ok", () => {
  const partial = wrap(stepWith({ ...PROOF, requirements: { total: 4, proven: 1, results: [{ id: "1", result: "proven" }, { id: "2", result: "passed" }, { id: "3", result: "not_tested" }, { id: "4", result: "failed" }] } }));
  expect(partial.container.textContent).toContain("1 of 4 requirements proven by Rovara's checks");
  expect(partial.container.querySelector(".rv-section-head [data-tone]")?.getAttribute("data-tone")).toBe("idle");
  expect(rowsOf(partial.container)).toHaveLength(4);
  partial.unmount();
  const all = wrap(stepWith({ ...PROOF, requirements: { total: 2, proven: 2, results: [{ id: "1", result: "proven" }, { id: "2", result: "proven" }] } }));
  expect(all.container.textContent).toContain("2 of 2 requirements proven by Rovara's checks");
  expect(all.container.querySelector(".rv-section-head [data-tone]")?.getAttribute("data-tone")).toBe("ok");
});

it("ProofStep: says Still running beside the count while a plan item is still being built and checked", () => {
  const running = { ...PLAN, tasks: PLAN.tasks.map(task => ({ ...task, status: task.status === "running" ? "running" : "done" })) };
  const index = readProofIndex({ ...PROOF, items: [], requirements: { total: 3, proven: 0, results: [{ id: "1", result: "not_tested" }, { id: "2", result: "not_tested" }, { id: "3", result: "not_tested" }] } }), plan = readPlan(running);
  const f = wrap(h(ProofStep, { rows: proofRows(plan.requirements, index.items, plan.tasks), items: index.items, requirements: index.requirements }));
  expect(f.container.textContent).toContain("0 of 3 requirements proven by Rovara's checks");
  expect(f.container.textContent).toContain("Still running");
});

it("ProofStep: a count of no requirements, or a count with no list to match it, falls back to the page's own words and table", () => {
  for (const requirements of [{ total: 0, proven: 0, results: [] }, { total: 3, proven: 1, results: [] }, { total: 3, proven: 1 }]) {
    const f = wrap(stepWith({ ...PROOF, requirements }));
    expect(f.container.textContent).toContain("1 of 2 criteria proven");
    expect(f.container.textContent).not.toContain("requirements proven");
    expect(f.container.querySelectorAll("tr[data-criterion]")).toHaveLength(2);
    f.unmount();
  }
});

const rowsInRail = (container: HTMLElement) => [...container.querySelectorAll("li[data-requirement]")].map(row => row.textContent ?? "");
function rail(proofBody: unknown, planBody: unknown = PLAN) {
  const host = fakeHost(async request => {
    if (request.path === "/v1/app/tasks/" + TASK_ID + "/evidence") return { status: 200, body: proofBody };
    if (request.path.startsWith("/v1/app/tasks/" + TASK_ID + "/documents/plan")) return { status: 200, body: planBody };
    return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  });
  return wrap(h(RailChecks, { taskId: TASK_ID }), host);
}

it("RailChecks: present shows Code's count, with or without the plan having loaded", async () => {
  const f = rail({ ...PROOF, requirements: GREEN });
  await waitFor(() => expect(f.container.textContent).toContain("1 of 3 requirements proven by Rovara's checks"));
  expect(f.container.textContent).not.toContain("criteria proven");
});

it("RailChecks: missing keeps today's criteria count", async () => {
  const f = rail(PROOF);
  await waitFor(() => expect(f.container.textContent).toContain("1 of 2 criteria proven"));
  expect(f.container.textContent).not.toContain("requirements proven");
});

it("RailChecks: partial shows proven below total", async () => {
  const f = rail({ ...PROOF, requirements: { total: 5, proven: 2, results: [{ id: "1", result: "proven" }, { id: "2", result: "proven" }, { id: "3", result: "passed" }, { id: "4", result: "not_tested" }, { id: "5", result: "failed" }] } });
  await waitFor(() => expect(f.container.textContent).toContain("2 of 5 requirements proven by Rovara's checks"));
});

it("RailChecks: lists every requirement under the count, each with its plain result, so the count and the list agree", async () => {
  const f = rail({ ...CLAIM_ITEMS, requirements: MIXED }, CLAIMS_PLAN);
  await waitFor(() => expect(f.container.textContent).toContain("1 of 3 requirements proven by Rovara's checks"));
  await waitFor(() => expect(rowsInRail(f.container)).toHaveLength(3));
  const rows = rowsInRail(f.container);
  expect(rows[0]).toContain("Retries back off");
  expect(rows[0]).toContain("Not proven");
  expect(rows[0]).toContain("Checked, but this kind of check can't prove it");
  expect(rows[1]).toContain("Proven");
  expect(rows[2]).toContain("A payment is never charged twice");
  expect(rows[2]).toContain("No check covered it");
  // The checks themselves are labelled as checks that ran, not as the proof of a requirement.
  expect(f.container.textContent).toContain("Checks that ran");
});

it("RailChecks: an older Code (no requirements) shows today's rail with no requirement list", async () => {
  const f = rail(PROOF);
  await waitFor(() => expect(f.container.textContent).toContain("1 of 2 criteria proven"));
  expect(rowsInRail(f.container)).toHaveLength(0);
  // The headline counts the checks once (G1204-116); the dim "Checks that ran" label under the requirements is only drawn when Code counts them.
  expect(f.container.textContent.split("Checks that ran")).toHaveLength(2);
});
