// @vitest-environment jsdom
// Batch 1205E: what an owner or admin sees after coming back from Slack or Linear to any page (the banner's buttons return to the page they were pressed on): a short notice in words driven by the
// result the server already knows (a re-approved Slack, a reconnected Linear), or why it failed, and then the `?slack=` / `?linear=` word is taken off the address. Fixtures only.
import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ConnectReturnNotice, drawsOwnReturn } from "../../packages/ui/src/screens/connect/return-notice.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

type Answers = Record<string, ApiResponse | (() => ApiResponse)>;
const open: Array<() => void> = [];
afterEach(() => { while (open.length > 0) open.pop()!(); });
function Where() { const location = useLocation(); return h("output", { "data-testid": "where" }, `${location.pathname}${location.search}`); }
function mount(path: string, answers: Answers, admin = true) {
  const f = fakeHost(async (request): Promise<ApiResponse> => {
    const answer = answers[`${request.method} ${request.path}`];
    if (answer !== undefined) return typeof answer === "function" ? answer() : answer;
    return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  });
  const query = createQueryClient();
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [path], children: [h(ConnectReturnNotice, { admin, key: "notice" }), h(Where, { key: "where" })] }) }) }), { theme: "light" });
  open.push(() => { ui.unmount(); query.clear(); });
  const calls = (method: string, route: string) => f.request.mock.calls.filter(([request]) => request.method === method && request.path === route).length;
  return { ...f, calls };
}
const slackResult = (body: unknown): Answers => ({ "POST /v1/app/slack/install/result": { status: 200, body } });
const linearResult = (body: unknown): Answers => ({ "POST /v1/app/linear/connect/result": { status: 200, body } });
const where = () => screen.getByTestId("where").textContent;

describe("coming back from Slack", () => {
  it("a re-approved workspace says Slack re-approved and what Rovara can do now, once, and the address is cleaned", async () => {
    const f = mount("/app/projects/payments?slack=result", { ...slackResult({ status: "connected", alreadyConnected: true, workspaceName: "Acme" }), "GET /v1/app/slack": { status: 200, body: { workspace: { teamName: "Acme", state: "connected", connectedAt: "2026-12-05T12:00:00.000Z", connectedBy: { kind: "person" } } } } });
    expect((await screen.findByTestId("connect-return-slack")).textContent).toContain("Slack re-approved. Rovara has the permissions it asked for.");
    expect(screen.getByTestId("connect-return-slack").getAttribute("data-tone")).toBe("success");
    await waitFor(() => expect(where()).toBe("/app/projects/payments"));
    expect(f.calls("POST", "/v1/app/slack/install/result")).toBe(1);
    await expectNoAxeViolations(document.body);
    fireEvent.click(screen.getByTestId("connect-return-slack-dismiss"));
    expect(screen.queryByTestId("connect-return-slack")).toBeNull();
  });
  // The return says success, but the fresh status read decides: a status that still asks for the permission (stale, or the approval did not take) keeps the banner and says nothing of success.
  it("says re-approved only when the fresh status agrees; a status that still asks for the permission shows no success notice", async () => {
    const asking = { workspace: { teamName: "Acme", state: "connected", needsReapproval: true, reapprove: "Slack needs im:history again.", connectedAt: "2026-12-05T12:00:00.000Z", connectedBy: { kind: "person" } } };
    const approved = { workspace: { teamName: "Acme", state: "connected", connectedAt: "2026-12-05T12:00:00.000Z", connectedBy: { kind: "person" } } };
    const done = { status: "connected", alreadyConnected: true, workspaceName: "Acme" };
    const f = mount("/app?slack=result", { ...slackResult(done), "GET /v1/app/slack": { status: 200, body: asking } });
    await waitFor(() => expect(where()).toBe("/app"));
    await waitFor(() => expect(f.calls("GET", "/v1/app/slack")).toBeGreaterThanOrEqual(1));
    expect(screen.queryByTestId("connect-return-slack")).toBeNull();
    expect(screen.queryByText(/re-approved/u)).toBeNull();
    open.pop()!();
    const g = mount("/app?slack=result", { ...slackResult(done), "GET /v1/app/slack": { status: 200, body: approved } });
    expect((await screen.findByTestId("connect-return-slack")).textContent).toContain("Slack re-approved.");
    expect(g.calls("GET", "/v1/app/slack")).toBeGreaterThanOrEqual(1);
  });
  it("a first install says where Rovara was added; a workspace other than the sign-in's says so with where to undo it", async () => {
    mount("/app?slack=result", slackResult({ status: "connected", alreadyConnected: false, workspaceName: "Acme" }));
    expect((await screen.findByTestId("connect-return-slack")).textContent).toContain("Rovara was added to Acme.");
    open.pop()!();
    mount("/app?slack=result", slackResult({ status: "connected", alreadyConnected: false, workspaceName: "Side", mismatch: { signedInName: "Acme" } }));
    const warning = await screen.findByTestId("connect-return-slack");
    expect(warning.getAttribute("data-tone")).toBe("warning");
    expect(warning.textContent).toContain("Rovara was added to Side, not the one you signed in from.");
  });
  it("a failure says why in Cloud's fixed sentence (an alert), and the address is cleaned; cancelled is a plain status", async () => {
    mount("/app?slack=taken", {});
    const alert = await screen.findByTestId("connect-return-slack");
    expect([alert.getAttribute("role"), alert.getAttribute("data-tone")]).toEqual(["alert", "danger"]);
    expect(alert.textContent).toContain("This Slack workspace is already connected to another company.");
    await waitFor(() => expect(where()).toBe("/app"));
    open.pop()!();
    mount("/app?slack=cancelled", {});
    const status = await screen.findByTestId("connect-return-slack");
    expect([status.getAttribute("role"), status.getAttribute("data-tone")]).toEqual(["status", "info"]);
  });
  it("when the kept result cannot be read, it says it could not confirm (never a success) and cleans the address", async () => {
    mount("/app?slack=result", { "POST /v1/app/slack/install/result": { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "SENSITIVE-SERVER-DETAIL" } } } });
    const alert = await screen.findByTestId("connect-return-slack");
    expect(alert.textContent).toContain("Couldn't confirm Slack just now.");
    expect(alert.textContent).not.toMatch(/SENSITIVE|re-approved/u);
    await waitFor(() => expect(where()).toBe("/app"));
  });
  it("when the fresh status read fails, a re-approval is never called done: it says it could not confirm, as an alert, for Slack and for Linear", async () => {
    const down = { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "SENSITIVE-SERVER-DETAIL" } } };
    mount("/app?slack=result", { ...slackResult({ status: "connected", alreadyConnected: true, workspaceName: "Acme" }), "GET /v1/app/slack": down });
    const slack = await screen.findByTestId("connect-return-slack");
    expect(slack.textContent).toContain("Couldn't confirm Slack just now.");
    expect(slack.textContent).not.toMatch(/SENSITIVE|re-approved/u);
    expect(slack.getAttribute("role")).toBe("alert");
    await waitFor(() => expect(where()).toBe("/app"));
    open.pop()!();
    mount("/app?linear=result", { ...linearResult({ status: "connected", reconnected: true, workspaceName: "Acme Linear", urlKey: "acme" }), "GET /v1/app/linear": down });
    const linear = await screen.findByTestId("connect-return-linear");
    expect(linear.textContent).toContain("Couldn't confirm Linear just now.");
    expect(linear.textContent).not.toMatch(/reconnected\./u);
  });
  it("an empty result and a crafted word show nothing, and still only that word leaves the address", async () => {
    mount("/app/people?slack=result&tab=a", slackResult({ status: "none" }));
    await waitFor(() => expect(where()).toBe("/app/people?tab=a"));
    expect(screen.queryByTestId("connect-return-notices")).toBeNull();
    open.pop()!();
    for (const word of ["toString", "constructor", "__proto__", "<script>"]) {
      mount(`/app?slack=${encodeURIComponent(word)}`, {});
      await waitFor(() => expect(where()).toBe("/app"));
      expect(screen.queryByTestId("connect-return-notices")).toBeNull();
      open.pop()!();
    }
  });
});

describe("coming back from Linear", () => {
  it("a reconnected Linear says Linear reconnected; a first connection names the workspace", async () => {
    mount("/app/admin/connections?linear=result", { ...linearResult({ status: "connected", reconnected: true, workspaceName: "Acme Linear", urlKey: "acme" }), "GET /v1/app/linear": { status: 200, body: { status: "connected", workspace: { name: "Acme Linear", urlKey: "acme" }, connectedAt: "2026-12-05T12:00:00.000Z", connectedBy: {} } } });
    expect((await screen.findByTestId("connect-return-linear")).textContent).toContain("Linear reconnected.");
    await waitFor(() => expect(where()).toBe("/app/admin/connections"));
    open.pop()!();
    mount("/app?linear=result", linearResult({ status: "connected", reconnected: false, workspaceName: "Acme Linear", urlKey: "acme" }));
    expect((await screen.findByTestId("connect-return-linear")).textContent).toContain("Linear connected to Acme Linear.");
  });
  it("says reconnected only when the fresh status agrees; a Linear that still asks for the permission shows no success notice", async () => {
    const linear = (extra: Record<string, unknown>) => ({ status: 200, body: { status: "connected", workspace: { name: "Acme Linear", urlKey: "acme" }, connectedAt: "2026-12-05T12:00:00.000Z", connectedBy: {}, ...extra } });
    const done = linearResult({ status: "connected", reconnected: true, workspaceName: "Acme Linear", urlKey: "acme" });
    mount("/app?linear=result", { ...done, "GET /v1/app/linear": linear({ needsReapproval: true }) });
    await waitFor(() => expect(where()).toBe("/app"));
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(screen.queryByTestId("connect-return-linear")).toBeNull();
    open.pop()!();
    mount("/app?linear=result", { ...done, "GET /v1/app/linear": linear({}) });
    expect((await screen.findByTestId("connect-return-linear")).textContent).toContain("Linear reconnected.");
  });
  it("a refusal says why in Cloud's fixed sentence, and both apps can come back together", async () => {
    mount("/app?linear=other_workspace&slack=result", { ...slackResult({ status: "connected", alreadyConnected: true }), "GET /v1/app/slack": { status: 200, body: { workspace: { teamName: "Acme", state: "connected", connectedAt: "2026-12-05T12:00:00.000Z", connectedBy: { kind: "person" } } } } });
    expect((await screen.findByTestId("connect-return-linear")).textContent).toContain("This company is already connected to another Linear workspace.");
    expect((await screen.findByTestId("connect-return-slack")).textContent).toContain("Slack re-approved.");
  });
});

describe("who and where", () => {
  it("a member is not told anything, asks nothing, and the address is left as it is", async () => {
    const f = mount("/app?slack=result", slackResult({ status: "connected", alreadyConnected: true }), false);
    await new Promise((done) => setTimeout(done, 60));
    expect(screen.queryByTestId("connect-return-notices")).toBeNull();
    expect(f.calls("POST", "/v1/app/slack/install/result")).toBe(0);
    expect(where()).toBe("/app?slack=result");
  });
  it("the pages that draw the outcome themselves (the setup page, a project's settings tab) are left alone: nothing is read, shown or cleaned", async () => {
    expect([drawsOwnReturn("/app/onboard", new URLSearchParams()), drawsOwnReturn("/app/projects/web", new URLSearchParams("tab=settings")), drawsOwnReturn("/app/projects/web", new URLSearchParams()), drawsOwnReturn("/app", new URLSearchParams("tab=settings"))]).toEqual([true, true, false, false]);
    for (const path of ["/app/onboard?slack=result", "/app/projects/web?tab=settings&linear=result"]) {
      const f = mount(path, slackResult({ status: "connected", alreadyConnected: true }));
      await new Promise((done) => setTimeout(done, 60));
      expect(screen.queryByTestId("connect-return-notices")).toBeNull();
      expect(f.calls("POST", "/v1/app/slack/install/result")).toBe(0);
      expect(where()).toBe(path);
      open.pop()!();
    }
  });
});
