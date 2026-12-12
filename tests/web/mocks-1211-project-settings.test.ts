// @vitest-environment jsdom
// Mocks 12-11 frame 08 (lane MB): Project settings. People is a real table with a role picker, says up front that company owners and admins have full access, and offers Contributor and Maintainer
// (Maintainer only when Code says it may be given). Fields Code has not shipped are drawn only when present: nothing is made up.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ProjectScopeContext, type AdminContext } from "../../packages/ui/src/screens/admin/admin-context.js";
import { ProjectPeople } from "../../packages/ui/src/screens/admin/projects/ProjectPeople.js";
import { readPeopleExtras } from "../../packages/ui/src/screens/admin/projects/people-extras.js";
import { choiceOf, settingsOf } from "../../packages/ui/src/screens/project/TicketUpdatesSettings.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const ME = "a".repeat(64), SAM = "b".repeat(64), DANA = "c".repeat(64), JO = "d".repeat(64), LEE = "e".repeat(64);
const none = { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } } satisfies ApiResponse;

interface Options { role?: AdminContext["role"]; members?: unknown[]; extra?: Record<string, unknown>; directory?: unknown[]; write?: (request: ApiRequest) => ApiResponse }
function mount(options: Options = {}) {
 const role = options.role ?? "owner";
 const members = options.members ?? [
  { developerId: ME, name: "Priya Raman", role: "maintainer", source: "org_role" },
  { developerId: SAM, name: "Sam Okafor", role: "maintainer", source: "grant", grantedBy: { developerId: JO, name: "Jo Alvarez" } },
  { developerId: DANA, name: "Dana Whitfield", role: "contributor", source: "grant" },
 ];
 const directory = options.directory ?? [{ developerId: ME, name: "Priya Raman", role: "owner" }, { developerId: LEE, name: "Lee Tran", role: "member" }, { developerId: SAM, name: "Sam Okafor", role: "member" }, { developerId: JO, name: "Jo Alvarez", role: "owner" }];
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/projects/orders/members" && request.method === "GET") return { status: 200, body: { members, ...options.extra } };
  if (request.path === "/v1/app/org/members") return role === "member" ? { status: 403, body: { error: { code: "FORBIDDEN", message: "no" } } } : { status: 200, body: { members: directory } };
  if (request.path.startsWith("/v1/app/projects/orders/members/") && (request.method === "PUT" || request.method === "DELETE")) return options.write?.(request) ?? (request.method === "PUT" ? { status: 200, body: { member: { developerId: request.path.split("/").pop(), role: (request.body as { role?: string }).role ?? "contributor" } } } : { status: 200, body: { developerId: request.path.split("/").pop(), removed: true } });
  return none;
 });
 const query = createQueryClient();
 const scope: AdminContext = { orgId: "org1", company: "Example Co", developerId: ME, role, checking: false };
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(ProjectScopeContext.Provider, { value: scope, children: h(ProjectPeople, { name: "orders" }) }) }) }) }), { theme: "light" });
 return { ...f, writes: () => f.request.mock.calls.map(([r]) => r).filter(r => r.method !== "GET"), close() { ui.unmount();query.clear(); } };
}

describe("People in this project", () => {
 it("says up front that owners and admins have full access, and lists them as Full access, never as a project grant", async () => {
  const f = mount();
  const note = await screen.findByTestId("project-people-note");
  expect(note.textContent).toContain("Company owners and admins already have full access to every project. You don't need to add them here.");
  expect(within(note).getByRole("link", { name: "See company roles" }).getAttribute("href")).toBe("/app/admin/people/roles");
  const table = screen.getByRole("table", { name: "Project people" });
  expect(within(table).getAllByRole("columnheader").map(cell => cell.textContent)).toEqual(["Person", "Role in this project", "How they got access", "Actions"]);
  const me = within(table).getByRole("row", { name: /Priya Raman/ });
  expect(me.textContent).toContain("you");
  expect(me.textContent).toContain("Full access");
  expect(me.textContent).toContain("Company owner");
  expect(me.textContent).not.toMatch(/Project grant|Maintainer grant/);
  expect(within(me).queryByRole("button")).toBeNull();
  f.close();
 });

 it("with nothing from Code about roles, only Contributor is offered: no role picker on a row, and the role box describes Contributor alone", async () => {
  const f = mount();
  await screen.findByTestId("project-people-table");
  expect(screen.queryByRole("combobox", { name: /^Role for Sam/ })).toBeNull();
  const add = await screen.findByTestId("project-people-add");
  // One role to give is said as text, never as a picker with a single choice.
  expect(screen.getByTestId("project-people-role").tagName).toBe("SPAN");
  expect(screen.getByTestId("project-people-role").textContent).toBe("Contributor");
  expect(within(add).queryByRole("combobox", { name: "Role for the new person" })).toBeNull();
  const roles = screen.getByTestId("project-people-roles");
  expect(roles.textContent).toContain("Contributor");
  expect(roles.textContent).not.toContain("Everything a contributor can do");
  f.close();
 });

 it("draws 'Added by <name>' from what Code sent, and the date only when Code sent one", async () => {
  const f = mount({ members: [
   { developerId: SAM, name: "Sam Okafor", role: "contributor", source: "grant", grantedBy: { developerId: JO, name: "Jo Alvarez" }, grantedAt: "2026-11-03T10:00:00Z" },
   { developerId: DANA, name: "Dana Whitfield", role: "contributor", source: "grant", grantedBy: { developerId: ME, name: "Priya Raman" } },
   { developerId: LEE, name: "Lee Tran", role: "contributor", source: "grant" },
  ] });
  await screen.findByTestId("project-people-table");
  const rows = (name: string) => screen.getByRole("row", { name: new RegExp(name) }).textContent ?? "";
  expect(rows("Sam Okafor")).toContain("Added by Jo Alvarez, 3 Nov");
  expect(rows("Dana Whitfield")).toContain("Added by Priya Raman");
  expect(rows("Dana Whitfield")).not.toMatch(/Added by Priya Raman,/);
  expect(rows("Lee Tran")).toContain("Added to this project");
  f.close();
 });

 it("offers Maintainer, with its meaning, and a role picker on each row only when Code lists it as grantable; a change sends the role", async () => {
  const f = mount({ extra: { grantableRoles: ["contributor", "maintainer"] } });
  const picker = await screen.findByRole<HTMLSelectElement>("combobox", { name: "Role for Dana Whitfield" });
  expect(picker.value).toBe("contributor");
  expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Role for Sam Okafor" }).value).toBe("maintainer");
  expect(screen.getByTestId("project-people-roles").textContent).toContain("Everything a contributor can do");
  fireEvent.change(picker, { target: { value: "maintainer" } });
  await screen.findByText("Role changed.");
  expect(f.writes().map(r => [r.method, r.path, r.body])).toEqual([["PUT", `/v1/app/projects/orders/members/${DANA}`, { role: "maintainer" }]]);
  f.close();
 });

 it("adds a person from the company directory with the chosen role; owners and admins are not offered and nobody already in the project is listed", async () => {
  const f = mount({ extra: { grantableRoles: ["contributor", "maintainer"] } });
  const person = await screen.findByRole<HTMLSelectElement>("combobox", { name: "Company member" });
  const names = [...person.options].map(option => option.textContent);
  expect(names).toEqual(["Choose a person from Example Co"].concat(["Lee Tran"]));
  const add = screen.getByRole<HTMLButtonElement>("button", { name: "Add to project" });
  expect(add.disabled).toBe(true);
  fireEvent.change(person, { target: { value: LEE } });
  fireEvent.change(screen.getByRole("combobox", { name: "Role for the new person" }), { target: { value: "maintainer" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to project" }));
  await screen.findByText("Access granted.");
  expect(f.writes().map(r => [r.method, r.path, r.body])).toEqual([["PUT", `/v1/app/projects/orders/members/${LEE}`, { role: "maintainer" }]]);
  f.close();
 });

 it("a maintainer may add people only when Code says so, from the list Code gives; the company directory is never read for them", async () => {
  const without = mount({ role: "member" });
  await screen.findByTestId("project-people-table");
  expect(screen.queryByTestId("project-people-add")).toBeNull();
  expect(without.request.mock.calls.some(([r]) => r.path === "/v1/app/org/members")).toBe(false);
  without.close();
  const withIt = mount({ role: "member", extra: { canAdd: true, candidates: [{ developerId: LEE, name: "Lee Tran" }, { developerId: SAM, name: "Sam Okafor" }] } });
  const person = await screen.findByRole<HTMLSelectElement>("combobox", { name: "Company member" });
  expect([...person.options].map(option => option.textContent)).toEqual(["Choose a person from Example Co", "Lee Tran"]);
  expect(screen.queryByRole("link", { name: "See company roles" })).toBeNull();
  expect(withIt.request.mock.calls.some(([r]) => r.path === "/v1/app/org/members")).toBe(false);
  withIt.close();
 });

 it("says what Code did to a role (made a maintainer, made a contributor), as Code reported it", async () => {
  const f = mount({ extra: { grantableRoles: ["contributor", "maintainer"] }, write: request => ({ status: 200, body: { member: { developerId: request.path.split("/").pop(), role: "maintainer" }, outcome: "promoted" } }) });
  fireEvent.change(await screen.findByRole("combobox", { name: "Role for Dana Whitfield" }), { target: { value: "maintainer" } });
  await screen.findByText("Made a maintainer.");
  f.close();
  const g = mount({ extra: { grantableRoles: ["contributor", "maintainer"] }, write: request => ({ status: 200, body: { member: { developerId: request.path.split("/").pop(), role: "contributor" }, outcome: "demoted" } }) });
  fireEvent.change(await screen.findByRole("combobox", { name: "Role for Sam Okafor" }), { target: { value: "contributor" } });
  await screen.findByText("Made a contributor.");
  g.close();
 });

 it("shows Code's own words when the last maintainer cannot be lowered, and when the change went stale; any other failure says the fixed sentence", async () => {
  const last = "A project needs at least one maintainer. Make someone else a maintainer first.";
  const f = mount({ extra: { grantableRoles: ["contributor", "maintainer"] }, write: () => ({ status: 400, body: { error: { code: "CONFIG_INVALID", message: last } } }) });
  fireEvent.change(await screen.findByRole("combobox", { name: "Role for Sam Okafor" }), { target: { value: "contributor" } });
  expect((await screen.findByRole("alert")).textContent).toBe(last);
  f.close();
  const stale = "This person's role changed while you were changing it. Reload and try again.";
  const g = mount({ extra: { grantableRoles: ["contributor", "maintainer"] }, write: () => ({ status: 409, body: { error: { code: "CHANGE_STALE", message: stale } } }) });
  fireEvent.change(await screen.findByRole("combobox", { name: "Role for Dana Whitfield" }), { target: { value: "maintainer" } });
  expect((await screen.findByRole("alert")).textContent).toBe(stale);
  g.close();
  const h2 = mount({ extra: { grantableRoles: ["contributor", "maintainer"] }, write: () => ({ status: 500, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "private detail" } } }) });
  fireEvent.change(await screen.findByRole("combobox", { name: "Role for Dana Whitfield" }), { target: { value: "maintainer" } });
  expect((await screen.findByRole("alert")).textContent).toBe("Access could not be changed. Refresh the project people list and try again.");
  h2.close();
 });

 it("says the list a maintainer may add from was cut short, so someone missing is added by a company owner or admin", async () => {
  const cut = mount({ role: "member", extra: { canAdd: true, candidates: [{ developerId: LEE, name: "Lee Tran" }], candidatesComplete: false } });
  expect((await screen.findByTestId("project-people-add-cut")).textContent).toContain("Only some of your company's people are listed.");
  cut.close();
  const whole = mount({ role: "member", extra: { canAdd: true, candidates: [{ developerId: LEE, name: "Lee Tran" }], candidatesComplete: true } });
  await screen.findByTestId("project-people-add");
  expect(screen.queryByTestId("project-people-add-cut")).toBeNull();
  whole.close();
 });

 it("removes a granted person with a plain Remove link that names them", async () => {
  const f = mount();
  fireEvent.click(await screen.findByRole("button", { name: "Remove access for Dana Whitfield" }));
  await screen.findByText("Access removed.");
  await waitFor(() => expect(f.writes().map(r => r.method)).toEqual(["DELETE"]));
  f.close();
 });
});

describe("every part that reads a field Code does not send yet hides cleanly when it is absent", () => {
 it("an older Code: no date, no role pickers, no Maintainer box, no empty headings or boxes, and no control that does nothing", async () => {
  const f = mount({ role: "member", members: [{ developerId: SAM, name: "Sam Okafor", role: "contributor", source: "grant" }] });
  const table = await screen.findByTestId("project-people-table");
  expect(table.textContent).toContain("Added to this project");
  expect(screen.queryByRole("combobox")).toBeNull();
  expect(screen.queryByTestId("project-people-add")).toBeNull();
  expect(screen.queryByTestId("project-people-add-none")).toBeNull();
  expect(screen.queryByRole("link", { name: "See company roles" })).toBeNull();
  const roles = screen.getByTestId("project-people-roles");
  expect(roles.children).toHaveLength(1);
  expect(roles.textContent).not.toContain("Maintainer");
  expect(screen.queryByRole("heading")).toBeNull();
  f.close();
 });

 it("a company admin with nobody left to add sees a plain line, not an empty picker", async () => {
  const f = mount({ directory: [{ developerId: ME, name: "Priya Raman", role: "owner" }, { developerId: SAM, name: "Sam Okafor", role: "member" }], members: [{ developerId: SAM, name: "Sam Okafor", role: "contributor", source: "grant" }] });
  await screen.findByTestId("project-people-add-none");
  expect(screen.queryByTestId("project-people-add")).toBeNull();
  expect(screen.queryByRole("button", { name: "Add to project" })).toBeNull();
  f.close();
 });
});

describe("the parts Code lane M adds are read tolerantly", () => {
 it("reads nothing it does not recognise, so an older Code changes nothing", () => {
  const empty = readPeopleExtras({ members: [] });
  expect(empty.grantable).toEqual(["contributor"]);
  expect(empty.maintainerMayAdd).toBe(false);
  expect(empty.candidates).toBeUndefined();
  const odd = readPeopleExtras({ members: [{ developerId: "x", grantedAt: "not a date" }], grantableRoles: ["owner", "viewer", 3], canAdd: "yes", candidates: [{ developerId: 1 }] });
  expect(odd.grantable).toEqual(["contributor"]);
  expect(odd.maintainerMayAdd).toBe(false);
  expect(odd.addedAt.size).toBe(0);
  expect(odd.candidates).toEqual([]);
 });
});

describe("What Rovara writes on the Linear issue: three choices over the old level and comments settings", () => {
 const base = { comments: true, changeStatus: false, statuses: {} };
 it("reads and writes every saved setting without losing it", () => {
  expect(choiceOf({ ...base })).toBe("full");
  expect(choiceOf({ ...base, level: "full" })).toBe("full");
  expect(choiceOf({ ...base, level: "decisions" })).toBe("decisions");
  expect(choiceOf({ ...base, comments: false, level: "full" })).toBe("nothing");
  expect(settingsOf({ ...base, level: "full" }, "nothing")).toMatchObject({ comments: false, level: "full" });
  expect(settingsOf({ ...base, comments: false }, "short")).toMatchObject({ comments: true, level: "status_only" });
  expect(settingsOf(base, "full")).toMatchObject({ comments: true, level: "full" });
  expect(choiceOf({ ...base, level: "status_only" })).toBe("short");
 });
});
