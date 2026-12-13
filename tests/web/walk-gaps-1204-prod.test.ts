// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { DecisionCardsViewReaderSchema, SessionViewReaderSchema } from "@agentx/contracts/web";
import { workPlan } from "../../packages/cloud-server/src/work-reads.js";
import { readPlan, readTask, readTaskList, taskStepRows, workRows } from "../../packages/ui/src/api/work.js";
import { SessionHeader } from "../../packages/ui/src/screens/session/SessionHeader.js";
import { distinctProblems, sentenceKey } from "../../packages/ui/src/design/DecisionProblems.js";
import { plainEventText, plainNote } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { CARDS, ID, NOW, TASKS, decisionsView } from "./support/work-fixture.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { workRows as readOnlyRows } from "../../packages/ui/src/api/work-read.js";
import { readFileSync } from "node:fs";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(() => { cleanup();vi.unstubAllGlobals();localStorage.clear(); });

const TASK = "11111111-1111-4111-8111-111111111111";
const PR = { repository: "acme/payments", number: 23, url: "https://github.com/acme/payments/pull/23", state: "open" as const };
const raw = (workflow: Record<string, unknown> | undefined, status = "RUNNING", extra: Record<string, unknown> = {}) => ({ taskId: TASK, title: "Append a line", project: "payments", status, updatedAt: "2026-12-04T18:25:00.000Z", createdAt: "2026-12-04T18:00:00.000Z", workflow, ...extra });
const states = (task: unknown, planVersion?: number) => Object.fromEntries(taskStepRows(readTask(task), undefined, planVersion).map(row => [row.name, row.state]));

// ---- G1204-63: the tracker after the pull request opened ----
describe("G1204-63 the steps a task went through, once its pull request is open", () => {
 it("ticks Build, Check and Review for a row that cannot prove its stage order (a list row of a Quick task) when a pull request was opened", () => {
  const listed = raw({ stage: "WAIT_FOR_MERGE", state: "WAITING", path: "QUICK", programmed: true }, "SUCCEEDED", { pullRequests: [PR] });
  expect(states(listed, 1)).toEqual({ Request: "done", Plan: "done", "Plan approval": "done", Build: "done", Check: "done", Review: "done", "Pull request": "waiting" });
  // Stage names Cloud does not know, with a pull request served, prove the same.
  expect(states(raw({ stage: "SOMETHING_NEW", state: "WAITING", programmed: true }, "SUCCEEDED", { pullRequests: [PR] }))).toMatchObject({ Build: "done", Check: "done", Review: "done" });
 });
 it("still claims nothing for such a row while no pull request is served", () => {
  const listed = raw({ stage: "WAIT_FOR_MERGE", state: "WAITING", path: "QUICK", programmed: true }, "SUCCEEDED", { pullRequests: [] });
  expect(states(listed)).toMatchObject({ Build: "todo", Check: "todo", Review: "todo" });
  // A pull request alone does not tick the steps of a task that is still building.
  expect(states(raw({ stage: "IMPLEMENT", state: "RUNNING", programmed: true }, "RUNNING", { pullRequests: [PR] }))).toMatchObject({ Build: "current", Check: "todo" });
 });
});
describe("G1204-64 and G1204-65 the merge card, the header and the tracker agree", () => {
 it("the page header says the same, not 'Needs you' or 'Needs a person'", () => {
  const session = SessionViewReaderSchema.parse(workspaceFixture({ status: "needs_person" }, { status: "SUCCEEDED" }));
  const header = (chipState?: "waiting_for_approval") => { const ui = renderUi(h(MemoryRouter, {}, h(SessionHeader, { session, onAction: () => undefined, ...(chipState === undefined ? {} : { chipState }) })));const text = screen.getByTestId("session-status").textContent ?? "";ui.unmount();return text; };
  expect(header()).toContain("Needs you");
  const said = header("waiting_for_approval");
  expect(said).toContain("Waiting for a teammate's approval");
  expect(said).not.toContain("Needs you");
  expect(said).not.toContain("Needs a person");
 });
});
describe("G1204-76 a pull request the owner approved says a teammate must merge it, everywhere", () => {
 it("the page header says Waiting for a teammate to merge, not Needs you", () => {
  const session = SessionViewReaderSchema.parse(workspaceFixture({ status: "needs_person" }, { status: "SUCCEEDED" }));
  const header = (chipState?: "waiting_for_merger") => { const ui = renderUi(h(MemoryRouter, {}, h(SessionHeader, { session, onAction: () => undefined, ...(chipState === undefined ? {} : { chipState }) })));const text = screen.getByTestId("session-status").textContent ?? "";ui.unmount();return text; };
  expect(header()).toContain("Needs you");
  const said = header("waiting_for_merger");
  expect(said).toContain("Waiting for a teammate to merge");
  expect(said).not.toContain("Needs you");
  expect(said).not.toContain("Needs a person");
 });
});

// ---- G1204-62: the Note and "Worth a look" are one sentence ----
describe("G1204-62 a point and the reason line that repeats it show once", () => {
 const point = (text: string, severity: string) => ({ text, severity });
 it("compares without the '(claim N: ...)' suffix and the closing full stop, and keeps the stronger label", () => {
  const said = "The check only looks at the last line of the file";
  expect(sentenceKey(said + " (claim 2: README.md ends with the line Done.)")).toBe(said);
  expect(sentenceKey(said + ".")).toBe(said);
  const once = distinctProblems(["Note: " + said + " (claim 2: README.md ends with the line Done.)"], [point(said + ".", "note")]);
  expect(once.lines).toEqual([]);
  expect(once.points).toEqual([point(said + ".", "note")]);
  // A reason line with the stronger label still wins over the point.
  const stronger = distinctProblems(["Must fix: " + said + " (claim 2: x)"], [point(said, "note")]);
  expect(stronger.lines).toHaveLength(1);
  expect(stronger.points).toEqual([]);
  // Another sentence is kept.
  expect(distinctProblems(["Note: Something else (claim 1: y)"], [point(said, "note")]).lines).toHaveLength(1);
 });
});

describe("the review reads as on the change", () => {
 it("G1204-71 words the review as on the change, finished or not", () => {
  expect(plainNote("Rovara is running the code review on this candidate.", false)).toBe("Rovara is running the code review on the change.");
  expect(plainEventText("AgentX is running the security review on this candidate.", true)).toBe("Rovara ran the security review on the change.");
 });
});

// ---- G1204-72: the plan side panel ----
describe("G1204-72 the plan side panel shows each claim once and what is not changing", () => {
 it("Cloud serves the plan's Not changing items", () => {
  const served = workPlan({ plan: { taskId: TASK, document: "plan", version: 1, approved: false, current: true, content: { schemaVersion: 1, title: "Retry failed payments", claims: [{ id: "1", text: "Payments that fail with a timeout are retried." }, { id: "2", text: "A payment is never charged twice." }], notChanging: ["The refund flow stays as it is."] } } });
  expect(served["notChanging"]).toEqual(["The refund flow stays as it is."]);
  expect(readPlan(served).notChanging).toEqual(["The refund flow stays as it is."]);
  expect(workPlan({ plan: { content: { claims: [] } } })["notChanging"]).toBeUndefined();
 });
});

// ---- G1204-64 on the Work list: a row cannot say "Merge" when the list does not know the pull request is mergeable ----
describe("G1204-64 the Work list row for a merge card says what is true either way", () => {
 const decisions = readDecisions(DecisionCardsViewReaderSchema.parse(decisionsView(CARDS)));
 it("says the pull request is open, not 'Merge' (the list does not read whether it waits on a teammate's approval)", () => {
  for (const rows of [workRows(readTaskList({ tasks: TASKS }), decisions, NOW), readOnlyRows(readTaskList({ tasks: TASKS }), decisions, NOW)]) {
   const merge = rows.find(row => row.id === ID.merge)!;
   expect(merge).toMatchObject({ group: "you", need: "Pull request open", step: "pull_request" });
   expect(merge.need).not.toBe("Merge");
  }
 });
});

// ---- the waiting step of the tracker is drawn (readable in both colour modes: quiet muted text on the sunken surface, like the grey 'Waiting for' chip) ----
describe("the tracker's waiting step has its own marker colours", () => {
 it("styles data-state=waiting with theme tokens, not the faint 'next' circle colours", () => {
  const css = readFileSync("packages/ui/src/design/parts/decision-timeline.css", "utf8");
  expect(css).toMatch(/li\[data-state=waiting\]>\.rv-task-timeline-marker\{color:var\(--rv-text-muted\);background:var\(--rv-bg-sunken\)\}/u);
 });
});

