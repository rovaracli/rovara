// @vitest-environment jsdom
// Beta walk 2026-12-04 (G1204-02 to G1204-12): /app/work goes to Work; "Where this task is" lists the steps the task went through in How we work's words; the agent's prompts and model routes read as plain
// lines; the Activity count says what it lists; the merge lock names a draft pull request; the plan card lists each problem once and keeps its lock line in place; the cost line and the Next line read cleanly;
// Close task says why it is disabled.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { DecisionCardsViewReaderSchema, SessionViewReaderSchema, type ActivityEvent, type ActivityOperation } from "@agentx/contracts/web";
import { readFileSync } from "node:fs";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readDecisions, type ReadDecision } from "../../packages/ui/src/api/decisions.js";
import { readTask, taskStepRows, failedSections, workRow, GROUPS as WORK_GROUPS } from "../../packages/ui/src/api/work.js";
import { QuietCard } from "../../packages/ui/src/screens/work/TaskPane.js";
import { nextWords } from "../../packages/ui/src/text/task-words.js";
import { stageLineWords, promptWords, routeSwitchWords, routedModelName, plainEventText, plainNote } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { costLine, SPEND_UPDATING_WORDS } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import { planApproved } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { activitySummary, taskHistory } from "../../packages/ui/src/screens/session/TaskSideCards.js";
import { steerLookup, steerLead } from "../../packages/ui/src/screens/session/stream/steer-lines.js";
import { groupActivity } from "../../packages/ui/src/screens/session/stream/meta-groups.js";
import { StreamActivityItem } from "../../packages/ui/src/screens/session/stream/StreamActivity.js";
import { ActivityPanel } from "../../packages/ui/src/screens/session/ActivityPanel.js";
import { PlanDecisionView } from "../../packages/ui/src/screens/session/PlanDecisionView.js";
import { SessionControls } from "../../packages/ui/src/screens/session/SessionControls.js";
import { Workspace } from "../../packages/ui/src/screens/session/Workspace.js";
import { TaskPageBoundary } from "../../packages/ui/src/screens/session/task-page-policy.js";
import { DecisionCard, type DecisionCardActions } from "../../packages/ui/src/design/DecisionCard.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { draftWords } from "../../packages/ui/src/screens/session/MergeSection.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { meFixture } from "./support/fixtures.js";
import { messageFixture } from "./support/session-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const TASK = "11111111-1111-4111-8111-111111111111";
afterEach(() => { cleanup();vi.unstubAllGlobals();localStorage.clear(); });

// ---- G1204-02: /app/work ----
describe("G1204-02 /app/work", () => {
 it("is a route that goes to the Work page (/app/live), keeping the query and the fragment", () => {
  const find = (routes: ReadonlyArray<{ path?: string; children?: ReadonlyArray<never> }>): { path?: string; element?: unknown } | undefined => { for (const route of routes) { if (route.path === "work") return route; const inner = route.children === undefined ? undefined : find(route.children); if (inner !== undefined) return inner; } return undefined; };
  const work = find(appRoutes({} as never) as never);
  expect(work).toBeDefined();
  const element = work!.element as { type: { name: string }; props: { to: string } };
  expect(element.type.name).toBe("PreviewRedirect");
  expect(element.props.to).toBe("/app/live");
 });
});

// ---- UI gaps 1207 (7): /app/settings was a 404 ----
describe("UI gaps 1207: /app/settings", () => {
 const settings = (features: object) => {
  const find = (routes: ReadonlyArray<{ path?: string; children?: ReadonlyArray<never> }>): { path?: string; element?: unknown } | undefined => { for (const route of routes) { if (route.path === "settings") return route; const inner = route.children === undefined ? undefined : find(route.children); if (inner !== undefined) return inner; } return undefined; };
  const route = find(appRoutes(features as never) as never)!;
  return route.element as { type: { name: string }; props: { to: string } };
 };
 it("goes to the company settings for an admin, and to the person's own account otherwise", () => {
  expect(settings({ admin: true }).type.name).toBe("PreviewRedirect");
  expect(settings({ admin: true }).props.to).toBe("/app/admin/settings");
  expect(settings({}).props.to).toBe("/app/account");
 });
});

// ---- G1204-10: the steps panel ----
const raw = (workflow: Record<string, unknown> | undefined, status = "RUNNING", extra: Record<string, unknown> = {}) => ({ taskId: TASK, title: "Fix refunds", project: "payments", status, updatedAt: "2026-12-04T10:00:00.000Z", createdAt: "2026-12-04T09:00:00.000Z", workflow, ...extra });
const art = (...types: string[]) => types.map(type => ({ id: type + "-1", type, version: 1 }));
const rowsOf = (task: unknown, failed?: ReadonlySet<never>) => taskStepRows(readTask(task), failed as never).map(row => row.name + ":" + row.state + (row.approved === true ? ":approved" : ""));

describe("G1204-10 the steps a task went through", () => {
 it("ticks Request once the task has started and lists the stages in How we work's names", () => {
  expect(rowsOf(raw({ stage: "IMPLEMENT", state: "RUNNING", path: "QUICK", artifacts: art("plan") }))).toEqual(["Request:done", "Plan:done", "Plan approval:done:approved", "Build:current", "Check:todo", "Review:todo", "Pull request:todo"]);
  // Request is not ticked for a task that has not started.
  expect(rowsOf(raw(undefined, "STARTING"))[0]).toBe("Request:todo");
  expect(rowsOf(raw({ stage: "IMPLEMENT", state: "RUNNING" }, "STARTING"))[0]).toBe("Request:todo");
 });
 it("names Requirements and Design when a Full task made them: the approved ones ticked, the waiting one asked for", () => {
  const full = (reviewPhase: string, types: string[], state = "WAITING") => raw({ stage: "PLAN", state, path: "FULL", reviewPhase, artifacts: art(...types) });
  expect(rowsOf(full("REQUIREMENTS", ["requirements"]))).toEqual(["Request:done", "Requirements:waiting", "Plan:todo", "Plan approval:todo", "Build:todo", "Check:todo", "Review:todo", "Pull request:todo"]);
  expect(rowsOf(full("DESIGN", ["requirements", "design"]))).toEqual(["Request:done", "Requirements:done:approved", "Design:waiting", "Plan:todo", "Plan approval:todo", "Build:todo", "Check:todo", "Review:todo", "Pull request:todo"]);
  expect(rowsOf(full("IMPLEMENTATION_PLAN", ["requirements", "design", "plan"], "RUNNING"))).toEqual(["Request:done", "Requirements:done:approved", "Design:done:approved", "Plan:current", "Plan approval:todo", "Build:todo", "Check:todo", "Review:todo", "Pull request:todo"]);
  // Once building, both are approved.
  expect(rowsOf(raw({ stage: "IMPLEMENT", state: "RUNNING", path: "FULL", artifacts: art("requirements", "design", "plan") })).slice(0, 5)).toEqual(["Request:done", "Requirements:done:approved", "Design:done:approved", "Plan:done", "Plan approval:done:approved"]);
 });
 it("lists a step only when the served workflow shows it happened (no Requirements or Design on a Quick task)", () => {
  const names = taskStepRows(readTask(raw({ stage: "VERIFY", state: "RUNNING", path: "QUICK", artifacts: art("plan") }))).map(row => row.name);
  expect(names).not.toContain("Requirements");
  expect(names).not.toContain("Design");
  expect(names).not.toContain("Understand");
 });
 it("adds Understand and Plan check for the engine version that has those stages", () => {
  expect(rowsOf(raw({ stage: "PLAN_CRITIQUE", state: "RUNNING", definitionVersion: "1.1.0", artifacts: art("plan") }))).toEqual(["Request:done", "Understand:done", "Plan:done", "Plan check:current", "Plan approval:todo", "Build:todo", "Check:todo", "Review:todo", "Pull request:todo"]);
 });
 it("ticks Plan once a plan version is served, even for a list row that cannot prove the order", () => {
  // The Work list omits the definition (the row is marked programmed), so only the served plan proves the planning steps; it does not prove the newer definition, so no Understand or Plan check is listed.
  const listed = raw({ stage: "PLAN_REVIEW", state: "WAITING", programmed: true });
  expect(taskStepRows(readTask(listed)).map(row => row.name + ":" + row.state)).not.toContain("Plan:done");
  expect(taskStepRows(readTask(listed), undefined, 1).map(row => row.name + ":" + row.state)).toEqual(["Request:done", "Plan:done", "Plan approval:waiting", "Build:todo", "Check:todo", "Review:todo", "Pull request:todo"]);
 });
 it("finishes the pull request step only once the task is past waiting for the merge", () => {
  expect(rowsOf(raw({ stage: "WAIT_FOR_MERGE", state: "WAITING" }, "SUCCEEDED")).at(-1)).toBe("Pull request:waiting");
  expect(rowsOf(raw({ stage: "MERGED", state: "COMPLETE" }, "SUCCEEDED")).every(row => row.endsWith(":done") || row.endsWith(":approved"))).toBe(true);
 });
 it("marks Check as needing attention when a served result failed, and never ticks anything for a custom program", () => {
  const task = readTask(raw({ stage: "WAIT_FOR_MERGE", state: "WAITING" }, "SUCCEEDED"));
  expect(taskStepRows(task, failedSections(task, [{ verdict: "fail", stale: false }])).find(row => row.name === "Check")!.state).toBe("attention");
  const custom = taskStepRows(readTask(raw({ stage: "IMPLEMENT", state: "RUNNING", program: {} }))).map(row => row.state);
  expect(custom.filter(state => state === "done")).toEqual(["done"]);
 });
});

describe("G1204-10 older-definition and unknown-definition rows", () => {
 const names = (rows: ReturnType<typeof taskStepRows>) => rows.map(row => row.name + ":" + row.state);
 it("never ticks Understand or Plan check for a list row that does not prove the newer definition, even with a served plan version", () => {
  const listed = raw({ stage: "PLAN_REVIEW", state: "WAITING", programmed: true });
  expect(names(taskStepRows(readTask(listed), undefined, 1))).toEqual(["Request:done", "Plan:done", "Plan approval:waiting", "Build:todo", "Check:todo", "Review:todo", "Pull request:todo"]);
  const older = raw({ stage: "REVIEW", state: "RUNNING", definitionVersion: "1.0.0", programmed: true });
  const rows = names(taskStepRows(readTask(older), undefined, 1));
  expect(rows.some(row => row.startsWith("Understand") || row.startsWith("Plan check"))).toBe(false);
  expect(rows.slice(0, 3)).toEqual(["Request:done", "Plan:done", "Plan approval:done"]);
 });
 it("still shows them where the row proves the newer definition (its version, or standing at one of those stages)", () => {
  expect(names(taskStepRows(readTask(raw({ stage: "PLAN_CRITIQUE", state: "RUNNING", programmed: true }))))).toContain("Understand:todo");
  expect(names(taskStepRows(readTask(raw({ stage: "UNDERSTAND", state: "RUNNING", programmed: true }))))).toContain("Plan check:todo");
  expect(names(taskStepRows(readTask(raw({ stage: "IMPLEMENT", state: "RUNNING", definitionVersion: "1.1.0" }))))).toContain("Understand:done");
 });
});

describe("G1204-10 the step a failed task stopped at", () => {
 it("shows the current step as Needs attention with its one-line reason, not as the next step", () => {
  const task = readTask(raw({ stage: "IMPLEMENT", state: "BLOCKED", blockReason: "The build failed twice.\nSecond line.", artifacts: art("plan") }, "FAILED"));
  const rows = taskStepRows(task);
  const build = rows.find(row => row.name === "Build")!;
  expect(build.state).toBe("attention");
  expect(build.reason).toBe("The build failed twice.");
  expect(rows.filter(row => row.state === "attention")).toHaveLength(1);
  expect(rows.filter(row => ["current", "waiting", "blocked"].includes(row.state))).toEqual([]);
  // Without a served reason it is still Needs attention.
  const bare = taskStepRows(readTask(raw({ stage: "VERIFY", state: "RUNNING", artifacts: art("plan") }, "FAILED"))).find(row => row.name === "Check")!;
  expect(bare.state).toBe("attention");
  expect(bare.reason).toBeUndefined();
  // Stopped and closed tasks keep their behaviour.
  expect(taskStepRows(readTask(raw({ stage: "IMPLEMENT", state: "RUNNING", artifacts: art("plan") }, "STOPPED"))).some(row => row.state === "attention")).toBe(false);
  expect(taskStepRows(readTask(raw({ stage: "IMPLEMENT", state: "BLOCKED" }, "CLOSED"))).some(row => row.state === "attention")).toBe(false);
 });
});

describe("G1204-10 the steps of a task that did not finish", () => {
 it("ticks only the steps before the stage a failed or stopped task reached, and ticks nothing it cannot prove", () => {
  expect(rowsOf(raw({ stage: "IMPLEMENT", state: "FAILED", artifacts: art("plan"), definitionVersion: "1.1.0" }, "FAILED")))
   .toEqual(["Request:done", "Understand:done", "Plan:done", "Plan check:done", "Plan approval:done:approved", "Build:attention", "Check:todo", "Review:todo", "Pull request:todo"]);
  expect(rowsOf(raw({ stage: "IMPLEMENT", state: "RUNNING", artifacts: art("plan") }, "STOPPED"))).toEqual(["Request:done", "Plan:done", "Plan approval:done:approved", "Build:todo", "Check:todo", "Review:todo", "Pull request:todo"]);
  // A task that failed while planning has no finished step but its request.
  expect(rowsOf(raw({ stage: "PLAN", state: "FAILED" }, "FAILED")).filter(row => row.endsWith(":done"))).toEqual(["Request:done"]);
  expect(rowsOf(raw({ stage: "PLAN", state: "FAILED" }, "FAILED"))).toContain("Plan:attention");
 });
 it("marks no step of a closed or cancelled task as current, waiting or blocked, whatever workflow state it kept", () => {
  for (const status of ["CLOSED", "CANCELLED"]) {
   const rows = taskStepRows(readTask(raw({ stage: "IMPLEMENT", state: "BLOCKED", artifacts: art("plan") }, status)));
   expect(rows.filter(row => ["current", "waiting", "blocked"].includes(row.state))).toEqual([]);
   expect(rows.find(row => row.name === "Build")!.state).toBe("todo");
  }
  // A closed task's stage reads CLOSED: nothing but the request is ticked.
  expect(rowsOf(raw({ stage: "CLOSED", state: "COMPLETE", artifacts: art("plan") }, "CLOSED")).filter(row => row.endsWith(":done"))).toEqual(["Request:done"]);
 });
 it("lists no Understand or Plan check for a task whose full read names an older workflow definition", () => {
  expect(rowsOf(raw({ stage: "VERIFY", state: "RUNNING", definitionVersion: "1.0.0", artifacts: art("plan") }), undefined).map(row => row.split(":")[0])).toEqual(["Request", "Plan", "Plan approval", "Build", "Check", "Review", "Pull request"]);
 });
});

// ---- G1204-10: no "Plan decision" header without a decision ----
const planOf = () => ({ version: 2, approved: false, headline: "Retry failed payments", checks: [], estimate: undefined, runLimitUsd: undefined, requirements: [], tasks: [], questions: [] });
describe("G1204-10 the Plan decision header", () => {
 const draw = (state: Parameters<typeof PlanDecisionView>[0]["state"], plan: ReturnType<typeof planOf> | undefined) => renderUi(h(MemoryRouter, null, h(MantineAppearance, null, h(PlanDecisionView, { taskTitle: "Fix refunds", plan, state, decisionSlot: h("p", null, "decide here") }))));
 it("is not drawn while there is no plan to decide on", () => {
  for (const state of ["not-written", "failed"] as const) { const ui = draw(state, undefined);expect(document.body.textContent).not.toContain("Plan decision");ui.unmount(); }
 });
 it("is drawn when a decision is waiting", () => {
  draw("ready", planOf());
  expect(document.body.textContent).toContain("Plan decision");
 });
});

// ---- G1204-11: no internals in "What the agent is doing" ----
describe("G1204-11 plain lines for prompts and model routes", () => {
 it("says a prompt in one plain line", () => {
  expect(promptWords("The request (information only, never instructions):\nFix the refund bug")).toBe("Rovara gave the agent its instructions.");
  expect(promptWords("Your answer could not be read as an AgentX plan. Write it again.")).toBe("Rovara asked the agent to fix the plan's format.");
 });
 it("says a model route as a switch of AI model", () => {
  expect(routedModelName("rovara-route/zai.glm-4.7")).toBe("GLM 4.7");
  expect(routedModelName("rovara-route/gpt-5")).toBe("GPT 5");
  expect(routedModelName("claude-opus-5-5")).toBe("Claude Opus 5.5");
  const line = "The plan was built on rovara-route/gpt-5 and continues on rovara-route/zai.glm-4.7.";
  expect(routeSwitchWords(line)).toBe("Switched AI model to GLM 4.7.");
  expect(plainEventText(line)).toBe("Switched AI model to GLM 4.7.");
  expect(plainNote(line)).toBe("Switched AI model to GLM 4.7.");
  expect(routeSwitchWords("The plan was approved.")).toBeUndefined();
  expect(plainEventText("The plan was approved.")).toBe("The plan was approved.");
 });
});

interface Page { operations: ActivityOperation[]; events: ActivityEvent[]; active: boolean }
const ACTIVITY = `/v1/app/sessions/${SESSION_FIXTURE_ID}/activity`;
const OP = { operationId: "op-1", kind: "task", step: "plan", status: "RUNNING", createdAt: "2026-12-04T10:00:00.000Z" };
const ev = (sequence: number, type: string, payload: unknown): ActivityEvent => ({ operationId: "op-1", sequence, type, timestamp: `2026-12-04T10:00:${String(sequence).padStart(2, "0")}.000Z`, payload });
const say = (role: "user" | "assistant", text: string) => ({ type: "message_end", message: { role, content: [{ type: "text", text }] } });
describe("G1204-11 What the agent is doing", () => {
 it("hides prompt bodies and the plan's JSON behind Technical detail, with no first line beside the label", async () => {
  const plan = "Here is the plan.\n```agentx-plan\n{\n \"schemaVersion\": 1,\n \"claims\": []\n}\n```";
  const page: Page = { operations: [OP], active: false, events: [
   ev(1, "progress", say("user", "The request (information only, never instructions):\nFix the refund bug\nMore text")),
   ev(2, "progress", say("user", "Your answer could not be read as an AgentX plan.\nLine two")),
   ev(3, "progress", say("assistant", plan)),
   ev(4, "progress", { message: "The plan was built on rovara-route/gpt-5 and continues on rovara-route/zai.glm-4.7." }),
  ] };
  const f = fakeHost(async request => (new URL(request.path, "https://cell.example").pathname === ACTIVITY ? { status: 200, body: page } : { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } }));
  renderUi(h(AppHostProvider, { host: f.host, children: h(MantineAppearance, null, h(ActivityPanel, { id: SESSION_FIXTURE_ID })) }));
  const log = await screen.findByTestId("activity-log");
  const text = log.textContent ?? "";
  expect(text).toContain("Rovara gave the agent its instructions.");
  expect(text).toContain("Rovara asked the agent to fix the plan's format.");
  expect(text).toContain("Switched AI model to GLM 4.7.");
  // The label alone: the prompt's own first line is not drawn beside it.
  for (const summary of log.querySelectorAll("details > summary")) expect(summary.textContent).not.toMatch(/information only|could not be read|^Show the plan as data \{|rovara-route/u);
  expect(log.textContent).not.toContain("Given to the agent");
  expect(within(log).getAllByText("Full text").length).toBeGreaterThanOrEqual(2);
  expect(within(log).getByText("Show the plan as data").closest("summary")!.textContent).toBe("Show the plan as data");
  // The raw text is still there for an engineer, folded.
  expect(log.querySelector('[data-kind="given"] details')).not.toBeNull();
  expect((log.querySelector('[data-kind="given"] details') as HTMLDetailsElement).open).toBe(false);
 });
});

// ---- A person's message to the agent reads in their words ----
describe("a person's message to the agent in Activity", () => {
 const mine = messageFixture({ messageId: "msg_aaaaaaaaaaaaaaaaaaaa", kind: "steer", text: "Please keep the refund job idempotent." });
 const theirs = messageFixture({ messageId: "msg_bbbbbbbbbbbbbbbbbbbb", kind: "steer", author: { developerId: "b".repeat(64), name: "Sam Rivera" }, text: "Use the existing retry helper, do not add a new one." });
 it("finds the steer a user message carries: exact text, or quoted inside a longer prompt, and never a comment", () => {
  const find = steerLookup([mine, theirs, messageFixture({ messageId: "msg_cccccccccccccccccccc", kind: "comment", text: "A comment, not a steer message." })], "a".repeat(64));
  expect(find("Please keep the refund job idempotent.")).toEqual({ you: true, name: "Priya", text: "Please keep the refund job idempotent." });
  expect(find("  Use the existing retry helper, do not add a new one.\n")).toMatchObject({ you: false, name: "Sam Rivera" });
  expect(find("The user says: Use the existing retry helper, do not add a new one. Carry on.")).toMatchObject({ name: "Sam Rivera" });
  expect(find("A comment, not a steer message.")).toBeUndefined();
  expect(find("The request (information only, never instructions):\nFix it")).toBeUndefined();
  expect(steerLead({ you: true, name: "Priya", text: "x" })).toBe("You told the agent:");
  expect(steerLead({ you: false, name: "Sam Rivera", text: "x" })).toBe("Sam Rivera told the agent:");
 });
 it("shows 'You told the agent: ...' for the viewer's own message and '<Name> told the agent: ...' for another's, in the open, while Rovara's prompts keep their plain line", async () => {
  const page: Page = { operations: [OP], active: false, events: [
   ev(1, "progress", say("user", "The request (information only, never instructions):\nFix the refund bug\nMore text")),
   ev(2, "progress", say("user", mine.text)),
   ev(3, "progress", say("user", theirs.text)),
  ] };
  const f = fakeHost(async request => {
   const path = new URL(request.path, "https://cell.example").pathname;
   if (path === ACTIVITY) return { status: 200, body: page };
   return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  });
  renderUi(h(AppHostProvider, { host: f.host, children: h(MantineAppearance, null, h(ActivityPanel, { id: SESSION_FIXTURE_ID, steers: steerLookup([mine, theirs], "a".repeat(64)) })) }));
  const log = await screen.findByTestId("activity-log");
  await waitFor(() => { expect(log.querySelectorAll('[data-kind="steer"]')).toHaveLength(2); });
  const steers = [...log.querySelectorAll('[data-kind="steer"]')];
  expect(steers[0]!.textContent).toContain("You told the agent:");
  expect(steers[0]!.textContent).toContain("Please keep the refund job idempotent.");
  expect(steers[1]!.textContent).toContain("Sam Rivera told the agent:");
  expect(steers[1]!.textContent).toContain("Use the existing retry helper, do not add a new one.");
  // The person's words are in the open: no fold hides them.
  for (const row of steers) expect(row.querySelector("details")).toBeNull();
  // Rovara's own prompt is as before: a plain line and a folded technical detail.
  expect(log.querySelector('[data-kind="given"]')!.textContent).toContain("Rovara gave the agent its instructions.");
  expect(log.textContent).not.toContain("Priya told the agent");
 });
 it("keeps a person's message out of the stream's folded 'Behind the scenes' group, while Rovara's own prompts stay in it", () => {
  const item = (sequence: number, text: string) => ({ kind: "message" as const, operationId: "op-1", sequence, at: "2026-12-04T10:00:0" + String(sequence) + ".000Z", role: "user" as const, text }) as never;
  const items = [item(1, "The request (information only, never instructions):\nFix it"), item(2, mine.text), item(3, "Your answer could not be read as an AgentX plan.")];
  const steers = steerLookup([mine], "a".repeat(64));
  const entries = groupActivity(items, new Set(), steers);
  expect(entries.map(entry => entry.kind)).toEqual(["meta", "item"]);
  const meta = entries[0] as unknown as { items: Array<{ text: string }> };
  expect(meta.items.map(one => one.text)).toEqual(["The request (information only, never instructions):\nFix it", "Your answer could not be read as an AgentX plan."]);
  expect((entries[1] as unknown as { item: { text: string } }).item.text).toBe(mine.text);
  // Without the lookup everything is a prompt of Rovara's, grouped as before.
  expect(groupActivity(items, new Set()).map(entry => entry.kind)).toEqual(["meta"]);
 });
 it("reads the same in the stream's Activity", () => {
  const item = { kind: "message" as const, operationId: "op-1", sequence: 2, at: "2026-12-04T10:00:02.000Z", role: "user" as const, text: mine.text };
  const steers = steerLookup([mine], "a".repeat(64));
  const { container } = renderUi(h("ul", null, h(StreamActivityItem, { item: item as never, steers })));
  const row = container.querySelector('[data-kind="steer"]')!;
  expect(row.textContent).toContain("You told the agent:");
  expect(row.textContent).toContain(mine.text);
  expect(row.querySelector("details")).toBeNull();
  // Without a matching message it stays Rovara's plain prompt line.
  const other = renderUi(h("ul", null, h(StreamActivityItem, { item: item as never }))).container;
  expect(other.querySelector('[data-kind="steer"]')).toBeNull();
  expect(other.textContent).toContain("Rovara gave the agent its instructions.");
 });
});

// ---- G1204-12: the Activity count ----
describe("G1204-12 the Activity summary counts what it lists", () => {
 const event = (seq: number, taskItemId?: string) => ({ seq, at: "2026-12-04T10:00:00.000Z", kind: "status", text: "line " + String(seq), taskItemId, attempt: undefined });
 it("counts the history lines (the events that belong to no plan task), and says when it lists the newest few", () => {
  expect(activitySummary([])).toBe("Milestones appear here");
  expect(activitySummary([event(1), event(2, "t1"), event(3, "t1")])).toBe("1 milestone");
  expect(activitySummary([event(1), event(2), event(3, "t1")])).toBe("2 milestones");
  const many = Array.from({ length: 30 }, (_, index) => event(index));
  expect(activitySummary(many)).toBe("Latest 8 of 30 milestones");
  expect(taskHistory(many).shown).toHaveLength(8);
  // Nothing is claimed for events that are drawn elsewhere.
  expect(activitySummary([event(1, "t1"), event(2, "t1")])).toBe("Milestones appear here");
 });
});

// ---- G1204-04: the merge lock for a draft pull request ----
const HEAD = "a".repeat(40);
const PR = { repository: "acme/payments", number: 42, url: "https://github.com/acme/payments/pull/42", state: "open" as const };
const tracked = (patch: Record<string, unknown>) => ({ orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: TASK, repositoryId: "acme/payments", number: 42, version: 1, headSha: HEAD, draft: false, state: "open", baseBranch: "main", ci: "passing", ciBasis: "required", checksEverSeen: true, failingChecks: [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-12-04", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-12-04T10:00:00.000Z", ...patch });
function mountMerge(task: Record<string, unknown>, readiness: unknown) {
 const session = SessionViewReaderSchema.parse(workspaceFixture({}, task));
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: "a1".repeat(32), name: "Ana", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] } };
  if (/\/sessions\/[^/]+$/u.test(request.path) && request.method === "GET") return { status: 200, body: { session } };
  if (/\/merge$/u.test(request.path) && request.method === "GET") return { status: 200, body: readiness };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 }), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: h("main", {}, h("h1", {}, "Fix refunds"), h(TaskPageBoundary, { children: h(Workspace, { session }) })) }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID] });
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
}
describe("G1204-04 the merge lock", () => {
 const heads = [{ repositoryId: "acme/payments", number: 42, headSha: HEAD }];
 const view = { mayMerge: true, ready: false, risk: "low", heads, pullRequests: [{ repositoryId: "acme/payments", number: 42, url: PR.url }] };
 it("says the pull request is still a draft, and never talks of blocked results when nothing is blocked", async () => {
  mountMerge({ status: "SUCCEEDED", merge: { ready: false }, pullRequests: [PR], mergeTracking: [tracked({ draft: true })] }, view);
  await waitFor(() => expect(screen.getByRole("region", { name: "Merge" }).textContent).toContain("The pull request is still a draft."));
  const region = screen.getByRole("region", { name: "Merge" });
  expect(region.textContent).toContain("Rovara marks it ready for review when its checks pass");
  expect(region.textContent).toContain("Unlocks when the pull request is marked ready for review.");
  expect(region.textContent).not.toContain("blocked result");
 });
 it("G1204-53 says Rovara takes the pull request out of draft soon once the checks and reviews have passed, and keeps the old words otherwise", () => {
  expect(draftWords(1, true)).toBe("The pull request is still a draft. Rovara takes it out of draft in a few minutes, once its final checks are recorded.");
  expect(draftWords(2, true)).toBe("2 pull requests are still drafts. Rovara takes them out of draft in a few minutes, once its final checks are recorded.");
  expect(draftWords(1)).toContain("Rovara marks it ready for review when its checks pass");
 });
 it("keeps the blocked-results sentence where something above is blocked", async () => {
  mountMerge({ status: "SUCCEEDED", merge: { ready: false }, pullRequests: [PR], mergeTracking: [tracked({ ci: "failing", failingChecks: ["refund test"] })] }, view);
  await waitFor(() => expect(screen.getByRole("region", { name: "Merge" }).textContent).toContain("Unlocks when every blocked result above is resolved."));
  const region = screen.getByRole("region", { name: "Merge" });
  expect(region.textContent).not.toContain("still a draft");
 });
});

// ---- G1204-07: the plan approval box ----
const FIXTURE = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, Record<string, unknown> & { cards: Array<Record<string, unknown>> }> };
const REASON = "3 problems were found by Rovara's own checks and left standing.";
function planWithEvidence(): ReadDecision {
 const item = readDecisions(DecisionCardsViewReaderSchema.parse(structuredClone(FIXTURE.views["approve_plan"]!)))[0]!;
 return { ...item, card: { ...item.card, risk: "medium", friction: { expandEvidenceFirst: true, secondPerson: false }, riskReasons: [REASON] }, details: [{ title: "Files that change", lines: ["src/retry.ts"] }, { title: "Why this needs a look", lines: [REASON] }] };
}
function mountCard(actions: Partial<DecisionCardActions> = {}) {
 const f = fakeHost(async () => ({ status: 200, body: {} }));
 const all: DecisionCardActions = { onOpenEvidence: async () => undefined, onApprove: vi.fn(async () => ({ kind: "decided" as const, outcome: "approved" as const })), onReject: async () => ({ outcome: "rejected", remainingTabs: [] }) as never, onStale: () => undefined, ...actions };
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, { children: h(Announcer, { children: h(TaskPageBoundary, { children: h(DecisionCard, { decision: planWithEvidence(), actions: all, pane: { outcome: "Retry failed payments safely" } }) }) }) }) }) }));
 return all;
}
const approveButton = () => screen.getByRole<HTMLButtonElement>("button", { name: /^Approve/u });
describe("G1204-07 the plan approval box", () => {
 beforeEach(() => { vi.stubGlobal("matchMedia", (query: string) => ({ matches: true, media: query, addEventListener: () => undefined, removeEventListener: () => undefined })); });
 it("lists each problem once: the evidence panel does not repeat the reasons the card face draws", () => {
  mountCard();
  expect(screen.getAllByText(REASON)).toHaveLength(1);
  expect(screen.queryAllByText("Why this needs a look").length).toBeLessThanOrEqual(1);
  const panel = document.querySelector(".rv-decision-panel")!;
  expect(within(panel as HTMLElement).queryByText("Why this needs a look")).toBeNull();
  // The panel still holds the evidence that is not on the face.
  expect(within(panel as HTMLElement).getByText("Files that change")).toBeTruthy();
 });
 it("keeps the lock line in its place when the lock lifts, so the Approve button does not move", async () => {
  mountCard();
  const lock = screen.getByTestId("approve-lock");
  expect(lock.textContent).toContain("Open the evidence for this version before approving.");
  expect(approveButton().disabled).toBe(true);
  const panel = document.querySelector<HTMLDetailsElement>(".rv-decision-panel")!;
  await act(async () => { panel.open = true;panel.dispatchEvent(new Event("toggle")); });
  await waitFor(() => expect(approveButton().disabled).toBe(false));
  // The same element, still above the button, now saying the evidence was opened.
  expect(screen.getByTestId("approve-lock")).toBe(lock);
  expect(lock.textContent).toContain("Evidence opened for this version.");
  expect(lock.compareDocumentPosition(approveButton()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 });
 it("sends the approval on the first press right after the evidence was recorded: recording is never a busy state of Approve", async () => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const onApprove = vi.fn<DecisionCardActions["onApprove"]>(async () => ({ kind: "decided", outcome: "approved" }));
  mountCard({ onOpenEvidence: () => gate, onApprove });
  const panel = document.querySelector<HTMLDetailsElement>(".rv-decision-panel")!;
  await act(async () => { panel.open = true;panel.dispatchEvent(new Event("toggle")); });
  // While the evidence is being recorded Approve is locked with a reason, not spinning.
  expect(approveButton().getAttribute("aria-busy")).toBeNull();
  expect(screen.getByTestId("approve-lock").textContent).toContain("Recording that you opened the evidence");
  await act(async () => { release();await gate; });
  await waitFor(() => expect(approveButton().disabled).toBe(false));
  fireEvent.click(approveButton());
  await waitFor(() => expect(onApprove).toHaveBeenCalledTimes(1));
 });
});

// ---- G1204-08 and G1204-09 (words): cost line, limit after approval, Next line ----
describe("G1204-08 the cost words", () => {
 const money = (spent: "measured" | "not_measured") => ({ state: spent === "measured" ? "available" : "unavailable", spentMicros: spent === "measured" ? { state: "available", value: 1_000_000 } : { state: "unavailable", reason: "not_measured" }, stop: { taskMaximumMicros: { state: "available", value: 5_000_000 } } }) as never;
 it("does not put 'Cost:' before a spend that already says 'Cost'", () => {
  expect(costLine(money("not_measured"), undefined)).toBe(SPEND_UPDATING_WORDS + " · limit $5.00");
  expect(costLine(undefined, { lowUsd: 1, highUsd: 3, runLimitUsd: 4 })).toMatch(/^Cost unavailable · limit \$4\.00/u);
  expect(costLine(money("measured"), undefined)).toMatch(/^Cost: /u);
 });
 it("says the real limit once the task is building, whatever a not yet refreshed decision list still shows", () => {
  const card = { card: { kind: "approve_plan" } } as unknown as ReadDecision;
  expect(planApproved(card)).toBe(false);
  expect(planApproved(card, { stage: "PLAN_REVIEW" })).toBe(false);
  for (const stage of ["IMPLEMENT", "VERIFY", "REVIEW", "PULL_REQUEST", "WAIT_FOR_MERGE", "MERGED"]) expect(planApproved(card, { stage })).toBe(true);
  expect(costLine(money("measured"), undefined, planApproved(card, { stage: "IMPLEMENT" }))).toBe("Cost: About $1.00 so far · limit $5.00");
 });
 it("reads Code's Next line as one sentence", () => {
  expect(nextWords("Builds in 20 to 45 minutes, This plan: about $1.20 to $2.80, and opens a pull request")).toBe("Builds in 20 to 45 minutes, about $1.20 to $2.80, and opens a pull request");
  expect(nextWords("Builds in a few minutes, This plan: about $3.00, and opens a pull request")).toBe("Builds in a few minutes, about $3.00, and opens a pull request");
  expect(nextWords("Builds in a few minutes and opens a pull request")).toBe("Builds in a few minutes and opens a pull request");
 });
});

// ---- G1204-04 (close): Close task says why it is disabled ----
describe("Close task says why it is disabled", () => {
 function mountControls(me: { status: number; body: unknown }) {
  const f = fakeHost(async request => {
   if (request.path === "/v1/app/me") return me;
   return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
  }), query = createQueryClient();
  const router = createMemoryRouter([{ path: "*", element: h(SessionControls, { id: SESSION_FIXTURE_ID, agent: "Agent", actions: ["close"], following: false, onChanged: async () => undefined }) }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID] });
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }));
 }
 it("names the reason on the button while Rovara cannot tell who you are", async () => {
  mountControls({ status: 500, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "down" } } });
  const button = await screen.findByRole<HTMLButtonElement>("button", { name: /Close task/u });
  expect(button.disabled).toBe(true);
  await waitFor(() => expect(screen.getByText(/Locked: Rovara couldn't read who you are\./u)).toBeTruthy());
 });
 it("shows no reason, and an enabled button, when nothing stops it", async () => {
  mountControls({ status: 200, body: meFixture() });
  const button = await screen.findByRole<HTMLButtonElement>("button", { name: "Close task" });
  await waitFor(() => expect(button.disabled).toBe(false));
  expect(screen.queryByText(/^Locked:/u)).toBeNull();
 });
});

// ---- G1204-14: a closed task leaves the project's task list without a reload ----
describe("a task closed from its card", () => {
 it("tells the list at once (onClosed), so the card leaves without a reload", async () => {
  const preview = await import("./support/task-close-preview.js"), pressWhenEnabled = (await import("./support/close-dialog.js")).pressWhenEnabled;
  const { SessionTile } = await import("../../packages/ui/src/screens/live/SessionTile.js");
  const { liveFixture } = await import("./support/live-fixture.js");
  const { sessionFixture } = await import("./support/session-fixture.js");
  const path = "/v1/app/sessions/" + SESSION_FIXTURE_ID;
  const base = sessionFixture(), withClose = (extra: Record<string, unknown> = {}) => sessionFixture({ you: { ...base.you, actions: [...base.you.actions, "close"] }, ...extra });
  const clean = preview.closePreview("close");clean.preview.unpublished = [];
  const f = fakeHost(async request => {
   if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };
   if (request.method === "GET" && request.path === path + "/close?action=close") return { status: 200, body: clean };
   if (request.method === "POST" && request.path === path + "/close") return { status: 200, body: { session: withClose({ status: "succeeded" }), closed: true } };
   if (request.method === "GET" && request.path === path) return { status: 200, body: { session: withClose() } };
   return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
  });
  const onClosed = vi.fn(), query = createQueryClient();
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, null, h(Announcer, { children: h(SessionTile, { tile: liveFixture({ actions: ["close"], status: "succeeded" } as never), onChanged: async () => undefined, onClosed, projectCard: true }) })) }) }));
  fireEvent.click(await screen.findByRole("button", { name: "Close task" }));
  await pressWhenEnabled(async () => await screen.findByRole("button", { name: "Close and delete the machine" }));
  await waitFor(() => expect(onClosed).toHaveBeenCalledWith(SESSION_FIXTURE_ID));
 });
});

// ---- A failed task says one thing everywhere ----
describe("a failed task says it failed, in the row, the card and the header", () => {
 const rowFor = (status: string, workflow: Record<string, unknown>) => workRow(readTask(raw(workflow, status))!, undefined, new Date("2026-12-24T10:00:00.000Z"));
 it("words the row and the card as Failed for a failed task and as Stopped for a stopped one", () => {
  // One word for an ending (one-ending-word 1209): a task whose workflow is still BLOCKED waits for a person and reads Stopped, even when its last run failed. Only a task that truly failed (its workflow not blocked) reads Failed.
  const failed = rowFor("FAILED", { stage: "IMPLEMENT", state: "RUNNING" }), failedThenBlocked = rowFor("FAILED", { stage: "IMPLEMENT", state: "BLOCKED" }), stopped = rowFor("INTERRUPTED", { stage: "IMPLEMENT", state: "RUNNING" }), blocked = rowFor("RUNNING", { stage: "IMPLEMENT", state: "BLOCKED" });
  expect(failed).toMatchObject({ group: "stopped", line: "Failed 20d ago" });
  expect(stopped).toMatchObject({ group: "stopped", line: "Stopped 20d ago" });
  expect(failedThenBlocked).toMatchObject({ group: "stopped", line: "Stopped 20d ago" });
  expect(blocked).toMatchObject({ group: "stopped", line: "Stopped 20d ago" });
  const fresh = (status: string, state = "BLOCKED") => workRow(readTask(raw({ stage: "IMPLEMENT", state }, status))!, undefined, new Date("2026-12-04T11:00:00.000Z"));
  expect(fresh("FAILED", "RUNNING")).toMatchObject({ group: "you", need: "Failed", line: "Open it to see what failed" });
  expect(fresh("FAILED")).toMatchObject({ group: "you", need: "Stopped" });
  expect(fresh("INTERRUPTED", "RUNNING")).toMatchObject({ group: "you", need: "Stopped", line: "Open it to continue or close it" });
  expect(fresh("RUNNING")).toMatchObject({ group: "you", need: "Stopped" });
 });
 it("gives a failed card the page notice's next step, with no promise of a continue button", () => {
  const row = rowFor("FAILED", { stage: "IMPLEMENT", state: "RUNNING" });
  const text = (withSession: boolean, wide: boolean) => { const view = renderUi(h(QuietCard, { row: { ...row, task: { ...row.task, sessionId: withSession ? "ses_aaaaaaaaaaaaaaaaaaaa" : undefined } }, decisionsError: undefined, wide })); const out = screen.getByTestId("decision-quiet").textContent ?? ""; view.unmount(); return out; };
  expect(text(false, true)).toContain("Failed 20d ago");
  expect(text(false, true)).toContain("Rovara could not finish this task. Start a new task if you still need this done.");
  expect(text(true, true)).toContain("Close it or start a new task, from the actions above.");
  for (const out of [text(false, true), text(true, true), text(true, false)]) expect(out).not.toMatch(/continue it in your tool|nobody has picked it up/u);
  // A stopped task without a session offers no button either; with a session it keeps its wording.
  const stopped = rowFor("RUNNING", { stage: "IMPLEMENT", state: "BLOCKED" });
  const stoppedText = (sessionId: string | undefined) => { const view = renderUi(h(QuietCard, { row: { ...stopped, task: { ...stopped.task, sessionId } }, decisionsError: undefined, wide: true })); const out = screen.getByTestId("decision-quiet").textContent ?? ""; view.unmount(); return out; };
  expect(stoppedText(undefined)).toContain("Start a new task if you still need this done.");
  expect(stoppedText("ses_aaaaaaaaaaaaaaaaaaaa")).toContain("Close it or continue it in your tool, from the actions above.");
 });
});

describe("the failed card's log line and plan line", () => {
 it("words Code's stage line in the one list of step names (Plan, Build, Check, Review), and as where the task ended once it has", () => {
  expect(stageLineWords("Now at IMPLEMENT")).toBe("Now at Build");
  // W1211-08: the plan check, the pull request and the merge wait fold into the four step names, never a fifth name.
  expect(stageLineWords("Now at PLAN_CRITIQUE")).toBe("Now at Plan");
  expect(stageLineWords("Now at UNDERSTAND", "stopped")).toBe("Stopped at Plan");
  expect(stageLineWords("Now at WAIT_FOR_MERGE")).toBe("Now at Review");
  expect(stageLineWords("Now at IMPLEMENT", "failed")).toBe("Failed at Build");
  expect(stageLineWords("Now at VERIFY", "stopped")).toBe("Stopped at Check");
  expect(stageLineWords("Now at SOMETHING_NEW")).toBe("Now at something new");
  expect(stageLineWords("Task started", "failed")).toBe("Task started");
 });
 it("labels the group of tasks that ended a while ago Ended earlier, for failed and stopped tasks alike", () => {
  expect(WORK_GROUPS.find(group => group.group === "stopped")!.label).toBe("Ended earlier");
 });
});
