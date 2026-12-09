// @vitest-environment jsdom
// Auth phase 0 screens (design 2026-12-09): the sign-in page's reasons and way back (S1, S2), the sign-out page, the create-company page (S8), the join problem pages (S6),
// the environment pill (item 10) and the `/rovara link` hint (item 12). Words are exact: they are the product's.
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { AppHostProvider, type AppHost } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { SignedOutRoute, SignOutRoute, reasonDetails } from "../../packages/ui/src/screens/signed-out/SignedOutRoute.js";
import { CreateCompanyScreen, JoinScreen, JOIN_ELSEWHERE_WORDS, JOIN_UNUSABLE, JOIN_UNUSABLE_DETAIL } from "../../packages/ui/src/screens/onboarding/CompanyScreens.js";
import { REQUEST_ACCESS_FORM_URL, requestAccessHref } from "../../packages/ui/src/screens/onboarding/request-access.js";
import { SlackChannelRow } from "../../packages/ui/src/screens/connect/SlackChannelRow.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

type Extra = Partial<AppHost>;
function show(node: ReactNode, path: string, extra: Extra = {}, answer?: Parameters<typeof fakeHost>[0]) {
 const f = fakeHost(answer), navigate = vi.fn<(url: string) => void>();
 Object.assign(f.host, extra, { navigate });
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [path], children: node }) }) }), { theme: "light" });
 return { ...f, navigate, ui, close() { ui.unmount(); query.clear(); } };
}
const signedOut = (path: string, extra: Extra = {}) => show(h(SignedOutRoute), path, { signInOffer: async () => ({ slack: true, github: true }), ...extra });

describe("the sign-in page (S1, S2)", () => {
 it.each([
  ["/app/signed-out", "You've signed out."],
  ["/app/signed-out?reason=ended", "You've signed out."],
  ["/app/sign-in?reason=switch", "Choose how you'd like to sign in."],
  ["/app/sign-in?reason=expired", "Your session ended. Sign in to carry on."],
  ["/app/sign-in?reason=cancelled", "You cancelled sign-in. Try again when you're ready."],
  ["/app/sign-in?reason=timeout", "That took over 10 minutes. Start again."],
  ["/app/sign-in?reason=busy", "Rovara is busy for a moment. Try signing in again shortly."],
  ["/app/sign-in?reason=own_sign_in", "Your company signs in with its own sign-in method. Use that to continue."],
  ["/app/sign-in?reason=removed", "Your access to your company was ended by an admin. Ask an admin if this is a mistake."],
  ["/app/sign-in?reason=turned_off", "Your Rovara sign-in was turned off by an administrator. Contact an administrator."],
  ["/app/sign-in?reason=refused", "Rovara didn't accept that sign-in. Try again, or sign in another way."],
  ["/app/sign-in?reason=failed", "We couldn't finish signing you in. Try again."],
 ])("%s says: %s", async (path, words) => {
  const m = signedOut(path);
  expect((await screen.findByTestId("signed-out-message")).textContent).toBe(words);
  expect(screen.getByRole("heading", { name: "Sign in to Rovara" })).toBeTruthy();
  m.close();
 });

 it("a first visit (/app/sign-in with no reason, or the 'required' code) has no notice, and an unknown code says nothing it was given", async () => {
  for (const path of ["/app/sign-in", "/app/sign-in?reason=required", "/app/sign-in?reason=%3Cb%3Ex%3C%2Fb%3E", "/app/sign-in?reason=__proto__", "/app/sign-in?reason=constructor"]) {
   const m = signedOut(path);
   await screen.findByTestId("signed-out-sign-in");
   expect(screen.queryByTestId("signed-out-message"), path).toBeNull();
   m.close();
  }
  expect(reasonDetails("removed", false)?.tone).toBe("danger");
 });

 it("keeps the way back: Sign in goes to the page the person came from, and the host checks it", async () => {
  const m = signedOut("/app/sign-in?reason=expired&return_to=%2Fapp%2Fprojects%2Fweb");
  await screen.findByTestId("signed-out-sign-in-github");
  fireEvent.click(screen.getByTestId("signed-out-sign-in"));
  expect(m.host.signIn).toHaveBeenLastCalledWith("/app/projects/web", { method: "slack" });
  fireEvent.click(screen.getByTestId("signed-out-sign-in-github"));
  expect(m.host.signIn).toHaveBeenLastCalledWith("/app/projects/web", { method: "github" });
  m.close();
 });

 it("starts GitHub once, with GitHub's account chooser, when the last sign-out asked for it (Sign in with GitHub instead)", async () => {
  const pendingSignIn = vi.fn<() => "github" | undefined>().mockReturnValueOnce("github").mockReturnValue(undefined);
  const m = signedOut("/app/sign-in?reason=switch", { pendingSignIn });
  await waitFor(() => expect(m.host.signIn).toHaveBeenCalledWith("/app", { method: "github", chooseAccount: true }));
  expect(m.host.signIn).toHaveBeenCalledTimes(1);
  expect((await screen.findByTestId("signed-out-message")).textContent).toBe("Taking you to GitHub…");
  m.close();
 });

 it("starts nothing by itself when nothing was asked for", async () => {
  const m = signedOut("/app/sign-in?reason=switch", { pendingSignIn: () => undefined });
  await screen.findByTestId("signed-out-sign-in");
  expect(m.host.signIn).not.toHaveBeenCalled();
  m.close();
 });

 it("shows the environment label as a pill on a labelled page, in place of the old 'Cloud workspace', and nothing on production", async () => {
  const beta = signedOut("/app/sign-in", { environment: () => ({ label: "Beta" }) });
  await screen.findByTestId("signed-out-sign-in");
  expect(screen.getByTestId("environment-pill").textContent).toBe("Beta");
  expect(document.body.textContent).not.toContain("Cloud workspace");
  await expectNoAxeViolations(beta.ui.container);
  beta.close();
  const prod = signedOut("/app/sign-in");
  await screen.findByTestId("signed-out-sign-in");
  expect(screen.queryByTestId("environment-pill")).toBeNull();
  expect(document.body.textContent).not.toContain("Cloud workspace");
  prod.close();
 });
});

describe("the sign-out page (/app/sign-out, also /logout and /signout)", () => {
 it("is one button that signs out, and a way to stay; opening it signs nobody out", async () => {
  const m = show(h(SignOutRoute), "/app/sign-out");
  expect(await screen.findByRole("heading", { name: "Sign out of Rovara?" })).toBeTruthy();
  expect(m.host.signOut).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId("sign-out-cancel"));
  expect(m.navigate).toHaveBeenCalledWith("/app");
  expect(m.host.signOut).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId("sign-out-confirm-button"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenCalledTimes(1));
  await expectNoAxeViolations(m.ui.container);
  m.close();
 });
 it("says so when signing out fails, and lets the person try again", async () => {
  const m = show(h(SignOutRoute), "/app/sign-out");
  (m.host.signOut as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("no"));
  fireEvent.click(await screen.findByTestId("sign-out-confirm-button"));
  expect((await screen.findByTestId("sign-out-failed")).textContent).toBe("Couldn't sign out. Try again.");
  fireEvent.click(screen.getByTestId("sign-out-confirm-button"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenCalledTimes(2));
  m.close();
 });
});

describe("the create-company page (S8)", () => {
 it("opens the deployment's own form address when the host has one, and the default for anything that is not an https link", async () => {
  const own = "https://forms.example.com/request?id=1";
  const m = show(h(CreateCompanyScreen), "/app/create-company", { environment: () => ({ requestAccessUrl: own }) });
  expect(screen.getByTestId("create-company-request-access").getAttribute("href")).toBe(own);
  m.close();
  for (const bad of ["javascript:alert(1)", "http://forms.example.com/x", "mailto:a@b.c", 'https://x.example/"onclick=1', "https://x.example/a b", ""]) expect(requestAccessHref(bad)).toBe(REQUEST_ACCESS_FORM_URL);
  expect(requestAccessHref(undefined)).toBe(REQUEST_ACCESS_FORM_URL);
 });
 const open = () => show(h(CreateCompanyScreen), "/app/create-company", {}, async request => request.path === "/v1/app/me/sign-in-workspace" ? { status: 200, body: { name: "Sam Lee" } } : { status: 403, body: { error: { code: "NO_COMPANY", message: "x" } } });
 it("says it is a private beta with an access code, offers Request access, Back and the identity strip", async () => {
  const m = open();
  expect(await screen.findByRole("heading", { name: "Create your company" })).toBeTruthy();
  expect(screen.getByText("Rovara is in private beta. Name your company and enter the access code the Rovara team gave you.")).toBeTruthy();
  expect(screen.getByLabelText("Access code")).toBeTruthy();
  expect(screen.queryByLabelText("Invite code")).toBeNull();
  const request = screen.getByTestId("create-company-request-access");
  expect(request.textContent).toBe("Request access");
  expect(request.getAttribute("href")).toBe("https://docs.google.com/forms/d/e/1FAIpQLSc2anHyYHbmvf15wIo6lC0KGByPszDpWSXJwjiEAf6IppWIAA/viewform");
  expect(request.getAttribute("href")).toBe(REQUEST_ACCESS_FORM_URL);
  expect(request.getAttribute("target")).toBe("_blank");
  expect(request.getAttribute("rel")).toBe("noopener noreferrer");
  expect(request.getAttribute("href")).not.toMatch(/^mailto:/u);
  expect(screen.getByTestId("create-company-request").textContent).toContain("Is your team already on Rovara? Ask them for an invite instead.");
  fireEvent.click(screen.getByTestId("create-company-back"));
  expect(m.navigate).toHaveBeenCalledWith("/app/start");
  expect((await screen.findByTestId("identity-who")).textContent).toBe("Signed in as Sam Lee");
  fireEvent.click(screen.getByTestId("identity-sign-out"));
  await waitFor(() => expect(m.host.signOut).toHaveBeenCalled());
  await expectNoAxeViolations(m.ui.container);
  m.close();
 });
 it("Create is still off until both fields are filled, and Back never submits", async () => {
  const m = open();
  const create = await screen.findByTestId<HTMLButtonElement>("create-company-submit");
  expect(create.disabled).toBe(true);
  fireEvent.click(screen.getByTestId("create-company-back"));
  expect(m.request.mock.calls.some(([r]) => r.method === "POST")).toBe(false);
  m.close();
 });
});

describe("the join problem pages (S6)", () => {
 const join = (path: string) => show(h(JoinScreen), path, {}, undefined);
 it("an invite that can't be used says why it may be, and the way on", async () => {
  const m = join("/app/join?unusable=1");
  expect((await screen.findByTestId("join-problem")).textContent).toBe(`${JOIN_UNUSABLE} ${JOIN_UNUSABLE_DETAIL}`);
  fireEvent.click(screen.getByTestId("join-sign-in-other"));
  expect(m.navigate).toHaveBeenCalledWith("/app/sign-in");
  expect(screen.queryByTestId("identity-strip")).toBeNull();
  m.close();
 });
 it("a person already in another company is told so, in true words", async () => {
  const m = join("/app/join?problem=elsewhere");
  expect(await screen.findByRole("heading", { name: "You're already in a company" })).toBeTruthy();
  expect(screen.getByTestId("join-problem").textContent).toBe(JOIN_ELSEWHERE_WORDS);
  expect(JOIN_ELSEWHERE_WORDS).toContain("one company");
  fireEvent.click(screen.getByTestId("join-sign-in-other"));
  expect(m.navigate).toHaveBeenCalledWith("/app/sign-in");
  m.close();
 });
 it("a wrong email says the invite is for another email and what to do; an unverified one links GitHub's email settings", async () => {
  const wrong = join("/app/join?email=mismatch");
  expect(await screen.findByRole("heading", { name: "This invite is for another email" })).toBeTruthy();
  expect(screen.getByTestId("join-what-next").textContent).toContain("ask your admin to invite the email you use");
  expect(screen.getByTestId("join-sign-in-other")).toBeTruthy();
  wrong.close();
  const open = join("/app/join?email=unverified");
  expect(await screen.findByRole("heading", { name: "This sign-in has no verified email" })).toBeTruthy();
  const link = screen.getByTestId("join-github-emails");
  expect(link.getAttribute("href")).toBe("https://github.com/settings/emails");expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  await expectNoAxeViolations(open.ui.container);
  open.close();
 });
 it("forged problem values never pick a page: only exactly one 'elsewhere' does", async () => {
  for (const query of ["problem=other", "problem=elsewhere&problem=x", "problem=ELSEWHERE"]) {
   const m = join(`/app/join?${query}&unusable=1`);
   expect((await screen.findByRole("heading", { name: "This invite can't be used" })).textContent).toBe("This invite can't be used");
   m.close();
  }
 });
});

describe("the /rovara link hint (item 12)", () => {
 const row = (environment?: AppHost["environment"]) => show(h(SlackChannelRow, { project: "web", mode: "settings", canEdit: true }), "/app/admin/projects/web", environment === undefined ? {} : { environment }, async request => {
  if (request.path === "/v1/app/projects/web/slack/channel") return { status: 200, body: { connected: true, channels: [] } };
  if (request.path.startsWith("/v1/app/slack/channels")) return { status: 200, body: { channels: [{ id: "CWEB00001", name: "web-dev", isPrivate: false }] } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } };
 });
 it("is shown only where the command is installed", async () => {
  const on = row(() => ({ slackLinkCommand: true }));
  await screen.findByTestId("slack-channel-picker");
  expect(document.body.textContent).toContain("/rovara link web");
  on.close();
  for (const environment of [undefined, () => ({}), () => ({ slackLinkCommand: false })]) {
   const off = row(environment);
   await screen.findByTestId("slack-channel-picker");
   expect(document.body.textContent).not.toContain("/rovara link");
   off.close();
  }
 });
});
