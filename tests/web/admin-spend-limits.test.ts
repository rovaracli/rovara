// @vitest-environment jsdom
// Lead 3 B1: the Spending limits admin page. Defaults read-only (changed in Company settings), a project table and a person table (add, edit, remove), no
// step-up (owner DEC 254zzz73), the per-task default shown with a link to the project pages, a member never sees it.
import { beforeEach, describe, expect, it } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { SPEND_LIMIT_TABLES, limitPath, parseUsd, readPeopleNames, readSpendLimits } from "../../packages/ui/src/api/admin-spend-limits.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const me = "a".repeat(64);
const PERSON = "1".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const seeded = new Map<string, string>();
beforeEach(() => { seeded.clear(); taskLimitAnswer = undefined; });
/** What Cloud answers for the company's default task limit (owner decisions 2026-12-06); a test that is not about it gets this one. */
const taskLimit = (over: Record<string, unknown> = {}) => ({ companyId: "org_aaaaaaaaaaaaaaaaaaaa", version: 4, canChange: true, defaultUsd: null, ceilingUsd: 10, bootstrapUsd: 10, keepGoingStepUsd: 5, hardCapUsd: null, ...over });
const TASK_LIMIT = "/v1/app/org/task-limit";
let taskLimitAnswer: ((r: ApiRequest) => ApiResponse) | undefined;
function mount(path: string, respondRest: (r: ApiRequest) => ApiResponse | Promise<ApiResponse>) {
 const respond = (r: ApiRequest) => (r.path === TASK_LIMIT ? (taskLimitAnswer ?? (() => ({ status: 200, body: taskLimit() })))(r) : respondRest(r));
 const nav = AppNavSchema.parse({ me: { developerId: me, name: "Priya", orgRole: "owner" }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
 const identity = AppMeResponseSchema.parse({ developer: { id: me, name: "Priya", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
 const f = fakeHost(async r => (r.path === "/v1/app/nav" ? { status: 200, body: nav } : r.path === "/v1/app/me" ? { status: 200, body: identity } : respond(r)));
 const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
 for (const [key, value] of seeded) f.storage.set(key, value);
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [path] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...f, ...view, close: () => { view.unmount(); router.dispose(); query.clear(); } };
}
const body = (over: Record<string, unknown> = {}) => ({
 companyId: "org_aaaaaaaaaaaaaaaaaaaa", canChange: true, settingsVersion: 3,
 defaults: { companyMonthlyUsd: 500, memberMonthlyUsd: 50, projectMonthlyUsd: 100, taskUsd: 2, upkeepMonthlyUsd: 25, answersMonthlyUsd: 20 },
 upkeep: [], answers: [],
 projects: [{ id: "web", monthlyUsd: 40, version: 2, updatedAt: "2026-11-17T12:00:00.000Z", updatedBy: me }], people: [{ id: PERSON, monthlyUsd: 10, version: 1, updatedAt: "2026-11-17T12:00:00.000Z", updatedBy: me }],
 partial: false, max: { projects: 200, people: 200, upkeep: 200, answers: 1 }, ...over,
});

describe("Spending limits page", () => {

 it("reads only the shape it expects, and parses a typed amount strictly", () => {
  expect(readSpendLimits(body()).lists["projects"]).toEqual([{ id: "web", monthlyUsd: 40, version: 2 }]);
  for (const bad of [null, [], { ...body(), defaults: null }, body({ projects: [{ id: "Web", monthlyUsd: 1, version: 1 }] }), body({ people: [{ id: "abc", monthlyUsd: 1, version: 1 }] }), body({ projects: [{ id: "web", monthlyUsd: -1, version: 1 }] }),
   body({ projects: [{ id: "web", monthlyUsd: 1, version: 0 }] }), body({ partial: "no" }), body({ defaults: { companyMonthlyUsd: "5", memberMonthlyUsd: null, projectMonthlyUsd: null, taskUsd: null } }), body({ max: { projects: -1, people: 1 } })]) {
   expect(() => readSpendLimits(bad), JSON.stringify(bad)).toThrow();
  }
  expect(readSpendLimits(body({ defaults: { companyMonthlyUsd: 5, memberMonthlyUsd: null, projectMonthlyUsd: null, taskUsd: null, upkeepMonthlyUsd: 25, answersMonthlyUsd: 20 } })).defaults.memberMonthlyUsd).toBeNull();
  expect(["5", "12.50", "$1,200", " 0 ", "1000000"].map(parseUsd)).toEqual([5, 12.5, 1200, 0, 1_000_000]);
  expect(["", "-1", "1.234", "1e3", "abc", "1000001", "5 dollars", "NaN", "0x10", "1,2,3.456"].map(parseUsd)).toEqual(Array(10).fill(undefined));
 });

 it("says these limits are about the agents' AI spending, not product AI or learning", async () => {
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body() }));
  try {
   await screen.findByTestId("limit-tree");
   expect(document.body.textContent).toMatch(/limit on the agents' AI spending/u);
   expect(document.body.textContent).toMatch(/do not apply to a project's product AI or to lessons' learning/u);
  } finally { f.close(); }
 });
 // PRICING-CLOUD-A-1202: an unset company limit is said as what it does, never as "No limit".
 it("says an unset company monthly limit is not saved yet and AI work waits, not that there is no limit", async () => {
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body({ defaults: { companyMonthlyUsd: null, memberMonthlyUsd: null, projectMonthlyUsd: null, taskUsd: null, upkeepMonthlyUsd: 25, answersMonthlyUsd: 20 } }) }));
  try {
   const tree = await screen.findByTestId("limit-tree");
   expect(screen.getByTestId("limit-company").textContent).toMatch(/Not set yet\. AI work waits until it is\./u);
   expect(screen.getByTestId("limit-person").textContent).toMatch(/None\. The company limit applies\./u);
   expect(tree.textContent).not.toMatch(/No limit/u);
  } finally { f.close(); }
 });
 it("shows the defaults read-only with the per-task default and a link to the project pages, and the two tables", async () => {
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body() }));
  try {
   await screen.findByTestId("limit-tree");
   expect(screen.getByTestId("limit-company").textContent).toMatch(/Company, each month\$500\.00/u);
   expect(within(screen.getByTestId("limit-company")).getByRole("link", { name: "Change on Models" }).getAttribute("href")).toBe("/app/admin/ai-spending#ai-spending");
   expect(screen.getByTestId("limit-person").textContent).toMatch(/\$50\.00/u);
   expect(screen.getByTestId("limit-project").textContent).toMatch(/\$100\.00/u);
   // The gateway's hard stop per task (no task-limit cap read yet): one row, what it means.
   expect(screen.getByTestId("limit-cap").textContent).toMatch(/\$2\.00/u);
   expect(within(screen.getByTestId("spend-projects-table")).getByText("web")).toBeTruthy();
   expect(within(screen.getByTestId("spend-people-table")).getByTitle(PERSON).textContent).toBe(`${"1".repeat(12)}…`);
   // Nothing here changes a default.
   expect(screen.queryByLabelText(/company monthly/iu)).toBeNull();
   // No step-up at all (owner DEC 254zzz73).
   expect(screen.queryByTestId("fresh-sign-in")).toBeNull();
  } finally { f.close(); }
 });

 it("adds a project limit with expectedVersion 0 and the amount in dollars; an invalid name or amount cannot be sent", async () => {
  const sent: ApiRequest[] = [];
  const f = mount("/app/admin/money/limits", r => { if (r.method === "PUT") { sent.push(r); return { status: 200, body: body() }; } return { status: 200, body: body({ projects: [] }) }; });
  try {
   await screen.findByTestId("spend-projects-table");
   const form = within(screen.getByRole("form", { name: "Add a project limit" }));
   const add = form.getByRole<HTMLButtonElement>("button", { name: "Add limit" });
   expect(add.disabled).toBe(true);
   fireEvent.change(form.getByLabelText("Project name"), { target: { value: "Web App" } });
   fireEvent.change(form.getByLabelText(/Monthly limit for this project/u), { target: { value: "12.50" } });
   expect(add.disabled).toBe(true);
   expect(form.getByText("That isn't a valid project name.")).toBeTruthy();
   fireEvent.change(form.getByLabelText("Project name"), { target: { value: "api" } });
   fireEvent.change(form.getByLabelText(/Monthly limit for this project/u), { target: { value: "12.505" } });
   expect(add.disabled).toBe(true);
   fireEvent.change(form.getByLabelText(/Monthly limit for this project/u), { target: { value: "12.50" } });
   expect(add.disabled).toBe(false);
   fireEvent.click(add);
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.path).toBe("/v1/app/org/spend-limits/projects/api");
   expect(sent[0]!.body).toEqual({ expectedVersion: 0, monthlyUsd: 12.5 });
  } finally { f.close(); }
 });

 it("edits a person's limit with the version read, and removes one with null", async () => {
  const sent: ApiRequest[] = [];
  const f = mount("/app/admin/money/limits", r => { if (r.method === "PUT") { sent.push(r); } return { status: 200, body: body() }; });
  try {
   const table = within(await screen.findByTestId("spend-people-table"));
   fireEvent.click(table.getByRole("button", { name: "Edit" }));
   fireEvent.change(table.getByLabelText(/New monthly limit/u), { target: { value: "25" } });
   fireEvent.click(table.getByRole("button", { name: "Save" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.path).toBe(`/v1/app/org/spend-limits/people/${PERSON}`);
   expect(sent[0]!.body).toEqual({ expectedVersion: 1, monthlyUsd: 25 });
   fireEvent.click(within(screen.getByTestId("spend-projects-table")).getByRole("button", { name: "Remove" }));
   await waitFor(() => { expect(sent).toHaveLength(2); });
   expect(sent[1]!.path).toBe("/v1/app/org/spend-limits/projects/web");
   expect(sent[1]!.body).toEqual({ expectedVersion: 2, monthlyUsd: null });
  } finally { f.close(); }
 });

 it("saves a raise like any change (no step-up), and shows the company rule's refusal in its own words, never a sign-in step", async () => {
  const f = mount("/app/admin/money/limits", r => (r.method === "PUT" && (r.body as { monthlyUsd: number | null }).monthlyUsd !== null && (r.body as { monthlyUsd: number }).monthlyUsd > 40
   ? { status: 403, body: { error: { code: "FORBIDDEN", message: "Your company's rules don't allow raising a limit." } } } : { status: 200, body: body() }));
  try {
   const table = within(await screen.findByTestId("spend-projects-table"));
   fireEvent.click(table.getByRole("button", { name: "Edit" }));
   fireEvent.change(table.getByLabelText(/New monthly limit/u), { target: { value: "30" } });
   fireEvent.click(table.getByRole("button", { name: "Save" }));
   expect(await screen.findByText(/Saved the limit for web/u)).toBeTruthy();
   expect(screen.queryByTestId("fresh-sign-in")).toBeNull();
   fireEvent.click(table.getByRole("button", { name: "Edit" }));
   fireEvent.change(table.getByLabelText(/New monthly limit/u), { target: { value: "90" } });
   fireEvent.click(table.getByRole("button", { name: "Save" }));
   expect((await screen.findByRole("alert")).textContent).toBe("Your company's rules don't allow raising a limit.");
   expect(screen.queryByTestId("fresh-sign-in")).toBeNull();
   expect(f.host.signIn).not.toHaveBeenCalled();
  } finally { f.close(); }
 });

 it("says too many when the list is full, shows a server refusal in its fixed words, and says not connected when Cloud has no company data", async () => {
  const full = mount("/app/admin/money/limits", () => ({ status: 200, body: body({ partial: true }) }));
  try { expect((await screen.findByTestId("spend-projects-full")).textContent).toMatch(/too many limits/u); expect(screen.queryByRole("form", { name: "Add a project limit" })).toBeNull(); } finally { full.close(); }
  const refused = mount("/app/admin/money/limits", r => (r.method === "PUT" ? { status: 409, body: { error: { code: "CONFLICT", message: "This limit changed since you opened it. Refresh and try again." } } } : { status: 200, body: body() }));
  try {
   fireEvent.click(within(await screen.findByTestId("spend-projects-table")).getByRole("button", { name: "Remove" }));
   expect((await screen.findByRole("alert")).textContent).toBe("This limit changed since you opened it. Refresh and try again.");
  } finally { refused.close(); }
  const off = mount("/app/admin/money/limits", () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "not connected" } } }));
  try { expect(await screen.findByTestId("not-connected")).toBeTruthy(); } finally { off.close(); }
 });
 it("names people from the Members list when it reads, picks a person by name, and falls back to the ID when it does not", async () => {
  const OTHER = "2".repeat(64);
  const sent: ApiRequest[] = [];
  const members = { members: [{ developerId: PERSON, name: "Maya Chen" }, { developerId: OTHER, name: "Ravi Patel" }, { developerId: "x", name: "Bad row" }, { developerId: "3".repeat(64), name: "  " }] };
  const f = mount("/app/admin/money/limits", r => (r.path === "/v1/app/org/members" ? { status: 200, body: members } : r.method === "PUT" ? (sent.push(r), { status: 200, body: body() }) : { status: 200, body: body() }));
  try {
   const table = within(await screen.findByTestId("spend-people-table"));
   await waitFor(() => { expect(table.getByTitle(PERSON).textContent).toBe("Maya Chen"); });
   const form = within(screen.getByRole("form", { name: "Add a person limit" }));
   // Only people without a limit of their own can be picked.
   const options = [...form.getByLabelText<HTMLSelectElement>("Person").options].map(option => option.textContent);
   expect(options).toEqual(["Choose a person", "Ravi Patel"]);
   fireEvent.change(form.getByLabelText("Person"), { target: { value: OTHER } });
   fireEvent.change(form.getByLabelText(/Monthly limit for this person/u), { target: { value: "5" } });
   fireEvent.click(form.getByRole("button", { name: "Add limit" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.path).toBe(`/v1/app/org/spend-limits/people/${OTHER}`);
   expect(sent[0]!.body).toEqual({ expectedVersion: 0, monthlyUsd: 5 });
  } finally { f.close(); }
  const plain = mount("/app/admin/money/limits", r => (r.path === "/v1/app/org/members" ? { status: 500, body: {} } : { status: 200, body: body() }));
  try {
   const table = within(await screen.findByTestId("spend-people-table"));
   expect(table.getByTitle(PERSON).textContent).toBe(`${"1".repeat(12)}…`);
   expect(within(screen.getByRole("form", { name: "Add a person limit" })).getByLabelText("Person ID")).toBeTruthy();
  } finally { plain.close(); }
  expect(readPeopleNames(members)).toEqual([{ developerId: PERSON, name: "Maya Chen" }, { developerId: OTHER, name: "Ravi Patel" }]);
  expect(() => readPeopleNames({ members: "x" })).toThrow();
 });
 it("draws one table per entry of the page's table of kinds, from the lists and bounds the server names, and refuses an answer missing one", async () => {
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body() }));
  try {
   for (const table of SPEND_LIMIT_TABLES) {
    expect(await screen.findByTestId(`spend-${table.listKey}-table`)).toBeTruthy();
    expect(screen.getByRole("region", { name: table.title })).toBeTruthy();
    expect(screen.getByRole("form", { name: table.add })).toBeTruthy();
    expect(limitPath(table, "x y")).toBe(`/v1/app/org/spend-limits/${table.segment}/x%20y`);
   }
  } finally { f.close(); }
  for (const table of SPEND_LIMIT_TABLES) {
   const withoutList: Record<string, unknown> = { ...body() };
   delete withoutList[table.listKey];
   expect(() => readSpendLimits(withoutList), `no ${table.listKey}`).toThrow();
   expect(() => readSpendLimits(body({ max: { projects: 1, people: 1, [table.listKey]: undefined } })), `no bound for ${table.listKey}`).toThrow();
  }
 });
 it("shows the two lead-4 limits with their defaults and their words: nightly upkeep per project, and the company's answers limit", async () => {
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body() }));
  try {
   await screen.findByTestId("limit-tree");
   expect(screen.getByTestId("limit-upkeep").textContent).toMatch(/\$25\.00/u);
   expect(screen.getByTestId("limit-answers").textContent).toMatch(/\$20\.00/u);
   expect(screen.getByTestId("spend-upkeep-about").textContent).toBe("The most a project's nightly upkeep may spend on AI in a month. $0 stops its upkeep from spending. This can only lower what the project's and the company's limits already allow.");
   expect(screen.getByTestId("spend-answers-about").textContent).toBe("The most answers (Ask about this task, Just answer) may spend in a month, on the company's own AI key. This can only lower what the company's monthly limit allows.");
  } finally { f.close(); }
 });

 it("adds a nightly upkeep limit for a project, and sets the company's answers limit with no id to type (its id is the company's own)", async () => {
  const sent: ApiRequest[] = [];
  const f = mount("/app/admin/money/limits", r => { if (r.method === "PUT") { sent.push(r); } return { status: 200, body: body() }; });
  try {
   await screen.findByTestId("spend-upkeep-table");
   const upkeep = within(screen.getByRole("form", { name: "Add a nightly upkeep limit" }));
   fireEvent.change(upkeep.getByLabelText("Project name"), { target: { value: "api" } });
   fireEvent.change(upkeep.getByLabelText(/Monthly limit for this project/u), { target: { value: "0" } });
   fireEvent.click(upkeep.getByRole("button", { name: "Add limit" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.path).toBe("/v1/app/org/spend-limits/upkeep/api");
   expect(sent[0]!.body).toEqual({ expectedVersion: 0, monthlyUsd: 0 });
   const answers = within(screen.getByRole("form", { name: "Set the answers limit" }));
   expect(answers.queryByLabelText("Company")).toBeNull();
   const add = answers.getByRole<HTMLButtonElement>("button", { name: "Add limit" });
   expect(add.disabled).toBe(true);
   fireEvent.change(answers.getByLabelText(/Monthly limit for this company/u), { target: { value: "15" } });
   fireEvent.click(add);
   await waitFor(() => { expect(sent).toHaveLength(2); });
   expect(sent[1]!.path).toBe("/v1/app/org/spend-limits/answers/org_aaaaaaaaaaaaaaaaaaaa");
   expect(sent[1]!.body).toEqual({ expectedVersion: 0, monthlyUsd: 15 });
  } finally { f.close(); }
 });

 it("edits and removes the company's answers limit with the version read; with one saved there is no second to add", async () => {
  const sent: ApiRequest[] = [];
  const row = { id: "org_aaaaaaaaaaaaaaaaaaaa", monthlyUsd: 8, version: 3, updatedAt: "2026-11-17T12:00:00.000Z", updatedBy: me };
  const f = mount("/app/admin/money/limits", r => { if (r.method === "PUT") { sent.push(r); } return { status: 200, body: body({ answers: [row] }) }; });
  try {
   const table = within(await screen.findByTestId("spend-answers-table"));
   expect(table.getByText("The company")).toBeTruthy();
   expect(screen.queryByRole("form", { name: "Set the answers limit" })).toBeNull();
   fireEvent.click(table.getByRole("button", { name: "Edit" }));
   fireEvent.change(table.getByLabelText(/New monthly limit/u), { target: { value: "5" } });
   fireEvent.click(table.getByRole("button", { name: "Save" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.path).toBe("/v1/app/org/spend-limits/answers/org_aaaaaaaaaaaaaaaaaaaa");
   expect(sent[0]!.body).toEqual({ expectedVersion: 3, monthlyUsd: 5 });
   fireEvent.click(table.getByRole("button", { name: "Remove" }));
   await waitFor(() => { expect(sent).toHaveLength(2); });
   expect(sent[1]!.body).toEqual({ expectedVersion: 3, monthlyUsd: null });
  } finally { f.close(); }
 });

 it("refuses an answer whose company id or new defaults are not what the page expects", () => {
  expect(() => readSpendLimits(body({ companyId: "acme" }))).toThrow();
  expect(() => readSpendLimits(body({ companyId: undefined }))).toThrow();
  expect(() => readSpendLimits(body({ defaults: { companyMonthlyUsd: 5, memberMonthlyUsd: null, projectMonthlyUsd: null, taskUsd: null } }))).toThrow();
  expect(() => readSpendLimits(body({ answers: [{ id: "web", monthlyUsd: 1, version: 1 }] }))).toThrow();
 });
 // Owner decisions 2026-12-06: the company's default task limit. A company owner changes it, an admin reads it; the hard stop's warning shows when it would refuse a raise.
 it("shows the default task limit with what Keep going adds and how far the task's owner may go, and says when nothing is saved", async () => {
  taskLimitAnswer = () => ({ status: 200, body: taskLimit({ defaultUsd: 30, ceilingUsd: 30, keepGoingStepUsd: 15, hardCapUsd: 80 }) });
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body() }));
  try {
   expect((await screen.findByTestId("limit-task")).textContent).toMatch(/Each task, to start\$30\.00/u);
   expect(screen.getByTestId("limit-task").textContent).toMatch(/Keep going adds \$15\.00/u);
   expect(screen.getByTestId("limit-cap").textContent).toMatch(/\$80\.00.*No raise or Keep going goes past it\./u);
   expect(screen.getByLabelText<HTMLInputElement>(/Default task limit \(dollars\)/u).value).toBe("30");
  } finally { f.close(); }
 });

 it("an older server (no hardCapUsd in the task-limit answer) shows today's lines and no hard cap line", async () => {
  taskLimitAnswer = () => { const older: Record<string, unknown> = taskLimit({ defaultUsd: 30, ceilingUsd: 30, keepGoingStepUsd: 15 }); delete older["hardCapUsd"]; return { status: 200, body: older }; };
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body() }));
  try {
   expect((await screen.findByTestId("limit-task")).textContent).toMatch(/\$30\.00/u);
   // No task cap in the answer: the one cap row is the gateway's hard stop from the limits read.
   expect(screen.getByTestId("limit-cap").textContent).toMatch(/\$2\.00/u);
  } finally { f.close(); }
 });

 it("a company owner saves the default with the version read; an empty box clears it; a bad amount is not sent", async () => {
  const sent: ApiRequest[] = [];
  taskLimitAnswer = r => { if (r.method === "PUT") { sent.push(r); } return { status: 200, body: taskLimit() }; };
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body() }));
  try {
   const input = await screen.findByLabelText(/Default task limit \(dollars\)/u);
   fireEvent.change(input, { target: { value: "5.123" } });
   expect(screen.getByRole("alert").textContent).toMatch(/up to 1,000 dollars/u);
   expect(screen.getByRole<HTMLButtonElement>("button", { name: "Save" }).disabled).toBe(true);
   fireEvent.change(input, { target: { value: "25" } });
   fireEvent.click(screen.getByRole("button", { name: "Save" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.body).toEqual({ expectedVersion: 4, defaultUsd: 25 });
   expect(sent[0]!.path).toBe(TASK_LIMIT);
  } finally { f.close(); }
 });

 it("an admin sees the default task limit but has no box to change it, and the hard cap that no raise passes is shown", async () => {
  taskLimitAnswer = () => ({ status: 200, body: taskLimit({ canChange: false, defaultUsd: 30, ceilingUsd: 30, keepGoingStepUsd: 15, hardCapUsd: 40 }) });
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body() }));
  try {
   expect((await screen.findByTestId("task-limit-owner-only")).textContent).toMatch(/Only a company owner can change the default/u);
   expect(screen.queryByLabelText(/Default task limit \(dollars\)/u)).toBeNull();
   expect(screen.getByTestId("limit-cap").textContent).toMatch(/\$40\.00/u);
  } finally { f.close(); }
 });

 it("a default above the hard cap per task is not sent, and a change the company's rules send to a second admin says it waits", async () => {
  const sent: ApiRequest[] = [];
  taskLimitAnswer = r => { if (r.method === "PUT") { sent.push(r); return { status: 202, body: { companyId: "org_aaaaaaaaaaaaaaaaaaaa", version: 4, pending: { changeId: "chg_aaaaaaaaaaaaaaaaaaaa" } } }; } return { status: 200, body: taskLimit({ hardCapUsd: 40 }) }; };
  const f = mount("/app/admin/money/limits", () => ({ status: 200, body: body() }));
  try {
   const input = await screen.findByLabelText(/Default task limit \(dollars\)/u);
   fireEvent.change(input, { target: { value: "41" } });
   expect(screen.getByRole("alert").textContent).toMatch(/can't be above the company's hard cap per task/u);
   expect(screen.getByRole<HTMLButtonElement>("button", { name: "Save" }).disabled).toBe(true);
   fireEvent.submit(input.closest("form")!);
   expect(sent).toHaveLength(0);
   fireEvent.change(input, { target: { value: "40" } });
   fireEvent.click(screen.getByRole("button", { name: "Save" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect((await screen.findByTestId("task-limit-notice")).textContent).toMatch(/Sent for approval/u);
  } finally { f.close(); }
 });

 it("reads only the shape it expects for the task limit", async () => {
  const { readTaskLimit, parseTaskLimit } = await import("../../packages/ui/src/api/admin-task-limit.js");
  expect(readTaskLimit(taskLimit()).ceilingUsd).toBe(10);
  for (const bad of [null, [], taskLimit({ canChange: "yes" }), taskLimit({ ceilingUsd: -1 }), taskLimit({ version: 1.5 }), taskLimit({ hardCapUsd: "5" })]) expect(() => readTaskLimit(bad)).toThrow();
  expect(["", "10", " 7.5 ", "1000"].map(parseTaskLimit)).toEqual([null, 10, 7.5, 1000]);
  expect(["0", "-1", "1000.01", "1.234", "abc", "1e3"].map(parseTaskLimit)).toEqual(Array(6).fill(undefined));
 });

});
