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

function mount(slackTeamId?: string) {
 const f = fakeHost(async request => request.path === "/v1/app/me/sign-in-workspace" && slackTeamId !== undefined ? { status: 200, body: { slackTeamId } } : { status: 403, body: { error: { code: "NO_COMPANY", message: "You're not in a company yet." } } });
 const query = createQueryClient();
 const router = createMemoryRouter(appRoutes(features), { initialEntries: ["/app/no-company"] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...f, close: () => { view.unmount(); router.dispose(); query.clear(); } };
}

describe("You're not in a company yet (SLACK-LINK-L1)", () => {
 it("says how a person who already uses Rovara with GitHub connects this Slack sign-in, in the owner's words, and still offers the invite and create-company ways", async () => {
  const m = mount();
  expect(await screen.findByRole("heading", { name: "You're not in a company yet" })).toBeTruthy();
  expect(screen.getByTestId("no-company-github").textContent).toBe("Already use Rovara with GitHub? Sign in with GitHub, then go to Account → Sign-in methods → Connect Slack.");
  expect(screen.getByTestId("no-company-invite").textContent).toBe("Have an invite? Open the link you were sent.");
  expect(screen.getByTestId("no-company-create").textContent).toBe("Create your company");
  // True words only: it never promises linking from any Slack workspace, nor by email, nor an automatic merge.
  expect(screen.getByTestId("no-company-github").textContent ?? "").not.toMatch(/any (Slack )?workspace|same email|automatically|merge/iu);
  m.close();
 });

 // UX-WAIT-ENV-SIGNIN-1202: a Slack sign-in no company is linked to said so, with Sign out as the main button, so nobody makes a second company by mistake.
 it("says a Slack sign-in is not linked to a company, offers Sign out first and Create your company second", async () => {
  const m = mount("T0123ABCD");
  expect((await screen.findByTestId("no-company-sign-out")).textContent).toBe("Sign out");
  expect(screen.getByText("This Slack sign-in isn't linked to a company. Sign in the way you usually do, or link it under Account.")).toBeTruthy();
  const buttons = screen.getAllByRole("button").map(button => button.textContent);
  expect(buttons.indexOf("Sign out")).toBeLessThan(buttons.indexOf("Create your company"));
  fireEvent.click(screen.getByTestId("no-company-sign-out"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenCalledOnce());
  m.close();
 });

 it("keeps Create your company as the main button, and offers no Sign out, when the sign-in is not a Slack one", async () => {
  const m = mount();
  expect(await screen.findByTestId("no-company-create")).toBeTruthy();
  await waitFor(() => expect(m.request.mock.calls.some(([request]) => request.path === "/v1/app/me/sign-in-workspace")).toBe(true));
  expect(screen.queryByTestId("no-company-sign-out")).toBeNull();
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
 it("says they are not in a company, who can invite them, and offers only Sign out", async () => {
  const m = start("/app/account/slack/link/" + "T".repeat(32));
  expect((await screen.findByTestId("slack-link-no-company")).textContent).toContain(SLACK_LINK_NO_COMPANY_WORDS);
  expect(SLACK_LINK_NO_COMPANY_WORDS).toContain("Ask a company owner or admin to invite you");
  expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Sign out"]);
  expect(document.body.textContent ?? "").not.toMatch(/sign in with slack|create your company|environment/iu);
  expect(m.navigate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId("slack-link-no-company-sign-out"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenCalledOnce());
  m.close();
 });
 it("a look-alike address (/app/account/slack/linked) still moves to the no-company page", async () => {
  const m = start("/app/account/slack/linked");
  await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app/no-company"));
  expect(screen.queryByTestId("slack-link-no-company")).toBeNull();
  m.close();
 });
 it("every other address still moves to the no-company page", async () => {
  const m = start("/app/home");
  await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app/no-company"));
  expect(screen.queryByTestId("slack-link-no-company")).toBeNull();
  m.close();
 });
});
