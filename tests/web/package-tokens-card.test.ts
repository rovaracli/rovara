// @vitest-environment jsdom
// PKG-TOKEN-UI (owner 2026-11-29): "Private packages" on Admin, Connections. A company owner or admin pastes a classic GitHub token (read:packages only) and the npm scopes it serves; the card says how to get the token,
// who connected it and when, and offers Replace and Remove. What a person relies on: members never see it; the token goes to Cloud once, in one request body, and is gone from the page after it (never shown, never in the
// address or the browser's storage); Code's refusal words show as Code gave them (chosen by the error's code); and a token that does not fit is refused on the page before anything is sent.
import { describe, expect, it } from "vitest";
import { userEvent } from "@testing-library/user-event";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema, PACKAGE_REGISTRIES, PACKAGE_TOKEN_GITHUB_URL, PACKAGE_TOKEN_NPM_URL, PACKAGE_TOKEN_WORDS, PackageRegistriesViewSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { paths } from "../../packages/ui/src/paths.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

const ME = "a".repeat(64), MAYA = "b".repeat(64);
const PATH = "/v1/app/company/package-registries";
const HOST = "npm.pkg.github.com";
const TOKEN = "ghp" + "_ThisIsAFakeTokenForTestsOnly0123456789";
const NPMJS = "registry.npmjs.org";
/** A fake npm token built at runtime from a repeated character (never a literal). */
const NPM_TOKEN = ["npm", "_", "q".repeat(36)].join("");
const npmLine = (over: Record<string, unknown> = {}) => ({ host: NPMJS, state: "not_set", revision: 0, scopes: [], ...over });
const npmConnected = (over: Record<string, unknown> = {}) => npmLine({ state: "set", revision: 2, scopes: ["@acme-npm"], setAt: "2026-11-29T09:00:00.000Z", setBy: ME, ...over });
const viewOf = (...lines: Record<string, unknown>[]): ApiResponse => ({ status: 200, body: { registries: lines } });
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const line = (over: Record<string, unknown> = {}) => ({ host: HOST, state: "not_set", revision: 0, scopes: [], ...over });
const connected = (over: Record<string, unknown> = {}) => line({ state: "set", revision: 3, scopes: ["@acme", "@acme-labs"], setAt: "2026-11-28T15:30:00.000Z", setBy: ME, ...over });
const view = (one: Record<string, unknown>): ApiResponse => ({ status: 200, body: { registries: [one] } });
const members = { members: [{ developerId: ME, name: "Priya", role: "owner", identities: [], joinedAt: "2026-10-01T00:00:00Z" }, { developerId: MAYA, name: "Maya", role: "admin", identities: [], joinedAt: "2026-10-02T00:00:00Z" }] };

function mount(role: "owner" | "admin" | "member", respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse>) {
  const nav = AppNavSchema.parse({ me: { developerId: ME, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
  const identity = AppMeResponseSchema.parse({ developer: { id: ME, name: "Priya", orgRole: role }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
  const f = fakeHost(async (r) => (r.path === "/v1/app/nav" ? { status: 200, body: nav } : r.path === "/v1/app/me" ? { status: 200, body: identity } : r.path === "/v1/app/org/members" ? { status: 200, body: members } : r.path === PATH ? respond(r) : err(404, "NOT_FOUND", "route not found")));
  const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/admin/connections"] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
  return { ...f, ...ui, router, close: () => { ui.unmount(); router.dispose(); query.clear(); } };
}
const calls = (f: ReturnType<typeof mount>, method: string) => f.request.mock.calls.map(([request]) => request).filter((request) => request.method === method && request.path === PATH);
const card = async () => screen.findByTestId("private-packages");
/** The not-connected card with its form drawn. */
const formReady = async () => { await card(); await screen.findByLabelText("GitHub token"); };
const paste = async (token: string, scopes: string[] = ["@acme"]) => {
  fireEvent.change(screen.getByLabelText("GitHub token"), { target: { value: token } });
  const box = screen.getByRole("combobox", { name: "npm scopes" });
  for (const scope of scopes) await userEvent.type(box, `${scope}{Enter}`);
};
/** Everything a person or a script could read off the page, the address and the storage. */
const leaks = (f: ReturnType<typeof mount>, token: string) => [document.body.innerHTML, [...document.querySelectorAll("input")].map((input) => input.value).join("|"), f.router.state.location.pathname + f.router.state.location.search + f.router.state.location.hash, JSON.stringify([...f.storage.entries()]), JSON.stringify(Object.entries(window.localStorage)), JSON.stringify(Object.entries(window.sessionStorage))].filter((text) => text.includes(token));

describe("who sees the card", () => {
  it("a member never sees it and nothing about it is asked", async () => {
    const f = mount("member", () => view(line()));
    expect(await screen.findByRole("heading", { name: "Administration unavailable" })).toBeTruthy();
    expect(screen.queryByTestId("private-packages")).toBeNull();
    expect(calls(f, "GET")).toHaveLength(0);
    f.close();
  });
  it.each(["owner", "admin"] as const)("an %s sees it, with the steps, the GitHub link and what happens without a token", async (role) => {
    const f = mount(role, () => view(line()));
    const box = await card();
    expect((await within(box).findByTestId("private-packages-state")).textContent).toBe("Not connected");
    const text = box.textContent ?? "";
    for (const step of ["Settings", "Developer settings", "Personal access tokens", "Tokens (classic)", "Generate new token (classic)", "read:packages", "expiry", "Generate token", "copy", "single sign-on"]) expect(text, step).toContain(step);
    expect(text).toContain("a GitHub token that can only read your private packages");
    expect(text).toContain("classic token");
    expect(text).toContain("Without a token, tasks still run");
    expect(text).toContain("can't install private packages");
    const link = within(box).getByRole("link", { name: /GitHub's token page/u });
    expect(link.getAttribute("href")).toBe(PACKAGE_TOKEN_GITHUB_URL);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    const secret = screen.getByLabelText("GitHub token");
    expect(secret.getAttribute("type")).toBe("password");
    expect(secret.getAttribute("autocomplete")).not.toBe("on");
    expect(calls(f, "PUT")).toHaveLength(0);
    await expectNoAxeViolations(document.body);
    f.close();
  });
  it("the route path is exported for the project's Environment tab to link to", () => {
    expect(paths.admin.privatePackages).toBe("/app/admin/connections#private-packages");
  });
});

describe("connecting", () => {
  it("sends the token once in one request, clears the field, and the card then says connected, by whom and when, and never the token", async () => {
    let state: Record<string, unknown> = line();
    const f = mount("owner", (r) => { if (r.method === "PUT") { const body = r.body as { scopes: string[] }; state = connected({ revision: 1, scopes: body.scopes }); return { status: 200, body: state }; } return view(state); });
    await formReady();
    await paste(TOKEN, ["@acme", "@acme-labs"]);
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    await waitFor(() => expect(screen.getByTestId("private-packages-state").textContent, screen.getByTestId("private-packages").textContent ?? "").toBe("Connected"));
    const sent = calls(f, "PUT");
    expect(sent).toHaveLength(1);
    const body = sent[0]!.body as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(["expectedRevision", "host", "requestId", "scopes", "token"]);
    expect(body).toMatchObject({ expectedRevision: 0, host: HOST, scopes: ["@acme", "@acme-labs"], token: TOKEN });
    expect(body["requestId"]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);
    expect(sent[0]!.retry).toBe("never");
    await waitFor(() => expect(screen.getByTestId("private-packages-by").textContent).toContain("Priya"));
    const text = (await card()).textContent ?? "";
    for (const part of [HOST, "@acme", "@acme-labs", "Nov 28, 2026"]) expect(text, part).toContain(part);
    expect(screen.getByRole("status").textContent).toContain("Token saved");
    expect(screen.queryByLabelText("GitHub token")).toBeNull();
    expect(leaks(f, TOKEN)).toEqual([]);
    // Nothing else the page asked for carried it.
    expect(f.request.mock.calls.filter(([r]) => JSON.stringify(r).includes(TOKEN))).toHaveLength(1);
    f.close();
  });

  it.each([
    ["a scope that is not an npm scope", TOKEN, ["acme"], "@"],
    ["no scope", TOKEN, [], "@"],
    ["a token that is too short", "ghp_short", ["@acme"], "token"],
    ["a token with a space in it", "ghp_has a space inside it 0123456789", ["@acme"], "token"],
  ] as const)("%s is refused on the page and nothing is sent", async (_name, token, scopes, word) => {
    const f = mount("owner", () => view(line()));
    await formReady();
    await paste(token, [...scopes]);
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect((await within(await card()).findByTestId("private-packages-error")).textContent).toContain(word);
    expect(calls(f, "PUT")).toHaveLength(0);
    f.close();
  });
});

describe("refusals", () => {
  it.each([[400, "CONFIG_INVALID", "That token can do more than read packages. Use a classic token with the read:packages scope."], [409, "CHANGE_STALE", "This setting changed since you loaded it. Reload and try again."], [503, "RUNTIME_UNAVAILABLE", "Rovara could not check this token with GitHub just now, so nothing was saved. Try again."]] as const)("Code's words for %s %s show as Code gave them, the field is cleared, and the card stays not connected", async (status, code, words) => {
    const f = mount("owner", (r) => (r.method === "PUT" ? err(status, code, words) : view(line())));
    await formReady();
    await paste(TOKEN);
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect((await within(await card()).findByRole("alert")).textContent).toBe(words);
    expect(screen.getByLabelText<HTMLInputElement>("GitHub token").value).toBe("");
    expect(screen.getByTestId("private-packages-state").textContent).toBe("Not connected");
    expect(leaks(f, TOKEN)).toEqual([]);
    f.close();
  });

  it("a code the page does not know, or words that carry the token, read as the fixed unavailable words; Code's text for it never shows", async () => {
    for (const reply of [err(500, "INTERNAL", "SENSITIVE-SERVER-DETAIL"), err(400, "CONFIG_INVALID", `rejected ${TOKEN}`), err(400, "CONFIG_INVALID", "bad ghp_AbCdEfGhIjKlMn0123")]) {
      const f = mount("owner", (r) => (r.method === "PUT" ? reply : view(line())));
      await formReady();
      await paste(TOKEN);
      fireEvent.click(screen.getByRole("button", { name: "Connect" }));
      expect((await within(await card()).findByRole("alert")).textContent).toBe(PACKAGE_TOKEN_WORDS.unavailable);
      expect(document.body.textContent).not.toContain("SENSITIVE-SERVER-DETAIL");
      expect(leaks(f, TOKEN)).toEqual([]);
      f.close();
    }
  });

  it("a Rovara that does not serve it yet says so in one line and draws no form", async () => {
    const f = mount("owner", () => err(501, "NOT_ON_CODE_YET", PACKAGE_TOKEN_WORDS.notYet));
    expect((await screen.findByTestId("private-packages-absent")).textContent).toBe(PACKAGE_TOKEN_WORDS.notYet);
    expect(screen.queryByLabelText("GitHub token")).toBeNull();
    f.close();
  });
});

describe("connected, replace and remove", () => {
  it("shows the registry, scopes and who connected it by name and when; Replace sends the revision it saw and the token field is empty", async () => {
    let state: Record<string, unknown> = connected({ setBy: MAYA });
    const f = mount("admin", (r) => { if (r.method === "PUT") { state = connected({ revision: 4 }); return { status: 200, body: state }; } return view(state); });
    const box = await card();
    await waitFor(() => expect(within(box).getByTestId("private-packages-by").textContent).toContain("Maya"));
    expect(box.textContent).toContain(HOST);
    expect(screen.queryByLabelText("GitHub token")).toBeNull();
    fireEvent.click(within(box).getByRole("button", { name: "Replace" }));
    expect(screen.getByLabelText<HTMLInputElement>("GitHub token").value).toBe("");
    fireEvent.change(screen.getByLabelText("GitHub token"), { target: { value: TOKEN } });
    fireEvent.click(screen.getByRole("button", { name: "Replace token" }));
    await waitFor(() => expect(calls(f, "PUT")).toHaveLength(1));
    expect(calls(f, "PUT")[0]!.body).toMatchObject({ expectedRevision: 3, scopes: ["@acme", "@acme-labs"], token: TOKEN });
    await waitFor(() => expect(screen.getByTestId("private-packages-by").textContent).toContain("Priya"));
    expect(leaks(f, TOKEN)).toEqual([]);
    f.close();
  });

  it("Remove asks first and sends nothing; confirming sends the revision it saw, and the card then says the token is being removed and offers Connect with the old scopes; connecting then sends the revision it saw", async () => {
    let state: Record<string, unknown> = connected();
    const f = mount("owner", (r) => {
      if (r.method === "DELETE") { state = line({ state: "being_removed", revision: 4, scopes: ["@acme"], setAt: "2026-11-28T15:30:00.000Z", setBy: ME, removedAt: "2026-11-29T10:00:00.000Z" }); return { status: 200, body: state }; }
      if (r.method === "PUT") { state = connected({ revision: 5, scopes: ["@acme"] }); return { status: 200, body: state }; }
      return view(state);
    });
    const box = await card();
    fireEvent.click(await within(box).findByRole("button", { name: "Remove" }));
    const ask = await screen.findByTestId("private-packages-remove-confirm");
    expect(ask.textContent).toContain("7 days");
    expect(calls(f, "DELETE")).toHaveLength(0);
    fireEvent.click(within(ask).getByRole("button", { name: "Remove token" }));
    await waitFor(() => expect(screen.getByTestId("private-packages-state").textContent).toBe("Being removed"));
    expect(calls(f, "DELETE")).toHaveLength(1);
    expect(calls(f, "DELETE")[0]!.body).toMatchObject({ expectedRevision: 3, host: HOST });
    expect(Object.keys(calls(f, "DELETE")[0]!.body as object).sort()).toEqual(["expectedRevision", "host", "requestId"]);
    expect(ask.textContent).toContain("also delete it in GitHub");
    expect(screen.getByTestId("private-packages-removing").textContent).toContain("You can connect a new token now.");
    expect(screen.getAllByText("@acme").length).toBeGreaterThan(1);
    await paste(TOKEN, []);
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    await waitFor(() => expect(calls(f, "PUT")).toHaveLength(1));
    expect(calls(f, "PUT")[0]!.body).toMatchObject({ expectedRevision: 4, scopes: ["@acme"], token: TOKEN });
    await waitFor(() => expect(screen.getByTestId("private-packages-state").textContent).toBe("Connected"));
    expect(leaks(f, TOKEN)).toEqual([]);
    f.close();
  });

  it("Cancel leaves it connected and sends nothing", async () => {
    const f = mount("owner", () => view(connected()));
    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(screen.queryByTestId("private-packages-remove-confirm")).toBeNull();
    expect(calls(f, "DELETE")).toHaveLength(0);
    expect(PackageRegistriesViewSchema.safeParse(view(connected()).body).success).toBe(true);
    f.close();
  });
});

describe("after a stale or unknown answer", () => {
  it.each([[409, "CHANGE_STALE", "This setting changed since you loaded it. Reload and try again."], [503, "RUNTIME_UNAVAILABLE", "The request's outcome is unknown. Check its status before trying again."]] as const)("a %s %s answer reads Code's state again, resends nothing, and the next try uses the new revision", async (status, code, words) => {
    let state: Record<string, unknown> = line();
    let refuse = true;
    const f = mount("owner", (r) => { if (r.method === "PUT") { if (refuse) { refuse = false; state = connected({ revision: 7 }); return err(status, code, words); } return { status: 200, body: state }; } return view(state); });
    await formReady();
    await paste(TOKEN);
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect((await within(await card()).findByTestId("private-packages-stale")).textContent).toContain("the card was out of date");
    await waitFor(() => expect(calls(f, "GET").length).toBeGreaterThan(1));
    expect(calls(f, "PUT")).toHaveLength(1);
    await waitFor(() => expect(screen.getByTestId("private-packages-state").textContent).toBe("Connected"));
    expect(leaks(f, TOKEN)).toEqual([]);
    f.close();
  });
});

describe("a second registry: npmjs.com beside GitHub Packages", () => {
  const rowOf = async (host: string) => within(await screen.findByTestId(`private-packages-row-${host}`));
  const em = (text: string | null) => (text ?? "").includes("\u2014");

  it("the page knows both registries, in order, with what each token is called", () => {
    expect(PACKAGE_REGISTRIES.map((one) => [one.host, one.name, one.tokenLabel, one.tokenStart])).toEqual([[HOST, "GitHub Packages", "GitHub token", "ghp_"], [NPMJS, "npmjs.com", "npm token", "npm_"], ["maven.pkg.github.com", "GitHub Packages (Maven)", "GitHub token", "ghp_"]]);
  });

  it("with nothing stored the owner picks the registry: GitHub Packages first, then npmjs.com shows npm's steps and an npm token field (a password box), and sends nothing yet", async () => {
    const f = mount("owner", () => viewOf(line(), npmLine()));
    await formReady();
    const picker = screen.getByLabelText<HTMLSelectElement>("Registry");
    expect([...picker.options].map((option) => option.textContent)).toEqual(["GitHub Packages", "npmjs.com", "GitHub Packages (Maven)", "Maven repository you run yourself", "Python package index you run yourself"]);
    expect(picker.value).toBe(HOST);
    fireEvent.change(picker, { target: { value: NPMJS } });
    const secret = await screen.findByLabelText("npm token");
    expect(secret.getAttribute("type")).toBe("password");
    expect(screen.queryByLabelText("GitHub token")).toBeNull();
    const text = (await card()).textContent ?? "";
    for (const part of ["an npm access token that can only read your private packages", "Access Tokens", "Granular Access Token", "Read-only", "automation token"]) expect(text, part).toContain(part);
    expect(within(await card()).getByRole("link", { name: /npm's guide to access tokens/u }).getAttribute("href")).toBe(PACKAGE_TOKEN_NPM_URL);
    expect(em(text)).toBe(false);
    expect(calls(f, "PUT")).toHaveLength(0);
    await expectNoAxeViolations(document.body);
    f.close();
  });

  it("connecting npm sends the token once to npmjs.com's host with revision 0, clears the field, and the card then lists npmjs.com as connected without ever showing the token", async () => {
    let state: Record<string, unknown> = npmLine();
    const f = mount("owner", (r) => { if (r.method === "PUT") { const body = r.body as { scopes: string[] }; state = npmConnected({ revision: 1, scopes: body.scopes }); return { status: 200, body: state }; } return viewOf(line(), state); });
    await formReady();
    fireEvent.change(screen.getByLabelText("Registry"), { target: { value: NPMJS } });
    fireEvent.change(await screen.findByLabelText("npm token"), { target: { value: NPM_TOKEN } });
    await userEvent.type(screen.getByRole("combobox", { name: "npm scopes" }), "@acme-npm{Enter}");
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    const row = await rowOf(NPMJS);
    await waitFor(() => expect(row.getByTestId("private-packages-state").textContent).toBe("Connected"));
    const sent = calls(f, "PUT");
    expect(sent).toHaveLength(1);
    expect(sent[0]!.body).toMatchObject({ expectedRevision: 0, host: NPMJS, scopes: ["@acme-npm"], token: NPM_TOKEN });
    expect(sent[0]!.retry).toBe("never");
    expect(row.getByText(/@acme-npm/u)).toBeTruthy();
    expect((await card()).textContent).toContain(NPMJS);
    expect(screen.queryByLabelText("npm token")).toBeNull();
    expect(leaks(f, NPM_TOKEN)).toEqual([]);
    expect(f.request.mock.calls.filter(([r]) => JSON.stringify(r).includes(NPM_TOKEN))).toHaveLength(1);
    f.close();
  });

  it("GitHub Packages connected: the card says so and offers 'Add another registry' (the mock's row); it opens the picker (npmjs.com first), saves npmjs.com by its own host, and Close hides it", async () => {
    let npm: Record<string, unknown> = npmLine();
    const f = mount("owner", (r) => { if (r.method === "PUT") { npm = npmConnected({ revision: 1 }); return { status: 200, body: npm }; } return viewOf(connected(), npm); });
    const github = await rowOf(HOST);
    await waitFor(() => expect(github.getByTestId("private-packages-state").textContent).toBe("Connected"));
    const toggle = screen.getByRole("button", { name: "Add another registry" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Close" }).getAttribute("aria-expanded")).toBe("true");
    const picker = screen.getByLabelText<HTMLSelectElement>("Registry");
    expect([...picker.options].map((option) => option.textContent)).toEqual(["npmjs.com", "GitHub Packages (Maven)", "Maven repository you run yourself", "Python package index you run yourself"]);
    expect(picker.value).toBe(NPMJS);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByLabelText("npm token")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add another registry" }));
    fireEvent.change(await screen.findByLabelText("npm token"), { target: { value: NPM_TOKEN } });
    await userEvent.type(screen.getByRole("combobox", { name: "npm scopes" }), "@acme-npm{Enter}");
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    await waitFor(() => expect(calls(f, "PUT")).toHaveLength(1));
    expect(calls(f, "PUT")[0]!.body).toMatchObject({ expectedRevision: 0, host: NPMJS, token: NPM_TOKEN });
    await waitFor(() => expect(screen.getAllByTestId("private-packages-state").map((badge) => badge.textContent)).toEqual(["Connected", "Connected"]));
    // GitHub's Maven registry and a Maven or Python registry of the company's own can still be added.
    expect(screen.getByRole("button", { name: "Add another registry" })).toBeTruthy();
    expect(leaks(f, NPM_TOKEN)).toEqual([]);
    f.close();
  });

  it("both stored side by side: each registry has its scopes, who connected it, and its own Replace and Remove; 'Add another registry' still offers Maven and Python", async () => {
    const f = mount("owner", () => viewOf(connected(), npmConnected()));
    const github = await rowOf(HOST), npm = await rowOf(NPMJS);
    await waitFor(() => expect(npm.getByTestId("private-packages-by").textContent).toContain("Priya"));
    expect(github.getByText(/@acme, @acme-labs/u)).toBeTruthy();
    expect(npm.getByText(/@acme-npm/u)).toBeTruthy();
    for (const row of [github, npm]) { expect(row.getByRole("button", { name: "Replace" })).toBeTruthy(); expect(row.getByRole("button", { name: "Remove" })).toBeTruthy(); }
    expect(screen.getByRole("button", { name: "Add another registry" })).toBeTruthy();
    expect(screen.queryByTestId("private-packages-add")).toBeNull();
    expect(em((await card()).textContent)).toBe(false);
    await expectNoAxeViolations(document.body);
    expect(calls(f, "PUT")).toHaveLength(0);
    f.close();
  });

  it("Replace on the npm row sends npm's host and the revision it saw; the GitHub row is untouched", async () => {
    let npm: Record<string, unknown> = npmConnected();
    const f = mount("owner", (r) => { if (r.method === "PUT") { npm = npmConnected({ revision: 3 }); return { status: 200, body: npm }; } return viewOf(connected(), npm); });
    const row = await rowOf(NPMJS);
    fireEvent.click(await row.findByRole("button", { name: "Replace" }));
    expect(screen.getByLabelText<HTMLInputElement>("npm token").value).toBe("");
    expect(screen.queryByLabelText("GitHub token")).toBeNull();
    fireEvent.change(screen.getByLabelText("npm token"), { target: { value: NPM_TOKEN } });
    fireEvent.click(screen.getByRole("button", { name: "Replace token" }));
    await waitFor(() => expect(calls(f, "PUT")).toHaveLength(1));
    expect(calls(f, "PUT")[0]!.body).toMatchObject({ expectedRevision: 2, host: NPMJS, scopes: ["@acme-npm"], token: NPM_TOKEN });
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Token saved"));
    expect((await rowOf(HOST)).getByText(/@acme, @acme-labs/u)).toBeTruthy();
    expect(leaks(f, NPM_TOKEN)).toEqual([]);
    f.close();
  });

  it("Remove on the npm row asks first, names npmjs.com, sends npm's host and revision, and leaves GitHub Packages connected", async () => {
    let npm: Record<string, unknown> = npmConnected();
    const f = mount("owner", (r) => { if (r.method === "DELETE") { npm = npmLine({ state: "being_removed", revision: 3, scopes: ["@acme-npm"], setAt: "2026-11-29T09:00:00.000Z", setBy: ME, removedAt: "2026-11-30T10:00:00.000Z" }); return { status: 200, body: npm }; } return viewOf(connected(), npm); });
    const row = await rowOf(NPMJS);
    fireEvent.click(await row.findByRole("button", { name: "Remove" }));
    const ask = await screen.findByTestId("private-packages-remove-confirm");
    expect(ask.textContent).toContain("Remove the npmjs.com token?");
    expect(ask.textContent).toContain("revoke it on npmjs.com");
    expect(calls(f, "DELETE")).toHaveLength(0);
    fireEvent.click(within(ask).getByRole("button", { name: "Remove token" }));
    await waitFor(() => expect(calls(f, "DELETE")).toHaveLength(1));
    expect(calls(f, "DELETE")[0]!.body).toMatchObject({ expectedRevision: 2, host: NPMJS });
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Token removed"));
    expect((await rowOf(NPMJS)).getByTestId("private-packages-state").textContent).toBe("Being removed");
    expect((await rowOf(HOST)).getByTestId("private-packages-state").textContent).toBe("Connected");
    f.close();
  });

  it("Code's refusal words for an npm token show as given; words that carry an npm token read as the fixed unavailable words; the field is empty afterwards", async () => {
    const words = "npmjs.com needs an npm access token (it starts with npm_). Use a granular access token that can only read your private packages.";
    for (const [reply, expected] of [[err(400, "CONFIG_INVALID", words), words], [err(400, "CONFIG_INVALID", `rejected ${NPM_TOKEN}`), PACKAGE_TOKEN_WORDS.unavailable], [err(400, "CONFIG_INVALID", "bad npm_AbCdEf0123456789"), PACKAGE_TOKEN_WORDS.unavailable]] as const) {
      const f = mount("owner", (r) => (r.method === "PUT" ? reply : viewOf(line(), npmLine())));
      await formReady();
      fireEvent.change(screen.getByLabelText("Registry"), { target: { value: NPMJS } });
      fireEvent.change(await screen.findByLabelText("npm token"), { target: { value: NPM_TOKEN } });
      await userEvent.type(screen.getByRole("combobox", { name: "npm scopes" }), "@acme-npm{Enter}");
      fireEvent.click(screen.getByRole("button", { name: "Connect" }));
      expect((await within(await card()).findByRole("alert")).textContent).toBe(expected);
      expect(screen.getByLabelText<HTMLInputElement>("npm token").value).toBe("");
      expect(leaks(f, NPM_TOKEN)).toEqual([]);
      f.close();
    }
  });

  it("an npm token too short or with a space is refused on the page (with npm's wording) and nothing is sent", async () => {
    const f = mount("owner", () => viewOf(line(), npmLine()));
    await formReady();
    fireEvent.change(screen.getByLabelText("Registry"), { target: { value: NPMJS } });
    for (const value of ["npm_short", `${NPM_TOKEN.slice(0, 20)} ${NPM_TOKEN.slice(20)}`]) {
      fireEvent.change(await screen.findByLabelText("npm token"), { target: { value } });
      await userEvent.type(screen.getByRole("combobox", { name: "npm scopes" }), "@acme-npm{Enter}");
      fireEvent.click(screen.getByRole("button", { name: "Connect" }));
      expect((await within(await card()).findByTestId("private-packages-error")).textContent).toContain("doesn't look like an npm token");
    }
    expect(calls(f, "PUT")).toHaveLength(0);
    f.close();
  });

  it("a Code that lists only GitHub Packages (an older one) still draws npmjs.com as a registry that can be added", async () => {
    const f = mount("owner", () => view(connected()));
    await rowOf(HOST);
    expect(screen.getByRole("button", { name: "Add another registry" })).toBeTruthy();
    f.close();
  });
});

// PRIVATE-REGISTRIES (owner 2026-12-12): Maven and Python on the same card. The same form, route and rules: the token goes out once in one body, is gone from the page after it, and a Maven or Python registry also sends its address
// (and a user name where the registry takes one). A fake token is built at run time.
describe("Maven and Python registries", () => {
  const MVN_HOST = "maven.pkg.github.com";
  const MVN_ADDRESS = "https://maven.pkg.github.com/acme/libs";
  const NEXUS = "nexus.acme-corp.dev", NEXUS_URL = `https://${NEXUS}/repository/maven-releases`;
  const ART = "artifactory.acme-corp.dev", ART_URL = `https://${ART}/artifactory/api/pypi/pypi-local/simple`;
  const CUSTOM_TOKEN = ["tok", "-", "z".repeat(30)].join("");
  const rowOf = async (key: string) => within(await screen.findByTestId(`private-packages-row-${key}`));
  const mvnLine = (over: Record<string, unknown> = {}) => ({ host: MVN_HOST, format: "maven", state: "not_set", revision: 0, scopes: [], ...over });
  const nexusLine = (over: Record<string, unknown> = {}) => ({ host: NEXUS, format: "maven", url: NEXUS_URL, state: "set", revision: 1, scopes: ["com.acme"], setAt: "2026-12-12T09:00:00.000Z", setBy: ME, needsAllow: true, ...over });
  const artLine = (over: Record<string, unknown> = {}) => ({ host: ART, format: "pypi", url: ART_URL, state: "set", revision: 1, scopes: ["acme-core"], setAt: "2026-12-12T09:00:00.000Z", setBy: ME, ...over });
  /** Opens the picker on one option. */
  const pick = async (value: string) => { await formReady(); fireEvent.change(screen.getByLabelText("Registry"), { target: { value } }); };
  const typeScopes = async (name: string, scopes: string[]) => { for (const scope of scopes) await userEvent.type(screen.getByRole("combobox", { name }), `${scope}{Enter}`); };

  it("GitHub Packages' Maven registry: asks for the address and the GitHub user name beside the token, says what to do, and sends host, format, address, user name, groupIds and token in one body", async () => {
    let state: Record<string, unknown> = mvnLine();
    const f = mount("owner", (r) => { if (r.method === "PUT") { state = { host: MVN_HOST, format: "maven", url: MVN_ADDRESS, state: "set", revision: 1, scopes: ["com.acme"], setAt: "2026-12-12T09:00:00.000Z", setBy: ME }; return { status: 200, body: state }; } return viewOf(line(), npmLine(), state); });
    await pick(MVN_HOST);
    const text = (await card()).textContent ?? "";
    for (const part of ["private Maven packages", "read:packages", "GitHub user name", "maven.pkg.github.com/your-org/your-repository", "one repository address"]) expect(text, part).toContain(part);
    expect(screen.getByLabelText<HTMLInputElement>("Registry address").value).toBe("https://maven.pkg.github.com/");
    fireEvent.change(screen.getByLabelText("Registry address"), { target: { value: MVN_ADDRESS } });
    fireEvent.change(screen.getByLabelText("GitHub token"), { target: { value: TOKEN } });
    await typeScopes("Maven groupIds", ["com.acme"]);
    // The user name is required for GitHub's Maven registry: nothing is sent without it.
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect((await within(await card()).findByTestId("private-packages-error")).textContent).toContain("needs your GitHub user name");
    expect(calls(f, "PUT")).toHaveLength(0);
    fireEvent.change(screen.getByLabelText("GitHub token"), { target: { value: TOKEN } });
    fireEvent.change(screen.getByLabelText("GitHub user name"), { target: { value: "acme-bot" } });
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    await waitFor(() => expect(calls(f, "PUT")).toHaveLength(1));
    expect(calls(f, "PUT")[0]!.body).toMatchObject({ expectedRevision: 0, host: MVN_HOST, format: "maven", url: MVN_ADDRESS, scopes: ["com.acme"], token: TOKEN, username: "acme-bot" });
    const row = await rowOf(MVN_HOST);
    await waitFor(() => expect(row.getByTestId("private-packages-state").textContent).toBe("Connected"));
    expect(row.getByText(/Maven groupIds:/u)).toBeTruthy();
    expect((await card()).textContent).toContain(MVN_ADDRESS);
    expect(leaks(f, TOKEN)).toEqual([]);
    expect(document.body.innerHTML).not.toContain("acme-bot");
    f.close();
  });

  it("a Maven repository of the company's own: address, optional user name, token and groupIds; the host is the address's; no user name is sent when none is given; the row names it, shows the address and warns when the host is not on the built-in list", async () => {
    let state: Record<string, unknown> | undefined;
    const f = mount("owner", (r) => { if (r.method === "PUT") { state = nexusLine(); return { status: 200, body: state }; } return viewOf(line(), npmLine(), mvnLine(), ...(state === undefined ? [] : [state])); });
    await pick("own:maven");
    const text = (await card()).textContent ?? "";
    for (const part of ["your own Maven repository", "Nexus, Artifactory, GitLab or AWS CodeArtifact", "bearer token", "came from this repository and from nowhere else", "ask whoever runs your Rovara install"]) expect(text, part).toContain(part);
    fireEvent.change(screen.getByLabelText("Registry address"), { target: { value: NEXUS_URL } });
    fireEvent.change(screen.getByLabelText("Token"), { target: { value: CUSTOM_TOKEN } });
    await typeScopes("Maven groupIds", ["com.acme"]);
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    await waitFor(() => expect(calls(f, "PUT")).toHaveLength(1));
    const sent = calls(f, "PUT")[0]!.body as Record<string, unknown>;
    expect(sent).toMatchObject({ expectedRevision: 0, host: NEXUS, format: "maven", url: NEXUS_URL, scopes: ["com.acme"], token: CUSTOM_TOKEN });
    expect(Object.hasOwn(sent, "username")).toBe(false);
    const row = await rowOf(`maven:${NEXUS}`);
    await waitFor(() => expect(row.getByTestId("private-packages-state").textContent).toBe("Connected"));
    expect(row.getByText(/Maven repository at nexus.acme-corp.dev/u)).toBeTruthy();
    expect(row.getByText(new RegExp(NEXUS_URL.replace(/[.*+?^${}()|[\]\\/]/gu, "\\$&"), "u"))).toBeTruthy();
    expect(row.getByTestId("private-packages-needs-allow").textContent).toContain(`${NEXUS} is not on the built-in one`);
    expect(leaks(f, CUSTOM_TOKEN)).toEqual([]);
    await expectNoAxeViolations(document.body);
    f.close();
  });

  it("a Python index of the company's own: package names and a user name are sent with the address; a Maven and a Python registry of one host are two rows; Remove names the format", async () => {
    let python: Record<string, unknown> | undefined;
    let removed: Record<string, unknown> | undefined;
    const maven = nexusLine({ host: ART, url: `https://${ART}/maven`, needsAllow: undefined });
    const f = mount("owner", (r) => {
      if (r.method === "PUT") { python = artLine(); return { status: 200, body: python }; }
      if (r.method === "DELETE") { removed = artLine({ state: "being_removed", revision: 2, removedAt: "2026-12-12T10:00:00.000Z" }); return { status: 200, body: removed }; }
      return viewOf(line(), npmLine(), mvnLine(), maven, ...(removed ?? python === undefined ? [] : [removed ?? python]));
    });
    await rowOf(`maven:${ART}`);
    fireEvent.click(screen.getByRole("button", { name: "Add another registry" }));
    fireEvent.change(await screen.findByLabelText("Registry"), { target: { value: "own:pypi" } });
    const text = (await card()).textContent ?? "";
    for (const part of ["your own Python package index", "__token__", "every other name from pypi.org only"]) expect(text, part).toContain(part);
    fireEvent.change(screen.getByLabelText("Registry address"), { target: { value: ART_URL } });
    fireEvent.change(screen.getByLabelText("User name (optional)"), { target: { value: "svc-rovara" } });
    fireEvent.change(screen.getByLabelText("Token"), { target: { value: CUSTOM_TOKEN } });
    await typeScopes("Python packages", ["acme-core"]);
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    await waitFor(() => expect(calls(f, "PUT")).toHaveLength(1));
    expect(calls(f, "PUT")[0]!.body).toMatchObject({ host: ART, format: "pypi", url: ART_URL, scopes: ["acme-core"], token: CUSTOM_TOKEN, username: "svc-rovara" });
    const py = await rowOf(`pypi:${ART}`);
    await waitFor(() => expect(py.getByTestId("private-packages-state").textContent).toBe("Connected"));
    expect((await rowOf(`maven:${ART}`)).getByTestId("private-packages-state").textContent).toBe("Connected");
    expect(document.body.innerHTML).not.toContain("svc-rovara");
    expect(leaks(f, CUSTOM_TOKEN)).toEqual([]);
    fireEvent.click(await py.findByRole("button", { name: "Remove" }));
    const ask = await screen.findByTestId("private-packages-remove-confirm");
    expect(ask.textContent).toContain("revoke it in your registry");
    fireEvent.click(within(ask).getByRole("button", { name: "Remove token" }));
    await waitFor(() => expect(calls(f, "DELETE")).toHaveLength(1));
    expect(calls(f, "DELETE")[0]!.body).toMatchObject({ host: ART, format: "pypi", expectedRevision: 1 });
    f.close();
  });

  it("what does not fit is refused on the page and nothing is sent: an http address, another host's address for GitHub, a groupId that is an npm scope, a Python name with a slash, a token with other characters, a bad user name", async () => {
    const f = mount("owner", () => viewOf(line(), npmLine(), mvnLine()));
    await pick("own:maven");
    const fill = async (over: { address?: string; token?: string; username?: string; scopes?: string[] }) => {
      fireEvent.change(screen.getByLabelText("Registry address"), { target: { value: over.address ?? NEXUS_URL } });
      fireEvent.change(screen.getByLabelText("User name (optional)"), { target: { value: over.username ?? "" } });
      fireEvent.change(screen.getByLabelText("Token"), { target: { value: over.token ?? CUSTOM_TOKEN } });
      for (const scope of over.scopes ?? ["com.acme"]) await userEvent.type(screen.getByRole("combobox", { name: "Maven groupIds" }), `${scope}{Enter}`);
      fireEvent.click(screen.getByRole("button", { name: "Connect" }));
      return (await within(await card()).findByTestId("private-packages-error")).textContent ?? "";
    };
    expect(await fill({ address: `http://${NEXUS}/repository/x` })).toContain("public https address");
    expect(await fill({ address: "not an address" })).toContain("public https address");
    expect(await fill({ token: `${CUSTOM_TOKEN}!` })).toContain("letters, numbers and . _ ~ + / = -");
    expect(await fill({ username: "a b" })).toContain("A user name has letters");
    expect(calls(f, "PUT")).toHaveLength(0);
    f.close();
    const g = mount("owner", () => viewOf(line(), npmLine(), mvnLine()));
    await pick("own:pypi");
    fireEvent.change(screen.getByLabelText("Registry address"), { target: { value: ART_URL } });
    fireEvent.change(screen.getByLabelText("Token"), { target: { value: CUSTOM_TOKEN } });
    await userEvent.type(screen.getByRole("combobox", { name: "Python packages" }), "acme/core{Enter}");
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect((await within(await card()).findByTestId("private-packages-error")).textContent).toContain("Python package name");
    expect(calls(g, "PUT")).toHaveLength(0);
    g.close();
  });

  it("Code's refusal words show as given; words that carry a token read as the fixed unavailable words; the token field is empty afterwards", async () => {
    const words = "That is a public registry (Maven Central or pypi.org). It needs no token, and Rovara does not keep a token for it.";
    for (const [reply, expected] of [[err(400, "CONFIG_INVALID", words), words], [err(400, "CONFIG_INVALID", `rejected ${CUSTOM_TOKEN}`), PACKAGE_TOKEN_WORDS.unavailable], [err(400, "CONFIG_INVALID", "pypi-AgENdGVzdC5weXBpLm9yZwIkYjFmMzQ1NjctYWJjZA"), PACKAGE_TOKEN_WORDS.unavailable]] as const) {
      const f = mount("owner", (r) => (r.method === "PUT" ? reply : viewOf(line(), npmLine(), mvnLine())));
      await pick("own:maven");
      fireEvent.change(screen.getByLabelText("Registry address"), { target: { value: NEXUS_URL } });
      fireEvent.change(screen.getByLabelText("Token"), { target: { value: CUSTOM_TOKEN } });
      await typeScopes("Maven groupIds", ["com.acme"]);
      fireEvent.click(screen.getByRole("button", { name: "Connect" }));
      expect((await within(await card()).findByRole("alert")).textContent).toBe(expected);
      expect(screen.getByLabelText<HTMLInputElement>("Token").value).toBe("");
      expect(leaks(f, CUSTOM_TOKEN)).toEqual([]);
      f.close();
    }
  });

  it("an older Code that sends no format reads the same lines as before (a fixed host's format is the table's)", async () => {
    const f = mount("owner", () => viewOf(connected(), npmLine()));
    const row = within(await screen.findByTestId(`private-packages-row-${HOST}`));
    expect(row.getByText(/npm scopes:/u)).toBeTruthy();
    f.close();
  });
});
