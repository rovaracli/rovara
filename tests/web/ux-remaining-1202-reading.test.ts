// @vitest-environment jsdom
// PR-READING-1202: a pull request Rovara has not finished reading shows progress and asks again by itself; the person is never told to try again.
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
afterEach(() => { localStorage.clear(); });
type Pull = { repository: string; number: number; url: string; state: "open" | "closed" | "merged" };
const PR: Pull = { repository: "acme/payments", number: 42, url: "https://github.com/acme/payments/pull/42", state: "open" };
type Answer = { status: number; body: unknown };
function setup(task: Record<string, unknown>, answers: { readiness?: Answer | (() => Answer); press?: Answer | (() => Promise<Answer>) } = {}) {
  const session = SessionViewReaderSchema.parse(workspaceFixture({}, task));
  const notFound = { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
  const f = fakeHost(async (request) => {
    if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: "a1".repeat(32), name: "Ana", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] } };
    if (/\/sessions\/[^/]+$/u.test(request.path) && request.method === "GET") return { status: 200, body: { session } };
    if (/\/merge$/u.test(request.path) && request.method === "GET") return typeof answers.readiness === "function" ? answers.readiness() : answers.readiness ?? notFound;
    if (/\/merge$/u.test(request.path) && request.method === "POST") return typeof answers.press === "function" ? answers.press() : answers.press ?? notFound;
    return notFound;
  }), query = createQueryClient();
  const router = createMemoryRouter([{ path: "*", element: h("main", {}, h("h1", {}, "Fix duplicate refunds"), h(Workspace, { session })) }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(MantineAppearance, null, h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) })) }));
  return { ...f, ...ui, query, router, close() { ui.unmount(); router.dispose(); query.clear(); } };
}

const READING = "Rovara is still loading this pull request from GitHub, so it can't check it yet. Try again in a minute.";
const OLD_READING = "I haven't finished reading this pull request from GitHub yet. Try again in a minute.";
const readyAnswer = { status: 200, body: { mayMerge: true, ready: true, pullRequests: [{ repositoryId: "acme/payments", number: 42 }], heads: [{ repositoryId: "acme/payments", number: 42, headSha: "a".repeat(40) }], risk: "low" } };
for (const sentence of [READING, OLD_READING]) {
  it("PR-READING-1202 shows progress instead of the try-again sentence, and refreshes by itself until the pull request is read: " + sentence.slice(0, 20), async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let asked = 0;
    const f = setup({ pullRequests: [PR], merge: { ready: false, message: sentence } }, { readiness: () => { asked += 1; return asked < 3 ? { status: 200, body: { mayMerge: false, ready: false, message: sentence, pullRequests: [{ repositoryId: "acme/payments", number: 42 }] } } : readyAnswer; } });
    const region = screen.getByRole("region", { name: "Merge" });
    await waitFor(() => expect(screen.getByTestId("merge-reading").textContent).toContain("Rovara is reading this pull request from GitHub."));
    expect(region.textContent).not.toContain("Try again");
    expect(region.textContent).not.toContain("try again");
    const before = asked;
    for (let round = 0; round < 3; round += 1) await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
    expect(asked).toBeGreaterThan(before);
    f.close();
    vi.useRealTimers();
  });
}

it("PR-READING-1202 says it is taking longer after two minutes, still without asking the person to retry", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const f = setup({ pullRequests: [PR], merge: { ready: false, message: READING } }, { readiness: { status: 200, body: { mayMerge: false, ready: false, message: READING, pullRequests: [{ repositoryId: "acme/payments", number: 42 }] } } });
  await waitFor(() => expect(screen.getByTestId("merge-reading")).toBeTruthy());
  for (let round = 0; round < 26; round += 1) await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
  expect(screen.getByTestId("merge-reading").textContent).toContain("taking longer than usual");
  expect(screen.getByRole("region", { name: "Merge" }).textContent).not.toContain("Try again");
  f.close();
  vi.useRealTimers();
});

it("PR-READING-1202 leaves a real blocker as it was", async () => {
  const f = setup({ pullRequests: [PR], merge: { ready: false, message: "Checks haven't passed on the latest code." } });
  expect(screen.queryByTestId("merge-reading")).toBeNull();
  expect(screen.getByRole("region", { name: "Merge" }).textContent).toContain("Checks haven't passed on the latest code.");
  f.close();
});
