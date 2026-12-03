// @vitest-environment jsdom
// The Lessons switch on the company's Lessons card (Connect company AI > Lessons): owners and admins turn lessons on or off; a member sees no switch.
// The write is the company-settings write (version just read, whole document back) so the company's decision rules apply: turning lessons ON
// is a loosening, answered 202 while a second person is required (the card says it was sent for approval and shows the waiting change); OFF is immediate.
import { describe, expect, it } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
import { appRoutes } from "./support/legacy-admin-routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { readLearningAi, type LearningAiRead } from "../../packages/ui/src/api/admin-learning-ai.js";
import { readCompanySettings } from "../../packages/ui/src/api/admin-company.js";
import { ProjectScopeContext } from "../../packages/ui/src/screens/admin/admin-context.js";
import { LessonsSwitch, LESSONS_SWITCH_WORDS } from "../../packages/ui/src/screens/admin/learning-ai/LessonsSwitch.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const ME = "a".repeat(64);
const ORG = "org_aaaaaaaaaaaaaaaaaaaa";
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const reasons = [{ reason: "lessons_off", message: "Lessons are switched off for this company, so no learning call is made." }, { reason: "no_provider", message: "Learning is paused because the company's selected AI source cannot serve learning calls yet." }, { reason: "no_budget", message: "The company's monthly budget has no room for learning calls, so lessons are paused." }];
const learningView = (over: Record<string, unknown> = {}) => ({
 revision: 3, canChange: true, accounts: { anthropic: { connected: true, updatedAt: Date.UTC(2026, 10, 15) }, openai: { connected: false }, gemini: { connected: false } }, removed: [],
 learningCap: { monthlyUsdMicros: 20_000_000, companyMonthlyUsdMicros: 500_000_000 }, lessonsOn: false, lessonsPending: false, pausedNow: ["lessons_off"], pauseReasons: reasons, ...over,
});
const settingsBody = (gates: Record<string, boolean>, version = 4, pending?: unknown) => ({
 companyId: ORG, version, modelGateway: { ready: true }, ...(pending === undefined ? {} : { pending }),
 settings: { featureGates: gates, websiteCeiling: { mode: "any" }, instructions: [], evalBudgetUsdMicros: null, start: { allow: true, maxEstimateUsdMicros: null }, decisions: [{ what: "setting.loosen", secondPerson: true }], locks: {}, budgets: { companyMonthlyUsdMicros: 500_000_000, memberMonthlyUsdMicros: null, projectMonthlyUsdMicros: null, taskUsdMicros: null, learningMonthlyUsdMicros: 20_000_000 } },
});

/** A fake Cloud: the learning-ai read follows the stored gate, the settings write applies at once or (`needsSecondPerson`) leaves a waiting change. */
function cloud(options: { gates?: Record<string, boolean>; needsSecondPerson?: boolean; refuse?: ApiResponse } = {}) {
 let gates = options.gates ?? {}, version = 4, waiting: Record<string, boolean> | undefined;
 const writes: ApiRequest[] = [];
 const respond = (r: ApiRequest): ApiResponse => {
  if (r.path === "/v1/app/org/settings" && r.method === "GET") return { status: 200, body: settingsBody(gates, version) };
  if (r.path === "/v1/app/org/settings" && r.method === "PUT") {
   writes.push(r);
   if (options.refuse !== undefined) return options.refuse;
   const next = ((r.body as { settings: { featureGates: Record<string, boolean> } }).settings).featureGates;
   const loosening = next["lessons"] === true && gates["lessons"] !== true;
   if (loosening && options.needsSecondPerson === true) { waiting = next; return { status: 202, body: { companyId: ORG, version, pending: { changeId: "chg_" + "a".repeat(20), settings: settingsBody(next).settings, baseVersion: version, proposedBy: ME, proposedAt: "2026-12-03T10:00:00.000Z", expiresAt: "2026-12-10T10:00:00.000Z" } } }; }
   gates = next; version += 1;
   return { status: 200, body: settingsBody(gates, version) };
  }
  if (r.path === "/v1/app/org/learning-ai" && r.method === "GET") return { status: 200, body: learningView({ lessonsOn: gates["lessons"] === true, lessonsPending: waiting !== undefined, pausedNow: gates["lessons"] === true ? [] : ["lessons_off"] }) };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "no" } } };
 };
 return { respond, writes, gates: () => gates };
}

function mountCard(role: "owner" | "admin" | "member", respond: (r: ApiRequest) => ApiResponse, view: LearningAiRead) {
 const f = fakeHost(async r => respond(r)), query = createQueryClient();
 let reloads = 0;
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, null, h(ProjectScopeContext.Provider, { value: { orgId: ORG, company: "Acme", developerId: ME, role, checking: false }, children: h(LessonsSwitch, { settings: view, reload: () => { reloads += 1; } }) })) }) }));
 return { ...f, ...ui, reloads: () => reloads, close: () => { ui.unmount(); query.clear(); } };
}

describe("the Lessons switch (card states)", () => {
 it("a member sees no switch, only the state and who can change it", () => {
  const c = cloud(), m = mountCard("member", c.respond, readLearningAi(learningView()));
  try {
   expect(screen.queryByRole("switch")).toBeNull();
   expect(screen.getByTestId("lessons-switch-read-only").textContent).toBe(`${LESSONS_SWITCH_WORDS.off} ${LESSONS_SWITCH_WORDS.readOnly}`);
   expect(m.request).not.toHaveBeenCalled();
  } finally { m.close(); }
 });
 it("draws nothing when Cloud keeps no company settings (the read says nothing about lessons)", () => {
  const c = cloud(), m = mountCard("owner", c.respond, readLearningAi({ ...learningView(), lessonsOn: null }));
  try { expect(screen.queryByTestId("lessons-switch")).toBeNull(); } finally { m.close(); }
 });
 for (const role of ["owner", "admin"] as const) {
  it(`${role}: shows the label, the words and the learning budget, and turning it on writes featureGates.lessons with the version just read`, async () => {
   const c = cloud({ gates: { beta: true } }), m = mountCard(role, c.respond, readLearningAi(learningView()));
   try {
    const sw = screen.getByRole("switch", { name: "Lessons" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText("Rovara learns from finished tasks and suggests team lessons. Uses your learning budget ($20.00 a month).")).toBeTruthy();
    fireEvent.click(sw);
    await waitFor(() => { expect(c.writes).toHaveLength(1); });
    // The write carries the version read now and the whole document: the other gate is kept.
    expect(c.writes[0]!.body).toMatchObject({ expectedVersion: 4, settings: { featureGates: { beta: true, lessons: true }, decisions: [{ what: "setting.loosen", secondPerson: true }] } });
    expect(c.gates()).toEqual({ beta: true, lessons: true });
    expect((await screen.findByTestId("lessons-switch-saved")).textContent).toBe(LESSONS_SWITCH_WORDS.on);
    expect(m.reloads()).toBe(1);
   } finally { m.close(); }
  });
 }
 it("turning it off writes lessons: false at once", async () => {
  const c = cloud({ gates: { lessons: true } }), m = mountCard("owner", c.respond, readLearningAi(learningView({ lessonsOn: true, pausedNow: [] })));
  try {
   const sw = screen.getByRole("switch", { name: "Lessons" });
   expect(sw.getAttribute("aria-checked")).toBe("true");
   fireEvent.click(sw);
   await waitFor(() => { expect(c.writes).toHaveLength(1); });
   expect(c.writes[0]!.body).toMatchObject({ settings: { featureGates: { lessons: false } } });
   expect((await screen.findByTestId("lessons-switch-saved")).textContent).toBe(LESSONS_SWITCH_WORDS.off);
  } finally { m.close(); }
 });
 it("when the company's rules ask a second person, the change is sent for approval (202), never applied, and the card says so", async () => {
  const c = cloud({ needsSecondPerson: true }), m = mountCard("owner", c.respond, readLearningAi(learningView()));
  try {
   fireEvent.click(screen.getByRole("switch", { name: "Lessons" }));
   expect((await screen.findByTestId("lessons-switch-saved")).textContent).toBe(LESSONS_SWITCH_WORDS.proposed);
   expect(c.gates()).toEqual({});
   expect(m.reloads()).toBe(1);
  } finally { m.close(); }
 });
 it("while a change that turns lessons on waits, the switch stays off and disabled, and points at the approval in Company settings", () => {
  const c = cloud(), m = mountCard("admin", c.respond, readLearningAi(learningView({ lessonsPending: true })));
  try {
   const sw = screen.getByRole("switch", { name: "Lessons" });
   expect(sw.getAttribute("aria-checked")).toBe("false");
   expect(sw.hasAttribute("disabled")).toBe(true);
   expect(screen.getByTestId("lessons-switch-waiting").textContent).toContain(LESSONS_SWITCH_WORDS.waiting);
   expect(screen.getByRole("link", { name: "Open Company settings" }).getAttribute("href")).toBe("/app/admin/settings#pending-change");
  } finally { m.close(); }
 });
 it("shows the server's own refusal and reloads, when the rules or a stale version refuse the change", async () => {
  const c = cloud({ refuse: { status: 409, body: { error: { code: "CONFLICT", message: "Another settings change is waiting for approval. Approve or withdraw it first." } } } }), m = mountCard("owner", c.respond, readLearningAi(learningView()));
  try {
   fireEvent.click(screen.getByRole("switch", { name: "Lessons" }));
   expect((await screen.findByTestId("lessons-switch-error")).textContent).toBe("Another settings change is waiting for approval. Approve or withdraw it first.");
   expect(m.reloads()).toBe(1);
  } finally { m.close(); }
 });
 it("reads the pending change's lessons gate for the Company settings page", () => {
  const read = readCompanySettings(settingsBody({}, 4, { changeId: "chg_" + "a".repeat(20), proposedBy: ME, proposedAt: "x", expiresAt: "y", settings: settingsBody({ lessons: true }).settings }));
  expect(read.pending).toMatchObject({ lessonsOn: true });
  expect(readCompanySettings(settingsBody({}, 4, { changeId: "chg_" + "a".repeat(20), proposedBy: ME, proposedAt: "x", expiresAt: "y", settings: settingsBody({}).settings })).pending?.lessonsOn).toBeUndefined();
 });
});

describe("the Lessons card on the Connect company AI screen", () => {
 it("shows the switch beside the pause reasons; turning it on changes the card to no pause for lessons", async () => {
  const c = cloud(), nav = AppNavSchema.parse({ me: { developerId: ME, name: "Priya", orgRole: "owner" }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
  const identity = AppMeResponseSchema.parse({ developer: { id: ME, name: "Priya", orgRole: "owner" }, org: { orgId: ORG, name: "Acme", plan: "team" }, identities: [] });
  const f = fakeHost(async r => (r.path === "/v1/app/nav" ? { status: 200, body: nav } : r.path === "/v1/app/me" ? { status: 200, body: identity } : c.respond(r)));
  const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/admin/learning-ai"] });
  const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
  try {
   expect((await screen.findByTestId("paused-now")).textContent).toMatch(/switched off for this company/u);
   fireEvent.click(await screen.findByRole("switch", { name: "Lessons" }));
   await waitFor(() => { expect(c.gates()).toEqual({ lessons: true }); });
   await waitFor(() => { expect(screen.queryByTestId("paused-now")).toBeNull(); });
   expect(screen.getByRole("switch", { name: "Lessons" }).getAttribute("aria-checked")).toBe("true");
  } finally { view.unmount(); router.dispose(); query.clear(); }
 });
});
