// @vitest-environment jsdom
// Auth phase 1 (design 2026-12-09, items 16 to 20): the Start page (S3), no second naming or sign-in after creating a company (item 17), the join problem pages that keep the invite (item 18),
// setup in two steps (item 19), the You / Company bridge lines and the one Slack link (item 20), and the carry-overs (the S10 note, the identity strip, the collapsed sidebar's pill).
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { AppHostProvider, type AppHost } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { CreateCompanyScreen, JoinScreen, StartScreen, START_NOT_AN_INVITE } from "../../packages/ui/src/screens/onboarding/CompanyScreens.js";
import { inviteTokenOf } from "../../packages/ui/src/screens/onboarding/invite-paste.js";
import { SignedOutRoute, STILL_SIGNED_IN_WORDS } from "../../packages/ui/src/screens/signed-out/SignedOutRoute.js";
import { OnboardScreen } from "../../packages/ui/src/screens/onboarding/OnboardScreen.js";
import { SlackRow } from "../../packages/ui/src/screens/setup/ProjectChecklist.js";
import { EnvironmentPill } from "../../packages/ui/src/shell/EnvironmentPill.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

type Extra = Partial<AppHost>;
const TOKEN = "rvi_" + "A".repeat(32);
function show(node: ReactNode, path: string, extra: Extra = {}, answer?: Parameters<typeof fakeHost>[0]) {
 const f = fakeHost(answer), navigate = vi.fn<(url: string) => void>();
 Object.assign(f.host, extra, { navigate });
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [path], children: node }) }) }), { theme: "light" });
 return { ...f, navigate, ui, close() { ui.unmount(); query.clear(); } };
}
const identity = (body: Record<string, unknown>) => async (request: { path: string }) => request.path === "/v1/app/me/sign-in-workspace" ? { status: 200, body } : { status: 403, body: { error: { code: "NO_COMPANY", message: "x" } } };

describe("the invite box on the Start page: what it accepts", () => {
 it("takes the invite link or the bare token, and nothing else", () => {
  expect(inviteTokenOf(`https://app.rovara.example/app/join#invite=${TOKEN}`)).toBe(TOKEN);
  expect(inviteTokenOf(`  http://localhost:8787/app/join#invite=${TOKEN}\n`)).toBe(TOKEN);
  expect(inviteTokenOf(TOKEN)).toBe(TOKEN);
 });
 it.each([
  ["empty", ""], ["words", "please let me in"], ["a script address", `javascript:alert(1)//join#invite=${TOKEN}`], ["a data address", `data:text/html,/join#invite=${TOKEN}`],
  ["another page", `https://x.example/app/home#invite=${TOKEN}`], ["the token in the query", `https://x.example/app/join?invite=${TOKEN}`], ["a query beside the fragment", `https://x.example/app/join?a=1#invite=${TOKEN}`],
  ["credentials in the address", `https://user:pw@x.example/app/join#invite=${TOKEN}`], ["a short token", "https://x.example/app/join#invite=abc"], ["a token with markup", "https://x.example/app/join#invite=<b>" + "A".repeat(30)],
  ["a token that is too long", "B".repeat(129)], ["two links", `https://x.example/app/join#invite=${TOKEN} https://y.example/app/join#invite=${TOKEN}`],
 ])("refuses %s", (_case, text) => { expect(inviteTokenOf(text)).toBeUndefined(); });
});

describe("the Start page (S3)", () => {
 const start = (extra: Extra = {}, body: Record<string, unknown> = { name: "Sam Lee" }) => show(h(StartScreen), "/app/start", { signInOffer: async () => ({ slack: true, github: true }), openInviteLink: vi.fn(), ...extra }, identity(body));
 it("has the owner's sections in order, nothing 'found for you' yet, and Create as the main button because nothing was found", async () => {
  const m = start();
  expect(await screen.findByRole("heading", { name: "Welcome, Sam. Let's find your team." })).toBeTruthy();
  const sections = [screen.getByTestId("start-invite"), screen.getByTestId("start-another"), screen.getByTestId("start-new"), screen.getByTestId("identity-strip")];
  sections.slice(1).forEach((node, index) => expect(sections[index]!.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING, String(index)).toBeTruthy());
  expect(screen.getAllByRole("heading", { level: 2 }).map(heading => heading.textContent)).toEqual(["Have an invite?", "Already use Rovara another way?", "Start a new company"]);
  expect(document.body.textContent).not.toMatch(/found for you|uses Rovara in your Slack/iu);
  expect(screen.getByTestId("start-create").textContent).toBe("Create a company");
  expect(screen.getByTestId("start-create").className).toContain("rv-button-primary");
  expect(screen.getByTestId("start-github-instead").className).not.toContain("rv-button-primary");
  expect(screen.getByTestId("start-github-instead").textContent).toBe("Sign in with GitHub");
  fireEvent.click(screen.getByTestId("start-create"));
  expect(m.navigate).toHaveBeenCalledWith("/app/create-company");
  await expectNoAxeViolations(m.ui.container);
  m.close();
 });
 it("opens the join page for a pasted invite link, and the token goes to the host only", async () => {
  const open = vi.fn<(token: string) => void>(), m = start({ openInviteLink: open });
  fireEvent.change(await screen.findByLabelText("Invite link"), { target: { value: `https://app.rovara.example/app/join#invite=${TOKEN}` } });
  fireEvent.click(screen.getByTestId("start-invite-open"));
  expect(open).toHaveBeenCalledExactlyOnceWith(TOKEN);
  expect(screen.queryByTestId("start-invite-not-an-invite")).toBeNull();
  expect(m.request.mock.calls.some(([request]) => JSON.stringify(request).includes(TOKEN))).toBe(false);
  m.close();
 });
 it("negative: text that is not an invite opens nothing, says so in the app's own words, and sends nothing", async () => {
  const open = vi.fn<(token: string) => void>(), m = start({ openInviteLink: open });
  const box = await screen.findByLabelText("Invite link");
  expect(screen.getByTestId<HTMLButtonElement>("start-invite-open").disabled).toBe(true);
  for (const text of ["hello", "https://evil.example/app/join?invite=" + TOKEN, "javascript:alert(1)"]) {
   fireEvent.change(box, { target: { value: text } });
   fireEvent.click(screen.getByTestId("start-invite-open"));
   expect((await screen.findByTestId("start-invite-not-an-invite")).textContent).toBe(START_NOT_AN_INVITE);
  }
  expect(open).not.toHaveBeenCalled();
  fireEvent.change(box, { target: { value: "x" } });
  expect(screen.queryByTestId("start-invite-not-an-invite")).toBeNull();
  m.close();
 });
 it("has no paste box on a host with no invite links, and no GitHub button where GitHub sign-in is off", async () => {
  const m = show(h(StartScreen), "/app/start", { signInOffer: async () => ({ slack: true, github: false }) }, identity({}));
  await screen.findByTestId("start-create");
  expect(screen.queryByLabelText("Invite link")).toBeNull();
  expect(screen.queryByTestId("start-github-instead")).toBeNull();
  m.close();
 });
 it("'Sign in with GitHub' signs out and asks for GitHub next", async () => {
  const m = start();
  fireEvent.click(await screen.findByTestId("start-github-instead"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenCalledWith({ next: "github" }));
  m.close();
 });
});

describe("the identity strip names how this sign-in signed in", () => {
 const strip = async (body: Record<string, unknown>) => { const m = show(h(StartScreen), "/app/start", {}, identity(body)); await screen.findByTestId("identity-who"); await waitFor(() => expect(m.request).toHaveBeenCalled()); return m; };
 it.each([
  [{ name: "Sam Lee", email: "sam@acme.example", method: "slack", workspaceName: "Acme HQ", slackTeamId: "T0123ABCD" }, "Signed in as Sam Lee (sam@acme.example) with Slack in Acme HQ"],
  [{ name: "Sam Lee", email: "sam@acme.example", method: "github" }, "Signed in as Sam Lee (sam@acme.example) with GitHub"],
  [{ name: "Sam Lee", email: "sam@acme.example", method: "oidc" }, "Signed in as Sam Lee (sam@acme.example) with email"],
  [{ email: "sam@acme.example", method: "github" }, "Signed in as sam@acme.example with GitHub"],
  [{ name: "Sam Lee", slackTeamId: "T0123ABCD" }, "Signed in as Sam Lee with Slack"],
  [{ name: "Sam Lee" }, "Signed in as Sam Lee"],
  [{}, "Signed in"],
  [{ name: "Sam Lee", method: "google", email: "x" }, "Signed in"],
 ])("%j reads: %s", async (body, words) => {
  const m = await strip(body);
  await waitFor(() => expect(screen.getByTestId("identity-who").textContent).toBe(words));
  m.close();
 });
 it("shows a workspace name only for a Slack sign-in", async () => {
  const m = await strip({ name: "Sam", method: "github", workspaceName: "Acme HQ" });
  await waitFor(() => expect(screen.getByTestId("identity-who").textContent).toBe("Signed in as Sam with GitHub"));
  m.close();
 });
});

describe("no second naming and no second sign-in after creating a company (item 17)", () => {
 const create = async (answer: { status: number; body: unknown }) => {
  const m = show(h(CreateCompanyScreen), "/app/create-company", {}, async request => request.method === "POST" ? answer : request.path === "/v1/app/me/sign-in-workspace" ? { status: 200, body: { name: "Sam" } } : { status: 403, body: { error: { code: "NO_COMPANY", message: "x" } } });
  fireEvent.change(await screen.findByLabelText("Company name"), { target: { value: "Acme" } });
  fireEvent.change(screen.getByLabelText("Access code"), { target: { value: "code-1" } });
  fireEvent.click(screen.getByTestId("create-company-submit"));
  return m;
 };
 it("goes straight to setup when the sign-in now carries the company: no sign-in is started", async () => {
  const m = await create({ status: 201, body: { companyId: "org_aaaaaaaaaaaaaaaaaaaa" } });
  await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app/onboard"));
  expect(m.host.signIn).not.toHaveBeenCalled();
  m.close();
 });
 it("falls back to one sign-in only when Cloud says it could not give the session its company (an older Code)", async () => {
  const m = await create({ status: 201, body: { companyId: "org_aaaaaaaaaaaaaaaaaaaa", signInAgain: true } });
  await waitFor(() => expect(m.host.signIn).toHaveBeenCalledWith("/app/onboard"));
  expect(m.navigate).not.toHaveBeenCalled();
  m.close();
 });
 it("negative: an answer that is not Cloud's shape goes nowhere and says so", async () => {
  for (const body of [{ companyId: "not-a-company" }, { companyId: "org_aaaaaaaaaaaaaaaaaaaa", signInAgain: false }, { companyId: "org_aaaaaaaaaaaaaaaaaaaa", next: "/app/admin" }, {}]) {
   const m = await create({ status: 201, body });
   expect(((await screen.findByTestId("create-company-error")).textContent ?? "").length).toBeGreaterThan(0);
   expect(m.navigate).not.toHaveBeenCalled();
   expect(m.host.signIn).not.toHaveBeenCalled();
   m.close();
  }
 });
 it("/app/welcome opens the app and /app/no-company opens the Start page; neither is a screen of its own", async () => {
  const routes = appRoutes({ localAgents: false, admin: false, usage: false, chains: false, describe: false, notices: false });
  const find = (path: string) => routes.find(route => route.path === path);
  expect(find("/app/welcome")?.lazy).toBeUndefined();
  expect(find("/app/no-company")?.lazy).toBeUndefined();
  for (const [from, to] of [["/app/welcome", "/app"], ["/app/welcome?joined=1", "/app"], ["/app/no-company", "/app/start"]] as const) {
   const router = createMemoryRouter(routes, { initialEntries: [from] }), f = fakeHost(identity({})), query = createQueryClient();
   const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }), { theme: "light" });
   await waitFor(() => expect(router.state.location.pathname).toBe(to));
   // The page the address opens is drawn (the Start page, or the app's shell with its own reads), then the test ends.
   if (to === "/app/start") await screen.findByTestId("start");
   view.unmount();
   query.clear();
   router.dispose();
  }
 });
});

describe("the join problem pages keep the invite (item 18)", () => {
 const join = (path: string, details: ReturnType<NonNullable<AppHost["joinProblem"]>>, offer: { slack: boolean; github: boolean } | "unknown" = { slack: true, github: true }) =>
  show(h(JoinScreen), path, { joinProblem: () => details, signInOffer: async () => offer === "unknown" ? undefined : offer }, undefined);
 it("a wrong email names the invited address (masked) and the one that signed in, and 'Sign in another way' starts another sign-in for the same invite", async () => {
  const m = join("/app/join?email=mismatch", Promise.resolve({ kind: "mismatch", companyName: "Acme", invitedEmail: "s***@acme.example", signedInEmail: "sam@gmail.example" }));
  await waitFor(() => expect(screen.getByTestId("join-problem").textContent).toBe("This invite is for s***@acme.example. You signed in as sam@gmail.example."));
  expect(screen.getByTestId("join-what-next").textContent).toContain("Sign in another way");
  fireEvent.click(await screen.findByTestId("join-another-github"));
  expect(m.host.signIn).toHaveBeenLastCalledWith("/app", { join: true, method: "github", chooseAccount: true });
  fireEvent.click(screen.getByTestId("join-another-slack"));
  expect(m.host.signIn).toHaveBeenLastCalledWith("/app", { join: true, method: "slack", differentWorkspace: true });
  // The way back to sign in stays, and is the quieter button.
  expect(screen.getByTestId("join-sign-in-other").className).not.toContain("rv-button-primary");
  await expectNoAxeViolations(m.ui.container);
  m.close();
 });
 it("with nothing kept it keeps the fixed words, and one plain button when Code's offer can't be read", async () => {
  const m = join("/app/join?email=mismatch", Promise.resolve(undefined), "unknown");
  expect((await screen.findByTestId("join-problem")).textContent).toBe("The account you signed in with has a different email from the one this invite was sent to.");
  fireEvent.click(await screen.findByTestId("join-another"));
  expect(m.host.signIn).toHaveBeenLastCalledWith("/app", { join: true });
  m.close();
 });
 it("an unverified email asks for another way too, and links GitHub's email settings", async () => {
  const m = join("/app/join?email=unverified", Promise.resolve({ kind: "unverified", companyName: "Acme", invitedEmail: "s***@acme.example" }));
  expect((await screen.findByTestId("join-problem")).textContent).toBe("The account you signed in with has no verified email, so Rovara can't match it to this invite.");
  expect(screen.getByTestId("join-what-next").textContent).toContain("Sign in another way");
  expect(screen.getByTestId("join-github-emails").getAttribute("href")).toBe("https://github.com/settings/emails");
  fireEvent.click(await screen.findByTestId("join-another-github"));
  expect(m.host.signIn).toHaveBeenLastCalledWith("/app", { join: true, method: "github", chooseAccount: true });
  m.close();
 });
 it("negative: details of another kind than the address named are never shown, and a failed read changes nothing", async () => {
  const other = join("/app/join?email=mismatch", Promise.resolve({ kind: "unverified", companyName: "Acme", invitedEmail: "s***@acme.example", signedInEmail: "sam@gmail.example" }));
  await screen.findByTestId("join-another-github");
  await waitFor(() => expect(other.host.joinProblem).toBeDefined());
  expect(screen.getByTestId("join-problem").textContent).not.toContain("sam@gmail.example");
  other.close();
  const failed = join("/app/join?email=mismatch", Promise.reject(new Error("down")));
  expect((await screen.findByTestId("join-problem")).textContent).toContain("has a different email");
  failed.close();
 });
 it("negative: an invite that can't be used, or one for a person already in a company, offers no 'another way' (a new sign-in could not help)", async () => {
  for (const path of ["/app/join?unusable=1", "/app/join?problem=elsewhere"]) {
   const m = join(path, Promise.resolve(undefined));
   await screen.findByTestId("join-problem");
   expect(screen.queryByTestId("join-another-github")).toBeNull();
   expect(screen.queryByTestId("join-another")).toBeNull();
   m.close();
  }
 });
 it("shows an address in the details as text, never as markup", async () => {
  const m = join("/app/join?email=mismatch", Promise.resolve({ kind: "mismatch", companyName: "Acme", invitedEmail: "a***@x.example", signedInEmail: "<img src=x onerror=alert(1)>@x.example" }));
  await waitFor(() => expect(screen.getByTestId("join-problem").textContent).toContain("<img src=x"));
  expect(document.querySelector("img[src=x]")).toBeNull();
  m.close();
 });
});

describe("signing out says that Slack and GitHub stay signed in here (S10)", () => {
 const page = (from: "slack" | "github" | undefined, path = "/app/signed-out") => show(h(SignedOutRoute), path, { signInOffer: async () => ({ slack: true, github: true }), signedOutFrom: () => from }, undefined);
 it.each([["slack"], ["github"]] as const)("after a %s sign-in it says so, in the owner's words", async from => {
  const m = page(from);
  expect((await screen.findByTestId("signed-out-still-signed-in")).textContent).toBe(STILL_SIGNED_IN_WORDS[from]);
  expect(STILL_SIGNED_IN_WORDS.slack).toBe("You are still signed in to Slack in this browser. To use a different Slack account, choose \"Use a different workspace\" or sign out of Slack first.");
  m.close();
 });
 it("says nothing for a first visit, an unknown provider, or the way a sign-out ends when GitHub starts by itself", async () => {
  for (const from of [undefined, "google" as unknown as "slack"]) {
   const m = page(from, "/app/sign-in");
   await screen.findByTestId("signed-out-sign-in");
   expect(screen.queryByTestId("signed-out-still-signed-in")).toBeNull();
   m.close();
  }
 });
});

describe("setup in two steps (item 19)", () => {
 const me = { developer: { id: "a".repeat(64), name: "Maya", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "cloud", nameIsDefault: false }, identities: [] };
 const mount = (path: string, connected: boolean) => show(h(OnboardScreen), path, {}, async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: me };
  if (request.path === "/v1/app/github/installations") return { status: 200, body: { installations: connected ? [{ installationId: 55, accountLogin: "acme", accountType: "Organization", repositorySelection: "selected", status: "active" }] : [] } };
  if (request.path.startsWith("/v1/app/github/repository-choices")) return { status: 200, body: { repositories: [{ installationId: 55, accountLogin: "acme", fullName: "acme/web", githubRepositoryId: 101, private: true, defaultBranch: "main", projects: [] }], incomplete: false } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } };
 });
 it("is Connect GitHub then Pick repos: no Slack step and no AI step", async () => {
  const m = mount("/app/onboard", false);
  expect(await screen.findByText("Step 1 of 2")).toBeTruthy();
  expect(screen.getAllByRole("listitem").map(item => item.textContent).join("|")).toMatch(/Connect GitHub.*Pick repos/u);
  expect(document.body.textContent).not.toMatch(/Add to Slack|AI and spending|Set up later/u);
  expect(await screen.findByRole("heading", { name: "Connect GitHub" })).toBeTruthy();
  m.close();
 });
 it("'Add a project' with GitHub connected opens the repository picker, never a step that is already done (G1205-227)", async () => {
  const m = mount("/app/onboard", true);
  expect(await screen.findByRole("heading", { name: "Choose repositories" })).toBeTruthy();
  expect(screen.getByText("Step 2 of 2")).toBeTruthy();
  expect(m.request.mock.calls.some(([request]) => request.path.includes("agent-ai") || request.path.includes("/slack"))).toBe(false);
  m.close();
 });
 it("the old step addresses still open their own step (not on the guided path), only once GitHub is connected", async () => {
  const slack = mount("/app/onboard?step=slack", true);
  expect(await screen.findByTestId("slack-step")).toBeTruthy();
  slack.close();
  const ai = mount("/app/onboard?step=ai", true);
  await waitFor(() => expect(ai.request.mock.calls.some(([request]) => request.path.includes("agent-ai"))).toBe(true));
  expect(screen.queryByRole("heading", { name: "Choose repositories" })).toBeNull();
  ai.close();
  for (const step of ["slack", "ai"]) {
   const open = mount(`/app/onboard?step=${step}`, false);
   expect(await screen.findByRole("heading", { name: "Connect GitHub" })).toBeTruthy();
   open.close();
  }
 });
 it("negative: Pick repos is not reachable by address before GitHub is connected", async () => {
  const m = mount("/app/onboard?step=repositories", false);
  expect(await screen.findByRole("heading", { name: "Connect GitHub" })).toBeTruthy();
  m.close();
 });
 it("Slack is an optional row of the checklist: shown until a workspace is connected, never once connected, and nothing while unread", async () => {
  const row = (answer: { status: number; body: unknown }) => show(h(MantineDesktopArea, null, h("ol", null, h(SlackRow))), "/app/projects/web", {}, async request => request.path === "/v1/app/slack" ? answer : { status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } });
  const none = row({ status: 200, body: { workspace: null } });
  const shown = await screen.findByTestId("checklist-row-slack");
  expect(shown.textContent).toContain("Add Rovara to Slack");
  expect(shown.textContent).toContain("Optional");
  expect(screen.getByTestId("slack-add").textContent).toBe("Add to Slack");
  none.close();
  const connected = row({ status: 200, body: { workspace: { state: "connected", teamName: "Acme HQ", teamId: "T0123ABCD" } } });
  await waitFor(() => expect(connected.request).toHaveBeenCalled());
  await new Promise(resolve => setTimeout(resolve, 20));
  expect(screen.queryByTestId("checklist-row-slack")).toBeNull();
  connected.close();
  const broken = row({ status: 500, body: { error: { code: "X", message: "x" } } });
  await waitFor(() => expect(broken.request).toHaveBeenCalled());
  await new Promise(resolve => setTimeout(resolve, 20));
  expect(screen.queryByTestId("checklist-row-slack")).toBeNull();
  broken.close();
 });
});

describe("the environment pill in the collapsed sidebar", () => {
 it("shows a short pill that names the whole environment to a screen reader, and nothing on production", async () => {
  const beta = show(h(MantineDesktopArea, null, h(EnvironmentPill as never, { compact: true } as never)), "/app", { environment: () => ({ label: "Staging" }) });
  const pill = await screen.findByTestId("environment-pill-compact");
  expect(pill.textContent).toBe("Stag");
  expect(pill.getAttribute("aria-label")).toBe("Staging environment");
  beta.close();
  const prod = show(h(MantineDesktopArea, null, h(EnvironmentPill as never, { compact: true } as never)), "/app", {});
  expect(screen.queryByTestId("environment-pill-compact")).toBeNull();
  prod.close();
 });
});
