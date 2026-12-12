// @vitest-environment jsdom
// Batch 1204U: the task page shows what the task made. The side panel has Requirements and Design after approval, the Plan panel lists the planned checks, steps and versions, every requirement can be
// commented on (with the count and who reads it), the step tabs open their content under themselves and agree with "Where this task is", and the agent's markdown reads as text.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { planChanges } from "../../packages/ui/src/screens/session/stream/plan-diff.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readPlan, stepStatesFromRows, taskStepRows, readTask } from "../../packages/ui/src/api/work.js";
import { workPlan } from "../../packages/cloud-server/src/work-reads.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture, navFixture } from "./support/fixtures.js";
import { ID, TASKS, PLAN, PROOF, EVENTS, decisionsView } from "./support/work-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const TASK_ID = "11111111-1111-4111-8111-111111111111";
const at = "2026-10-23T12:00:00.000Z";
const art = (...types: string[]) => types.map((type, index) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: at }));
const REQUIREMENTS = { version: 1, approved: true, summary: { headline: "What you asked for", checks: [] }, requirements: [{ id: "1", title: "Retries are bounded", criteria: [{ id: "1", when: "", then: "Retries are bounded", taskIds: [] }] }, { id: "2", title: "A payment is never charged twice", criteria: [{ id: "2.1", when: "", then: "The key is checked", taskIds: [] }] }], tasks: [], questions: [] };
const DESIGN = { version: 1, approved: true, summary: { headline: "Retry with a growing wait", checks: [] }, requirements: [{ id: "1", title: "A retry waits longer each time", criteria: [{ id: "1", when: "", then: "A retry waits longer each time", taskIds: [] }] }], tasks: [], questions: [], files: ["src/retry.ts"], risks: ["A slow gateway could hold a retry open."] };
const planV1 = { version: 1, versions: [1, 2], approved: false, summary: { headline: "Retry failed payments", checks: [] }, requirements: [{ id: "1", title: "Payments are retried", criteria: [{ id: "1", when: "", then: "Payments are retried", taskIds: [] }] }, { id: "2", title: "A payment is never charged twice", criteria: [{ id: "2", when: "", then: "A payment is never charged twice", taskIds: [] }] }], tasks: [], questions: [] };

describe("G1204-144 the Plan panel shows the whole plan", () => {
 it("planChanges says nothing changed for identical versions", () => {
  expect(planChanges(readPlan(planV1), readPlan(planV1))).toEqual([]);
 });
 it("Cloud serves the checks in Code's plain words with the claims each proves, the steps and the versions", () => {
  const served = workPlan({ plan: { taskId: TASK_ID, document: "plan", version: 2, versions: [1, 2], approved: false, current: true,
   content: { schemaVersion: 1, title: "T", claims: [{ id: "1", text: "A" }], workBreakdown: { schemaVersion: 1, items: [{ id: "a", title: "Step one", description: "Do it", repository: "r", dependsOn: [] }] } },
   summary: { checks: [{ checkId: "p1", label: "Unit tests", does: "runs npx vitest run", builtin: false, proves: ["claim 1", "Not changing 1"], direction: "should fail now and pass after the change" }] } } });
  expect(served["versions"]).toEqual([1, 2]);
  expect(served["checkPlan"]).toEqual([{ id: "p1", label: "Unit tests", does: "runs npx vitest run", direction: "should fail now and pass after the change", builtin: false, claims: ["1"], other: ["Not changing 1"] }]);
  expect(served["steps"]).toEqual([{ title: "Step one", description: "Do it" }]);
  expect(readPlan(served)).toMatchObject({ versions: [1, 2], steps: [{ title: "Step one", description: "Do it" }], checkPlan: [{ label: "Unit tests", claims: ["1"] }] });
 });
});

describe("G1204-146 commenting is visible", () => {
 it("the talk drawer no longer shows an unexplained Unknown chip under Earlier messages", () => {
  const source = readFileSync("packages/ui/src/screens/session/SessionScreen.tsx", "utf8");
  expect(source).not.toContain('label="Earlier messages"');
  expect(source).toContain("TALK_COMMENTS_ARE_NOTES");
 });
});

// ---- the full task page ----
function mountDetails(taskPatch: Record<string, unknown>, id: string = ID.merged, withDecisions = false) {
 const nav = navFixture();
 const tasks = TASKS.map(task => task.taskId === id ? { ...task, ...taskPatch } : task);
 const f = fakeHost(async request => {
  const url = request.path.split("?")[0]!;
  if (request.method !== "GET") return { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Not connected yet" } } };
  if (url === "/v1/app/me") return { status: 200, body: meFixture() };
  if (url === "/v1/app/nav") return { status: 200, body: nav };
  if (url === "/v1/app/sessions") return { status: 200, body: { tasks } };
  if (url === "/v1/app/decisions") return { status: 200, body: withDecisions ? decisionsView() : decisionsView([]) };
  if (url.endsWith("/documents/requirements")) return { status: 200, body: REQUIREMENTS };
  if (url.endsWith("/documents/design")) return { status: 200, body: DESIGN };
  if (url.endsWith("/documents/plan")) return { status: 200, body: { ...PLAN, taskId: id, approved: true, tasks: [] } };
  if (url.endsWith("/evidence")) return { status: 200, body: { ...PROOF, items: PROOF.items.filter(item => item.verdict === "pass") } };
  if (url.endsWith("/events")) return { status: 200, body: EVENTS };
  if (url.endsWith("/comments")) return { status: 200, body: { comments: [] } };
  if (url.endsWith("/lessons")) return { status: 200, body: { lessons: [] } };
  if (url.endsWith("/people")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not served" } } };
 });
 const routes = appRoutes(nav.features), app = routes.find(route => route.path === "/app")!, leaf = app.children!.find(route => route.path === "sessions/:id")!;
 const router = createMemoryRouter([{ path: "/app/sessions/:id", lazy: leaf.lazy! }], { initialEntries: ["/app/sessions/" + id + (id.startsWith("ses_") ? "" : "?view=details&legacy=1")] });
 const query = createQueryClient();query.setQueryData(["nav"], nav);
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }));
 return { ...f, ...ui, router, close() { ui.unmount();router.dispose();query.clear(); } };
}
const merged = { workflow: { stage: "MERGED", state: "COMPLETE", revision: 20, path: "FULL", outcome: "MERGED", artifacts: art("requirements", "design", "plan") } };

describe("G1204-145 the full task page", () => {
  it("has Requirements and Design sections, and the rows of Where this task is link to them", async () => {
  const ui = mountDetails(merged);
  try {
   await screen.findByTestId("session-title", {}, { timeout: 15_000 });
   const timeline = await screen.findByRole("list", { name: "Where this task is" });
   expect(within(timeline).getByRole("link", { name: "Design" }).getAttribute("href")).toBe("#doc-design");
   expect(within(timeline).getByRole("link", { name: "Requirements" }).getAttribute("href")).toBe("#doc-requirements");
   const section = screen.getByTestId("section-design");
   expect(section.id).toBe("doc-design");
   fireEvent.click(within(section).getByText("Design", { selector: "strong" }).closest("summary")!);
   await waitFor(() => expect(section.textContent).toContain("Retry with a growing wait"));
   expect(section.textContent).toContain("src/retry.ts");
  } finally { ui.close(); }
 });
 it("a task that kept neither has neither section", async () => {
  const ui = mountDetails({ workflow: { stage: "MERGED", state: "COMPLETE", revision: 20, path: "QUICK", outcome: "MERGED", artifacts: art("plan") } });
  try {
   await screen.findByTestId("session-title", {}, { timeout: 15_000 });
   expect(screen.queryByTestId("section-design")).toBeNull();
   expect(screen.queryByTestId("section-requirements")).toBeNull();
  } finally { ui.close(); }
 });
});

describe("G1204-147 the step tabs", () => {
 it("every tab of a merged task reads finished, never \"progress not confirmed\"", async () => {
  const ui = mountDetails(merged);
  try {
   await screen.findByTestId("session-title", {}, { timeout: 15_000 });
   const tabs = await screen.findByRole("list", { name: "Steps of this task" });
   expect(tabs.textContent).not.toContain("progress not confirmed");
   for (const item of Array.from(tabs.querySelectorAll("li"))) expect(item.getAttribute("data-state")).toBe("done");
  } finally { ui.close(); }
 });
 it("a step opens its content under the tabs, a finished build shows what it made, and the proof table is drawn once", async () => {
  const ui = mountDetails({}, ID.merge, true);
  try {
   await screen.findByTestId("session-title", {}, { timeout: 15_000 });
   const tabs = await screen.findByRole("list", { name: "Steps of this task" });
   expect(tabs.textContent).not.toContain("progress not confirmed");
   fireEvent.click(within(tabs).getByRole("button", { name: /^Build/u }));
   const build = await screen.findByRole("region", { name: "Build" });
   expect(tabs.compareDocumentPosition(build) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
   expect(build.textContent).not.toContain("No tasks planned yet");
   expect(within(build).getByTestId("build-summary").textContent).toContain("Opened pull request #42");
   expect(screen.getAllByText("Proof so far")).toHaveLength(1);
   expect(document.body.textContent).toContain("Recorded proof is shown above.");
  } finally { ui.close(); }
 });
 it("the tabs say what the rows of Where this task is say", () => {
  const task = readTask({ taskId: TASK_ID, title: "T", project: "p", status: "RUNNING", workflow: { stage: "IMPLEMENT", state: "RUNNING", path: "FULL", artifacts: art("requirements", "design", "plan") }, pullRequests: [], createdAt: at, updatedAt: at })!;
  const states = stepStatesFromRows(taskStepRows(task));
  expect(states).toEqual({ request: "done", spec: "done", build: "current", proof: "todo", pull_request: "todo" });
 });
});

const money = (spent: number, limit: number | undefined) => ({ version: 1, taskId: "t", currency: "USD", revision: 1, asOf: "2026-12-03T10:00:00.000Z", state: "current", finality: "provisional", terminal: false,
 spentMicros: { state: "available", value: spent }, stop: { taskMaximumMicros: limit === undefined ? { state: "unavailable" } : { state: "available", value: limit } }, unpricedCalls: { state: "available", value: 0 }, coverage: { awaitingUsageCalls: 0 } }) as never;

describe("limits, over-estimate note and plain words (G1204-123/126/129/132/138/139/140)", () => {
 it("says in one line when the cost passed the top of the estimate", async () => {
  const { overEstimateNote } = await import("../../packages/ui/src/screens/session/stream/StreamCostLine.js");
  expect(overEstimateNote(money(3_500_000, 6_000_000), { lowUsd: 1, highUsd: 3 })).toBe("This task has cost more than its estimate of up to $3.00. It is still inside its limit of $6.00.");
  expect(overEstimateNote(money(2_000_000, 6_000_000), { lowUsd: 1, highUsd: 3 })).toBeUndefined();
  expect(overEstimateNote(money(9_000_000, undefined), undefined)).toBeUndefined();
 });
 it("uses plain labels and words instead of jargon", async () => {
  const { statusWords, plainEventText } = await import("../../packages/ui/src/screens/session/stream/rail-words.js");
  const { chipWords } = await import("../../packages/ui/src/design/DecisionCard.js");
  const { TECHNICAL_NOTE } = await import("../../packages/ui/src/screens/session/stream/critic-text.js");
  expect(TECHNICAL_NOTE).not.toMatch(/technical/iu);
  expect(plainEventText("Publish · succeeded")).toBe("Pull request · opened");
  expect(statusWords("succeeded")).toBe("done");
  expect(chipWords({ label: "Requirements", value: "4 claims", state: "ok" } as never).value).toBe("4 requirements");
  expect(chipWords({ label: "Requirements", value: "1 claim", state: "ok" } as never).value).toBe("1 requirement");
 });
 it("says Rovara is finishing its GitHub check, not that it needs you", async () => {
  const { GITHUB_CHECK_WORDS } = await import("../../packages/ui/src/screens/session/MergeSection.js");
  expect(GITHUB_CHECK_WORDS).toBe("Rovara is finishing its GitHub check (about 5 min). Nothing needed yet.");
 });
});

describe("G1204-128 the People panel when sharing is not served", () => {
 it("treats 503 RUNTIME_UNAVAILABLE as a calm neutral line and keeps real failures red", async () => {
  const { peopleNotServed, PEOPLE_SOLO_WORDS } = await import("../../packages/ui/src/screens/session/people-failure.js");
  const { ApiError } = await import("../../packages/ui/src/api/errors.js");
  expect(PEOPLE_SOLO_WORDS).toBe("Only you are on this task. Sharing isn't available yet.");
  expect(peopleNotServed(new ApiError(503, "RUNTIME_UNAVAILABLE", "Task People is unavailable in this deployment"))).toBe(true);
  expect(peopleNotServed(new ApiError(503, "SOMETHING_ELSE", "x"))).toBe(false);
  expect(peopleNotServed(new ApiError(500, "RUNTIME_UNAVAILABLE", "x"))).toBe(false);
 });
});
