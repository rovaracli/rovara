// @vitest-environment jsdom
// Public entry (Cloud #643), B2 / B3 / row 5 / item 9: with the public signup switch off every screen reads exactly as it did on cloud/next; the additions show only when the host says `publicEntry`,
// and a help link only when it also says `publicHelp` (a support address is set). One test per row of the review's table (rows 3 to 12).
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import type { ReactElement } from "react";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider, type ApiRequest, type ApiResponse, type AppHost } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { StartScreen } from "../../packages/ui/src/screens/onboarding/CompanyScreens.js";
import { SignupScreen } from "../../packages/ui/src/screens/onboarding/SignupScreen.js";
import { OnboardScreen } from "../../packages/ui/src/screens/onboarding/OnboardScreen.js";
import { SignInChoices } from "../../packages/ui/src/screens/signed-out/SignInChoices.js";
import { AllowanceBannerView } from "../../packages/ui/src/shell/AllowanceBanner.js";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { candidateOf, keepProofReceipts } from "../../packages/ui/src/screens/task-view/proof-visibility.js";
import { useTaskView } from "../../packages/ui/src/api/task-view.js";
import { TRIAL_USED } from "../../packages/ui/src/screens/onboarding/steps/GithubConnectResult.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { projectFixture } from "./support/project-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
type Switch = "off" | "on" | "help";
const environment = (mode: Switch): AppHost["environment"] => mode === "off" ? undefined : () => ({ publicEntry: true, ...(mode === "help" ? { publicHelp: true } : {}) });
const NOT_FOUND: ApiResponse = { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
function mount(element: ReactElement, mode: Switch, answer: (request: ApiRequest) => Promise<ApiResponse> | ApiResponse = () => NOT_FOUND, path = "/app/start", signInOffer?: { slack: boolean; github: boolean }) {
 const f = fakeHost(async request => answer(request)), query = createQueryClient();
 const env = environment(mode);
 if (env) f.host.environment = env;
 if (signInOffer) f.host.signInOffer = async () => signInOffer;
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [path], children: element }) }) }));
 return { ...f, close() { ui.unmount(); query.clear(); } };
}
const asked = (f: ReturnType<typeof mount>, fragment: string) => f.request.mock.calls.some(([request]) => request.path.includes(fragment));
const eligibility = (state: string) => (request: ApiRequest): ApiResponse => request.path === "/v1/app/companies/eligibility" ? { status: 200, body: { state } } : request.path === "/v1/app/me/sign-in-workspace" ? { status: 200, body: { name: "Maya" } } : NOT_FOUND;

describe("row 3: /app/signup", () => {
 it("off: today's words, no new links, Code's plain Sign up or sign in button", () => {
  const f = mount(h(SignupScreen), "off", undefined, "/app/signup");
  expect(screen.getByText("A free trial starts when you connect GitHub.")).toBeTruthy();
  expect(screen.getByText("Turn a useful way of working into something your team can use together.")).toBeTruthy();
  expect(screen.getByText("Have an invite? Open the link you were sent.")).toBeTruthy();
  expect(screen.queryByText(/Trial eligibility is checked/u)).toBeNull();
  expect(screen.queryByRole("link", { name: /Quickstart|Pricing|Get help/u })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Sign up or sign in" }));
  expect(f.host.signIn).toHaveBeenCalledWith("/app");
  f.close();
 });
 it("on: the new words and the public links; the support link only with a support address", () => {
  const on = mount(h(SignupScreen), "on", undefined, "/app/signup");
  expect(screen.getByText("Trial eligibility is checked when you connect GitHub.")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Pricing" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Get help" })).toBeNull();
  on.close();cleanup();
  const help = mount(h(SignupScreen), "help", undefined, "/app/signup");
  expect(screen.getByRole("link", { name: "Get help" })).toBeTruthy();
  help.close();
 });
});

describe("rows 3 and 4 and B3: the sign-in buttons", () => {
 const draw = (mode: Switch, offer: { slack: boolean; github: boolean } | undefined, signup: boolean) => mount(h(SignInChoices, { returnPath: "/app", label: "Sign up or sign in", signup }), mode, undefined, "/app/signup", offer);
 it("off, on the sign-up page, GitHub only: still the one plain button to Code's own method page (the review's row 4)", async () => {
  const f = draw("off", { slack: false, github: true }, true);
  await waitFor(() => expect(f.host.signIn).toBeDefined());
  await new Promise(resolve => setTimeout(resolve, 20));
  const plain = screen.getByRole("button", { name: "Sign up or sign in" });
  expect(screen.queryByRole("button", { name: "Sign in with GitHub" })).toBeNull();
  fireEvent.click(plain);
  expect(f.host.signIn).toHaveBeenCalledWith("/app");
  f.close();
 });
 it("off, both methods: Slack first and GitHub second, exactly as on /app/sign-in, with no third button", async () => {
  const f = draw("off", { slack: true, github: true }, true);
  await screen.findByRole("button", { name: "Sign in with Slack" });
  const buttons = screen.getAllByRole("button");
  expect(buttons.map(button => button.textContent)).toEqual(["Sign in with Slack", "Sign in with GitHub"]);
  expect(buttons[0]!.getAttribute("data-testid")).toBe("signed-out-sign-in");
  f.close();
 });
 it("on, GitHub only: GitHub leads, and Code's own method page is always one button away (B3)", async () => {
  const f = draw("on", { slack: false, github: true }, true);
  const github = await screen.findByRole("button", { name: "Sign in with GitHub" });
  fireEvent.click(github);
  expect(f.host.signIn).toHaveBeenLastCalledWith("/app", { method: "github" });
  fireEvent.click(screen.getByRole("button", { name: "Other ways to sign in" }));
  expect(f.host.signIn).toHaveBeenLastCalledWith("/app");
  f.close();
 });
 it("on, both methods: GitHub, Slack and the other ways; and /app/sign-in (no signup) is the same buttons as off", async () => {
  const f = draw("on", { slack: true, github: true }, true);
  await screen.findByRole("button", { name: "Other ways to sign in" });
  expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Sign in with GitHub", "Sign in with Slack", "Other ways to sign in"]);
  f.close();cleanup();
  const plain = draw("on", { slack: true, github: true }, false);
  await screen.findByRole("button", { name: "Sign in with GitHub" });
  expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Sign in with Slack", "Sign in with GitHub"]);
  plain.close();
 });
});

describe("row 5: /app/start", () => {
 it("off: no read of solo access, no 'Checking workspace options…', no error text, and today's page whatever the read would answer", async () => {
  for (const answer of [eligibility("eligible"), (): ApiResponse => ({ status: 500, body: { error: { code: "X", message: "x" } } })]) {
   const f = mount(h(StartScreen), "off", answer);
   await screen.findByText("Have an invite?");
   await new Promise(resolve => setTimeout(resolve, 30));
   expect(asked(f, "/companies/eligibility")).toBe(false);
   expect(screen.queryByText(/Checking workspace options/u)).toBeNull();
   expect(screen.queryByText(/couldn't check solo access/u)).toBeNull();
   expect(screen.queryByText("Create your workspace")).toBeNull();
   expect(screen.queryByRole("link", { name: "Get help" })).toBeNull();
   expect(screen.getByText("Start a new company")).toBeTruthy();
   expect(screen.getByText(/Let's find your team/u)).toBeTruthy();
   f.close();cleanup();
  }
 });
 it("on: the read is made, the workspace offer shows, and a failed read says so; Get help only with a support address", async () => {
  const eligible = mount(h(StartScreen), "on", eligibility("eligible"));
  await screen.findByText("Create your workspace");
  expect(screen.getByText("Choose your workspace")).toBeTruthy();
  expect(screen.queryByText("Start a new company")).toBeNull();
  expect(screen.queryByRole("link", { name: "Get help" })).toBeNull();
  eligible.close();cleanup();
  const failed = mount(h(StartScreen), "help", () => ({ status: 500, body: { error: { code: "X", message: "x" } } }));
  await screen.findByText(/couldn't check solo access/u);
  expect(screen.getByRole("link", { name: "Get help" })).toBeTruthy();
  failed.close();
 });
});

describe("rows 6 and 7: the GitHub step and the trial-used words", () => {
 const onboarding = (mode: Switch, path: string) => mount(h(OnboardScreen), mode, request => request.path === "/v1/app/github/installations" ? { status: 200, body: { installations: [] } } : request.path === "/v1/app/me" ? { status: 200, body: { developer: { id: "a".repeat(64), name: "Maya", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "cloud", nameIsDefault: false }, identities: [] } } : NOT_FOUND, path);
 it("off: the connect step and the pending-approval line read as today", async () => {
  const f = onboarding("off", "/app/onboard?github=requested");
  await screen.findByText("We'll tell you when your GitHub admin approves it.");
  expect(screen.getByText("Choose the repositories this workspace can work on. GitHub will ask you to review access before you connect.")).toBeTruthy();
  expect(screen.queryByText(/Waiting for your GitHub admin/u)).toBeNull();
  expect(screen.queryByText(/Only select repositories/u)).toBeNull();
  f.close();
 });
 it("on: the new connect words", async () => {
  const f = onboarding("on", "/app/onboard?github=requested");
  await screen.findByText(/Waiting for your GitHub admin/u);
  expect(screen.getByText(/Only select repositories/u)).toBeTruthy();
  f.close();
 });
 it("off: a used trial says today's sentence; on: the new one", async () => {
  expect(TRIAL_USED).toBe("This GitHub account already started a free trial for another organization. Connect a different GitHub account, or ask us about a plan.");
  const off = onboarding("off", "/app/onboard?github=trial_used");
  await screen.findByText(TRIAL_USED);
  off.close();cleanup();
  const on = onboarding("on", "/app/onboard?github=trial_used");
  await screen.findByText("This GitHub account already started a free trial for another organization. Return to that workspace or choose your own AI source.");
  expect(screen.queryByText(TRIAL_USED)).toBeNull();
  on.close();
 });
});

const projectAnswer = (request: ApiRequest): ApiResponse => {
 const path = request.path;
 if (request.method === "GET") {
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
  if (path.startsWith("/v1/app/agents?")) return { status: 200, body: { agents: [] } };
  if (path.endsWith("/machine-size")) return { status: 501, body: { status: "not_set_up", message: "x" } };
  if (path.endsWith("/setup-agent/limits")) return NOT_FOUND;
  return { status: 200, body: projectFixture() };
 }
 return NOT_FOUND;
};
function project(mode: Switch, path = "/app/projects/payments") {
 const query = createQueryClient(), f = fakeHost(async request => projectAnswer(request));
 const env = environment(mode);
 if (env) f.host.environment = env;
 query.setQueryData(["nav"], navFixture({ projects: [{ name: "payments", agents: [], myRole: "contributor" as const }] }));
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [path], children: h(Routes, {}, h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) })) }) }) }));
 return { ...f, close() { ui.unmount(); query.clear(); } };
}
const COMPOSER_LINES = [/Insert an editable test request/u, /Replace the bracketed details/u, /How estimates and spending work/u, /Rovara AI balance at last check/u];

describe("rows 8 and 9: the project page", () => {
 it("off: the start box has none of the new lines and the Setup tab none of the new sentence", async () => {
  const f = project("off");
  await screen.findByTestId("start-composer");
  await screen.findByTestId("start-path");
  for (const words of COMPOSER_LINES) expect(screen.queryByText(words), String(words)).toBeNull();
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Setup" }));fireEvent.click(screen.getByRole("tab", { name: "Setup" }));
  await waitFor(() => expect(screen.getByRole("tab", { name: "Setup" }).getAttribute("aria-selected")).toBe("true"));
  expect(screen.queryByText(/You can draft a task while setup runs/u)).toBeNull();
  expect(screen.queryByRole("link", { name: /Get help with setup/u })).toBeNull();
  f.close();
 });
 it("on: the example, the spending link and (with a support address) the setup help show", async () => {
  const f = project("on");
  await screen.findByRole("button", { name: "Insert an editable test request" });
  expect(screen.getByRole("link", { name: "How estimates and spending work" })).toBeTruthy();
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Setup" }));fireEvent.click(screen.getByRole("tab", { name: "Setup" }));
  await waitFor(() => expect(screen.getByRole("tab", { name: "Setup" }).getAttribute("aria-selected")).toBe("true"));
  expect(screen.queryByText(/You can draft a task while setup runs/u)).toBeNull();
  f.close();cleanup();
  const help = project("help");
  await screen.findByRole("button", { name: "Insert an editable test request" });
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Setup" }));fireEvent.click(screen.getByRole("tab", { name: "Setup" }));
  await screen.findByRole("link", { name: "Get help with setup" });
  help.close();
 });
});

const PASSING = { name: "Unit tests", result: "pass", reason: "314 passed", link: "" };
function proofView(): OneTaskView {
 const base = VIEWS["ready-to-merge"]!;
 const raw = { ...base, proof: { ...(base["proof"] as object), checks: [PASSING] } };
 const view = parseTaskView(raw);
 if (view === undefined) throw new Error("fixture");
 keepProofReceipts(view, {}, { ...raw, checked: { candidate: "a1b2c3d4e5f6".padEnd(64, "0"), rows: [0] } });
 return view;
}
function task(mode: Switch) {
 const f = fakeHost(async () => ({ status: 200, body: {} })), query = createQueryClient();
 const env = environment(mode);
 if (env) f.host.environment = env;
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: undefined }, h(QueryClientProvider, { client: query }, h(MantineDesktopArea, null, h(TaskViewPage, { view: proofView(), sessionId: "ses_" + "a".repeat(20), visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-10T20:00:00.000Z") })))));
 fireEvent.mouseDown(screen.getByRole("tab", { name: "Proof" }));fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
 return { ...f, close() { ui.unmount(); query.clear(); } };
}

describe("rows 10 and 11: the Proof tab, even when Code sends `checked`", () => {
 it("off: no 'Checked candidate', no 'View check details', no help link", async () => {
  const f = task("off");
  await screen.findByTestId("task-view-proof");
  expect(screen.queryByText(/Checked candidate/u)).toBeNull();
  expect(screen.queryByText(/View check details/u)).toBeNull();
  expect(screen.queryByRole("link", { name: /Get help reading Proof/u })).toBeNull();
  f.close();
 });
 it("on: the candidate and the check details show; the help link only with a support address", async () => {
  const on = task("on");
  await screen.findByText(/Checked candidate/u);
  expect(screen.getByTestId("task-view-proof").textContent).toContain("a1b2c3d4e5f6");
  expect(screen.getByText("View check details")).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Get help reading Proof/u })).toBeNull();
  on.close();cleanup();
  const help = task("help");
  await screen.findByRole("link", { name: "Get help reading Proof" });
  help.close();
 });
});

describe("row 12: the 80% allowance banner", () => {
 const read = { state: "set" as const, warn: true, usedUp: false, allowanceUsdMicros: 50_000_000, spentMicros: 40_000_000 };
 const banner = (mode: Switch) => mount(h(AllowanceBannerView, { read, admin: true }), mode);
 it("off: the sentence alone, as today", () => {
  const f = banner("off");
  expect(screen.getByTestId("allowance-banner").textContent).toContain("Connect your own AI key before it runs out.");
  expect(screen.queryByText(/Get help with spending/u)).toBeNull();
  f.close();
 });
 it("on: no help link without a support address; with one, the link", () => {
  const on = banner("on");
  expect(screen.queryByText(/Get help with spending/u)).toBeNull();
  on.close();cleanup();
  const help = banner("help");
  expect(screen.getByRole("link", { name: "Get help with spending" })).toBeTruthy();
  help.close();
 });
});

describe("the task page's poll", () => {
 /** A Code that sends no tag answers the whole view every time, so each poll is a full read with the same words. */
 const twoReads = async (mode: Switch) => {
  const seen: OneTaskView[] = [];
  let refresh = (): void => { throw new Error("not ready"); };
  const Probe = () => { const read = useTaskView("ses_" + "a".repeat(20), true); if (read.state === "ready") { seen.push(read.view); refresh = read.refresh; } return null; };
  const f = mount(h(Probe), mode, () => ({ status: 200, body: { view: structuredClone({ ...VIEWS["ready-to-merge"], checked: { candidate: "ab".repeat(32) } }) } }));
  await waitFor(() => expect(seen.length).toBeGreaterThan(0));
  refresh();
  await waitFor(() => expect(f.request.mock.calls.length).toBeGreaterThan(1));
  await new Promise(resolve => setTimeout(resolve, 50));
  f.close();
  return { first: seen[0]!, last: seen.at(-1)! };
 };
 it("off: an unchanged answer keeps the same view, so nothing below it is drawn again", async () => {
  const { first, last } = await twoReads("off");
  expect(last).toBe(first);
 });
 it("on: each answer is its own view, which still names the revision its proof was read with", async () => {
  const { first, last } = await twoReads("on");
  expect(last).not.toBe(first);
  expect(candidateOf(last)).toBe("ab".repeat(6));
 });
});
