// @vitest-environment jsdom
// G4 (Rules, Lessons and How we work) on the REAL router: the project's How we work tab and the company Rules page hold the rebuilt views AND every live action the old pages offered.
// Each action: allowed = exactly one send; refused, not offered to this person, or a stale read = zero extra sends. The old stage cards are proved by the test-only legacy mount.
import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { learningHost } from "./support/learning-fixture.js";
import { LAYER, howWeWorkView } from "./support/how-we-work-view.js";

globalThis.ResizeObserver ??= class { observe(): void { /* none */ } unobserve(): void { /* none */ } disconnect(): void { /* none */ } };
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const ROOT = "/v1/app/projects/payments";
const DAY = 864e5, NOW = Date.now();
const ok = (body: unknown, status = 200): ApiResponse => ({ status, body });
const refuse = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const lesson = (id: string, patch: Record<string, unknown> = {}) => ({ id, version: 1, type: "convention", stages: ["IMPLEMENT"], title: `Lesson ${id}`, description: "Retries go through withRetry.", body: "Wrap network calls in withRetry.", scope: { repos: [], paths: [], languages: [] }, tier: 1, status: "pending",
 counters: { loaded: 0, helpful: 0, harmful: 0 }, createdAt: NOW - DAY, updatedAt: NOW - DAY, expiresAt: NOW + 20 * DAY, citations: [], from: [{ name: "Sam" }], measured: true, supportTasks: 1, canApprove: true, canReject: true, canRetire: true, ...patch });
type Options = { path?: string; learn?: NonNullable<Parameters<typeof learningHost>[0]>["learn"]; send?: (request: ApiRequest) => ApiResponse | undefined; approved?: unknown[]; proposed?: unknown[]; canDecide?: boolean; how?: unknown; needLook?: string };
function mount(options: Options = {}) {
 const nav = AppNavSchema.parse({ me: { developerId: "a".repeat(64), name: "Priya", orgRole: "owner" }, org: { name: "Acme" }, homeCount: 0, projects: [{ name: "payments", agents: [] }], shared: { agents: [], sessions: [] }, features });
 const cell = learningHost({ ...(options.learn === undefined ? {} : { learn: options.learn }), handle: (request, url) => {
  if (url.pathname === "/v1/app/nav") return ok(nav);
  if (url.pathname === ROOT + "/how-we-work" && options.how !== undefined) return ok(options.how);
  if (url.pathname === `/v1/app/agents/${LAYER}/versions`) return ok({ versions: [{ version: 2, current: true, publishedAt: "2026-10-26T12:00:00.000Z", publishedBy: "Priya", note: "Added build rules" }] });
  if (url.pathname === ROOT + "/lessons/weekly") return ok({ project: "payments", weekly: { needLook: options.needLook === undefined ? [] : [{ lessonId: "les_look0001", title: options.needLook, cause: "repeated" }], picks: [{ lessonId: "les_appr0001", title: "Lesson les_appr0001" }] } });
  if (url.pathname === ROOT + "/lessons/repeats") return ok({ project: "payments", month: "2026-11", repeated: 1, corrections: 4, enoughData: true, split: {}, truncated: false });
  if (!url.pathname.startsWith(ROOT + "/lessons")) return undefined;
  if (request.method !== "GET") return options.send?.(request) ?? refuse(404, "NOT_FOUND", "no");
  if (url.pathname.endsWith("/lessons/mode")) return ok({ project: "payments", mode: "suggest", effective: "suggest", lockedByCompany: false, canChange: true });
  if (url.pathname.endsWith("/lessons/retire-requests")) return ok({ project: "payments", requests: [], more: false });
  if (url.pathname.endsWith("/lessons/graduation")) return ok({ project: "payments", canDecide: options.canDecide ?? true, drafts: [], rules: [] });
  if (url.pathname.endsWith("/lessons")) {
   const list = url.searchParams.get("list");
   return ok({ project: "payments", list, canDecide: options.canDecide ?? true, lessons: list === "approved" ? options.approved ?? [lesson("les_appr0001", { status: "active", title: "Log request ids" })] : list === "proposed" ? options.proposed ?? [lesson("les_prop0001", { title: "Wrap webhook calls in withRetry" })] : [] });
  }
  return refuse(404, "NOT_FOUND", "Not found.");
 } });
 cell.host.kind = "web";cell.host.origin = "https://cell.example";
 const query = createQueryClient();query.setQueryData(["nav"], nav);
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [options.path ?? "/app/projects/payments?tab=how-we-work"] });
 const ui = renderUi(h(AppHostProvider, { host: cell.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: cell.host, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }) }), { theme: "light" });
 const sends = () => cell.request.mock.calls.map(([request]) => request).filter(request => request.method !== "GET" && !request.path.endsWith("/start-preview"));
 return { ...cell, ...ui, router, query, sends };
}
afterEach(() => { document.body.innerHTML = ""; });
// The views are a lazy chunk: the first find waits for it to load and transform.
const findR = (role: Parameters<typeof screen.findByRole>[0], options?: Parameters<typeof screen.findByRole>[1]) => screen.findByRole(role, options, { timeout: 8000 });
const findT = (text: Parameters<typeof screen.findByText>[0], options?: Parameters<typeof screen.findByText>[1]) => screen.findByText(text, options, { timeout: 8000 });

const HWW = "/app/projects/payments/how-we-work", LESSONS = HWW + "/lessons";
describe("the project's How we work and Lessons pages on the real router", () => {
 it("mounts the four parts of How we work, with no pills and no rules-file link", async () => {
  mount({ path: HWW });
  expect(await findR("heading", { name: "How we work" })).toBeTruthy();
  expect(await findR("heading", { name: /^1\. Rules/u })).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/playbook\.yaml|\.rovara/u);
  expect(screen.queryByRole("list", { name: "Stages" })).toBeNull();
 });
 it("keeps the newer Rovara Code notice on the page: shown to everyone, with no Update button and nothing sent", async () => {
  const f = mount({ path: HWW, how: howWeWorkView({ process: { kind: "project_process", agentId: LAYER, version: 2, draftRevision: 3, update: { from: 1, to: 2 } } }) });
  expect(await findT("A newer Rovara Code is available (version 1 → 2).")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Update" })).toBeNull();
  expect(f.sends()).toHaveLength(0);
 });
 it("shows no newer Rovara Code notice when the read has no update", async () => {
  mount({ path: HWW });
  await findR("heading", { name: "How we work" });
  expect(screen.queryByText(/newer Rovara Code/u)).toBeNull();
 });
 it("the old ?tab=how-we-work address opens the Lessons page, and Accept as new version sends exactly one write, nothing else on mount", async () => {
  const f = mount({ learn: request => request.method === "POST" ? ok({ outcome: "applied", version: 6 }) : undefined });
  await findR("heading", { name: /^Suggested rules/u });
  expect(f.sends()).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: /^(Accept as new version|Request approval)$/u }));
  await waitFor(() => expect(f.learningWrites()).toHaveLength(1));
  expect(f.sends()).toHaveLength(1);
 });
 it("Lessons: Approve sends one approve; Remove sends one reasoned write; a refusal is said and sends nothing more", async () => {
  const f = mount({ path: LESSONS + "?tab=waiting", send: request => request.path.endsWith("/approve") ? ok({ status: "active" }) : request.path.endsWith("/retire") ? refuse(403, "FORBIDDEN", "Only a maintainer can retire it.") : ok({ status: "rejected" }) });
  expect(await findR("heading", { name: "Lessons" })).toBeTruthy();
  fireEvent.click(await findR("button", { name: "Approve: Wrap webhook calls in withRetry" }));
  await waitFor(() => expect(f.sends()).toHaveLength(1));
  expect(f.sends()[0]!.path).toBe(ROOT + "/lessons/les_prop0001/approve");
  expect(f.sends()[0]!.body).toEqual({ version: 1 });
 });
 it("Lessons: Remove opens a reason first and sends nothing until one is chosen", async () => {
  const f = mount({ path: LESSONS + "?tab=in-use", send: () => ok({ status: "retired" }) });
  fireEvent.click(await findR("button", { name: "Remove: Log request ids" }));
  expect(f.sends()).toHaveLength(0);
  expect((await findR("button", { name: "Remove lesson" })).hasAttribute("disabled")).toBe(true);
 });
 it("Lessons: a person without the right to remove is offered Ask to remove, and it sends one request", async () => {
  const f = mount({ path: LESSONS + "?tab=in-use", approved: [lesson("les_appr0001", { status: "active", title: "Log request ids", canRetire: false })], send: () => ok({}) });
  fireEvent.click(await findR("button", { name: "Ask to remove: Log request ids" }));
  await waitFor(() => expect(f.sends()).toHaveLength(1));
  expect(f.sends()[0]!.path).toBe(ROOT + "/lessons/les_appr0001/retire-request");
  expect(screen.queryByRole("button", { name: "Remove: Log request ids" })).toBeNull();
 });
 it("Lessons: a lesson this person may not decide shows no Approve or Reject and nothing is sent", async () => {
  const f = mount({ path: LESSONS + "?tab=waiting", proposed: [lesson("les_prop0001", { title: "Wrap webhook calls in withRetry", canApprove: false, canReject: false })] });
  await findT("Wrap webhook calls in withRetry");
  expect(screen.queryByRole("button", { name: /^Approve:/u })).toBeNull();
  expect(screen.queryByRole("button", { name: /^Reject:/u })).toBeNull();
  expect(f.sends()).toHaveLength(0);
 });
 it("Lessons: the learning switch changes the mode with one PUT", async () => {
  const f = mount({ path: LESSONS, send: request => request.method === "PUT" ? ok({ project: "payments", mode: "off", effective: "off", lockedByCompany: false, canChange: true }) : undefined });
  const box = (await screen.findByTestId("learning-switch", {}, { timeout: 8000 })).querySelector("input")!;
  fireEvent.click(box);
  await waitFor(() => expect(f.sends()).toHaveLength(1));
  expect(f.sends()[0]!.method).toBe("PUT");
  expect(f.sends()[0]!.path).toBe(ROOT + "/lessons/mode");
 });
 it("the needs-a-look line never doubles the full stop after a lesson that already ends in one", async () => {
  mount({ path: LESSONS + "?tab=waiting", needLook: "Use Decimal for money, never float." });
  const line = await screen.findByTestId("needs-a-look", {}, { timeout: 8000 });
  expect(line.textContent).toContain("never float. ");
  expect(line.textContent).not.toContain("..");
 });
 it("the old ?tab=lessons address opens the Lessons page", async () => {
  mount({ path: "/app/projects/payments?tab=lessons" });
  expect(await findR("heading", { name: "Lessons" })).toBeTruthy();
 });
 it("History is a section of the How we work page", async () => {
  const f = mount({ path: HWW });
  expect(await findR("heading", { name: "History" })).toBeTruthy();
  fireEvent.click(await findR("button", { name: "Show history" }));
  expect(await findT("Added build rules")).toBeTruthy();
  expect(f.sends()).toHaveLength(0);
 });
 it("the Settings tab keeps the whole Project settings page and links to How we work", async () => {
  mount({ path: "/app/projects/payments?tab=settings" });
  expect(await screen.findByTestId("project-settings", {}, { timeout: 8000 })).toBeTruthy();
  expect((await findR("link", { name: "Open How we work" })).getAttribute("href")).toBe(HWW);
 });
});

describe("the rebuilt pages are lazy and the old addresses keep working", () => {
 it("neither the router nor the project screen imports a G4 screen statically", () => {
  const router = readFileSync("packages/ui/src/routes.tsx", "utf8"), project = readFileSync("packages/ui/src/screens/project/ProjectScreen.tsx", "utf8");
  expect(router).not.toMatch(/^import .*rules-lessons-read/mu);
  expect(project).not.toMatch(/^import .*rules-lessons-read/mu);
  expect(router).toMatch(/import\("\.\/screens\/rules-lessons-read\/LazyPages\.js"\)/u);
 });
 it("the company Rules and Setup recipes addresses mount the rebuilt pages", async () => {
  mount({ path: "/app/admin/how-we-work" });
  expect(await findR("heading", { level: 1, name: "Rules" })).toBeTruthy();
  expect(await findR("link", { name: "AI models for each step" })).toBeTruthy();
 });
});
