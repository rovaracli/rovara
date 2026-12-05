// @vitest-environment jsdom
// Batch 1204AC fix (controller screenshot merge-wait-no-card.png): with the merge read failed, the Now bar said "Waiting for a teammate to approve" while the Pull request panel said "Rovara couldn't read this from GitHub just now"
// and the stage badge said "Waiting on a teammate". The bar, the badge and the panel now come from the one merge read: failed says so in all three, and a read that worked never shows the failure block.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { createCandidateManifest } from "@agentx/contracts";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

beforeEach(() => { localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks();localStorage.clear();cleanup(); });
const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const emptyView = { ...(fixture.views["approve_plan"] as object), cards: [], total: 0, details: {}, digests: {} };
const sha = "a".repeat(40), URL = "https://github.com/acme/payments/pull/42", APPROVAL = "This pull request needs an approval from someone other than you before it can be merged.";
const tracked = { orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: "11111111-1111-4111-8111-111111111111", repositoryId: "acme/payments", number: 42, version: 1, headSha: sha, draft: false, state: "open", baseBranch: "main", ci: "passing", ciBasis: "required", checksEverSeen: true, failingChecks: [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-12-04", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-12-04T10:00:00.000Z" };
const WAITING = { mayMerge: true, ready: false, message: APPROVAL, risk: "low", heads: [{ repositoryId: "acme/payments", number: 42, headSha: sha }], pullRequests: [{ repositoryId: "acme/payments", number: 42, url: URL }] };
const down = { status: 503, body: { error: { code: "UPSTREAM", message: "Try again" } } };
const FAILURE_BLOCK = "Rovara couldn't read this from GitHub just now";

/** The task page of a task that waits for a merge, with Code's own merge facts saying "waits for a teammate" (as in the screenshot) and the merge read answering `reads` in turn (the last one repeats). */
function open(reads: Array<{ status: number; body: unknown }>) {
 let n = 0;
 const candidate = createCandidateManifest([{ repositoryId: "acme/payments", commitSha: "c".repeat(40), treeSha: "d".repeat(40), baseCommitSha: "e".repeat(40) }]);
 const workflow = { ...workspaceWorkflow(), stage: "WAIT_FOR_MERGE", state: "WAITING", revision: 9, candidate, verification: { candidateDigest: candidate.digest, producer: "check-runner", environmentId: "fixture-worker", recordedAt: "2026-10-23T12:00:00.000Z", results: [{ checkId: "unit", status: "PASS" }] },
  reviews: (["CRITIC", "SECURITY"] as const).map((role, index) => ({ operationId: `7777777${String(index)}-7777-4777-8777-777777777777`, candidateDigest: candidate.digest, role, provider: "fixture", version: "1", status: "PASS", findings: [], readOnly: true, recordedAt: "2026-10-23T12:00:00.000Z" })),
  pullRequests: [{ repositoryId: "acme/payments", number: 42, url: URL, headSha: sha, candidateDigest: candidate.digest, required: true, state: "OPEN" }], pullRequestUpdatedAt: "2026-10-23T12:00:00.000Z" };
 const session = SessionViewReaderSchema.parse(workspaceFixture({ status: "waiting", step: "Waiting for merge" }, { workflow, pullRequests: [{ repository: "acme/payments", number: 42, url: URL, state: "open" }], mergeTracking: [tracked], merge: { ready: false, message: APPROVAL } }));
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path.includes("/documents/")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "No document" } } };
  if (path === "/v1/app/decisions") return { status: 200, body: emptyView };
  if (r.method === "GET" && /\/merge$/u.test(path)) return reads[Math.min(n++, reads.length - 1)]!;
  return { status: 200, body: { session } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID + "#pull-request"] });
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, mergeReads: () => f.request.mock.calls.filter(([request]) => request.method === "GET" && /\/merge$/u.test(request.path.split("?", 1)[0]!)).length };
}
const badge = () => screen.getByRole("tab", { name: /^Pull request/u }).textContent ?? "";
const panel = () => screen.getByTestId("pull-request-merge");

it("a failed merge read says so in the bar, the stage badge and the panel, and the bar offers Read again", async () => {
 open([down]);
 const bar = await screen.findByTestId("merge-ask");
 await waitFor(() => expect(bar.dataset["mergeAsk"]).toBe("read_failed"));
 expect(bar.textContent).toContain("Couldn't read the pull request from GitHub. Merge stays locked.");
 expect(bar.textContent).not.toContain("approve");
 expect(badge()).toContain("Couldn't read");
 expect(badge()).not.toContain("Waiting on a teammate");
 await waitFor(() => expect(panel().textContent).toContain(FAILURE_BLOCK));
 expect(within(panel()).getByRole("button", { name: "Read again" })).toBeTruthy();
 expect(within(bar).getByRole("button", { name: "Read again" })).toBeTruthy();
 // Focus order in the bar: Read again, then Open on GitHub (both reachable in the page's order).
 const controls = [...bar.querySelectorAll("a, button")];
 expect(controls.map(control => control.textContent)).toEqual(["Read again", "Open on GitHub"]);
});

it("Read again in the bar reads the pull request again, and when that read works the bar, the badge and the panel all say what GitHub said, with no failure block anywhere", async () => {
 const f = open([down, { status: 200, body: WAITING }]);
 const bar = await screen.findByTestId("merge-ask");
 const again = await within(bar).findByRole("button", { name: "Read again" });
 again.focus();
 expect(document.activeElement).toBe(again);
 const before = f.mergeReads();
 fireEvent.click(again);
 await waitFor(() => expect(bar.dataset["mergeAsk"]).toBe("approval"));
 expect(f.mergeReads()).toBe(before + 1);
 expect(bar.textContent).toContain("Waiting for a teammate to approve");
 expect(badge()).toContain("Waiting on a teammate");
 await waitFor(() => expect(panel().textContent).not.toContain(FAILURE_BLOCK));
 expect(within(panel()).queryByRole("button", { name: "Read again" })).toBeNull();
 expect(within(bar).queryByRole("button", { name: "Read again" })).toBeNull();
 expect(screen.queryByText(/couldn't read/iu)).toBeNull();
});

it("a merge read that worked from the start never shows the failure block, and the bar and the badge agree with the panel", async () => {
 open([{ status: 200, body: WAITING }]);
 const bar = await screen.findByTestId("merge-ask");
 await waitFor(() => expect(bar.dataset["mergeAsk"]).toBe("approval"));
 expect(badge()).toContain("Waiting on a teammate");
 await waitFor(() => expect(panel().textContent).toContain("Not ready"));
 expect(panel().textContent).not.toContain(FAILURE_BLOCK);
 expect(screen.queryByRole("button", { name: "Read again" })).toBeNull();
});
