// @vitest-environment jsdom
// Batch 1204AE: a person messages Rovara while it builds. The box appears only while the task builds, only once this Rovara Code takes messages and only for a person who may send; a message is a line of the story
// ("Sent", then "Seen 21:14", with where it came from); a message cut for the step's prompt size says it waits; Stop is a separate, confirmed button in the Now bar.
import { expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { MESSAGE_LABEL, MESSAGE_PLACEHOLDER, MESSAGE_WAITING_WORDS } from "../../packages/ui/src/screens/session/stream/task-message-words.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { clockTime } from "../../packages/ui/src/screens/session/task-time.js";
import { fakeHost } from "./support/fake-host.js";
import { FIXTURE_DEVELOPER, meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

type Session = ReturnType<typeof workspaceFixture>;
const NOT_ON_CODE = { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Messages to Rovara during a build aren't available on this Rovara yet." } } };
const message = (n: number, overrides: Record<string, unknown> = {}) => ({ messageId: "msg_" + String(n), source: "web", author: { developerId: FIXTURE_DEVELOPER, name: "Priya" }, text: "Use the retry helper " + String(n) + ".", at: "2026-12-05T21:1" + String(n) + ":00.000Z", state: "sent", ...overrides });
const seenAt = "2026-12-05T21:14:00.000Z";
/** A building task as the person who started it (or someone else) reads it. */
function building(options: { messages?: unknown[]; you?: Record<string, unknown>; status?: "running" | "waiting" | "succeeded" } = {}): Session {
 const base = workspaceFixture({ status: options.status ?? "running" }, { status: options.status === "succeeded" ? "SUCCEEDED" : "RUNNING", ...(options.messages === undefined ? {} : { messages: options.messages }), workflow: undefined });
 return { ...base, you: { ...base.you, actions: ["watch", "comment", "stop"], ...options.you } };
}
function mount(first: Session, options: { supported?: boolean | "error"; send?: (body: { requestId: string; text: string }) => { status: number; body: unknown } } = {}) {
 let live: Session = first;
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (path.endsWith("/task-messages") && r.method === "GET") return options.supported === "error" ? { status: 503, body: { error: { code: "UNAVAILABLE", message: "down" } } } : options.supported === false ? NOT_ON_CODE : { status: 200, body: { supported: true } };
  if (path.endsWith("/task-messages") && r.method === "POST") return options.send?.(r.body as { requestId: string; text: string }) ?? { status: 201, body: {} };
  if (path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path === "/v1/app/decisions") return { status: 404, body: {} };
  if (path.endsWith("/stop") && r.method === "POST") return { status: 200, body: { session: live } };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 const posts = (suffix: string) => f.request.mock.calls.map(([r]) => r).filter(r => r.method === "POST" && r.path.endsWith(suffix));
 return { ...f, query, posts, set(next: Session) { live = next; }, close() { ui.unmount();router.dispose();query.clear(); } };
}
const box = () => screen.queryByRole("form", { name: MESSAGE_LABEL });
const waitStory = async () => { await screen.findByTestId("session-stream-log"); };

it("shows no message box while Code does not take messages (its route is not there), and shows it once the task read carries the field or the route answers", async () => {
 const none = mount(building(), { supported: false });
 await waitStory();
 await waitFor(() => expect(none.request.mock.calls.some(([r]) => r.method === "GET" && r.path.endsWith("/task-messages"))).toBe(true));
 await act(async () => { await none.query.refetchQueries({ queryKey: ["session", SESSION_FIXTURE_ID, "task-messages-supported"] }); });
 expect(box()).toBeNull();
 expect(screen.queryByPlaceholderText(MESSAGE_PLACEHOLDER)).toBeNull();
 none.close();
 const failed = mount(building(), { supported: "error" });
 await waitStory();
 await waitFor(() => expect(failed.request.mock.calls.some(([r]) => r.path.endsWith("/task-messages"))).toBe(true));
 expect(box()).toBeNull();
 failed.close();
 const answers = mount(building());
 expect(await screen.findByRole("form", { name: MESSAGE_LABEL })).toBeTruthy();
 expect(screen.getByPlaceholderText<HTMLTextAreaElement>(MESSAGE_PLACEHOLDER)).toBeTruthy();
 // Finding out whether Code takes messages is a read: loading the page sends nothing (no POST of any kind to the messages routes).
 expect(answers.request.mock.calls.some(([r]) => r.method === "GET" && r.path.endsWith("/task-messages"))).toBe(true);
 expect(answers.posts("/task-messages")).toEqual([]);
 expect(answers.posts("/messages")).toEqual([]);
 answers.close();
 // The field itself is the other sign (Code leaves it out until a task has a message, so an empty list counts too): no question is asked.
 const field = mount(building({ messages: [] }), { supported: false });
 expect(await screen.findByRole("form", { name: MESSAGE_LABEL })).toBeTruthy();
 expect(field.request.mock.calls.some(([r]) => r.path.endsWith("/task-messages"))).toBe(false);
 field.close();
});

it("offers the box only while Rovara builds: not for a task that waits or has finished", async () => {
 for (const status of ["waiting", "succeeded"] as const) {
  const f = mount(building({ status, messages: [] }));
  await waitStory();
  expect(box()).toBeNull();
  f.close();
 }
});

it("sends the text once with a request id, clears the box, and shows the message in the story as Sent; the limit is shown and an empty or too long text cannot be sent", async () => {
 const f = mount(building({ messages: [] }), { send: body => ({ status: 201, body: { message: message(1, { text: body.text }) } }) });
 const form = await screen.findByRole("form", { name: MESSAGE_LABEL });
 const field = within(form).getByPlaceholderText<HTMLTextAreaElement>(MESSAGE_PLACEHOLDER), send = within(form).getByRole<HTMLButtonElement>("button", { name: "Send message" });
 expect(within(form).getByTestId("message-size").textContent).toBe("0 / 2,000");
 expect(send.disabled).toBe(true);
 // Spaces and line breaks only is no message: the button is off and pressing Enter in the form sends nothing.
 fireEvent.change(field, { target: { value: "  \n\t  " } });
 expect(send.disabled).toBe(true);
 fireEvent.submit(form);
 await act(async () => { await Promise.resolve(); });
 expect(f.posts("/task-messages")).toEqual([]);
 fireEvent.change(field, { target: { value: "x".repeat(2001) } });
 expect(within(form).getByTestId("message-size").getAttribute("data-over")).toBe("");
 expect(send.disabled).toBe(true);
 fireEvent.change(field, { target: { value: "Use the new retry helper." } });
 expect(within(form).getByTestId("message-size").textContent).toBe("25 / 2,000");
 fireEvent.click(send);
 await waitFor(() => expect(f.posts("/task-messages")).toHaveLength(1));
 expect(f.posts("/task-messages")[0]!.body).toMatchObject({ text: "Use the new retry helper." });
 expect((f.posts("/task-messages")[0]!.body as { requestId: string }).requestId).toMatch(/^[0-9a-f-]{36}$/u);
 await waitFor(() => expect(field.value).toBe(""));
 const line = (await screen.findByText("Use the new retry helper.")).closest("li")!;
 expect(line.getAttribute("data-kind")).toBe("sent-message");
 expect(within(line).getByTestId("message-state").textContent).toBe("Sent");
 expect(within(line).getByText("You")).toBeTruthy();
 f.close();
});

it("a failed send keeps the text and says so, and sending it again is the same message (one request id)", async () => {
 let attempts = 0;
 const f = mount(building({ messages: [] }), { send: () => (++attempts === 1 ? { status: 429, body: { error: { code: "TASK_BUSY", message: "You have sent 20 messages this hour. Try again later." } } } : { status: 201, body: {} }) });
 const form = await screen.findByRole("form", { name: MESSAGE_LABEL });
 const field = within(form).getByPlaceholderText<HTMLTextAreaElement>(MESSAGE_PLACEHOLDER);
 fireEvent.change(field, { target: { value: "Try again" } });
 fireEvent.click(within(form).getByRole<HTMLButtonElement>("button", { name: "Send message" }));
 expect((await within(form).findByRole("alert")).textContent).toContain("20 messages this hour");
 expect(field.value).toBe("Try again");
 fireEvent.click(within(form).getByRole<HTMLButtonElement>("button", { name: "Send message" }));
 await waitFor(() => expect(field.value).toBe(""));
 const ids = f.posts("/task-messages").map(r => (r.body as { requestId: string }).requestId);
 expect(ids).toHaveLength(2);
 expect(ids[0]).toBe(ids[1]);
 f.close();
});

it("a message moves from Sent to Seen with the time Rovara read it, when the task read says so", async () => {
 const f = mount(building({ messages: [message(1)] }));
 const story = await screen.findByTestId("session-stream-log");
 const line = () => within(story).getByText("Use the retry helper 1.").closest("li")!;
 await waitFor(() => expect(within(line()).getByTestId("message-state").textContent).toBe("Sent"));
 f.set(building({ messages: [message(1, { state: "seen", seenAt })] }));
 await act(async () => { await f.query.invalidateQueries({ queryKey: ["session", SESSION_FIXTURE_ID], exact: true }); });
 await waitFor(() => expect(within(line()).getByTestId("message-state").textContent).toBe("Seen " + clockTime(seenAt)));
 f.close();
});

it("says where each message came from: the web, Slack or Linear, with the sender's name", async () => {
 const f = mount(building({ messages: [message(1), message(2, { source: "slack", author: { developerId: "b".repeat(64), name: "Sam" } }), message(3, { source: "linear", author: { developerId: "c".repeat(64), name: "Eve" } })] }));
 const story = await screen.findByTestId("session-stream-log");
 const source = (text: string) => within(within(story).getByText(text).closest("li")!).getByTestId("message-source").textContent;
 await waitFor(() => expect(source("Use the retry helper 1.")).toContain("from the web"));
 expect(source("Use the retry helper 2.")).toContain("from Slack");
 expect(source("Use the retry helper 3.")).toContain("from Linear");
 expect(within(within(story).getByText("Use the retry helper 2.").closest("li")!).getByText("Sam")).toBeTruthy();
 expect(within(within(story).getByText("Use the retry helper 1.").closest("li")!).getByText("You")).toBeTruthy();
 f.close();
});

it("a message cut because the prompt was full says it waits for the next step, not Sent", async () => {
 const f = mount(building({ messages: [message(1, { detail: "A step started without it: its prompt was full." }), message(2)] }));
 const story = await screen.findByTestId("session-stream-log");
 const state = (text: string) => within(within(story).getByText(text).closest("li")!).getByTestId("message-state");
 await waitFor(() => expect(state("Use the retry helper 1.").textContent).toBe(MESSAGE_WAITING_WORDS));
 expect(MESSAGE_WAITING_WORDS).toBe("Waiting: Rovara reads it at the next step");
 expect(state("Use the retry helper 2.").textContent).toBe("Sent");
 f.close();
});

it("Stop is its own button in the Now bar, outside the message box; sending a message never stops, and Stop asks to confirm before it cancels", async () => {
 const f = mount(building({ messages: [] }), { send: () => ({ status: 201, body: {} }) });
 const form = await screen.findByRole("form", { name: MESSAGE_LABEL });
 const now = screen.getByTestId("session-dock");
 const stop = await within(now).findByRole("button", { name: /^Stop/u });
 expect(form.contains(stop)).toBe(false);
 expect(within(form).queryByRole("button", { name: /stop/iu })).toBeNull();
 expect(within(form).getAllByRole("button").map(button => button.textContent)).toEqual(["Send message"]);
 fireEvent.change(within(form).getByPlaceholderText<HTMLTextAreaElement>(MESSAGE_PLACEHOLDER), { target: { value: "Keep going" } });
 fireEvent.click(within(form).getByRole<HTMLButtonElement>("button", { name: "Send message" }));
 await waitFor(() => expect(f.posts("/task-messages")).toHaveLength(1));
 expect(f.posts("/stop")).toHaveLength(0);
 fireEvent.click(stop);
 const dialog = await screen.findByRole("dialog", { name: "Stop this session?" });
 expect(f.posts("/stop")).toHaveLength(0);
 fireEvent.click(within(dialog).getByRole("button", { name: "Stop this task" }));
 await waitFor(() => expect(f.posts("/stop")).toHaveLength(1));
 expect(f.posts("/task-messages")).toHaveLength(1);
 f.close();
});

it("only the owner and permitted People get the box and Stop; everyone else reads the messages and sees neither", async () => {
 const read = [message(1, { source: "slack", state: "seen", seenAt })];
 // A reader: not the owner, no People ownership.
 const reader = mount(building({ messages: read, you: { owner: false, actions: ["watch", "comment"] } }));
 const story = await screen.findByTestId("session-stream-log");
 await waitFor(() => expect(within(story).getByText("Use the retry helper 1.")).toBeTruthy());
 expect(within(story).getByTestId("message-state").textContent).toBe("Seen " + clockTime(seenAt));
 expect(box()).toBeNull();
 expect(within(screen.getByTestId("session-dock")).queryByRole("button", { name: /^Stop/u })).toBeNull();
 expect(reader.request.mock.calls.some(([r]) => r.path.endsWith("/task-messages"))).toBe(false);
 reader.close();
 // A People owner who is not the task's owner: the box and Stop, as the session read allows.
 const people = mount(building({ messages: read, you: { owner: false, coOwner: true, actions: ["watch", "comment", "stop"] } }));
 expect(await screen.findByRole("form", { name: MESSAGE_LABEL })).toBeTruthy();
 expect(await within(screen.getByTestId("session-dock")).findByRole("button", { name: /^Stop/u })).toBeTruthy();
 people.close();
});
