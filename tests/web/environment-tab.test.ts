// @vitest-environment jsdom
// ENV-UI PR1: the project's Environment tab (it replaced the Setup tab). Each test is something a person relies on: they see every repository's status in Code's words, a person who may save edits the install
// script and saves it once over the revision they opened, a member only reads, and every state Code can answer is drawn without a crash.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { projectFixture } from "./support/project-fixture.js";
import { expectNoAxeViolations } from "./support/axe.js";

afterEach(cleanup);
const BASE = "/v1/app/projects/payments";
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const rev = (repo: string, revision: number, install: string[], extra: Record<string, unknown> = {}) => ({
  repo, revision, parent: revision - 1, repoUrl: `https://github.com/acme/${repo}.git`, digest: "a".repeat(64), savedAt: "2026-11-29T12:00:00.000Z", savedBy: { kind: "person", id: "p1" }, via: "person",
  install: install.map(text => ({ text, source: { kind: "person" } })), checks: [{ id: "unit", label: "Unit tests", text: "npm test", kind: "test", source: { kind: "person" } }], ...extra,
});
const NOT_SET_UP = "No setup is saved for this repository yet. Run Get ready to save one.";
const twoRepos = () => ({ repos: [{ repo: "api", state: "set_up", current: rev("api", 3, ["npm ci", "npm run build"]) }, { repo: "web", state: "not_set_up", words: NOT_SET_UP }] });

interface Options { scan?: () => ApiResponse; view?: unknown; canEdit?: boolean; canStart?: boolean; put?: (request: ApiRequest) => ApiResponse; path?: string }
function mount(options: Options = {}) {
  const canEdit = options.canEdit ?? true;
  const state = { view: options.view ?? twoRepos(), puts: [] as ApiRequest[], scans: [] as string[], reads: 0 };
  const f = fakeHost(async request => {
    const path = request.path.split("?")[0]!;
    if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
    if (path === `${BASE}/overview`) return { status: 200, body: projectFixture(canEdit ? {} : { you: { role: "contributor", canStartWork: options.canStart ?? true, canEditSettings: false, canViewSpend: false } }) };
    if (path === "/v1/app/me") return { status: 200, body: meFixture() };
    if (path === `${BASE}/environment` && request.method === "GET") { state.reads += 1; return typeof state.view === "function" ? (state.view as () => ApiResponse)() : { status: 200, body: state.view }; }
    if (path === `${BASE}/environment/scan` && request.method === "GET") { state.scans.push(request.path); return options.scan?.() ?? err(404, "NOT_FOUND", "route not found"); }
    if (path.startsWith(`${BASE}/environment/`) && request.method === "PUT") { state.puts.push(request); return options.put?.(request) ?? { status: 200, body: { repo: "api", revision: 4, digest: "b".repeat(64) } }; }
    return err(404, "NOT_FOUND", "Not found.");
  });
  const query = createQueryClient();
  const element = h(MemoryRouter, { initialEntries: [options.path ?? "/app/projects/payments?tab=environment"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: element }) }), { theme: "light" });
  return { ...f, ...ui, query, state, close() { ui.unmount(); query.clear(); } };
}
const open = async (repo: string) => { fireEvent.click(await screen.findByTestId(`environment-open-${repo}`)); return await screen.findByTestId("install-editor"); };
const typeLines = (text: string) => fireEvent.change(screen.getByTestId("install-text"), { target: { value: text } });

describe("Environment tab: an admin", () => {
  it("sees each repository with its status and Code's words, and the headline counts only saved setups", async () => {
    const f = mount();
    expect(await screen.findByTestId("environment-headline")).toBeTruthy();
    expect(screen.getByTestId("environment-headline").textContent).toBe("1 of 2 repositories have a saved setup.");
    const api = within(screen.getByTestId("environment-repo-api")), web = within(screen.getByTestId("environment-repo-web"));
    expect(api.getByText("Saved")).toBeTruthy();
    expect(screen.getByTestId("environment-detail-api").textContent).toBe("Revision 3. 2 install lines, 1 check.");
    expect(web.getByText("Not set up")).toBeTruthy();
    expect(screen.getByTestId("environment-detail-web").textContent).toBe("No saved setup yet. Use Add install script to save one.");
    expect(screen.queryByText(/Get ready/u)).toBeNull();
    expect(screen.getByRole("tab", { name: "Environment" }).getAttribute("aria-selected")).toBe("true");
    f.close();
  });
  it("edits api's install lines and saves: exactly one PUT over the revision she opened, the checks sent back unchanged, then the table is read again", async () => {
    const f = mount();
    await open("api");
    expect(screen.getByTestId<HTMLTextAreaElement>("install-text").value).toBe("npm ci\nnpm run build");
    typeLines("npm ci\n\n  npm run lint  \n");
    fireEvent.click(screen.getByTestId("install-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(1));
    expect(f.state.puts[0]!.path).toBe(`${BASE}/environment/api`);
    expect(f.state.puts[0]!.body).toEqual({ expectedRevision: 3, install: [{ text: "npm ci" }, { text: "npm run lint" }], checks: [{ id: "unit", label: "Unit tests", text: "npm test", kind: "test" }] });
    expect((await screen.findByTestId("environment-saved")).textContent).toBe("Saved the install script for api as revision 4.");
    await waitFor(() => expect(f.state.reads).toBeGreaterThanOrEqual(2));
    f.close();
  });
  it("keeps what a save is not told about: the places 'no automated tests' says it looked are sent back", async () => {
    const f = mount({ view: { repos: [{ repo: "api", state: "set_up", current: { ...rev("api", 1, ["npm ci"]), checks: [], noAutomatedTests: { at: "2026-11-29T12:00:00.000Z", looked: ["tests_folder", "a_place_from_a_newer_code"] } } }] } });
    await open("api");
    typeLines("npm ci\nnpm run build");
    fireEvent.click(screen.getByTestId("install-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(1));
    expect(f.state.puts[0]!.body).toEqual({ expectedRevision: 1, install: [{ text: "npm ci" }, { text: "npm run build" }], checks: [], noAutomatedTests: { looked: ["tests_folder"] } });
    f.close();
  });
  it("can add the first install script to a repository with none (revision 0, no checks)", async () => {
    const f = mount();
    await open("web");
    typeLines("pnpm install");
    fireEvent.click(screen.getByTestId("install-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(1));
    expect(f.state.puts[0]!.path).toBe(`${BASE}/environment/web`);
    expect(f.state.puts[0]!.body).toEqual({ expectedRevision: 0, install: [{ text: "pnpm install" }], checks: [] });
    f.close();
  });
  it("a save another tab got in first: Code's stale words, her typed lines stay, and Reload reads again without losing them", async () => {
    const STALE = "The Environment changed since you opened it. Reload it and try again.";
    const f = mount({ put: () => err(409, "CHANGE_STALE", STALE) });
    await open("api");
    typeLines("npm ci\nmy own line");
    fireEvent.click(screen.getByTestId("install-save"));
    expect((await screen.findByTestId("install-refused")).textContent).toContain(STALE);
    expect(screen.getByTestId<HTMLTextAreaElement>("install-text").value).toBe("npm ci\nmy own line");
    f.state.view = { repos: [{ repo: "api", state: "set_up", current: rev("api", 4, ["npm ci", "other person"]) }, twoRepos().repos[1]] };
    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect((await screen.findByTestId("install-note")).textContent).toContain("Reloaded. The saved setup is now revision 4; your lines are unchanged.");
    // What the other person saved is shown BEFORE she can save over it.
    expect(screen.getByTestId("install-newer").textContent).toContain("Saved now (revision 4), by someone else:");
    expect(screen.getAllByTestId("newer-line").map(line => line.textContent)).toEqual(["npm ci", "other person"]);
    expect(screen.getByTestId<HTMLTextAreaElement>("install-text").value).toBe("npm ci\nmy own line");
    fireEvent.click(screen.getByTestId("install-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(2));
    expect((f.state.puts[1]!.body as { expectedRevision: number }).expectedRevision).toBe(4);
    f.close();
  });
  it("shows Code's own message under the field when it refuses a line, and keeps the lines", async () => {
    const f = mount({ put: () => err(400, "CONFIG_INVALID", "Line 2 holds something that looks like a secret.") });
    await open("api");
    typeLines("npm ci\nexport TOKEN=abc");
    fireEvent.click(screen.getByTestId("install-save"));
    expect(await screen.findByText("Line 2 holds something that looks like a secret.")).toBeTruthy();
    expect(screen.getByTestId<HTMLTextAreaElement>("install-text").value).toBe("npm ci\nexport TOKEN=abc");
    f.close();
  });
  it("when the answer never comes it says 'Not confirmed', and Check re-reads and finds the save without sending again", async () => {
    const f = mount({ put: () => err(503, "RUNTIME_UNAVAILABLE", "The request's outcome is unknown. Check its status before trying again.") });
    await open("api");
    typeLines("npm ci\nnpm run lint");
    fireEvent.click(screen.getByTestId("install-save"));
    const alert = await screen.findByTestId("install-unknown");
    expect(alert.textContent).toContain("Not confirmed");
    expect(screen.getByTestId<HTMLButtonElement>("install-save").disabled).toBe(true);
    f.state.view = { repos: [{ repo: "api", state: "set_up", current: rev("api", 4, ["npm ci", "npm run lint"]) }, twoRepos().repos[1]] };
    fireEvent.click(within(alert).getByRole("button", { name: "Check" }));
    expect((await screen.findByTestId("environment-saved")).textContent).toBe("Saved the install script for api as revision 4.");
    expect(f.state.puts).toHaveLength(1);
    f.close();
  });
  it("Check on a save that did not happen says so and lets her save again", async () => {
    const f = mount({ put: () => err(503, "RUNTIME_UNAVAILABLE", "x") });
    await open("api");
    typeLines("npm ci");
    fireEvent.click(screen.getByTestId("install-save"));
    fireEvent.click(within(await screen.findByTestId("install-unknown")).getByRole("button", { name: "Check" }));
    expect((await screen.findByTestId("install-checked")).textContent).toBe("It was not saved. Your lines are still here.");
    expect(f.state.puts).toHaveLength(1);
    expect(screen.getByTestId<HTMLButtonElement>("install-save").disabled).toBe(false);
    f.close();
  });
});

describe("Environment tab: a member", () => {
  it("sees the same table, reads the script but cannot edit or save it, and can start a task", async () => {
    const f = mount({ canEdit: false });
    expect((await screen.findByTestId("environment-headline")).textContent).toBe("1 of 2 repositories have a saved setup.");
    expect(screen.queryByTestId("environment-open-web")).toBeNull();
    expect(screen.getByTestId("environment-detail-web").textContent).toBe("No saved setup yet. A project admin can add one.");
    fireEvent.click(screen.getByTestId("environment-open-api"));
    const text = (await screen.findByTestId<HTMLTextAreaElement>("install-text"));
    expect(text.value).toBe("npm ci\nnpm run build");
    expect(text.readOnly).toBe(true);
    expect(screen.queryByTestId("install-save")).toBeNull();
    expect(screen.getByTestId("install-member-note").textContent).toBe("A project admin can change this.");
    expect(screen.getByTestId("environment-start").getAttribute("href")).toBe("/app/projects/payments#start-work");
    expect(f.state.puts).toHaveLength(0);
    f.close();
  });
  it("a viewer who may not start work sees no Start a task", async () => {
    const f = mount({ canEdit: false, canStart: false });
    await screen.findByTestId("environment-headline");
    expect(screen.queryByTestId("environment-start")).toBeNull();
    f.close();
  });
  it("a save Code refuses as forbidden shows Code's sentence and the page reads again", async () => {
    const f = mount({ put: () => err(403, "FORBIDDEN", "Only a project administrator may save the environment.") });
    await open("api");
    typeLines("npm ci");
    const reads = f.state.reads;
    fireEvent.click(screen.getByTestId("install-save"));
    expect((await screen.findByTestId("install-refused")).textContent).toContain("Only a project administrator may save the environment.");
    await waitFor(() => expect(f.state.reads).toBeGreaterThan(reads));
    f.close();
  });
});

describe("Environment tab: every state Code can answer", () => {
  it.each([
    ["unreadable", "Can't read", "The saved setup for this repository could not be read."],
    ["address_changed", "Other address", "This repository is at another address than the one its saved setup was made for."],
    ["too_large", "Too large", "Too many lines together."],
    ["a_state_from_a_newer_code", "Unknown", "Code says something this page does not know."],
  ])("%s: the badge and Code's words are shown, and no script is offered", async (state, label, words) => {
    const f = mount({ view: { repos: [{ repo: "api", state, words }] } });
    const row = within(await screen.findByTestId("environment-repo-api"));
    expect(row.getByText(label)).toBeTruthy();
    expect(screen.getByTestId("environment-detail-api").textContent).toBe(words);
    expect(screen.queryByTestId("environment-open-api")).toBeNull();
    expect(screen.getByTestId("environment-headline").textContent).toBe("No setup is saved yet.");
    f.close();
  });
  it("a project with no repositories says so", async () => {
    const f = mount({ view: { repos: [] } });
    expect((await screen.findByTestId("environment-headline")).textContent).toBe("This project has no repositories.");
    f.close();
  });
  it("a read that fails with nothing shown says so and Try again reads again", async () => {
    let fail = true;
    const f = mount({ view: () => fail ? err(500, "INTERNAL", "x") : { status: 200, body: twoRepos() } });
    expect((await screen.findByTestId("environment-failed")).textContent).toContain("Couldn't read the environment. Try again.");
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect((await screen.findByTestId("environment-headline")).textContent).toContain("saved setup");
    f.close();
  });
  it("a read that fails after one worked keeps the table, says 'Updated HH:MM, reconnecting' and switches the actions off", async () => {
    let fail = false;
    const f = mount({ view: () => fail ? err(500, "INTERNAL", "x") : { status: 200, body: twoRepos() } });
    await screen.findByTestId("environment-headline");
    fail = true;
    await f.query.invalidateQueries({ queryKey: ["environment", "payments"] });
    expect((await screen.findByTestId("environment-stale")).textContent).toMatch(/^Updated \d\d:\d\d, reconnecting$/u);
    expect(screen.getByTestId("environment-repo-api")).toBeTruthy();
    expect(screen.getByTestId<HTMLButtonElement>("environment-open-api").disabled).toBe(true);
    f.close();
  });
  it("a project the person lost access to shows the not-found page and none of its repositories", async () => {
    const f = mount({ view: () => err(404, "PROJECT_NOT_FOUND", "That project doesn't exist, or you can't use it.") });
    await waitFor(() => expect(screen.queryByTestId("environment-tab")).toBeNull());
    expect(screen.queryByTestId("environment-repo-api")).toBeNull();
    f.close();
  });
  it("an old ?tab=setup address opens the Environment tab", async () => {
    const f = mount({ path: "/app/projects/payments?tab=setup" });
    expect(await screen.findByTestId("environment-tab")).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Environment" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.queryByRole("tab", { name: "Setup" })).toBeNull();
    f.close();
  });
  it("has no accessibility violations", async () => {
    const f = mount();
    await screen.findByTestId("environment-headline");
    await expectNoAxeViolations(document.body);
    f.close();
  });
});

const scanned = (state: string, extra: Record<string, unknown> = {}) => ({ status: 200, body: {
  repo: "web", commit: "c".repeat(40), state, scannerVersion: "1", digest: "d".repeat(64), ecosystems: [], versions: [], browserDownloads: [], registries: [], notes: ["System packages were not installed."],
  install: [{ text: "npm ci", source: { kind: "scan", detector: "node", file: "package-lock.json", quote: "package-lock.json" } }, { text: "npm run build", source: { kind: "ci", file: ".github/workflows/ci.yml", quote: "npm run build" } }],
  checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test", source: { kind: "scan", file: "package.json" } }, { id: "lint", label: "Lint", text: "npm run lint", kind: "lint", source: { kind: "scan", file: "package.json" } }],
  ...extra } });
describe("Environment tab: Suggest from repo (the scan)", () => {
  it("fills the editor with what the repository's files say, shows where each line came from, and saves the lines and the checks the person kept over revision 0", async () => {
    const f = mount({ scan: () => scanned("read") });
    await open("web");
    fireEvent.click(screen.getByTestId("install-suggest"));
    await waitFor(() => expect(screen.getByTestId<HTMLTextAreaElement>("install-text").value).toBe("npm ci\nnpm run build"));
    expect(f.state.scans).toEqual([`${BASE}/environment/scan?repo=web`]);
    const lines = screen.getAllByTestId("found-line").map(line => line.textContent);
    expect(lines).toEqual(["npm ci found in package-lock.json", "npm run build from the CI file .github/workflows/ci.yml"]);
    expect(screen.getByTestId("install-found").textContent).toContain("System packages were not installed.");
    typeLines("npm ci\nnpm run build\nnpm run extra");
    fireEvent.click(screen.getByTestId("found-check-lint"));
    fireEvent.click(screen.getByTestId("install-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(1));
    expect(f.state.puts[0]!.path).toBe(`${BASE}/environment/web`);
    expect(f.state.puts[0]!.body).toEqual({ expectedRevision: 0, install: [{ text: "npm ci" }, { text: "npm run build" }, { text: "npm run extra" }], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test" }] });
    f.close();
  });
  it("a partial read still fills what it found and says, in Code's words, that it is only part", async () => {
    const f = mount({ scan: () => scanned("partial", { words: "Rovara could only read part of this repository." }) });
    await open("web");
    fireEvent.click(screen.getByTestId("install-suggest"));
    expect((await screen.findByTestId("install-suggest-state")).textContent).toBe("Rovara could only read part of this repository.");
    expect(screen.getByTestId<HTMLTextAreaElement>("install-text").value).toBe("npm ci\nnpm run build");
    f.close();
  });
  it("an unavailable read fills nothing and shows Code's words", async () => {
    const f = mount({ scan: () => scanned("unavailable", { words: "Rovara could not read this repository just now.", install: [], checks: [] }) });
    await open("web");
    fireEvent.click(screen.getByTestId("install-suggest"));
    expect((await screen.findByTestId("install-suggest-state")).textContent).toBe("Rovara could not read this repository just now.");
    expect(screen.getByTestId<HTMLTextAreaElement>("install-text").value).toBe("");
    expect(screen.queryByTestId("install-found")).toBeNull();
    f.close();
  });
  it("a state it does not know reads as unavailable, never a crash", async () => {
    const f = mount({ scan: () => scanned("a_state_from_a_newer_code", { install: [], checks: [] }) });
    await open("web");
    fireEvent.click(screen.getByTestId("install-suggest"));
    expect(await screen.findByTestId("install-suggest-state")).toBeTruthy();
    f.close();
  });
  it("a Code that does not serve the scan: the action goes away and the editor still works", async () => {
    const f = mount({ scan: () => err(404, "ROUTE_NOT_SERVED", "This information is not available yet.") });
    await open("web");
    fireEvent.click(screen.getByTestId("install-suggest"));
    await waitFor(() => expect(screen.queryByTestId("install-suggest")).toBeNull());
    expect(screen.queryByTestId("install-suggest-failed")).toBeNull();
    typeLines("make setup");
    expect(screen.getByTestId<HTMLButtonElement>("install-save").disabled).toBe(false);
    f.close();
  });
  it("another failure says so and keeps the action so she can try again", async () => {
    const f = mount({ scan: () => err(502, "CODE_UNREADABLE", "The environment could not be read.") });
    await open("web");
    fireEvent.click(screen.getByTestId("install-suggest"));
    expect((await screen.findByTestId("install-suggest-failed")).textContent).toContain("The environment could not be read.");
    expect(screen.getByTestId("install-suggest")).toBeTruthy();
    f.close();
  });
  it("is offered only to a person who may save, and only for a repository with no saved setup", async () => {
    const member = mount({ canEdit: false, scan: () => scanned("read") });
    await screen.findByTestId("environment-headline");
    fireEvent.click(screen.getByTestId("environment-open-api"));
    await screen.findByTestId("install-editor");
    expect(screen.queryByTestId("install-suggest")).toBeNull();
    member.close();
    const admin = mount({ scan: () => scanned("read") });
    await open("api");
    expect(screen.queryByTestId("install-suggest")).toBeNull();
    expect(admin.state.scans).toHaveLength(0);
    admin.close();
  });
});

describe("Environment tab: review fixes (F1-F7)", () => {
  it("'Use these lines' puts the newer saved lines into the editor, and the save is then over that revision", async () => {
    const f = mount({ put: request => (request.body as { expectedRevision: number }).expectedRevision === 3 ? err(409, "CHANGE_STALE", "changed") : { status: 200, body: { repo: "api", revision: 5, digest: "b".repeat(64) } } });
    await open("api");
    typeLines("my line");
    fireEvent.click(screen.getByTestId("install-save"));
    await screen.findByTestId("install-refused");
    f.state.view = { repos: [{ repo: "api", state: "set_up", current: rev("api", 4, ["npm ci", "other person"]) }, twoRepos().repos[1]] };
    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    await screen.findByTestId("install-newer");
    fireEvent.click(screen.getByTestId("install-use-newer"));
    expect(screen.getByTestId<HTMLTextAreaElement>("install-text").value).toBe("npm ci\nother person");
    fireEvent.click(screen.getByTestId("install-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(2));
    expect(f.state.puts[1]!.body).toMatchObject({ expectedRevision: 4, install: [{ text: "npm ci" }, { text: "other person" }] });
    f.close();
  });
  it("a Reload whose read fails says so and keeps the button; a Check whose read fails says so and sends nothing", async () => {
    const f = mount({ put: () => err(409, "CHANGE_STALE", "changed") });
    await open("api");
    typeLines("my line");
    fireEvent.click(screen.getByTestId("install-save"));
    await screen.findByTestId("install-refused");
    f.state.view = () => err(500, "INTERNAL", "x") as never;
    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect((await screen.findByTestId("install-trouble")).textContent).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reload" })).toBeTruthy();
    expect(f.state.puts).toHaveLength(1);
    f.close();
    const g = mount({ put: () => err(503, "RUNTIME_UNAVAILABLE", "x") });
    await open("api");
    typeLines("my line");
    fireEvent.click(screen.getByTestId("install-save"));
    const alert = await screen.findByTestId("install-unknown");
    g.state.view = () => err(500, "INTERNAL", "x") as never;
    fireEvent.click(within(alert).getByRole("button", { name: "Check" }));
    expect((await screen.findByTestId("install-trouble")).textContent).toBeTruthy();
    expect(screen.getByTestId("install-unknown")).toBeTruthy();
    expect(g.state.puts).toHaveLength(1);
    g.close();
  });
  it("shows a saved repository's checks in the drawer, and tells a hand-add that no checks will be saved", async () => {
    const f = mount();
    await open("api");
    expect(screen.getByTestId("install-checks").textContent).toContain("Unit tests: npm test");
    expect(screen.queryByTestId("install-no-checks")).toBeNull();
    f.close();
    const g = mount();
    await open("web");
    expect(screen.getByTestId("install-no-checks").textContent).toBe("No checks will be saved; tasks run no checks for this repository.");
    g.close();
  });
  it("an unavailable scan with no words from Code says it could not read the repository, not 'only part'", async () => {
    const f = mount({ scan: () => ({ status: 200, body: { repo: "web", state: "unavailable", install: [], checks: [], notes: [] } }) });
    await open("web");
    fireEvent.click(screen.getByTestId("install-suggest"));
    expect((await screen.findByTestId("install-suggest-state")).textContent).toBe("Rovara couldn't read this repository.");
    f.close();
  });
});
