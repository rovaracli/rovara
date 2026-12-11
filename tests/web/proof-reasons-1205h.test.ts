// @vitest-environment jsdom
// Batch 1205H, G1205-243: the task page's proof and checks say what Code 1.36 sent. A check that could not run reads "Couldn't run: <reason>" (never Failed), one that failed before the change too reads "Already failing
// before this change", a reason that names a missing project secret carries one "Add NAME" link to the project's secrets form, and a requirement is never "No check covered it" while a check is linked to it.
import { expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { proofRows, readPlan, readProofIndex } from "../../packages/ui/src/api/work.js";
import { ProofStep } from "../../packages/ui/src/screens/session/ProofStep.js";
import { RailChecks } from "../../packages/ui/src/screens/session/stream/RailPanels.js";
import { TaskCheckOutcomeView } from "../../packages/ui/src/screens/session/TaskCheckOutcomeView.js";
import { secretNamesIn, addSecretPath, recordedResultsWords } from "../../packages/ui/src/screens/session/CheckReason.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { h } from "./support/h.js";
import { PLAN } from "./support/work-fixture.js";

const TASK_ID = "11111111-1111-4111-8111-111111111111";
const REASON = "needs secret E2E_DUMMY_API_TOKEN";
// The beta task: "npm test" could not run for a missing secret, the README check passed; Code counts one of two requirements proven and one linked to a check that did not give a verdict.
const EVIDENCE = { taskId: TASK_ID, items: [
  { id: "check:0", title: "npm test", kind: "check_result", verdict: "fail", criterionIds: ["2"], couldntRun: REASON },
  { id: "check:1", title: "README mentions the change", kind: "check_result", verdict: "pass", criterionIds: ["1", "1.1"] },
  { id: "check:2", title: "Lint", kind: "check_result", verdict: "fail", criterionIds: [], alreadyFailing: true },
], requirements: { total: 2, proven: 1, results: [{ id: "1", result: "proven", basis: "file_content" }, { id: "2", result: "not_tested" }] } };
const PLAN_2 = { ...PLAN, requirements: [
  { id: "1", title: "The README names the change", criteria: [{ id: "1.1", when: "", then: "The README names the change.", taskIds: [] }] },
  { id: "2", title: "The unit tests pass", criteria: [{ id: "2", when: "", then: "The unit tests pass.", taskIds: [] }] },
] };

// The project's secrets read: Code says who may add one (`canEdit`). The Add button is only for a person it says may; a read that is not served or failed draws none.
const SECRETS = "/v1/app/projects/web/secrets";
const secretsRead = (canEdit: boolean | "fails") => async (request: { path: string }) => request.path === SECRETS ? (canEdit === "fails" ? { status: 500, body: { error: { code: "INTERNAL", message: "no" } } } : { status: 200, body: { project: "web", canEdit, secrets: [] } }) : { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
const wrap = (element: ReturnType<typeof h>, host = fakeHost(secretsRead(true))) => renderUi(h(AppHostProvider, { host: host.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, { children: h(MantineDesktopArea, { children: element }) }) }) }));
const step = (body: unknown, project: string | null = "web") => {
  const index = readProofIndex(body), read = readPlan(PLAN_2);
  return h(ProofStep, { rows: proofRows(read.requirements, index.items, read.tasks), items: index.items, requirements: index.requirements, plan: read.requirements, ...(project === null ? {} : { project }) });
};

it("reads what Cloud passes on about a check that could not run or was already failing, and nothing else", () => {
  const items = readProofIndex(EVIDENCE).items;
  expect(items[0]).toMatchObject({ couldntRun: REASON });
  expect(items[2]).toMatchObject({ alreadyFailing: true });
  expect(items[1]).not.toHaveProperty("couldntRun");
  // A reason with hidden characters, an empty one or a non-string is dropped; so is any other value of alreadyFailing.
  const odd = readProofIndex({ items: [{ id: "a", title: "A", kind: "check_result", verdict: "fail", couldntRun: "x‮y" }, { id: "b", title: "B", kind: "check_result", verdict: "fail", couldntRun: "  " }, { id: "c", title: "C", kind: "check_result", verdict: "fail", couldntRun: 3, alreadyFailing: "yes" }] }).items;
  for (const item of odd) { expect(item).not.toHaveProperty("couldntRun"); expect(item).not.toHaveProperty("alreadyFailing"); }
});

it("names the secrets a reason asks for, and the form address that fills a name in", () => {
  expect(secretNamesIn("needs secret E2E_DUMMY_API_TOKEN")).toEqual(["E2E_DUMMY_API_TOKEN"]);
  expect(secretNamesIn("needs secrets STRIPE_TEST_KEY, DB_URL")).toEqual(["STRIPE_TEST_KEY", "DB_URL"]);
  expect(secretNamesIn("pnpm isn't installed")).toEqual([]);
  expect(secretNamesIn(undefined)).toEqual([]);
  expect(addSecretPath("web app", "E2E_DUMMY_API_TOKEN")).toBe("/app/projects/web%20app?tab=environment&secret=E2E_DUMMY_API_TOKEN");
});

it("ProofStep: a check that could not run says Couldn't run with its reason and an Add button, never Failed; an already-failing one says so", async () => {
  const f = wrap(step(EVIDENCE));
  const notes = screen.getByTestId("proof-check-notes");
  await within(notes).findByRole("link", { name: "Add E2E_DUMMY_API_TOKEN" });
  expect(within(notes).getByText("npm test")).toBeTruthy();
  expect(notes.textContent).toContain("Couldn't run: needs secret E2E_DUMMY_API_TOKEN");
  expect(notes.textContent).toContain("Already failing before this change");
  expect(notes.textContent).not.toMatch(/failed/iu);
  const add = within(notes).getByRole("link", { name: "Add E2E_DUMMY_API_TOKEN" });
  expect(add.getAttribute("href")).toBe("/app/projects/web?tab=environment&secret=E2E_DUMMY_API_TOKEN");
  // No other check offers the button, and the table never calls the unrun check a failure.
  expect(within(notes).getAllByRole("link")).toHaveLength(1);
  expect(f.container.textContent).not.toContain("(failed)");
  // Each check without a verdict is said once: "Also checked" does not repeat the already-failing Lint.
  expect(f.container.querySelector(".rv-proof-also")).toBeNull();
});

it("Add NAME is only offered to a person Code says may add secrets: a reader, a read that fails and a Code without the read all see the reason and no button", async () => {
  for (const canEdit of [false, "fails"] as const) {
    const host = fakeHost(secretsRead(canEdit)), f = wrap(step(EVIDENCE), host);
    await waitFor(() => expect(host.request).toHaveBeenCalledWith(expect.objectContaining({ path: SECRETS })));
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(screen.getByTestId("proof-check-notes").textContent).toContain("Couldn't run: needs secret E2E_DUMMY_API_TOKEN");
    expect(within(screen.getByTestId("proof-check-notes")).queryAllByRole("link")).toHaveLength(0);
    f.unmount();
  }
  const none = fakeHost(async () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "not yet" } } }));
  wrap(step(EVIDENCE), none);
  await waitFor(() => expect(none.request).toHaveBeenCalled());
  expect(screen.queryByRole("link", { name: /^Add / })).toBeNull();
});

it("reads nothing about secrets when no check names one", async () => {
  const host = fakeHost(secretsRead(true));
  wrap(step({ taskId: TASK_ID, items: [{ id: "a", title: "Lint", kind: "check_result", verdict: "fail", criterionIds: [], alreadyFailing: true }] }), host);
  await new Promise(resolve => setTimeout(resolve, 20));
  expect(host.request).not.toHaveBeenCalledWith(expect.objectContaining({ path: SECRETS }));
});

it("ProofStep: with no project there is the reason and no button; with no reason or state there is no note at all", () => {
  const f = wrap(step(EVIDENCE, null));
  expect(screen.getByTestId("proof-check-notes").textContent).toContain("Couldn't run: needs secret E2E_DUMMY_API_TOKEN");
  expect(within(screen.getByTestId("proof-check-notes")).queryAllByRole("link")).toHaveLength(0);
  f.unmount();
  const plain = wrap(step({ ...EVIDENCE, items: EVIDENCE.items.map(item => ({ id: item.id, title: item.title, kind: item.kind, verdict: item.verdict, criterionIds: item.criterionIds })) }));
  expect(screen.queryByTestId("proof-check-notes")).toBeNull();
  plain.unmount();
});

it("ProofStep: a requirement Code did not count as tested never says 'No check covered it' while a check is linked to it", () => {
  wrap(step(EVIDENCE));
  const two = document.querySelector("tr[data-requirement='2']")!;
  expect(two.textContent).toContain("Not proven");
  expect(two.textContent).toContain("Its check couldn't run.");
  expect(two.textContent).not.toContain("No check covered it");
});

it("ProofStep: 'No check covered it' stays for a requirement no check is linked to, and a linked passing check says it ran but did not prove it", () => {
  const items = [{ id: "check:0", title: "Unit tests", kind: "check_result", verdict: "pass", criterionIds: ["2"] }];
  wrap(step({ taskId: TASK_ID, items, requirements: { total: 3, proven: 0, results: [{ id: "1", result: "not_tested" }, { id: "1.1", result: "not_tested" }, { id: "2", result: "not_tested" }] } }));
  expect(document.querySelector("tr[data-requirement='1']")!.textContent).toContain("No check covered it");
  expect(document.querySelector("tr[data-requirement='2']")!.textContent).toContain("Checked, but Rovara's count did not show it proven.");
  expect(document.querySelector("tr[data-requirement='2']")!.textContent).not.toContain("No check covered it");
});

it("RailChecks: the badge reads Couldn't run or Already failing, not Failed, and the Add button is there", async () => {
  const host = fakeHost(async request => request.path === SECRETS ? { status: 200, body: { project: "web", canEdit: true, secrets: [] } } : request.path === "/v1/app/tasks/" + TASK_ID + "/evidence" ? { status: 200, body: EVIDENCE } : request.path.startsWith("/v1/app/tasks/" + TASK_ID + "/documents/plan") ? { status: 200, body: PLAN_2 } : { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } });
  const f = wrap(h(RailChecks, { taskId: TASK_ID, project: "web" }), host);
  await waitFor(() => expect(f.container.querySelectorAll("li[data-check-state]")).toHaveLength(3));
  const states = [...f.container.querySelectorAll("li[data-check-state]")].map(row => [row.getAttribute("data-check-state"), row.textContent]);
  expect(states[0]![0]).toBe("couldnt_run");
  expect(states[0]![1]).toContain("Couldn't run");
  expect(states[0]![1]).toContain("Couldn't run: needs secret E2E_DUMMY_API_TOKEN");
  expect(states[0]![1]).not.toContain("Failed");
  expect(states[1]![1]).toContain("Passed");
  expect(states[2]![0]).toBe("already_failing");
  expect(states[2]![1]).toContain("Already failing before this change");
  expect((await screen.findByRole("link", { name: "Add E2E_DUMMY_API_TOKEN" })).getAttribute("href")).toBe("/app/projects/web?tab=environment&secret=E2E_DUMMY_API_TOKEN");
  // The counts add up and say nothing twice: one headline for the three checks, no badge repeating the reason line, and the requirement says only that its check couldn't run.
  expect(f.container.textContent).toContain("3 checks: 1 passed, 1 couldn't run, 1 already failing");
  expect(f.container.textContent).not.toContain("3 recorded results");
  expect(states[0]![1]!.match(/Couldn't run/giu)).toHaveLength(1);
  expect(states[2]![1]!.match(/Already failing/giu)).toHaveLength(1);
  expect(f.container.querySelectorAll("li[data-check-state] .mantine-Badge-root")).toHaveLength(1);
  expect(f.container.querySelector("li[data-requirement='2']")!.textContent).toContain("Its check couldn't run.");
});

it("the rail's headline reads 'Checks that ran: 2' when every check gave a verdict, and counts each kind when some did not", () => {
  const item = (over: Record<string, unknown>) => ({ id: "x", title: "t", kind: "check_result", criterionIds: [], verdict: "pass", ...over }) as never;
  expect(recordedResultsWords([item({}), item({ verdict: "fail" })])).toBe("Checks that ran: 2");
  expect(recordedResultsWords([item({})])).toBe("Checks that ran: 1");
  expect(recordedResultsWords([item({}), item({ verdict: "fail", couldntRun: REASON }), item({ verdict: "fail", alreadyFailing: true }), item({ verdict: "fail" })])).toBe("4 checks: 1 passed, 1 failed, 1 couldn't run, 1 already failing");
  expect(recordedResultsWords([item({ verdict: "fail", couldntRun: REASON })])).toBe("1 check: 1 couldn't run");
});

it("a criterion's row does not turn red for a check that could not run, and a check that ran and failed still does", () => {
  const read = readPlan(PLAN_2);
  const ran = readProofIndex({ taskId: TASK_ID, items: [{ id: "a", title: "npm test", kind: "check_result", verdict: "fail", criterionIds: ["2"], couldntRun: REASON }] }).items;
  expect(proofRows(read.requirements, ran, read.tasks).find(row => row.criterion.id === "2")!.state).toBe("partly");
  const broke = readProofIndex({ taskId: TASK_ID, items: [{ id: "a", title: "npm test", kind: "check_result", verdict: "fail", criterionIds: ["2"] }] }).items;
  expect(proofRows(read.requirements, broke, read.tasks).find(row => row.criterion.id === "2")!.state).toBe("fail");
});

// The full task page's check outcome reads the workflow's recorded results (Code 1.36 adds `reason` and `alreadyFailing` to a result).
const DIGEST = "a".repeat(64);
const taskWith = (results: unknown[], extra: Record<string, unknown> = {}) => ({ taskId: TASK_ID, project: "web", title: "t", status: "SUCCEEDED", workflow: { candidate: { digest: DIGEST, repositories: [] }, verification: { candidateDigest: DIGEST, results } }, ...extra }) as never;

it("TaskCheckOutcomeView: a result with a reason reads Couldn't run: <reason> with the Add button, never Failed", async () => {
  wrap(h(TaskCheckOutcomeView, { task: taskWith([{ checkId: "npm test", status: "FAILED", reason: REASON }, { checkId: "README", status: "PASS" }]) }));
  const list = screen.getByRole("region", { name: "Check results" });
  expect(list.textContent).toContain("Couldn't run: needs secret E2E_DUMMY_API_TOKEN");
  expect(list.textContent).not.toContain("Failed");
  expect(await within(list).findByRole("link", { name: "Add E2E_DUMMY_API_TOKEN" })).toBeTruthy();
  expect(screen.getByTestId("task-check-outcome").textContent).toContain("Couldn't run");
});

it("TaskCheckOutcomeView: results from an older Code, with no `reason` and no `alreadyFailing`, read as they did: Couldn't run for a broken check, Failed for a real failure, no Add button", () => {
  wrap(h(TaskCheckOutcomeView, { task: taskWith([{ checkId: "npm test", status: "FAILED", programNotFound: true }, { checkId: "lint", status: "UNKNOWN" }, { checkId: "unit", status: "PASS" }]) }));
  const list = screen.getByRole("region", { name: "Check results" });
  expect(list.textContent).toContain("npm testCouldn't run");
  expect(list.textContent).toContain("lintCouldn't run");
  expect(list.textContent).not.toMatch(/Failed|:\s/u);
  expect(within(list).queryAllByRole("link")).toHaveLength(0);
});

it("TaskCheckOutcomeView: an already-failing result reads Already failing before this change and the task is not called failed", () => {
  wrap(h(TaskCheckOutcomeView, { task: taskWith([{ checkId: "lint", status: "FAILED", alreadyFailing: true }, { checkId: "unit", status: "PASS" }]) }));
  const outcome = screen.getByTestId("task-check-outcome");
  expect(outcome.textContent).toContain("Already failing before this change");
  expect(outcome.textContent).not.toContain("At least one check failed on this change");
  expect(outcome.textContent).toContain("Every check passed or was already failing before this change.");
});

it("TaskCheckOutcomeView: a check that ran and failed on this change is still Failed", () => {
  wrap(h(TaskCheckOutcomeView, { task: taskWith([{ checkId: "unit", status: "FAILED" }]) }));
  expect(screen.getByRole("region", { name: "Check results" }).textContent).toContain("Failed");
  expect(screen.getByTestId("task-check-outcome").textContent).toContain("At least one check failed on this change");
});
