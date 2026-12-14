// @vitest-environment jsdom
// ONE-PLAN 1213 C4 and C5: the task page's two quiet header controls (People, Ask) and the ONE floating side panel with two tabs. The panel is a dialog over the page: Esc, its close button or a press outside closes it, focus goes in and
// returns to the control that opened it, and the Ask question box is never on the page body. The Ask tab: starter questions, plain-text answers, Code's fixed label, kept apart from "Message Rovara".
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ASK_ANSWER_LABEL, parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { starterQuestions } from "../../packages/ui/src/screens/task-view/side-panel-words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(() => { cleanup();vi.unstubAllGlobals(); });
const SESSION = "ses_" + "a".repeat(20), ASK_ID = "ask_" + "a".repeat(20);
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], ...over });if (read === undefined) throw new Error(name + " does not read");return read; };
const person = (personId: string, name: string, role: string, you = false) => ({ personId, name, role, you, effectiveRole: role });
const PEOPLE = { revision: 2, orphaned: false, canManage: false, canTakeOwnership: false, people: [person("22222222-2222-4222-8222-222222222222", "Abhi Garg", "owner", true), person("11111111-1111-4111-8111-111111111111", "Dana Kim", "owner"), person("33333333-3333-4333-8333-333333333333", "Lee Moss", "commenter"), person("44444444-4444-4444-8444-444444444444", "Sam Roe", "viewer"), person("55555555-5555-4555-8555-555555555555", "Gone Away", "denied")] };
type Req = { method: string; path: string; body?: unknown };
type Answer = { status: number; body: unknown };
const peopleRoute = (request: Req): Answer | undefined => request.path.endsWith("/people") ? { status: 200, body: { people: PEOPLE } } : undefined;
function draw(shown: OneTaskView, reply: (request: Req) => Answer | undefined = () => undefined) {
 const fake = fakeHost(async request => reply(request) ?? peopleRoute(request) ?? { status: 200, body: request.method === "POST" ? { done: true } : {} }), client = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-13T20:00:00.000Z") })))));
 return { fake, ui, client };
}
const phone = () => vi.stubGlobal("matchMedia", (query: string) => ({ matches: /max-width:\s*(\d+)px/u.test(query) && Number(/max-width:\s*(\d+)px/u.exec(query)![1]) >= 640, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined }));
const peopleButton = () => screen.getByTestId("task-view-people-button");
const openPeople = async () => { fireEvent.click(peopleButton());return screen.findByRole("dialog"); };
const asks = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && request.path.endsWith("/ask"));

describe("the header controls", () => {
 it("shows two quiet controls and nothing else of People or Ask on the page", async () => {
  draw(view("working"));
  expect(screen.getByTestId("task-view-tools")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Ask" })).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("textbox", { name: "Your question" })).toBeNull();
  expect(screen.queryByText(/On this task/u)).toBeNull();
 });
 it("fills the avatar stack from the People read after first paint: up to three circles, '+N', one button named with the count (a removed person is not counted)", async () => {
  draw(view("working"));
  await waitFor(() => { expect(peopleButton().getAttribute("aria-label")).toBe("People, 4 on this task"); });
  expect(peopleButton().textContent).toContain("+1");
  expect(peopleButton().textContent).toContain("AG");
  expect(peopleButton().textContent).not.toContain("GA");
 });
 it("is just 'People' while the list is out or Code does not serve it, and the page still works", async () => {
  draw(view("working"), request => request.path.endsWith("/people") ? { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "x" } } } : undefined);
  await waitFor(() => { expect(screen.getByRole("button", { name: "Ask" })).toBeTruthy(); });
  expect(peopleButton().getAttribute("aria-label")).toBe("People");
 });
 it("draws no Ask button when Code's view says Ask is off for this reader (canAsk false)", () => {
  draw(view("working", { canAsk: false }));
  expect(screen.queryByRole("button", { name: "Ask" })).toBeNull();
  expect(screen.getByTestId("task-view-people-button")).toBeTruthy();
 });
 it("draws no Ask button unless Code's view says Ask is on (canAsk true): a Code that does not say gets none (BETA 12-14, C-2: the button asked and every question was refused)", () => {
  draw(view("working", { canAsk: undefined }));
  expect(screen.queryByRole("button", { name: "Ask" })).toBeNull();
  cleanup();
  draw(view("working", { canAsk: true }));
  expect(screen.getByRole("button", { name: "Ask" })).toBeTruthy();
 });
 it("asks for the People list only once, even though the header and the panel both use it", async () => {
  const { fake } = draw(view("working"));
  await waitFor(() => { expect(peopleButton().getAttribute("aria-label")).toBe("People, 4 on this task"); });
  await openPeople();
  await screen.findAllByTestId("people-row");
  expect(fake.request.mock.calls.filter(([request]) => request.path.endsWith("/people") && request.method === "GET")).toHaveLength(1);
 });
});

describe("the side panel", () => {
 it("opens as a dialog on the People tab with two real tabs, lists people, and shows Code's 'who can decide' line", async () => {
  draw(view("plan-approval", { deciders: "Abhi (who asked), a project maintainer or a company admin" }));
  const dialog = await openPeople();
  expect(within(dialog).getAllByRole("tab").map(tab => tab.textContent)).toEqual(["People", "Ask"]);
  expect(within(dialog).getByRole("tab", { name: "People" }).getAttribute("aria-selected")).toBe("true");
  expect(await within(dialog).findAllByTestId("people-row")).toHaveLength(4);
  expect(within(dialog).getByTestId("people-deciders").textContent).toContain("Abhi (who asked), a project maintainer or a company admin");
 });
 it("closes with Escape and focus returns to the control that opened it", async () => {
  draw(view("working"));
  peopleButton().focus();
  fireEvent.click(peopleButton());
  const dialog = await screen.findByRole("dialog");
  await waitFor(() => { expect(dialog.contains(document.activeElement)).toBe(true); });
  fireEvent.keyDown(dialog, { key: "Escape" });
  await waitFor(() => { expect(screen.queryByRole("dialog")).toBeNull(); });
  await waitFor(() => { expect(document.activeElement).toBe(peopleButton()); });
 });
 it("closes with its close button", async () => {
  draw(view("working"));
  const dialog = await openPeople();
  fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
  await waitFor(() => { expect(screen.queryByRole("dialog")).toBeNull(); });
 });
 it("closes with a press outside it", async () => {
  draw(view("working"));
  await openPeople();
  const overlay = document.querySelector(".mantine-Drawer-overlay");
  expect(overlay).not.toBeNull();
  fireEvent.mouseDown(overlay!);fireEvent.click(overlay!);
  await waitFor(() => { expect(screen.queryByRole("dialog")).toBeNull(); });
 });
 it("opens on Ask from the Ask button, and the tabs switch between the two", async () => {
  draw(view("working"));
  fireEvent.click(screen.getByRole("button", { name: "Ask" }));
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByRole("tab", { name: "Ask" }).getAttribute("aria-selected")).toBe("true");
  expect(await within(dialog).findByTestId("ask-panel")).toBeTruthy();
  fireEvent.mouseDown(within(dialog).getByRole("tab", { name: "People" }));fireEvent.click(within(dialog).getByRole("tab", { name: "People" }));
  expect(await within(dialog).findByTestId("people-panel")).toBeTruthy();
  expect(within(dialog).queryByTestId("ask-panel")).toBeNull();
 });
 it("has no axe violations open on either tab", async () => {
  draw(view("plan-approval", { deciders: "Abhi" }));
  const dialog = await openPeople();
  await within(dialog).findAllByTestId("people-row");
  await expectNoAxeViolations(document.body);
  fireEvent.mouseDown(within(dialog).getByRole("tab", { name: "Ask" }));fireEvent.click(within(dialog).getByRole("tab", { name: "Ask" }));
  await within(dialog).findByTestId("ask-panel");
  await expectNoAxeViolations(document.body);
 });
});

describe("on a phone", () => {
 it("shows one circle and a count, a speech-bubble Ask with a spoken name, and the panel is a full-width sheet with Done at the top left", async () => {
  phone();
  draw(view("working"));
  await waitFor(() => { expect(peopleButton().getAttribute("aria-label")).toBe("People, 4 on this task"); });
  expect(peopleButton().textContent).toBe("AG4");
  expect(screen.getByRole("button", { name: "Ask about this task" })).toBeTruthy();
  fireEvent.click(peopleButton());
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByTestId("task-view-panel-done")).toBeTruthy();
  expect(within(dialog).queryByRole("button", { name: "Close" })).toBeNull();
  fireEvent.click(within(dialog).getByTestId("task-view-panel-done"));
  await waitFor(() => { expect(screen.queryByRole("dialog")).toBeNull(); });
 });
});

describe("the Ask tab", () => {
 const open = async () => { fireEvent.click(screen.getByRole("button", { name: "Ask" }));return screen.findByRole("dialog"); };
 it("chooses its starter questions by where the task is", () => {
  expect(starterQuestions({ status: "stopped" })).toEqual(["Why did it stop?", "What changed?"]);
  expect(starterQuestions({ status: "needs_you", wait: { code: "READY_TO_MERGE" } })).toEqual(["What is not proven?", "What changed?"]);
  expect(starterQuestions({ status: "working" })).toEqual(["What is it doing now?", "What changed?"]);
  expect(starterQuestions({ status: "done" })).toEqual(["What changed?"]);
 });
 it("says what it is: answers come from this task's data, asking changes nothing, and the way to change the work is Message Rovara", async () => {
  draw(view("working"));
  const dialog = await open();
  const panel = await within(dialog).findByTestId("ask-panel");
  expect(panel.textContent).toContain("Answers come from this task's plan, changes, proof and activity. Asking does not change the task.");
  expect(panel.textContent).toContain("To change the work, use Message Rovara on the page.");
  expect(within(dialog).getAllByRole("button").map(button => button.textContent)).toContain("What is it doing now?");
 });
 it("a starter question sends at once; the answer is plain text under Code's fixed label, never markup", async () => {
  let reads = 0;
  const { fake } = draw(view("stopped-review"), request => request.method === "POST" && request.path.endsWith("/ask") ? { status: 202, body: { askId: ASK_ID, state: "queued" } }
   : request.path.endsWith(`/asks/${ASK_ID}`) ? (reads += 1, reads === 1 ? { status: 200, body: { askId: ASK_ID, state: "queued" } } : { status: 200, body: { askId: ASK_ID, state: "answered", answer: "It stopped because <b>the review</b> could not start.\nRetry it from the page." } }) : undefined);
  const dialog = await open();
  fireEvent.click(await within(dialog).findByRole("button", { name: "Why did it stop?" }));
  expect(await within(dialog).findByText("Working on an answer…")).toBeTruthy();
  expect(asks(fake)[0]!.body).toMatchObject({ question: "Why did it stop?" });
  expect(String((asks(fake)[0]!.body as { requestId: string }).requestId)).toMatch(/^[0-9a-f-]{36}$/u);
  const answer = await within(dialog).findByTestId("ask-answer", {}, { timeout: 6000 });
  expect(answer.textContent).toContain("It stopped because <b>the review</b> could not start.");
  expect(answer.querySelector("b")).toBeNull();
  expect(within(answer).getByTestId("ask-label").textContent).toBe(ASK_ANSWER_LABEL);
  expect(ASK_ANSWER_LABEL).toBe("AI answer from this task's data; it can be wrong.");
  expect(within(dialog).getByTestId("ask-announce").textContent).toBe("Answer ready.");
 }, 15_000);
 it("a typed question is sent once (the box clears), and several questions stack oldest first and survive closing the panel", async () => {
  let n = 0;
  const { fake } = draw(view("working"), request => request.method === "POST" && request.path.endsWith("/ask") ? (n += 1, { status: 202, body: { askId: "ask_" + String(n).repeat(20), state: "queued" } })
   : /\/asks\/ask_/u.test(request.path) ? { status: 200, body: { askId: request.path.slice(-24), state: "answered", answer: "Answer to " + request.path.slice(-24) } } : undefined);
  const dialog = await open();
  const box = await within(dialog).findByRole<HTMLTextAreaElement>("textbox", { name: "Your question" });
  fireEvent.change(box, { target: { value: "What changed?" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Ask" }));
  await within(dialog).findByTestId("ask-answer");
  expect(box.value).toBe("");
  fireEvent.change(box, { target: { value: "Who is on it?" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Ask" }));
  await waitFor(() => { expect(within(dialog).getAllByTestId("ask-answer")).toHaveLength(2); });
  expect(within(dialog).getAllByTestId("ask-entry").map(entry => entry.textContent)).toEqual([expect.stringContaining("What changed?"), expect.stringContaining("Who is on it?")]);
  expect(asks(fake)).toHaveLength(2);
  fireEvent.keyDown(dialog, { key: "Escape" });
  await waitFor(() => { expect(screen.queryByRole("dialog")).toBeNull(); });
  const again = await open();
  expect(await within(again).findAllByTestId("ask-entry")).toHaveLength(2);
  // Reopening asks nothing new.
  expect(asks(fake)).toHaveLength(2);
 });
 it("the question box has Code's limit of 1,000 characters, and the Ask button waits for words", async () => {
  draw(view("working"));
  const dialog = await open();
  const box = await within(dialog).findByRole<HTMLTextAreaElement>("textbox", { name: "Your question" });
  expect(box.maxLength).toBe(1000);
  expect(within(dialog).getByRole<HTMLButtonElement>("button", { name: "Ask" }).disabled).toBe(true);
 });
 it("is kept apart from Message Rovara: a working task's page keeps its own message box, and Ask never posts a message", async () => {
  const { fake } = draw(view("working"), request => request.method === "POST" && request.path.endsWith("/ask") ? { status: 202, body: { askId: ASK_ID, state: "queued" } } : request.path.endsWith(`/asks/${ASK_ID}`) ? { status: 200, body: { askId: ASK_ID, state: "answered", answer: "x" } } : undefined);
  const page = screen.getByTestId("task-view-message");
  expect(within(page).getByRole("textbox")).toBeTruthy();
  const dialog = await open();
  fireEvent.click(await within(dialog).findByRole("button", { name: "What changed?" }));
  await within(dialog).findByTestId("ask-answer");
  expect(fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && /messages/u.test(request.path))).toEqual([]);
  expect(page.contains(dialog)).toBe(false);
 });
 it("says the server's own sentence when asking is refused, and Try again sends the same Ask (same request id)", async () => {
  let count = 0;
  const { fake } = draw(view("working"), request => request.method === "POST" && request.path.endsWith("/ask") ? (count += 1, count === 1 ? { status: 429, body: { error: { code: "RATE_LIMITED", message: "You've asked a lot of questions. Try again in a minute." } } } : { status: 202, body: { askId: ASK_ID, state: "queued" } }) : request.path.endsWith(`/asks/${ASK_ID}`) ? { status: 200, body: { askId: ASK_ID, state: "answered", answer: "Fine." } } : undefined);
  const dialog = await open();
  fireEvent.click(await within(dialog).findByRole("button", { name: "What changed?" }));
  expect((await within(dialog).findByRole("alert")).textContent).toContain("You've asked a lot of questions. Try again in a minute.");
  fireEvent.click(within(dialog).getByRole("button", { name: "Try again" }));
  await within(dialog).findByTestId("ask-answer");
  const ids = asks(fake).map(request => (request.body as { requestId: string }).requestId);
  expect(ids).toHaveLength(2);expect(ids[1]).toBe(ids[0]);
 });
 it("an Ask the server marks failed says so in plain words, and Try again is a new Ask (a failed one is replayed by the server)", async () => {
  let count = 0;
  const idOf = (n: number) => "ask_" + String(n).repeat(20);
  const { fake } = draw(view("working"), request => request.method === "POST" && request.path.endsWith("/ask") ? (count += 1, { status: 202, body: { askId: idOf(count), state: "queued" } })
   : request.path.endsWith(`/asks/${idOf(1)}`) ? { status: 200, body: { askId: idOf(1), state: "failed" } }
   : request.path.endsWith(`/asks/${idOf(2)}`) ? { status: 200, body: { askId: idOf(2), state: "answered", answer: "Now it works." } } : undefined);
  const dialog = await open();
  fireEvent.click(await within(dialog).findByRole("button", { name: "What changed?" }));
  expect((await within(dialog).findByTestId("ask-failed")).textContent).toContain("Couldn't answer that just now.");
  fireEvent.click(within(dialog).getByRole("button", { name: "Try again" }));
  await within(dialog).findByText("Now it works.");
  const ids = asks(fake).map(request => (request.body as { requestId: string }).requestId);
  expect(ids).toHaveLength(2);expect(ids[1]).not.toBe(ids[0]);
 });
 it("keeps nothing between visits: no storage is written", async () => {
  const { fake } = draw(view("working"), request => request.method === "POST" && request.path.endsWith("/ask") ? { status: 202, body: { askId: ASK_ID, state: "queued" } } : request.path.endsWith(`/asks/${ASK_ID}`) ? { status: 200, body: { askId: ASK_ID, state: "answered", answer: "A private answer." } } : undefined);
  const dialog = await open();
  fireEvent.click(await within(dialog).findByRole("button", { name: "What changed?" }));
  await within(dialog).findByTestId("ask-answer");
  expect([...fake.storage.values()].join(" ")).not.toContain("A private answer.");
  expect([...fake.storage.values()].join(" ")).not.toContain("What changed?");
 });
});
