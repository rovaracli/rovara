// @vitest-environment jsdom
// BETA 2026-12-04: an open task page kept saying "Nothing needs you right now" after the engine reached plan review, and kept an old "waiting to start" step while the task moved on; only a reload showed them.
// Cause: the page's polls joined a read already in flight (so a slow read was not restarted), and a read that never answers (a stalled connection) was joined by every later poll for good, silently.
// The page now starts a stuck read again, asks for cards every 10 s whatever the live connection says, and says "Reconnecting" when what it shows is old or the last ask failed.
import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";

afterEach(() => { vi.useRealTimers(); });
const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const emptyView = { ...(fixture.views["approve_plan"] as object), cards: [], total: 0, details: {}, digests: {} };
const wait = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms); });
const never = () => new Promise<never>(() => undefined);
const APPROVE_PATH = "/v1/app/decisions/approve_plan/plan1/approve";
const down = { status: 503, body: { error: { code: "UPSTREAM", message: "Try again" } } };
const line = (n: number, text: string) => ({ eventId: "evt_" + String(n).padStart(24, "a"), at: "2026-12-04T23:36:" + String(10 + n).padStart(2, "0") + ".000Z", type: "status", codeKind: "progress", text });

/** Every read of `path` is the n-th (counting from 1): `hang(path, n)` never answers it, `fail(path, n)` answers 503. Time is the test's: each read takes a second. */
type Script = { /** The server offers no live updates: its token route answers 404 (as it does on beta). */ off?: boolean; cardAt?: number; lines?: (seconds: number) => unknown[]; title?: (seconds: number) => string; /** How long an answer takes, in ms (default 1000). */ delay?: (path: string, n: number, seconds: number) => number; hang?: (path: string, n: number, seconds: number) => boolean; fail?: (path: string, n: number, seconds: number) => boolean };
function open(script: Script) {
 vi.useFakeTimers();
 let decided = false;
 const began = Date.now(), counts: Record<string, number> = {}, seconds = () => (Date.now() - began) / 1000;
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!, n = counts[path] = (counts[path] ?? 0) + 1;
  if (script.hang?.(path, n, seconds()) === true) return never();
  await wait(script.delay?.(path, n, seconds()) ?? 1000);
  if (script.fail?.(path, n, seconds()) === true) return down;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (path.endsWith("/events")) return { status: 200, body: { events: script.lines?.(seconds()) ?? [] } };
  if (path.endsWith("/documents/plan")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "No plan" } } };
  if (path === APPROVE_PATH && r.method === "POST") { decided = true;return { status: 200, body: { cardId: "approve_plan:plan1", outcome: "approved", remainingTabs: [] } }; }
  if (path === "/v1/app/decisions") return { status: 200, body: !decided && script.cardAt !== undefined && seconds() >= script.cardAt ? fixture.views["approve_plan"] : emptyView };
  return { status: 200, body: { session: workspaceFixture({ status: "running", ...(script.title === undefined ? {} : { title: script.title(seconds()) }) }) } };
 });
 if (script.off === true) f.realtimeToken.mockRejectedValue(new ApiError(404, "NOT_FOUND", "Live updates aren't on Rovara Code yet."));
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 /** Lets `limit` seconds pass, one at a time, until `done` holds; the seconds it took, or undefined. */
 const until = async (done: () => boolean, limit: number): Promise<number | undefined> => {
  const from = seconds();
  for (let step = 0; step < limit; step++) {
   await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
   if (done()) return seconds() - from;
  }
  return undefined;
 };
 const ack = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(1500); });f.sockets[0]!.socket.open();f.sockets[0]!.socket.message({ type: "connection_ack", connectionTimeoutMs: 900_000 }); };
 return { f, until, ack, seconds, close() { ui.unmount();router.dispose();query.clear(); } };
}
const approve = () => screen.queryByRole("button", { name: "Approve" }) !== null;
const reconnecting = () => screen.queryByTestId("stream-reconnecting") !== null;

it("a decision that appears later shows its card within 15 s, with the live connection up and silent", async () => {
 const page = open({ cardAt: 40 });
 try {
  await page.until(() => screen.queryByTestId("session-dock") !== null, 20);
  await page.ack();
  expect(await page.until(() => page.seconds() >= 40, 60)).toBeDefined();
  expect(await page.until(approve, 30)).toBeDefined();
  expect(page.seconds() - 40).toBeLessThanOrEqual(15);
 } finally { page.close(); }
}, 60_000);

it("a decision that appears later shows its card within 15 s when the server offers no live updates (the token route answers 404)", async () => {
 const page = open({ off: true, cardAt: 40 });
 try {
  await page.until(() => screen.queryByTestId("session-dock") !== null, 20);
  expect(page.f.sockets.length).toBe(0);
  const polled = page.f.request.mock.calls.filter(call => String((call[0] as { path: string }).path).split("?", 1)[0] === "/v1/app/decisions").length;
  expect(await page.until(() => page.seconds() >= 40, 60)).toBeDefined();
  expect(await page.until(approve, 30)).toBeDefined();
  expect(page.seconds() - 40).toBeLessThanOrEqual(15);
  expect(page.f.request.mock.calls.filter(call => String((call[0] as { path: string }).path).split("?", 1)[0] === "/v1/app/decisions").length).toBeGreaterThan(polled + 2);
 } finally { page.close(); }
}, 60_000);

it("new activity shows within 15 s, with the live connection up and silent", async () => {
 const page = open({ lines: seconds => (seconds < 40 ? [line(1, "Writing the first part")] : [line(1, "Writing the first part"), line(2, "Writing the second part")]) });
 try {
  await page.until(() => screen.queryByText("Writing the first part") !== null, 20);
  await page.ack();
  await page.until(() => page.seconds() >= 40, 60);
  expect(await page.until(() => screen.queryByText("Writing the second part") !== null, 30)).toBeDefined();
  expect(page.seconds() - 40).toBeLessThanOrEqual(15);
 } finally { page.close(); }
}, 60_000);

it("a read of cards that never answers does not hold the page: the card still shows", async () => {
 // The second read of the cards (the first poll) never answers; the card appears at 25 s. A refresh with cards on screen is asked again once it has been stuck for 60 s.
 const page = open({ cardAt: 25, hang: (path, n) => path === "/v1/app/decisions" && n === 2 });
 try {
  expect(await page.until(approve, 150)).toBeDefined();
 } finally { page.close(); }
}, 120_000);

it("a read of the lines that never answers does not hold the page: new activity still shows", async () => {
 const page = open({ lines: seconds => (seconds < 25 ? [line(1, "Writing the first part")] : [line(1, "Writing the first part"), line(2, "Writing the second part")]), hang: (path, n) => path.endsWith("/events") && n === 3 });
 try {
  expect(await page.until(() => screen.queryByText("Writing the second part") !== null, 150)).toBeDefined();
 } finally { page.close(); }
}, 60_000);

it("a read of the task that never answers does not hold the page: the task's new title still shows", async () => {
 const page = open({ title: seconds => (seconds < 25 ? "Fix the refund job" : "Fix the refund job and its retries"), hang: (path, n) => path === "/v1/app/sessions/" + SESSION_FIXTURE_ID && n === 2 });
 try {
  // While the stuck read is out, what was read before stays on screen.
  await page.until(() => page.seconds() >= 40, 60);
  expect(screen.queryAllByText("Fix the refund job").length).toBeGreaterThan(0);
  expect(screen.queryByTestId("session-loading")).toBeNull();
  expect(await page.until(() => screen.queryAllByText("Fix the refund job and its retries").length > 0, 150)).toBeDefined();
 } finally { page.close(); }
}, 60_000);

it("says it is reconnecting when asks for cards keep failing, and no longer once they work", async () => {
 const page = open({ fail: (path, _n, seconds) => path === "/v1/app/decisions" && seconds > 15 && seconds < 60 });
 try {
  await page.until(() => screen.queryByTestId("session-dock") !== null, 20);
  expect(reconnecting()).toBe(false);
  expect(await page.until(reconnecting, 40)).toBeDefined();
  expect(await page.until(() => !reconnecting(), 60)).toBeDefined();
 } finally { page.close(); }
}, 60_000);

it("says it is reconnecting when asks for new lines keep failing after lines were shown", async () => {
 const page = open({ lines: () => [line(1, "Writing the first part")], fail: (path, _n, seconds) => path.endsWith("/events") && seconds > 15 });
 try {
  await page.until(() => screen.queryByText("Writing the first part") !== null, 20);
  expect(await page.until(reconnecting, 40)).toBeDefined();
  expect(screen.queryByText("Writing the first part")).not.toBeNull();
 } finally { page.close(); }
}, 60_000);

const SESSION_PATH = "/v1/app/sessions/" + SESSION_FIXTURE_ID;
const loading = () => screen.queryByTestId("session-loading") !== null;

it("a task read that takes 25 s still renders the page, and says it is slow after 8 s", async () => {
 const page = open({ delay: path => (path === SESSION_PATH ? 25_000 : 1000) });
 try {
  expect(await page.until(() => screen.queryByTestId("session-loading-slow") !== null, 12)).toBeDefined();
  expect(screen.queryByText("Still loading. This task is taking longer than usual to read.")).not.toBeNull();
  expect(await page.until(() => screen.queryByTestId("session-dock") !== null, 60)).toBeDefined();
  expect(loading()).toBe(false);
  expect(screen.queryByTestId("session-loading-slow")).toBeNull();
 } finally { page.close(); }
}, 90_000);

it("a first task read that never gets an answer within a minute is not restarted: its answer still renders the page", async () => {
 const page = open({ delay: path => (path === SESSION_PATH ? 90_000 : 1000) });
 try {
  expect(await page.until(() => screen.queryByTestId("session-dock") !== null, 150)).toBeDefined();
  expect(page.f.request.mock.calls.filter(call => String((call[0] as { path: string }).path).split("?", 1)[0] === SESSION_PATH).length).toBe(1);
 } finally { page.close(); }
}, 120_000);

it("a card waiting for the task shows although the task's own read takes 30 s and its status is old", async () => {
 // The first task read is quick (status running); every later one takes 30 s. The card appears at 25 s.
 const page = open({ cardAt: 25, delay: (path, n) => (path === SESSION_PATH && n > 1 ? 30_000 : 1000) });
 try {
  await page.until(() => screen.queryByTestId("session-dock") !== null, 20);
  expect(approve()).toBe(false);
  expect(await page.until(approve, 60)).toBeDefined();
  expect(page.seconds()).toBeLessThan(45);
  // When the task's own read catches up there is still one card, not two.
  await page.until(() => false, 40);
  expect(screen.queryAllByRole("button", { name: "Approve" }).length).toBe(1);
 } finally { page.close(); }
}, 90_000);

const decisionReads = (page: ReturnType<typeof open>) => page.f.request.mock.calls.filter(call => String((call[0] as { path: string }).path).split("?", 1)[0] === "/v1/app/decisions").length;

it("a card shows from the cards alone, and Approve works, when the task's read took 30 s and then failed (its status stays old)", async () => {
 // The first task read is quick (status running); the second takes 30 s and fails (and so do the retries), so the page keeps the old task on screen with no good read of it. The card appears at 70 s, long after the task read went into error.
 const page = open({ cardAt: 70, delay: (path, n) => (path === SESSION_PATH && n === 2 ? 30_000 : 1000), fail: (path, n) => path === SESSION_PATH && n >= 2 });
 try {
  await page.until(() => screen.queryByTestId("session-dock") !== null, 20);
  expect(approve()).toBe(false);
  expect(await page.until(approve, 120)).toBeDefined();
  expect(screen.queryAllByRole("button", { name: "Approve" }).length).toBe(1);
  fireEvent.click(screen.getByRole("button", { name: "Approve" }));
  expect(await page.until(() => page.f.request.mock.calls.some(call => (call[0] as { method: string; path: string }).method === "POST" && (call[0] as { path: string }).path === APPROVE_PATH), 10)).toBeDefined();
  expect(await page.until(() => !approve(), 30)).toBeDefined();
 } finally { page.close(); }
}, 150_000);

it("a read of cards stuck past 60 s is asked again without emptying the dock: the card stays, with few requests", async () => {
 // The card is there from the first read; the second read of the cards never answers and is cancelled and read again at 60 s.
 const page = open({ cardAt: 0, hang: (path, n) => path === "/v1/app/decisions" && n === 2 });
 try {
  expect(await page.until(approve, 20)).toBeDefined();
  for (let second = 0; second < 110; second++) { await page.until(() => false, 1);expect(approve()).toBe(true); }
  expect(screen.queryAllByRole("button", { name: "Approve" }).length).toBe(1);
  // One read at the start, the stuck one, and one restart; later polls every 10 s: no storm.
  expect(decisionReads(page)).toBeLessThanOrEqual(2 + Math.ceil(130 / 10));
 } finally { page.close(); }
}, 150_000);

it("a fast load never shows the slow-load note", async () => {
 const page = open({});
 try {
  let seen = false;
  for (let second = 0; second < 20; second++) { await page.until(() => false, 1);if (screen.queryByTestId("session-loading-slow") !== null) seen = true; }
  expect(screen.queryByTestId("session-dock")).not.toBeNull();
  expect(seen).toBe(false);
 } finally { page.close(); }
}, 60_000);
