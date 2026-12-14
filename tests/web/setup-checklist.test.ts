// @vitest-environment jsdom
// Guided onboarding PR 9: the project setup checklist (Code #841 through Cloud), Project settings for project admins, and Home's "Finish setting up" card. Rows come from the read,
// never a saved position; one required row is open at a time; optional rows can be set aside; a person who can't change the project sees it read-only; refusals show Cloud's fixed
// words only. The setup run, AI evals, Slack and Linear rows left with the Setup tab (2026-11-29).
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { SETUP_CHECKLIST_WORDS } from "@agentx/contracts/web";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ProjectChecklist } from "../../packages/ui/src/screens/setup/ProjectChecklist.js";
import { CompanySetupLine } from "../../packages/ui/src/screens/setup/CompanySetupLine.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { ProjectSettingsTab } from "../../packages/ui/src/screens/project/ProjectSettingsTab.js";
import { FinishSetup, FinishSetupSection, useFinishSetup } from "../../packages/ui/src/screens/home/FinishSetup.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import type { ReactElement } from "react";

const LEAK = "SENSITIVE-SERVER-DETAIL";
function checklist(extra: Record<string, unknown> = {}) {
  return {
    project: "web",
    viewer: { companyRole: "owner", projectAdmin: false, canSkip: true },
    progress: { done: 2, total: 8, percent: 25, nextRequired: "setupRun" },
    repos: { state: "done", count: 2, items: [{ name: "web", fullName: "acme/web", defaultBranch: "main" }, { name: "api", fullName: "acme/api", defaultBranch: "main" }] },
    setupRun: { state: "failed", status: "failed", approval: "none", startedAt: "2026-11-17T10:00:00.000Z", elapsedMs: 300000, costCents: 31, commandsRun: 4, commandsFound: { setup: 1, tests: 1 }, testOutcome: "failed", failure: "A test command failed.", failedCommand: { n: 2, command: "npm test", exitCode: 1, timedOut: false, lastLines: ["FAIL src/app.test.ts", "expected 2"] } },
    evalConfirm: { state: "needs_you", report: "none", blockedBy: "setupRun" },
    aiAndSpend: { state: "done", source: "default", companyModelSaved: false, modelBudgetUsd: null },
    slackChannel: { state: "optional", channels: [] },
    linear: { state: "optional", team: null },
    invites: { state: "optional" },
    firstTask: { state: "needs_you", hasTask: false, canStart: false },
    ...extra,
  };
}

interface Options { storage?: Record<string, string>; status?: () => ApiResponse; post?: (request: ApiRequest) => ApiResponse; role?: "owner" | "admin" | "member"; projects?: string[]; archived?: boolean; slack?: unknown; environment?: unknown; run?: unknown }
function mount(element: ReactElement, options: Options = {}) {
  const f = fakeHost(async (request) => {
    if (request.path === "/v1/app/projects/web/setup-status") return options.status?.() ?? { status: 200, body: checklist() };
    if (request.path === "/v1/app/projects/web/setup-status/skips") return options.post?.(request) ?? { status: 200, body: { project: "web", row: (request.body as { row: string }).row, skipped: (request.body as { skipped: boolean }).skipped, skippedRows: [] } };
    if (request.path.startsWith("/v1/app/projects/web/setup-agent/journal")) return { status: 200, body: { status: "failed", entries: [], hostAsks: [] } };
    if (request.path === "/v1/app/org/members") return { status: 200, body: { members: [{ developerId: "b".repeat(64), name: "Priya", role: "admin", joinedAt: "2026-10-23", identities: [] }, { developerId: "c".repeat(64), name: "Sam", role: "member", joinedAt: "2026-10-23", identities: [] }] } };
    if (request.path === "/v1/app/github/connections") return { status: 200, body: { installations: [{ installationId: 11, accountLogin: "acme", connectedAt: "2026-11-17T00:00:00Z", connectedBy: { kind: "operator" } }] } };
    if (request.path === "/v1/app/slack") return { status: 200, body: options.slack ?? { workspace: null } };
    if (request.path === "/v1/app/linear") return { status: 200, body: { status: "disconnected" } };
    if (request.path === "/v1/app/projects/web/slack/channel") return { status: 200, body: { connected: false, channels: [] } };
    if (request.path === "/v1/app/nav") { const nav = navFixture(); return { status: 200, body: { ...nav, me: { ...nav.me, orgRole: options.role ?? "owner" }, projects: (options.projects ?? ["web"]).map((name) => ({ name, agents: [] })) } }; }
    if (request.path === "/v1/app/me") { const me = meFixture(); me.developer.orgRole = options.role ?? "owner"; return { status: 200, body: me }; }
    if (request.path === "/v1/app/projects/web/environment" && options.environment !== undefined) return { status: 200, body: options.environment };
    if (request.path === "/v1/app/projects/web/environment/session" && options.run !== undefined) return { status: 200, body: options.run };
    if (request.path === "/v1/app/projects/web/lifecycle") return { status: 200, body: { status: options.archived ? "archived" : "active", actions: options.role === "member" ? [] : [options.archived ? "restore" : "archive"] } };
    return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  });
  for (const [key, value] of Object.entries(options.storage ?? {})) f.host.storage.set(key, value);
  const query = createQueryClient();
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/web"], children: element }) }) }), { theme: "light" });
  return { ...f, close() { ui.unmount(); query.clear(); } };
}
const calls = (f: ReturnType<typeof mount>, method: string, path: string) => f.request.mock.calls.map(([request]) => request).filter((request) => request.method === method && request.path === path);

describe("the project checklist", () => {
  it("shows the rows that are still here with their state, the progress over them, and only the next required row open", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }));
    await screen.findByTestId("project-checklist");
    expect(screen.getByTestId("checklist-progress").textContent).toContain("33% done (1 of 3)");
    const state = (row: string) => screen.getByTestId(`checklist-row-${row}`).getAttribute("data-state");
    // DEC 263: the done/default AI row has no Needs you step or connect action; all other Code states stay visible.
    expect(screen.queryByTestId("checklist-row-aiAndSpend")).toBeNull();
    expect(screen.queryByTestId("checklist-ai-connect")).toBeNull();
    expect(["repos", "invites", "firstTask"].map(state)).toEqual(["done", "optional", "needs_you"]);
    const open = (row: string) => (screen.getByTestId(`checklist-row-${row}`).querySelector("details") as HTMLDetailsElement).open;
    expect(open("firstTask")).toBe(true);
    expect(open("repos")).toBe(false);
    expect(within(screen.getByTestId("checklist-row-repos")).getByText("acme/api")).toBeTruthy();
    await expectNoAxeViolations(document.body);
    f.close();
  });

  // Owner 2026-11-29: the Setup tab is gone and tasks run without a setup. The setup run, the AI evals, the Slack channel and the Linear team have no row here (Slack and Linear are on Settings).
  it("has no setup run, AI evals, Slack or Linear row, and nothing links to a Setup tab; the first task says what it waits for", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }));
    await screen.findByTestId("project-checklist");
    for (const row of ["setupRun", "evalConfirm", "slackChannel", "linear"]) expect(screen.queryByTestId(`checklist-row-${row}`), row).toBeNull();
    expect(screen.queryByTestId("setup-run-row")).toBeNull();
    expect(screen.queryByText(/Setup run|AI evals|Open Setup/u)).toBeNull();
    expect(document.body.innerHTML).not.toContain("tab=setup");
    expect(screen.getByTestId("checklist-row-firstTask").textContent).toContain("Finish the steps above first.");
    f.close();
  });

  it("the progress counts only the rows shown, so a finished and hidden AI row is not counted (1 of 3 over three rows)", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }));
    await screen.findByTestId("project-checklist");
    expect(screen.getAllByTestId(/^checklist-row-/u)).toHaveLength(3);
    expect(screen.getByTestId("checklist-progress").textContent).toContain("1 of 3");
    f.close();
  });
  it("the first task can be started when the only step left above it is optional and the page says the person may start work", async () => {
    const f = mount(h(ProjectChecklist, { project: "web", canStartWork: true }));
    await screen.findByTestId("project-checklist");
    expect(screen.getByTestId("checklist-start-task")).toBeTruthy();
    expect(screen.getByTestId("checklist-row-firstTask").textContent).not.toContain("Finish the steps above first.");
    f.close();
  });
  it("a task that is queued or running marks Start your first task Done, though Code has not counted it yet", async () => {
    const f = mount(h(ProjectChecklist, { project: "web", canStartWork: true, hasOpenTask: true }), { status: () => ({ status: 200, body: checklist({ firstTask: { state: "needs_you", hasTask: false, canStart: true } }) }) });
    await waitFor(() => expect(calls(f, "GET", "/v1/app/projects/web/setup-status")).toHaveLength(1));
    await waitFor(() => { expect(screen.queryByTestId("checklist-start-task")).toBeNull(); });
    expect(screen.queryByTestId("checklist-row-firstTask")?.textContent ?? "").not.toContain("Needs you");
    f.close();
  });
  it("Repos says what the Environment tab says about the install setup, and never blocks on it", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }), { environment: { repos: [{ repo: "web", state: "not_set_up", words: "No setup is saved for this repository." }] } });
    const line = await screen.findByTestId("checklist-environment");
    expect(line.textContent).toContain("Install setup: not saved yet. Last run: failed. It cost $0.31. Tasks still run.");
    expect(within(line).getByRole("link", { name: "Open Setup" }).getAttribute("href")).toBe("/app/projects/web?tab=setup");
    expect(screen.getByTestId("checklist-row-repos").getAttribute("data-state")).toBe("done");
    f.close();
  });
  // Row 139: Code now sends the run's real status, and the page says what the run did instead of "Rovara has not run it yet".
  const notSaved = { repos: [{ repo: "web", state: "not_set_up", words: "No setup is saved for this repository." }] };
  const firstTaskOpen = { firstTask: { state: "needs_you", hasTask: false, canStart: true } };
  it.each([
    ["ready", "Last run: ready. It cost $0.31."], ["failed", "Last run: failed. It cost $0.31."], ["running", "Rovara is getting the project ready now."], ["none", "No setup is saved yet."],
  ])("with a %s setup run and nothing saved, the first-task step and the Repos line say %s and never that Rovara has not run it", async (status, words) => {
    const run = { state: status === "running" ? "running" : "needs_you", status, approval: "none", ...(status === "ready" || status === "failed" ? { costCents: 31 } : {}), ...(status === "failed" ? { failure: "A test command failed." } : {}) };
    const f = mount(h(ProjectChecklist, { project: "web", canStartWork: true }), { environment: notSaved, status: () => ({ status: 200, body: checklist({ setupRun: run, repos: { state: "done", count: 1, items: [{ name: "web", defaultBranch: "main" }] }, progress: { done: 4, total: 8, percent: 50, nextRequired: "firstTask" }, evalConfirm: { state: "done", report: "none" }, ...firstTaskOpen }) }) });
    const next = await screen.findByTestId("checklist-next-setup");
    expect(next.textContent).toContain(words);
    expect((await screen.findByTestId("checklist-environment")).textContent).toContain(words);
    expect(document.body.textContent ?? "").not.toMatch(/has not run it yet/iu);
    if (status === "failed") expect(next.textContent).toContain("A test command failed.");
    f.close();
  });

  it("while the setup run is going, the checklist links to its live view; with no run going it does not", async () => {
    const running = { state: "running", status: "running", approval: "none" }, body = (setupRun: object) => ({ status: 200, body: checklist({ setupRun, repos: { state: "done", count: 1, items: [{ name: "web", defaultBranch: "main" }] }, firstTask: { state: "needs_you", hasTask: false, canStart: true } }) });
    const f = mount(h(ProjectChecklist, { project: "web", canStartWork: true }), { environment: notSaved, status: () => body(running), run: { status: "running", sessionId: "ses_abcde12345abcde12345", taskId: "t1" } });
    expect((await screen.findByRole("link", { name: "Watch it" })).getAttribute("href")).toBe("/app/sessions/ses_abcde12345abcde12345");
    f.close();
    const g = mount(h(ProjectChecklist, { project: "web", canStartWork: true }), { environment: notSaved, status: () => body({ state: "needs_you", status: "failed", approval: "none" }) });
    await screen.findByTestId("checklist-next-setup");
    expect(screen.queryByRole("link", { name: "Watch it" })).toBeNull();
    g.close();
  });

  it("a run that names only its task (or a session id that is not one) links to the task's own address, never a task id as a session id", async () => {
    const running = { state: "running", status: "running", approval: "none" }, body = () => ({ status: 200, body: checklist({ setupRun: running, repos: { state: "done", count: 1, items: [{ name: "web", defaultBranch: "main" }] }, firstTask: { state: "needs_you", hasTask: false, canStart: true } }) });
    const task = "11111111-1111-4111-8111-111111111111";
    const f = mount(h(ProjectChecklist, { project: "web", canStartWork: true }), { environment: notSaved, status: body, run: { status: "running", taskId: task } });
    expect((await screen.findByRole("link", { name: "Watch it" })).getAttribute("href")).toBe(`/t/${task}`);
    f.close();
    const g = mount(h(ProjectChecklist, { project: "web", canStartWork: true }), { environment: notSaved, status: body, run: { status: "running", sessionId: task, taskId: task } });
    expect((await screen.findByRole("link", { name: "Watch it" })).getAttribute("href")).toBe(`/t/${task}`);
    g.close();
  });

  it("the progress counts only the rows shown: a project whose AI is not ready is not 100% however Code counts its own rows", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }), { status: () => ({ status: 200, body: checklist({ progress: { done: 8, total: 8, percent: 100, nextRequired: null }, aiAndSpend: { state: "needs_you", source: "default", companyModelSaved: false, modelBudgetUsd: null } }) }) });
    expect((await screen.findByTestId("checklist-progress")).textContent).toContain("25% done (1 of 4)");
    expect(screen.getByTestId("checklist-ai-needs-you")).toBeTruthy();
    f.close();
  });

  it("Set up later on Invite teammates sends exactly {row, skipped:true}; a refusal shows the sentence the server sent", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }));
    fireEvent.click(await screen.findByTestId("checklist-skip-invites"));
    await waitFor(() => expect(calls(f, "PUT", "/v1/app/projects/web/setup-status/skips")).toHaveLength(1));
    expect(calls(f, "PUT", "/v1/app/projects/web/setup-status/skips")[0]!.body).toEqual({ row: "invites", skipped: true });
    f.close();
    const g = mount(h(ProjectChecklist, { project: "web" }), { post: () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: LEAK } } }) });
    fireEvent.click(await screen.findByTestId("checklist-skip-invites"));
    expect((await screen.findByTestId("checklist-error")).textContent).toBe(LEAK);
    g.close();
    const h2 = mount(h(ProjectChecklist, { project: "web" }), { post: () => ({ status: 500, body: { error: { code: "X", message: LEAK } } }) });
    fireEvent.click(await screen.findByTestId("checklist-skip-invites"));
    // A 500 is never a refusal's sentence (Cloud never words one): the page's own words, never its text.
    expect((await screen.findByTestId("checklist-error")).textContent).toBe("That couldn't be saved just now. Try again.");
    h2.close();
  });

  it("skipped optional rows say so and count; the checklist hides on the project page once everything is done or skipped", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }), { status: () => ({ status: 200, body: checklist({ invites: { state: "skipped" } }) }) });
    expect((await screen.findByTestId("checklist-row-invites")).textContent).toContain("Skipped (optional)");
    f.close();
    const g = mount(h(ProjectChecklist, { project: "web" }), { status: () => ({ status: 200, body: checklist({ invites: { state: "skipped" }, firstTask: { state: "done", hasTask: true, canStart: false } }) }) });
    await waitFor(() => expect(calls(g, "GET", "/v1/app/projects/web/setup-status")).toHaveLength(1));
    expect(screen.queryByTestId("project-checklist")).toBeNull();
    g.close();
  });

  // Opus N2 (DEC 540): a Slack workspace whose state this build does not know is "unknown", not "not added".
  it.each([[{ workspace: null }, "Slack not added (optional)"], [{ workspace: { teamName: "Acme", state: "connected", connectedAt: "2026-11-17T00:00:00Z", connectedBy: { kind: "operator" } } }, "Slack connected"],
    [{ workspace: { teamName: "Acme", state: "paused_by_future_code", connectedAt: "2026-11-17T00:00:00Z", connectedBy: { kind: "operator" } } }, "Slack unknown"]])("the company line for Slack %j says %s", async (slack, words) => {
    const f = mount(h(CompanySetupLine, {}), { slack });
    await screen.findByTestId("checklist-company");
    await waitFor(() => { const line = screen.getByTestId("checklist-company").textContent ?? ""; expect(line).toContain("GitHub connected"); expect(line).toContain(words); });
    if (words === "Slack unknown") expect(screen.getByTestId("checklist-company").textContent).not.toContain("not added");
    f.close();
  });
  it("is read-only for a person who can't change the project, pointing to the company's admins without asking for the admin-only members list", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }), { status: () => ({ status: 200, body: checklist({ viewer: { companyRole: "member", projectAdmin: false, canSkip: false } }) }) });
    expect(await screen.findByText("Ask your company's admins to finish setup.")).toBeTruthy();
    expect(calls(f, "GET", "/v1/app/org/members")).toHaveLength(0);
    expect(screen.queryByTestId("checklist-skip-invites")).toBeNull();
    expect(screen.queryByTestId("checklist-company")).toBeNull();
    f.close();
  });

  it("shows nothing while Code doesn't serve the checklist; an unreadable read shows the sentence the server sent", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }), { status: () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: SETUP_CHECKLIST_WORDS.notYet } } }) });
    await waitFor(() => expect(calls(f, "GET", "/v1/app/projects/web/setup-status")).toHaveLength(1));
    expect(screen.queryByTestId("project-checklist")).toBeNull();
    f.close();
    const g = mount(h(ProjectChecklist, { project: "web" }), { status: () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: LEAK } } }) });
    expect((await screen.findByTestId("checklist-read-error")).textContent).toBe(LEAK);
    g.close();
  });

  it("the first task is offered only when Code says it can start", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }), { status: () => ({ status: 200, body: checklist({ firstTask: { state: "needs_you", hasTask: false, canStart: true } }) }) });
    expect((await screen.findByTestId("checklist-start-task")).getAttribute("href")).toBe("/app/projects/web#start-work");
    f.close();
  });
});

describe("Project settings", () => {
  it("a manager gets Archive and Also set up, no link to a Setup tab, no Re-run setup and no Re-check", async () => {
    const f = mount(h(MantineDesktopArea, { children: h(ProjectSettingsTab, { project: "web", canEdit: true }) }));
    expect(await screen.findByRole("button", { name: "Review archive" })).toBeTruthy();
    expect(screen.getByTestId("settings-also")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Open Setup" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Re-run setup|Re-check setup/u })).toBeNull();
    // One-plan C.3: the company model link sits once in How we work on the same Settings tab, never twice.
    expect(screen.queryByRole("link", { name: "AI models for each step" })).toBeNull();
    f.close();
  });

  it("the sections come in the mock's order (12-11), with Archive last and the optional extras before it", async () => {
    const f = mount(h(MantineDesktopArea, { children: h(ProjectSettingsTab, { project: "web", canEdit: true }) }));
    await screen.findByRole("button", { name: "Review archive" });
    const order = (heading: string) => screen.getByRole("heading", { name: heading });
    const before = (a: string, b: string) => expect(order(a).compareDocumentPosition(order(b)) & Node.DOCUMENT_POSITION_FOLLOWING, a + " before " + b).toBeTruthy();
    // Mocks 12-11 frame 08: People, Where tasks can start, the limit for one task, then the extras, with Archive last.
    before("People in this project", "Where tasks can start");
    before("Where tasks can start", "Limit for one task");
    before("Limit for one task", "General");
    before("General", "Also set up");
    before("Also set up", "Archive or restore");
    expect(document.getElementById("people")?.textContent).toContain("People in this project");
    f.close();
  });

  it("explains an archived project's running tasks consistently and accessibly", async () => {
    const f = mount(h(MantineDesktopArea, { children: h(ProjectSettingsTab, { project: "web", canEdit: true }) }), { archived: true });
    try {
      const summary = await screen.findByText("This project is archived. New work stops. Running tasks stop at their next step.");
      expect(summary.textContent).not.toMatch(/existing work continues/i);
      await expectNoAxeViolations(screen.getByTestId("project-settings-lifecycle"));
    } finally { f.close(); }
  });

  it("a project user gets no Archive", async () => {
    const f = mount(h(MantineDesktopArea, { children: h(ProjectSettingsTab, { project: "web", canEdit: false }) }), { role: "member" });
    await screen.findByTestId("project-settings-lifecycle-none");
    // One-plan C.3: the company model link sits once in How we work on the same Settings tab, never twice.
    expect(screen.queryByRole("link", { name: "AI models for each step" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Re-run setup" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Review archive" })).toBeNull();
    f.close();
  });
});

describe("only the optional Invite row left", () => {
  // Beta walk 2026-11-29: Invite teammates, still Optional, kept every project on "Finish setting up" at 75%. Nothing is owed, so the page and Home stop offering it; the percent stays Code's own reading.
  const onlyInvite = () => ({ status: 200, body: checklist({ firstTask: { state: "done", hasTask: true, canStart: false } }) });
  it("leaves the project page", async () => {
    const f = mount(h(ProjectChecklist, { project: "web" }), { status: onlyInvite });
    await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/projects/web/setup-status")).toBe(true));
    await waitFor(() => expect(screen.queryByTestId("project-checklist")).toBeNull());
    f.close();
  });
  it("leaves Home's Finish setting up", async () => {
    const f = mount(h(FinishSetup, {}), { status: onlyInvite });
    await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/projects/web/setup-status")).toBe(true));
    expect(screen.queryByTestId("home-finish-setup")).toBeNull();
    f.close();
  });
});

describe("Home's reads of the setup checklists (beta 12-14: they ran beside the task list that paints Today)", () => {
  const setups = (f: ReturnType<typeof mount>) => calls(f, "GET", "/v1/app/projects/web/setup-status");
  /** What Today does: the section is drawn from `useFinishSetup(after)`, `after` being "the task list has answered". */
  function Today({ after }: { after: boolean }) { const state = useFinishSetup(after); return state === undefined ? null : h(FinishSetupSection, { state }); }
  it("asks nothing until the task list has answered, then asks", async () => {
    const f = mount(h(Today, { after: false }));
    await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/nav")).toBe(true));
    await new Promise((done) => setTimeout(done, 60));
    expect(setups(f)).toHaveLength(0);
    expect(screen.queryByTestId("home-finish-setup")).toBeNull();
    f.close();
    const g = mount(h(Today, { after: true }));
    expect(await screen.findByTestId("home-finish-setup")).toBeTruthy();
    expect(setups(g)).toHaveLength(1);
    g.close();
  });
  it("asks about the first three projects only", async () => {
    const f = mount(h(Today, { after: true }), { projects: ["web", "p2", "p3", "p4", "p5", "p6"] });
    await screen.findByTestId("home-finish-setup");
    await new Promise((done) => setTimeout(done, 60));
    const asked = f.request.mock.calls.map(([r]) => String(r.path)).filter((path) => path.endsWith("/setup-status"));
    expect(asked.length).toBeLessThanOrEqual(3);
    f.close();
  });
  it("remembers a project with nothing left to do, and does not ask about it again on the next visit", async () => {
    const whole = () => ({ status: 200, body: checklist({ firstTask: { state: "done", hasTask: true, canStart: false } }) });
    const f = mount(h(Today, { after: true }), { status: whole });
    await waitFor(() => expect(setups(f)).toHaveLength(1));
    await waitFor(() => expect(f.storage.get("rovara.finish-setup-complete.web")).toBeDefined());
    const at = f.storage.get("rovara.finish-setup-complete.web")!;
    f.close();
    const g = mount(h(Today, { after: true }), { status: whole, storage: { "rovara.finish-setup-complete.web": at } });
    await waitFor(() => expect(g.request.mock.calls.some(([r]) => r.path === "/v1/app/nav")).toBe(true));
    await new Promise((done) => setTimeout(done, 60));
    expect(setups(g)).toHaveLength(0);
    g.close();
  });
  it("asks again once that memory is six hours old, and about a project that is not finished", async () => {
    const old = String(Date.now() - 7 * 36e5);
    const f = mount(h(Today, { after: true }), { storage: { "rovara.finish-setup-complete.web": old } });
    expect(await screen.findByTestId("home-finish-setup")).toBeTruthy();
    expect(setups(f)).toHaveLength(1);
    f.close();
  });
});

describe("Home", () => {
  it("shows a Finish setting up card for an unfinished project", async () => {
    const f = mount(h(FinishSetup, {}));
    const card = await screen.findByTestId("home-finish-setup");
    expect(card.textContent).toContain("web");
    expect(card.textContent).toContain("1 of 3 steps done · Next: start your first task");
    expect(screen.getByRole("heading", { name: /Finish setting up/u })).toBeTruthy();
    f.close();
  });

  it("points an admin with no project to Pick repos, and a member to the admins without asking for the members list", async () => {
    const f = mount(h(FinishSetup, {}), { projects: [] });
    expect((await screen.findByRole("link", { name: "Pick repos" })).getAttribute("href")).toBe("/app/onboard?step=repositories");
    f.close();
    const g = mount(h(FinishSetup, {}), { projects: [], role: "member" });
    expect(await screen.findByText("Ask your company's admins to add you to a project.")).toBeTruthy();
    expect(calls(g, "GET", "/v1/app/org/members")).toHaveLength(0);
    g.close();
  });
});
