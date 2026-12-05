// @vitest-environment jsdom
// Batch 1204AA (website): a plain document read never says "Rovara didn't confirm this yet" (G1204-187); a draft pull request says it is a draft (G1204-188); the sidebar badge and Home share one count (G1204-189).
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
  // Comments are not served here, so the other panels lose their boxes too (Batch 1204AG) and say so; still no 'not confirmed'.
  const requirements = await open("Requirements");
  await waitFor(() => expect(within(requirements).getByTestId("comments-unavailable").textContent).toContain("Comments aren't available on this installation yet"));
  expect(within(requirements).queryByRole("button", { name: /^Comment on/u })).toBeNull();
  expect(requirements.textContent).not.toContain(NOT_CONFIRMED);
  f.close();
 });
 it("a comment whose answer never arrived still says it was not confirmed, and Check settles it once the comments are read", async () => {
  const f = mountRail({ post: () => ({ status: 503, body: { error: { code: "UNAVAILABLE", message: "Try again." } } }) });
  const design = await open("Design");
  await sendComment(design);
  await waitFor(() => expect(design.textContent).toContain(NOT_CONFIRMED));
  fireEvent.click(within(design).getByRole("button", { name: "Check" }));
  await waitFor(() => expect(design.textContent).not.toContain(NOT_CONFIRMED));
  expect([...f.storage].filter(([key, value]) => key.includes("plan-comment") && key.endsWith(":request") && value !== "null")).toEqual([]);
  f.close();
 });
});
