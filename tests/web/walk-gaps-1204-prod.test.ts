// @vitest-environment jsdom
// Prod walk of a finished Quick task, as the customer sees it (G1204-62 to G1204-74): the task page tells the truth once the pull request is open. Each case fails without its fix.
import { Fragment, useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { DecisionCardsViewReaderSchema, SessionViewReaderSchema } from "@agentx/contracts/web";
import { workPlan } from "../../packages/cloud-server/src/work-reads.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readPlan, readTask, readTaskList, taskStepRows, workRows } from "../../packages/ui/src/api/work.js";
import { TaskPane } from "../../packages/ui/src/screens/work/TaskPane.js";
import { TaskSlotsProvider, useRegisterTaskChip, useTaskChip } from "../../packages/ui/src/screens/session/task-slots.js";
import { MergeSection } from "../../packages/ui/src/screens/session/MergeSection.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { createCandidateManifest } from "@agentx/contracts";
import { SessionHeader } from "../../packages/ui/src/screens/session/SessionHeader.js";
import { TaskPageBoundary } from "../../packages/ui/src/screens/session/task-page-policy.js";
import { APPROVAL_WAIT_WORDS, approvalWaitOf, lockOf } from "../../packages/ui/src/screens/session/merge-facts.js";
import { distinctProblems, sentenceKey } from "../../packages/ui/src/design/DecisionProblems.js";
import { plainEventText, plainNote } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { activitySummary } from "../../packages/ui/src/screens/session/TaskSideCards.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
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

// ---- G1204-64 and G1204-65: one story about who must act ----
const APPROVAL = "This pull request needs an approval from someone other than Ana.";
const HEAD = "a".repeat(40);
const heads = [{ repositoryId: "acme/payments", number: 23, headSha: HEAD }];
function Chip() { const chip = useTaskChip(); return h("span", { "data-testid": "chip" }, chip ?? "none"); }
/** A task whose pull request is open and waiting at WAIT_FOR_MERGE. */
const waitingForMergeSession = (id: string) => {
 const candidate = createCandidateManifest([{ repositoryId: "payments", commitSha: "c".repeat(40), treeSha: "d".repeat(40), baseCommitSha: "e".repeat(40) }]);
 const base = { ...workspaceWorkflow(), stage: "WAIT_FOR_MERGE", state: "WAITING", revision: 9, candidate, verification: { candidateDigest: candidate.digest, producer: "check-runner", environmentId: "fixture-worker", recordedAt: "2026-10-23T12:00:00.000Z", results: [{ checkId: "unit", status: "PASS" }] },
  reviews: (["CRITIC", "SECURITY"] as const).map((role, index) => ({ operationId: `7777777${String(index)}-7777-4777-8777-777777777777`, candidateDigest: candidate.digest, role, provider: "fixture", version: "1", status: "PASS", findings: [], readOnly: true, recordedAt: "2026-10-23T12:00:00.000Z" })),
  pullRequests: [{ repositoryId: "payments", number: 23, url: PR.url, headSha: HEAD, candidateDigest: candidate.digest, required: true, state: "OPEN" }], pullRequestUpdatedAt: "2026-10-23T12:00:00.000Z" };
 return SessionViewReaderSchema.parse(workspaceFixture({ sessionId: id }, { status: "SUCCEEDED", workflow: base, pullRequests: [PR] }));
};
function mountMerge(readiness: unknown) {
 localStorage.clear();
 const id = "ses_aaaaaaaaaaaaaaaaaaaa", org = "org_aaaaaaaaaaaaaaaaaaaa", person = "a1".repeat(32);
 const session = () => waitingForMergeSession(id);
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: person, name: "Ana", orgRole: "owner" }, org: { orgId: org, name: "Acme", plan: "team" }, identities: [] } };
  if (request.path.endsWith("/merge")) return { status: 200, body: readiness };
  return { status: 200, body: { session: session() } };
 }), query = createQueryClient();
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, {}, h(TaskSlotsProvider, { children: h("main", {}, h(Chip), h(TaskPageBoundary, { children: h(MergeSection, { sessionId: id, task: workspaceTask(session())! }) })) })) }) }));
}
describe("G1204-64 and G1204-65 the merge card, the header and the tracker agree", () => {
 const view = (message: string) => ({ mayMerge: true, ready: false, message, risk: "low", heads, pullRequests: [{ repositoryId: "acme/payments", number: 23 }] });
 it("recognises Code's fixed words for an approval someone else must give, and no other reason", () => {
  expect(approvalWaitOf(APPROVAL)).toBe("teammate");
  expect(approvalWaitOf("This pull request needs an approval on GitHub from someone who can write to acme/payments.")).toBe("writer");
  expect(approvalWaitOf("Checks haven't passed on the latest code.")).toBeUndefined();
  expect(approvalWaitOf(undefined)).toBeUndefined();
 });
 it("G1204-65 names the precise reason for the lock and never says 'Code'", () => {
  const readiness = (message?: string) => ({ mayMerge: true, ready: false, pullRequests: [], ...(message === undefined ? {} : { message }) }) as never;
  expect(lockOf({ unresolved: false, rows: [], readiness: readiness(APPROVAL) })?.words).toBe("Locked until the pull request is approved.");
  const other = lockOf({ unresolved: false, rows: [], readiness: readiness("Checks haven't passed on the latest code.") })?.words;
  expect(other).toBe("Locked until the pull request is ready to merge.");
  expect(other).not.toContain("Code");
 });
 it("the merge card says a teammate must approve, gives the way to GitHub, and tells the page to say the same", async () => {
  mountMerge(view(APPROVAL));
  await waitFor(() => expect(screen.getByRole("region", { name: "Merge" }).textContent).toContain("Waiting for a teammate to approve the pull request on GitHub"));
  const region = screen.getByRole("region", { name: "Merge" });
  expect(region.textContent).toContain(APPROVAL);
  expect(region.textContent).toContain("Locked until the pull request is approved.");
  expect(region.textContent).not.toContain("Code says");
  expect(region.textContent).not.toContain("Not ready to merge");
  expect(within(region).getAllByRole("link", { name: "Open on GitHub" })[0]!.getAttribute("href")).toBe(PR.url);
  await waitFor(() => expect(screen.getByTestId("chip").textContent).toBe("waiting_for_approval"));
 });
 it("any other reason for 'not ready' keeps its own words and sets no approval chip", async () => {
  mountMerge(view("Checks haven't passed on the latest code."));
  await waitFor(() => expect(screen.getByRole("region", { name: "Merge" }).textContent).toContain("Locked until the pull request is ready to merge."));
  const region = screen.getByRole("region", { name: "Merge" });
  expect(region.textContent).not.toContain("Waiting for a teammate");
  expect(screen.getByTestId("chip").textContent).toBe("none");
 });
 it("the page header says the same, not 'Needs you' or 'Needs a person'", () => {
  const session = SessionViewReaderSchema.parse(workspaceFixture({ status: "needs_person" }, { status: "SUCCEEDED" }));
  const header = (chipState?: "waiting_for_approval") => { const ui = renderUi(h(MemoryRouter, {}, h(SessionHeader, { session, onAction: () => undefined, ...(chipState === undefined ? {} : { chipState }) })));const text = screen.getByTestId("session-status").textContent ?? "";ui.unmount();return text; };
  expect(header()).toContain("Needs you");
  const said = header("waiting_for_approval");
  expect(said).toContain("Waiting for a teammate's approval");
  expect(said).not.toContain("Needs you");
  expect(said).not.toContain("Needs a person");
 });
 it("the tracker says the pull request waits for a teammate and gives the person nothing to decide; without the approval chip it still asks for the merge decision", async () => {
  const row = workRows(readTaskList({ tasks: [{ ...TASKS[2]!, workflow: { ...(TASKS[2]!.workflow as object), programmed: true, path: "QUICK" } }] }), [], NOW)[0]!;
  const draw = (chip: "waiting_for_approval" | undefined) => {
   function Probe() { const set = useRegisterTaskChip(); useEffect(() => { set?.(chip); }, [set]); return null; }
   const f = fakeHost(async request => {
    const path = request.path.split("?")[0]!;
    if (path === "/v1/app/me") return { status: 200, body: meFixture() };
    if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
    if (path.endsWith("/comments")) return { status: 200, body: { comments: [] } };
    return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
   }), query = createQueryClient();
   return renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, {}, h(TaskSlotsProvider, { children: h(Fragment, {}, h(Probe), h(TaskPane, { row, wide: true, decisionsError: undefined, onDecided: () => undefined })) })) }) }));
  };
  const withChip = draw("waiting_for_approval");
  const list = await screen.findByRole("list", { name: "Where this task is", hidden: true });
  await waitFor(() => expect(within(list).getAllByRole("listitem").at(-1)!.dataset.state).toBe("waiting"));
  const last = within(list).getAllByRole("listitem").at(-1)!;
  expect(last.textContent).toContain("Waiting for a teammate to approve the pull request on GitHub");
  expect(last.textContent).not.toContain("your merge decision");
  expect(last.textContent).not.toContain("Needs you");
  // G1204-63 in the page: the steps before it are done, not "Next".
  expect(within(list).getAllByRole("listitem").slice(0, -1).map(item => item.dataset.state)).toEqual(Array(within(list).getAllByRole("listitem").length - 1).fill("done"));
  withChip.unmount();
  draw(undefined);
  const plain = await screen.findByRole("list", { name: "Where this task is", hidden: true });
  const asked = within(plain).getAllByRole("listitem").at(-1)!;
  expect(asked.dataset.state).toBe("needs_you");
  expect(asked.textContent).toContain("Waiting for your merge decision");
 });
});

// ---- G1204-76: the owner approved it themselves, so a teammate must press Merge ----
const PRESSER_APPROVED = "You approved this pull request, so someone else must press Merge.";
describe("G1204-76 a pull request the owner approved says a teammate must merge it, everywhere", () => {
 const view = (message: string) => ({ mayMerge: true, ready: false, message, risk: "low", heads, pullRequests: [{ repositoryId: "acme/payments", number: 23 }] });
 it("recognises Code's fixed words, and the lock and the sentence follow", () => {
  expect(approvalWaitOf(PRESSER_APPROVED)).toBe("merger");
  expect(APPROVAL_WAIT_WORDS.merger).toBe("Waiting for a teammate to merge");
  const readiness = { mayMerge: true, ready: false, pullRequests: [], message: PRESSER_APPROVED } as never;
  expect(lockOf({ unresolved: false, rows: [], readiness })?.words).toBe("Locked until a teammate merges.");
 });
 it("the merge card says a teammate must merge and tells the page to say the same", async () => {
  mountMerge(view(PRESSER_APPROVED));
  await waitFor(() => expect(screen.getByRole("region", { name: "Merge" }).textContent).toContain("Waiting for a teammate to merge"));
  const region = screen.getByRole("region", { name: "Merge" });
  expect(region.textContent).not.toContain("Not ready to merge");
  expect(region.textContent).not.toContain("Waiting for a teammate to approve");
  await waitFor(() => expect(screen.getByTestId("chip").textContent).toBe("waiting_for_merger"));
 });
 it("the page header says Waiting for a teammate to merge, not Needs you", () => {
  const session = SessionViewReaderSchema.parse(workspaceFixture({ status: "needs_person" }, { status: "SUCCEEDED" }));
  const header = (chipState?: "waiting_for_merger") => { const ui = renderUi(h(MemoryRouter, {}, h(SessionHeader, { session, onAction: () => undefined, ...(chipState === undefined ? {} : { chipState }) })));const text = screen.getByTestId("session-status").textContent ?? "";ui.unmount();return text; };
  expect(header()).toContain("Needs you");
  const said = header("waiting_for_merger");
  expect(said).toContain("Waiting for a teammate to merge");
  expect(said).not.toContain("Needs you");
  expect(said).not.toContain("Needs a person");
 });
 it("the tracker says the same and gives the person nothing to decide", async () => {
  const row = workRows(readTaskList({ tasks: [{ ...TASKS[2]!, workflow: { ...(TASKS[2]!.workflow as object), programmed: true, path: "QUICK" } }] }), [], NOW)[0]!;
  function Probe() { const set = useRegisterTaskChip(); useEffect(() => { set?.("waiting_for_merger"); }, [set]); return null; }
  const f = fakeHost(async request => {
   const path = request.path.split("?")[0]!;
   if (path === "/v1/app/me") return { status: 200, body: meFixture() };
   if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
   if (path.endsWith("/comments")) return { status: 200, body: { comments: [] } };
   return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  }), query = createQueryClient();
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, {}, h(TaskSlotsProvider, { children: h(Fragment, {}, h(Probe), h(TaskPane, { row, wide: true, decisionsError: undefined, onDecided: () => undefined })) })) }) }));
  const list = await screen.findByRole("list", { name: "Where this task is", hidden: true });
  await waitFor(() => expect(within(list).getAllByRole("listitem").at(-1)!.dataset.state).toBe("waiting"));
  const last = within(list).getAllByRole("listitem").at(-1)!;
  expect(last.textContent).toContain("Waiting for a teammate to merge");
  expect(last.textContent).not.toContain("your merge decision");
  expect(last.textContent).not.toContain("Needs you");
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

// ---- G1204-73: the Activity summary ----
describe("G1204-73 the Activity summary does not pose as the number of stream lines", () => {
 const event = (seq: number) => ({ seq, at: "2026-12-04T10:00:00.000Z", kind: "status", text: "line " + String(seq), taskItemId: undefined, attempt: undefined });
 it("counts milestones, not 'recorded events'", () => {
  expect(activitySummary([event(1), event(2), event(3)])).toBe("3 milestones");
  expect(activitySummary([event(1)])).toBe("1 milestone");
  expect(activitySummary([])).toBe("Milestones appear here");
  expect(activitySummary(Array.from({ length: 30 }, (_, index) => event(index)))).toBe("Latest 8 of 30 milestones");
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

