// @vitest-environment jsdom
// Auth wave 2 screens (design 1209): the link offer (S4), found for you and request sent (S3, S7), People, Joining (S14), Account, Security, and sign in again in place (#26).
// Words are exact: they are the product's. What the page must never do is pinned: keep a link code in its address, send the browser's own CSRF or Code's (the host adds the session's token;
// the page sends none), follow a provider address that is not the method's own, show an approve list to a member, or lose the page when the session ends.
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { AppHostProvider, type AppHost, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { createApiClient } from "../../packages/ui/src/api/client.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { LinkAccountScreen } from "../../packages/ui/src/screens/auth-p2/LinkAccountScreen.js";
import { FoundForYou } from "../../packages/ui/src/screens/auth-p2/FoundForYou.js";
import { JoinRequestScreen } from "../../packages/ui/src/screens/auth-p2/JoinRequestScreen.js";
import { JoiningScreen } from "../../packages/ui/src/screens/auth-p2/JoiningScreen.js";
import { SecurityScreen } from "../../packages/ui/src/screens/auth-p2/SecurityScreen.js";
import { SignedInScreen } from "../../packages/ui/src/screens/auth-p2/SignedInScreen.js";
import { SessionEnded } from "../../packages/ui/src/shell/SessionEnded.js";
import { ProjectScopeContext } from "../../packages/ui/src/screens/admin/admin-context.js";
import { identityLinkNotice, alertSentence } from "../../packages/ui/src/api/auth-p2.js";
import { isSignInLinkProviderUrl } from "../../packages/ui/src/text/links.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

const COMPANY = "org_aaaaaaaaaaaaaaaaaaaa";
const PERSON = "a".repeat(64), ASKER = "b".repeat(64);
const NOW = "2026-12-09T12:00:00.000Z", LATER = "2026-12-23T12:00:00.000Z";
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const refused = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
type Answer = (request: ApiRequest) => ApiResponse | undefined;

function show(node: ReactNode, answer: Answer, options: { path?: string; routePath?: string; extra?: Partial<AppHost> } = {}) {
  const f = fakeHost(async request => answer(request) ?? refused(404, "NOT_FOUND", "route not found")), navigate = vi.fn<(url: string) => void>();
  Object.assign(f.host, options.extra ?? {}, { navigate });
  const query = createQueryClient();
  const routed = options.routePath === undefined ? node : h(Routes, null, h(Route, { path: options.routePath, element: node }));
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [options.path ?? "/"], children: h(MantineDesktopArea, null, routed) }) }) }), { theme: "light" });
  const calls = (method: string, path?: string) => f.request.mock.calls.map(([input]) => input).filter(input => input.method === method && (path === undefined || input.path === path));
  return { ...f, navigate, ui, query, calls, close() { ui.unmount(); query.clear(); } };
}
afterEach(() => { window.history.replaceState(null, "", "/"); });

describe("S4 link offer", () => {
  const offered = (request: ApiRequest): ApiResponse | undefined => request.path === "/v1/app/me/identity-link" ? ok({ state: "offered", offer: { signedInWith: "slack", existingMethods: ["github"] } }) : undefined;

  it("strips link_code, link_id, state and the rest from the address at once, before anything is read, and never sends them anywhere", async () => {
    window.history.replaceState(null, "", "/app/link-account?link_code=idc_" + "a".repeat(43) + "&link_id=idl_" + "b".repeat(43) + "&state=il_" + "c".repeat(32) + "&link_error=x&ok=1");
    const m = show(h(LinkAccountScreen), offered);
    expect(window.location.search).toBe("?ok=1");
    expect(window.location.href).not.toMatch(/idc_|idl_|il_|link_code|link_id|state=/u);
    await screen.findByTestId("link-account-offer");
    expect(JSON.stringify(m.request.mock.calls)).not.toMatch(/idc_|idl_|il_/u);
    m.close();
  });

  it("offers 'Is this you?' with method names only, and never a company, a person or an email", async () => {
    const m = show(h(LinkAccountScreen), request => request.path === "/v1/app/me/identity-link" ? ok({ state: "offered", offer: { signedInWith: "slack", existingMethods: ["github"] }, company: "Secret Co", email: "x@y.z" }) : undefined);
    expect((await screen.findByRole("heading", { name: "Is this you?" })).textContent).toBe("Is this you?");
    const text = screen.getByTestId("link-account").textContent ?? "";
    expect(text).toContain("You signed in with Slack. It looks like you already have a Rovara account that signs in with GitHub.");
    expect(text).not.toMatch(/Secret Co|x@y\.z/u);
    expect(screen.getByTestId("link-account-connect-github").textContent).toBe("Connect with GitHub");
    expect(screen.getByTestId("link-account-decline").textContent).toBe("No, keep these separate");
    await expectNoAxeViolations(m.ui.container);
    m.close();
  });

  it("connects: starts as the person with only the method, sends no CSRF of its own, and goes to the provider's page", async () => {
    const m = show(h(LinkAccountScreen), request => request.path === "/v1/app/me/identity-link/start" ? ok({ authorizeUrl: "https://github.com/login/oauth/authorize?x=1" }) : offered(request));
    fireEvent.click(await screen.findByTestId("link-account-connect-github"));
    await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("https://github.com/login/oauth/authorize?x=1"));
    const [start] = m.calls("POST", "/v1/app/me/identity-link/start");
    expect(start).toMatchObject({ body: { method: "github" }, retry: "never" });
    expect(start!.headers).toBeUndefined();
    m.close();
  });

  it("does not follow a provider address that is not the method's own", async () => {
    for (const authorizeUrl of ["https://evil.example/x", "http://github.com/x", "https://slack.com/x", "javascript:alert(1)", "https://github.com.evil.example/x"]) {
      const m = show(h(LinkAccountScreen), request => request.path === "/v1/app/me/identity-link/start" ? ok({ authorizeUrl }) : offered(request));
      fireEvent.click(await screen.findByTestId("link-account-connect-github"));
      expect((await screen.findByTestId("link-account-problem")).textContent, authorizeUrl).toMatch(/\S/u);
      expect(m.navigate).not.toHaveBeenCalled();
      m.close();
    }
  });

  it("declines: 'No, keep these separate' tells Code and goes back to the Start page", async () => {
    const m = show(h(LinkAccountScreen), request => request.path === "/v1/app/me/identity-link/decline" ? ok({}) : offered(request));
    fireEvent.click(await screen.findByTestId("link-account-decline"));
    await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app/start"));
    expect(m.calls("POST", "/v1/app/me/identity-link/decline")).toHaveLength(1);
    m.close();
  });

  it("after a connect (?linked=) it reads nothing, says so, and offers to sign in again", async () => {
    window.history.replaceState(null, "", "/app/link-account?linked=slack");
    const m = show(h(LinkAccountScreen), () => undefined);
    expect((await screen.findByTestId("link-account-notice")).textContent).toBe("Slack is connected. Sign in again and you'll land in your account.");
    expect(m.request).not.toHaveBeenCalled();
    expect(window.location.search).toBe("");
    fireEvent.click(screen.getByTestId("link-account-sign-in"));
    expect(m.host.signIn).toHaveBeenCalledWith("/app");
    m.close();
  });

  it.each([
    ["cancelled", "Connecting was cancelled. Nothing changed."],
    ["refused", "That sign-in can't be connected to an account."],
    ["failed", "That couldn't be connected. Try again."],
  ])("a return with link=%s says one fixed sentence and keeps the offer", async (word, sentence) => {
    window.history.replaceState(null, "", `/app/link-account?link=${word}`);
    const m = show(h(LinkAccountScreen), offered);
    expect((await screen.findByTestId("link-account-notice")).textContent).toBe(sentence);
    await screen.findByTestId("link-account-offer");
    m.close();
  });

  it("a lost answer (link=unknown) asks to sign in again and reads nothing", async () => {
    window.history.replaceState(null, "", "/app/link-account?link=unknown");
    const m = show(h(LinkAccountScreen), () => undefined);
    expect((await screen.findByTestId("link-account-notice")).textContent).toBe("We couldn't tell whether that worked. Sign in again to check.");
    expect(m.request).not.toHaveBeenCalled();
    m.close();
  });

  it("says there is nothing to connect when Code has no offer, and that it is not available on a Code without the routes", async () => {
    const none = show(h(LinkAccountScreen), request => request.path === "/v1/app/me/identity-link" ? ok({ state: "none" }) : undefined);
    expect((await screen.findByTestId("link-account-none")).textContent).toBe("There's nothing to connect right now.");
    none.close();
    const missing = show(h(LinkAccountScreen), request => request.path === "/v1/app/me/identity-link" ? refused(501, "NOT_ON_CODE_YET", "x") : undefined);
    expect((await screen.findByTestId("link-account-problem")).textContent).toBe("Connecting a sign-in to an existing account isn't available yet.");
    missing.close();
  });

  it("the browser host's own check lets only Slack's and GitHub's sign-in pages through (host, path, https, no port, credentials or fragment)", () => {
    expect(isSignInLinkProviderUrl("https://github.com/login/oauth/authorize?client_id=x&state=idl_1&code_challenge=y")).toBe(true);
    expect(isSignInLinkProviderUrl("https://slack.com/openid/connect/authorize?client_id=x&state=idl_1")).toBe(true);
    for (const bad of ["http://github.com/login/oauth/authorize", "https://github.com.evil.example/login/oauth/authorize", "https://github.com/login/oauth/access_token", "https://slack.com/oauth/v2/authorize", "https://github.com:8443/login/oauth/authorize",
      "https://user:pw@github.com/login/oauth/authorize", "https://github.com/login/oauth/authorize#x", "https://evil.example/x", "javascript:alert(1)", "https://github.com/login/oauth/authorize ", "/app",
      // Host confusion: a subdomain, a look-alike suffix, credentials before an @, an encoded dot, a trailing dot, a backslash, upper case.
      "https://evilgithub.com/login/oauth/authorize", "https://api.github.com/login/oauth/authorize", "https://slack.com.evil.example/openid/connect/authorize", "https://evil.slack.com/openid/connect/authorize",
      "https://github.com@evil.example/login/oauth/authorize", "https://evil.example@github.com/login/oauth/authorize", "https://github.com%2eevil.example/login/oauth/authorize", "https://github.com./login/oauth/authorize",
      "https://evil.example\\@github.com/login/oauth/authorize", "https://GITHUB.com/login/oauth/authorize", "//github.com/login/oauth/authorize"]) expect(isSignInLinkProviderUrl(bad), bad).toBe(false);
  });

  it("only the landing words are ever read from the address (anything else is nothing)", () => {
    expect(identityLinkNotice("slack", null)?.tone).toBe("ok");
    expect(identityLinkNotice("<b>", "<script>")).toBeUndefined();
    expect(identityLinkNotice(null, "__proto__")).toBeUndefined();
  });
});

describe("S3 found for you and S7 request sent", () => {
  const found = (companies: unknown[]) => (request: ApiRequest): ApiResponse | undefined => request.path === "/v1/app/join/found" ? ok({ companies }) : request.path === "/v1/app/me/identity-link" ? ok({ state: "none" }) : undefined;
  const company = { companyId: COMPANY, companyName: "Example Co", status: "can_request" };

  it("lists the companies found for the person, and draws nothing when there are none or Code cannot say", async () => {
    const m = show(h(FoundForYou), found([company]));
    expect((await screen.findByTestId("found-company")).textContent).toContain("Example Co");
    expect(screen.getByTestId("found-ask").textContent).toBe("Ask to join");
    m.close();
    const empty = show(h(FoundForYou), found([]));
    await waitFor(() => expect(empty.calls("GET", "/v1/app/join/found")).toHaveLength(1));
    expect(empty.ui.container.textContent).toBe("");
    empty.close();
    const broken = show(h(FoundForYou), request => request.path === "/v1/app/join/found" ? refused(501, "NOT_ON_CODE_YET", "x") : request.path === "/v1/app/me/identity-link" ? ok({ state: "none" }) : undefined);
    await waitFor(() => expect(broken.calls("GET", "/v1/app/join/found")).toHaveLength(1));
    expect(broken.ui.container.textContent).toBe("");
    broken.close();
  });

  it("moves to the link offer first when Code has one (the same person must connect before anyone joins)", async () => {
    const m = show(h(FoundForYou), request => request.path === "/v1/app/me/identity-link" ? ok({ state: "offered", offer: { signedInWith: "slack", existingMethods: ["github"] } }) : found([company])(request));
    await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app/link-account"));
    expect(m.calls("GET", "/v1/app/join/found")).toHaveLength(0);
    m.close();
  });

  it("asks to join with the company id only and lands on 'Request sent'", async () => {
    const request = { companyId: COMPANY, companyName: "Example Co", status: "pending", requestedAt: NOW, expiresAt: LATER, adminCount: 2 };
    const m = show(h(FoundForYou), req => req.path === "/v1/app/join" ? ok({ outcome: "requested", request }) : found([company])(req));
    fireEvent.click(await screen.findByTestId("found-ask"));
    await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app/join-request"));
    expect(m.calls("POST", "/v1/app/join")[0]).toMatchObject({ body: { companyId: COMPANY }, retry: "never" });
    m.close();
  });

  it("a join that took effect at once says so and asks to sign in again", async () => {
    const m = show(h(FoundForYou), req => req.path === "/v1/app/join" ? ok({ outcome: "joined", companyId: COMPANY, companyName: "Example Co", role: "member" }) : found([{ ...company, status: "can_join" }])(req));
    fireEvent.click(await screen.findByTestId("found-ask"));
    expect((await screen.findByTestId("found-joined")).textContent).toContain("You've joined Example Co. Sign in again to open it.");
    fireEvent.click(screen.getByTestId("found-sign-in-again"));
    expect(m.host.signIn).toHaveBeenCalledWith("/app");
    m.close();
  });

  it("shows Cloud's refusal words when asking fails, and keeps the list", async () => {
    const m = show(h(FoundForYou), req => req.path === "/v1/app/join" ? refused(429, "TOO_MANY_REQUESTS", "You already have 3 requests waiting. Cancel one, or wait for an answer, before you ask again.") : found([company])(req));
    fireEvent.click(await screen.findByTestId("found-ask"));
    expect((await screen.findByTestId("found-problem")).textContent).toBe("You already have 3 requests waiting. Cancel one, or wait for an answer, before you ask again.");
    expect(screen.getByTestId("found-company")).toBeTruthy();
    m.close();
  });

  const row = (status: string, extra: object = {}) => ({ companyId: COMPANY, companyName: "Example Co", status, requestedAt: NOW, expiresAt: LATER, adminCount: 2, ...extra });
  it("Request sent: says who can see it, and cancels a waiting request", async () => {
    let list = [row("pending")];
    const m = show(h(JoinRequestScreen), req => req.path === "/v1/app/join/requests" ? ok({ requests: list }) : req.method === "DELETE" ? (list = [row("cancelled")], ok({ cancelled: true })) : undefined);
    expect((await screen.findByRole("heading", { name: "Request sent" })).textContent).toBe("Request sent");
    expect((await screen.findByTestId("join-request-row")).textContent).toContain("2 owners and admins can see your request.");
    fireEvent.click(screen.getByTestId("join-request-cancel"));
    await waitFor(() => expect(m.calls("DELETE", `/v1/app/join/requests/${COMPANY}`)).toHaveLength(1));
    expect((await screen.findByTestId("join-request-ended")).textContent).toBe("You cancelled this request.");
    m.close();
  });

  it("an approved request asks to sign in again: it ends this sign-in on Cloud, then signs in", async () => {
    const m = show(h(JoinRequestScreen), req => req.path === "/v1/app/join/requests" ? ok({ requests: [row("approved")] }) : req.path === "/v1/app/join/sign-in-again" ? ok({ ended: true }) : undefined);
    expect((await screen.findByRole("heading", { name: "You're approved" })).textContent).toBe("You're approved");
    fireEvent.click(await screen.findByTestId("join-request-sign-in"));
    await waitFor(() => expect(m.host.signIn).toHaveBeenCalledWith("/app"));
    expect(m.calls("POST", "/v1/app/join/sign-in-again")).toHaveLength(1);
    m.close();
  });

  it("a declined request says when the person can ask again", async () => {
    const m = show(h(JoinRequestScreen), req => req.path === "/v1/app/join/requests" ? ok({ requests: [row("declined", { askAgainAt: LATER })] }) : undefined);
    expect((await screen.findByTestId("join-request-declined")).textContent).toMatch(/^This request wasn't approved\. You can ask again after /u);
    m.close();
  });
});

describe("S14 People, Joining", () => {
  const view = (extra: object = {}) => ({ policy: "request", policyIsDefault: true, discoverable: true, slackConnected: true, pendingCount: 1, requests: [{ personId: ASKER, name: "Asker One", email: "asker@example.test", method: "Slack", signal: "In your Slack workspace", requestedAt: NOW, expiresAt: LATER }], ...extra });
  const scope = (role: "owner" | "admin" | "member") => ({ orgId: COMPANY, company: "Example Co", developerId: PERSON, role, checking: false });
  const mount = (answer: Answer, role: "owner" | "admin" | "member" = "owner") => show(h(ProjectScopeContext.Provider, { value: scope(role) }, h(JoiningScreen)), answer);

  it("an owner sees the policy and the waiting request, and approves it with no body and no role", async () => {
    const m = mount(req => req.path === "/v1/app/company/join" ? ok(view()) : req.path.endsWith("/approve") ? ok({ decided: "approved" }) : undefined);
    expect((await screen.findByTestId("join-request")).textContent).toContain("Asker One");
    expect(screen.getByTestId("join-request").textContent).toContain("In your Slack workspace");
    fireEvent.click(screen.getByTestId("join-approve"));
    await waitFor(() => expect(m.calls("POST", `/v1/app/company/join/requests/${ASKER}/approve`)).toHaveLength(1));
    expect(m.calls("POST", `/v1/app/company/join/requests/${ASKER}/approve`)[0]).toMatchObject({ body: {}, retry: "never" });
    expect((await screen.findByTestId("joining-done")).textContent).toBe("Asker One can now sign in as a member.");
    m.close();
  });

  it("declines, and shows Code's fixed sentence when someone already answered", async () => {
    const m = mount(req => req.path === "/v1/app/company/join" ? ok(view()) : req.path.endsWith("/decline") ? refused(409, "CHANGE_STALE", "Someone already answered this request.") : undefined);
    fireEvent.click(await screen.findByTestId("join-decline"));
    expect((await screen.findByTestId("join-request-problem")).textContent).toBe("Someone already answered this request.");
    m.close();
  });

  it("approve of someone whose sign-in is gone: the message stays after the list reloads and the closed request's row is gone", async () => {
    const gone = "This person's Rovara sign-in is no longer active, so they can't be added. The request has been closed.";
    let closed = false;
    const m = mount(req => req.path === "/v1/app/company/join" ? ok(closed ? view({ pendingCount: 0, requests: [] }) : view()) : req.path.endsWith("/approve") ? (closed = true, refused(409, "CHANGE_STALE", gone)) : undefined);
    fireEvent.click(await screen.findByTestId("join-approve"));
    await waitFor(() => expect(screen.queryByTestId("join-request")).toBeNull());
    expect(m.calls("GET", "/v1/app/company/join").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId("join-none").textContent).toBe("Nobody is waiting to join.");
    expect(screen.getByTestId("join-request-problem").textContent).toBe(gone);
    expect(screen.queryByTestId("joining-done")).toBeNull();
    m.close();
  });

  it("saves only what changed: the policy, then the Slack discovery", async () => {
    const m = mount(req => req.path === "/v1/app/company/join" ? ok(view()) : req.path === "/v1/app/company/join/policy" ? ok(view({ policy: "auto_join", policyIsDefault: false })) : undefined);
    await screen.findByTestId("join-policy");
    expect(screen.getByTestId<HTMLButtonElement>("join-policy-save").disabled).toBe(true);
    fireEvent.click(screen.getByLabelText("Join automatically"));
    expect(screen.getByTestId("join-policy-detail").textContent).toContain("People in your Slack workspace join as members without asking.");
    fireEvent.click(screen.getByTestId("join-policy-save"));
    await waitFor(() => expect(m.calls("PUT", "/v1/app/company/join/policy")).toHaveLength(1));
    expect(m.calls("PUT", "/v1/app/company/join/policy")[0]).toMatchObject({ body: { policy: "auto_join" } });
    expect((await screen.findByTestId("joining-done")).textContent).toBe("Saved.");
    m.close();
  });

  it("says when Slack is not connected, because nobody can ask or join without it", async () => {
    const m = mount(req => req.path === "/v1/app/company/join" ? ok(view({ slackConnected: false, requests: [], pendingCount: 0 })) : undefined);
    expect((await screen.findByTestId("join-no-slack")).textContent).toContain("Slack isn't connected for this company");
    expect(screen.getByTestId("join-none").textContent).toBe("Nobody is waiting to join.");
    m.close();
  });

  it("a member (Cloud refuses before Code) sees no list and no buttons, only why", async () => {
    const m = mount(req => req.path === "/v1/app/company/join" ? refused(403, "FORBIDDEN", "Only a company owner or admin can see or decide who may join.") : undefined, "member");
    expect((await screen.findByTestId("joining-forbidden")).textContent).toBe("Only a company owner or admin can see who may join.");
    expect(screen.queryByTestId("join-requests")).toBeNull();
    expect(screen.queryByTestId("join-approve")).toBeNull();
    expect(screen.queryByTestId("join-policy")).toBeNull();
    m.close();
  });
});

describe("Account, Security", () => {
  const session = (ref: string, extra: object = {}) => ({ ref, kind: "browser", method: "slack", device: "Chrome on macOS", createdAt: NOW, lastSeenAt: NOW, expiresAt: LATER, current: false, ...extra });
  const THIS = "1".repeat(32), OTHER = "2".repeat(32), ALERT = "sal_" + "A".repeat(43);
  const alert = { id: ALERT, kind: "added", method: "github", by: "self", at: NOW, expiresAt: LATER };
  function served(state: { sessions: unknown[]; alerts: unknown[] }, extra: Answer = () => undefined): Answer {
    return req => extra(req) ?? (req.path === "/v1/app/me/sessions" && req.method === "GET" ? ok({ sessions: state.sessions }) : req.path === "/v1/app/me/sign-in-alerts" && req.method === "GET" ? ok({ alerts: state.alerts }) : undefined);
  }
  const mount = (answer: Answer, path = "/app/account/security") => show(h(SecurityScreen), answer, { path, routePath: path.startsWith("/app/account/alerts") ? "/app/account/alerts/:id" : "*" });

  it("lists the sessions with 'This one' marked, and the alerts; the page holds no CSRF value", async () => {
    const m = mount(served({ sessions: [session(THIS, { current: true }), session(OTHER, { kind: "cli", method: "github", device: "Command line" })], alerts: [alert] }));
    expect(await screen.findAllByTestId("session")).toHaveLength(2);
    expect(screen.getByTestId("session-current").textContent).toBe("This one");
    expect(screen.getByTestId("alert").textContent).toContain("Someone signed in to your account and added GitHub as a way to sign in.");
    expect(alertSentence({ ...alert, by: "admin", kind: "removed" } as never)).toBe("A company admin removed GitHub from the ways you can sign in.");
    expect(JSON.stringify(m.request.mock.calls)).not.toMatch(/csrf/iu);
    await expectNoAxeViolations(m.ui.container);
    m.close();
  });

  it("ends one other session by its ref and keeps the page", async () => {
    const state = { sessions: [session(THIS, { current: true }), session(OTHER)], alerts: [] as unknown[] };
    const m = mount(served(state, req => req.method === "DELETE" ? (state.sessions = state.sessions.filter(row => (row as { ref: string }).ref !== OTHER), ok({ revoked: true, current: false })) : undefined));
    const buttons = await screen.findAllByTestId("session-end");
    fireEvent.click(buttons[1]!);
    await waitFor(() => expect(m.calls("DELETE", `/v1/app/me/sessions/${OTHER}`)).toHaveLength(1));
    expect(m.calls("DELETE", `/v1/app/me/sessions/${OTHER}`)[0]!.headers).toBeUndefined();
    expect((await screen.findByTestId("security-done")).textContent).toBe("That session was ended.");
    await waitFor(() => expect(screen.getAllByTestId("session")).toHaveLength(1));
    expect(m.host.signIn).not.toHaveBeenCalled();
    m.close();
  });

  it("ending this very session goes to sign in again", async () => {
    const m = mount(served({ sessions: [session(THIS, { current: true })], alerts: [] }, req => req.method === "DELETE" ? ok({ revoked: true, current: true }) : undefined));
    fireEvent.click(await screen.findByTestId("session-end"));
    await waitFor(() => expect(m.host.signIn).toHaveBeenCalledWith("/app/account/security", { automatic: true }));
    m.close();
  });

  it("ends every other session after a confirmation, and signs out everywhere after one", async () => {
    const m = mount(served({ sessions: [session(THIS, { current: true }), session(OTHER)], alerts: [] }, req => req.path === "/v1/app/me/sessions/revoke-others" ? ok({ revoked: true }) : req.path === "/v1/app/me/sessions/revoke-all" ? ok({ revoked: true }) : undefined));
    fireEvent.click(await screen.findByTestId("end-others"));
    expect(screen.getByTestId("confirm-others").textContent).toContain("End the other 1 session? This one stays signed in.");
    expect(m.calls("POST", "/v1/app/me/sessions/revoke-others")).toHaveLength(0);
    fireEvent.click(screen.getByTestId("confirm-others-yes"));
    expect((await screen.findByTestId("security-done")).textContent).toBe("Every other session was ended. This one stays.");
    fireEvent.click(screen.getByTestId("end-all"));
    expect(screen.getByTestId("confirm-all").textContent).toContain("Sign out of every session, including this one?");
    fireEvent.click(screen.getByTestId("confirm-all-yes"));
    await waitFor(() => expect(m.host.signIn).toHaveBeenCalledWith("/app/account/security", { automatic: true }));
    expect(m.calls("POST", "/v1/app/me/sessions/revoke-all")[0]).toMatchObject({ body: {}, retry: "never" });
    m.close();
  });

  it("'This wasn't me' signs out; 'That was me' closes the alert", async () => {
    const state = { sessions: [session(THIS, { current: true })], alerts: [alert] as unknown[] };
    const dismiss = mount(served(state, req => req.path.endsWith("/dismiss") ? (state.alerts = [], ok({ dismissed: true })) : undefined));
    fireEvent.click(await screen.findByTestId("alert-was-me"));
    expect((await screen.findByTestId("security-done")).textContent).toBe("Thanks. That alert is closed.");
    await waitFor(() => expect(screen.queryByTestId("alert")).toBeNull());
    dismiss.close();
    const notMe = mount(served({ sessions: [session(THIS, { current: true })], alerts: [alert] }, req => req.path.endsWith("/not-me") ? ok({ signedOut: true, removed: "github" }) : undefined));
    fireEvent.click(await screen.findByTestId("alert-not-me"));
    await waitFor(() => expect(notMe.host.signIn).toHaveBeenCalledWith("/app/account/security", { automatic: true }));
    expect(notMe.calls("POST", `/v1/app/me/sign-in-alerts/${ALERT}/not-me`)).toHaveLength(1);
    notMe.close();
  });

  it("when Code refuses 'That was me' (forbidden) the words show and the alert stays", async () => {
    const words = "Confirm this from a sign-in that does not use the new method.";
    const m = mount(served({ sessions: [session(THIS, { current: true })], alerts: [alert] }, req => req.path.endsWith("/dismiss") ? refused(403, "FORBIDDEN", words) : undefined));
    fireEvent.click(await screen.findByTestId("alert-was-me"));
    expect((await screen.findByTestId("alert-problem")).textContent).toBe(words);
    expect(screen.getByTestId("alert")).toBeTruthy();
    expect(m.host.signIn).not.toHaveBeenCalled();
    m.close();
  });

  it("an alert opened from the Slack message by its address says when it is gone", async () => {
    const m = mount(served({ sessions: [session(THIS, { current: true })], alerts: [] }), `/app/account/alerts/${ALERT}`);
    expect((await screen.findByTestId("alert-gone")).textContent).toBe("That alert is no longer open.");
    m.close();
  });

  it("says when Code does not serve sessions yet, in the page's words", async () => {
    const m = mount(req => req.method === "GET" ? refused(501, "NOT_ON_CODE_YET", "x") : undefined);
    expect((await screen.findByTestId("sessions-problem")).textContent).toBe("Your sessions aren't available on this Rovara yet.");
    expect((await screen.findByTestId("alerts-problem")).textContent).toBe("Sign-in alerts aren't available on this Rovara yet.");
    m.close();
  });
});

describe("#26 sign in again in place", () => {
  const nav = (id: string) => ok({ me: { developerId: id, name: "Sam", orgRole: "member" }, org: { name: "Example Co" }, projects: [], shared: { agents: [], sessions: [] }, features: { localAgents: false, usage: false, admin: false, chains: false, notices: false, describe: false } });
  async function ended(inPlace: AppHost["signInInPlace"]) {
    let signedIn = false;
    const m = show(h(SessionEnded), req => req.path === "/v1/app/nav" ? nav(PERSON) : req.path === "/v1/app/projects" && !signedIn ? refused(401, "AUTH_REQUIRED", "Sign in to continue.") : ok({}), { extra: { ...(inPlace === undefined ? {} : { signInInPlace: async () => { signedIn = true; return inPlace(); } }) } });
    await m.query.fetchQuery({ queryKey: ["nav"], queryFn: () => createApiClient(m.host).get("/v1/app/nav", { parse: value => value }) });
    // The page reads and the session has ended.
    await createApiClient(m.host).get("/v1/app/projects", { parse: value => value }).catch(() => undefined);
    return m;
  }

  it("keeps the page and shows the sign-in ended bar; nothing navigates", async () => {
    const m = await ended(async () => "signed-in");
    expect(await screen.findByTestId("session-ended-bar")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect((await screen.findByTestId("session-ended-sign-in")).textContent).toBe("Sign in again");
    expect(m.host.signIn).not.toHaveBeenCalled();
    expect(m.navigate).not.toHaveBeenCalled();
    m.close();
  });

  it("after the window signs the same person in, the dialog closes and the page's data is read again, with no reload", async () => {
    const m = await ended(async () => "signed-in");
    const before = m.calls("GET", "/v1/app/nav").length;
    fireEvent.click(await screen.findByTestId("session-ended-sign-in"));
    await waitFor(() => expect(screen.queryByTestId("session-ended-bar")).toBeNull());
    expect(m.calls("GET", "/v1/app/nav").length).toBeGreaterThan(before);
    expect(m.navigate).not.toHaveBeenCalled();
    expect(m.host.signIn).not.toHaveBeenCalled();
    m.close();
  });

  it("when a different person signed in, the page reloads from the start instead of showing one person's page under another's sign-in", async () => {
    let signedIn = false;
    const m = show(h(SessionEnded), req => req.path === "/v1/app/nav" ? nav(signedIn ? ASKER : PERSON) : req.path === "/v1/app/projects" && !signedIn ? refused(401, "AUTH_REQUIRED", "x") : ok({}), { extra: { signInInPlace: async () => { signedIn = true; return "signed-in" as const; } } });
    await m.query.fetchQuery({ queryKey: ["nav"], queryFn: () => createApiClient(m.host).get("/v1/app/nav", { parse: value => value }) });
    await createApiClient(m.host).get("/v1/app/projects", { parse: value => value }).catch(() => undefined);
    fireEvent.click(await screen.findByTestId("session-ended-sign-in"));
    await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app"));
    m.close();
  });

  it("a 'signed-in' word with no sign-in behind it (any page of the site can send one) keeps the dialog: only a fresh read of the person closes it", async () => {
    // The window reports "signed-in" but the session is still ended: the nav read is refused and the cache still holds the old person's nav.
    let navReads = 0;
    const m = show(h(SessionEnded), req => req.path === "/v1/app/nav" ? (navReads++ === 0 ? nav(PERSON) : refused(401, "AUTH_REQUIRED", "x")) : req.path === "/v1/app/projects" ? refused(401, "AUTH_REQUIRED", "x") : ok({}), { extra: { signInInPlace: async () => "signed-in" as const } });
    await m.query.fetchQuery({ queryKey: ["nav"], queryFn: () => createApiClient(m.host).get("/v1/app/nav", { parse: value => value }) });
    await createApiClient(m.host).get("/v1/app/projects", { parse: value => value }).catch(() => undefined);
    fireEvent.click(await screen.findByTestId("session-ended-sign-in"));
    await waitFor(() => expect(navReads).toBeGreaterThan(1));
    await waitFor(() => expect(screen.getByTestId("session-ended-sign-in").getAttribute("aria-busy")).not.toBe("true"));
    expect(screen.getByTestId("session-ended-bar")).toBeTruthy();
    expect(screen.getByTestId("session-ended-sign-in")).toBeTruthy();
    expect(m.navigate).not.toHaveBeenCalled();
    m.close();
  });

  it("a closed window says so and can be tried again; a blocked window offers the old way", async () => {
    const closed = await ended(async () => "cancelled");
    fireEvent.click(await screen.findByTestId("session-ended-sign-in"));
    expect((await screen.findByTestId("session-ended-cancelled")).textContent).toBe("The sign-in window was closed before you finished. Try again.");
    expect(screen.getByTestId("session-ended-sign-in")).toBeTruthy();
    closed.close();
    const blocked = await ended(async () => "blocked");
    fireEvent.click(await screen.findByTestId("session-ended-sign-in"));
    expect((await screen.findByTestId("session-ended-blocked")).textContent).toBe("Your browser didn't open the sign-in window. You can sign in on this page instead.");
    expect(screen.queryByTestId("session-ended-sign-in")).toBeNull();
    fireEvent.click(screen.getByTestId("session-ended-leave"));
    expect(blocked.host.signIn).toHaveBeenCalledWith("/app/live", { automatic: true });
    blocked.close();
  });

  it("a host with no sign-in window (or a page that never loaded) keeps the old behaviour: move to the sign-in page", async () => {
    const none = show(h(SessionEnded), req => req.path === "/v1/app/projects" ? refused(401, "AUTH_REQUIRED", "x") : undefined);
    await createApiClient(none.host).get("/v1/app/projects", { parse: value => value }).catch(() => undefined);
    expect(none.host.signIn).toHaveBeenCalledWith("/app/live", { automatic: true });
    none.close();
    // A host with the window but nothing on the page to keep (no nav was ever read): the sign-in page, as before.
    const fresh = show(h(SessionEnded), req => req.path === "/v1/app/projects" ? refused(401, "AUTH_REQUIRED", "x") : undefined, { extra: { signInInPlace: async () => "signed-in" as const } });
    await createApiClient(fresh.host).get("/v1/app/projects", { parse: value => value }).catch(() => undefined);
    expect(fresh.host.signIn).toHaveBeenCalledWith("/app/live", { automatic: true });
    fresh.close();
  });

  it("the window's own page tells the opener (a same-origin channel) and says what to do if it stays open", async () => {
    // jsdom really closes its window on window.close(); the page's close is a courtesy, so it is a spy here.
    const close = vi.spyOn(window, "close").mockImplementation(() => undefined);
    const received: unknown[] = [];
    const channel = new BroadcastChannel("rovara-signed-in");
    channel.onmessage = event => { received.push(event.data); };
    const m = show(h(SignedInScreen), () => undefined);
    await waitFor(() => expect(received).toEqual(["signed-in"]));
    await waitFor(() => expect(screen.getByTestId("signed-in-message").textContent).toBe("You can close this window and go back to what you were doing."));
    fireEvent.click(screen.getByTestId("signed-in-continue"));
    expect(m.navigate).toHaveBeenCalledWith("/app");
    expect(close).toHaveBeenCalled();
    close.mockRestore();
    channel.close();
    m.close();
  });
});
