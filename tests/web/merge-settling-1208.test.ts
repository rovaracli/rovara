// @vitest-environment jsdom
// PR-SETTLING-1208: a pull request Code is still settling by itself (a draft while it looks for CI) asks again by itself, so the page reaches "Ready to merge" without a reload;
// a read that does not finish stops asking after ten minutes and says so, with a "Read again" button; a repository with no checks says "No checks ran on this pull request".
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Workspace } from "../../packages/ui/src/screens/session/Workspace.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { renderUi } from "./support/render.js";

beforeEach(() => { localStorage.clear(); });
afterEach(() => { localStorage.clear(); vi.useRealTimers(); });
const PR = { repository: "acme/payments", number: 42, url: "https://github.com/acme/payments/pull/42", state: "open" as const };
const HEAD = "a".repeat(40);
const SETTLING = "The pull request is a draft while Rovara checks whether this repository has CI to wait for (it looks for a few minutes after its push). Rovara marks it ready itself once that is settled, or you can mark it ready for review yourself.";
const pulls = [{ repositoryId: "acme/payments", number: 42, url: PR.url }];
const notReady = (message: string) => ({ status: 200, body: { mayMerge: false, ready: false, message, pullRequests: pulls } });
const readyAnswer = { status: 200, body: { mayMerge: true, ready: true, pullRequests: pulls, heads: [{ repositoryId: "acme/payments", number: 42, headSha: HEAD }], risk: "low" } };
type Answer = { status: number; body: unknown };

function setup(task: Record<string, unknown>, readiness: () => Answer) {
  const session = SessionViewReaderSchema.parse(workspaceFixture({}, task));
  const notFound = { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
  const f = fakeHost(async (request) => {
    if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: "a1".repeat(32), name: "Ana", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] } };
    if (/\/sessions\/[^/]+$/u.test(request.path) && request.method === "GET") return { status: 200, body: { session } };
    if (/\/merge$/u.test(request.path) && request.method === "GET") return readiness();
    return notFound;
  }), query = createQueryClient();
  const router = createMemoryRouter([{ path: "*", element: h("main", {}, h("h1", {}, "Fix duplicate refunds"), h(Workspace, { session })) }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(MantineAppearance, null, h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) })) }));
  return { ...f, ...ui, query, router, close() { ui.unmount(); router.dispose(); query.clear(); } };
}
const region = () => screen.getByRole("region", { name: "Merge" });

it("PR-SETTLING-1208 asks again by itself while Code settles a draft, and shows Ready to merge once Code says so, with no reload", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  let asked = 0;
  const f = setup({ pullRequests: [PR], merge: { ready: false, message: SETTLING } }, () => { asked += 1; return asked < 3 ? notReady(SETTLING) : readyAnswer; });
  await waitFor(() => expect(screen.getByTestId("merge-settling").textContent).toContain("This updates by itself"));
  expect(region().textContent).not.toContain("Ready to merge");
  for (let round = 0; round < 4; round += 1) await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
  expect(asked).toBeGreaterThanOrEqual(3);
  await waitFor(() => expect(region().textContent).toContain("Ready to merge"));
  expect(screen.queryByTestId("merge-settling")).toBeNull();
  f.close();
});

it("PR-SETTLING-1208 stops asking after ten minutes, says the read did not finish, and Read again asks once more", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  let asked = 0;
  const f = setup({ pullRequests: [PR], merge: { ready: false, message: SETTLING } }, () => { asked += 1; return notReady(SETTLING); });
  await waitFor(() => expect(screen.getByTestId("merge-settling")).toBeTruthy());
  for (let round = 0; round < 125; round += 1) await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
  await waitFor(() => expect(screen.getByTestId("merge-stalled").textContent).toContain("couldn't finish reading this pull request"));
  expect(screen.queryByTestId("merge-settling")).toBeNull();
  const stoppedAt = asked;
  for (let round = 0; round < 6; round += 1) await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
  expect(asked).toBe(stoppedAt);
  await act(async () => { screen.getByRole("button", { name: "Read again" }).click(); });
  await waitFor(() => expect(asked).toBeGreaterThan(stoppedAt));
  f.close();
});

it("PR-SETTLING-1208 a repository with no checks says so in plain words", () => {
  const tracked = { orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: "11111111-1111-4111-8111-111111111111", repositoryId: "acme/payments", number: 42, version: 1, headSha: HEAD, draft: false, state: "open", baseBranch: "main", ci: "none", ciBasis: "all_checks", checksEverSeen: false, failingChecks: [], review: "not_requested", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-12-08", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-12-08T09:11:44.000Z" };
  const f = setup({ pullRequests: [PR], mergeTracking: [tracked] }, () => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } }));
  expect(region().textContent).toContain("No checks ran on this pull request");
  expect(region().textContent).not.toContain("No CI on this repository");
  f.close();
});
