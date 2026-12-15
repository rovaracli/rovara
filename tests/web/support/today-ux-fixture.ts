// The Today page of the 12-13 design (C1 to C3): task rows, the inbox updates Code keeps about them, the hidden list, and a server that answers them, so the tests of Today, its snooze and dismiss, and the one badge share one world.
import { vi } from "vitest";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, createMemoryRouter, RouterProvider } from "react-router";
import type { AppNav } from "@agentx/contracts/web";
import { TodayScreen } from "../../../packages/ui/src/screens/today/TodayScreen.js";
import { appRoutes } from "../../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../../packages/ui/src/host.js";
import { createQueryClient } from "../../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../../packages/ui/src/theme.js";
import { fakeHost } from "./fake-host.js";
import { meFixture, navFixture } from "./fixtures.js";
import { h } from "./h.js";
import { renderUi } from "./render.js";
import { NOW, rowFixture, viewFixture } from "./today-fixture.js";

export { NOW };
export const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
export const sessionOf = (id: string) => "ses_" + id.padEnd(20, "0").slice(0, 20);
/** A task id of exactly 20 characters, so its Cloud session id is `ses_` + the id. */
export const taskId = (prefix: string, n: number) => (prefix + String(n).padStart(3, "0")).padEnd(20, "a").slice(0, 20);

type ViewOverrides = Parameters<typeof viewFixture>[1];
export const needsRow = (id: string, title: string, minutes = 10, view: ViewOverrides = {}) => rowFixture(id, viewFixture(id, { status: "needs_you", stage: "plan", title, headline: "Approve the plan · 3 files", move: { who: "you" }, action: { id: "review_plan", label: "Review plan", allowed: true }, wait: { code: "PLAN_APPROVAL" }, updatedAt: minutesAgo(minutes), ...view }));
export const stoppedRow = (id: string, title: string, minutes = 60, view: ViewOverrides = {}) => rowFixture(id, viewFixture(id, { status: "stopped", stage: "pull_request", title, headline: "The pull request has a merge conflict with main.", move: { who: "you" }, action: { id: "resolve", label: "Resolve", allowed: true }, updatedAt: minutesAgo(minutes), ...view }));
export const waitingRow = (id: string, title: string, minutes = 20, view: ViewOverrides = {}) => rowFixture(id, viewFixture(id, { status: "waiting", stage: "plan", title, headline: "Waiting on Dana to approve the plan.", move: { who: "person", person: { id: "p2", name: "Dana" } }, wait: { code: "PLAN_APPROVAL", who: { id: "p2", name: "Dana" } }, updatedAt: minutesAgo(minutes), ...view }));
export const workingRow = (id: string, title: string, minutes = 5) => rowFixture(id, viewFixture(id, { status: "working", stage: "build", title, updatedAt: minutesAgo(minutes) }));
export const doneRow = (id: string, title: string, minutes = 300) => rowFixture(id, viewFixture(id, { status: "done", outcome: "merged", stage: "done", title, headline: "Merged pull request #12.", updatedAt: minutesAgo(minutes) }));

export type Allowed = { dismiss: boolean; snooze: boolean };
/** What Code allows per row (Code's `hideOptionsOf`): a limit stop neither, a row that waits on a decision Snooze only, everything else both. */
export const allowedFor = (kind: string): Allowed => (kind === "paused" ? { dismiss: false, snooze: false } : kind === "needs_you" ? { dismiss: false, snooze: true } : { dismiss: true, snooze: true });
export interface Update { id: string; kind: string; title: string; status: string; at: string; read: boolean; open: string; allowed?: Allowed }
/** The update Code keeps about a task: the id is `<session>.<kind>.<atMs>`, exactly as Code gives it. */
export const update = (task: string, kind: string, title: string, minutes = 10, options: { read?: boolean; allowed?: Allowed | null } = {}): Update => {
 const atMs = NOW - minutes * 60_000, allowed = options.allowed === undefined ? allowedFor(kind) : options.allowed;
 return { id: `${sessionOf(task)}.${kind}.${String(atMs)}`, kind, title, status: "Waiting for you.", at: new Date(atMs).toISOString(), read: options.read ?? false, open: `/s/${sessionOf(task)}`, ...(allowed === null ? {} : { allowed }) };
};
export interface Hidden { id: string; mode: "dismiss" | "snooze"; until?: string }

export const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
export const adminNav = (projects: string[] = []): AppNav => navFixture({ me: { developerId: "a".repeat(64), name: "Ada", orgRole: "admin" }, projects: projects.map(name => ({ name, agents: [] })), features });
export const memberNav = (projects: string[] = ["payments"]): AppNav => navFixture({ projects: projects.map(name => ({ name, agents: [] })), features, homeCount: 0 });
export const NOTICE = (project: string, kind: "setup_broken" | "upkeep_paused" = "setup_broken") => ({ id: `${kind}.1763380800000.${project}`, kind, project, status: kind === "setup_broken" ? "Setup needs repair. Fix setup on the setup page." : "Nightly upkeep is paused: this month's upkeep limit is used up.", at: "2026-11-17T11:00:00.000Z" });
export const checklist = (project: string, extra: Record<string, unknown> = {}) => ({
 project,
 viewer: { companyRole: "owner", projectAdmin: false, canSkip: true },
 progress: { done: 2, total: 8, percent: 25, nextRequired: "setupRun" },
 repos: { state: "done", count: 1, items: [{ name: project, fullName: "acme/" + project, defaultBranch: "main" }] },
 setupRun: { state: "failed", status: "failed", approval: "none", startedAt: "2026-11-17T10:00:00.000Z", elapsedMs: 300000, costCents: 31, commandsRun: 4, commandsFound: { setup: 1, tests: 1 }, testOutcome: "failed", failure: "A test command failed.", failedCommand: { n: 2, command: "npm test", exitCode: 1, timedOut: false, lastLines: ["FAIL src/app.test.ts", "expected 2"] } },
 evalConfirm: { state: "needs_you", report: "none", blockedBy: "setupRun" },
 aiAndSpend: { state: "done", source: "default", companyModelSaved: false, modelBudgetUsd: null },
 slackChannel: { state: "optional", channels: [] }, linear: { state: "optional", team: null }, invites: { state: "optional" },
 firstTask: { state: "needs_you", hasTask: false, canStart: false },
 ...extra,
});
export const ERROR = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });

export interface Options {
 rows?: unknown[];
 /** Code's inbox list (updates). `"off"`: this install has no inbox (404). */
 inbox?: Update[] | "off";
 /** Code's inbox page size: the list is cut into pages of this many, newest first, each with `nextCursor` (`c<offset>`) while more follow. Absent: one page of everything. */
 inboxPageSize?: number;
 hidden?: Hidden[];
 /** `"off"`: Code has no hiding (501). */
 hiddenList?: "off";
 nav?: AppNav;
 notices?: unknown[];
 projects?: string[];
 hide?: (request: ApiRequest, hidden: Hidden[]) => ApiResponse | Promise<ApiResponse>;
 unhide?: (request: ApiRequest, hidden: Hidden[]) => ApiResponse | Promise<ApiResponse>;
 /** The whole app (sidebar, shell) instead of the page alone. */
 shell?: boolean;
 setup?: (project: string) => unknown;
 storage?: Record<string, string>;
}
export function mountToday(options: Options = {}) {
 const hidden = [...(options.hidden ?? [])], updates = (options.inbox === "off" ? [] : options.inbox ?? []).map(item => ({ ...item })), nav = options.nav ?? memberNav(), rows = options.rows ?? [];
 const activeAt = (entry: Hidden) => entry.mode === "dismiss" || entry.until === undefined || Date.parse(entry.until) > Date.now();
 const f = fakeHost(async (r): Promise<ApiResponse> => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path === "/v1/app/nav") return { status: 200, body: nav };
  if (r.path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
  if (r.path.split("?")[0] === "/v1/app/sessions") return { status: 200, body: { tasks: rows } };
  if (r.path === "/v1/app/inbox/project-notices") return { status: 200, body: { items: options.notices ?? [] } };
  if (r.path === "/v1/app/inbox/read") { const ids = (r.body as { ids: string[] }).ids;for (const item of updates) if (ids.includes(item.id)) item.read = true;return { status: 200, body: { marked: ids.length } }; }
  if (r.path === "/v1/app/inbox/hide") return (options.hide ?? ((request, list) => { const body = request.body as { ids: string[]; mode: "dismiss" | "snooze"; until?: string };list.push({ id: body.ids[0]!, mode: body.mode, ...(body.until === undefined ? {} : { until: body.until }) });return { status: 200, body: { hidden: [{ id: body.ids[0], mode: body.mode, ...(body.until === undefined ? {} : { until: body.until }) }] } }; }))(r, hidden);
  if (r.path === "/v1/app/inbox/unhide") return (options.unhide ?? ((request, list) => { const ids = (request.body as { ids: string[] }).ids;for (const id of ids) { const at = list.findIndex(entry => entry.id === id);if (at >= 0) list.splice(at, 1); }return { status: 200, body: { restored: ids } }; }))(r, hidden);
  if (r.path === "/v1/app/inbox?view=hidden") return options.hiddenList === "off" ? ERROR(501, "NOT_ON_CODE_YET", "Not here yet.") : { status: 200, body: { items: hidden.map(entry => ({ ...(updates.find(item => item.id === entry.id) ?? update("zzz", "done", "Gone", 1)), id: entry.id, hidden: { mode: entry.mode, ...(entry.until === undefined ? {} : { until: entry.until }), since: new Date().toISOString() } })) } };
  if (r.path.startsWith("/v1/app/inbox")) {
   if (options.inbox === "off") return ERROR(404, "REQUEST_FAILED", "Not found.");
   // Code's list leaves out what the person hid, except a limit stop (it keeps blocking).
   const shown = updates.filter(item => item.kind === "paused" || !hidden.some(entry => entry.id === item.id && activeAt(entry)));
   if (options.inboxPageSize !== undefined) {
    const query = new URLSearchParams(r.path.split("?")[1] ?? ""), cursor = query.get("cursor"), from = cursor === null ? 0 : Number(cursor.slice(1)), to = from + options.inboxPageSize;
    return { status: 200, body: { items: shown.slice(from, to), ...(to < shown.length ? { nextCursor: "c" + String(to) } : {}), ...(from === 0 ? { unread: shown.filter(item => !item.read).length } : {}) } };
   }
   return { status: 200, body: { items: shown, unread: shown.filter(item => !item.read).length } };
  }
  const setupMatch = /^\/v1\/app\/projects\/([^/]+)\/setup-status$/u.exec(r.path);
  if (setupMatch !== null) return { status: 200, body: options.setup?.(decodeURIComponent(setupMatch[1]!)) ?? checklist(decodeURIComponent(setupMatch[1]!)) };
  return ERROR(404, "NOT_FOUND", "Not found.");
 });
 for (const [key, value] of Object.entries(options.storage ?? {})) f.storage.set(key, value);
 const query = createQueryClient();query.setQueryData(["nav"], nav);
 const router = options.shell === true ? createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app"] }) : undefined;
 const tree = router !== undefined
  ? h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) })
  : h(MemoryRouter, { initialEntries: ["/app"], children: h(Routes, {}, h(Route, { path: "/app", element: h(TodayScreen, {}) }), h(Route, { path: "*", element: h("p", {}, "elsewhere") })) });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: tree }) }));
 const calls = (path: string) => f.request.mock.calls.map(([request]) => request).filter(request => request.path === path || request.path.startsWith(path));
 return { ...f, ...view, query, router, hidden, updates, calls, writes: () => f.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST"), close: () => { view.unmount();router?.dispose();query.clear(); } };
}
/** Every row Today draws, of any section. */
export const drawnRows = () => document.querySelectorAll("[data-testid='today-row'], [data-testid='waiting-row'], [data-testid='home-finish-setup'], [data-testid='project-notice-row']").length;
export const fakeTime = () => vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
export const phone = (on: boolean) => {
 const original = window.matchMedia.bind(window);
 window.matchMedia = ((media: string) => ({ media, matches: on && media === "(max-width: 767px)", addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, onchange: null, dispatchEvent: () => false }));
 return () => { window.matchMedia = original; };
};
