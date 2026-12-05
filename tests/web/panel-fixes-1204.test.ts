// @vitest-environment jsdom
// Batch 1204AA (website): a plain document read never says "Rovara didn't confirm this yet" (G1204-187); a draft pull request says it is a draft (G1204-188); the sidebar badge and Home share one count (G1204-189).
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, renderHook, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import type { ApiResponse } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { TaskPageBoundary } from "../../packages/ui/src/screens/session/task-page-policy.js";
import { Workspace } from "../../packages/ui/src/screens/session/Workspace.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { useNeedsYou } from "../../packages/ui/src/api/needs-you.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { decisionsView } from "./support/work-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import type { ReactNode } from "react";

beforeEach(() => { localStorage.clear(); });
const TASK_ID = "11111111-1111-4111-8111-111111111111", TASK = TASK_ID;
const at = "2026-10-23T12:00:00.000Z";
const art = (...types: string[]) => types.map((type, index) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: at }));
const REQUIREMENTS = { version: 1, approved: true, summary: { headline: "What you asked for", checks: [] }, requirements: [{ id: "1", title: "Retries are bounded", criteria: [{ id: "1", when: "", then: "Retries are bounded", taskIds: [] }] }, { id: "2", title: "A payment is never charged twice", criteria: [{ id: "2.1", when: "", then: "The key is checked", taskIds: [] }] }], tasks: [], questions: [] };
const DESIGN = { version: 1, approved: true, summary: { headline: "Retry with a growing wait", checks: [] }, requirements: [{ id: "1", title: "A retry waits longer each time", criteria: [{ id: "1", when: "", then: "A retry waits longer each time", taskIds: [] }] }], tasks: [], questions: [], files: ["src/retry.ts"], risks: ["A slow gateway could hold a retry open."] };
const planV1 = { version: 1, versions: [1, 2], approved: false, summary: { headline: "Retry failed payments", checks: [] }, requirements: [{ id: "1", title: "Payments are retried", criteria: [{ id: "1", when: "", then: "Payments are retried", taskIds: [] }] }, { id: "2", title: "A payment is never charged twice", criteria: [{ id: "2", when: "", then: "A payment is never charged twice", taskIds: [] }] }], tasks: [], questions: [] };
const planV2 = { version: 2, versions: [1, 2], approved: false, summary: { headline: "Retry failed payments", checks: ["Unit tests"] }, requirements: [{ id: "1", title: "Payments that time out are retried", criteria: [{ id: "1", when: "", then: "Payments that time out are retried", taskIds: [] }] }, { id: "3", title: "Retries stop after three tries", criteria: [{ id: "3", when: "", then: "Retries stop after three tries", taskIds: [] }] }], tasks: [], questions: [], steps: [{ title: "Add the retry loop", description: "Wrap the charge call." }, { title: "Add a test" }], checkPlan: [{ id: "c1", label: "Unit tests", does: "runs npx vitest run", direction: "should fail now and pass after the change", builtin: false, claims: ["3"], other: [] }, { id: "c2", label: "Repo lint", claims: [], other: ["Not changing 1"] }] };

function mountRail(options: { artifacts?: string[]; plan?: unknown; actions?: string[]; post?: () => ApiResponse | Promise<ApiResponse>; storage?: ReadonlyMap<string, string> } = {}) {
 const live = workspaceFixture({ status: "running", step: "Building" }, { workflow: { ...workspaceWorkflow(), stage: "IMPLEMENT", state: "RUNNING", artifacts: art(...(options.artifacts ?? ["requirements", "design", "plan"])) } });
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!, version = new URLSearchParams(r.path.split("?")[1] ?? "").get("version");
  if (r.method === "POST") return options.post?.() ?? { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Not connected yet" } } };
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity") || path.endsWith("/messages")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path === "/v1/app/decisions") return { status: 404, body: {} };
  if (path.endsWith("/documents/requirements")) return { status: 200, body: REQUIREMENTS };
  if (path.endsWith("/documents/design")) return { status: 200, body: DESIGN };
  if (path.endsWith("/documents/plan")) return { status: 200, body: version === "1" ? planV1 : options.plan ?? planV2 };
  if (path.endsWith("/comments")) return { status: 200, body: { comments: [{ commentId: "c-1", document: "plan", author: { name: "Sam" }, text: "Say how long", at, rev: 1, resolved: false, anchor: "3" }, { commentId: "c-2", document: "design", author: { name: "Sam" }, text: "On the design", at, rev: 1, resolved: false, anchor: "1" }] } };
  if (path.endsWith("/evidence")) return { status: 200, body: { items: [] } };
  return { status: 200, body: { session: options.actions === undefined ? live : { ...live, you: { ...live.you, actions: options.actions } } } };
 });
 for (const [key, value] of options.storage ?? []) f.storage.set(key, value);
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, close() { ui.unmount();router.dispose();query.clear(); } };
}
async function open(name: string) {
 const rail = await screen.findByRole("complementary", { name: "About this session" });
 fireEvent.click(within(rail).getByRole("button", { name: new RegExp("^" + name, "u") }));
 return within(rail).findByRole("region", { name });
}

const NOT_CONFIRMED = "didn't confirm this yet";
async function sendComment(panel: HTMLElement) {
 await waitFor(() => expect(within(panel).getByRole("button", { name: /^Comment on 1/u })).toBeTruthy());
 fireEvent.click(within(panel).getByRole("button", { name: /^Comment on 1/u }));
 fireEvent.change(within(panel).getByRole("textbox", { name: "Comment on 1" }), { target: { value: "Use jitter" } });
 fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
}

describe("G1204-187 a document panel read never says it could not confirm", () => {
 it("a plain read of an approved document shows no 'not confirmed' notice, on any of the three panels", async () => {
  const f = mountRail();
  for (const name of ["Requirements", "Design", "Plan"]) {
   const panel = await open(name);
   await waitFor(() => expect(within(panel).getByRole("button", { name: /^Comment on 1/u })).toBeTruthy());
   expect(panel.textContent).not.toContain(NOT_CONFIRMED);
  }
  f.close();
 });
 it("a comment that the server answers with a plain refusal (not served here) leaves no 'not confirmed' notice on this panel or the others", async () => {
  const f = mountRail();
  const design = await open("Design");
  await sendComment(design);
  await waitFor(() => expect(within(design).getByTestId("criterion-comment-unavailable")).toBeTruthy());
  expect(design.textContent).not.toContain(NOT_CONFIRMED);
  expect([...f.storage].filter(([key, value]) => key.includes("plan-comment") && key.endsWith(":request") && value !== "null")).toEqual([]);
  const requirements = await open("Requirements");
  await waitFor(() => expect(within(requirements).getByRole("button", { name: /^Comment on 1/u })).toBeTruthy());
  expect(requirements.textContent).not.toContain(NOT_CONFIRMED);
  f.close();
 });
 it("a comment whose answer never arrived is settled by reading the comments again, and leaves no saved record", async () => {
  const f = mountRail({ post: () => ({ status: 503, body: { error: { code: "UNAVAILABLE", message: "Try again." } } }) });
  const design = await open("Design");
  await sendComment(design);
  await waitFor(() => expect(within(design).getByTestId("comment-error")).toBeTruthy());
  await waitFor(() => expect(design.textContent).not.toContain(NOT_CONFIRMED));
  expect([...f.storage].filter(([key, value]) => key.includes("plan-comment") && key.endsWith(":request") && value !== "null")).toEqual([]);
  f.close();
 });
});

// ---- G1204-188 ----
const HEAD = "a".repeat(40);
const PR = { repository: "acme/payments", number: 42, url: "https://github.com/acme/payments/pull/42", state: "open" as const };
const tracked = (patch: Record<string, unknown>) => ({ orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: TASK, repositoryId: "acme/payments", number: 42, version: 1, headSha: HEAD, draft: false, state: "open", baseBranch: "main", ci: "passing", ciBasis: "required", checksEverSeen: true, failingChecks: [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-12-04", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-12-04T10:00:00.000Z", ...patch });
function mountMerge(task: Record<string, unknown>, readiness: ApiResponse) {
 const session = SessionViewReaderSchema.parse(workspaceFixture({}, task));
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: "a1".repeat(32), name: "Ana", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] } };
  if (/\/sessions\/[^/]+$/u.test(request.path) && request.method === "GET") return { status: 200, body: { session } };
  if (/\/merge$/u.test(request.path) && request.method === "GET") return readiness;
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 }), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: h("main", {}, h("h1", {}, "Fix refunds"), h(TaskPageBoundary, { children: h(Workspace, { session }) })) }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID] });
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
}
const DRAFT_ON_GITHUB = "This pull request is a draft on GitHub. Mark it ready for review there, then merge it there.";
describe("G1204-188 the merge card says a draft pull request is a draft", () => {
 const noRoute: ApiResponse = { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 it("a person who cannot merge in the app (no readiness) is told the pull request is a draft on GitHub, with the link kept", async () => {
  mountMerge({ status: "SUCCEEDED", pullRequests: [PR], mergeTracking: [tracked({ draft: true })] }, noRoute);
  const region = screen.getByRole("region", { name: "Merge" });
  await waitFor(() => expect(region.textContent).toContain(DRAFT_ON_GITHUB));
  expect(region.textContent).not.toContain("You can't merge this here");
  expect(within(region).getByRole("link", { name: /Open on GitHub/u }).getAttribute("href")).toBe(PR.url);
 });
 it("two draft pull requests say so in the plural", async () => {
  const second = { ...PR, repository: "acme/web", number: 7, url: "https://github.com/acme/web/pull/7" };
  mountMerge({ status: "SUCCEEDED", pullRequests: [PR, second], mergeTracking: [tracked({ draft: true }), tracked({ draft: true, repositoryId: "acme/web", number: 7 })] }, noRoute);
  await waitFor(() => expect(screen.getByRole("region", { name: "Merge" }).textContent).toContain("These pull requests are drafts on GitHub. Mark them ready for review there, then merge them there."));
 });
 it("a pull request that is not a draft keeps the plain 'merge it on GitHub' words", async () => {
  mountMerge({ status: "SUCCEEDED", pullRequests: [PR], mergeTracking: [tracked({ draft: false })] }, noRoute);
  const region = screen.getByRole("region", { name: "Merge" });
  await waitFor(() => expect(region.textContent).toContain("You can't merge this here. Open the pull request on GitHub to merge it."));
  expect(region.textContent).not.toContain("draft");
 });
});

// ---- G1204-189 ----
describe("G1204-189 the sidebar badge and Home share one count", () => {
 it("two screens that ask for 'Needs you' never show different numbers, even when one opens while a read is in flight", async () => {
  const held = () => { let release!: (answer: ApiResponse) => void;const promise = new Promise<ApiResponse>(resolve => { release = resolve; });return { promise, release }; };
  const home = (total: number): ApiResponse => ({ status: 200, body: { cards: [], total } });
  let homeAnswer = 5, tasksCalls = 0;
  const second = held();
  const f = fakeHost(async request => {
   if (request.path === "/v1/app/home") return home(homeAnswer);
   if (request.path === "/v1/app/decisions") return { status: 200, body: decisionsView([]) };
   if (request.path === "/v1/app/lessons/inbox") return { status: 200, body: { state: "on", batches: [], unavailable: [] } };
   if (request.path === "/v1/app/sessions") return ++tasksCalls === 1 ? { status: 200, body: { tasks: [] } } : second.promise;
   return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
  }), query = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children }) });
  const sidebar = renderHook(() => useNeedsYou(), { wrapper });
  await waitFor(() => expect(sidebar.result.current.needs?.count).toBe(5));
  homeAnswer = 7;
  void query.refetchQueries({ queryKey: ["home"] });
  void query.refetchQueries({ queryKey: ["work", "tasks"] });
  await waitFor(() => expect(query.getQueryData(["home"])).toMatchObject({ total: 7 }));
  const page = renderHook(() => useNeedsYou(), { wrapper });
  await waitFor(() => expect(page.result.current.needs).toBeDefined());
  expect(page.result.current.needs?.count).toBe(sidebar.result.current.needs?.count);
  second.release({ status: 200, body: { tasks: [] } });
  await waitFor(() => expect(sidebar.result.current.needs?.count).toBe(7));
  await waitFor(() => expect(page.result.current.needs?.count).toBe(7));
 });
 it("a changed line on an item that is still waiting reaches both screens, and the count falls to 0 once it is acted on", async () => {
  const card = (title: string) => ({ cardId: "plan:abc", kind: "plan", title, reason: "Waiting for you", at, buttons: [] });
  let answer: ApiResponse = { status: 200, body: { cards: [card("Approve the first plan")], total: 1 } };
  const f = fakeHost(async request => {
   if (request.path === "/v1/app/home") return answer;
   if (request.path === "/v1/app/decisions") return { status: 200, body: decisionsView([]) };
   if (request.path === "/v1/app/lessons/inbox") return { status: 200, body: { state: "on", batches: [], unavailable: [] } };
   if (request.path === "/v1/app/sessions") return { status: 200, body: { tasks: [] } };
   return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
  }), query = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children }) });
  const sidebar = renderHook(() => useNeedsYou(), { wrapper }), page = renderHook(() => useNeedsYou(), { wrapper });
  await waitFor(() => expect(page.result.current.needs?.cards[0]?.title).toBe("Approve the first plan"));
  answer = { status: 200, body: { cards: [card("Approve the second plan")], total: 1 } };
  await query.refetchQueries({ queryKey: ["home"] });
  await waitFor(() => expect(sidebar.result.current.needs?.cards[0]?.title).toBe("Approve the second plan"));
  await waitFor(() => expect(page.result.current.needs?.cards[0]?.title).toBe("Approve the second plan"));
  answer = { status: 200, body: { cards: [], total: 0 } };
  await query.refetchQueries({ queryKey: ["home"] });
  await waitFor(() => expect(sidebar.result.current.needs?.count).toBe(0));
  await waitFor(() => expect(page.result.current.needs?.count).toBe(0));
 });
});
