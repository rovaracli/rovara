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
import { meFixture } from "./support/fixtures.js";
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
const savedCommentRecords = (storage: ReadonlyMap<string, string>) => [...storage].filter(([key, value]) => key.includes("plan-comment") && key.endsWith(":request") && value !== "null");
/** What v0.13.90 left in a browser: a comment whose answer was never settled (a lost answer keeps the record, as the older refusal did), written the way the app writes it. */
async function leaveUnconfirmedRecord(): Promise<ReadonlyMap<string, string>> {
 const first = mountRail({ post: () => ({ status: 503, body: { error: { code: "UNAVAILABLE", message: "Try again." } } }), comments: () => ({ status: 503, body: { error: { code: "UNAVAILABLE", message: "Try again." } } }) });
 const design = await open("Design");
 await sendComment(design);
 await waitFor(() => expect(savedCommentRecords(first.storage)).toHaveLength(1));
 const kept = new Map(first.storage);
 first.close();
 return kept;
}

describe("G1204-187 a fresh load never opens a document panel with a false 'not confirmed' banner", () => {
 it("a record an older version left in the browser is released by one read of the comments when the panel opens", async () => {
  const kept = await leaveUnconfirmedRecord();
  const f = mountRail({ storage: kept });
  for (const name of ["Requirements", "Design", "Plan"]) {
   const panel = await open(name);
   await waitFor(() => expect(within(panel).getByRole("button", { name: /^Comment on 1/u })).toBeTruthy());
   await waitFor(() => expect(panel.textContent).not.toContain(NOT_CONFIRMED));
  }
  expect(savedCommentRecords(f.storage)).toHaveLength(0);
  f.close();
 });
 it("while the comments cannot be read the record is kept, the notice says so, and Check releases it once they can", async () => {
  const kept = await leaveUnconfirmedRecord();
  let readable = false;
  const f = mountRail({ storage: kept, comments: () => readable ? { status: 200, body: { comments: [] } } : { status: 503, body: { error: { code: "UNAVAILABLE", message: "Try again." } } } });
  const panel = await open("Requirements");
  await waitFor(() => expect(panel.textContent).toContain(NOT_CONFIRMED));
  readable = true;
  fireEvent.click(within(panel).getByRole("button", { name: "Check" }));
  await waitFor(() => expect(panel.textContent).not.toContain(NOT_CONFIRMED));
  expect(savedCommentRecords(f.storage)).toHaveLength(0);
  f.close();
 });
});
