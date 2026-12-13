// @vitest-environment jsdom
// BETA FIX 2 (E2E 12-13): three things the task page did not say or asked twice. A question-only task ("Answered. No code change was needed.") shows its answer; the wiki card says the wiki reached the agent even when it opened no page;
// and the merge's tick is asked once (on the card), never again in the confirm box.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { answerFactsOf } from "../../packages/ui/src/screens/task-view/AnswerBox.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const TASK = "7c01d95b-4740-491b-b856-f83581953b08";
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], id: TASK, ...over });if (read === undefined) throw new Error(name + " does not read");return read; };
type Answer = { status: number; body: unknown };
function draw(shown: OneTaskView, reply: (request: { method: string; path: string; body?: unknown }) => Answer = request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} })) {
 const fake = fakeHost(async request => reply(request)), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(MemoryRouter, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, open: undefined } as never))))));
 return fake;
}
const posts = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && request.path.includes("/actions/"));
const box = () => screen.getByTestId("task-view-box");

const ANSWER = { text: "With no name, `cli greet` falls back to \"world\" and returns Hello, world!. The cli package uses vitest.", sources: [{ repository: "e2e-monorepo", path: "packages/cli/src/index.js", line: 9 }, { repository: "e2e-monorepo", path: "packages/cli/package.json" }] };

describe("an answered task shows its answer (E-5)", () => {
 it("draws the answer and where it was read under the headline, not only 'Answered. No code change was needed.'", () => {
  draw(view("done-answered", { headline: "Answered. No code change was needed.", answer: ANSWER }));
  expect(screen.getByText("Answered. No code change was needed.")).toBeTruthy();
  expect(screen.getByTestId("answer-receipt-text").textContent).toContain("falls back to \"world\"");
  expect(screen.getByText("e2e-monorepo/packages/cli/src/index.js:9")).toBeTruthy();
  expect(screen.getByText("e2e-monorepo/packages/cli/package.json")).toBeTruthy();
 });
 it("draws nothing for a task that is not answered, or a Code that sends no answer", () => {
  draw(view("done-merged", { answer: ANSWER }));
  expect(screen.queryByTestId("answer-receipt-text")).toBeNull();
  cleanup();
  draw(view("done-answered"));
  expect(screen.queryByTestId("answer-receipt-text")).toBeNull();
 });
 it("reads the answer tolerantly: plain text only, a bad source is dropped, an empty answer is none", () => {
  expect(answerFactsOf(view("done-answered", { answer: { text: "  ", sources: [] } }))).toBeUndefined();
  expect(answerFactsOf(view("done-answered", { answer: { text: "Yes.", sources: [{ repository: 1 }, { repository: "r", path: "p", line: -4 }, "x"] } }))?.sources).toEqual([{ line: "r/p" }]);
  expect(answerFactsOf(view("done-answered", { answer: "text" }))).toBeUndefined();
 });
});

describe("the wiki card on the task page (E-5)", () => {
 const lessons = (wikiUse: unknown) => (request: { method: string; path: string }): Answer => (request.method === "GET" && request.path.endsWith(`/tasks/${TASK}/lessons`) ? { status: 200, body: { lessons: [], wikiUse } } : { status: 200, body: {} });
 it("lists the pages the agent opened", async () => {
  draw(view("done-answered", { answer: ANSWER }), lessons({ given: ["overview", "architecture"], read: ["overview"] }));
  const card = await screen.findByTestId("wiki-task-use");
  expect(card.textContent).toContain("Wiki pages this task read");
  expect(within(card).getAllByRole("link")).toHaveLength(1);
 });
 it("says the wiki was given and none of it was opened, instead of nothing at all", async () => {
  draw(view("done-answered", { answer: ANSWER }), lessons({ given: ["overview", "architecture", "repo-x"], read: [] }));
  expect((await screen.findByTestId("wiki-task-use-none")).textContent).toContain("gave the agent the wiki (3 pages); it opened none of them");
 });
 it("draws nothing when the wiki was never given", async () => {
  draw(view("done-answered", { answer: ANSWER }), lessons({ given: [], read: [] }));
  await waitFor(() => { expect(screen.queryByTestId("wiki-task-use")).toBeNull(); });
 });
});

describe("the merge's tick is asked once (beta 12-13)", () => {
 it("a confirm Code holds that lists the same tick the card already carries does not draw it again, and the yes carries the card's value", async () => {
  const merge = { id: "task.merge", label: "Merge pull request #8", allowed: true, confirm: "Merge this task. This cannot be undone from Rovara." };
  const tick = { kind: "choice", id: "accept_unchecked", label: "Not proven or couldn't be checked", required: true, checkbox: true, options: [{ value: "2", label: "I accept that these 2 requirements are not proven" }] };
  const digest = "a".repeat(32);
  const fake = draw(view("mock-06-ready-to-merge", { action: merge, mergeApproval: { couldNotCheck: 0, notProvenCount: 2, failed: 0, fields: [{ id: "accept_unchecked", kind: "tick", label: "I accept that these 2 requirements are not proven", required: true, value: "2" }] } }), request => {
   if (request.method !== "POST") return { status: 200, body: {} };
   const body = request.body as { confirmed?: boolean };
   return body.confirmed === true ? { status: 200, body: { done: true } } : { status: 200, body: { pending: { kind: "confirm", words: "Merge this task.", digest, fields: [tick], lines: { title: "Merge this task", lines: ["Risk: low."], button: "Merge", danger: true } } } };
  });
  fireEvent.click(within(box()).getByRole("button", { name: "Merge pull request #8" }));
  expect((await screen.findByRole("alert")).textContent).toMatch("Answer first: I accept that these 2 requirements are not proven");
  fireEvent.click(screen.getByRole("checkbox", { name: /these 2 requirements are not proven/u }));
  fireEvent.click(within(box()).getByRole("button", { name: "Merge pull request #8" }));
  fireEvent.click(await screen.findByTestId("task-view-confirm"));
  await screen.findByText("Risk: low.");
  expect(screen.queryByTestId("task-view-confirm-form")).toBeNull();
  expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(posts(fake)).toHaveLength(2); });
  expect(posts(fake)[1]!.body).toMatchObject({ confirmed: true, confirmDigest: digest, values: { accept_unchecked: "2" } });
 });
});
