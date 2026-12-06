// @vitest-environment jsdom
// Website follow-up to Code's review-block work (Code #1916, #1919, #1922): a review block shows Code's findings, who can accept, and Accept / Send back to coding through the existing task action path;
// a review by a model not rated to block is "Notes", never "Must fix"; the security review's tier is a line on the task page; and the readers keep working when Code adds these fields.
import { createElement as h } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { TaskEndedNotice, taskEnding, type BlockedWhy } from "../../packages/ui/src/screens/session/TaskEndedNotice.js";
import { TaskSlotsProvider, useRegisterTaskClose } from "../../packages/ui/src/screens/session/task-slots.js";
import { Workspace } from "../../packages/ui/src/screens/session/Workspace.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readProofIndex, readReviewGates } from "../../packages/ui/src/api/work.js";
import { reviewResults, securityTierOf, securityTierWords } from "../../packages/ui/src/screens/session/review-results.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { blockedByFindings, DIGEST, FINDINGS } from "./support/review-fixture.js";
import { renderUi } from "./support/render.js";
import { meFixture } from "./support/fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";

afterEach(cleanup);
const TASK_ID = "11111111-1111-4111-8111-111111111111";
const ACTIONS = ["findings.accept", "task.send_back", "task.close"];
const ACCEPT_BY = "The task owner, a project admin or an org owner can accept these.";
const BLOCK: BlockedWhy = {
 reason: "The code review found 2 problems that block this change: A; B.", next: "Accept these findings, send the change back with a note, or close the task.", actions: ACTIONS, acceptBy: ACCEPT_BY, moreFindings: 2,
 findings: [{ title: "The refund path double-charges on retry", role: "code", risk: true, file: "src/pay.ts", line: 12 }, { title: "The helper name is unclear", role: "code" }],
};
const GATE = { role: "security" as const, model: "provider-x/model-y", rating: "notes only", line: "Security review by Model Y (not yet rated for security review): findings shown as notes, not blocking. To make it block, choose a model rated for this job." };

function Close({ close }: { close: () => void }) { useRegisterTaskClose({ disabled: false, onSelect: close }); return null; }
function mountNotice(blocked: BlockedWhy, decision?: unknown) {
 const ending = taskEnding("needs_person", { status: "RUNNING", workflow: { state: "BLOCKED", blockReason: "review" }, blocked })!, close = vi.fn();
 renderUi(h(MemoryRouter, { initialEntries: ["/here"] }, h(MantineDesktopArea, null, h(TaskSlotsProvider, null, h(Close, { close }), h(Routes, null, h(Route, { path: "/here", element: h(TaskEndedNotice, { ending, hasThread: false, actions: ["close"], ...(decision === undefined ? {} : { decision: decision as never }) }) }))))));
 return close;
}

/** The task as the page reads it, with keys a newer Code adds put in after the strict fixture parse. */
function fixtureWith(base: ReturnType<typeof blockedByFindings>, edit: (task: Record<string, unknown>, workflow: Record<string, unknown>) => void, you?: Record<string, unknown>) {
 const raw = workspaceFixture({ status: "needs_person", ...(you === undefined ? {} : { you } as never) }, base) as unknown as { body: { task: Record<string, unknown> & { workflow: Record<string, unknown> } } };
 edit(raw.body.task, raw.body.task.workflow);
 return raw;
}
function mount(raw: unknown, gates?: unknown) {
 const session = SessionViewReaderSchema.parse(raw), query = createQueryClient();
 const cell = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : request.path === "/v1/app/tasks/" + TASK_ID + "/evidence" && gates !== undefined ? { status: 200, body: { taskId: TASK_ID, items: [], reviewGates: gates } } : { status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } });
 const router = createMemoryRouter([{ path: "*", element: h("main", {}, h(Workspace, { session, onComment: () => undefined })) }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID] });
 return { cell, ...renderUi(h(AppHostProvider, { host: cell.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) })) };
}
const blockedWords = (extra: Record<string, unknown> = {}) => ({ reason: "The code review found 1 problem that blocks this change: x.", next: "n", actions: ACTIONS, acceptBy: ACCEPT_BY, ...extra });

describe("a review block on the task page (G1206-254)", () => {
 it("shows Code's findings (risk marked, where), how many more, and who can accept, beside Close task", () => {
  const close = mountNotice(BLOCK);
  const list = screen.getByTestId("task-blocked-findings");
  expect(list.textContent).toContain("Code review (risk) · src/pay.ts:12 The refund path double-charges on retry");
  expect(list.textContent).toContain("The helper name is unclear");
  expect(list.textContent).toContain("and 2 more");
  expect(screen.getByTestId("task-blocked-accept-by").textContent).toBe("Who can accept: " + ACCEPT_BY);
  fireEvent.click(screen.getByRole("button", { name: "Close task" }));
  expect(close).toHaveBeenCalledTimes(1);
 });
 it("draws the decision where a page gives one, and lists the findings once (the decision lists them)", () => {
  mountNotice(BLOCK, h("section", { "aria-label": "Review findings" }, "decision here"));
  expect(screen.getByRole("region", { name: "Review findings" }).textContent).toBe("decision here");
  expect(screen.queryByTestId("task-blocked-findings")).toBeNull();
  expect(screen.getByTestId("task-blocked-accept-by")).toBeTruthy();
 });
 it("a block that is not a review block (no review move named) shows none of this", () => {
  mountNotice({ reason: "The check failed.", next: "Retry.", actions: ["step.retry"], acceptBy: ACCEPT_BY, findings: BLOCK.findings });
  expect(screen.queryByTestId("task-blocked-findings")).toBeNull();
  expect(screen.queryByTestId("task-blocked-accept-by")).toBeNull();
 });
 it("Accept and Send back to coding are offered to the task's owner, with who can accept", async () => {
  mount(fixtureWith(blockedByFindings(FINDINGS), task => { task["blocked"] = blockedWords(); }));
  const region = await screen.findByRole("region", { name: "Review findings" });
  expect(within(region).getByRole("button", { name: "Accept and open the pull request" })).toBeTruthy();
  expect(within(region).getByRole("button", { name: "Send back to coding" })).toBeTruthy();
  expect(within(region).getByTestId("review-accept-by").textContent).toBe("Who can accept: " + ACCEPT_BY);
 });
 it("is hidden from a plain member (not the owner, not a co-owner)", () => {
  mount(fixtureWith(blockedByFindings(FINDINGS), task => { task["blocked"] = blockedWords(); }, { level: "view", owner: false, following: false, actions: ["watch"] }));
  expect(screen.queryByRole("region", { name: "Review findings" })).toBeNull();
  expect(screen.queryByRole("button", { name: /Accept/u })).toBeNull();
  expect(screen.queryByRole("button", { name: "Send back to coding" })).toBeNull();
 });
 it("offers only the moves Code names: without findings.accept there is no Accept", async () => {
  mount(fixtureWith(blockedByFindings(FINDINGS), task => { task["blocked"] = blockedWords({ actions: ["task.send_back", "task.close"] }); }));
  const region = await screen.findByRole("region", { name: "Review findings" });
  expect(within(region).getByRole("button", { name: "Send back to coding" })).toBeTruthy();
  expect(within(region).queryByRole("button", { name: /Accept/u })).toBeNull();
 });
});

describe("a review by a model not rated to block (G1206-255)", () => {
 const serious = { origin: "INTRODUCED", severity: "MEDIUM", file: "src/a.ts", line: 3, text: "Input is not validated." };
 const gated = (security: unknown[], code: unknown[] = []) => fixtureWith(blockedByFindings(code, security), (_task, workflow) => { workflow["reviews"] = (workflow["reviews"] as Array<Record<string, unknown>>).map(review => ({ ...review, reviewGate: "v1" })); });

 it("lists its findings as notes with Code's what-to-change words, never as Must fix", () => {
  const found = reviewResults(workspaceTask(SessionViewReaderSchema.parse(gated([serious])))!, [GATE])!;
  expect(found.mustFix).toEqual([]);
  expect(found.gated).toHaveLength(1);
  expect(found.gated[0]).toMatchObject({ heading: "Notes - provider-x/model-y isn't rated to block security review", line: GATE.line });
  expect(found.gated[0]!.notes.map(note => note.text)).toEqual([serious.text]);
  expect(found.stopped).toBeUndefined();
 });
 it("without a gate the same finding is Must fix, as before", () => {
  const found = reviewResults(workspaceTask(SessionViewReaderSchema.parse(gated([serious])))!)!;
  expect(found.mustFix.map(finding => finding.text)).toEqual([serious.text]);
  expect(found.gated).toEqual([]);
 });
 it("the page shows the Notes heading and sentence from Code's checks read, and no Must fix finding", async () => {
  mount(gated([serious]), [GATE]);
  const block = await screen.findByTestId("review-gated");
  expect(block.querySelector("h4")!.textContent).toBe("Notes - provider-x/model-y isn't rated to block security review");
  expect(block.textContent).toContain("To make it block, choose a model rated for this job.");
  expect(block.textContent).toContain(serious.text);
  const results = screen.getByTestId("review-results");
  expect(within(results).queryByRole("list", { name: /^(Must fix|Still open)/u })).toBeNull();
 });
 it("only the gated review's findings become notes: the other review still has its Must fix", async () => {
  const code = { origin: "INTRODUCED", severity: "MEDIUM", text: "The loop never ends." };
  mount(gated([serious], [code]), [GATE]);
  await screen.findByTestId("review-gated");
  expect(within(screen.getByRole("list", { name: "Still open" })).getByText(/The loop never ends/u)).toBeTruthy();
 });
});

describe("the security tier (#1919)", () => {
 const withTier = (record: unknown) => fixtureWith(blockedByFindings(FINDINGS), (_task, workflow) => { workflow["flow"] = { rulesVersion: 1, securityReview: record }; });
 const tier = (level: string, reason: string, digest: string = DIGEST) => ({ level, code: "docs_only", reason, candidateDigest: digest });

 it("reads 'Security review: light - <reason>' from flow.securityReview", () => {
  for (const level of ["light", "normal", "full"]) expect(securityTierWords(securityTierOf(workspaceTask(SessionViewReaderSchema.parse(withTier(tier(level, "docs-only change"))))!)!)).toBe(`Security review: ${level} - docs-only change`);
 });
 it("is a line on the task page", async () => {
  mount(withTier(tier("full", "it touches login")));
  expect((await screen.findByTestId("security-tier")).textContent).toBe("Security review: full - it touches login");
 });
 it("says nothing for a level or reason it cannot read, for a decision about other code, or when the task has none", () => {
  for (const record of [tier("huge", "x"), tier("light", ""), { level: "light" }, "x", null, tier("light", "docs-only change", "0".repeat(64))]) expect(securityTierOf(workspaceTask(SessionViewReaderSchema.parse(withTier(record)))!)).toBeUndefined();
  expect(securityTierOf(workspaceTask(SessionViewReaderSchema.parse(workspaceFixture({ status: "needs_person" }, blockedByFindings(FINDINGS))))!)).toBeUndefined();
 });
});

describe("who may answer a review block (owner decision G1206)", () => {
 const VIEWER = { level: "view", owner: false, following: false, actions: ["watch"] };
 const withBlock = (you: Record<string, unknown>) => fixtureWith(blockedByFindings(FINDINGS), task => { task["blocked"] = blockedWords(); }, you);

 it("an org owner and a project admin are offered Accept only, with the reason Send back is not theirs", async () => {
  for (const acceptRole of ["org_owner", "project_admin"]) {
   mount(withBlock({ ...VIEWER, acceptRole }));
   const region = await screen.findByRole("region", { name: "Review findings" });
   expect(within(region).getByRole("button", { name: "Accept and open the pull request" }), acceptRole).toBeTruthy();
   expect(within(region).queryByRole("button", { name: "Send back to coding" }), acceptRole).toBeNull();
   expect(within(region).getByTestId("review-accept-only").textContent).toBe("You can accept these as a project admin or an org owner. Only the task owner or a co-owner can send them back to coding.");
   expect(within(region).getByRole("textbox", { name: /Your note/u }).closest("div")!.textContent).toContain("Why these are fine to ship (required).");
   cleanup();
  }
 });
 it("a word this page does not know grants nothing, and the task's owner and a co-owner keep both moves with no accept-only line", async () => {
  // A newer Cloud's word, put in after the strict fixture parse as the reader would meet it.
  const newer = withBlock(VIEWER) as unknown as { you: Record<string, unknown> };
  newer.you["acceptRole"] = "something_new";
  mount(newer);
  expect(screen.queryByRole("region", { name: "Review findings" })).toBeNull();
  cleanup();
  for (const you of [{ level: "edit", owner: true, following: false, actions: ["watch"] }, { ...VIEWER, coOwner: true }]) {
   mount(withBlock(you));
   const region = await screen.findByRole("region", { name: "Review findings" });
   expect(within(region).getByRole("button", { name: "Send back to coding" })).toBeTruthy();
   expect(within(region).getByRole("button", { name: "Accept and open the pull request" })).toBeTruthy();
   expect(within(region).queryByTestId("review-accept-only")).toBeNull();
   cleanup();
  }
 });
 it("Send back is not offered to an admin even if Code names it for them", async () => {
  mount(withBlock({ ...VIEWER, acceptRole: "project_admin" }));
  const region = await screen.findByRole("region", { name: "Review findings" });
  expect(blockedWords().actions).toContain("task.send_back");
  expect(within(region).queryByRole("button", { name: /Send back/u })).toBeNull();
 });
});

describe("a Code without the new fields (current production) renders exactly as before", () => {
 it("a review block with no findings, acceptBy or move list: both moves, no 'Who can accept', no admin line, no empty block, and no gate read", async () => {
  const { cell } = mount(fixtureWith(blockedByFindings(FINDINGS), task => { task["blocked"] = { reason: "Stopped by review.", next: "Look at the findings." }; }));
  const region = await screen.findByRole("region", { name: "Review findings" });
  expect(within(region).getByRole("button", { name: "Send back to coding" })).toBeTruthy();
  expect(within(region).getByRole("button", { name: "Accept and open the pull request" })).toBeTruthy();
  expect(within(region).queryByTestId("review-accept-by")).toBeNull();
  expect(within(region).queryByTestId("review-accept-only")).toBeNull();
  expect(within(region).getByRole("textbox", { name: /Your note/u }).closest("div")!.textContent).toContain("For Send back: what the coding agent should do (optional). For Accept: why these are fine to ship (required).");
  expect(screen.queryByTestId("security-tier")).toBeNull();
  expect(screen.queryByTestId("review-gated")).toBeNull();
  expect(screen.queryByTestId("task-blocked-findings")).toBeNull();
  expect(cell.request.mock.calls.some(([input]) => String((input as { path: string }).path).endsWith("/evidence"))).toBe(false);
 });
 it("a plain block shows only Code's reason and next step, as before", () => {
  mountNotice({ reason: "The check failed.", next: "Retry this step.", actions: ["step.retry", "task.close"] });
  expect(screen.getByTestId("task-blocked-reason").textContent).toBe("The check failed.");
  expect(screen.queryByTestId("task-blocked-findings")).toBeNull();
  expect(screen.queryByTestId("task-blocked-accept-by")).toBeNull();
 });
 it("a block that names no moves is not taken for a review block", () => {
  mountNotice({ reason: "Stopped.", next: "n" });
  expect(screen.queryByTestId("task-blocked-accept-by")).toBeNull();
  expect(screen.getByTestId("task-blocked-reason").textContent).toBe("Stopped.");
 });
 it("an owner's session view without acceptRole reads, and keeps no such key", () => {
  const session = SessionViewReaderSchema.parse(workspaceFixture({ status: "needs_person" }, blockedByFindings(FINDINGS)));
  expect(session.you).not.toHaveProperty("acceptRole");
 });
});

describe("the readers keep working when Code adds these fields", () => {
 it("a task with blocked.findings, a review marker and flow.securityReview reads, and keeps the fields", () => {
  const raw = fixtureWith(blockedByFindings(FINDINGS), (task, workflow) => {
   task["blocked"] = { ...blockedWords({ moreFindings: 3, findings: [{ title: "t", role: "security", risk: true, file: "f.ts", line: 4, newer: 1 }] }), future: "x" };
   workflow["reviews"] = (workflow["reviews"] as Array<Record<string, unknown>>).map(review => ({ ...review, reviewGate: "v1" }));
   workflow["flow"] = { rulesVersion: 1, securityReview: { level: "light", code: "docs_only", reason: "docs-only change", candidateDigest: DIGEST }, someNewerKey: 1 };
  });
  const task = workspaceTask(SessionViewReaderSchema.parse(raw))!;
  expect(task.blocked).toMatchObject({ moreFindings: 3, acceptBy: ACCEPT_BY, actions: ACTIONS, findings: [{ title: "t", role: "security", risk: true, file: "f.ts", line: 4 }] });
  expect((task.workflow!.reviews![0] as { reviewGate?: string }).reviewGate).toBe("v1");
  expect(securityTierOf(task)).toEqual({ level: "light", reason: "docs-only change" });
 });
 it("an unreadable review-block member is dropped without losing the task or the rest of the block", () => {
  const raw = fixtureWith(blockedByFindings(FINDINGS), task => { task["blocked"] = blockedWords({ findings: "nope", moreFindings: "many", acceptBy: 5 }); });
  const task = workspaceTask(SessionViewReaderSchema.parse(raw))!;
  expect(task).toBeDefined();
  expect(task.blocked).toMatchObject({ actions: ACTIONS });
  expect(task.blocked?.findings).toBeUndefined();
  expect(task.blocked?.moreFindings).toBeUndefined();
  expect(task.blocked?.acceptBy).toBeUndefined();
 });
 it("the proof index keeps the review gates Cloud passes on, and drops a row it cannot read", () => {
  expect(readProofIndex({ items: [], reviewGates: [GATE] }).reviewGates).toEqual([GATE]);
  expect(readReviewGates({ reviewGates: [{ ...GATE, role: "other" }, { role: "code", model: 1 }, "x", null] })).toEqual([]);
  expect(readProofIndex({ items: [] })).not.toHaveProperty("reviewGates");
 });
});
