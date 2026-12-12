// @vitest-environment jsdom
// Lane 6, "Dead ends on web" (FABLE-GAP-TRIAGE-1211): row 9 (a draft pull request says why it is a draft and has "Mark ready for review"), N1 (one failed first read of the task view no longer swaps the page for the earlier one)
// and N2 (one price form, "about $A to $B", in the start box).
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { parseTaskView, parsePreviewV2, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { NOT_SERVED_WORDS, OneTaskPage, TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { MARK_READY_LABEL } from "../../packages/ui/src/screens/task-view/DraftReady.js";
import { startRange } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { rangeWords } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { quoteFixture } from "./support/start-preview-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const HEAD = "b".repeat(40);
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], ...over });if (read === undefined) throw new Error(name + " does not read");return read; };
const PULL = { repositoryId: "orders-web", number: 8, url: "https://github.com/acme/orders-web/pull/8" };
const DRAFT = { repositoryId: "orders-web", number: 8, headSha: HEAD, code: "autonomy_suggest", words: "This pull request is a draft because this project's agents only suggest changes.", canMarkReady: true };
const isMergeRead = (request: ApiRequest) => request.method === "GET" && request.path === `/v1/app/sessions/${SESSION}/merge`;
const isReady = (request: ApiRequest) => request.method === "POST" && request.path === `/v1/app/sessions/${SESSION}/merge/ready`;

function draw(shown: OneTaskView, answer: (request: ApiRequest) => Promise<ApiResponse>) {
 const fake = fakeHost(answer), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined })))));
 return fake;
}
const draftView = () => view("stopped-review", { prs: [{ repo: "orders-web", url: PULL.url, number: 8, state: "draft", checks: "pass" }] });

describe("row 9: a draft pull request says why, and Mark ready for review is one press", () => {
 it("shows Code's reason and the button for a draft Code offers it for, and one press names the head it was shown", async () => {
  const fake = draw(draftView(), async request => isMergeRead(request) ? { status: 200, body: { mayMerge: true, ready: false, pullRequests: [PULL], draft: [DRAFT] } } : isReady(request) ? { status: 200, body: { status: "MARKED_READY", pullRequests: [{ repositoryId: "orders-web", number: 8 }] } } : { status: 200, body: {} });
  expect((await screen.findByTestId("task-view-draft")).textContent).toContain(DRAFT.words);
  fireEvent.click(screen.getByRole("button", { name: MARK_READY_LABEL }));
  expect((await screen.findByTestId("task-view-mark-ready-note")).textContent).toContain("Marked ready for review");
  const sent = fake.request.mock.calls.map(([request]) => request).filter(isReady);
  expect(sent).toHaveLength(1);
  expect(sent[0]!.body).toEqual({ expectedHeads: [{ repositoryId: "orders-web", number: 8, headSha: HEAD }] });
 });
 it("shows the reason and Code's why-not, with no button, for a draft Code does not offer it for", async () => {
  draw(draftView(), async request => isMergeRead(request) ? { status: 200, body: { mayMerge: true, ready: false, pullRequests: [PULL], draft: [{ ...DRAFT, canMarkReady: false, whyNot: "Rovara is still waiting for its checks to finish." }] } } : { status: 200, body: {} });
  expect((await screen.findByTestId("task-view-mark-ready-why")).textContent).toBe("Rovara is still waiting for its checks to finish.");
  expect(screen.queryByRole("button", { name: MARK_READY_LABEL })).toBeNull();
 });
 it("says Code's refusal beside the button and keeps the button", async () => {
  draw(draftView(), async request => isMergeRead(request) ? { status: 200, body: { mayMerge: true, ready: false, pullRequests: [PULL], draft: [DRAFT] } } : isReady(request) ? { status: 409, body: { error: { code: "MERGE_NOT_READY", message: "This pull request changed since you looked. Reload the page and try again." } } } : { status: 200, body: {} });
  fireEvent.click(await screen.findByRole("button", { name: MARK_READY_LABEL }));
  expect((await screen.findByRole("alert")).textContent).toContain("This pull request changed since you looked.");
  expect(screen.getByRole("button", { name: MARK_READY_LABEL })).toBeTruthy();
 });
 it("shows nothing, and asks Code nothing, when the view lists no draft pull request", async () => {
  const fake = draw(view("ready-to-merge"), async () => ({ status: 200, body: {} }));
  expect(screen.queryByTestId("task-view-drafts")).toBeNull();
  expect(fake.request.mock.calls.map(([request]) => request).filter(isMergeRead)).toHaveLength(0);
 });
 it("shows nothing for a person Code gives no draft line (it may not merge)", async () => {
  draw(draftView(), async request => isMergeRead(request) ? { status: 200, body: { mayMerge: false, ready: false, pullRequests: [PULL] } } : { status: 200, body: {} });
  await waitFor(() => { expect(screen.queryByTestId("task-view-drafts")).toBeNull(); });
  expect(screen.queryByRole("button", { name: MARK_READY_LABEL })).toBeNull();
 });
});

describe("N1 and W1211 D1: a failed first read is tried again; nothing falls back to an earlier page (it is deleted)", () => {
 const page = (answer: (request: ApiRequest) => Promise<ApiResponse>) => {
  const fake = fakeHost(answer);
  renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client: createQueryClient() }, h(MemoryRouter, {}, h(MantineDesktopArea, null, h(OneTaskPage, { sessionId: SESSION }))))));
  return fake;
 };
 const views = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.filter(([request]) => request.path.includes("/view")).length;
 it("a first read that fails once with a 500 and then succeeds shows the page", async () => {
  let asked = 0;
  const fake = page(async request => request.path.includes("/view") ? (++asked === 1 ? { status: 500, body: { error: { code: "INTERNAL", message: "x" } } } : { status: 200, body: { view: VIEWS["working"] } }) : { status: 200, body: {} });
  expect(await screen.findByTestId("task-view", {}, { timeout: 4000 })).toBeTruthy();
  expect(views(fake)).toBeGreaterThanOrEqual(2);
 });
 it("a 501 NOT_ON_CODE_YET says so at once, with one ask, and Try again asks again", async () => {
  const fake = page(async () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "x" } } }));
  expect((await screen.findByTestId("task-view-unreadable")).textContent).toContain(NOT_SERVED_WORDS);
  expect(views(fake)).toBe(1);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => { expect(views(fake)).toBe(2); });
 });
 it("a session Cloud does not have (404) is opened as Code's own session; a refusal (403) says the access is gone", async () => {
  const opened = page(request => request.path.includes("/view") ? Promise.resolve({ status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "x" } } }) : new Promise<ApiResponse>(() => undefined));
  expect(await screen.findByTestId("open-code-session")).toBeTruthy();
  await waitFor(() => { expect(opened.request.mock.calls.some(([request]) => request.path === `/v1/app/code-sessions/${SESSION}/open`)).toBe(true); });
  cleanup();
  page(async () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: "x" } } }));
  expect(await screen.findByText("You no longer have access to this task")).toBeTruthy();
 });
 it("a first read that keeps failing is asked 4 times, then says so and offers to try again", async () => {
  const fake = page(async request => request.path.includes("/view") ? { status: 500, body: { error: { code: "INTERNAL", message: "x" } } } : { status: 200, body: {} });
  expect((await screen.findByTestId("task-view-unreadable", {}, { timeout: 8000 })).textContent).toContain("couldn't be read");
  expect(views(fake)).toBe(4);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => { expect(views(fake)).toBeGreaterThan(4); }, { timeout: 8000 });
 }, 20_000);
});

describe("N2: one price form, Code's 'about $A to $B'", () => {
 it("says a range as about $A to $B, and one amount as about $A", () => {
  expect(rangeWords(970_000, 2_960_000)).toBe("about $0.97 to $2.96");
  expect(rangeWords(3_000_000, 3_000_000)).toBe("about $3.00");
  const quote = parsePreviewV2(quoteFixture())!;
  expect(startRange(quote, "quick")).toBe("about $1.00 to $3.00");
 });
 it("never says the retired forms in the start box words", async () => {
  const { quoteCostSummary } = await import("../../packages/ui/src/screens/project/StartEstimateComparison.js");
  const said = quoteCostSummary(parsePreviewV2(quoteFixture())!);
  expect(said).not.toMatch(/usually about|, up to/u);
  expect(said).toBe("Just do it: about $1.00 to $3.00; Plan first: about $4.00 to $10.00");
 });
});
