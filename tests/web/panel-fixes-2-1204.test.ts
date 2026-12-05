// @vitest-environment jsdom
// Batch 1204AB (website): document panels never open with a false "not confirmed" banner. Beta v0.13.90 saved a comment the server refused (501) as an unknown request in the browser; the saved record outlived the fix, so a fresh load of the task showed the banner on all three panels (G1204-187, real cause).
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import type { ApiResponse } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { FIXTURE_DEVELOPER, FIXTURE_ORG, meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

beforeEach(() => { localStorage.clear(); });
const at = "2026-10-23T12:00:00.000Z";
const art = (...types: string[]) => types.map((type, index) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: at }));
const REQUIREMENTS = { version: 1, approved: true, summary: { headline: "What you asked for", checks: [] }, requirements: [{ id: "1", title: "Retries are bounded", criteria: [{ id: "1", when: "", then: "Retries are bounded", taskIds: [] }] }, { id: "2", title: "A payment is never charged twice", criteria: [{ id: "2.1", when: "", then: "The key is checked", taskIds: [] }] }], tasks: [], questions: [] };
const DESIGN = { version: 1, approved: true, summary: { headline: "Retry with a growing wait", checks: [] }, requirements: [{ id: "1", title: "A retry waits longer each time", criteria: [{ id: "1", when: "", then: "A retry waits longer each time", taskIds: [] }] }], tasks: [], questions: [], files: ["src/retry.ts"], risks: ["A slow gateway could hold a retry open."] };
const planV1 = { version: 1, versions: [1, 2], approved: false, summary: { headline: "Retry failed payments", checks: [] }, requirements: [{ id: "1", title: "Payments are retried", criteria: [{ id: "1", when: "", then: "Payments are retried", taskIds: [] }] }, { id: "2", title: "A payment is never charged twice", criteria: [{ id: "2", when: "", then: "A payment is never charged twice", taskIds: [] }] }], tasks: [], questions: [] };
const planV2 = { version: 2, versions: [1, 2], approved: false, summary: { headline: "Retry failed payments", checks: ["Unit tests"] }, requirements: [{ id: "1", title: "Payments that time out are retried", criteria: [{ id: "1", when: "", then: "Payments that time out are retried", taskIds: [] }] }, { id: "3", title: "Retries stop after three tries", criteria: [{ id: "3", when: "", then: "Retries stop after three tries", taskIds: [] }] }], tasks: [], questions: [], steps: [{ title: "Add the retry loop", description: "Wrap the charge call." }, { title: "Add a test" }], checkPlan: [{ id: "c1", label: "Unit tests", does: "runs npx vitest run", direction: "should fail now and pass after the change", builtin: false, claims: ["3"], other: [] }, { id: "c2", label: "Repo lint", claims: [], other: ["Not changing 1"] }] };

function mountRail(options: { artifacts?: string[]; plan?: unknown; actions?: string[]; post?: () => ApiResponse | Promise<ApiResponse>; comments?: () => ApiResponse; storage?: ReadonlyMap<string, string> } = {}) {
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
  if (path.endsWith("/comments") && options.comments !== undefined) return options.comments();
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
 const row = await screen.findByTestId("stage-row");
 fireEvent.click(within(row).getByRole("tab", { name: new RegExp("^" + name, "u") }));
 const rail = await screen.findByRole("complementary", { name: "About this session" });
 return within(rail).findByRole("region", { name });
}

const NOT_CONFIRMED = "didn't confirm this yet";
async function sendComment(panel: HTMLElement) {
 await waitFor(() => expect(within(panel).getByRole("button", { name: /^Comment on 1/u })).toBeTruthy());
 fireEvent.click(within(panel).getByRole("button", { name: /^Comment on 1/u }));
 fireEvent.change(within(panel).getByRole("textbox", { name: "Comment on 1" }), { target: { value: "Use jitter" } });
 fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
}
const savedCommentRecords = (storage: ReadonlyMap<string, string>) => [...storage].filter(([key, value]) => key.includes("plan-comment") && key.endsWith(":request") && value !== "null");
const TASK = "11111111-1111-4111-8111-111111111111";
/** The key shape the beta browser held: session:<org>:<person>:plan-comment%3A<task>, then :request / :fence. */
const SCOPE = "session:" + encodeURIComponent(FIXTURE_ORG) + ":" + encodeURIComponent(FIXTURE_DEVELOPER) + ":plan-comment%3A" + TASK;
const HOUR = 3_600_000;
/** What v0.13.90 left in a browser: a comment whose write was never confirmed (the request and its write mark), saved some time ago, exactly as the app writes it. */
function oldRecord(ageMs: number): ReadonlyMap<string, string> {
 const startedAt = Date.now() - ageMs;
 return new Map([
  [SCOPE + ":request", JSON.stringify({ requestId: "7c5e9f1a-2b34-4c56-8d78-90ab12cd34ef", action: "comment", body: { requestId: "7c5e9f1a-2b34-4c56-8d78-90ab12cd34ef", document: "plan", text: "Use jitter", anchor: "1" }, startedAt, fence: 0 })],
  [SCOPE + ":fence", JSON.stringify({ issued: startedAt, write: startedAt })],
 ]);
}
const fenceOf = (storage: ReadonlyMap<string, string>) => JSON.parse(storage.get(SCOPE + ":fence") ?? "{}") as { write?: number };
const NOT_ON_CODE = () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Task comments for this task isn't connected to Rovara Code yet." } } });
const UNAVAILABLE = () => ({ status: 503, body: { error: { code: "UNAVAILABLE", message: "Try again." } } });
const NOT_AVAILABLE = "Comments aren't available on this installation yet";

describe("G1204-187 a fresh load never opens a document panel with a false 'not confirmed' banner", () => {
 it("an old record (request and write mark) is released by one read of the comments when the panel opens, on every panel", async () => {
  const f = mountRail({ storage: oldRecord(3 * HOUR) });
  for (const name of ["Requirements", "Design", "Plan"]) {
   const panel = await open(name);
   await waitFor(() => expect(within(panel).getByRole("button", { name: /^Comment on 1/u })).toBeTruthy());
   await waitFor(() => expect(panel.textContent).not.toContain(NOT_CONFIRMED));
  }
  expect(savedCommentRecords(f.storage)).toHaveLength(0);
  expect(fenceOf(f.storage).write).toBe(0);
  f.close();
 });
 it("hosted: the comments read answers 501 NOT_ON_CODE_YET, so the old record is released on open and the words say comments are not available", async () => {
  const f = mountRail({ storage: oldRecord(3 * HOUR), comments: NOT_ON_CODE });
  for (const name of ["Requirements", "Design", "Plan"]) {
   const panel = await open(name);
   await waitFor(() => expect(within(panel).getByTestId("comments-unavailable").textContent).toContain(NOT_AVAILABLE));
   // An older Code has no comment routes: the boxes are gone, not offered and then refused (Batch 1204AG).
   expect(within(panel).queryByRole("button", { name: /^Comment on/u })).toBeNull();
   expect(panel.textContent).not.toContain(NOT_CONFIRMED);
  }
  expect(savedCommentRecords(f.storage)).toHaveLength(0);
  expect(fenceOf(f.storage).write).toBe(0);
  f.close();
 });
 it("a 403 on the comments read releases the record too, even one saved a minute ago (nothing can have been saved there)", async () => {
  const f = mountRail({ storage: oldRecord(60_000), comments: () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: "Not allowed." } } }) });
  const panel = await open("Plan");
  await waitFor(() => expect(within(panel).getByTestId("comments-unavailable").textContent).toContain(NOT_AVAILABLE));
  expect(panel.textContent).not.toContain(NOT_CONFIRMED);
  expect(savedCommentRecords(f.storage)).toHaveLength(0);
  f.close();
 });
 it("while the comments cannot be read (503) the record is kept and says so; Check against a 501 releases it with the plain words, never the banner", async () => {
  let answer: () => { status: number; body: unknown } = UNAVAILABLE;
  const f = mountRail({ storage: oldRecord(3 * HOUR), comments: () => answer() });
  const panel = await open("Requirements");
  await waitFor(() => expect(panel.textContent).toContain(NOT_CONFIRMED));
  answer = NOT_ON_CODE;
  fireEvent.click(within(panel).getByRole("button", { name: "Check" }));
  await waitFor(() => expect(within(panel).getByTestId("comments-unavailable").textContent).toContain(NOT_AVAILABLE));
  expect(panel.textContent).not.toContain(NOT_CONFIRMED);
  expect(savedCommentRecords(f.storage)).toHaveLength(0);
  expect(fenceOf(f.storage).write).toBe(0);
  f.close();
 });
 it("a write whose answer was lost just now (network drop) still says it was not confirmed although the comments read answers; Check then releases it", async () => {
  const f = mountRail({ post: () => Promise.reject(new TypeError("Failed to fetch")) });
  const design = await open("Design");
  await sendComment(design);
  await waitFor(() => expect(design.textContent).toContain(NOT_CONFIRMED));
  await new Promise(done => setTimeout(done, 100));
  expect(design.textContent).toContain(NOT_CONFIRMED);
  expect(savedCommentRecords(f.storage)).toHaveLength(1);
  fireEvent.click(within(design).getByRole("button", { name: "Check" }));
  await waitFor(() => expect(design.textContent).not.toContain(NOT_CONFIRMED));
  expect(savedCommentRecords(f.storage)).toHaveLength(0);
  f.close();
 });
});
