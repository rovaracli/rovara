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
const wordsOf = (line: string): string => /(\d+ of \d+) requirements proven/u.exec(line)![1]!;

const wrap = (element: ReturnType<typeof h>, host = fakeHost()) => renderUi(h(AppHostProvider, { host: host.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, { children: h(MantineDesktopArea, { children: element }) }) }) }));
const stepWith = (body: unknown, plan: unknown = PLAN) => {
  const index = readProofIndex(body), read = readPlan(plan);
  return h(ProofStep, { rows: proofRows(read.requirements, index.items, read.tasks), items: index.items, requirements: index.requirements });
};

it("reads the requirements count as Code sent it, and none when Code sent none or sent a count that cannot be true", () => {
  expect(readProofIndex({ ...PROOF, requirements: GREEN }).requirements).toEqual({ total: 3, proven: 1 });
  expect(readProofIndex(PROOF)).not.toHaveProperty("requirements");
  for (const bad of [{ total: 3 }, { proven: 1 }, { total: "3", proven: 1 }, { total: 2, proven: 3 }, { total: 3, proven: -1 }, { total: 2.5, proven: 1 }, "3 of 3", 3, null, []]) expect(readProofIndex({ ...PROOF, requirements: bad })).not.toHaveProperty("requirements");
});

it("says the same count as the pull request description, in plain words", () => {
  expect(requirementsWords({ total: 3, proven: 1 })).toBe("1 of 3 requirements proven by Rovara's checks");
  expect(wordsOf(requirementsWords({ total: 3, proven: 1 }))).toBe(wordsOf(BODY_LINE));
});

it("ProofStep: present shows Code's count (not the page's own criteria count); the table is unchanged", () => {
  // The page's own rule would say 1 of 2 criteria; Code's count says 1 of 3 requirements. Code's wins and is never recomputed.
  const f = wrap(stepWith({ ...PROOF, requirements: GREEN }));
  expect(f.container.textContent).toContain("1 of 3 requirements proven by Rovara's checks");
  expect(f.container.textContent).not.toContain("criteria proven");
  expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(3);
  expect(f.container.textContent).not.toContain("Still running");
});

it("ProofStep: missing keeps today's words exactly", () => {
  const f = wrap(stepWith(PROOF));
  expect(f.container.textContent).toContain("1 of 2 criteria proven");
  expect(f.container.textContent).not.toContain("requirements proven");
});

it("ProofStep: partial (proven below total) shows the count and a quiet tone; all proven shows ok", () => {
  const partial = wrap(stepWith({ ...PROOF, requirements: { total: 4, proven: 1, results: [] } }));
  expect(partial.container.textContent).toContain("1 of 4 requirements proven by Rovara's checks");
  expect(partial.container.querySelector(".rv-section-head [data-tone]")?.getAttribute("data-tone")).toBe("idle");
  partial.unmount();
  const all = wrap(stepWith({ ...PROOF, requirements: { total: 2, proven: 2, results: [] } }));
  expect(all.container.textContent).toContain("2 of 2 requirements proven by Rovara's checks");
  expect(all.container.querySelector(".rv-section-head [data-tone]")?.getAttribute("data-tone")).toBe("ok");
});

it("ProofStep: says Still running beside the count while a plan item is still being built and checked", () => {
  const running = { ...PLAN, tasks: PLAN.tasks.map(task => ({ ...task, status: task.status === "running" ? "running" : "done" })) };
  const index = readProofIndex({ ...PROOF, items: [], requirements: { total: 3, proven: 0, results: [] } }), plan = readPlan(running);
  const f = wrap(h(ProofStep, { rows: proofRows(plan.requirements, index.items, plan.tasks), items: index.items, requirements: index.requirements }));
  expect(f.container.textContent).toContain("0 of 3 requirements proven by Rovara's checks");
  expect(f.container.textContent).toContain("Still running");
});

it("ProofStep: a count of no requirements falls back to the page's own words", () => {
  const f = wrap(stepWith({ ...PROOF, requirements: { total: 0, proven: 0, results: [] } }));
  expect(f.container.textContent).toContain("1 of 2 criteria proven");
});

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
  const f = rail({ ...PROOF, requirements: { total: 5, proven: 2, results: [] } });
  await waitFor(() => expect(f.container.textContent).toContain("2 of 5 requirements proven by Rovara's checks"));
});
