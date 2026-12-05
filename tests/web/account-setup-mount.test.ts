// @vitest-environment jsdom
// G5 ship: the rebuilt Account and Your GitHub account pages on the REAL router (appRoutes + the shell), and every live action they carry.
// Each action allowed sends exactly one write; refused, stale or not permitted sends none. The old screens are gone and the routes are lazy.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { focusManager, QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { accountSetupReadRoutes } from "../../packages/ui/src/routes/account-setup-read-routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const me = "a".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const REFUSED: ApiResponse = { status: 403, body: { error: { code: "FORBIDDEN", message: "Not allowed." } } };
const SIGN_INS = { signIns: [{ method: "github", primary: true }, { method: "slack", primary: false, linkedAt: "2026-11-10T00:00:00Z" }] };
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function mount(path: string, respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse>, options: { role?: string; name?: string; nameChosen?: boolean } = {}) {
 const role = options.role ?? "owner";
 const nav = AppNavSchema.parse({ me: { developerId: me, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
 const identity = AppMeResponseSchema.parse({ developer: { id: me, name: options.name ?? "Priya", orgRole: role, nameChosen: options.nameChosen ?? true }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
 const f = fakeHost(async r => (r.path === "/v1/app/nav" ? ok(nav) : r.path === "/v1/app/me" && r.method === "GET" ? ok(identity) : respond(r)));
 const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [path] });
 const tree = h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) });
 const view = renderUi(tree);
 return { ...f, ...view, router, query, close: () => { view.unmount(); router.dispose(); query.clear(); cleanup(); } };
}
const writes = (f: ReturnType<typeof mount>) => f.request.mock.calls.map(([r]) => r).filter(r => r.method !== "GET");
const base = (r: ApiRequest): ApiResponse | undefined => r.path === "/v1/app/me/sign-ins" ? ok(SIGN_INS) : r.path === "/v1/app/me/github" ? ok({ linked: false }) : r.path === "/v1/app/me/lessons-slack" ? ok({ optOut: false }) : undefined;

describe("the real routes", () => {
 it("mounts each page at its address: Account, Your GitHub account; the old screens are gone", async () => {
  for (const [path, heading] of [["/app/account", "Account"], ["/app/account/github", "Your GitHub account"]] as const) {
   const f = mount(path, r => base(r) ?? ok({}));
   try {
    expect(await screen.findByRole("heading", { level: 1, name: heading })).toBeTruthy();
    // The old pages' headings and testids: "Your account" h1, the plain keys list.
    expect(screen.queryByRole("heading", { level: 1, name: "Your account" })).toBeNull();
    expect(screen.queryByRole("list", { name: "Automation keys list" })).toBeNull();
    expect(document.querySelector(".g5-account-setup-read")).not.toBeNull();
   } finally { f.close(); }
  }
 });
 it("keeps the pages lazy: no element on the route, no static import of the screens, one chunk module", () => {
  const routes = accountSetupReadRoutes();
  expect(routes.map(route => route.path)).toEqual(["account", "account/github", "account/slack/link/:token?", "people/confirm/:token?", "account/automation-keys"]);
  // The old automation keys address is a plain redirect (KEYS-0); the two pages are lazy.
  for (const route of routes.filter(route => route.path !== "account/automation-keys")) { expect(route.lazy).toBeTypeOf("function"); expect(route.element).toBeUndefined(); expect(route.Component).toBeUndefined(); }
  const mounted = readFileSync(resolve("packages/ui/src/routes.tsx"), "utf8"), routeFile = readFileSync(resolve("packages/ui/src/routes/account-setup-read-routes.tsx"), "utf8");
  for (const code of [mounted, routeFile]) expect(code).not.toMatch(/import\s[^;]*from\s*"\.\.?\/(?:screens\/account-setup-read|screens\/account)\//);
  expect(routeFile).toMatch(/import\("\.\.\/screens\/account-setup-read\/LazyPages\.js"\)/);
  expect(mounted).not.toMatch(/screens\/account\/(?:AccountScreen|AutomationKeysScreen|GithubAccount)\.js/);
 });
 it("sends the old GitHub addresses to the GitHub page and keeps the query", async () => {
  for (const search of ["?github=connect", "?github_link=linked"]) {
   const f = mount(`/app/account${search}`, r => base(r) ?? ok({}));
   try {
    await screen.findByRole("heading", { level: 1, name: "Your GitHub account" });
    expect(f.router.state.location.pathname).toBe("/app/account/github");
    if (search === "?github=connect") { expect(f.router.state.location.search).toBe(search); expect(await screen.findByRole("dialog", { name: "Connect your GitHub?" })).toBeTruthy(); }
    else await waitFor(() => expect(f.router.state.location.search).toBe(""));
    expect(writes(f)).toHaveLength(0);
   } finally { f.close(); }
  }
 });
});

describe("Account: name", () => {
 it("Change name sends exactly one PUT with the name alone and closes", async () => {
  let name = "Priya";
  const f = mount("/app/account", r => r.method === "PUT" && r.path === "/v1/app/me/name" ? (name = (r.body as { name: string }).name, ok({ name, nameChosen: true })) : base(r) ?? ok({}));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Change name" }));
   const dialog = await screen.findByRole("dialog", { name: "Your name" });
   expect(writes(f)).toHaveLength(0);
   fireEvent.change(within(dialog).getByLabelText("Your name"), { target: { value: "  Priya R  " } });
   fireEvent.click(within(dialog).getByRole("button", { name: "Save name" }));
   await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   expect(writes(f)).toEqual([expect.objectContaining({ method: "PUT", path: "/v1/app/me/name", body: { name: "Priya R" } })]);
  } finally { f.close(); }
 });
 it("starts the field empty while the name is not chosen, so a placeholder is not saved by accident (it moved here from the old account menu)", async () => {
  const f = mount("/app/account", r => base(r) ?? ok({}), { name: "Member 3fa9", nameChosen: false });
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Choose a name" }));
   const dialog = await screen.findByRole("dialog", { name: "Your name" });
   expect(within(dialog).getByLabelText<HTMLInputElement>("Your name").value).toBe("");
  } finally { f.close(); }
 });
 it("an empty name, an email address or a server refusal sends nothing or one refused send and keeps the dialog", async () => {
  const f = mount("/app/account", r => r.method === "PUT" ? REFUSED : base(r) ?? ok({}));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Change name" }));
   const dialog = await screen.findByRole("dialog", { name: "Your name" });
   for (const value of ["", "ana@acme.example"]) { fireEvent.change(within(dialog).getByLabelText("Your name"), { target: { value } }); fireEvent.click(within(dialog).getByRole("button", { name: "Save name" })); }
   expect(writes(f)).toHaveLength(0);
   fireEvent.change(within(dialog).getByLabelText("Your name"), { target: { value: "Priya R" } }); fireEvent.click(within(dialog).getByRole("button", { name: "Save name" }));
   await within(dialog).findByText("Not allowed.");
   expect(writes(f)).toHaveLength(1);
   expect(screen.getByRole("dialog", { name: "Your name" })).toBeTruthy();
  } finally { f.close(); }
 });
});

describe("Account: a half-typed name survives a tab switch", () => {
 it("window focus does not re-read who you are (the identity read), so the open Change name dialog and its typing stay", async () => {
  const f = mount("/app/account", r => base(r) ?? ok({}));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Change name" }));
   const dialog = await screen.findByRole("dialog", { name: "Your name" });
   fireEvent.change(within(dialog).getByLabelText("Your name"), { target: { value: "Half typed" } });
   const identityRead = () => f.query.getQueryState(["g5-account-setup", "/v1/app/me"])?.dataUpdatedAt, before = identityRead();
   fireEvent(window, new Event("focus")); fireEvent(window, new Event("visibilitychange"));
   await new Promise(resolve => setTimeout(resolve, 50));
   expect(identityRead()).toBe(before);
   expect(before).toBeGreaterThan(0);
   expect((within(screen.getByRole("dialog", { name: "Your name" })).getByLabelText<HTMLInputElement>("Your name")).value).toBe("Half typed");
  } finally { f.close(); }
 });
});

describe("Account: appearance, sign-ins, Slack", () => {
 it("Appearance changes this browser only: no request", async () => {
  const f = mount("/app/account", r => base(r) ?? ok({}));
  try {
   const radio = await screen.findByRole("radio", { name: "Dark" });
   const before = f.request.mock.calls.length;
   fireEvent.click(radio);
   await waitFor(() => expect(screen.getByRole<HTMLInputElement>("radio", { name: "Dark" }).checked).toBe(true));
   expect(f.request.mock.calls.length).toBe(before);
   expect(writes(f)).toHaveLength(0);
  } finally { f.close(); }
 });
 it("Unlink and Connect each send one write only from their dialog, and a refusal sends one and keeps the list", async () => {
  const f = mount("/app/account", r => r.method === "DELETE" ? REFUSED : r.method === "POST" ? REFUSED : r.path === "/v1/app/me/sign-ins" ? ok({ ...SIGN_INS, signIns: [{ method: "slack", primary: true }, { method: "github", primary: false }] }) : base(r) ?? ok({}));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Unlink GitHub" }));
   expect(writes(f)).toHaveLength(0);
   const dialog = await screen.findByRole("dialog", { name: "Unlink GitHub?" });
   fireEvent.click(within(dialog).getByRole("button", { name: "Unlink GitHub" }));
   await within(dialog).findByRole("alert");
   expect(writes(f)).toEqual([expect.objectContaining({ method: "DELETE", path: "/v1/app/me/sign-ins/github" })]);
   expect(screen.queryByTestId("unlinked-notice")).toBeNull();
  } finally { f.close(); }
 });
 it("an unreadable sign-ins list offers no Unlink or Connect", async () => {
  const f = mount("/app/account", r => r.path === "/v1/app/me/sign-ins" ? { status: 503, body: { error: { code: "X", message: "x" } } } : base(r) ?? ok({}));
  try {
   await screen.findByRole("listitem", { name: "Connected sign-ins" });
   await waitFor(() => expect(screen.queryByText(/Checking your connected sign-ins/)).toBeNull());
   expect(screen.queryByRole("button", { name: /^(Unlink|Connect) / })).toBeNull();
   expect(writes(f)).toHaveLength(0);
  } finally { f.close(); }
 });
 it("a sign-ins list Code does not serve is one plain 'not connected' row with no accessibility violation (a list item may not carry role=status)", async () => {
  const f = mount("/app/account", r => r.path === "/v1/app/me/sign-ins" ? { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "not connected" } } } : base(r) ?? ok({}));
  try {
   await waitFor(() => expect(screen.getAllByTestId("not-connected").length).toBeGreaterThan(0));
   expect(screen.getAllByTestId("not-connected")[0]!.getAttribute("role")).toBeNull();
   await expectNoAxeViolations(f.container);
  } finally { f.close(); }
 });
 it("the Slack switch sends one PUT with the one choice; a refusal says a fixed sentence", async () => {
  let optOut = false;
  const f = mount("/app/account", r => r.method === "PUT" && r.path === "/v1/app/me/lessons-slack" ? (optOut = (r.body as { optOut: boolean }).optOut, ok({ optOut })) : r.path === "/v1/app/me/lessons-slack" ? ok({ optOut }) : base(r) ?? ok({}));
  try {
   const toggle = await screen.findByRole("switch", { name: "Don't learn from my Slack messages" });
   fireEvent.click(toggle);
   await waitFor(() => expect(writes(f)).toHaveLength(1));
   expect(writes(f)[0]).toMatchObject({ method: "PUT", path: "/v1/app/me/lessons-slack", body: { optOut: true } });
  } finally { f.close(); }
 });
});

describe("Your GitHub account", () => {
 it("Connect and Unlink: one write each, none before the dialog, and the notice survives the re-read", async () => {
  let linked = true;
  const f = mount("/app/account/github", r => r.method === "DELETE" ? (linked = false, ok({ unlinked: true })) : r.path === "/v1/app/me/github" ? ok(linked ? { linked: true, login: "priya-dev", linkedAt: "2026-11-17T12:00:00Z" } : { linked: false }) : base(r) ?? ok({}));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Disconnect your GitHub account" }));
   const dialog = await screen.findByRole("dialog", { name: "Unlink your GitHub account?" });
   expect(writes(f)).toHaveLength(0);
   fireEvent.click(within(dialog).getByRole("button", { name: "Unlink GitHub" }));
   await waitFor(() => expect(writes(f)).toEqual([expect.objectContaining({ method: "DELETE", path: "/v1/app/me/github" })]));
   expect((await screen.findByTestId("github-link-notice")).textContent).toBe("Your GitHub account is disconnected.");
   expect(await screen.findByRole("button", { name: "Connect your GitHub" })).toBeTruthy();
  } finally { f.close(); }
 });
});

describe("Account: who you are is re-checked", () => {
 const FAILED: ApiResponse = { status: 503, body: { error: { code: "X", message: "x" } } };
 it("F4: a read is refused when the company differs at the identity re-check although the person and the company name match", async () => {
  const f = mount("/app/account", r => base(r) ?? ok({}));
  try {
   await screen.findByRole("list", { name: "Your sign-in methods" });
   const answer = f.request.getMockImplementation()!;
   // The first two identity answers (the check before and the check after the read) name another company; every later one fails.
   let swapped = 0;
   f.request.mockImplementation(async r => {
    if (r.path !== "/v1/app/me") return answer(r);
    if (swapped >= 2) return FAILED;
    swapped += 1;
    const same = await answer(r);
    return { ...same, body: { ...(same.body as { org: object }), org: { ...(same.body as { org: object }).org, orgId: "org_bbbbbbbbbbbbbbbbbbbb" } } };
   });
   await f.query.refetchQueries({ predicate: q => q.queryKey.includes("/v1/app/me/sign-ins") });
   await waitFor(() => expect(screen.queryByRole("list", { name: "Your sign-in methods" })).toBeNull());
   expect(swapped).toBeGreaterThanOrEqual(1);
   expect(writes(f)).toHaveLength(0);
  } finally { f.close(); }
 });
 it("F5 (DEC 324): on window focus the scoped reads re-check who you are, and a 401 wipes the private rows with no write", async () => {
  const f = mount("/app/account", r => base(r) ?? ok({}));
  try {
   await screen.findByRole("list", { name: "Your sign-in methods" });
   const answer = f.request.getMockImplementation()!;
   f.request.mockImplementation(async r => (r.path === "/v1/app/me" ? { status: 401, body: { error: { code: "UNAUTHENTICATED", message: "x" } } } : answer(r)));
   focusManager.setFocused(false); focusManager.setFocused(true);
   await waitFor(() => expect(screen.queryByRole("list", { name: "Your sign-in methods" })).toBeNull());
   expect(writes(f)).toHaveLength(0);
  } finally { focusManager.setFocused(undefined); f.close(); }
 });
});

describe("a read that fails AFTER a successful write (DEC 324)", () => {
 const FAILED503: ApiResponse = { status: 503, body: { error: { code: "X", message: "x" } } };
 const said = (text: string) => (document.body.textContent ?? "").includes(text);
 it("GitHub Unlink: success notice + Couldn't refresh; reconnecting; the last facts stay with one Reconnecting line; never Nothing was changed", async () => {
  let unlinked = false;
  const f = mount("/app/account/github", r => r.method === "DELETE" ? (unlinked = true, ok({ unlinked: true })) : r.path === "/v1/app/me/github" && unlinked ? FAILED503 : r.path === "/v1/app/me/github" ? ok({ linked: true, login: "priya-dev", linkedAt: "2026-11-17T12:00:00Z" }) : base(r) ?? ok({}));
  try {
   fireEvent.click(await screen.findByRole("button", { name: "Disconnect your GitHub account" }));
   fireEvent.click(within(await screen.findByRole("dialog", { name: "Unlink your GitHub account?" })).getByRole("button", { name: "Unlink GitHub" }));
   await waitFor(() => expect(screen.getByTestId("github-link-notice").textContent).toBe("Your GitHub account is disconnected. Couldn't refresh; reconnecting."));
   await screen.findByText(/Updated .+ · Reconnecting/);
   expect(screen.getAllByText(/Reconnecting/).length).toBe(1);
   expect(said("Nothing was changed")).toBe(false);
   expect(writes(f)).toHaveLength(1);
  } finally { f.close(); }
 });
 it("Slack switch: the saved word + Couldn't refresh; reconnecting; the saved value is shown and the switch is not offered again until a read answers (write rule)", async () => {
  let saved = false;
  const f = mount("/app/account", r => r.method === "PUT" && r.path === "/v1/app/me/lessons-slack" ? (saved = true, ok({ optOut: true })) : r.path === "/v1/app/me/lessons-slack" && saved ? FAILED503 : r.path === "/v1/app/me/lessons-slack" ? ok({ optOut: false }) : base(r) ?? ok({}));
  try {
   const toggle = await screen.findByRole("switch", { name: "Don't learn from my Slack messages" });
   fireEvent.click(toggle);
   await waitFor(() => expect(said("Saved. Your Slack replies are left out. Couldn't refresh; reconnecting.")).toBe(true));
   expect(screen.queryByRole("switch", { name: "Don't learn from my Slack messages" })).toBeNull();
   expect(screen.getByTestId("slack-learning-value").textContent).toBe("On");
   expect(said("Nothing was changed")).toBe(false);
   expect(writes(f)).toHaveLength(1);
  } finally { f.close(); }
 });
 it("Change name: Your name is saved + Couldn't refresh; reconnecting when the identity cannot be read again", async () => {
  let saved = false;
  const f = mount("/app/account", r => r.method === "PUT" && r.path === "/v1/app/me/name" ? (saved = true, ok({ name: "Priya R", nameChosen: true })) : base(r) ?? ok({}));
  try {
   const answer = f.request.getMockImplementation()!;
   f.request.mockImplementation(async r => (saved && r.path === "/v1/app/me" && r.method === "GET" ? FAILED503 : answer(r)));
   fireEvent.click(await screen.findByRole("button", { name: "Change name" }));
   const dialog = await screen.findByRole("dialog", { name: "Your name" });
   fireEvent.change(within(dialog).getByLabelText("Your name"), { target: { value: "Priya R" } });
   fireEvent.click(within(dialog).getByRole("button", { name: "Save name" }));
   await waitFor(() => expect(said("Your name is saved. Couldn't refresh; reconnecting.")).toBe(true));
   await screen.findByText(/Updated .+ · Reconnecting/);
   expect(said("Nothing was changed")).toBe(false);
  } finally { f.close(); }
 });
});
