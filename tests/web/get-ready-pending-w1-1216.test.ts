// @vitest-environment jsdom
// Batch C, lane W1 (Code C5): the environment read gains an optional `getReady` ({ state: "waiting" | "not_started", reason?, since }) for a project whose Get ready start is still to be made or was dropped. The Environment tab, the
// admin project page and the onboarding table say so ("Get ready waiting...", "Get ready didn't start: <reason>"), with the Get ready button as the action. The field is optional, read defensively, and says nothing when it is absent or unknown.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { EnvironmentViewReaderSchema, GetReadyPendingReaderSchema } from "@agentx/contracts/web";
import type { ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { BulkProgressTable } from "../../packages/ui/src/screens/onboarding/steps/BulkProgressTable.js";
import { GET_READY_PENDING_WORDS, getReadyPendingLine } from "../../packages/ui/src/screens/project/environment/environment-text.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { projectFixture } from "./support/project-fixture.js";

afterEach(cleanup);
const BASE = "/v1/app/projects/payments";
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const repos = [{ repo: "api", state: "not_set_up", words: "No setup is saved for this repository yet. Run Get ready to save one." }];
const SINCE = "2026-12-16T15:00:00.000Z";

describe("the reader", () => {
 it("reads both states, with a reason and a time in either form", () => {
  expect(GetReadyPendingReaderSchema.parse({ state: "waiting", since: SINCE })).toMatchObject({ state: "waiting", since: SINCE });
  expect(GetReadyPendingReaderSchema.parse({ state: "not_started", reason: "The repository could not be read.", since: 1_797_000_000_000 })).toMatchObject({ state: "not_started", reason: "The repository could not be read.", since: 1_797_000_000_000 });
  expect(EnvironmentViewReaderSchema.parse({ repos, getReady: { state: "waiting", since: SINCE } }).getReady?.state).toBe("waiting");
 });

 it("is optional, and a state this build does not know, or a malformed field, reads without failing the read (an unknown state says nothing)", () => {
  expect(EnvironmentViewReaderSchema.parse({ repos }).getReady).toBeUndefined();
  // A state this build does not know reads as "unknown": present, and every reader says nothing for it.
  expect(EnvironmentViewReaderSchema.parse({ repos, getReady: { state: "paused", since: SINCE } }).getReady?.state).toBe("unknown");
  expect(EnvironmentViewReaderSchema.parse({ repos, getReady: "waiting" }).getReady).toBeUndefined();
  expect(EnvironmentViewReaderSchema.parse({ repos, getReady: null }).getReady).toBeUndefined();
  expect(EnvironmentViewReaderSchema.parse({ repos, getReady: { state: "not_started", reason: 5, since: {} } }).getReady).toMatchObject({ state: "not_started", reason: undefined, since: undefined });
  // The rest of the read still passes through.
  expect((EnvironmentViewReaderSchema.parse({ repos, extra: 1 }) as Record<string, unknown>)["extra"]).toBe(1);
 });
});

describe("the words", () => {
 it("waiting, and not started with Code's reason as sent", () => {
  expect(getReadyPendingLine({ state: "waiting" })).toBe("Get ready waiting…");
  expect(getReadyPendingLine({ state: "not_started", reason: "The repository could not be read." })).toBe("Get ready didn't start: The repository could not be read.");
  expect(getReadyPendingLine({ state: "not_started", reason: "too many tries  " })).toBe("Get ready didn't start: too many tries.");
  expect(getReadyPendingLine({ state: "not_started" })).toBe(GET_READY_PENDING_WORDS.notStarted + ".");
  expect(getReadyPendingLine({ state: "not_started", reason: "   " })).toBe(GET_READY_PENDING_WORDS.notStarted + ".");
  expect(getReadyPendingLine(undefined)).toBeUndefined();
  expect(getReadyPendingLine({ state: "unknown", reason: "x" })).toBeUndefined();
 });
});

function mountTab(read: () => ApiResponse, run: () => ApiResponse = () => err(404, "NOT_FOUND", "route not found")) {
 const reads = { environment: 0, run: 0 };
 const f = fakeHost(async request => {
  const path = request.path.split("?")[0]!;
  if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
  if (path === `${BASE}/overview`) return { status: 200, body: projectFixture({}) };
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path === `${BASE}/environment` && request.method === "GET") { reads.environment += 1; return read(); }
  if (path === `${BASE}/environment/session` && request.method === "GET") { reads.run += 1; return run(); }
  return err(404, "NOT_FOUND", "Not found.");
 });
 const query = createQueryClient();
 const element = h(MemoryRouter, { initialEntries: ["/app/projects/payments?tab=environment"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: element }) }), { theme: "light" });
 return { ...f, ...ui, reads, query, close() { ui.unmount(); query.clear(); } };
}

describe("the Environment tab", () => {
 it("says Get ready is waiting, beside the Get ready button", async () => {
  const f = mountTab(() => ({ status: 200, body: { repos, getReady: { state: "waiting", since: SINCE } } }), () => ({ status: 200, body: { status: "none", repos: [] } }));
  const line = await screen.findByTestId("environment-get-ready-pending");
  expect(line.textContent).toBe("Get ready waiting…");
  expect(line.getAttribute("data-state")).toBe("waiting");
  expect(screen.getByTestId("environment-get-ready").textContent).toBe("Get ready");
  f.close();
 });

 it("says Get ready didn't start, with Code's reason", async () => {
  const f = mountTab(() => ({ status: 200, body: { repos, getReady: { state: "not_started", reason: "The repository could not be read.", since: SINCE } } }), () => ({ status: 200, body: { status: "none", repos: [] } }));
  expect((await screen.findByTestId("environment-get-ready-pending")).textContent).toBe("Get ready didn't start: The repository could not be read.");
  expect(screen.getByTestId("environment-get-ready").textContent).toBe("Get ready");
  f.close();
 });

 it("says nothing when Code sends no getReady, an unknown state, or a malformed one", async () => {
  for (const body of [{ repos }, { repos, getReady: { state: "paused" } }, { repos, getReady: 7 }]) {
   const f = mountTab(() => ({ status: 200, body }), () => ({ status: 200, body: { status: "none", repos: [] } }));
   await screen.findByTestId("environment-repo-api");
   expect(screen.queryByTestId("environment-get-ready-pending")).toBeNull();
   f.close();
   cleanup();
  }
 });

 it("does not say it while a run goes", async () => {
  const running = { status: "running", taskId: "t1", sessionId: "s1", repos: [] };
  const f = mountTab(() => ({ status: 200, body: { repos, getReady: { state: "waiting", since: SINCE } } }), () => ({ status: 200, body: running }));
  await screen.findByTestId("environment-repo-api");
  await waitFor(() => { expect(f.reads.run).toBeGreaterThan(0); });
  await new Promise(resolve => setTimeout(resolve, 30));
  expect(screen.queryByTestId("environment-get-ready-pending")).toBeNull();
  f.close();
 });

 it("when Code stops saying waiting, the line goes and the run is read again", async () => {
  let waiting = true;
  const f = mountTab(() => ({ status: 200, body: { repos, ...(waiting ? { getReady: { state: "waiting", since: SINCE } } : {}) } }), () => ({ status: 200, body: { status: "none", repos: [] } }));
  await screen.findByTestId("environment-get-ready-pending");
  const before = f.reads.run;
  waiting = false;
  await f.query.invalidateQueries({ queryKey: ["environment", "payments"], exact: true });
  await waitFor(() => { expect(screen.queryByTestId("environment-get-ready-pending")).toBeNull(); });
  await waitFor(() => { expect(f.reads.run).toBeGreaterThan(before); });
  f.close();
 });
});

describe("the onboarding table", () => {
 function mountTable(environment: ApiResponse, setup: ApiResponse) {
  const f = fakeHost(async request => request.path === "/v1/app/projects/api/environment" ? environment : request.path === "/v1/app/projects/api/setup-status" ? setup : { status: 200, body: {} }), client = createQueryClient();
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client, children: h(MemoryRouter, null, h(BulkProgressTable, { rows: [{ repository: "acme/api", outcome: "created", project: "api" }], busy: false, onRetry: () => undefined, onPickAgain: () => undefined, onSetUp: () => undefined })) }) }));
  return f;
 }
 const none = err(404, "NOT_FOUND", "no");

 it("says Get ready waits for a project the bulk create left to start by itself, and not started with Code's reason", async () => {
  mountTable({ status: 200, body: { repos, getReady: { state: "waiting", since: SINCE } } }, none);
  await waitFor(() => { expect(screen.getByTestId("bulk-setup-state").textContent).toBe("Get ready waiting…"); });
  cleanup();
  mountTable({ status: 200, body: { repos, getReady: { state: "not_started", reason: "The repository could not be read.", since: SINCE } } }, none);
  await waitFor(() => { expect(screen.getByTestId("bulk-setup-state").textContent).toBe("Get ready didn't start: The repository could not be read."); });
 });

 it("without getReady, or when the environment read fails, the cell says what it said before", async () => {
  mountTable({ status: 200, body: { repos } }, none);
  await waitFor(() => { expect(screen.getByTestId("bulk-setup-state").textContent).toBe("Rovara sets this project up by itself"); });
  cleanup();
  mountTable(err(502, "CODE_UNREADABLE", "x"), none);
  await waitFor(() => { expect(screen.getByTestId("bulk-setup-state").textContent).toBe("Rovara sets this project up by itself"); });
 });

 it("a run that is going wins over a stale waiting line", async () => {
  const setup = { status: 200, body: { project: "api", viewer: { companyRole: "owner", projectAdmin: false, canSkip: true }, progress: { done: 2, total: 8, percent: 25, nextRequired: "setupRun" }, repos: { state: "done", count: 1, items: [{ name: "api", fullName: "acme/api", defaultBranch: "main" }] }, setupRun: { state: "running", status: "running", approval: "none", startedAt: "2026-12-16T15:00:00.000Z", elapsedMs: 1000, commandsRun: 0, commandsFound: { setup: 0, tests: 0 } }, evalConfirm: { state: "needs_you", report: "none", blockedBy: "setupRun" }, aiAndSpend: { state: "done", source: "default", companyModelSaved: false, modelBudgetUsd: null }, slackChannel: { state: "optional", channels: [] }, linear: { state: "optional", team: null }, invites: { state: "optional" }, firstTask: { state: "needs_you", hasTask: false, canStart: false } } };
  mountTable({ status: 200, body: { repos, getReady: { state: "waiting", since: SINCE } } }, setup);
  await waitFor(() => { expect(screen.getByTestId("bulk-setup-state").textContent).toBe("Getting ready now"); });
 });
});
