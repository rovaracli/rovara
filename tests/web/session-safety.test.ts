// @vitest-environment jsdom
import { createElement } from "react";
import { act, screen } from "@testing-library/react";
import { renderUi } from "./support/render.js";
import { expect, it, vi } from "vitest";
import { taskActionRecords } from "../../packages/ui/src/api/task-action.js";
import type { AppHost } from "../../packages/ui/src/host.js";
function freezeSessionRequest(host: AppHost, scope: string, action: string, body: Record<string, unknown> & { requestId: string }, stateScope = scope): FrozenSessionRequest {
 const request = { requestId: body.requestId, action, body, startedAt: Date.now(), fence: 0 };
 const records = taskActionRecords(host);
 const claimed = records.claimPending({ requestId: request.requestId, startedAt: new Date(request.startedAt).toISOString(), scope, request }, () => undefined, "Storage unavailable");
 if (claimed.stop) throw new Error("Unresolved request");
 markSessionWrite(host, stateScope);return request;
}
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { createTaskSessionApi, readAgainWhenSuperseded, SUPERSEDED_READ_AGAIN_MAX } from "../../packages/ui/src/api/sessions.js";
import { talkRead, talkScope } from "../../packages/ui/src/screens/session/talk-lifecycle.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { sessionFixture, SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { readSessionIdentity, sessionScope, beginSessionRead, finishSessionRead, markSessionWrite, type FrozenSessionRequest, useSessionRequest, readFrozenSessionRequest, clearSessionRequest } from "../../packages/ui/src/api/session-safety.js";

it("F2/R3/R6d: persists the exact request before sending and keeps it across owners", async () => {
 const f = fakeHost(async () => ({ status: 200, body: meFixture() }));
 const identity = await readSessionIdentity(f.host), scope = sessionScope(identity, SESSION_FIXTURE_ID);
 const frozen = freezeSessionRequest(f.host, scope, "stop", { requestId: crypto.randomUUID() });
 expect(readFrozenSessionRequest(f.host, scope)).toEqual(frozen);
 expect(() => freezeSessionRequest(f.host, scope, "stop", { requestId: crypto.randomUUID() })).toThrow();
 f.host.storage.set = () => undefined;
 expect(() => clearSessionRequest(f.host, scope, frozen.requestId)).toThrow();
});

it("R6g: a second person cannot see another person's pending request", async () => {
 const f = fakeHost(), a = { companyId: "company-a", personId: "person-a" }, b = { ...a, personId: "person-b" };
 freezeSessionRequest(f.host, sessionScope(a, SESSION_FIXTURE_ID), "stop", { requestId: crypto.randomUUID() });
 expect(readFrozenSessionRequest(f.host, sessionScope(b, SESSION_FIXTURE_ID))).toBeUndefined();
});

it("F6/R6b/e: an older in-flight session read cannot restore authority after a newer refusal", async () => {
 let finish!: (reply: { status: number; body: unknown }) => void, reads = 0;
 const f = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : ++reads === 1 ? new Promise(resolve => { finish = resolve; }) : { status: 403, body: { error: { code: "FORBIDDEN", message: "Access refused" } } });
 const api = createTaskSessionApi(f.host), older = api.read(SESSION_FIXTURE_ID);
 await new Promise(resolve => setTimeout(resolve, 0));
 await expect(api.read(SESSION_FIXTURE_ID)).rejects.toMatchObject({ status: 403 });
 finish({ status: 200, body: { session: sessionFixture() } });
 await expect(older).rejects.toMatchObject({ code: "READ_SUPERSEDED" });
});

it("R6b: a session read issued before a frozen write cannot resolve it", async () => {
 let finish!: (reply: { status: number; body: unknown }) => void;
 const f = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : new Promise(resolve => { finish = resolve; }));
 const identity = await readSessionIdentity(f.host), scope = sessionScope(identity, SESSION_FIXTURE_ID), older = createTaskSessionApi(f.host).read(SESSION_FIXTURE_ID);
 await new Promise(resolve => setTimeout(resolve, 0));
 freezeSessionRequest(f.host, scope, "stop", { requestId: crypto.randomUUID() });
 finish({ status: 200, body: { session: sessionFixture() } });
 await expect(older).rejects.toMatchObject({ code: "READ_SUPERSEDED" });
 expect(readFrozenSessionRequest(f.host, scope)?.action).toBe("stop");
});

it("B4/R6b-e: clarification's independent lock advances its session read fence only for that identity and session", async () => {
 const f = fakeHost(async () => ({ status: 200, body: meFixture() })), identity = await readSessionIdentity(f.host);
 const session = sessionScope(identity, SESSION_FIXTURE_ID), otherSession = sessionScope(identity, "ses_bbbbbbbbbbbbbbbbbbbb");
 const older = beginSessionRead(f.host, session), independent = beginSessionRead(f.host, otherSession);
 const answerLock = sessionScope(identity, SESSION_FIXTURE_ID + ":answers:1");
 freezeSessionRequest(f.host, answerLock, "answers", { requestId: crypto.randomUUID(), round: 1, revision: 3, answers: [] }, session);
 expect(() => finishSessionRead(f.host, session, older)).toThrowError(/newer task check/u);
 expect(() => finishSessionRead(f.host, otherSession, independent)).not.toThrow();
 expect(readFrozenSessionRequest(f.host, answerLock)?.action).toBe("answers");
});

it("R6a: all 5xx, throttling and unknown refusals stay unresolved", async () => {
 const { isFinalSessionRefusal } = await import("../../packages/ui/src/api/session-safety.js");
 const { ApiError } = await import("../../packages/ui/src/api/errors.js");
 for (const status of [0, 202, 408, 429, 500, 501, 503]) expect(isFinalSessionRefusal(new ApiError(status, "UNRECOGNISED", "Unknown outcome"))).toBe(false);
 expect(isFinalSessionRefusal(new ApiError(403, "UNRECOGNISED", "Unknown outcome"))).toBe(false);
 expect(isFinalSessionRefusal(new ApiError(501, "NOT_ON_CODE_YET", "This conversation action isn't connected yet."))).toBe(true);
});

it("R3: a read-only resolution notifies another mounted request reader in this tab", async () => {
 const f = fakeHost(async () => ({ status: 200, body: meFixture() })), identity = await readSessionIdentity(f.host), scope = sessionScope(identity, SESSION_FIXTURE_ID);
 const request = freezeSessionRequest(f.host, scope, "stop", { requestId: crypto.randomUUID() });
 function Probe() { const saved = useSessionRequest(f.host, identity, SESSION_FIXTURE_ID);return createElement("span", {}, saved.request === undefined ? "Resolved request" : "Pending request"); }
 const ui = renderUi(createElement(Probe));await screen.findByText("Pending request");
 act(() => clearSessionRequest(f.host, scope, request.requestId));
 expect(await screen.findByText("Resolved request")).toBeTruthy();ui.unmount();
});

it("the task page reads again, quietly, when its read lost to an overlapping newer read, and the read itself still refuses", async () => {
 let finish!: (reply: { status: number; body: unknown }) => void, reads = 0;
 const f = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : ++reads === 1 ? new Promise(resolve => { finish = resolve; }) : { status: 200, body: { session: sessionFixture() } });
 const api = createTaskSessionApi(f.host), older = readAgainWhenSuperseded(() => api.read(SESSION_FIXTURE_ID));
 await new Promise(resolve => setTimeout(resolve, 0));
 await expect(api.read(SESSION_FIXTURE_ID)).resolves.toMatchObject({ title: "Fix duplicate refunds" });
 finish({ status: 200, body: { session: sessionFixture() } });
 await expect(older).resolves.toMatchObject({ title: "Fix duplicate refunds" });
 expect(reads).toBe(3);
});

it("a read that keeps losing is given up after four more tries, with a short wait between", async () => {
 vi.useFakeTimers();
 try {
  let calls = 0;
  const lost = expect(readAgainWhenSuperseded(async () => { calls++;throw new ApiError(0, "READ_SUPERSEDED", "A newer task check is required."); })).rejects.toMatchObject({ code: "READ_SUPERSEDED" });
  await vi.advanceTimersByTimeAsync(5_000);await lost;
  expect(calls).toBe(SUPERSEDED_READ_AGAIN_MAX + 1);
  calls = 0;
  await expect(readAgainWhenSuperseded(async () => { calls++;throw new ApiError(403, "FORBIDDEN", "No"); })).rejects.toMatchObject({ status: 403 });
  expect(calls).toBe(1);
 } finally { vi.useRealTimers(); }
});

it("a read that lost to a check of who you are is read again too, and the answer is the next one", async () => {
 vi.useFakeTimers();
 try {
  let calls = 0;
  const again = readAgainWhenSuperseded(async () => { if (++calls < 3) throw new ApiError(0, "IDENTITY_CHANGED", "Identity changed. Check this page again.");return "read"; });
  await vi.advanceTimersByTimeAsync(5_000);
  await expect(again).resolves.toBe("read");
  expect(calls).toBe(3);
 } finally { vi.useRealTimers(); }
});

it("the page's read repeats the whole conversation-fenced read, so an overlapping read of the same task cannot fail the outer call", async () => {
 const f = fakeHost(async () => ({ status: 200, body: meFixture() })), identity = await readSessionIdentity(f.host), scope = talkScope(identity.companyId, identity.personId, SESSION_FIXTURE_ID);
 const gates: Array<() => void> = [];
 let calls = 0;
 const run = () => readAgainWhenSuperseded(() => talkRead(f.host, scope, "session", async () => { const n = ++calls;if (n <= 2) await new Promise<void>(resolve => { gates[n] = resolve; });return sessionFixture(); }));
 const first = run();await new Promise(resolve => setTimeout(resolve, 0));
 const second = run();await new Promise(resolve => setTimeout(resolve, 0));
 gates[2]!();await expect(second).resolves.toMatchObject({ title: "Fix duplicate refunds" });
 gates[1]!();await expect(first).resolves.toMatchObject({ title: "Fix duplicate refunds" });
 expect(calls).toBe(3);
});

it("a shared read joins the read in flight; a read to act on never does; a write ends the sharing", async () => {
 let reads = 0;
 const gates: Array<() => void> = [];
 const f = fakeHost(async request => { if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };const n = ++reads;await new Promise<void>(resolve => { gates[n] = resolve; });return { status: 200, body: { session: sessionFixture() } }; });
 const identity = await readSessionIdentity(f.host), scope = sessionScope(identity, SESSION_FIXTURE_ID), api = createTaskSessionApi(f.host);
 const a = api.read(SESSION_FIXTURE_ID, true);await new Promise(resolve => setTimeout(resolve, 0));
 const b = api.read(SESSION_FIXTURE_ID, true);await new Promise(resolve => setTimeout(resolve, 0));
 expect(reads).toBe(1);
 gates[1]!();
 await expect(a).resolves.toMatchObject({ title: "Fix duplicate refunds" });await expect(b).resolves.toMatchObject({ title: "Fix duplicate refunds" });
 // A read to act on is its own read, and supersedes the one in flight.
 const c = api.read(SESSION_FIXTURE_ID, true);await new Promise(resolve => setTimeout(resolve, 0));
 const press = api.read(SESSION_FIXTURE_ID);await new Promise(resolve => setTimeout(resolve, 0));
 expect(reads).toBe(3);
 const settled = Promise.allSettled([c, press]);gates[2]!();gates[3]!();
 expect((await settled).map(entry => entry.status)).toEqual(["rejected", "fulfilled"]);
 // After a write the earlier read is not joined.
 const d = api.read(SESSION_FIXTURE_ID, true);await new Promise(resolve => setTimeout(resolve, 0));
 markSessionWrite(f.host, scope);
 const e = api.read(SESSION_FIXTURE_ID, true);await new Promise(resolve => setTimeout(resolve, 0));
 expect(reads).toBe(5);
 const after = Promise.allSettled([d, e]);gates[4]!();gates[5]!();
 expect((await after).map(entry => entry.status)).toEqual(["rejected", "fulfilled"]);
});
