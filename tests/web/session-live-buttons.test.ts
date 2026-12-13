// @vitest-environment jsdom
// Live buttons on the session page: "Ask about this task" (`you.live.ask`) and "Fix with agent" (`you.live.fix` with the session's errorRef).
// Hidden when the server does not offer them (the rendered page is byte-identical to one that never knew about them) and no request is made just by opening the page.
import { expect, it } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { ASK_ANSWER_LABEL, SessionViewReaderSchema } from "@agentx/contracts/web";
import { workspaceFixture as fixture } from "./support/workspace-fixture.js";
import { SessionControls } from "../../packages/ui/src/screens/session/SessionControls.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";

const ERROR_REF = { kind: "operation_failed", code: "CHECK_FAILED", subject: { taskId: "11111111-1111-4111-8111-111111111111" }, at: "2026-10-23T12:00:00.000Z" };
const ASK_ID = "ask_aaaaaaaaaaaaaaaaaaaa";
const refusal = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });

function sessionWith(live: { ask?: true; fix?: true } | undefined, errorRef: boolean) {
 const base = fixture();
 return SessionViewReaderSchema.parse({ ...base, ...(errorRef ? { errorRef: ERROR_REF } : {}), you: { ...base.you, ...(live === undefined ? {} : { live }) } });
}
function mount(element: ReturnType<typeof h>, respond: (request: ApiRequest) => Promise<ApiResponse>) {
 const f = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : respond(request)), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...ui, f, close() { ui.unmount(); router.dispose(); query.clear(); } };
}
const controls = (ask: boolean | undefined, respond: (request: ApiRequest) => Promise<ApiResponse> = async () => ({ status: 404, body: {} })) =>
 mount(h("main", {}, h(SessionControls, { id: SESSION_FIXTURE_ID, agent: "Payments expert", actions: ["watch", "comment", "steer"], following: false, onChanged: async () => undefined, ...(ask === undefined ? {} : { ask }) })), async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (request.method === "GET" && request.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID) return { status: 200, body: { session: sessionWith(undefined, false) } };
  return respond(request);
 });
const calls = (f: { request: { mock: { calls: Array<[ApiRequest]> } } }) => f.request.mock.calls.map(([request]) => request.method + " " + request.path);
const idle = () => new Promise(resolve => setTimeout(resolve, 60));

it("renders the session controls byte-identically unless the server offers Ask", async () => {
 const html = async (ask: boolean | undefined) => { const s = controls(ask);await idle();const out = s.container.innerHTML;s.close();return out; };
 const plain = await html(undefined);
 expect(await html(false)).toBe(plain);
 const offered = controls(true);
 await screen.findByText("Ask about this task");
 expect(offered.container.innerHTML).not.toBe(plain);
 offered.close();
});

it("keeps an unconfirmed Follow locked until Check reads the changed state", async () => {
 let sends = 0;
 const s = controls(undefined, async request => {
  if (request.method === "POST" && request.path.endsWith("/follow")) { sends += 1;return { status: 202, body: { message: "pending" } }; }
  if (request.method === "GET" && request.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID) return { status: 200, body: { session: sessionWith(undefined, false) } };
  return { status: 404, body: {} };
 });
 fireEvent.click(await screen.findByRole("button", { name: "Follow" }));
 expect(await screen.findByRole("alert")).toBeTruthy();
 expect(screen.getByRole("button", { name: "Follow" }).hasAttribute("disabled")).toBe(true);
 fireEvent.click(screen.getByRole("button", { name: "Check" }));
 expect(await screen.findByText("Rovara still hasn't confirmed this. Check again before trying another action.")).toBeTruthy();
 expect(sends).toBe(1);
 s.close();
});

it("asks a question, polls until it is answered and shows the answer as plain text with its label", async () => {
 let reads = 0, posted: unknown;
 const hostile = "Refunds failed on retry. <img src=x onerror=alert(1)> **not bold**";
 const s = controls(true, async request => {
  if (request.method === "POST" && request.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID + "/ask") { posted = request.body;return { status: 202, body: { askId: ASK_ID, state: "queued" } }; }
  if (request.path === "/v1/app/sessions/" + SESSION_FIXTURE_ID + "/asks/" + ASK_ID) return { status: 200, body: ++reads < 2 ? { askId: ASK_ID, state: "queued" } : { askId: ASK_ID, state: "answered", answer: hostile } };
  return { status: 404, body: {} };
 });
 fireEvent.click(await screen.findByText("Ask about this task"));
 fireEvent.change(await screen.findByLabelText("Your question"), { target: { value: "  Why did it fail?  " } });
 fireEvent.click(screen.getByRole("button", { name: "Ask" }));
 await screen.findByText("Working on an answer");
 const answer = await screen.findByText(/Refunds failed on retry/, undefined, { timeout: 6000 });
 expect(answer.textContent).toBe(hostile);
 expect(s.container.querySelector("img")).toBeNull();
 expect(s.container.querySelector("strong")).toBeNull();
 expect(screen.getByText(ASK_ANSWER_LABEL)).toBeTruthy();
 expect(posted).toMatchObject({ question: "Why did it fail?" });
 expect((posted as { requestId: string }).requestId).toMatch(/^[0-9a-f-]{36}$/);
 await expectNoAxeViolations(s.container);
 s.close();
}, 15000);

it("shows the server's refusal of an Ask plainly and no answer", async () => {
 const message = "You need to be able to use this task to ask about it.";
 const s = controls(true, async () => refusal(403, "SESSION_LEVEL_REQUIRED", message));
 fireEvent.click(await screen.findByText("Ask about this task"));
 fireEvent.change(await screen.findByLabelText("Your question"), { target: { value: "Why?" } });
 fireEvent.click(screen.getByRole("button", { name: "Ask" }));
 expect((await screen.findByRole("alert")).textContent).toBe(message);
 expect(screen.queryByText(ASK_ANSWER_LABEL)).toBeNull();
 s.close();
});

const askPath = "/v1/app/sessions/" + SESSION_FIXTURE_ID + "/ask", askStatusPath = askPath.replace(/ask$/, "asks/" + ASK_ID);
const bodies = (f: { request: { mock: { calls: Array<[ApiRequest]> } } }, method: string, path: string) => f.request.mock.calls.map(([request]) => request).filter(request => request.method === method && request.path === path).map(request => request.body as { requestId: string; question?: string });
const openAsk = async (question: string) => {
 const summary = screen.queryByLabelText("Your question") === null ? await screen.findByText("Ask about this task") : undefined;
 if (summary !== undefined) fireEvent.click(summary);
 fireEvent.change(await screen.findByLabelText("Your question"), { target: { value: question } });
 fireEvent.click(screen.getByRole("button", { name: "Ask" }));
};

it("stops polling an Ask when reading it fails, says so plainly, and reads once more on Try again", async () => {
 const s = controls(true, async request => request.method === "POST" ? { status: 202, body: { askId: ASK_ID, state: "queued" } } : refusal(404, "NOT_FOUND", "This item wasn't found, or you no longer have access."));
 await openAsk("Why?");
 expect((await screen.findByRole("alert")).textContent).toContain("no longer have access");
 const count = () => calls(s.f).filter(call => call === "GET " + askStatusPath).length;
 expect(count()).toBe(1);
 await new Promise(resolve => setTimeout(resolve, 4500));
 expect(count()).toBe(1);
 fireEvent.click(screen.getByRole("button", { name: "Try again" }));
 await waitFor(() => expect(count()).toBe(2));
 s.close();
}, 15000);

it("sends a new request id for each new question and after a failed Ask, and keeps it only after a lost reply", async () => {
 let outcome: "answered" | "failed" = "answered", lost = false, n = 0;
 const idOf = (count: number) => "ask_" + String(count).padStart(20, "a");
 const s = controls(true, async request => {
  if (request.method === "POST") return lost ? refusal(503, "RUNTIME_UNAVAILABLE", "Couldn't answer that just now.") : { status: 202, body: { askId: idOf(++n), state: "queued" } };
  const askId = request.path.split("/").pop()!;
  return { status: 200, body: outcome === "answered" ? { askId, state: "answered", answer: "Because." } : { askId, state: "failed" } };
 });
 await openAsk("First?");
 await screen.findByText("Because.");
 await openAsk("Second?");
 await waitFor(() => expect(bodies(s.f, "POST", askPath)).toHaveLength(2));
 await screen.findByText("Because.");
 const [first, second] = bodies(s.f, "POST", askPath);
 expect(second!.requestId).not.toBe(first!.requestId);
 // The same question again after an answer is the same Ask.
 await openAsk("Second?");
 await waitFor(() => expect(bodies(s.f, "POST", askPath)).toHaveLength(3));
 await screen.findByText("Because.");
 expect(bodies(s.f, "POST", askPath)[2]!.requestId).toBe(second!.requestId);
 // A lost reply keeps the id, so the retry cannot ask twice.
 lost = true;
 await openAsk("Third?");
 await waitFor(() => expect(bodies(s.f, "POST", askPath)).toHaveLength(4));
 await screen.findByRole("alert");
 await openAsk("Third?");
 await waitFor(() => expect(bodies(s.f, "POST", askPath)).toHaveLength(5));
 const [, , , third, thirdAgain] = bodies(s.f, "POST", askPath);
 expect(thirdAgain!.requestId).toBe(third!.requestId);
 // A failed Ask is replayed by the server for its id, so asking again needs a new one.
 lost = false;outcome = "failed";
 await openAsk("Fourth?");
 await screen.findByText("Couldn't answer that just now.");
 await openAsk("Fourth?");
 await waitFor(() => expect(bodies(s.f, "POST", askPath)).toHaveLength(7));
 const [, , , , , fourth, fourthAgain] = bodies(s.f, "POST", askPath);
 expect(fourthAgain!.requestId).not.toBe(fourth!.requestId);
 s.close();
}, 30000);
