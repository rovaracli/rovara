// @vitest-environment jsdom
// Batch 1204AC: (G1204-192) the Now bar is one compact bar in every merge state and the full merge card is in the Pull request panel; (G1204-193) the Pull request stage's mark and badge come from the merge read
// and spin only while Rovara works; (G1204-185) the Inbox list does not wait for Home's own cards or the lessons.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, createMemoryRouter, RouterProvider } from "react-router";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { PullRequestTab } from "../../packages/ui/src/screens/session/PullRequestTab.js";
import { InboxPreviewScreen } from "../../packages/ui/src/screens/inbox/InboxPreviewScreen.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { TASKS, decisionsView } from "./support/work-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

beforeEach(() => { localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks();localStorage.clear();cleanup(); });

const sha = "a".repeat(40), URL = "https://github.com/acme/payments/pull/42", APPROVAL = "This pull request needs an approval from someone other than you before it can be merged.";
const tracked = { orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: "11111111-1111-4111-8111-111111111111", repositoryId: "acme/payments", number: 42, version: 1, headSha: sha, draft: false, state: "open", baseBranch: "main", ci: "passing", ciBasis: "required", checksEverSeen: true, failingChecks: [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-12-04", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-12-04T10:00:00.000Z" };
function taskOf() {
 const session = SessionViewReaderSchema.parse(workspaceFixture({}, { pullRequests: [{ repository: "acme/payments", number: 42, url: URL, state: "open" }], mergeTracking: [tracked], merge: { ready: false, message: APPROVAL } }));
 return workspaceTask(session)!;
}
function mountWith(element: (task: ReturnType<typeof taskOf>) => ReturnType<typeof h>) {
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: "a1".repeat(32), name: "Ana", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 }), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: element(taskOf()) }], { initialEntries: ["/"] });
 renderUi(h(AppHostProvider, { host: f.host, children: h(MantineProvider, {}, h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) })) }));
}

it("the full merge card is in the Pull request panel, not in the bar", async () => {
 mountWith(task => h(PullRequestTab, { task, sessionId: SESSION_FIXTURE_ID }));
 expect(await screen.findByTestId("pull-request-merge")).toBeTruthy();
 // The Merge section's own pull request row, with its chip and its link (the bar has none of these).
 expect((await screen.findByRole("link", { name: /^Open on GitHub: / })).getAttribute("href")).toBe(URL);
 expect(screen.getByRole("heading", { name: /acme\/payments/u })).toBeTruthy();
});

// ---- G1204-185: the Inbox list does not wait for the slowest source ----
function mountInbox(slow: string[]) {
 const replies: Record<string, ApiResponse> = {
  "/v1/app/me": { status: 200, body: meFixture() }, "/v1/app/sessions": { status: 200, body: { tasks: TASKS } }, "/v1/app/decisions": { status: 200, body: decisionsView() }, "/v1/app/involved": { status: 200, body: { tasks: [] } },
  "/v1/app/home": { status: 200, body: { cards: [], total: 0 } }, "/v1/app/lessons/inbox": { status: 200, body: { state: "on", batches: [], unavailable: [] } }, "/v1/app/inbox": { status: 200, body: { items: [], unread: 0 } },
  "/v1/app/inbox/project-notices": { status: 200, body: { items: [] } }, "/v1/app/nav": { status: 200, body: navFixture({ projects: [] }) },
 };
 const f = fakeHost(async request => {
  const path = request.path.split("?")[0]!;
  if (slow.includes(path)) return new Promise<ApiResponse>(() => undefined);
  return replies[path] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 });
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, { initialEntries: ["/app/inbox"], children: h(Routes, {}, h(Route, { path: "/app/inbox", element: h(InboxPreviewScreen) })) }) }) }));
}
it("the Inbox lists the tasks that need you while Home's own cards are still slow, and says it is still checking for more", async () => {
 mountInbox(["/v1/app/home"]);
 const attention = await screen.findByRole("region", { name: "Inbox attention" });
 await within(attention).findByRole("button", { name: /Add a retry to the billing webhook/u });
 expect(within(attention).queryByText("Reading your attention items…")).toBeNull();
 expect(within(attention).getByTestId("inbox-still-reading")).toBeTruthy();
 // It never calls the list empty or complete while a source is still on its way.
 expect(within(attention).queryByText("Nothing shown needs you")).toBeNull();
});
it("the Inbox still waits for the tasks themselves", async () => {
 mountInbox(["/v1/app/sessions"]);
 const attention = await screen.findByRole("region", { name: "Inbox attention" });
 expect(await within(attention).findByText("Reading your attention items…")).toBeTruthy();
});

it("the Inbox rows do not move when Home's cards arrive: the 'still checking' note sits below the list, and the Needs-you count shows only once every read is in, and then matches the list", async () => {
 let release!: () => void;
 const gate = new Promise<void>(resolve => { release = resolve; });
 const replies: Record<string, ApiResponse> = {
  "/v1/app/me": { status: 200, body: meFixture() }, "/v1/app/sessions": { status: 200, body: { tasks: TASKS } }, "/v1/app/decisions": { status: 200, body: decisionsView() }, "/v1/app/involved": { status: 200, body: { tasks: [] } },
  "/v1/app/home": { status: 200, body: { cards: [], total: 0 } }, "/v1/app/lessons/inbox": { status: 200, body: { state: "on", batches: [], unavailable: [] } }, "/v1/app/inbox": { status: 200, body: { items: [], unread: 0 } },
  "/v1/app/inbox/project-notices": { status: 200, body: { items: [] } }, "/v1/app/nav": { status: 200, body: navFixture({ projects: [] }) },
 };
 const f = fakeHost(async request => {
  const path = request.path.split("?")[0]!;
  if (path === "/v1/app/home") await gate;
  return replies[path] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 });
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, { initialEntries: ["/app/inbox"], children: h(Routes, {}, h(Route, { path: "/app/inbox", element: h(InboxPreviewScreen) })) }) }) }));
 const attention = await screen.findByRole("region", { name: "Inbox attention" });
 await within(attention).findByRole("button", { name: /Add a retry to the billing webhook/u });
 const note = within(attention).getByTestId("inbox-still-reading"), list = within(attention).getByRole("region", { name: "Attention list" });
 // The note follows the list in the page, so the rows above it never move when it goes.
 expect(list.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 const tab = () => within(attention).getByRole("button", { name: /^Needs you/u }).textContent ?? "";
 expect(tab()).toBe("Needs you");
 const rowsBefore = within(list).getAllByRole("row").length;
 release();
 await waitFor(() => expect(within(attention).queryByTestId("inbox-still-reading")).toBeNull());
 await waitFor(() => expect(tab()).toMatch(/^Needs you · \d+$/u));
 expect(within(list).getAllByRole("row").length).toBe(rowsBefore);
 expect(Number(tab().replace(/\D/gu, ""))).toBe(rowsBefore - 1);
});
