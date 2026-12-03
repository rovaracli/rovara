// @vitest-environment jsdom
// "Your Linear account" on Account (the person's own link) and "People linked" on the Connections page's Linear card (the admin's list and Remove). Every state: the company has no Linear
// connection, connected and not linked (Connect, Linear's own address only), linked (Linked as <display>, Unlink after a confirm), the landing words, and the admin's list.
import { describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { linearLinkNotice, readLinearPeople, readMyLinear } from "../../packages/ui/src/api/linear-link.js";
import { isLinearLinkUrl, isLinearAuthorizeUrl } from "../../packages/ui/src/text/links.js";
import { CompanyConnections } from "../../packages/ui/src/screens/connect/CompanyConnections.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

const me = "a".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const SIGN_INS = { signIns: [{ method: "github", primary: true }], linkable: ["slack", "github"] };
const AT = "2026-12-01T10:00:00Z";
const ORIGIN = "https://app.example.test";
const challenge = "C".repeat(43), state = "S".repeat(43);
const linearUrl = (extra: Record<string, string> = {}) => `https://linear.app/oauth/authorize?${new URLSearchParams({ client_id: "linearclient1", redirect_uri: `${ORIGIN}/api/connect/linear/callback`, response_type: "code", scope: "read", state, actor: "user", prompt: "consent", code_challenge: challenge, code_challenge_method: "S256", ...extra })}`;
const NOT_CONNECTED = { connected: false, linked: false };
const NOT_LINKED = { connected: true, linked: false };
const LINKED = { connected: true, linked: true, display: "Priya Rao", linkedAt: AT };

function mount(path: string, respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse>) {
 const nav = AppNavSchema.parse({ me: { developerId: me, name: "Priya", orgRole: "member" }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
 const identity = AppMeResponseSchema.parse({ developer: { id: me, name: "Priya", orgRole: "member" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
 const f = fakeHost(async r => (r.path === "/v1/app/nav" ? ok(nav) : r.path === "/v1/app/me" ? ok(identity) : r.path === "/v1/app/me/sign-ins" ? ok(SIGN_INS) : r.path === "/v1/app/me/github" ? ok({ linked: false }) : respond(r)));
 const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [path] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...f, ...view, router, query, close: () => { view.unmount(); router.dispose(); query.clear(); cleanup(); } };
}
const writes = (f: ReturnType<typeof mount>) => f.request.mock.calls.map(([r]) => r).filter(r => r.method !== "GET");
const row = async () => within(await screen.findByRole("listitem", { name: "Your Linear account" }));

describe("Your Linear account readers", () => {
 it("reads only the shapes Cloud answers, and plain text", () => {
  expect(readMyLinear({ connected: false, linked: false, extra: 1 })).toEqual({ connected: false, linked: false });
  expect(readMyLinear({ ...LINKED, token: "x" })).toEqual(LINKED);
  expect(readMyLinear({ ...LINKED, linkedAt: "soon" })).toEqual({ connected: true, linked: true, display: "Priya Rao" });
  for (const bad of [{}, { connected: true }, { connected: true, linked: true }, { connected: true, linked: true, display: "a‮b" }, { connected: "yes", linked: false }, "x", null]) expect(() => readMyLinear(bad)).toThrow();
  expect(readLinearPeople({ connected: true, people: [{ personId: "a".repeat(64), name: "Maya", display: "Maya R", linkedAt: AT, extra: 1 }] })).toEqual({ connected: true, people: [{ personId: "a".repeat(64), name: "Maya", display: "Maya R", linkedAt: AT }] });
  for (const bad of [{ connected: true, people: [{ personId: "short", display: "x", linkedAt: AT }] }, { connected: true }, { people: [] }, { connected: true, people: [{ personId: "a".repeat(64), display: "x", linkedAt: "never" }] }]) expect(() => readLinearPeople(bad)).toThrow();
 });
 it("goes only to Linear's own consent page for a person, coming back to this app", () => {
  expect(isLinearLinkUrl(linearUrl(), ORIGIN)).toBe(true);
  for (const bad of [linearUrl({ actor: "app" }), linearUrl({ scope: "read,write" }), linearUrl({ redirect_uri: "https://evil.example.test/api/connect/linear/callback" }), linearUrl({ extra: "1" }), linearUrl().replace("linear.app", "linear.app.evil.example"), linearUrl().replace("https:", "http:"), linearUrl() + "#x"]) expect(isLinearLinkUrl(bad, ORIGIN), bad).toBe(false);
  // The company's own connect page (actor=app) is not a personal link, and the reverse.
  expect(isLinearAuthorizeUrl(linearUrl(), ORIGIN)).toBe(false);
  expect(isLinearLinkUrl(linearUrl({ actor: "app", scope: "read,write" }), ORIGIN)).toBe(false);
 });
 it("says one fixed sentence per landing word and nothing for any other", () => {
  expect(linearLinkNotice("linked")?.tone).toBe("ok");
  for (const word of ["cancelled", "taken", "exists", "other_workspace", "not_connected", "not_set_up", "not_available", "start_again", "unavailable"]) expect(linearLinkNotice(word)?.tone).toBe("bad");
  for (const word of ["toString", "<script>", "", "constructor", null]) expect(linearLinkNotice(word)).toBeUndefined();
 });
});

describe("Account: the Linear row", () => {
 it("says the company has not connected Linear, with no button", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/linear" ? ok(NOT_CONNECTED) : ok({})));
  try {
   const r = await row();
   expect(await r.findByText("Your company hasn't connected Linear yet.")).toBeTruthy();
   expect(r.queryByRole("button")).toBeNull();
   expect(writes(f)).toHaveLength(0);
  } finally { f.close(); }
 });
 it("connected and not linked: offers Connect, and writes nothing until it is pressed", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/linear" ? ok(NOT_LINKED) : ok({})));
  try {
   const r = await row();
   expect(await r.findByRole("button", { name: "Connect your Linear account" })).toBeTruthy();
   expect(r.getByText(/Without a link that ticket waits/)).toBeTruthy();
   expect(r.queryByRole("button", { name: /Unlink/ })).toBeNull();
   expect(writes(f)).toHaveLength(0);
  } finally { f.close(); }
 });
 it("Connect posts an empty body and sends the browser to Linear's address", async () => {
  const f = mount("/app/account", r => (r.method === "POST" && r.path === "/v1/app/me/linear/link" ? ok({ authorizeUrl: linearUrl() }) : r.path === "/v1/app/me/linear" ? ok(NOT_LINKED) : ok({})));
  Object.assign(f.host, { origin: ORIGIN });
  const navigate = vi.spyOn(f.host, "navigate");
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Connect your Linear account" }));
   await waitFor(() => expect(navigate).toHaveBeenCalledWith(linearUrl()));
   expect(writes(f)).toEqual([expect.objectContaining({ method: "POST", path: "/v1/app/me/linear/link", body: {} })]);
  } finally { f.close(); }
 });
 it("never follows an address that is not Linear's consent page", async () => {
  const f = mount("/app/account", r => (r.method === "POST" ? ok({ authorizeUrl: "https://evil.example/oauth/authorize" }) : r.path === "/v1/app/me/linear" ? ok(NOT_LINKED) : ok({})));
  const navigate = vi.spyOn(f.host, "navigate");
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Connect your Linear account" }));
   expect((await screen.findByTestId("linear-link-problem")).textContent).toBe("Rovara returned an unreadable response. Reload this page.");
   expect(navigate).not.toHaveBeenCalled();
  } finally { f.close(); }
 });
 it("shows Cloud's fixed words when a start is refused", async () => {
  const f = mount("/app/account", r => (r.method === "POST" ? { status: 409, body: { error: { code: "LINEAR_NOT_CONNECTED", message: "Your company hasn't connected Linear yet." } } } : r.path === "/v1/app/me/linear" ? ok(NOT_LINKED) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Connect your Linear account" }));
   expect((await screen.findByTestId("linear-link-problem")).textContent).toBe("Your company hasn't connected Linear yet.");
  } finally { f.close(); }
 });
 it("linked: says Linked as <display> as plain text, with an Unlink", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/linear" ? ok({ ...LINKED, display: "<b>Priya</b>" }) : ok({})));
  try {
   const r = await row();
   expect((await r.findByTestId("linear-display")).textContent).toBe("<b>Priya</b>");
   expect(r.getByText(/^Linked as/).textContent).toContain("Linked as <b>Priya</b>");
   expect(r.getByRole("button", { name: "Unlink your Linear account" })).toBeTruthy();
   expect(r.queryByRole("button", { name: "Connect your Linear account" })).toBeNull();
   await expectNoAxeViolations(document.body);
  } finally { f.close(); }
 });
 it("Unlink confirms first, then deletes, says so, and reads the row again", async () => {
  let linked = true;
  const f = mount("/app/account", r => (r.method === "DELETE" && r.path === "/v1/app/me/linear" ? (linked = false, ok({ unlinked: true })) : r.path === "/v1/app/me/linear" ? ok(linked ? LINKED : NOT_LINKED) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Unlink your Linear account" }));
   const dialog = await screen.findByRole("dialog", { name: "Unlink your Linear account?" });
   expect(writes(f)).toHaveLength(0);
   fireEvent.click(within(dialog).getByRole("button", { name: "Unlink Linear" }));
   await waitFor(() => expect(writes(f)).toEqual([expect.objectContaining({ method: "DELETE", path: "/v1/app/me/linear" })]));
   expect((await screen.findByTestId("linear-link-notice")).textContent).toBe("Your Linear account is unlinked.");
   expect(await screen.findByRole("button", { name: "Connect your Linear account" })).toBeTruthy();
  } finally { f.close(); }
 });
 it("a refused Unlink says so in the dialog and keeps the link", async () => {
  const f = mount("/app/account", r => (r.method === "DELETE" ? { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Your Linear account could not be unlinked just now; try again." } } } : r.path === "/v1/app/me/linear" ? ok(LINKED) : ok({})));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Unlink your Linear account" }));
   const dialog = await screen.findByRole("dialog", { name: "Unlink your Linear account?" });
   fireEvent.click(within(dialog).getByRole("button", { name: "Unlink Linear" }));
   expect((await within(dialog).findByRole("alert")).textContent).toBe("Your Linear account could not be unlinked just now; try again.");
   expect(screen.queryByTestId("linear-link-notice")).toBeNull();
  } finally { f.close(); }
 });
 it("says it is not available yet while Code serves no such route, and offers nothing", async () => {
  const f = mount("/app/account", r => (r.path === "/v1/app/me/linear" ? { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "x" } } } : ok({})));
  try {
   const r = await row();
   await waitFor(() => expect(r.getByText(/Can't tell yet/)).toBeTruthy());
   expect(r.queryByRole("button", { name: /Connect|Unlink/ })).toBeNull();
  } finally { f.close(); }
 });
 it.each(["linked", "cancelled", "taken", "exists", "other_workspace", "not_connected", "not_set_up", "not_available", "start_again", "unavailable"])("Linear's return word %s shows its sentence once and cleans the address", async word => {
  const f = mount(`/app/account?linear_link=${word}`, r => (r.path === "/v1/app/me/linear" ? ok(word === "linked" ? LINKED : NOT_LINKED) : ok({})));
  try {
   expect((await screen.findByTestId("linear-link-notice")).textContent).toBe(linearLinkNotice(word)!.text);
   await waitFor(() => expect(f.router.state.location.search).toBe(""));
   expect(f.router.state.location.pathname).toBe("/app/account");
  } finally { f.close(); }
 });
 it("an unknown landing word says nothing", async () => {
  const f = mount("/app/account?linear_link=%3Cscript%3E", r => (r.path === "/v1/app/me/linear" ? ok(NOT_LINKED) : ok({})));
  try { await screen.findByRole("button", { name: "Connect your Linear account" }); expect(screen.queryByTestId("linear-link-notice")).toBeNull(); } finally { f.close(); }
 });
});

const PEOPLE = { connected: true, people: [
 { personId: "1".repeat(64), name: "Maya", display: "Maya Rao", linkedAt: "2026-12-01T10:00:00Z" },
 { personId: "2".repeat(64), display: "Dev", linkedAt: "2026-12-02T10:00:00Z" },
] };
function mountConnections(role: "owner" | "admin" | "member", people: (r: ApiRequest) => ApiResponse = () => ok(PEOPLE)) {
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/linear" && r.method === "GET") return ok({ status: "connected", workspace: { name: "Acme Linear", urlKey: "acme" }, connectedAt: AT, connectedBy: { name: "Maya" } });
  if (r.path === "/v1/app/github/connections") return ok({ installations: [] });
  if (r.path === "/v1/app/slack") return ok({ workspace: null });
  if (r.path.startsWith("/v1/app/company/linear/people")) return people(r);
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
 });
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/admin/connections"], children: h(CompanyConnections, { role }) }) }) }), { theme: "light" });
 return { ...f, close() { ui.unmount(); query.clear(); } };
}

describe("Connections: People linked on the Linear card", () => {
 it("an owner or admin sees the count, each member with the Linear name and the date, and Remove", async () => {
  for (const role of ["owner", "admin"] as const) {
   const f = mountConnections(role);
   try {
    const list = await screen.findByTestId("linear-people");
    expect(within(list).getByRole("heading", { name: "People linked: 2" })).toBeTruthy();
    const items = within(list).getAllByTestId("linear-person");
    expect(items[0]!.textContent).toContain("Maya");
    expect(items[0]!.textContent).toContain("Linear name Maya Rao");
    expect(items[0]!.textContent).toContain("linked Dec 1, 2026");
    expect(items[1]!.textContent).toContain("A teammate");
    expect(within(items[0]!).getByRole("button", { name: "Remove Maya's Linear link" })).toBeTruthy();
    await expectNoAxeViolations(document.body);
   } finally { f.close(); }
  }
 });
 it("says no one has linked yet", async () => {
  const f = mountConnections("owner", () => ok({ connected: true, people: [] }));
  try {
   const list = await screen.findByTestId("linear-people");
   expect(within(list).getByRole("heading", { name: "People linked: 0" })).toBeTruthy();
   expect(within(list).getByText("No one has linked a Linear account yet.")).toBeTruthy();
  } finally { f.close(); }
 });
 it("a member sees no list and Rovara asks nothing", async () => {
  const f = mountConnections("member");
  try {
   await screen.findByTestId("connections-linear");
   await screen.findByText("Acme Linear");
   expect(screen.queryByTestId("linear-people")).toBeNull();
   expect(screen.queryByText(/who linked Linear/u)).toBeNull();
   expect(screen.queryByTestId("linear-person-remove")).toBeNull();
   expect(f.request.mock.calls.some(([r]) => r.path.startsWith("/v1/app/company/linear/people"))).toBe(false);
  } finally { f.close(); }
 });
 it("Remove confirms first, deletes that person's link only, and reads the list again", async () => {
  let removed = false;
  const f = mountConnections("admin", r => r.method === "DELETE" ? (removed = true, ok({ unlinked: true })) : ok(removed ? { connected: true, people: [PEOPLE.people[1]] } : PEOPLE));
  try {
   const first = (await screen.findAllByTestId("linear-person"))[0]!;
   fireEvent.click(within(first).getByTestId("linear-person-remove"));
   expect(f.request.mock.calls.filter(([r]) => r.method === "DELETE")).toHaveLength(0);
   fireEvent.click(within(first).getByTestId("linear-person-remove-confirm"));
   await waitFor(() => expect(screen.getByRole("heading", { name: "People linked: 1" })).toBeTruthy());
   expect(f.request.mock.calls.map(([r]) => r).filter(r => r.method === "DELETE")).toEqual([expect.objectContaining({ path: `/v1/app/company/linear/people/${"1".repeat(64)}` })]);
  } finally { f.close(); }
 });
 it("a refused Remove says so in fixed words and keeps the person listed", async () => {
  const f = mountConnections("admin", r => r.method === "DELETE" ? { status: 403, body: { error: { code: "FORBIDDEN", message: "SECRET" } } } : ok(PEOPLE));
  try {
   const first = (await screen.findAllByTestId("linear-person"))[0]!;
   fireEvent.click(within(first).getByTestId("linear-person-remove"));
   fireEvent.click(within(first).getByTestId("linear-person-remove-confirm"));
   expect((await within(first).findByTestId("linear-person-error")).textContent).toBe("Only a company owner or admin can remove Linear links.");
   expect(screen.getAllByTestId("linear-person")).toHaveLength(2);
  } finally { f.close(); }
 });
 it("an unreadable list says so and can be tried again, with no server words", async () => {
  const f = mountConnections("owner", () => ({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "SECRET" } } }));
  try {
   expect((await screen.findByTestId("linear-people-error")).textContent).toBe("The company's Linear links could not be read just now; try again.");
   expect(document.body.textContent).not.toContain("SECRET");
  } finally { f.close(); }
 });
});
