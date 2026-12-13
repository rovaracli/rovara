// @vitest-environment jsdom
// CONNECTIONS-CLOUD: the generic Connections card (Jira first), drawn from the card Code sends. What a person relies on: the status and what THEY may do are read from the card; the connect form is the manifest's fields
// (the token masked, never echoed, gone from the page once sent); the webhook address and secret are shown once, from the connect's own answer; a member is offered nothing; only an owner disconnects, after confirming;
// Slack and Linear keep their own rows and are not drawn twice; and a Rovara whose Code has no such route draws nothing.
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { GenericConnections, genericCardsOf, mayWords } from "../../packages/ui/src/screens/connect/GenericConnections.js";
import { CompanyConnections } from "../../packages/ui/src/screens/connect/CompanyConnections.js";
import { sourceWords } from "../../packages/ui/src/screens/task-view/words.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

const TOKEN = "ATATT" + "3xFfGF0ThisIsAFakeAtlassianTokenForTests0123456789";
const PATH = "/v1/app/company/connections", JIRA = `${PATH}/jira`;
const FIELDS = [
  { id: "site", label: "Jira site", kind: "url", help: "Your Jira address, for example your-company.atlassian.net.", pattern: "^[a-z0-9][a-z0-9-]*\\.atlassian\\.net$" },
  { id: "email", label: "Rovara account email", kind: "text", help: "The email of the Atlassian account made for Rovara. We recommend an Atlassian service account: it takes no paid seat. A normal Rovara account works the same way (it takes one seat)." },
  { id: "token", label: "API token with scopes", kind: "secret", help: "Create the token with only the scopes listed here." },
];
type Role = "owner" | "admin" | "member";
const MAY: Record<Role, { connect: boolean; disconnect: boolean; mapProjects: boolean }> = { owner: { connect: true, disconnect: true, mapProjects: true }, admin: { connect: true, disconnect: false, mapProjects: true }, member: { connect: false, disconnect: false, mapProjects: false } };
const jira = (role: Role, state = "disconnected", extra: Record<string, unknown> = {}) => ({
  connector: "jira", label: "Jira", shape: "ticket", nouns: { tenant: "site", container: "project", item: "issue" }, state, connect: { kind: "form", fields: FIELDS, scopes: ["read:jira-work", "write:jira-work"] },
  ...(state === "working" ? { tenant: { id: "acme.atlassian.net", label: "acme.atlassian.net" }, connectedAt: "2026-12-12T12:00:00.000Z", checkedAt: "2026-12-13T09:00:00.000Z" } : {}),
  routing: { picker: "typed_key", perProject: "many_sources" }, people: { link: ["admin_map"] }, may: MAY[role], custom: [], docsPath: "/docs/connections/jira", ...extra,
});
const other = (connector: string, label: string, kind: string) => ({ ...jira("owner"), connector, label, connect: { kind, host: "example.test" }, custom: kind === "install" ? ["invite check"] : [] });
interface Options { cards?: unknown[]; role?: Role; connect?: (request: ApiRequest) => ApiResponse; read?: ApiResponse; link?: ApiResponse | (() => ApiResponse); confirm?: ApiResponse | (() => ApiResponse) }
function mount(options: Options = {}, ui: "generic" | "company" = "generic") {
  const role = options.role ?? "owner";
  const f = fakeHost(async (request) => {
    if (request.path === PATH && request.method === "GET") return options.read ?? { status: 200, body: { cards: options.cards ?? [jira(role)] } };
    if (request.path === JIRA && request.method === "PUT") return options.connect?.(request) ?? { status: 200, body: { outcome: "connected", site: "acme.atlassian.net", webhook: { address: "https://hooks.example.test/v1/sources/jira/events", secret: "signing-secret-shown-once" } } };
    if (request.path === `${JIRA}/link` && request.method === "GET") return typeof options.link === "function" ? options.link() : options.link ?? { status: 200, body: { linked: false } };
    if (request.path === `${JIRA}/link/confirm` && request.method === "POST") return typeof options.confirm === "function" ? options.confirm() : options.confirm ?? { status: 200, body: { confirmed: true, already: false } };
    if (request.path === JIRA && request.method === "DELETE") return { status: 200, body: { disconnected: true, tenant: "acme.atlassian.net" } };
    if (request.path === "/v1/app/github/connections") return { status: 200, body: { installations: [] } };
    if (request.path === "/v1/app/slack") return { status: 200, body: { workspace: { teamName: "Acme", state: "connected", connectedAt: "2026-11-17T12:00:00.000Z", connectedBy: { kind: "person", name: "Maya" } } } };
    if (request.path === "/v1/app/linear") return { status: 200, body: { status: "connected", workspace: { name: "Acme Linear", urlKey: "acme" }, connectedAt: "2026-11-17T12:00:00.000Z", connectedBy: { name: "Maya" } } };
    return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  });
  const query = createQueryClient();
  const page = ui === "generic" ? h(GenericConnections, { role }) : h(CompanyConnections, { role });
  const rendered = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(MemoryRouter, { initialEntries: ["/app/admin/connections"], children: page }) }) }) }), { theme: "light" });
  return { ...f, close() { rendered.unmount(); query.clear(); } };
}
const sent = (f: ReturnType<typeof mount>, method: string, path: string) => f.request.mock.calls.map(([request]) => request).filter((request) => request.method === method && request.path === path);
const inputOf = (element: HTMLElement): HTMLInputElement => { if (!(element instanceof HTMLInputElement)) throw new Error("not an input"); return element; };
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("the card", () => {
  it("shows the status, what this person may do, and the manifest's fields with the service-account advice; the token is masked", async () => {
    const f = mount();
    const card = await screen.findByTestId("connections-jira");
    expect(within(card).getByTestId("connections-jira-state").textContent).toBe("Not connected");
    expect(within(card).getByTestId("connections-jira-may").textContent).toBe("You can connect, reconnect and disconnect Jira.");
    expect(within(card).getByLabelText("Jira site")).toBeTruthy();
    expect(within(card).getByLabelText("Rovara account email")).toBeTruthy();
    expect(inputOf(within(card).getByLabelText(/API token with scopes/u)).type).toBe("password");
    expect(card.textContent).toContain("We recommend an Atlassian service account");
    expect(card.textContent).toContain("A normal Rovara account works the same way");
    expect(within(card).getByTestId("connections-jira-scopes").textContent).toContain("read:jira-work, write:jira-work");
    await expectNoAxeViolations(document.body);
    f.close();
  });

  it("a member is offered no form and no button, and is told who can connect", async () => {
    const f = mount({ role: "member" });
    const card = await screen.findByTestId("connections-jira");
    expect(within(card).getByTestId("connections-jira-may").textContent).toBe("Only a company owner or admin can connect Jira.");
    expect(within(card).queryByRole("button")).toBeNull();
    expect(within(card).queryByTestId("connections-jira-form")).toBeNull();
    f.close();
  });

  it("draws every state in its own words: Working with the site and when, Needs reconnecting and Status unavailable with Code's sentence", async () => {
    const working = mount({ cards: [jira("admin", "working")] });
    const card = await screen.findByTestId("connections-jira");
    expect(within(card).getByTestId("connections-jira-state").textContent).toBe("Working");
    expect(card.textContent).toContain("Site: acme.atlassian.net");
    expect(card.textContent).toMatch(/Connected on Dec 12, 2026\. Last checked on Dec 13, 2026\./u);
    expect(within(card).getByTestId("connections-jira-may").textContent).toBe("You can connect and reconnect Jira. Only a company owner can disconnect it.");
    expect(within(card).queryByTestId("connections-jira-disconnect")).toBeNull();
    working.close();
    const broken = mount({ cards: [jira("owner", "needs_reconnect", { notice: "Jira refused the token. Reconnect Jira.", tenant: { id: "acme.atlassian.net", label: "acme.atlassian.net" } })] });
    expect((await screen.findByTestId("connections-jira-state")).textContent).toBe("Needs reconnecting");
    expect(screen.getByTestId("connections-jira-notice").textContent).toBe("Jira refused the token. Reconnect Jira.");
    broken.close();
    const unavailable = mount({ cards: [jira("owner", "unavailable", { notice: "This connection's status could not be read just now. Try again in a moment." })] });
    expect((await screen.findByTestId("connections-jira-state")).textContent).toBe("Status unavailable");
    expect(screen.getByTestId("connections-jira-notice").textContent).toContain("could not be read just now");
    unavailable.close();
  });

  it("a state or a way to connect a newer Code adds reads as unavailable and draws no control, not a crash", async () => {
    const f = mount({ cards: [jira("owner", "paused", { connect: { kind: "magic" } })] });
    expect((await screen.findByTestId("connections-jira-state")).textContent).toBe("Status unavailable");
    expect(screen.queryByTestId("connections-jira-form")).toBeNull();
    f.close();
  });

  it("says what a person may do from the card's own may", () => {
    expect(mayWords({ label: "Jira", may: MAY.member })).toBe("Only a company owner or admin can connect Jira.");
  });
});

describe("connecting", () => {
  it("sends exactly the form's fields once, clears the token from the page, and shows the webhook address and secret once", async () => {
    const f = mount();
    await screen.findByTestId("connections-jira-form");
    type("Jira site", "acme.atlassian.net"); type("Rovara account email", "rovara@acme.test"); type(/API token with scopes/u, TOKEN);
    fireEvent.click(screen.getByRole("button", { name: "Connect Jira" }));
    expect((await screen.findByTestId("connections-jira-done")).textContent).toContain("Jira is connected to acme.atlassian.net.");
    expect(sent(f, "PUT", JIRA)).toHaveLength(1);
    expect(sent(f, "PUT", JIRA)[0]!.body).toEqual({ fields: { site: "acme.atlassian.net", email: "rovara@acme.test", token: TOKEN } });
    expect(screen.getByTestId("connections-jira-webhook-address").textContent).toBe("https://hooks.example.test/v1/sources/jira/events");
    expect(screen.getByTestId("connections-jira-webhook-secret").textContent).toBe("signing-secret-shown-once");
    expect(document.body.innerHTML).not.toContain(TOKEN);
    expect(Array.from(document.querySelectorAll("input")).map((input) => input.value)).not.toContain(TOKEN);
    fireEvent.click(screen.getByTestId("connections-jira-done-close"));
    expect(screen.queryByTestId("connections-jira-webhook-secret")).toBeNull();
    expect(document.body.innerHTML).not.toContain("signing-secret-shown-once");
    f.close();
  });

  it("says what is wrong with a field before anything is sent", async () => {
    const f = mount();
    await screen.findByTestId("connections-jira-form");
    type("Jira site", "not a site"); type("Rovara account email", "rovara@acme.test"); type(/API token with scopes/u, TOKEN);
    fireEvent.click(screen.getByRole("button", { name: "Connect Jira" }));
    expect((await screen.findByTestId("connections-jira-error")).textContent).toBe("Check the jira site.");
    expect(sent(f, "PUT", JIRA)).toHaveLength(0);
    f.close();
  });

  it("shows Code's refusal words as Code gave them, and Cloud's fixed words when they repeat the token; the token is gone either way", async () => {
    const wrong = mount({ connect: () => ({ status: 400, body: { error: { code: "CONFIG_INVALID", message: "Jira did not accept that email and token. Check them, and that the token has the Jira scopes listed here." } } }) });
    await screen.findByTestId("connections-jira-form");
    type("Jira site", "acme.atlassian.net"); type("Rovara account email", "rovara@acme.test"); type(/API token with scopes/u, TOKEN);
    fireEvent.click(screen.getByRole("button", { name: "Connect Jira" }));
    expect((await screen.findByTestId("connections-jira-error")).textContent).toContain("Jira did not accept that email and token");
    expect(inputOf(screen.getByLabelText(/API token with scopes/u)).value).toBe("");
    wrong.close();
    const echo = mount({ connect: () => ({ status: 400, body: { error: { code: "CONFIG_INVALID", message: `Bad token ${TOKEN}` } } }) });
    await screen.findByTestId("connections-jira-form");
    type("Jira site", "acme.atlassian.net"); type("Rovara account email", "rovara@acme.test"); type(/API token with scopes/u, TOKEN);
    fireEvent.click(screen.getByRole("button", { name: "Connect Jira" }));
    expect((await screen.findByTestId("connections-jira-error")).textContent).toBe("The connection couldn't be read or changed just now. Try again.");
    expect(document.body.innerHTML).not.toContain(TOKEN);
    echo.close();
  });

  it("a working connection offers Reconnect (the form opens, Cancel closes it)", async () => {
    const f = mount({ cards: [jira("admin", "working")] });
    fireEvent.click(await screen.findByTestId("connections-jira-reconnect"));
    expect(screen.getByRole("button", { name: "Reconnect Jira" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByTestId("connections-jira-form")).toBeNull();
    f.close();
  });
});

describe("disconnecting", () => {
  it("an owner confirms first; nothing is sent until then", async () => {
    const f = mount({ cards: [jira("owner", "working")] });
    fireEvent.click(await screen.findByTestId("connections-jira-disconnect"));
    expect(sent(f, "DELETE", JIRA)).toHaveLength(0);
    fireEvent.click(screen.getByTestId("connections-jira-disconnect-confirm"));
    await waitFor(() => { expect(sent(f, "DELETE", JIRA)).toHaveLength(1); });
    f.close();
  });
});

describe("with the hand-built rows", () => {
  it("draws only the sources without a row of their own: Slack and Linear, and a source that names custom rows, are not drawn twice", () => {
    const cards = [jira("owner"), other("slack", "Slack", "install"), other("linear", "Linear", "redirect"), { ...other("teams", "Teams", "install") }] as never[];
    expect(genericCardsOf(cards).map((card) => card.connector)).toEqual(["jira"]);
  });

  it("on the company's Connections section Jira is drawn after Slack and Linear, which keep their own rows and people", async () => {
    const f = mount({ cards: [jira("owner"), other("slack", "Slack", "install"), other("linear", "Linear", "redirect")] }, "company");
    expect(await screen.findByTestId("connections-jira")).toBeTruthy();
    expect((await screen.findByTestId("connections-slack")).textContent).toContain("Acme");
    expect((await screen.findByTestId("connections-linear")).textContent).toContain("Acme Linear");
    expect(screen.getAllByTestId("connections-slack")).toHaveLength(1);
    expect(screen.getAllByTestId("connections-linear")).toHaveLength(1);
    f.close();
  });

  it("a Code that does not serve the route draws nothing, with no alert", async () => {
    const f = mount({ read: { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } } });
    await waitFor(() => { expect(f.request).toHaveBeenCalled(); });
    await new Promise((resolve) => { setTimeout(resolve, 20); });
    expect(screen.queryByTestId("connections-generic")).toBeNull();
    expect(screen.queryByTestId("connections-generic-error")).toBeNull();
    f.close();
  });

  it("a read that fails otherwise says so and offers Try again", async () => {
    const f = mount({ read: { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Connections could not be read just now." } } } });
    const alert = await screen.findByTestId("connections-generic-error");
    expect(alert.textContent).toContain("Connections could not be read just now.");
    expect(within(alert).getByRole("button", { name: "Try again" })).toBeTruthy();
    f.close();
  });
});

describe("where a task came from", () => {
  it("keeps the five old kinds' words and says any other source by the name Code gives it", () => {
    expect(sourceWords("slack")).toBe("in Slack");
    expect(sourceWords({ kind: "linear", label: "Linear" })).toBe("in Linear");
    expect(sourceWords({ kind: "web", label: "Web" })).toBe("on the web");
    expect(sourceWords({ kind: "api" })).toBe("through the API");
    expect(sourceWords({ kind: "unknown", label: "Jira" })).toBe("in Jira");
    expect(sourceWords({ kind: "unknown" })).toBeUndefined();
    expect(sourceWords({ kind: "api", label: "Jira" })).toBe("in Jira");
  });
});

describe("the person's own link (a Jira account an admin matched to them)", () => {
  const ADMIN_LINK = { linked: true, accountId: "712020:abc", display: "Pam P", via: "admin", confirmed: false, linkedAt: "2026-12-12T10:00:00.000Z" };
  it("offers Confirm this link for an admin-made, unconfirmed link, presses once with no body, and then says it is confirmed", async () => {
    let confirmed = false;
    const g = mount({ role: "member", cards: [jira("member", "working")], link: () => ({ status: 200, body: confirmed ? { ...ADMIN_LINK, confirmed: true } : ADMIN_LINK }), confirm: () => { confirmed = true; return { status: 200, body: { confirmed: true, already: false } }; } });
    const note = await screen.findByTestId("connections-jira-link");
    expect(note.textContent).toContain("An admin linked your Jira account to you.");
    expect(note.textContent).toContain("Pam P");
    fireEvent.click(within(note).getByRole("button", { name: "Confirm this link" }));
    await waitFor(() => { expect(screen.getByTestId("connections-jira-link").textContent).toContain("Confirmed."); });
    const presses = g.request.mock.calls.map(([request]) => request).filter((request) => request.method === "POST" && request.path === `${JIRA}/link/confirm`);
    expect(presses).toHaveLength(1);
    expect(presses[0]!.body).toBeUndefined();
    g.close();
  });

  it("draws nothing for no link, a plain line for a link the person made, and Code's own words when the confirm is refused", async () => {
    const none = mount({ role: "member", cards: [jira("member", "working")] });
    await screen.findByTestId("connections-jira");
    await waitFor(() => { expect(sent(none, "GET", `${JIRA}/link`)).toHaveLength(1); });
    expect(screen.queryByTestId("connections-jira-link")).toBeNull();
    none.close();
    const own = mount({ role: "member", cards: [jira("member", "working")], link: { status: 200, body: { ...ADMIN_LINK, via: "self", confirmed: true } } });
    expect((await screen.findByTestId("connections-jira-link")).textContent).toBe("Your Jira account (Pam P) is linked to you.");
    expect(screen.queryByRole("button", { name: "Confirm this link" })).toBeNull();
    own.close();
    const refused = mount({ role: "member", cards: [jira("member", "working")], link: { status: 200, body: ADMIN_LINK }, confirm: { status: 404, body: { error: { code: "NOT_FOUND", message: "No Jira account is linked to you here. Ask a company owner or admin to link it." } } } });
    fireEvent.click(await screen.findByRole("button", { name: "Confirm this link" }));
    expect((await screen.findByTestId("connections-jira-link-error")).textContent).toBe("No Jira account is linked to you here. Ask a company owner or admin to link it.");
    refused.close();
  });

  it("asks nothing when Jira is not connected, and draws nothing on a Rovara whose Code does not serve the read", async () => {
    const off = mount({ cards: [jira("owner")] });
    await screen.findByTestId("connections-jira");
    expect(sent(off, "GET", `${JIRA}/link`)).toHaveLength(0);
    off.close();
    const old = mount({ role: "member", cards: [jira("member", "working")], link: { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "This connection isn't available on this Rovara yet." } } } });
    await screen.findByTestId("connections-jira");
    await waitFor(() => { expect(sent(old, "GET", `${JIRA}/link`)).toHaveLength(1); });
    expect(screen.queryByTestId("connections-jira-link")).toBeNull();
    old.close();
  });
});

