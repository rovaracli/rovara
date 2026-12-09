// @vitest-environment jsdom
// SLACK-LINK-L1: "You're not in a company yet" tells a person who already uses Rovara with GitHub what to do (a Slack sign-in is a different person until it is connected from
// Account, Sign-in methods). The words are exact and promise nothing more: no linking from any Slack workspace, no matching by email.
import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { App } from "../../packages/ui/src/App.js";
import { SLACK_LINK_NO_COMPANY_WORDS } from "../../packages/ui/src/screens/onboarding/CompanyScreens.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };

function mount(options: { slackTeamId?: string; name?: string; github?: boolean; readFails?: boolean } = {}) {
 const f = fakeHost(async request => request.path === "/v1/app/me/sign-in-workspace" && options.readFails !== true ? { status: 200, body: { ...(options.name === undefined ? {} : { name: options.name }), ...(options.slackTeamId === undefined ? {} : { slackTeamId: options.slackTeamId }) } } : { status: 403, body: { error: { code: "NO_COMPANY", message: "You're not in a company yet." } } });
 f.host.signInOffer = async () => ({ slack: true, github: options.github ?? true });
 const query = createQueryClient();
 const router = createMemoryRouter(appRoutes(features), { initialEntries: ["/app/start"] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...f, close: () => { view.unmount(); router.dispose(); query.clear(); } };
}

describe("the no-company page (SLACK-LINK-L1, auth phase 0 items 1, 2, 7)", () => {
 it("keeps the owner's words about connecting this Slack sign-in, promising nothing more", async () => {
  const m = mount();
  expect(await screen.findByRole("heading", { name: "Let's find your team" })).toBeTruthy();
  expect(screen.getByTestId("start-github").textContent).toBe("Already use Rovara with GitHub? Sign in with GitHub, then go to Account → Sign-in methods → Connect Slack.");
  expect(screen.getByTestId("start-invite").textContent).toContain("Open the link from your invite, or paste it here.");
  expect(screen.getByTestId("start-github").textContent ?? "").not.toMatch(/any (Slack )?workspace|same email|automatically|merge/iu);
  m.close();
 });

 it("greets a known person by first name, and says a Slack sign-in is not linked to a company", async () => {
  const m = mount({ slackTeamId: "T0123ABCD", name: "Sam Lee" });
  expect(await screen.findByRole("heading", { name: "Welcome, Sam. Let's find your team." })).toBeTruthy();
  expect(screen.getByText("This Slack sign-in isn't linked to a company. Sign in the way you usually do, or link it under Account.")).toBeTruthy();
  expect(screen.getByTestId("identity-who").textContent).toBe("Signed in as Sam Lee with Slack");
  m.close();
 });

 it("orders the page: the invite, then 'already use Rovara another way' with a real button, and Create a company last (the main button only because nothing was found)", async () => {
  const m = mount();
  const create = await screen.findByTestId("start-create");
  await screen.findByTestId("start-github-instead");
  const order = [screen.getByTestId("start-invite"), screen.getByTestId("start-github"), screen.getByTestId("start-github-instead"), screen.getByTestId("start-duplicate"), create, screen.getByTestId("identity-strip")];
  order.slice(1).forEach((node, index) => expect(order[index]!.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING, String(index)).toBeTruthy());
  // AUTH-P1 (S3): nothing was found for this person, so Create is the main button and "Sign in with GitHub" is the second.
  expect(create.textContent).toBe("Create a company");
  expect(create.className).toContain("rv-button-primary");
  expect(screen.getByTestId("start-github-instead").className).not.toContain("rv-button-primary");
  expect(screen.getByTestId("start-duplicate").textContent).toMatch(/already on Rovara\? Ask them for an invite/u);
  m.close();
 });

 it("'Sign in with GitHub instead' signs out and asks for GitHub next; it is not offered where GitHub sign-in is off", async () => {
  const m = mount();
  fireEvent.click(await screen.findByTestId("start-github-instead"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenCalledWith({ next: "github" }));
  expect(m.host.signIn).not.toHaveBeenCalled();
  m.close();
  const off = mount({ github: false });
  await screen.findByTestId("start-create");
  expect(screen.queryByTestId("start-github-instead")).toBeNull();
  off.close();
 });

 it("always shows both exits, whoever signed in and even when nothing can be read", async () => {
  for (const options of [{}, { slackTeamId: "T0123ABCD" }, { readFails: true }]) {
   const m = mount(options);
   expect((await screen.findByTestId("identity-sign-out")).textContent).toBe("Sign out");
   expect(screen.getByTestId("identity-switch").textContent).toBe("Use another sign-in method");
   if ("readFails" in options) { await waitFor(() => expect(m.request).toHaveBeenCalled()); expect(screen.getByTestId("identity-who").textContent).toBe("Signed in"); }
   m.close();
  }
 });

 it("Sign out ends the sign-in; 'Use another sign-in method' ends it and asks the sign-in page to say so; a failed sign-out says so", async () => {
  const m = mount();
  fireEvent.click(await screen.findByTestId("identity-sign-out"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenLastCalledWith(undefined));
  fireEvent.click(screen.getByTestId("identity-switch"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenLastCalledWith({ next: "switch" }));
  (m.host.signOut as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("no"));
  fireEvent.click(screen.getByTestId("identity-sign-out"));
  expect((await screen.findByTestId("identity-sign-out-failed")).textContent).toBe("Couldn't sign out. Try again.");
  m.close();
 });
});

// G1205-241: a Slack link opened by someone Rovara knows no company for (a separate identity) says so on the link's page, names who can invite them, and offers no sign-in with Slack and no new company.
describe("a Slack link opened by a person in no company (G1205-241)", () => {
 const start = (path: string) => {
  const f = fakeHost(async () => ({ status: 403, body: { error: { code: "NO_COMPANY", message: "You're not in a company yet." } } }));
  const navigate = vi.fn<(path: string) => void>();
  f.host.currentPath = () => path;
  f.host.navigate = navigate;
  const view = renderUi(h(App, { host: f.host, createRouter: routes => createMemoryRouter(routes, { initialEntries: [path] }) }));
  return { ...f, navigate, close: () => view.unmount() };
 };
 it("says they are not in a company, who can invite them, and offers only the two exits", async () => {
  const m = start("/app/account/slack/link/" + "T".repeat(32));
  expect((await screen.findByTestId("slack-link-no-company")).textContent).toContain(SLACK_LINK_NO_COMPANY_WORDS);
  expect(SLACK_LINK_NO_COMPANY_WORDS).toContain("Ask a company owner or admin to invite you");
  expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Use another sign-in method", "Sign out"]);
  expect(document.body.textContent ?? "").not.toMatch(/sign in with slack|create your company|environment/iu);
  expect(m.navigate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId("identity-sign-out"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenCalledOnce());
  m.close();
 });
 it("a look-alike address (/app/account/slack/linked) still moves to the no-company page", async () => {
  const m = start("/app/account/slack/linked");
  await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app/start"));
  expect(screen.queryByTestId("slack-link-no-company")).toBeNull();
  m.close();
 });
 it("every other address still moves to the no-company page", async () => {
  const m = start("/app/home");
  await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app/start"));
  expect(screen.queryByTestId("slack-link-no-company")).toBeNull();
  m.close();
 });
});
