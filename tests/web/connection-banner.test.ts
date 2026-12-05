// @vitest-environment jsdom
// 1205: "Connections that need an owner". One banner at the top of every signed-in page for company owners and admins, one line per connection that needs them, each with the button that starts the
// existing reconnect flow, until the state clears. It is read from the same three connection reads as Company settings, Connections (no second source of truth); a member or auditor is asked nothing.
// It can be hidden until the next page load, never for good; it does not show before the reads have answered; a failed read adds nothing and is logged. Fixtures only: no real names or data.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, RouterProvider, createMemoryRouter } from "react-router";
import { QueryClientProvider, focusManager, type QueryClient } from "@tanstack/react-query";
import type { ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { IntegrationBanner } from "../../packages/ui/src/screens/connect/integration-notices.js";
import { LINEAR_REAPPROVE_WORDS, SLACK_REAPPROVE_WORDS } from "../../packages/ui/src/screens/connect/connection-words.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { navFixture } from "./support/fixtures.js";
import type { ReactElement } from "react";

const AT = "2026-12-05T12:00:00.000Z";
const ORIGIN = "https://cell.example";
const STATE = "s".repeat(43);
const slackUrl = `https://slack.com/oauth/v2/authorize?client_id=1.2&scope=chat%3Awrite&redirect_uri=${encodeURIComponent(`${ORIGIN}/api/connect/slack/callback`)}&state=${STATE}`;
const linearUrl = `https://linear.app/oauth/authorize?client_id=abc&redirect_uri=${encodeURIComponent(`${ORIGIN}/api/connect/linear/callback`)}&response_type=code&scope=read&state=${STATE}&actor=app&prompt=consent&code_challenge=${"c".repeat(43)}&code_challenge_method=S256`;

type Role = "owner" | "admin" | "member" | "auditor";
const slackConnected = (extra: Record<string, unknown> = {}) => ({ workspace: { teamName: "Acme", state: "connected", connectedAt: AT, connectedBy: { kind: "person", name: "Maya" }, ...extra } });
const slackRemoved = { workspace: { teamName: "Acme", state: "disconnected", connectedAt: AT, connectedBy: { kind: "person" } } };
const linearConnected = (extra: Record<string, unknown> = {}) => ({ status: "connected", workspace: { name: "Acme Linear", urlKey: "acme" }, connectedAt: AT, connectedBy: {}, ...extra });
const githubWith = (status: string) => ({ installations: [{ installationId: 11, accountLogin: "acme", status, connectedAt: AT, connectedBy: { kind: "operator" } }] });
const healthy = { github: githubWith("active"), slack: slackConnected(), linear: linearConnected() };

interface Reads { github?: unknown; slack?: unknown; linear?: unknown; repoItems?: unknown[]; slackResult?: unknown }
type Answers = { [key in "github" | "slack" | "linear"]: () => Promise<ApiResponse> | ApiResponse };
function checklist(repoItems: unknown[] = []) {
  return { project: "payments", viewer: { companyRole: "owner", projectAdmin: false, canSkip: false }, progress: { done: 8, total: 8, percent: 100, nextRequired: null }, repos: { state: "done", count: 1, items: repoItems }, setupRun: { state: "done", status: "ready", approval: "approved", check: { status: "ready" } }, evalConfirm: { state: "done", report: "confirmed" }, aiAndSpend: { state: "done", source: "default", companyModelSaved: false, modelBudgetUsd: null }, slackChannel: { state: "optional", channels: [] }, linear: { state: "optional", team: null }, invites: { state: "optional" }, firstTask: { state: "done", hasTask: true, canStart: true } };
}
/** What Cloud answers, as answers that can be swapped while the page is open (to prove the banner clears). */
function world(role: Role, initial: Reads) {
  const now = { github: initial.github ?? healthy.github, slack: initial.slack ?? healthy.slack, linear: initial.linear ?? healthy.linear } as Record<"github" | "slack" | "linear", unknown>;
  const kept = { repoItems: initial.repoItems };
  const override: Partial<Answers> = {};
  const ok = (body: unknown): ApiResponse => ({ status: 200, body });
  const f = fakeHost(async (request): Promise<ApiResponse> => {
    if (request.path === "/v1/app/nav") return ok(navFixture({ me: { developerId: "a".repeat(64), name: "Sam", orgRole: role }, projects: [{ name: "payments", agents: [] }] }));
    if (request.path === "/v1/app/home") return ok({ cards: [], total: 0 });
    if (request.path === "/v1/app/projects/payments/setup-status") return ok(checklist(kept.repoItems));
    if (request.path === "/v1/app/github/connections") return override.github?.() ?? ok(now.github);
    if (request.path === "/v1/app/slack" && request.method === "GET") return override.slack?.() ?? ok(now.slack);
    if (request.path === "/v1/app/linear" && request.method === "GET") return override.linear?.() ?? ok(now.linear);
    if (request.path === "/v1/app/slack/install/result") return ok(initial.slackResult ?? { status: "none" });
    if (request.path === "/v1/app/slack/install") return ok({ authorizeUrl: slackUrl, expiresAt: AT });
    if (request.path === "/v1/app/linear/connect") return ok({ authorizeUrl: linearUrl, expiresAt: AT });
    return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  });
  const navigate = vi.fn<(url: string) => void>();
  f.host.navigate = navigate;
  return { ...f, now, override, navigate, get repoItems() { return kept.repoItems; }, set repoItems(value: unknown[] | undefined) { kept.repoItems = value; } };
}
const asked = (f: { request: { mock: { calls: Array<[{ path: string }]> } } }, path: string) => f.request.mock.calls.some(([request]) => request.path === path);
const askedAny = (f: Parameters<typeof asked>[0]) => ["/v1/app/github/connections", "/v1/app/slack", "/v1/app/linear"].some((path) => asked(f, path));

type World = ReturnType<typeof world>;
const open: Array<() => void> = [];
afterEach(() => { while (open.length > 0) open.pop()!(); vi.restoreAllMocks(); });
/** The banner alone, as the shell mounts it for this role. */
function mountBanner(w: World, role: Role, query: QueryClient = createQueryClient(), path = "/app") {
  const admin = role === "owner" || role === "admin";
  const ui = renderUi(h(AppHostProvider, { host: w.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: w.host, children: h(MemoryRouter, { initialEntries: [path], children: h(IntegrationBanner, { admin }) as ReactElement }) }) }) }), { theme: "light" });
  const close = () => { ui.unmount(); };
  open.push(close);
  return { query, close };
}
/** The whole app shell on a page, so the banner is proved to be the shell's (on every page) and not the Home page's. */
function mountApp(w: World, path: string, query: QueryClient = createQueryClient()) {
  const nav = navFixture({ me: { developerId: "a".repeat(64), name: "Sam", orgRole: "owner" }, projects: [{ name: "payments", agents: [] }] });
  query.setQueryData(["nav"], nav);
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [path] });
  const ui = renderUi(h(AppHostProvider, { host: w.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: w.host, children: h(RouterProvider, { router }) }) }) }));
  open.push(() => { ui.unmount(); router.dispose(); query.clear(); });
  return { router, query };
}
const banner = () => screen.queryByTestId("integration-banner");
const lines = () => screen.queryAllByTestId("integration-banner-line").map((line) => line.querySelector("span")?.textContent);

describe("who sees the banner", () => {
  const broken: Reads = { slack: slackConnected({ needsReapproval: true }) };
  it.each(["owner", "admin"] as const)("a company %s sees it", async (role) => {
    mountBanner(world(role, broken), role);
    expect(await screen.findByTestId("integration-banner")).toBeTruthy();
    expect(lines()).toEqual([SLACK_REAPPROVE_WORDS]);
  });
  it.each(["member", "auditor"] as const)("a %s (a viewer) never sees it, and the connections are not even asked about", async (role) => {
    const w = world(role, { github: githubWith("suspended"), slack: slackRemoved, linear: linearConnected({ status: "needs_reconnect" }) });
    mountBanner(w, role);
    await new Promise((done) => setTimeout(done, 60));
    expect(banner()).toBeNull();
    expect(askedAny(w)).toBe(false);
  });
  it("is the app shell's: an owner sees it on Home, on a project page and inside Company settings, a member on none", async () => {
    for (const path of ["/app", "/app/projects/payments", "/app/admin/connections"]) {
      const w = world("owner", broken);
      const { router } = mountApp(w, path);
      expect(await screen.findByTestId("integration-banner")).toBeTruthy();
      expect(router.state.location.pathname).toBe(path);
      open.pop()!();
    }
  });
});

// Owner 2026-12-05 (screenshots): on Home an owner read the same sentence twice, in the banner and in Home's "Connection needs attention" card. Say it once: while the banner shows a connection, Home's
// card does not repeat it, folded or not; Home's card stays for anything the banner does not show (it shows every line when no banner is on the page).
describe("Home says it once", () => {
  const count = (words: string) => (document.body.textContent ?? "").split(words).length - 1;
  it("an owner on Home reads the Slack re-approve line once, in the banner with its button, and no Home card repeats it", async () => {
    mountApp(world("owner", { slack: slackConnected({ needsReapproval: true }) }), "/app");
    expect(await screen.findByTestId("integration-banner-line")).toBeTruthy();
    await new Promise((done) => setTimeout(done, 400));
    expect(screen.queryAllByTestId("integration-notice")).toEqual([]);
    expect(count(SLACK_REAPPROVE_WORDS)).toBe(1);
    expect(screen.getByRole("button", { name: "Re-approve Slack" })).toBeTruthy();
  });
  it("still once when the banner is folded with 'Hide for now', and every line of several stays in the banner only", async () => {
    mountApp(world("owner", { slack: slackConnected({ needsReapproval: true }), linear: linearConnected({ needsReapproval: true }), github: githubWith("suspended") }), "/app");
    await waitFor(() => expect(lines()).toHaveLength(3));
    await new Promise((done) => setTimeout(done, 400));
    expect(screen.queryAllByTestId("integration-notice")).toEqual([]);
    fireEvent.click(screen.getByTestId("integration-banner-hide"));
    await new Promise((done) => setTimeout(done, 100));
    expect(screen.queryAllByTestId("integration-notice")).toEqual([]);
    expect(count(SLACK_REAPPROVE_WORDS)).toBe(0);
    expect(screen.getByTestId("integration-banner").textContent).toContain("3 connections need your action");
  });
  it("a member on Home sees neither (nothing is asked)", async () => {
    const w = world("member", { slack: slackConnected({ needsReapproval: true }) });
    const nav = navFixture({ me: { developerId: "a".repeat(64), name: "Sam", orgRole: "member" }, projects: [{ name: "payments", agents: [] }] });
    const query = createQueryClient(); query.setQueryData(["nav"], nav);
    const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app"] });
    const ui = renderUi(h(AppHostProvider, { host: w.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: w.host, children: h(RouterProvider, { router }) }) }) }));
    open.push(() => { ui.unmount(); router.dispose(); query.clear(); });
    await new Promise((done) => setTimeout(done, 400));
    expect(banner()).toBeNull();
    expect(screen.queryAllByTestId("integration-notice")).toEqual([]);
    expect(askedAny(w)).toBe(false);
  });
});

describe("each connection state is one line with its own button", () => {
  it("Slack asks for a new permission: 'Re-approve Slack' starts Slack's consent (the existing Add to Slack start)", async () => {
    const w = world("owner", { slack: slackConnected({ needsReapproval: true }) });
    mountBanner(w, "owner");
    const line = await screen.findByTestId("integration-banner-line");
    expect(line.textContent).toBe(`${SLACK_REAPPROVE_WORDS}Re-approve Slack`);
    fireEvent.click(screen.getByRole("button", { name: "Re-approve Slack" }));
    await waitFor(() => expect(w.navigate).toHaveBeenCalledWith(slackUrl));
    expect(w.request.mock.calls.some(([request]) => request.method === "POST" && request.path === "/v1/app/slack/install")).toBe(true);
  });
  it("Slack removed: 'Reconnect Slack'", async () => {
    const w = world("owner", { slack: slackRemoved });
    mountBanner(w, "owner");
    expect((await screen.findByTestId("integration-banner-line")).textContent).toBe("Rovara was removed from Acme. Add it to Slack again to reconnect.Reconnect Slack");
    fireEvent.click(screen.getByRole("button", { name: "Reconnect Slack" }));
    await waitFor(() => expect(w.navigate).toHaveBeenCalledWith(slackUrl));
  });
  it("Linear needs new permissions: 'Reconnect Linear' starts Linear's consent", async () => {
    const w = world("admin", { linear: linearConnected({ needsReapproval: true }) });
    mountBanner(w, "admin");
    expect((await screen.findByTestId("integration-banner-line")).textContent).toBe(`${LINEAR_REAPPROVE_WORDS}Reconnect Linear`);
    fireEvent.click(screen.getByRole("button", { name: "Reconnect Linear" }));
    await waitFor(() => expect(w.navigate).toHaveBeenCalledWith(linearUrl));
  });
  it("Linear refused the token: 'Reconnect Linear'", async () => {
    const w = world("owner", { linear: linearConnected({ status: "needs_reconnect" }) });
    mountBanner(w, "owner");
    expect((await screen.findByTestId("integration-banner-line")).textContent).toBe("Linear refused Rovara's token for Acme Linear. Reconnect Linear.Reconnect Linear");
  });
  it("GitHub suspended or removed: one line each, 'Fix GitHub connection' and 'Reconnect GitHub' open the connect step", async () => {
    for (const [status, words, label] of [["suspended", "GitHub suspended the Rovara app on acme. Tasks can't reach its repos until it's reconnected.", "Fix GitHub connection"], ["uninstalled", "GitHub disconnected: the Rovara app was removed from acme. Reconnect it so tasks can reach its repos.", "Reconnect GitHub"]] as const) {
      const w = world("owner", { github: githubWith(status) });
      const { close } = mountBanner(w, "owner");
      expect((await screen.findByTestId("integration-banner-line")).textContent).toBe(`${words}${label}`);
      close();
    }
  });
  it("a repository GitHub says moved: a line with 'Open Connections'", async () => {
    const w = world("owner", { repoItems: [{ name: "payments", fullName: "acme/payments", defaultBranch: "main", access: "removed" }] });
    const { close } = mountBanner(w, "owner");
    const line = await screen.findByTestId("integration-banner-line", {}, { timeout: 6000 });
    expect(line.textContent).toBe("acme/payments in payments is no longer shared with the Rovara app on GitHub. Tasks can't reach it until it's added back.Open Connections");
    close();
  }, 10_000);
  it("says one line per connection, in one banner, with the count in its title", async () => {
    mountBanner(world("owner", { github: githubWith("suspended"), slack: slackConnected({ needsReapproval: true }), linear: linearConnected({ needsReapproval: true }) }), "owner");
    await screen.findByTestId("integration-banner");
    expect(screen.getByRole("region", { name: "3 connections need your action" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "3 connections need your action" })).toBeTruthy();
    expect(lines()).toEqual(["GitHub suspended the Rovara app on acme. Tasks can't reach its repos until it's reconnected.", SLACK_REAPPROVE_WORDS, LINEAR_REAPPROVE_WORDS]);
    await expectNoAxeViolations(document.body);
  });
  it("shows nothing when every connection works, or when Code sent no re-approve flag, or says the flag is false", async () => {
    for (const reads of [healthy, { slack: slackConnected({ needsReapproval: false }), linear: linearConnected({ needsReapproval: false }) }, { slack: slackRemoved === undefined ? undefined : { workspace: null }, linear: { status: "disconnected" } }]) {
      const w = world("owner", reads);
      const { close } = mountBanner(w, "owner");
      await waitFor(() => expect(asked(w, "/v1/app/linear")).toBe(true));
      await new Promise((done) => setTimeout(done, 40));
      expect(banner()).toBeNull();
      close();
    }
  });
  it("a Slack that is disconnected never also asks to re-approve", async () => {
    mountBanner(world("owner", { slack: { workspace: { ...slackRemoved.workspace, needsReapproval: true } } }), "owner");
    await screen.findByTestId("integration-banner");
    expect(lines()).toEqual(["Rovara was removed from Acme. Add it to Slack again to reconnect."]);
  });
});

// Batch 1205E: ANY connected app missing a permission is a line: GitHub's too, with a button that opens GitHub's installation settings in a new tab; Code's plain sentence is shown when it sends one; with several
// apps the banner is one compact line per app and "Hide for now" still folds it.
describe("Batch 1205E: GitHub, Code's sentences and several apps at once", () => {
  const URL_OK = "https://github.com/organizations/acme/settings/installations/11";
  const githubNeeds = (extra: Record<string, unknown> = {}) => ({ ...githubWith("active"), needsReapproval: true, reapprove: "The Rovara app needs new GitHub permissions.", reapproveUrl: URL_OK, ...extra });
  it("GitHub missing a permission: one line in Code's sentence, with 'Review GitHub permissions' that opens GitHub's settings in a new tab (never this tab)", async () => {
    const w = world("owner", { github: githubNeeds() });
    mountBanner(w, "owner");
    const line = await screen.findByTestId("integration-banner-line");
    expect(line.textContent).toBe("The Rovara app needs new GitHub permissions.Review GitHub permissions");
    const link = screen.getByRole("link", { name: "Review GitHub permissions" });
    expect([link.getAttribute("href"), link.getAttribute("target"), link.getAttribute("rel")]).toEqual([URL_OK, "_blank", "noreferrer noopener"]);
    expect(screen.getByRole("region", { name: "A connection needs your action" })).toBeTruthy();
    fireEvent.click(link);
    expect(w.navigate).not.toHaveBeenCalled();
    await expectNoAxeViolations(document.body);
  });
  it("GitHub with only the flag says it in the app's own words; a list of names alone also raises it; an address that is not GitHub's gives 'Open Connections' instead of a link", async () => {
    mountBanner(world("owner", { github: githubNeeds({ reapprove: undefined, reapproveUrl: undefined }) }), "owner");
    expect((await screen.findByTestId("integration-banner-line")).textContent).toBe("GitHub has new permissions the Rovara app needs. A GitHub organization owner has to approve them.Open Connections");
    open.pop()!();
    mountBanner(world("owner", { github: { ...githubWith("active"), missing: ["Read checks"], reapproveUrl: URL_OK } }), "owner");
    expect((await screen.findByTestId("integration-banner-line")).textContent).toContain("Review GitHub permissions");
    open.pop()!();
    mountBanner(world("owner", { github: githubNeeds({ reapproveUrl: "https://evil.example/x" }) }), "owner");
    await screen.findByTestId("integration-banner-line");
    expect(screen.queryByRole("link", { name: "Review GitHub permissions" })).toBeNull();
    expect(screen.getByRole("button", { name: "Open Connections" })).toBeTruthy();
  });
  it("Code's plain sentence is what Slack and Linear lines say when it sends one, and the app's words when it does not", async () => {
    mountBanner(world("owner", { slack: slackConnected({ needsReapproval: true, reapprove: "Slack needs im:history again." }), linear: linearConnected({ needsReapproval: true }) }), "owner");
    await waitFor(() => expect(lines()).toHaveLength(2));
    expect(lines()).toEqual(["Slack needs im:history again.", LINEAR_REAPPROVE_WORDS]);
  });
  it("several apps at once: one compact line per app (the app's name first), the count in the title, and 'Hide for now' still folds it and 'Show' brings it back", async () => {
    mountBanner(world("owner", { github: githubNeeds(), slack: slackConnected({ needsReapproval: true }), linear: linearConnected({ needsReapproval: true }) }), "owner");
    await waitFor(() => expect(lines()).toHaveLength(3));
    expect(screen.getByRole("region", { name: "3 connections need your action" })).toBeTruthy();
    expect(screen.getAllByTestId("integration-banner-line").map((line) => line.getAttribute("data-app"))).toEqual(["GitHub", "Slack", "Linear"]);
    expect(screen.getAllByTestId("integration-banner-app").map((label) => label.textContent)).toEqual(["GitHub", "Slack", "Linear"]);
    expect(screen.getByTestId("integration-banner-lines").getAttribute("data-compact")).toBe("true");
    expect(screen.getByRole("link", { name: "Review GitHub permissions" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Re-approve Slack" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reconnect Linear" })).toBeTruthy();
    await expectNoAxeViolations(document.body);
    fireEvent.click(screen.getByTestId("integration-banner-hide"));
    expect(screen.getByTestId("integration-banner").getAttribute("data-folded")).toBe("true");
    expect(screen.queryAllByTestId("integration-banner-line")).toEqual([]);
    fireEvent.click(screen.getByTestId("integration-banner-show"));
    expect(lines()).toHaveLength(3);
  });
  it("an organization name with a hyphen stays on one line (the text itself is unchanged), and the action buttons of several apps share one width", async () => {
    mountBanner(world("owner", { github: githubNeeds({ reapprove: "An owner of example-org must approve the new permissions." }), slack: slackConnected({ needsReapproval: true }) }), "owner");
    await waitFor(() => expect(lines()).toHaveLength(2));
    const held = screen.getAllByTestId("integration-banner-line")[0]!.querySelector("span[style*='nowrap']");
    expect(held?.textContent).toBe("example-org");
    expect(lines()?.[0]).toBe("An owner of example-org must approve the new permissions.");
    const widths = [screen.getByRole("link", { name: "Review GitHub permissions" }), screen.getByRole("button", { name: "Re-approve Slack" })].map((button) => (button).style.width);
    expect(widths).toEqual(["14rem", "14rem"]);
  });
  it("one app alone is the plain layout (no app label, not compact)", async () => {
    mountBanner(world("owner", { slack: slackConnected({ needsReapproval: true }) }), "owner");
    await screen.findByTestId("integration-banner-line");
    expect(screen.queryByTestId("integration-banner-app")).toBeNull();
    expect(screen.getByTestId("integration-banner-lines").getAttribute("data-compact")).toBeNull();
  });
  it("a GitHub answer without installation ids (a member's) keeps two suspended accounts as two lines, told apart by name", async () => {
    const row = (accountLogin: string) => ({ accountLogin, status: "suspended", connectedAt: AT, connectedBy: { kind: "operator" } });
    mountBanner(world("owner", { github: { installations: [row("acme"), row("beta")] } }), "owner");
    await waitFor(() => expect(lines()).toHaveLength(2));
    expect(lines()?.[1]).toContain("beta");
  });
  it("a member is never told, even when Code's answer carries the facts (nothing is asked of a member)", async () => {
    const w = world("member", { github: githubNeeds() });
    mountBanner(w, "member");
    await new Promise((done) => setTimeout(done, 40));
    expect(banner()).toBeNull();
    expect(askedAny(w)).toBe(false);
  });
});

describe("Batch 1205E: coming back from Slack, on whatever page the person was on", () => {
  it("the app shell tells an owner Slack was re-approved on a page that has nothing of its own for it and cleans the address", async () => {
    // The fresh status no longer asks for the permission (the real flow: a successful re-approval clears it), so the notice says so.
    const w = world("owner", { slack: slackConnected(), slackResult: { status: "connected", alreadyConnected: true, workspaceName: "Acme" } });
    const { router } = mountApp(w, "/app/admin/connections?slack=result");
    expect((await screen.findByTestId("connect-return-slack", {}, { timeout: 6000 })).textContent).toContain("Slack re-approved. Rovara has the permissions it asked for.");
    await waitFor(() => expect(router.state.location.search).toBe(""));
    expect(router.state.location.pathname).toBe("/app/admin/connections");
    // The return re-reads the workspace (the result's own invalidation), so a Slack that now reads approved clears its banner line without a reload.
    expect(w.request.mock.calls.filter(([request]) => request.method === "GET" && request.path === "/v1/app/slack").length).toBeGreaterThanOrEqual(1);
  }, 15_000);
});

describe("it stays until the state clears", () => {
  it("goes away once Slack is approved again, and Linear's line stays while Linear is not", async () => {
    const w = world("owner", { slack: slackConnected({ needsReapproval: true }), linear: linearConnected({ needsReapproval: true }) });
    const { query } = mountBanner(w, "owner");
    await waitFor(() => expect(lines()).toHaveLength(2));
    w.now.slack = slackConnected();
    await act(async () => { await query.invalidateQueries({ queryKey: ["slack"] }); });
    await waitFor(() => expect(lines()).toEqual([LINEAR_REAPPROVE_WORDS]));
    expect(screen.getByRole("region", { name: "A connection needs your action" })).toBeTruthy();
    w.now.linear = linearConnected();
    await act(async () => { await query.invalidateQueries({ queryKey: ["linear"] }); });
    await waitFor(() => expect(banner()).toBeNull());
  });
});

describe("a fix made somewhere else clears it without a reload", () => {
  it("coming back to the tab re-reads the connections (and a moved repository) after their short freshness, so a line fixed elsewhere is gone in seconds, not minutes", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const w = world("owner", { slack: slackConnected({ needsReapproval: true }), repoItems: [{ name: "payments", fullName: "acme/payments", defaultBranch: "main", access: "removed" }] });
      mountBanner(w, "owner");
      await waitFor(() => expect(lines()).toHaveLength(2), { timeout: 6000 });
      w.now.slack = slackConnected();
      w.repoItems = [];
      vi.setSystemTime(Date.now() + 70_000);
      await act(async () => { focusManager.setFocused(false); focusManager.setFocused(true); });
      await waitFor(() => expect(banner()).toBeNull());
    } finally { vi.useRealTimers(); focusManager.setFocused(undefined); }
  }, 15_000);
});

describe("hiding it", () => {
  const needs: Reads = { slack: slackConnected({ needsReapproval: true }) };
  it("'Hide for now' folds it to one line that still says something needs action, and 'Show' opens it again", async () => {
    mountBanner(world("owner", needs), "owner");
    fireEvent.click(await screen.findByTestId("integration-banner-hide"));
    expect(screen.getByTestId("integration-banner").getAttribute("data-folded")).toBe("true");
    expect(screen.getByRole("region", { name: "A connection needs your action" })).toBeTruthy();
    expect(screen.queryByTestId("integration-banner-line")).toBeNull();
    fireEvent.click(screen.getByTestId("integration-banner-show"));
    expect(lines()).toEqual([SLACK_REAPPROVE_WORDS]);
  });
  it("stays folded while the page stays open, even as the reads come again", async () => {
    const w = world("owner", needs);
    const { query } = mountBanner(w, "owner");
    fireEvent.click(await screen.findByTestId("integration-banner-hide"));
    await act(async () => { await query.invalidateQueries(); });
    expect(screen.getByTestId("integration-banner").getAttribute("data-folded")).toBe("true");
  });
  it("comes back on the next page load while the problem remains: it is never dismissed for good, and nothing is stored", async () => {
    const w = world("owner", needs);
    const first = mountBanner(w, "owner");
    fireEvent.click(await screen.findByTestId("integration-banner-hide"));
    first.close();
    const second = mountBanner(w, "owner");
    expect(await screen.findByTestId("integration-banner-hide")).toBeTruthy();
    expect(screen.getByTestId("integration-banner").getAttribute("data-folded")).toBeNull();
    expect(lines()).toEqual([SLACK_REAPPROVE_WORDS]);
    expect(w.storage.size).toBe(0);
    second.close();
  });
  it("opens again at once when another connection needs action", async () => {
    const w = world("owner", needs);
    const { query } = mountBanner(w, "owner");
    fireEvent.click(await screen.findByTestId("integration-banner-hide"));
    w.now.linear = linearConnected({ status: "needs_reconnect" });
    await act(async () => { await query.invalidateQueries({ queryKey: ["linear"] }); });
    await waitFor(() => expect(screen.getByTestId("integration-banner").getAttribute("data-folded")).toBeNull());
    expect(lines()).toHaveLength(2);
  });
});

describe("it does not flash, and it fails quiet", () => {
  it("shows nothing until all three connection reads have answered, then every line at once", async () => {
    const w = world("owner", { slack: slackConnected({ needsReapproval: true }), linear: linearConnected({ needsReapproval: true }) });
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    w.override.linear = async () => { await gate; return { status: 200, body: w.now.linear }; };
    mountBanner(w, "owner");
    await waitFor(() => expect(asked(w, "/v1/app/slack")).toBe(true));
    await new Promise((done) => setTimeout(done, 80));
    expect(banner()).toBeNull();
    release();
    await screen.findByTestId("integration-banner");
    expect(lines()).toHaveLength(2);
  });
  it("a failed read adds nothing, is logged without its text, and the other connections still show", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const w = world("owner", { slack: slackConnected({ needsReapproval: true }) });
    w.override.linear = () => ({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "secret detail that must not be logged" } } });
    mountBanner(w, "owner");
    await screen.findByTestId("integration-banner");
    expect(lines()).toEqual([SLACK_REAPPROVE_WORDS]);
    await waitFor(() => expect(warn).toHaveBeenCalledWith("rovara.connection_banner_read_failed", { source: "linear", status: 503, code: "RUNTIME_UNAVAILABLE" }));
    expect(JSON.stringify(warn.mock.calls)).not.toContain("secret detail");
  });
  it("when every read fails the page shows nothing at all (no banner, no error) and logs each", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const w = world("owner", {});
    const fail = () => ({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "down" } } });
    w.override.github = fail;w.override.slack = fail;w.override.linear = fail;
    mountBanner(w, "owner");
    await waitFor(() => expect(warn.mock.calls.map(([, detail]) => (detail as { source: string }).source).sort()).toEqual(["github", "linear", "slack"]));
    expect(banner()).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("a refused start of Slack's consent says so under the button, in the flow's own words, and keeps the banner", async () => {
    const w = world("owner", { slack: slackConnected({ needsReapproval: true }) });
    const request = w.request.getMockImplementation()!;
    w.request.mockImplementation(async (input) => input.path === "/v1/app/slack/install" ? { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Slack could not be connected just now. Start again from Rovara." } } } : request(input));
    mountBanner(w, "owner");
    fireEvent.click(await screen.findByRole("button", { name: "Re-approve Slack" }));
    expect((await screen.findByTestId("integration-action-slack-reapprove-error")).textContent).toBe("Slack could not be connected just now. Start again from Rovara.");
    expect(w.navigate).not.toHaveBeenCalled();
    expect(lines()).toEqual([SLACK_REAPPROVE_WORDS]);
  });
});
