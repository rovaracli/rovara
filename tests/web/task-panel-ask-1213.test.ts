// @vitest-environment jsdom
// ONE-PLAN 1213 C5: the Ask tab's request and safety cases, ported from the old task page's "Ask about this task" (the deleted AskPanel cases of session-live-buttons.test.ts) to the side panel's Ask tab: plain-text answers under Code's
// label, polling that stops on an error, the server's own refusal, and which request id a question carries.
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ASK_ANSWER_LABEL, parseTaskView } from "@agentx/contracts/web";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20), ASK_ID = "ask_aaaaaaaaaaaaaaaaaaaa";
const askPath = `/v1/app/sessions/${SESSION}/ask`, statusPath = `/v1/app/sessions/${SESSION}/asks/${ASK_ID}`;
const refusal = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const view = parseTaskView({ ...VIEWS["working"] })!;

/** The page with the Ask tab open. */
async function open(respond: (request: ApiRequest) => Promise<ApiResponse>) {
 const fake = fakeHost(respond), client = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-13T20:00:00.000Z") })))));
 fireEvent.click(screen.getByRole("button", { name: "Ask" }));
 const dialog = await screen.findByRole("dialog");
 return { fake, ui, dialog };
}
const bodies = (fake: ReturnType<typeof fakeHost>, method: string, path: string) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === method && request.path === path).map(request => request.body as { requestId: string; question?: string });
const ask = async (dialog: HTMLElement, question: string) => {
 fireEvent.change(await within(dialog).findByLabelText("Your question"), { target: { value: question } });
 fireEvent.click(within(dialog).getByRole("button", { name: "Ask" }));
};
const idOf = (count: number) => "ask_" + String(count).padStart(20, "a");

it("asks a question (trimmed), polls until it is answered and shows the answer as plain text with its label", async () => {
 let reads = 0, posted: unknown;
 const hostile = "Refunds failed on retry. <img src=x onerror=alert(1)> **not bold**";
 const { dialog, ui } = await open(async request => {
  if (request.method === "POST" && request.path === askPath) { posted = request.body;return { status: 202, body: { askId: ASK_ID, state: "queued" } }; }
  if (request.path === statusPath) return { status: 200, body: ++reads < 2 ? { askId: ASK_ID, state: "queued" } : { askId: ASK_ID, state: "answered", answer: hostile } };
  return { status: 404, body: {} };
 });
 await ask(dialog, "  Why did it fail?  ");
 await within(dialog).findByText("Working on an answer…");
 const answer = await within(dialog).findByText(/Refunds failed on retry/, undefined, { timeout: 6000 });
 expect(answer.textContent).toBe(hostile);
 expect(document.body.querySelector("img")).toBeNull();
 expect(dialog.querySelector("strong")).toBeNull();
 expect(within(dialog).getByText(ASK_ANSWER_LABEL)).toBeTruthy();
 expect(posted).toMatchObject({ question: "Why did it fail?" });
 expect((posted as { requestId: string }).requestId).toMatch(/^[0-9a-f-]{36}$/);
 await expectNoAxeViolations(document.body);
 ui.unmount();
}, 15000);

it("shows the server's refusal of an Ask plainly and no answer", async () => {
 const message = "You need to be able to use this task to ask about it.";
 const { dialog } = await open(async request => (request.method === "POST" ? refusal(403, "SESSION_LEVEL_REQUIRED", message) : { status: 404, body: {} }));
 await ask(dialog, "Why?");
 expect((await within(dialog).findByRole("alert")).textContent).toContain(message);
 expect(within(dialog).queryByText(ASK_ANSWER_LABEL)).toBeNull();
});

it("stops polling an Ask when reading it fails, says so plainly, and reads once more on Try again", async () => {
 const { fake, dialog } = await open(async request => request.method === "POST" ? { status: 202, body: { askId: ASK_ID, state: "queued" } } : request.path === statusPath ? refusal(404, "NOT_FOUND", "This item wasn't found, or you no longer have access.") : { status: 404, body: {} });
 await ask(dialog, "Why?");
 expect((await within(dialog).findByRole("alert")).textContent).toContain("no longer have access");
 const count = () => fake.request.mock.calls.filter(([request]) => request.method === "GET" && request.path === statusPath).length;
 expect(count()).toBe(1);
 await new Promise(resolve => setTimeout(resolve, 4500));
 expect(count()).toBe(1);
 fireEvent.click(within(dialog).getByRole("button", { name: "Try again" }));
 await waitFor(() => expect(count()).toBe(2));
}, 15000);

it("sends a new request id for each new question and after a failed Ask, and keeps it only after a lost reply", async () => {
 let outcome: "answered" | "failed" = "answered", lost = false, n = 0;
 const { fake, dialog } = await open(async request => {
  if (request.method === "POST") return lost ? refusal(503, "RUNTIME_UNAVAILABLE", "Couldn't answer that just now.") : { status: 202, body: { askId: idOf(++n), state: "queued" } };
  if (!request.path.includes("/asks/")) return { status: 404, body: {} };
  const askId = request.path.split("/").pop()!;
  return { status: 200, body: outcome === "answered" ? { askId, state: "answered", answer: "Because." } : { askId, state: "failed" } };
 });
 const count = () => bodies(fake, "POST", askPath).length;
 await ask(dialog, "First?");
 await within(dialog).findByText("Because.");
 await ask(dialog, "Second?");
 await waitFor(() => expect(count()).toBe(2));
 await waitFor(() => expect(within(dialog).getAllByText("Because.")).toHaveLength(2));
 const [first, second] = bodies(fake, "POST", askPath);
 expect(second!.requestId).not.toBe(first!.requestId);
 // The same question again after an answer is the same Ask.
 await ask(dialog, "Second?");
 await waitFor(() => expect(count()).toBe(3));
 expect(bodies(fake, "POST", askPath)[2]!.requestId).toBe(second!.requestId);
 // A lost reply keeps the id, so the retry cannot ask twice.
 lost = true;
 await ask(dialog, "Third?");
 await waitFor(() => expect(count()).toBe(4));
 await within(dialog).findByRole("alert");
 await ask(dialog, "Third?");
 await waitFor(() => expect(count()).toBe(5));
 const [, , , third, thirdAgain] = bodies(fake, "POST", askPath);
 expect(thirdAgain!.requestId).toBe(third!.requestId);
 // A failed Ask is replayed by the server for its id, so asking again needs a new one.
 lost = false;outcome = "failed";
 await ask(dialog, "Fourth?");
 await waitFor(() => expect(within(dialog).getAllByTestId("ask-failed")).toHaveLength(1));
 await ask(dialog, "Fourth?");
 await waitFor(() => expect(count()).toBe(7));
 const [, , , , , fourth, fourthAgain] = bodies(fake, "POST", askPath);
 expect(fourthAgain!.requestId).not.toBe(fourth!.requestId);
}, 30000);
