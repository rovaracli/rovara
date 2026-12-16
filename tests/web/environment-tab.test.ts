// @vitest-environment jsdom
// ENV-UI PR1: the project's Environment tab (it replaced the Setup tab). Each test is something a person relies on: they see every repository's status in Code's words, a person who may save edits the install
// script and saves it once over the revision they opened, a member only reads, and every state Code can answer is drawn without a crash.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { AppNavSchema } from "@agentx/contracts/web";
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

interface Options { latestSetup?: unknown; message?: (request: ApiRequest) => ApiResponse; run?: unknown; journal?: unknown; start?: () => ApiResponse; stop?: () => ApiResponse; scan?: () => ApiResponse; view?: unknown; canEdit?: boolean; canStart?: boolean; put?: (request: ApiRequest) => ApiResponse; path?: string; skip?: (request: ApiRequest) => ApiResponse; nav?: unknown; extra?: (request: ApiRequest) => ApiResponse | undefined }
function mount(options: Options = {}) {
  const canEdit = options.canEdit ?? true;
  const state = { view: options.view ?? twoRepos(), run: options.run, skips: [] as ApiRequest[], puts: [] as ApiRequest[], scans: [] as string[], starts: [] as ApiRequest[], stops: [] as ApiRequest[], messages: [] as ApiRequest[], journals: [] as string[], reads: 0 };
  const f = fakeHost(async request => {
    const path = request.path.split("?")[0]!;
    if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
    // U1: the latest task's setup comes with the project's tasks (their own read), no longer with the frame.
    if (path === `${BASE}/tasks`) return { status: 200, body: { running: [], ...(options.latestSetup === undefined ? {} : { latestSetup: options.latestSetup }) } };
    if (path.startsWith(`${BASE}/overview`)) return { status: 200, body: { ...projectFixture(canEdit ? {} : { you: { role: "contributor", canStartWork: options.canStart ?? true, canEditSettings: false, canViewSpend: false } }), ...(options.latestSetup === undefined ? {} : { latestSetup: options.latestSetup }) } };
    if (path === "/v1/app/me") return { status: 200, body: meFixture() };
    if (path === `${BASE}/environment` && request.method === "GET") { state.reads += 1; return typeof state.view === "function" ? (state.view as () => ApiResponse)() : { status: 200, body: state.view }; }
    if (path === `${BASE}/environment/scan` && request.method === "GET") { state.scans.push(request.path); return options.scan?.() ?? err(404, "NOT_FOUND", "route not found"); }
    if (path === `${BASE}/environment/session` && request.method === "GET") return state.run === undefined ? err(404, "NOT_FOUND", "route not found") : typeof state.run === "function" ? (state.run as () => ApiResponse)() : { status: 200, body: state.run };
    if (path === `${BASE}/environment/session` && request.method === "POST") { state.starts.push(request); return options.start?.() ?? { status: 200, body: { sessionId: "s1", taskId: "t1" } }; }
    if (path === `${BASE}/environment/session/stop` && request.method === "POST") { state.stops.push(request); return options.stop?.() ?? { status: 200, body: { ...(state.run as object), status: "stopped" } }; }
    if (path === `${BASE}/environment/session/skip` && request.method === "POST") { state.skips.push(request); return options.skip?.(request) ?? { status: 200, body: { repo: (request.body as { repo: string }).repo, skipped: (request.body as { skipped: boolean }).skipped } }; }
    const extra = options.extra?.(request);
    if (extra !== undefined) return extra;
    if (path === `${BASE}/environment/session/message` && request.method === "POST") { state.messages.push(request); return options.message?.(request) ?? { status: 200, body: { state: "delivered" } }; }
    if (path === `${BASE}/environment/session/journal`) { state.journals.push(request.path); return { status: 200, body: options.journal ?? { entries: [], hosts: [] } }; }
    if (path.startsWith(`${BASE}/environment/`) && request.method === "PUT") { state.puts.push(request); return options.put?.(request) ?? { status: 200, body: { repo: decodeURIComponent(path.split("/").pop()!), revision: ((request.body as { expectedRevision: number }).expectedRevision) + 1, digest: "b".repeat(64) } }; }
    return err(404, "NOT_FOUND", "Not found.");
  });
  const query = createQueryClient();
  if (options.nav !== undefined) query.setQueryData(["nav"], options.nav);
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
    expect(screen.getByTestId("environment-detail-api").textContent).toBe("Revision 3. 2 install lines and 1 check saved with this script.");
    expect(web.getByText("Not saved")).toBeTruthy();
    expect(screen.getByTestId("environment-detail-web").textContent).toBe("No saved setup yet. Use Add install script to save one.");
    expect(screen.queryByText(/Get ready/u)).toBeNull();
    expect(screen.getByRole("tab", { name: "Setup" }).getAttribute("aria-selected")).toBe("true");
    // The Setup capabilities' "Add <secret>" link goes here (#project-secrets): the secrets section exists on this tab.
    expect(document.getElementById("project-secrets")).not.toBeNull();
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
  it("?tab=setup opens the Setup tab, which holds the environment (one-plan C.3)", async () => {
    const f = mount({ path: "/app/projects/payments?tab=setup" });
    expect(await screen.findByTestId("environment-tab")).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Setup" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.queryByRole("tab", { name: "Environment" })).toBeNull();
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
    // A long command wraps inside the drawer instead of running past its edge.
    for (const code of screen.getByTestId("install-found").querySelectorAll("code")) { expect(code.style.overflowWrap).toBe("anywhere");expect(code.style.whiteSpace).toBe("pre-wrap"); }
    expect(screen.getByTestId("install-found").querySelectorAll("code").length).toBeGreaterThan(0);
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

// ---- ENV-UI PR2: the Get ready run on the Environment tab (Code API 1.10 `environment.session`)
const lineOf = (text: string, kind = "scan", file = "package-lock.json") => ({ text, source: { kind, file } });
const runRepo = (repo: string, key: string, extra: Record<string, unknown> = {}) => ({
  repo, startedFrom: "scan", readiness: { key, words: key === "ready" ? "Ready" : key === "works_with_limits" ? "Works with limits" : key === "needs_you" ? "Needs you" : key === "failed" ? "Could not get ready" : "Getting ready", detail: `Code's detail for ${key}.` },
  outcome: key === "ready" ? "ok" : undefined, verified: key === "ready", asks: [], notes: [], aiCents: 0,
  draft: { install: [lineOf("npm ci"), lineOf("npm run build", "ci", ".github/workflows/ci.yml")], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test", result: { status: "passed", seconds: 12 }, source: { kind: "scan", file: "package.json" } }] },
  ...extra,
});
const runView = (status: string, repos: unknown[], extra: Record<string, unknown> = {}) => ({
  status, sessionId: "s1", taskId: "t1", startedAt: "2026-11-29T13:00:00.000Z", todos: [{ id: "scan", label: "Read each repository's own files and CI", state: "done" }, { id: "install:api", label: "Run the install lines of api", state: "done" }, { id: "verify:api", label: "Check api on a clean copy", state: "done" }, { id: "install:web", label: "Run the install lines of web", state: status === "running" ? "doing" : "skipped" }, { id: "report", label: "Report what is ready", state: "todo" }],
  repos, cost: { aiCents: 0 }, ...extra,
});
const draftFixture = () => runView("done", [runRepo("api", "ready"), runRepo("web", "works_with_limits", { notes: ["System packages were not installed."] })]);

describe("Environment tab: the Get ready run", () => {
  it("shows the finished run: to-dos, each repository in Code's words, the proposed lines with where each came from, and the commands' checks", async () => {
    const f = mount({ run: draftFixture() });
    expect((await screen.findByTestId("run-todo-count")).textContent).toBe("3 of 5 steps done, 1 skipped");
    // One status (Batch 1205G): the headline says the result; the old "The run finished." line is not drawn over it.
    expect(screen.queryByTestId("run-status")).toBeNull();
    const api = within(screen.getByTestId("run-repo-api"));
    expect(api.getByText("Ready")).toBeTruthy();
    expect(api.getByText("Code's detail for ready.")).toBeTruthy();
    expect(screen.getByTestId("run-draft-api").textContent).toContain("npm ci found in package-lock.json");
    expect(screen.getByTestId("run-draft-api").textContent).toContain("npm run build from the CI file .github/workflows/ci.yml");
    expect(screen.getByTestId("run-draft-api").textContent).toContain("passed (took 12 s)");
    expect(within(screen.getByTestId("run-repo-web")).getByText("Works with limits")).toBeTruthy();
    expect(screen.getByTestId("run-repo-web").textContent).toContain("System packages were not installed.");
    f.close();
  });
  it("Save sends one PUT per repository, each over the revision she has now, with the draft's lines and checks and nothing of their sources", async () => {
    const f = mount({ run: draftFixture() });
    expect((await screen.findByRole("button", { name: "Save api and web" }))).toBeTruthy();
    fireEvent.click(screen.getByTestId("run-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(2));
    const bodies = Object.fromEntries(f.state.puts.map(put => [put.path.split("/").pop()!, put.body]));
    const draft = { install: [{ text: "npm ci" }, { text: "npm run build" }], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test" }] };
    expect(bodies).toEqual({ api: { expectedRevision: 3, ...draft }, web: { expectedRevision: 0, ...draft } });
    f.close();
  });
  it("after saving, a repository whose saved revision holds the draft says Saved and offers no Save", async () => {
    const f = mount({ run: draftFixture() });
    f.state.view = { repos: [{ repo: "api", state: "set_up", current: { ...rev("api", 4, ["npm ci", "npm run build"]), checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test" }] } }, { repo: "web", state: "not_set_up", words: NOT_SET_UP }] };
    await screen.findByTestId("run-repo-api");
    await f.query.invalidateQueries({ queryKey: ["environment", "payments"] });
    expect((await screen.findByTestId("run-saved-api")).textContent).toBe("Saved");
    expect(screen.queryByTestId("run-saved-web")).toBeNull();
    expect(screen.getByRole("button", { name: "Save web" })).toBeTruthy();
    f.close();
  });
  it("one repository refused as stale: the others still save, it says 'Saved 1 of 2' with Code's words, and the refused one is never marked Saved", async () => {
    const STALE = "The Environment changed since you opened it. Reload it and try again.";
    const f = mount({ run: draftFixture(), put: request => request.path.endsWith("/api") ? err(409, "CHANGE_STALE", STALE) : { status: 200, body: { repo: "web", revision: 1, digest: "b".repeat(64) } } });
    fireEvent.click(await screen.findByTestId("run-save"));
    expect((await screen.findByTestId("run-newer-api")).textContent).toContain(STALE);
    expect(screen.getByText("Saved 1 of 2.")).toBeTruthy();
    expect(screen.queryByTestId("run-saved-api")).toBeNull();
    expect(f.state.puts).toHaveLength(2);
    f.close();
  });
  it("Review opens the draft in the editor with its sources; her edit is saved over the revision she has, with the draft's checks", async () => {
    const f = mount({ run: draftFixture() });
    fireEvent.click(await screen.findByTestId("run-review-api"));
    await screen.findByTestId("install-editor");
    expect(screen.getByTestId<HTMLTextAreaElement>("install-text").value).toBe("npm ci\nnpm run build");
    expect(screen.getAllByTestId("found-line")).toHaveLength(2);
    typeLines("npm ci\nnpm run build\nnpm run extra");
    fireEvent.click(screen.getByTestId("install-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(1));
    expect(f.state.puts[0]!.body).toEqual({ expectedRevision: 3, install: [{ text: "npm ci" }, { text: "npm run build" }, { text: "npm run extra" }], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test" }] });
    f.close();
  });
  it("a member sees the run and 'Waiting for a project admin to save.', with no Save, Review, Get ready or Stop", async () => {
    const f = mount({ canEdit: false, run: draftFixture() });
    expect((await screen.findByTestId("run-waiting")).textContent).toBe("Waiting for a project admin to save.");
    for (const id of ["run-save", "run-review-api", "environment-get-ready", "run-stop"]) expect(screen.queryByTestId(id)).toBeNull();
    expect(screen.getByTestId("run-repo-api")).toBeTruthy();
    f.close();
  });
  it("while it runs there is Stop and no Save; Stop is sent once with its own request id; Get ready cannot be pressed again", async () => {
    const f = mount({ run: runView("running", [runRepo("api", "ready"), runRepo("web", "getting_ready", { draft: undefined })]) });
    expect((await screen.findByTestId("run-status")).textContent).toBe("Rovara is getting this project ready.");
    expect(screen.queryByTestId("run-save")).toBeNull();
    expect(screen.getByTestId<HTMLButtonElement>("environment-get-ready").disabled).toBe(true);
    fireEvent.click(screen.getByTestId("run-stop"));
    await waitFor(() => expect(f.state.stops).toHaveLength(1));
    expect((f.state.stops[0]!.body as { requestId: string }).requestId).toMatch(/^[0-9a-f-]{36}$/u);
    f.close();
  });
  it("Get ready sends one start with a fresh request id; with or without a saved repository the one label is 'Get ready'", async () => {
    const f = mount({ run: runView("none", []) });
    const button = await screen.findByTestId("environment-get-ready");
    expect(button.textContent).toBe("Get ready");
    fireEvent.click(button);
    await waitFor(() => expect(f.state.starts).toHaveLength(1));
    expect(f.state.starts[0]!.path).toBe(`${BASE}/environment/session`);
    expect((f.state.starts[0]!.body as { requestId: string }).requestId).toMatch(/^[0-9a-f-]{36}$/u);
    expect(screen.queryByTestId("run-panel")).toBeNull();
    f.close();
    const first = mount({ run: runView("none", []), view: { repos: [{ repo: "web", state: "not_set_up", words: NOT_SET_UP }] } });
    expect((await screen.findByTestId("environment-get-ready")).textContent).toBe("Get ready");
    first.close();
  });
  it("a start Code refuses shows Code's words", async () => {
    const BUSY = "Rovara is already getting this project ready.";
    const f = mount({ run: runView("none", []), start: () => err(409, "WORKSPACE_BUSY", BUSY) });
    fireEvent.click(await screen.findByTestId("environment-get-ready"));
    expect((await screen.findByTestId("environment-start-failed")).textContent).toBe(BUSY);
    f.close();
  });
  const GH = "npm.pkg.github.com";
  const WHY = "Read and edit only: needs a package token for @acme (GitHub Packages). Add one at Admin, Connections, Private packages.";
  const tokenAsk = (extra: Record<string, unknown> = {}) => ({ kind: "token", host: GH, scopes: ["@acme"], detail: "missing", why: WHY, ...extra });
  const pending = (skipped: boolean, extra: Record<string, unknown> = {}) => ({ kind: "package_token", host: GH, scopes: ["@acme"], detail: "missing", skipped, words: "Pending: package token (GitHub Packages)", ...extra });
  const waiting = (skipped = false, ask: Record<string, unknown> = {}) => runRepo("api", "needs_you", { asks: [tokenAsk(ask)], pending: [pending(skipped)] });
  const ME = "a".repeat(64);
  const adminNav = (role: string) => AppNavSchema.parse({ me: { developerId: ME, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features: { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false } });
  const REGISTRIES = "/v1/app/company/package-registries";
  const FAKE_TOKEN = "ghp" + "_ThisIsAFakeTokenForTestsOnly0123456789";
  const registriesExtra = (request: ApiRequest): ApiResponse | undefined => {
    if (request.path !== REGISTRIES) return undefined;
    return request.method === "GET" ? { status: 200, body: { registries: [{ host: GH, state: "not_set", revision: 0, scopes: [] }] } } : { status: 200, body: { host: GH, state: "set", revision: 1, scopes: ["@acme"], setAt: "2026-11-30T12:00:00.000Z", setBy: ME } };
  };

  it("a package token a repository waits for is said in Code's words once (not the generic token sentence), with where to add it; a member is told to ask an admin", async () => {
    const f = mount({ run: runView("done", [waiting()]) });
    const ask = await screen.findByTestId("run-ask");
    expect(ask.textContent).toContain(WHY);
    expect(ask.textContent).not.toContain("A token for a private package registry is needed.");
    expect(screen.getByTestId("run-ask-admin").textContent).toContain("Ask a company admin to add a package token");
    f.close();
  });
  it("an older Code (prod 1.12 today: no `pending`, or an ask with no detail) draws the plain ask: no Skip, no Try again, no form, no crash", async () => {
    const noPending = mount({ run: runView("done", [runRepo("api", "needs_you", { asks: [tokenAsk()], pending: [] })]), nav: adminNav("owner"), extra: registriesExtra });
    expect((await screen.findByTestId("run-ask")).textContent).toContain("A token for a private package registry is needed.");
    expect(screen.queryByTestId("run-ask-skip-api")).toBeNull();
    expect(screen.queryByTestId("run-ask-try-again-api")).toBeNull();
    expect(screen.queryByTestId("package-token-inline")).toBeNull();
    noPending.close();
    const noDetail = mount({ run: runView("done", [runRepo("api", "needs_you", { asks: [{ kind: "token", host: GH }] })]), nav: adminNav("owner"), extra: registriesExtra });
    expect((await screen.findByTestId("run-ask")).textContent).toContain("A token for a private package registry is needed.");
    expect(screen.queryByTestId("run-ask-skip-api")).toBeNull();
    noDetail.close();
  });
  it("Skip for now is kept by Code: one POST, and the skipped line comes from Code's read (a reload shows it), with the Environment tab saying what the repository waits for", async () => {
    const f = mount({ run: runView("done", [waiting()]), view: { repos: [{ repo: "api", state: "not_set_up", words: NOT_SET_UP, pending: [pending(false)] }] }, skip: request => { f.state.run = runView("done", [waiting((request.body as { skipped: boolean }).skipped)]); return { status: 200, body: { repo: "api", skipped: (request.body as { skipped: boolean }).skipped } }; } });
    expect((await screen.findByTestId("environment-pending-api")).textContent).toBe("Pending: package token (GitHub Packages)");
    fireEvent.click(await screen.findByTestId("run-ask-skip-api"));
    expect((await screen.findByTestId("run-ask-skipped-api")).textContent).toContain("Not tested (no package token)");
    expect(f.state.skips.map(request => request.body)).toEqual([{ repo: "api", skipped: true }]);
    // Taking it back reopens the ask, kept the same way.
    fireEvent.click(screen.getByTestId("run-ask-reopen-api"));
    expect((await screen.findByTestId("run-ask")).textContent).toContain(WHY);
    expect(f.state.skips.map(request => request.body)).toEqual([{ repo: "api", skipped: true }, { repo: "api", skipped: false }]);
    f.close();
  });
  it("after a reload the skip is still there: a run whose read says skipped draws the skipped line at once, with no click", async () => {
    const f = mount({ run: runView("done", [waiting(true)]) });
    expect((await screen.findByTestId("run-ask-skipped-api")).textContent).toContain("Not tested (no package token)");
    expect(screen.queryByTestId("run-ask")).toBeNull();
    expect(f.state.skips).toEqual([]);
    f.close();
  });
  it("a refused skip is said beside the button, in Code's words", async () => {
    const f = mount({ run: runView("done", [waiting()]), skip: () => err(400, "CONFIG_INVALID", "That repository is not waiting for a package token in the project's last run.") });
    fireEvent.click(await screen.findByTestId("run-ask-skip-api"));
    await waitFor(() => expect(screen.getAllByRole("alert").map(node => node.textContent).join(" ")).toContain("not waiting for a package token"));
    f.close();
  });
  it("another registry gets no token form: Rovara can't store its tokens yet, with Skip for now; a stored token that was not usable here is replaced from the same button, with no \"contact us\"", async () => {
    const other = mount({ run: runView("done", [waiting(false, { host: "npm.corp.example.com", why: "Read and edit only: needs a package token for @corp (npm.corp.example.com). Add one at Admin, Connections, Private packages." })]), nav: adminNav("owner") });
    expect((await screen.findByTestId("run-ask-other-registry")).textContent).toBe("Rovara can't store tokens for this registry yet. Skip it for now: tasks still read and edit this repository.");
    expect(screen.queryByTestId("package-token-inline")).toBeNull();
    expect(screen.queryByTestId("run-ask-admin")).toBeNull();
    expect(screen.getByTestId("run-ask-skip-api")).toBeTruthy();
    other.close();
    const unused = mount({ run: runView("done", [waiting(false, { detail: "unused", why: "Read and edit only: Rovara could not use the stored package token for @acme (GitHub Packages) on this repository, so it was not installed or tested. Contact us if this looks wrong." })]), nav: adminNav("owner"), extra: registriesExtra });
    const askText = (await screen.findByTestId("run-ask")).textContent ?? "";
    expect(askText).toContain("could not use the stored package token");
    expect(askText).not.toContain("Contact us");
    // A saved token that was not usable here is replaced from the same button: the card opens only when it is pressed.
    expect(screen.queryByTestId("package-token-inline")).toBeNull();
    expect(screen.queryByTestId("run-ask-other-registry")).toBeNull();
    fireEvent.click(screen.getByTestId("run-ask-token-api"));
    expect(screen.getByTestId("run-ask-token-api").textContent).toBe("Hide the token form");
    await screen.findByTestId("package-token-inline");
    unused.close();
  });
  it("an admin adds the token right there, then Try again re-runs ONLY this repository (repos + only on the start), shows it is working, and says a refusal beside the button", async () => {
    let refuse = true;
    const f = mount({ run: runView("done", [waiting(), runRepo("web", "failed", { draft: undefined })], { continue: { available: true, repos: ["api", "web"] } }), nav: adminNav("owner"), extra: registriesExtra, start: () => (refuse ? err(409, "WORKSPACE_BUSY", "Rovara is already getting this project ready.") : { status: 200, body: { sessionId: "s2", taskId: "t2", repos: [{ repo: "api" }], carried: [{ repo: "web" }] } }) });
    fireEvent.click(await screen.findByTestId("run-ask-token-api"));
    await screen.findByTestId("package-token-inline");
    fireEvent.change(await screen.findByLabelText("GitHub token"), { target: { value: FAKE_TOKEN } });
    await userEvent.type(screen.getByRole("combobox", { name: "npm scopes" }), "@acme{Enter}");
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    const again = await screen.findByTestId("run-ask-try-again-api");
    expect(screen.queryByTestId("run-ask-skip-api")).toBeNull();
    fireEvent.click(again);
    await waitFor(() => expect(f.state.starts).toHaveLength(1));
    expect(f.state.starts[0]!.body).toMatchObject({ continueOf: "t1", repos: ["api"], only: true });
    expect((await screen.findByTestId("run-ask-try-failed-api")).textContent).toBe("Rovara is already getting this project ready.");
    // The Continue bar does not repeat the refusal of a Try again, and the button works again (a second press is a new request).
    expect(screen.queryByTestId("run-continue-failed")).toBeNull();
    refuse = false;
    fireEvent.click(screen.getByTestId("run-ask-try-again-api"));
    await waitFor(() => expect(f.state.starts).toHaveLength(2));
    expect(f.state.starts[1]!.body).toMatchObject({ continueOf: "t1", repos: ["api"], only: true });
    expect((f.state.starts[1]!.body as { requestId: string }).requestId).not.toBe((f.state.starts[0]!.body as { requestId: string }).requestId);
    f.close();
  });
  it("the Environment 'Private packages' card lists the stored registries with Replace and Remove, and 'Add another registry' saves npmjs.com by its own host (the token only in that one request)", async () => {
    const NPMJS = "registry.npmjs.org", NPM_TOKEN = ["npm", "_", "q".repeat(36)].join("");
    const puts: ApiRequest[] = [];
    const extra = (request: ApiRequest): ApiResponse | undefined => {
      if (request.path !== REGISTRIES) return undefined;
      if (request.method === "GET") return { status: 200, body: { registries: [{ host: GH, state: "set", revision: 2, scopes: ["@acme"], setAt: "2026-11-30T12:00:00.000Z", setBy: ME }, { host: NPMJS, state: "not_set", revision: 0, scopes: [] }] } };
      puts.push(request);
      return { status: 200, body: { host: NPMJS, state: "set", revision: 1, scopes: ["@acme-npm"], setAt: "2026-11-30T12:05:00.000Z", setBy: ME } };
    };
    const f = mount({ run: runView("done", [waiting(false, { detail: "unused", why: "Read and edit only: Rovara could not use the stored package token for @acme (GitHub Packages) on this repository, so it was not installed or tested." })], { continue: { available: true, repos: ["api"] } }), nav: adminNav("owner"), extra });
    fireEvent.click(await screen.findByTestId("run-ask-token-api"));
    const card = within(await screen.findByTestId("package-token-inline"));
    const github = within(await screen.findByTestId(`private-packages-row-${GH}`));
    expect(github.getByText(/GitHub Packages/u)).toBeTruthy();
    expect(github.getByRole("button", { name: "Replace" })).toBeTruthy();
    expect(github.getByRole("button", { name: "Remove" })).toBeTruthy();
    fireEvent.click(card.getByRole("button", { name: "Add another registry" }));
    fireEvent.change(await card.findByLabelText("npm token"), { target: { value: NPM_TOKEN } });
    await userEvent.type(card.getByRole("combobox", { name: "npm scopes" }), "@acme-npm{Enter}");
    fireEvent.click(card.getByRole("button", { name: "Connect" }));
    await screen.findByTestId("run-ask-try-again-api");
    expect(puts).toHaveLength(1);
    expect(puts[0]!.body).toMatchObject({ host: NPMJS, expectedRevision: 0, scopes: ["@acme-npm"], token: NPM_TOKEN });
    expect(document.body.innerHTML).not.toContain(NPM_TOKEN);
    f.close();
  });
  it("Try again is disabled while a press is in flight (a double press sends one start) and is not offered while a run is going", async () => {
    const f = mount({ run: runView("done", [waiting()], { continue: { available: true, repos: ["api"] } }), nav: adminNav("owner"), extra: registriesExtra });
    fireEvent.click(await screen.findByTestId("run-ask-token-api"));
    await screen.findByTestId("package-token-inline");
    fireEvent.change(await screen.findByLabelText("GitHub token"), { target: { value: FAKE_TOKEN } });
    await userEvent.type(screen.getByRole("combobox", { name: "npm scopes" }), "@acme{Enter}");
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    const again = await screen.findByTestId("run-ask-try-again-api");
    fireEvent.click(again);
    fireEvent.click(again);
    await waitFor(() => expect(f.state.starts.length).toBeGreaterThanOrEqual(1));
    expect(f.state.starts).toHaveLength(1);
    f.close();
    const running = mount({ run: runView("running", [waiting()]), nav: adminNav("owner"), extra: registriesExtra });
    await screen.findByTestId("run-ask");
    expect(screen.queryByTestId("run-ask-skip-api")).toBeNull();
    expect(screen.queryByTestId("run-ask-try-again-api")).toBeNull();
    running.close();
  });
  it("what needs a person is named by kind and nothing is saved for it; a failed repository offers no Save and the run's stop words are Code's", async () => {
    const f = mount({ run: runView("failed", [runRepo("api", "needs_you", { asks: [{ kind: "token", name: "NPM_TOKEN", host: "registry.example" }] }), runRepo("web", "failed", { draft: undefined })], { failure: "The run ended early.", cost: { aiCents: 120 } }) });
    expect((await screen.findByTestId("run-ask")).textContent).toBe("A token for a private package registry is needed. NPM_TOKEN (registry.example)");
    expect(screen.getByTestId("run-stop-words").textContent).toBe("The run ended early.");
    expect(screen.getByTestId("run-cost").textContent).toBe("AI used so far: $1.20");
    expect(screen.queryByTestId("run-save")).toBeNull();
    expect(screen.queryByTestId("run-review-api")).toBeNull();
    f.close();
  });
  it("the Terminal view shows the commands the run ran, read only, with terminal escapes removed, and reads them once (a finished run is read once for what it says is needed, and opening the view asks nothing more)", async () => {
    const f = mount({ run: draftFixture(), journal: { entries: [{ n: 1, command: "npm ci", exitCode: 0, tail: "\u001b[32madded 12 packages\u001b[0m" }, { n: 2, command: "npm test", exitCode: 1, tail: "1 failed" }], hosts: [] } });
    await screen.findByTestId("run-terminal");
    await waitFor(() => expect(f.state.journals).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: "Show commands" }));
    const commands = await screen.findAllByTestId("run-command");
    expect(f.state.journals).toHaveLength(1);
    expect(commands.map(one => one.textContent)).toEqual(["$ npm ciadded 12 packagesExit code 0", "$ npm test1 failedExit code 1"]);
    expect(within(screen.getByTestId("run-terminal")).queryAllByRole("textbox")).toHaveLength(0);
    f.close();
  });
  it("an older Code that does not serve the run: no Get ready, no run panel, and the table still works", async () => {
    const f = mount();
    await screen.findByTestId("environment-headline");
    expect(screen.queryByTestId("environment-get-ready")).toBeNull();
    expect(screen.queryByTestId("run-panel")).toBeNull();
    f.close();
  });
  it("has no accessibility violations", async () => {
    const f = mount({ run: draftFixture() });
    await screen.findByTestId("run-panel");
    await expectNoAxeViolations(document.body);
    f.close();
  });
});

// ---- ENV-UI PR2 review fixes
describe("Environment tab: Get ready review fixes", () => {
  it("F1: after a stale refusal the repository is never marked Saved, the bar no longer counts it, and Review shows the newer saved lines before she can save over them", async () => {
    const f = mount({ run: draftFixture(), put: request => request.path.endsWith("/api") ? err(409, "CHANGE_STALE", "changed") : { status: 200, body: { repo: "web", revision: 1, digest: "b".repeat(64) } } });
    fireEvent.click(await screen.findByTestId("run-save"));
    await screen.findByTestId("run-newer-api");
    f.state.view = { repos: [{ repo: "api", state: "set_up", current: rev("api", 4, ["someone else's line"]) }, { repo: "web", state: "set_up", current: rev("web", 1, ["npm ci", "npm run build"]) }] };
    await f.query.invalidateQueries({ queryKey: ["environment", "payments"] });
    await waitFor(() => expect(screen.queryByTestId("run-save")).toBeNull());
    expect(screen.queryByTestId("run-saved-api")).toBeNull();
    fireEvent.click(await screen.findByTestId("run-review-api"));
    expect((await screen.findByTestId("install-newer")).textContent).toContain("Saved now (revision 4), by someone else:");
    expect(screen.getAllByTestId("newer-line").map(line => line.textContent)).toEqual(["someone else's line"]);
    expect(f.state.puts).toHaveLength(2);
    f.close();
  });
  it("F2: a repository she reviewed and saved here is not offered to the one-press bar again, and one saved after the run began is offered through Review only", async () => {
    const f = mount({ run: draftFixture() });
    fireEvent.click(await screen.findByTestId("run-review-api"));
    await screen.findByTestId("install-editor");
    typeLines("npm ci\nmy reviewed edit");
    fireEvent.click(screen.getByTestId("install-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(1));
    f.state.view = { repos: [{ repo: "api", state: "set_up", current: { ...rev("api", 4, ["npm ci", "my reviewed edit"]), savedAt: "2026-11-29T13:30:00.000Z" } }, twoRepos().repos[1]] };
    await f.query.invalidateQueries({ queryKey: ["environment", "payments"] });
    expect((await screen.findByRole("button", { name: "Save web" }))).toBeTruthy();
    expect(screen.getByTestId("run-reviewed-api")).toBeTruthy();
    expect(screen.getByTestId("run-since-api").textContent).toContain("Saved since this run started.");
    expect(screen.getByTestId("run-review-api")).toBeTruthy();
    expect(f.state.puts).toHaveLength(1);
    f.close();
  });
  it("F2: a setup someone else saved after the run began is skipped by the bar", async () => {
    const f = mount({ run: draftFixture(), view: { repos: [{ repo: "api", state: "set_up", current: { ...rev("api", 4, ["theirs"]), savedAt: "2026-11-29T14:00:00.000Z" } }, twoRepos().repos[1]] } });
    expect((await screen.findByRole("button", { name: "Save web" }))).toBeTruthy();
    expect(screen.getByTestId("run-since-api")).toBeTruthy();
    fireEvent.click(screen.getByTestId("run-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(1));
    expect(f.state.puts[0]!.path.endsWith("/web")).toBe(true);
    f.close();
  });
  it("F3: before Get ready is pressed it says what the AI may cost, from the one copied constant", async () => {
    const f = mount({ run: runView("none", []) });
    expect((await screen.findByTestId("environment-ai-cost")).textContent).toBe("Free unless a step needs fixing.");
    f.close();
    const member = mount({ canEdit: false, run: runView("none", []) });
    await screen.findByTestId("environment-headline");
    expect(screen.queryByTestId("environment-ai-cost")).toBeNull();
    member.close();
  });
  it("F4: a save whose outcome is unknown says Not confirmed and counts it apart; it never spins forever", async () => {
    const f = mount({ run: draftFixture(), put: request => request.path.endsWith("/api") ? err(503, "RUNTIME_UNAVAILABLE", "unknown") : { status: 200, body: { repo: "web", revision: 1, digest: "b".repeat(64) } } });
    fireEvent.click(await screen.findByTestId("run-save"));
    expect((await screen.findByTestId("run-unknown-api")).textContent).toContain("Not confirmed");
    expect(screen.getByTestId("run-save-summary").textContent).toBe("Saved 1 of 2; 1 not confirmed.");
    expect(screen.queryByTestId("run-error-api")).toBeNull();
    f.close();
  });
  it("F5: a start Code accepted but whose answer is lost shows the unknown-outcome words and the run is read again", async () => {
    const f = mount({ run: runView("none", []), start: () => err(503, "RUNTIME_UNAVAILABLE", "The request's outcome is unknown. Check its status before trying again.") });
    const reads = () => f.request.mock.calls.filter(([request]) => request.path === `${BASE}/environment/session` && request.method === "GET").length;
    fireEvent.click(await screen.findByTestId("environment-get-ready"));
    expect((await screen.findByTestId("environment-start-failed")).textContent).toContain("outcome is unknown");
    const before = reads();
    await waitFor(() => expect(reads()).toBeGreaterThanOrEqual(before));
    expect(reads()).toBeGreaterThanOrEqual(2);
    f.close();
  });
  it("F6: the Terminal asks only for what came after the last command it has, and a failing run read says reconnecting", async () => {
    const f = mount({ run: runView("running", [runRepo("api", "ready")]), journal: { entries: [{ n: 1, command: "npm ci", exitCode: 0 }, { n: 2, command: "npm test", exitCode: 0 }], hosts: [] } });
    fireEvent.click(await screen.findByRole("button", { name: "Show commands" }));
    await screen.findAllByTestId("run-command");
    expect(f.state.journals[0]).toBe(`${BASE}/environment/session/journal?after=0`);
    await waitFor(() => expect(f.state.journals.length).toBeGreaterThanOrEqual(2), { timeout: 6000 });
    expect(f.state.journals[1]).toBe(`${BASE}/environment/session/journal?after=2`);
    f.state.run = () => err(500, "INTERNAL", "x") as never;
    await f.query.invalidateQueries({ queryKey: ["environment", "payments", "run"], exact: true });
    expect((await screen.findByTestId("run-reconnecting")).textContent).toMatch(/^Updated \d\d:\d\d, reconnecting$/u);
    f.close();
  }, 15000);
  it("F7: one malformed draft line is dropped alone, the draft is marked, and it is saved only through Review, never in one press", async () => {
    const f = mount({ run: runView("done", [runRepo("api", "ready", { draft: { install: [lineOf("npm ci"), { nonsense: true }], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test" }] } })]) });
    expect((await screen.findByTestId("run-draft-api")).textContent).toContain("npm ci");
    expect(screen.getByTestId("run-damaged-api")).toBeTruthy();
    expect(screen.queryByTestId("run-save")).toBeNull();
    fireEvent.click(screen.getByTestId("run-review-api"));
    expect((await screen.findByTestId<HTMLTextAreaElement>("install-text")).value).toBe("npm ci");
    expect(f.state.puts).toHaveLength(0);
    f.close();
  });
  it("F7: a draft whose install list is all malformed never saves an empty install over a saved setup", async () => {
    const f = mount({ run: runView("done", [runRepo("api", "ready", { draft: { install: [{ bad: 1 }, 5], checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test" }] } })]) });
    await screen.findByTestId("run-damaged-api");
    expect(screen.queryByTestId("run-save")).toBeNull();
    expect(f.state.puts).toHaveLength(0);
    f.close();
  });
});

// ---- PR2b (SESSION-2): Continue, the message box, the end report and the row chips (Code API 1.11 as numbered today). The page asks whether Code serves them by the `continue` member of its read, never by a version number.
const SUMMARY = (ready: number, total: number) => ({ ready, worksWithLimits: 0, needsYou: total - ready, failed: 0, notStarted: 0, gettingReady: 0, total, headline: `${String(ready)} of ${String(total)} repositories are ready.` });
const v2 = (status: string, repos: unknown[], extra: Record<string, unknown> = {}) => runView(status, repos, { reason: "first", promptLocations: [], summary: SUMMARY(1, 2), continue: { available: status !== "running", repos: ["web"] }, ...extra });
const stoppedAfterOne = () => v2("stopped", [runRepo("api", "ready", { baseRevision: 3, change: "same_as_saved", carriedFrom: "t0" }), runRepo("web", "not_started", { draft: undefined })]);
const SES = `ses_${"a".repeat(20)}`;

describe("Environment tab: one story (batch 1203)", () => {
  const GH = "npm.pkg.github.com", ME = "a".repeat(64), REGISTRIES = "/v1/app/company/package-registries";
  const adminNav = (role: string) => AppNavSchema.parse({ me: { developerId: ME, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features: { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false } });
  const registriesExtra = (request: ApiRequest): ApiResponse | undefined => request.path === REGISTRIES && request.method === "GET" ? { status: 200, body: { registries: [{ host: GH, state: "set", revision: 1, scopes: ["@other"], setAt: "2026-11-30T12:00:00.000Z", setBy: ME }] } } : undefined;
  const tokenRepo = () => runRepo("api", "needs_you", { asks: [{ kind: "token", host: GH, scopes: ["@acme"], detail: "unused", why: "Read and edit only: Rovara could not use the stored package token for @acme (GitHub Packages) on this repository, so it was not installed or tested. Contact us if this looks wrong." }], pending: [{ kind: "package_token", host: GH, scopes: ["@acme"], detail: "unused", skipped: false, words: "Pending: package token (GitHub Packages)" }] });
  const stoppedAtToken = () => v2("done", [tokenRepo()], {
    todos: [{ id: "scan", label: "Read each repository's own files and CI", state: "done" }, { id: "install:api", label: "Run the install lines of api", state: "done" }, { id: "verify:api", label: "Check api on a clean copy", state: "done" }, { id: "report", label: "Report what is ready", state: "done" }],
    stop: "done", summary: { ready: 0, worksWithLimits: 0, needsYou: 1, failed: 0, notStarted: 0, gettingReady: 0, total: 1, headline: "0 of 1 repository is ready. 1 needs a package token." }, continue: { available: true, repos: ["api"] },
    report: { headline: "0 of 1 repository is ready. 1 needs a package token.", validation: [{ repo: "api", install: "not_checked", checks: { passed: 0, failed: 0, slow: 0, notRun: 4, total: 4 }, cleanCopy: "not_checked", sources: "5 found in the repository's files" }], actionRequired: [{ repo: "api", fix: "ask", words: "Read and edit only: Rovara could not use the stored package token for @acme (GitHub Packages) on this repository, so it was not installed or tested. Contact us if this looks wrong." }] },
  });
  it("a run that waits for a package token says so in one headline, and the page never says 'no setup is saved' or 'done' over it", async () => {
    const f = mount({ run: stoppedAtToken(), nav: adminNav("owner"), extra: registriesExtra });
    expect((await screen.findByTestId("environment-headline")).textContent).toBe("Needs you: a package token.");
    expect(screen.queryByText("No setup is saved yet.")).toBeNull();
    // "The run finished." is no longer drawn beside the headline: one status.
    expect(screen.queryByTestId("run-status")).toBeNull();
    expect(screen.queryByTestId("run-stop-words")).toBeNull();
    f.close();
  });
  it("steps that never ran read 'skipped', not 'done', and the count agrees with the report", async () => {
    const f = mount({ run: stoppedAtToken(), nav: adminNav("owner"), extra: registriesExtra });
    expect((await screen.findByTestId("run-todo-count")).textContent).toBe("2 of 4 steps done, 2 skipped");
    const items = within(screen.getByTestId("run-todos")).getAllByRole("listitem").map(item => [item.getAttribute("data-state"), item.textContent]);
    expect(items).toEqual([["done", "Read each repository's own files and CI done"], ["skipped", "Run the install lines of api skipped"], ["skipped", "Check api on a clean copy skipped"], ["done", "Report what is ready done"]]);
    const row = within(screen.getByTestId("run-report-api"));
    expect(row.getByText("Skipped, waiting for a package token")).toBeTruthy();
    expect(row.getByText("4 checks skipped")).toBeTruthy();
    expect(row.queryByText(/not checked|not run/iu)).toBeNull();
    f.close();
  });
  it("the token is asked for once: one main button, no 'contact us', Skip for now is quiet, and 'what to do next' does not repeat it", async () => {
    const f = mount({ run: stoppedAtToken(), nav: adminNav("owner"), extra: registriesExtra });
    const ask = await screen.findByTestId("run-ask");
    expect(ask.textContent).not.toMatch(/contact us/iu);
    expect(screen.getByTestId("run-ask-token-api").textContent).toBe("Add or replace the package token");
    expect(screen.queryByTestId("run-report-actions")).toBeNull();
    expect(screen.queryByTestId("run-report-nothing")).toBeNull();
    expect(document.body.textContent).not.toMatch(/contact us/iu);
    // Only the token button is the filled one: Get ready and Continue step back while the token waits.
    expect(screen.getByTestId("environment-get-ready").getAttribute("data-variant")).toBe("default");
    expect(screen.getByTestId("run-continue-press").getAttribute("data-variant")).toBe("default");
    expect(screen.getByTestId("run-ask-skip-api").getAttribute("data-variant")).toBe("subtle");
    // One money line, next to Continue, not at the top as well.
    expect(screen.queryByTestId("environment-ai-cost")).toBeNull();
    expect(screen.getByTestId("run-continue-cost").textContent).toBe("Free unless a step needs fixing.");
    f.close();
  });
  it("a ready run says Ready, and Continue leads once nothing waits for the person", async () => {
    const f = mount({ run: v2("done", [runRepo("api", "ready")], { continue: { available: true, repos: ["api"] }, report: { headline: "1 of 1 repository is ready.", validation: [], actionRequired: [] } }) });
    expect((await screen.findByTestId("environment-headline")).textContent).toBe("Ready. Save the setup below to keep it.");
    expect(screen.getByTestId("run-continue-press").getAttribute("data-variant")).toBe("filled");
    expect(screen.getByTestId("environment-get-ready").getAttribute("data-variant")).toBe("default");
    f.close();
  });
});

describe("Environment tab: Continue", () => {
  it("after a Stop it says how many repositories Continue runs AT LEAST, what it may cost for this press and what is kept; one press sends continueOf = the run's task id and nothing else", async () => {
    const f = mount({ run: stoppedAfterOne(), start: () => ({ status: 200, body: { sessionId: SES, taskId: "t2", repos: [{ repo: "web" }], carried: [{ repo: "api" }] } }) });
    expect((await screen.findByTestId("run-continue-left")).textContent).toBe("Continue runs at least 1 repository: web.");
    expect(screen.getByTestId("run-continue-cost").textContent).toBe("Free unless a step needs fixing.");
    expect(screen.getByTestId("run-continue").textContent).toContain("Repositories that already worked are kept, at no cost, when their code, setup and machine are unchanged. Rovara says which after you press.");
    expect(screen.getByTestId("run-continue").textContent).not.toContain("cost nothing");
    // One status: Code's own count line is not drawn under the tab's headline any more.
    expect(screen.queryByTestId("run-headline")).toBeNull();
    fireEvent.click(screen.getByTestId("run-continue-press"));
    await waitFor(() => expect(f.state.starts).toHaveLength(1));
    expect(f.state.starts[0]!.body).toMatchObject({ continueOf: "t1" });
    expect(Object.keys(f.state.starts[0]!.body as object).sort()).toEqual(["continueOf", "requestId"]);
    // What Code's answer says it did, not what the button guessed.
    expect((await screen.findByTestId("environment-continued")).textContent).toBe("Continuing: 1 to run, 1 kept from the earlier run.");
    f.close();
  });
  it("the person's note goes with the press as typed (trimmed), and only then", async () => {
    const f = mount({ run: stoppedAfterOne() });
    fireEvent.change(await screen.findByTestId("run-continue-note"), { target: { value: "  use pnpm here  " } });
    fireEvent.click(screen.getByTestId("run-continue-press"));
    await waitFor(() => expect(f.state.starts).toHaveLength(1));
    expect(f.state.starts[0]!.body).toMatchObject({ continueOf: "t1", note: "use pnpm here" });
    f.close();
  });
  it("Get ready after a run stays a plain start: no continueOf, no note", async () => {
    const f = mount({ run: stoppedAfterOne() });
    fireEvent.click(await screen.findByTestId("environment-get-ready"));
    await waitFor(() => expect(f.state.starts).toHaveLength(1));
    expect(Object.keys(f.state.starts[0]!.body as object)).toEqual(["requestId"]);
    f.close();
  });
  it("an older Code (no `continue` member) shows no Continue, no message box and no report, even for an admin on a run that is going", async () => {
    const f = mount({ run: runView("running", [runRepo("api", "ready")]) });
    await screen.findByTestId("run-panel");
    for (const id of ["run-continue", "run-message", "run-report", "run-headline"]) expect(screen.queryByTestId(id)).toBeNull();
    f.close();
    const stopped = mount({ run: runView("stopped", [runRepo("api", "ready")]) });
    await screen.findByTestId("run-panel");
    expect(screen.queryByTestId("run-continue")).toBeNull();
    stopped.close();
  });
  it("no Continue when nothing is left, while the run goes, or for a member", async () => {
    const none = mount({ run: v2("done", [runRepo("api", "ready"), runRepo("web", "ready")], { continue: { available: false, repos: [] } }) });
    await screen.findByTestId("run-panel");
    expect(screen.queryByTestId("run-continue")).toBeNull();
    none.close();
    const going = mount({ run: v2("running", [runRepo("api", "ready")], { continue: { available: true, repos: ["web"] } }) });
    await screen.findByTestId("run-panel");
    expect(screen.queryByTestId("run-continue")).toBeNull();
    going.close();
    const member = mount({ canEdit: false, run: stoppedAfterOne() });
    await screen.findByTestId("run-panel");
    expect(screen.queryByTestId("run-continue")).toBeNull();
    member.close();
  });
  it("Code's refusal of a Continue (the person looked at an old run) shows its words; nothing else started", async () => {
    const f = mount({ run: stoppedAfterOne(), start: () => err(400, "CONFIG_INVALID", "That is not the project's last run.") });
    fireEvent.click(await screen.findByTestId("run-continue-press"));
    // Beside the Continue button, not at the top of the tab.
    expect((await within(screen.getByTestId("run-continue")).findByTestId("run-continue-failed")).textContent).toBe("That is not the project's last run.");
    expect(screen.queryByTestId("environment-start-failed")).toBeNull();
    expect(screen.queryByTestId("environment-continued")).toBeNull();
    f.close();
  });
  it("the cost line shows this run and the earlier ones, so a chain of presses is visible", async () => {
    const f = mount({ run: v2("stopped", [runRepo("api", "ready")], { cost: { aiCents: 40, earlierAiCents: 110 } }) });
    expect((await screen.findByTestId("run-cost")).textContent).toBe("AI used: $0.40 in this run, $1.10 before.");
    f.close();
  });
  it("a Continue that kept nothing (Code omits `carried`) still says so: '0 kept from the earlier run'", async () => {
    const f = mount({ run: stoppedAfterOne(), start: () => ({ status: 200, body: { sessionId: SES, taskId: "t2", repos: [{ repo: "api" }, { repo: "web" }] } }) });
    fireEvent.click(await screen.findByTestId("run-continue-press"));
    expect((await screen.findByTestId("environment-continued")).textContent).toBe("Continuing: 2 to run, 0 kept from the earlier run.");
    f.close();
  });
  it("with no repositories named, Continue does not say 'at least 0'", async () => {
    const f = mount({ run: v2("stopped", [runRepo("api", "ready")], { continue: { available: true, repos: [] } }) });
    expect((await screen.findByTestId("run-continue-left")).textContent).toBe("Continue runs the repositories that are not finished.");
    f.close();
  });
  it("an empty report headline does not hide the summary's", async () => {
    const f = mount({ run: v2("done", [runRepo("api", "ready")], { report: { headline: "", validation: [], actionRequired: [] } }) });
    expect(await screen.findByTestId("environment-headline")).toBeTruthy();
    expect(screen.queryByTestId("run-headline")).toBeNull();
    f.close();
  });
});

describe("Environment tab: a message to the run that is going", () => {
  const going = (extra: Record<string, unknown> = {}) => v2("running", [runRepo("api", "ready")], { sessionId: SES, cost: { aiCents: 20 }, ...extra });
  it("an admin sends it once: the body is the request id and the text, and Code's delivery words are shown as Code wrote them", async () => {
    const f = mount({ run: going(), message: () => ({ status: 200, body: { state: "delivered", reason: "kept for the next fix" } }) });
    fireEvent.change(await screen.findByTestId("run-message-text"), { target: { value: "  use pnpm for web  " } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    const sent = await screen.findByTestId("run-message-sent");
    expect(sent.textContent).toBe("Delivered: kept for the next fix use pnpm for web");
    expect(f.state.messages).toHaveLength(1);
    expect(Object.keys(f.state.messages[0]!.body as object).sort()).toEqual(["requestId", "text"]);
    expect(f.state.messages[0]!.body).toMatchObject({ text: "use pnpm for web" });
    expect(screen.getByTestId<HTMLTextAreaElement>("run-message-text").value).toBe("");
    f.close();
  });
  it("a message Code did not deliver says so with Code's reason, never 'Delivered'", async () => {
    const f = mount({ run: going(), message: () => ({ status: 200, body: { state: "not_delivered", reason: "Rovara is not taking messages on this run." } }) });
    fireEvent.change(await screen.findByTestId("run-message-text"), { target: { value: "try again" } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    expect((await screen.findByTestId("run-message-sent")).textContent).toBe("Not delivered: Rovara is not taking messages on this run. try again");
    f.close();
  });
  it("a company admin who did not start the run is refused by Code, and is shown Code's words and the way forward: Stop, then Continue with a note", async () => {
    const f = mount({ run: going(), message: () => err(403, "SESSION_LEVEL_REQUIRED", "You need to be able to use this session to message it.") });
    fireEvent.change(await screen.findByTestId("run-message-text"), { target: { value: "try pnpm" } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    expect((await screen.findByTestId("run-message-refused")).textContent).toContain("You need to be able to use this session to message it.");
    expect(screen.getByTestId("run-message-stop-first").textContent).toBe("To change what Rovara does, press Stop, then Continue with a note.");
    f.close();
  });
  it("an outcome that is not known says Not confirmed and never sends again by itself", async () => {
    const f = mount({ run: going(), message: () => err(503, "RUNTIME_UNAVAILABLE", "unknown") });
    fireEvent.change(await screen.findByTestId("run-message-text"), { target: { value: "try pnpm" } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    expect((await screen.findByTestId("run-message-unknown")).textContent).toContain("Not confirmed");
    expect(f.state.messages).toHaveLength(1);
    f.close();
  });
  it("after an unknown outcome the SAME words are sent with the SAME request id (Code takes it once); other words, or any other outcome, are a new message", async () => {
    let calls = 0;
    const f = mount({ run: going(), message: () => (calls += 1) === 1 ? err(503, "RUNTIME_UNAVAILABLE", "unknown") : { status: 200, body: { state: "delivered" } } });
    const text = await screen.findByTestId<HTMLTextAreaElement>("run-message-text");
    fireEvent.change(text, { target: { value: "use pnpm" } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    expect((await screen.findByTestId("run-message-unknown")).textContent).toContain("You can send it again: Rovara takes the same message only once.");
    fireEvent.click(screen.getByTestId("run-message-send"));
    await screen.findByTestId("run-message-sent");
    const ids = f.state.messages.map(one => (one.body as { requestId: string }).requestId);
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe(ids[0]);
    // It landed, so the next message is a new one even with the same words.
    fireEvent.change(text, { target: { value: "use pnpm" } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    await waitFor(() => expect(f.state.messages).toHaveLength(3));
    expect((f.state.messages[2]!.body as { requestId: string }).requestId).not.toBe(ids[0]);
    f.close();
  });
  it("other words after an unknown outcome are a new request id", async () => {
    const f = mount({ run: going(), message: () => err(503, "RUNTIME_UNAVAILABLE", "unknown") });
    const text = await screen.findByTestId<HTMLTextAreaElement>("run-message-text");
    fireEvent.change(text, { target: { value: "use pnpm" } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    await screen.findByTestId("run-message-unknown");
    fireEvent.change(text, { target: { value: "use yarn" } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    await waitFor(() => expect(f.state.messages).toHaveLength(2));
    expect((f.state.messages[1]!.body as { requestId: string }).requestId).not.toBe((f.state.messages[0]!.body as { requestId: string }).requestId);
    f.close();
  });
  it("the Stop-then-Continue hint shows ONLY for the session-level refusal; another refusal shows Code's words and keeps the box", async () => {
    const f = mount({ run: going(), message: () => err(409, "CONFLICT", "This session already holds as many messages as it can.") });
    fireEvent.change(await screen.findByTestId("run-message-text"), { target: { value: "try pnpm" } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    expect((await screen.findByTestId("run-message-refused")).textContent).toContain("This session already holds as many messages as it can.");
    expect(screen.queryByTestId("run-message-stop-first")).toBeNull();
    expect(screen.getByTestId("run-message-text")).toBeTruthy();
    f.close();
  });
  it("after the session-level refusal the box goes (the same press would be refused again) and the way forward stays", async () => {
    const f = mount({ run: going(), message: () => err(403, "SESSION_LEVEL_REQUIRED", "You need to be able to use this session to message it.") });
    fireEvent.change(await screen.findByTestId("run-message-text"), { target: { value: "try pnpm" } });
    fireEvent.click(screen.getByTestId("run-message-send"));
    await screen.findByTestId("run-message-stop-first");
    expect(screen.queryByTestId("run-message-text")).toBeNull();
    expect(screen.queryByTestId("run-message-send")).toBeNull();
    f.close();
  });
  it("no box when Code's read names no usable session for a run that is going (it would have nowhere to send)", async () => {
    const f = mount({ run: going({ sessionId: "a1b2c3" }) });
    await screen.findByTestId("run-panel");
    expect(screen.queryByTestId("run-message")).toBeNull();
    f.close();
  });
  it("Send is off for an empty message; a member and a finished run show no box", async () => {
    const f = mount({ run: going() });
    expect((await screen.findByTestId("run-message-send")).hasAttribute("disabled")).toBe(true);
    f.close();
    const member = mount({ canEdit: false, run: going() });
    await screen.findByTestId("run-panel");
    expect(screen.queryByTestId("run-message")).toBeNull();
    member.close();
    const done = mount({ run: v2("done", [runRepo("api", "ready")]) });
    await screen.findByTestId("run-panel");
    expect(screen.queryByTestId("run-message")).toBeNull();
    done.close();
  });
});

describe("Environment tab: the end report, the row chips and the save over the row's own revision", () => {
  const report = { headline: "1 of 2 repositories are ready.",
    validation: [{ repo: "api", install: "passed", checks: { passed: 1, failed: 0, slow: 0, notRun: 0, total: 1 }, cleanCopy: "checked", sources: "2 from CI, 1 added by Rovara" }, { repo: "web", install: "failed", checks: { passed: 0, failed: 0, slow: 0, notRun: 0, total: 0 }, cleanCopy: "not_checked", sources: "" }],
    actionRequired: [{ repo: "web", fix: "update", words: "Press Update with Rovara to try again. You can add a note about what to try." }, { repo: "api", fix: "save", words: "Review the setup Rovara found and save it." }] };
  it("draws Code's report: the headline, what each repository proved, and what to do next in Code's own words with the kind of fix", async () => {
    const f = mount({ run: v2("done", [runRepo("api", "ready"), runRepo("web", "failed")], { report, continue: { available: false, repos: [] } }) });
    expect(await screen.findByTestId("environment-headline")).toBeTruthy();
    expect(screen.queryByTestId("run-headline")).toBeNull();
    const api = within(screen.getByTestId("run-report-api")), web = within(screen.getByTestId("run-report-web"));
    expect(api.getByText("Install lines passed")).toBeTruthy();
    expect(within(screen.getByTestId("run-report-web")).getByText("No checks")).toBeTruthy();
    expect(api.getByText("1 of 1 check passed")).toBeTruthy();
    expect(api.getByText("Checked on a clean copy")).toBeTruthy();
    expect(api.getByText("2 from CI, 1 added by Rovara")).toBeTruthy();
    expect(web.getByText("Install lines failed")).toBeTruthy();
    expect(web.getByText("No checks")).toBeTruthy();
    expect(web.getAllByText("Skipped").length).toBeGreaterThan(0);
    expect(screen.getByTestId("run-action-web").textContent).toBe("web (Get ready) Press Get ready to try again. You can add a note about what to try.");
    expect(screen.getByTestId("run-action-web").getAttribute("data-fix")).toBe("update");
    expect(screen.getByTestId("run-action-api").textContent).toBe("api (Save) Review the setup Rovara found and save it.");
    f.close();
  });
  it("the checks line says how many never ran, so '0 of 2 checks passed' does not hide it", async () => {
    const odd = { ...report, validation: [{ repo: "api", install: "passed", checks: { passed: 0, failed: 0, slow: 0, notRun: 2, total: 2 }, cleanCopy: "checked", sources: "" }] };
    const f = mount({ run: v2("done", [runRepo("api", "ready")], { report: odd }) });
    expect(within(await screen.findByTestId("run-report-api")).getByText("2 checks skipped")).toBeTruthy();
    f.close();
  });
  it("with nothing to do next the report says so; while the run goes there is no report, only the summary", async () => {
    const f = mount({ run: v2("done", [runRepo("api", "ready")], { report: { ...report, actionRequired: [] } }) });
    expect((await screen.findByTestId("run-report-nothing")).textContent).toBe("Nothing is left to do.");
    f.close();
    const running = mount({ run: v2("running", [runRepo("api", "ready")], { report: undefined }) });
    expect(await screen.findByTestId("environment-headline")).toBeTruthy();
    expect(screen.queryByTestId("run-headline")).toBeNull();
    expect(screen.queryByTestId("run-report")).toBeNull();
    running.close();
  });
  it("a repository kept from the earlier run says so, and one that still works says 'nothing to save' instead of 'Saved'", async () => {
    const f = mount({ run: stoppedAfterOne(), view: { repos: [{ repo: "api", state: "set_up", current: { ...rev("api", 3, ["npm ci", "npm run build"]), checks: [{ id: "unit", label: "Tests", text: "npm run test", kind: "test" }] } }, { repo: "web", state: "not_set_up", words: NOT_SET_UP }] } });
    expect((await screen.findByTestId("run-kept-api")).textContent).toBe("Kept from the earlier run");
    expect(screen.getByTestId("run-still-api").textContent).toBe("Still works, nothing to save");
    expect(screen.queryByTestId("run-saved-api")).toBeNull();
    expect(screen.queryByTestId("run-kept-web")).toBeNull();
    f.close();
  });
  it("Save sends the revision the ROW was made against (Code's baseRevision), not the one on screen; absent means 0", async () => {
    const f = mount({ run: v2("done", [runRepo("api", "ready", { baseRevision: 3, change: "differs_from_saved" }), runRepo("web", "works_with_limits", { change: "new" })]) });
    fireEvent.click(await screen.findByTestId("run-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(2));
    const bodies = Object.fromEntries(f.state.puts.map(put => [put.path.split("/").pop()!, (put.body as { expectedRevision: number }).expectedRevision]));
    expect(bodies).toEqual({ api: 3, web: 0 });
    expect(screen.getByTestId("run-differs-api").textContent).toBe("Different from the saved setup");
    f.close();
  });
  it("a repository saved since the row was made (its revision is not the row's base) is not saved in one press: it says so and is offered through Review", async () => {
    const f = mount({ run: v2("done", [runRepo("api", "ready", { baseRevision: 2, change: "differs_from_saved" }), runRepo("web", "works_with_limits", { change: "new" })]) });
    expect((await screen.findByTestId("run-since-api")).textContent).toContain("Saved since this run started.");
    expect(screen.getByRole("button", { name: "Save web" })).toBeTruthy();
    fireEvent.click(screen.getByTestId("run-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(1));
    expect(f.state.puts[0]!.path.endsWith("/web")).toBe(true);
    expect(screen.getByTestId("run-review-api")).toBeTruthy();
    f.close();
  });
});

// ---- UX-WAIT-ENV-SIGNIN-1202
describe("Environment tab: the commands line of a Get ready run", () => {
  it("has no dead 'Terminal (view)' label: the one thing to press is the button, and it says when a finished run recorded no output", async () => {
    const f = mount({ run: draftFixture() });
    await screen.findByTestId("run-terminal");
    expect(screen.queryByText("Terminal (view)")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show commands" }));
    expect((await screen.findByText("This run recorded no command output.")).textContent).toBe("This run recorded no command output.");
    expect(screen.getByRole("button", { name: "Hide commands" }).getAttribute("aria-expanded")).toBe("true");
    f.close();
  });
});

describe("Environment tab: a run that ends while the page is open", () => {
  it("updates itself from 'getting ready' to the finished run, without a reload, even from a tab behind another one", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let reads = 0;
    const going = runView("running", [runRepo("api", "gettingReady")]), finished = runView("done", [runRepo("api", "ready")], { todos: [{ id: "scan", label: "Read each repository's own files and CI", state: "done" }] });
    const f = mount({ run: () => ({ status: 200, body: ++reads < 3 ? going : finished }) });
    expect((await screen.findByTestId("run-status")).textContent).toBe("Rovara is getting this project ready.");
    // The person is in another tab while it runs: a page behind another tab used to stop asking.
    const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(3_100);
    await vi.advanceTimersByTimeAsync(3_100);
    await waitFor(() => expect(screen.queryByTestId("run-status")).toBeNull());
    expect(screen.queryByTestId("run-stop")).toBeNull();
    hidden.mockRestore();
    f.close();
    vi.useRealTimers();
  });
});

describe("Environment tab: where each install line and each saved setup came from", () => {
  it("names the true source of a line (learned, typed by a person, added by Rovara), never 'found in the repository' for one the repository does not hold", async () => {
    const draft = (text: string, kind: string, file?: string) => ({ text, source: file === undefined ? { kind } : { kind, file } });
    const f = mount({ run: draftFixture().repos.length === 0 ? undefined : runView("done", [runRepo("api", "ready", { draft: { install: [draft("npm ci", "scan", "package-lock.json"), draft("pip install -r r.txt", "learned"), draft("make deps", "person"), draft("apt-get update", "agent"), draft("npm run odd", "mystery")], checks: [] } })]) });
    const lines = (await screen.findByTestId("run-draft-api")).textContent;
    expect(lines).toContain("npm ci found in package-lock.json");
    expect(lines).toContain("pip install -r r.txt learned from an earlier task");
    expect(lines).toContain("make deps typed by a person");
    expect(lines).toContain("apt-get update added by Rovara while getting ready");
    expect(lines).toContain("npm run odd source not recorded");
    expect(lines).not.toContain("learned from an earlier taskfound");
    f.close();
  });

  it("says who saved the setup and when, beside Code's 'saved earlier' count", async () => {
    const report = { headline: "", validation: [{ repo: "api", install: "passed", checks: { passed: 1, failed: 0, slow: 0, notRun: 0, total: 1 }, cleanCopy: "checked", sources: "9 saved earlier" }], actionRequired: [] };
    const f = mount({ run: v2("done", [runRepo("api", "ready")], { report }), view: { repos: [{ repo: "api", state: "set_up", current: { ...rev("api", 3, ["npm ci"]), via: "auto_save", savedAt: "2026-11-28T09:00:00.000Z" } }] } });
    expect((await screen.findByTestId("run-report-saved-api")).textContent).toBe("Setup saved by Rovara on its own after a task on " + new Date("2026-11-28T09:00:00.000Z").toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric" }) + ".");
    f.close();
  });
});

describe("Environment tab: the latest task's setup beside what Get ready proved", () => {
  const SESSION = "ses_" + "a".repeat(20);
  it("says the latest task's setup failed, at which step and command, with a link to that task, even while Get ready says Ready", async () => {
    const f = mount({ run: draftFixture(), latestSetup: { sessionId: SESSION, title: "Run the tests", at: "2026-12-01T20:00:00.000Z", failure: { stage: "setup", step: 9, command: "uv sync" } } });
    const note = await screen.findByTestId("environment-latest-setup");
    expect(note.textContent).toContain('Your latest task, "Run the tests", could not finish setting up: setup step 9 (uv sync) failed.');
    expect(note.textContent).toContain("The status above comes from Get ready's own run");
    expect(within(note).getByRole("link", { name: "Open that task" }).getAttribute("href")).toBe("/s/" + SESSION);
    expect(screen.getByTestId("run-panel")).toBeTruthy();
    f.close();
  });
  // Beta 1213 round 2 (go-newer): the tab said Ready while a banner above it still quoted an older task's failed "go mod download".
  // The run's lines equal the saved ones (api's saved revision is rev("api", 3, ["npm ci", "npm run build"]) with the "unit" check); web proposed nothing.
  const onSaved = () => runView("done", [runRepo("api", "ready", { draft: { install: [lineOf("npm ci", "person"), lineOf("npm run build", "person")], checks: [{ id: "unit", label: "Unit tests", text: "npm test", kind: "test", source: { kind: "person" } }] } }), runRepo("web", "works_with_limits", { draft: { install: [], checks: [] } })]);
  const failedBefore = { sessionId: SESSION, title: "Run the tests", at: "2026-11-28T20:00:00.000Z", failure: { stage: "setup", step: 2, command: "go mod download" } };
  it("drops the failed-setup banner of a task that began BEFORE a clean Get ready that passed on the SAVED lines", async () => {
    const f = mount({ run: onSaved(), latestSetup: failedBefore });
    await screen.findByTestId("environment-headline");
    expect(screen.queryByTestId("environment-latest-setup")).toBeNull();
    expect(screen.queryByTestId("environment-latest-setup-draft")).toBeNull();
    f.close();
  });
  it("replaces the failed-setup banner with a save hint when the clean Get ready passed on UNSAVED draft lines", async () => {
    const f = mount({ run: draftFixture(), latestSetup: failedBefore });
    const hint = await screen.findByTestId("environment-latest-setup-draft");
    expect(hint.textContent).toContain("Get ready passed with your unsaved changes. Save them so tasks use them.");
    expect(screen.queryByTestId("environment-latest-setup")).toBeNull();
    // The existing save action: the review drawer opens on the first repository with unsaved lines.
    fireEvent.click(within(hint).getByRole("button", { name: "Review and save" }));
    await screen.findByTestId("install-editor");
    f.close();
  });
  it("says the unsaved lines need an admin to save them when the person cannot edit, and gives no button", async () => {
    const f = mount({ canEdit: false, run: draftFixture(), latestSetup: failedBefore });
    const hint = await screen.findByTestId("environment-latest-setup-draft");
    expect(hint.textContent).toBe("Get ready passed with unsaved changes. A project admin can save them so tasks use them.");
    expect(within(hint).queryByRole("button")).toBeNull();
    f.close();
  });
  it("keeps the banner when the failed task is NEWER than the Get ready, or the Get ready itself did not finish clean", async () => {
    const newer = mount({ run: draftFixture(), latestSetup: { sessionId: SESSION, title: "Run the tests", at: "2026-11-30T20:00:00.000Z", failure: { stage: "setup", step: 2, command: "go mod download" } } });
    expect((await screen.findByTestId("environment-latest-setup")).textContent).toContain("could not finish setting up");
    expect(screen.queryByTestId("environment-latest-setup-draft")).toBeNull();
    newer.close();
    const unclean = mount({ run: runView("done", [runRepo("api", "failed")]), latestSetup: { sessionId: SESSION, title: "Run the tests", at: "2026-11-28T20:00:00.000Z", failure: { stage: "setup", step: 2 } } });
    expect((await screen.findByTestId("environment-latest-setup")).textContent).toContain("could not finish setting up");
    unclean.close();
  });
  it("says a latest task that set up cleanly did so, and says nothing when the person has no task here", async () => {
    const ok = mount({ latestSetup: { sessionId: SESSION, title: "Fix the typo", at: "2026-12-01T20:00:00.000Z" } });
    expect((await screen.findByTestId("environment-latest-setup")).textContent).toContain('Your latest task, "Fix the typo", set the project up without a failed step.');
    ok.close();
    const none = mount();
    await screen.findByTestId("environment-headline");
    expect(screen.queryByTestId("environment-latest-setup")).toBeNull();
    none.close();
  });
});

describe("Environment tab: the review drawer after a run (ux-small-1203)", () => {
  const check = (id: string, status: string) => ({ id, label: id, text: `npm run ${id}`, kind: "test", result: { status, seconds: 3 }, source: { kind: "scan", file: "package.json" } });
  const mixed = () => runView("done", [runRepo("api", "ready", { draft: { install: [lineOf("npm ci")], checks: [check("unit", "passed"), check("lint", "failed"), check("slow", "slow")] } })]);
  it("starts a check that failed in the run unticked with 'Failed in this run', keeps passed and slow ticked, and saves without the failed one", async () => {
    const f = mount({ run: mixed() });
    fireEvent.click(await screen.findByTestId("run-review-api"));
    await screen.findByTestId("install-found");
    const box = (id: string) => screen.getByTestId<HTMLInputElement>(`found-check-${id}`);
    expect(box("lint").checked).toBe(false);
    expect(box("unit").checked).toBe(true);
    expect(box("slow").checked).toBe(true);
    expect(screen.getByTestId("found-failed-lint").textContent).toBe("Failed in this run");
    expect(screen.queryByTestId("found-failed-unit")).toBeNull();
    expect(screen.queryByTestId("found-failed-slow")).toBeNull();
    fireEvent.click(screen.getByTestId("install-save"));
    await waitFor(() => expect(f.state.puts).toHaveLength(1));
    expect((f.state.puts[0]!.body as { checks: { id: string }[] }).checks.map(one => one.id)).toEqual(["unit", "slow"]);
    f.close();
  });
  it("after Save in the drawer the repository card says which revision was saved and that Edit install script changes it", async () => {
    const f = mount({ run: draftFixture() });
    fireEvent.click(await screen.findByTestId("run-review-api"));
    await screen.findByTestId("install-editor");
    typeLines("npm ci\nmy reviewed edit");
    fireEvent.click(screen.getByTestId("install-save"));
    expect((await screen.findByTestId("run-revision-api")).textContent).toBe("Saved as revision 4");
    f.state.view = { repos: [{ repo: "api", state: "set_up", current: { ...rev("api", 4, ["npm ci", "my reviewed edit"]), savedAt: "2026-11-29T13:30:00.000Z" } }, twoRepos().repos[1]] };
    await f.query.invalidateQueries({ queryKey: ["environment", "payments"] });
    expect((await screen.findByTestId("run-reviewed-api")).textContent).toBe("Saved. Edit it any time with Edit install script.");
    expect(screen.getByTestId("run-revision-api").textContent).toBe("Saved as revision 4");
    expect(document.body.textContent).not.toContain("You reviewed this one");
    f.close();
  });
});

// ---- L3 (Code #2233, Code API 1.49): a Get ready press at the open-workspace limit waits in line. The run reads `running` with `queued` set: the panel shows Code's words in place of the progress, to-dos and repositories,
// lists the tasks that hold the person's places (each a link to its task page), and Stop still takes it out of the line.
describe("Environment tab: a Get ready run waiting in line", () => {
  const QUEUED_WORDS = "Queued (1st in line). It starts when one of your tasks finishes.";
  const queuedRun = (holders: unknown[] = []) => runView("running", [runRepo("api", "getting_ready", { draft: undefined })], { queued: { position: 1, words: QUEUED_WORDS, reason: "waiting", holders } });
  it("shows Code's queued words instead of the progress and the to-dos, and keeps Stop", async () => {
    const f = mount({ run: queuedRun() });
    expect((await screen.findByTestId("run-queued")).textContent).toContain(QUEUED_WORDS);
    for (const id of ["run-status", "run-todo-count", "run-todos", "run-repo-api"]) expect(screen.queryByTestId(id), id).toBeNull();
    fireEvent.click(screen.getByTestId("run-stop"));
    await waitFor(() => expect(f.state.stops).toHaveLength(1));
    f.close();
  });
  it("lists the tasks holding the person's places, each linked to /t/<taskId>", async () => {
    const f = mount({ run: queuedRun([
      { taskId: "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", sessionId: "ses_aaaaaaaaaaaaaaaaaaaa", title: "Fix the CSV export", needsPerson: true },
      { taskId: "7a9d0c1e-2b3a-4c5d-8e7f-001122334466", title: "Add a retry", needsPerson: false },
      { taskId: "not-a-task-id", title: "Odd one", needsPerson: false },
    ]) });
    const holders = await screen.findByTestId("run-queued-holders");
    const links = within(holders).getAllByRole("link");
    expect(links.map(link => [link.textContent, link.getAttribute("href")])).toEqual([["Fix the CSV export", "/t/6f9d0c1e-2b3a-4c5d-8e7f-001122334455"], ["Add a retry", "/t/7a9d0c1e-2b3a-4c5d-8e7f-001122334466"], ["Odd one", "/t/not-a-task-id"]]);
    expect(holders.textContent).toContain("Odd one");
    expect(holders.textContent).toContain("(needs you)");
    f.close();
  });
  it("a queued run from a member who is not the starter has neutral words and no holders: no holders list, no $0.00 AI line", async () => {
    const f = mount({ run: runView("running", [runRepo("api", "getting_ready", { draft: undefined })], { queued: { position: 2, words: "Queued. It starts soon." } }) });
    expect((await screen.findByTestId("run-queued")).textContent).toContain("Queued. It starts soon.");
    expect(screen.queryByTestId("run-queued-holders")).toBeNull();
    expect(screen.queryByTestId("run-cost")).toBeNull();
    f.close();
  });
  it("a run that is not waiting, or a queued member that does not read, shows its progress as before", async () => {
    const f = mount({ run: runView("running", [runRepo("api", "ready"), runRepo("web", "getting_ready", { draft: undefined })], { queued: { position: "first", words: 3 } }) });
    expect((await screen.findByTestId("run-status")).textContent).toBe("Rovara is getting this project ready.");
    expect(screen.queryByTestId("run-queued")).toBeNull();
    f.close();
  });
});
