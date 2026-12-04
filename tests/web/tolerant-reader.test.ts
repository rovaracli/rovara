// @vitest-environment jsdom
// TASK-READ-FAILED that never went away (a beta task, 2026-12-04): every read answered 200, Cloud's strict shape check refused one field of the answer, and the whole page said "couldn't load".
// A field Code sent in a shape Cloud does not know yet (a new state, a new enum value, a new key) is now left out, the rest of the page loads, and the log says which path (never which value).
import { afterEach, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppMeResponseReaderSchema, SessionEventPageReaderSchema, SessionMessagePageReaderSchema, SessionResponseReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { createTaskSessionApi } from "../../packages/ui/src/api/sessions.js";
import { tolerantReader } from "../../packages/ui/src/api/tolerant-reader.js";
import { logResponseShapeFailure } from "../../packages/ui/src/api/response-shape.js";
import { meFixture } from "./support/fixtures.js";
import { messageFixture, sessionFixture, SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(() => { vi.restoreAllMocks(); });
const CANARY = "canary-value-xyz";
/** A field Code sent that Cloud's schema refuses but does not need: a charged-to line longer than the contract allows, or one that is not a string. */
const withChargedTo = (value: unknown) => { const base = sessionFixture({ title: "Fix duplicate refunds" }) as { you: Record<string, unknown> };return { session: { ...base, you: { ...base.you, chargedTo: value } } }; };
const tooLong = "x".repeat(300) + CANARY, notText = { state: "new-" + CANARY };

it("reads a session with a field Cloud's schema refuses, without that field, and says which path", () => {
 const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined), reader = tolerantReader(SessionResponseReaderSchema);
 for (const bad of [tooLong, notText, 42]) {
  warn.mockClear();
  const read = reader.parse(withChargedTo(bad));
  expect(read.session.title).toBe("Fix duplicate refunds");
  expect(read.session.you.chargedTo).toBeUndefined();
  expect(warn).toHaveBeenCalledWith("cloud.response_shape_degraded", { paths: ["session.you.chargedTo"] });
  expect(JSON.stringify(warn.mock.calls)).not.toContain(CANARY);
 }
 // A good value is kept, and nothing is logged.
 warn.mockClear();
 expect(reader.parse(withChargedTo("Charged to Pat")).session.you.chargedTo).toBe("Charged to Pat");
 expect(warn).not.toHaveBeenCalled();
});

it("still refuses a response whose required field is unreadable, and logs the path and reason, never the value", () => {
 const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const bad = withChargedTo("fine") as { session: Record<string, unknown> };
 bad.session["title"] = 42;
 bad.session["sessionId"] = "not-an-id-" + CANARY;
 let thrown: unknown;
 try { tolerantReader(SessionResponseReaderSchema).parse(bad); } catch (error) { thrown = error; }
 expect(thrown).toBeDefined();
 logResponseShapeFailure(thrown);
 const [event, detail] = warn.mock.calls.at(-1) as [string, { fields: string[]; paths: string[] }];
 expect(event).toBe("cloud.response_shape_failure");
 expect(detail.fields).toEqual(["session"]);
 expect(detail.paths.join(" ")).toContain("session.title");
 expect(JSON.stringify(warn.mock.calls)).not.toContain(CANARY);
});

it("logs the failing path, not an empty field list, when a nested key is not one of the schema's own", () => {
 const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
 logResponseShapeFailure({ issues: [{ path: ["session", "you", "chargedTo"], code: "too_big" }, { path: ["session", "anchors", 3, "private_key_" + CANARY], code: "invalid_type" }] });
 expect(warn).toHaveBeenCalledWith("cloud.response_shape_failure", { fields: ["session"], paths: ["session.you.chargedTo (too_big)", "session.anchors.*.* (invalid_type)"] });
});

it("the task read keeps working when a field of it is not in a shape Cloud accepts", async () => {
 vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const f = fakeHost(async r => r.path === "/v1/app/me" ? { status: 200, body: meFixture() } : { status: 200, body: withChargedTo(tooLong) });
 const read = await createTaskSessionApi(f.host).read(SESSION_FIXTURE_ID);
 expect(read.title).toBe("Fix duplicate refunds");
 expect(read.you.chargedTo).toBeUndefined();
});

it("the live stream loads (it does not say TASK-READ-FAILED) when a field of it is not in a shape Cloud accepts", async () => {
 vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (path === "/v1/app/decisions") return { status: 200, body: { decisions: [] } };
  return { status: 200, body: withChargedTo(tooLong) };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 try {
  expect(await screen.findByTestId("session-stream", {}, { timeout: 8000 })).toBeTruthy();
  expect(screen.queryByText(/TASK-READ-FAILED/u)).toBeNull();
 } finally { ui.unmount();router.dispose();query.clear(); }
});

// Item 6 must never turn "unknown" into "nothing" or "allowed": a field whose absence would read as something else is refused with the whole answer, never left out.
const cloneOf = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const setAt = (root: unknown, path: readonly string[], value: unknown) => { let at = root as Record<string, unknown>;for (const part of path.slice(0, -1)) at = at[part] as Record<string, unknown>;at[path.at(-1)!] = value;return root; };
const throwsOnRead = (reader: ReturnType<typeof tolerantReader>, input: unknown) => { try { reader.parse(input);return false; } catch { return true; } };

it("refuses the whole session read when a limit, spend, stop or end field is unreadable, instead of reading it as no limit, nothing spent or still running", () => {
 vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const reader = tolerantReader(SessionResponseReaderSchema), base = { session: sessionFixture({ title: "Fix duplicate refunds" }) };
 const cases: Array<[string[], unknown]> = [
  [["session", "stoppedBy"], "budget"], [["session", "endedAt"], 5], [["session", "cost", "spentUsd"], "x"], [["session", "cost", "runLimitUsd"], -1], [["session", "cost", "stopAtUsd"], "x"],
  [["session", "cost", "paused"], "yes"], [["session", "you", "ownerLeft"], 5],
 ];
 for (const [path, bad] of cases) expect(throwsOnRead(reader, setAt(cloneOf(base), path, bad)), path.join(".")).toBe(true);
 // The same answer with those fields good is read.
 expect(reader.parse(cloneOf(base)).session.title).toBe("Fix duplicate refunds");
});

it("refuses a page of comments or of lines when a deletion, delivery, pinned-part state, line kind or cursor is unreadable", () => {
 vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const messages = tolerantReader(SessionMessagePageReaderSchema), events = tolerantReader(SessionEventPageReaderSchema);
 const message = messageFixture(), page = { messages: [message] };
 expect(messages.parse(cloneOf(page)).messages).toHaveLength(1);
 for (const [field, bad] of [["deletedAt", 5], ["delivery", "yes"], ["anchorState", 5]] as const) expect(throwsOnRead(messages, setAt(cloneOf(page), ["messages", "0", field], bad)), field).toBe(true);
 expect(throwsOnRead(messages, { ...cloneOf(page), next: "" })).toBe(true);
 const line = { eventId: "evt_aaaaaaaaaaaaaaaaaaaaaaaa", at: "2026-10-23T12:00:00.000Z", type: "message", text: "x" };
 expect(events.parse({ events: [line] }).events).toHaveLength(1);
 expect(throwsOnRead(events, { events: [{ ...line, codeKind: 5 }] })).toBe(true);
 expect(throwsOnRead(events, { events: [line], next: "" })).toBe(true);
 // A label that only describes is still left out (and the rest of the page is read).
 const read = messages.parse(setAt(cloneOf(page), ["messages", "0", "editedAt"], "not a time"));
 expect(read.messages[0]!.editedAt).toBeUndefined();
});

it("keeps who you are and which company strict: an unreadable identity, role, plan or trial refuses the answer", () => {
 vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const reader = tolerantReader(AppMeResponseReaderSchema), me = cloneOf(meFixture());
 for (const path of [["developer", "id"], ["developer", "orgRole"], ["org", "orgId"], ["org", "plan"], ["identities"]]) expect(throwsOnRead(reader, setAt(cloneOf(me), path, 5)), path.join(".")).toBe(true);
 expect(throwsOnRead(reader, setAt(cloneOf(me), ["org", "trial"], "yes"))).toBe(true);
 // A field that is not the identity (the person's own email) is left out, and the log names the path only.
 const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const read = reader.parse(setAt(cloneOf(me), ["developer", "email"], 5));
 expect(read.developer.email).toBeUndefined();
 expect(warn).toHaveBeenCalledWith("cloud.response_shape_degraded", { paths: ["developer.email"] });
});
