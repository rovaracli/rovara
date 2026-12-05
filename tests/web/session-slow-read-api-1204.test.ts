// @vitest-environment jsdom
// BETA 2026-12-04 (hotfix of #504): a read of a running task took 24 s, #504 restarted any read older than 10-15 s, so the first load never finished.
// A read is never restarted before something was read; once it was, a refresh stuck for 60 s is asked again BESIDE the old one (whichever answers first is used).
import { afterEach, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { createTaskSessionApi } from "../../packages/ui/src/api/sessions.js";
import { readSessionIdentity, IDENTITY_JOIN_MAX_MS } from "../../packages/ui/src/api/session-safety.js";
import { firstAnswer } from "../../packages/ui/src/api/first-answer.js";
import { ActivityPanel } from "../../packages/ui/src/screens/session/ActivityPanel.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";

afterEach(() => { vi.useRealTimers(); });
const wait = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms); });
const settle = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };

/** The task path answers after `delays[n]` ms (n counts from 0; the last one repeats); `/me` answers at once. */
function host(delays: number[], title = (n: number) => "Read " + String(n)) {
 let calls = 0;
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  const n = calls++;
  const ms = delays[Math.min(n, delays.length - 1)]!;
  if (ms === Infinity) return new Promise<never>(() => undefined);
  await wait(ms);
  return { status: 200, body: { session: workspaceFixture({ status: "running", title: title(n) }) } };
 });
 return { f, calls: () => calls };
}

it("a first task read that takes 25 s is joined by every ask, never restarted, and answers", async () => {
 vi.useFakeTimers();
 const { f, calls } = host([25_000]), api = createTaskSessionApi(f.host);
 const first = api.read(SESSION_FIXTURE_ID, true);
 await settle(12_000);
 const second = api.read(SESSION_FIXTURE_ID, true);
 await settle(11_000);
 const third = api.read(SESSION_FIXTURE_ID, true);
 await settle(5_000);
 await expect(first).resolves.toMatchObject({ title: "Read 0" });
 await expect(second).resolves.toMatchObject({ title: "Read 0" });
 await expect(third).resolves.toMatchObject({ title: "Read 0" });
 expect(calls()).toBe(1);
});

it("a refresh stuck past the limit is asked again beside the old read; the old read is not cancelled and the first answer wins", async () => {
 vi.useFakeTimers();
 // Read 0 is quick; read 1 (a refresh) is slow, 75 s; read 2 (the restart at 60 s) takes 30 s, so the old one answers first.
 const { f, calls } = host([100, 75_000, 30_000]), api = createTaskSessionApi(f.host);
 const first = api.read(SESSION_FIXTURE_ID, true);
 await settle(200);
 await expect(first).resolves.toMatchObject({ title: "Read 0" });
 const refresh = api.read(SESSION_FIXTURE_ID, true);
 await settle(30_000);
 expect(api.read(SESSION_FIXTURE_ID, true)).toBeInstanceOf(Promise);
 expect(calls()).toBe(2);
 await settle(31_000);
 const restart = api.read(SESSION_FIXTURE_ID, true);
 await settle(1);
 expect(calls()).toBe(3);
 await settle(15_000);
 await expect(refresh).resolves.toMatchObject({ title: "Read 1" });
 await expect(restart).resolves.toMatchObject({ title: "Read 1" });
});

it("a refresh that never answers is restarted after the limit and the restart's answer is used", async () => {
 vi.useFakeTimers();
 const { f, calls } = host([100, Infinity, 1000]), api = createTaskSessionApi(f.host);
 const first = api.read(SESSION_FIXTURE_ID, true);
 await settle(200);
 await first;
 void api.read(SESSION_FIXTURE_ID, true).catch(() => undefined);
 await settle(59_000);
 expect(calls()).toBe(2);
 await settle(1_500);
 const restart = api.read(SESSION_FIXTURE_ID, true);
 await settle(2_000);
 await expect(restart).resolves.toMatchObject({ title: "Read 2" });
 expect(calls()).toBe(3);
});

it("who-you-are: the first check is never restarted however slow; later, a stuck check is asked again beside the old one", async () => {
 vi.useFakeTimers();
 let calls = 0;
 const f = fakeHost(async () => { const n = calls++;await wait(n === 0 ? 40_000 : n === 1 ? Infinity : 500);return { status: 200, body: meFixture() }; });
 const a = readSessionIdentity(f.host);
 await settle(20_000);
 const b = readSessionIdentity(f.host);
 await settle(25_000);
 await expect(a).resolves.toBeDefined();
 await expect(b).resolves.toBeDefined();
 expect(calls).toBe(1);
 void readSessionIdentity(f.host).catch(() => undefined);
 await settle(IDENTITY_JOIN_MAX_MS - 1000);
 expect(calls).toBe(2);
 const again = readSessionIdentity(f.host);
 await settle(1_000);
 await settle(1_000);
 await expect(again).resolves.toBeDefined();
 expect(calls).toBe(3);
});

it("first answer: the earlier ask can still win; it fails only when every ask failed", async () => {
 vi.useFakeTimers();
 const later = firstAnswer(wait(50).then(() => "old"));
 later.add(wait(100).then(() => "new"));
 await vi.advanceTimersByTimeAsync(60);
 await expect(later.promise).resolves.toBe("old");
 const failing = firstAnswer<string>(wait(10).then(() => { throw new Error("first"); }));
 failing.add(wait(20).then(() => "ok"));
 await vi.advanceTimersByTimeAsync(30);
 await expect(failing.promise).resolves.toBe("ok");
 const all = firstAnswer<string>(wait(10).then(() => { throw new Error("first"); }));
 all.add(wait(20).then(() => { throw new Error("second"); }));
 const caught = all.promise.catch((error: Error) => error.message);
 await vi.advanceTimersByTimeAsync(30);
 await expect(caught).resolves.toBe("first");
});

const OP = { operationId: "op-1", kind: "task", step: "build", status: "RUNNING", createdAt: "2026-12-04T10:00:00.000Z" };
const progress = (sequence: number, text: string) => ({ operationId: "op-1", sequence, type: "progress", timestamp: `2026-12-04T10:00:${String(sequence).padStart(2, "0")}.000Z`, payload: { type: "message_end", message: { role: "assistant", content: [{ type: "text", text }] } } });
function panel(delay: (n: number) => number) {
 let reads = 0;
 const f = fakeHost(async () => {
  const n = reads++, ms = delay(n);
  if (ms === Infinity) return new Promise<never>(() => undefined);
  await wait(ms);
  return { status: 200, body: { operations: [OP], events: n === 0 ? [progress(1, "Writing the first part")] : [progress(1, "Writing the first part"), progress(2, "Writing the second part")], cursor: "c" + String(n), active: true } };
 });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(MantineAppearance, null, h(ActivityPanel, { id: SESSION_FIXTURE_ID })) }));
 return { ui, reads: () => reads };
}

it("the activity panel waits for a first read that takes 30 s and shows it", async () => {
 vi.useFakeTimers();
 const p = panel(() => 30_000);
 try {
  await settle(25_000);
  expect(screen.queryByText("Writing the first part")).toBeNull();
  expect(p.reads()).toBe(1);
  await settle(10_000);
  expect(screen.queryByText("Writing the first part")).not.toBeNull();
 } finally { p.ui.unmount(); }
});

it("the activity panel keeps its lines on screen while a refresh is stuck, asks again after 60 s, and shows the next lines", async () => {
 vi.useFakeTimers();
 const p = panel(n => (n === 1 ? Infinity : 500));
 try {
  await settle(1_000);
  expect(screen.queryByText("Writing the first part")).not.toBeNull();
  await settle(50_000);
  expect(screen.queryByText("Writing the first part")).not.toBeNull();
  expect(p.reads()).toBe(2);
  for (let second = 0; second < 150 && screen.queryByText("Writing the second part") === null; second++) await settle(1000);
  expect(screen.queryByText("Writing the second part")).not.toBeNull();
  expect(screen.queryByText("Writing the first part")).not.toBeNull();
 } finally { p.ui.unmount(); }
});
