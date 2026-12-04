// @vitest-environment jsdom
// Review results on the task page (Code PR "review loop"): findings are split into Must fix (sent back to Build) and Notes (added to the pull request); in round two each earlier serious finding says
// Fixed or Not fixed with the reviewer's evidence; a task stopped with serious findings open says so plainly and never reads as clean.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { findingBlocks } from "@agentx/contracts";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { blockedByFindings, DIGEST, FINDINGS } from "./support/review-fixture.js";
import { Workspace } from "../../packages/ui/src/screens/session/Workspace.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { reviewResults, stoppedWords } from "../../packages/ui/src/screens/session/review-results.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { renderUi } from "./support/render.js";
import { meFixture } from "./support/fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";

afterEach(cleanup);
const REVIEW_STEP = { id: "review", kind: "review", reviewers: ["code", "security"], onFindings: { backTo: "build", maxRounds: 3 } };
const PROGRAM = { steps: [{ id: "plan", kind: "plan" }, { id: "build", kind: "build" }, { id: "check", kind: "check" }, REVIEW_STEP] };
const serious = { origin: "INTRODUCED", severity: "MEDIUM", file: "src/pay.ts", line: 12, text: "The refund path double-charges on retry." };
const note = { origin: "INTRODUCED", severity: "LOW", blocking: false, text: "The helper name could be clearer." };
const report = (role: string, findings: unknown[], extra: Record<string, unknown> = {}) => ({ candidateDigest: DIGEST, operationId: "6a756d44-f9d4-43f2-bc1c-8298e1296d5b", provider: "amazon-bedrock", readOnly: true, recordedAt: "2026-11-15T01:17:00.000Z", role, status: findings.some(finding => findingBlocks(finding as { origin: string }, role)) ? "FINDINGS" : "PASS", version: "us.anthropic.claude-sonnet-4-6", findings, ...extra });
/** A task at review, with its program and the engine's count of finished review rounds. */
function task(over: { reviews: unknown[]; stage?: string; state?: string; rounds?: number; earlierReview?: unknown }) {
 const base = blockedByFindings([]).workflow;
 return workspaceFixture({ status: "needs_person" }, { workflow: { ...base, stage: over.stage ?? "REVIEW", state: over.state ?? "WAITING", program: PROGRAM, programStepId: "review", ...(over.rounds === undefined ? {} : { programRounds: { review: over.rounds } }), ...(over.earlierReview === undefined ? {} : { earlierReview: over.earlierReview }), reviews: over.reviews } });
}
const model = (fixture: ReturnType<typeof task>) => reviewResults(workspaceTask(SessionViewReaderSchema.parse(fixture))!);

function mount(fixture: ReturnType<typeof task>) {
 const session = SessionViewReaderSchema.parse(fixture), cell = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : { status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } }), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: h("main", {}, h("h1", {}, session.title), h(Workspace, { session, onComment: () => undefined })) }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID] });
 return renderUi(h(AppHostProvider, { host: cell.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
}

describe("the review results model", () => {
 it("splits serious findings from notes, by the reviewer's own call", () => {
  const found = model(task({ reviews: [report("CRITIC", [serious, note]), report("SECURITY", [])] }))!;
  expect(found.mustFix.map(finding => finding.text)).toEqual([serious.text]);
  expect(found.notes.map(finding => finding.text)).toEqual([note.text]);
  expect(found.round).toBe(1);
 });
 it("agrees with Code's rule: a HIGH finding and any security finding are never notes", () => {
  const high = { ...note, severity: "HIGH", text: "High but marked as a note." };
  const securityNote = { origin: "INTRODUCED", severity: "LOW", blocking: false, text: "A security note." };
  expect(findingBlocks(high, "CRITIC")).toBe(true);
  expect(findingBlocks(securityNote, "SECURITY")).toBe(true);
  expect(findingBlocks(note, "CRITIC")).toBe(false);
  const found = model(task({ reviews: [report("CRITIC", [high]), report("SECURITY", [securityNote])] }))!;
  expect(found.mustFix.map(finding => finding.text)).toEqual([high.text, securityNote.text]);
  expect(found.notes).toEqual([]);
 });
 it("is silent when the reviews found nothing to show", () => {
  expect(model(task({ reviews: [report("CRITIC", []), report("SECURITY", [])] }))).toBeUndefined();
 });
 it("reads each earlier finding's verdict against the finding the round before was shown, per review", () => {
  const found = model(task({ rounds: 2, reviews: [report("CRITIC", [serious], { earlier: [{ n: 1, status: "not_fixed", evidence: "Line 12 still charges twice." }, { n: 2, status: "fixed", evidence: "The null check is now there." }] }), report("SECURITY", [])],
   earlierReview: { findings: [{ role: "CRITIC", text: "The refund path double-charges on retry.", file: "src/pay.ts", line: 12 }, { role: "CRITIC", text: "A missing null check.", file: "src/pay.ts" }, { role: "SECURITY", text: "Another review's finding." }] } }))!;
  expect(found.round).toBe(2);
  expect(found.earlier.map(item => [item.n, item.status, item.text])).toEqual([[1, "not_fixed", "The refund path double-charges on retry."], [2, "fixed", "A missing null check."]]);
 });
 it("says a task stopped at the round limit with serious findings open, with the round count", () => {
  const found = model(task({ state: "BLOCKED", rounds: 3, reviews: [report("CRITIC", [serious]), report("SECURITY", [])] }))!;
  expect(found.stopped).toEqual({ rounds: 3, atLimit: true });
  expect(stoppedWords(3)).toBe("Stopped: serious review findings were still open after 3 rounds");
 });
 it("makes no claim about rounds when the engine reports none or the limit was not reached", () => {
  expect(model(task({ state: "BLOCKED", reviews: [report("CRITIC", [serious])] }))!.stopped).toEqual({ rounds: undefined, atLimit: false });
  expect(model(task({ state: "BLOCKED", rounds: 1, reviews: [report("CRITIC", [serious])] }))!.stopped).toEqual({ rounds: 1, atLimit: false });
  expect(stoppedWords(undefined)).toBe("Stopped: serious review findings are still open");
 });
 it("counts a review that gave no answer as unfinished, never as a pass", () => {
  const found = model(task({ reviews: [report("CRITIC", [note]), { ...report("SECURITY", []), status: "UNKNOWN", failureReason: "RESPONSE_MISSING" }] }))!;
  expect(found.unfinished).toBe(true);
 });
});

describe("the review results on the task page", () => {
 it("round one: Must fix and Notes, apart", () => {
  mount(task({ reviews: [report("CRITIC", [serious, note]), report("SECURITY", [])] }));
  const results = screen.getByTestId("review-results");
  expect(results.getAttribute("data-round")).toBe("1");
  const must = within(results).getByRole("list", { name: "Must fix (sent back to Build)" }), notes = within(results).getByRole("list", { name: "Notes (added to the pull request)" });
  expect(must.textContent).toContain(serious.text);
  expect(must.textContent).not.toContain(note.text);
  expect(notes.textContent).toContain(note.text);
  expect(within(results).queryByTestId("review-stopped")).toBeNull();
 });
 it("round two: each earlier serious finding is Fixed or Not fixed, with its evidence", () => {
  mount(task({ rounds: 2, reviews: [report("CRITIC", [serious], { earlier: [{ n: 1, status: "not_fixed", evidence: "Line 12 still charges twice." }, { n: 2, status: "fixed", evidence: "The null check is now there." }] }), report("SECURITY", [])],
   earlierReview: { findings: [{ role: "CRITIC", text: "The refund path double-charges on retry." }, { role: "CRITIC", text: "A missing null check." }] } }));
  const rows = screen.getAllByTestId("review-earlier");
  expect(rows.map(row => row.getAttribute("data-status"))).toEqual(["not_fixed", "fixed"]);
  expect(rows[0]!.textContent).toContain("Not fixed");
  expect(rows[0]!.textContent).toContain("Evidence: Line 12 still charges twice.");
  expect(rows[1]!.textContent).toContain("Fixed");
  expect(rows[1]!.textContent).toContain("Evidence: The null check is now there.");
  expect(screen.getByTestId("review-results").textContent).toContain("Round 2");
 });
 it("stopped at the round limit: says so plainly and never says it is clean", () => {
  mount(task({ state: "BLOCKED", rounds: 3, reviews: [report("CRITIC", [serious, note]), report("SECURITY", [])] }));
  expect(screen.getByTestId("review-stopped").textContent).toBe("Stopped: serious review findings were still open after 3 rounds");
  expect(screen.getByTestId("review-results").textContent).toContain(note.text);
  expect(screen.getByTestId("review-results").textContent).not.toMatch(/clean|no problems|passed/iu);
 });
 it("round two lists each item once: a not-fixed earlier finding only under Earlier, Must fix only the new serious ones", () => {
  const fresh = { origin: "INTRODUCED", severity: "MEDIUM", file: "src/pay.ts", text: "The retry delay is never capped." };
  mount(task({ rounds: 2, reviews: [report("CRITIC", [serious, fresh, note], { earlier: [{ n: 1, status: "not_fixed", evidence: "Line 12 still charges twice." }] }), report("SECURITY", [])],
   earlierReview: { findings: [{ role: "CRITIC", text: "The refund path double-charges on retry.", file: "src/pay.ts", line: 12 }] } }));
  const results = screen.getByTestId("review-results"), must = within(results).getByRole("list", { name: "Must fix (sent back to Build)" });
  expect(must.textContent).toContain(fresh.text);
  expect(must.textContent).not.toContain(serious.text);
  expect(within(results).getAllByText(/double-charges on retry/u)).toHaveLength(1);
  expect(screen.getByTestId("review-earlier").textContent).toContain("Not fixed");
 });
 it("Fixed and Not fixed are chips, green and red", () => {
  mount(task({ rounds: 2, reviews: [report("CRITIC", [], { earlier: [{ n: 1, status: "not_fixed", evidence: "Still there." }, { n: 2, status: "fixed", evidence: "Gone." }] }), report("SECURITY", [])],
   earlierReview: { findings: [{ role: "CRITIC", text: "One." }, { role: "CRITIC", text: "Two." }] } }));
  const [bad, good] = screen.getAllByTestId("review-earlier").map(row => within(row).getByText(/^(Not fixed|Fixed)$/u));
  expect(bad!.style.background).toContain("--rv-status-failed-bg");
  expect(good!.style.background).toContain("--rv-status-done-bg");
 });
 it("a stopped task says Still open (nothing was sent back) and has no empty Notes section", () => {
  mount(task({ state: "BLOCKED", rounds: 3, reviews: [report("CRITIC", [serious]), report("SECURITY", [])] }));
  const results = screen.getByTestId("review-results");
  expect(within(results).getByRole("list", { name: "Still open" }).textContent).toContain(serious.text);
  expect(results.textContent).not.toContain("sent back to Build");
  expect(results.textContent).not.toContain("Notes");
  expect(results.textContent).not.toContain("None.");
 });
 it("shows nothing for reviews that found nothing", () => {
  mount(task({ reviews: [report("CRITIC", []), report("SECURITY", [])] }));
  expect(screen.queryByTestId("review-results")).toBeNull();
 });
 it("the older review findings (no blocking field) still all read as serious", () => {
  mount(task({ reviews: [report("CRITIC", FINDINGS.slice(0, 1)), report("SECURITY", [])] }));
  const must = screen.getByRole("list", { name: "Must fix (sent back to Build)" });
  expect(must.textContent).toContain("Blog.jsx injects blog.css after first render.");
 });
});
