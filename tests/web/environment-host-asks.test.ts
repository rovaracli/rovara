// @vitest-environment jsdom
// ALLOW-ON-GET-READY (owner 2026-11-30): a blocked address is shown in place on the Environment tab with Allow and Don't allow, for the people Code says may decide it (`canDecide`: a company owner or admin, or the project's
// administrator); everyone else sees who can. One press sends once, bound to the ask the journal offered; the page reads the journal and the run again afterwards; an outcome nobody can tell is checked, never sent again blind.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { projectFixture } from "./support/project-fixture.js";

afterEach(cleanup);
const BASE = "/v1/app/projects/payments";
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const DIGEST = "ab".repeat(32), REQUEST_ID = `host-${"c".repeat(40)}`, HOST = "registry.example.com";
const ask = (extra: Record<string, unknown> = {}) => ({ host: HOST, status: "open", journalN: 2, from: { path: "web/package.json", line: 12 }, canDecide: true, approval: { requestId: REQUEST_ID, revision: 1, artifactDigest: DIGEST, kind: "setup_host", risk: "high" }, ...extra });
const lineOf = (text: string) => ({ text, source: { kind: "scan", file: "package-lock.json" } });
const runRepo = (repo: string, extra: Record<string, unknown> = {}) => ({
  repo, startedFrom: "scan", readiness: { key: "needs_you", words: "Needs you", detail: "Code's detail." }, verified: false, asks: [{ kind: "address", host: HOST, why: "The install reaches registry.example.com." }], notes: [], aiCents: 0,
  draft: { install: [lineOf("npm ci")], checks: [] }, ...extra,
});
const runView = (repos: unknown[], extra: Record<string, unknown> = {}) => ({ status: "done", sessionId: "s1", taskId: "t1", startedAt: "2026-11-29T13:00:00.000Z", todos: [], repos, cost: { aiCents: 0 }, continue: { available: true, repos: ["web"] }, ...extra });

interface Options { asks?: unknown[]; canEdit?: boolean; run?: unknown; decide?: (request: ApiRequest, state: { asks: Array<Record<string, unknown>> }) => ApiResponse; journal?: () => ApiResponse; start?: () => ApiResponse }
function mount(options: Options = {}) {
  const canEdit = options.canEdit ?? true;
  const state = { asks: (options.asks ?? [ask()]) as Array<Record<string, unknown>>, decides: [] as ApiRequest[], journals: 0, runs: 0, starts: [] as ApiRequest[] };
  const f = fakeHost(async request => {
    const path = request.path.split("?")[0]!;
    if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
    if (path === `${BASE}/overview`) return { status: 200, body: projectFixture(canEdit ? {} : { you: { role: "contributor", canStartWork: true, canEditSettings: false, canViewSpend: false } }) };
    if (path === "/v1/app/me") return { status: 200, body: meFixture() };
    if (path === `${BASE}/environment` && request.method === "GET") return { status: 200, body: { repos: [{ repo: "web", state: "not_set_up", words: "No setup is saved for this repository yet." }] } };
    if (path === `${BASE}/environment/session` && request.method === "GET") { state.runs += 1; return options.run === undefined ? err(404, "NOT_FOUND", "route not found") : { status: 200, body: options.run }; }
    if (path === `${BASE}/environment/session` && request.method === "POST") { state.starts.push(request); return options.start?.() ?? { status: 200, body: { sessionId: "s2", taskId: "t2" } }; }
    if (path === `${BASE}/environment/session/journal`) return { status: 200, body: { entries: [], hosts: [] } };
    if (path === `${BASE}/setup-agent/journal`) { state.journals += 1; return options.journal?.() ?? { status: 200, body: { status: "ready", entries: [], hostAsks: state.asks } }; }
    if (path === `${BASE}/setup-agent/host-decide` && request.method === "POST") {
      state.decides.push(request);
      return options.decide?.(request, state) ?? (() => {
        const body = request.body as { host: string; outcome: string };
        const open = state.asks.find(one => one["host"] === body.host);
        if (open !== undefined) { open["status"] = body.outcome === "approve" ? "approved" : "refused"; delete open["approval"]; delete open["canDecide"]; }
        return { status: 200, body: { project: "payments", host: body.host, decision: body.outcome === "approve" ? "approved" : "refused", replayed: false } };
      })();
    }
    return err(404, "NOT_FOUND", "Not found.");
  });
  const query = createQueryClient();
  const element = h(MemoryRouter, { initialEntries: ["/app/projects/payments?tab=environment"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: element }) }), { theme: "light" });
  return { ...f, ...ui, query, state, close() { ui.unmount(); query.clear(); } };
}

describe("Environment tab: a blocked address", () => {
  it("is shown in place, first on the tab: the address, where it was asked for, why it was blocked, what Allow means; a person who may decide sees both buttons", async () => {
    const f = mount();
    const card = await screen.findByTestId("host-ask");
    expect(screen.getByTestId("host-asks").compareDocumentPosition(screen.getByTestId("environment-tab")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(card).getByTestId("host-ask-name").textContent).toBe(HOST);
    expect(within(card).getByTestId("host-ask-from").textContent).toBe("Asked for in web/package.json, line 12.");
    expect(within(card).getByTestId("host-ask-why").textContent).toContain("not on this project's allowed list yet");
    expect(within(card).getByTestId("host-ask-allow-means").textContent).toBe(`Allow: this project's machines may reach ${HOST}. It applies to this project only, and to machines that start after you allow it.`);
    expect(within(card).getByTestId("host-allow").textContent).toBe("Allow");
    expect(within(card).getByTestId("host-refuse").textContent).toBe("Don't allow");
    expect(screen.getByTestId("host-asks").getAttribute("aria-label")).toBe("A blocked address needs your decision");
    expect(within(card).queryByTestId("host-ask-international")).toBeNull();
    f.close();
  });

  it("Allow sends ONE decision bound to the ask the journal offered (id, revision, digest), reads the journal and the run again, and says it was allowed", async () => {
    const f = mount({ run: runView([runRepo("web")]) });
    const before = { journals: 0, runs: 0 };
    fireEvent.click(await screen.findByTestId("host-allow"));
    await waitFor(() => expect(f.state.decides).toHaveLength(1));
    expect(f.state.decides[0]!.method).toBe("POST");
    expect(f.state.decides[0]!.path).toBe(`${BASE}/setup-agent/host-decide`);
    expect(f.state.decides[0]!.body).toEqual({ requestId: REQUEST_ID, host: HOST, outcome: "approve", seen: { revision: 1, artifactDigest: DIGEST } });
    expect((await screen.findByTestId("host-ask-state")).textContent).toBe("You allowed it.");
    expect(screen.queryByTestId("host-allow")).toBeNull();
    await waitFor(() => expect(f.state.journals).toBeGreaterThan(before.journals + 1));
    expect(f.state.runs).toBeGreaterThan(before.runs + 1);
    expect(f.state.decides).toHaveLength(1);
    expect(screen.getByTestId("host-asks").getAttribute("aria-label")).toBe("Addresses you decided");
    f.close();
  });

  it("Don't allow sends the other answer", async () => {
    const f = mount();
    fireEvent.click(await screen.findByTestId("host-refuse"));
    await waitFor(() => expect(f.state.decides).toHaveLength(1));
    expect((f.state.decides[0]!.body as { outcome: string }).outcome).toBe("reject");
    expect((await screen.findByTestId("host-ask-state")).textContent).toBe("You did not allow it.");
    f.close();
  });

  it("a person Code says may not decide sees who can, and no buttons (and no button is drawn when Code gave no binding)", async () => {
    const f = mount({ asks: [ask({ canDecide: false })] });
    expect((await screen.findByTestId("host-ask-state")).textContent).toBe("Waiting for a company owner or admin, or this project's administrator, to decide.");
    expect(screen.queryByTestId("host-allow")).toBeNull();
    expect(screen.queryByTestId("host-refuse")).toBeNull();
    f.close();
    const bare = mount({ asks: [ask({ approval: undefined })] });
    await screen.findByTestId("host-ask");
    expect(screen.queryByTestId("host-allow")).toBeNull();
    bare.close();
  });

  it("a project administrator (Code says canDecide) gets the buttons even though Cloud knows no company role for them", async () => {
    const f = mount({ canEdit: false, asks: [ask({ canDecide: true })] });
    expect(await screen.findByTestId("host-allow")).toBeTruthy();
    f.close();
  });

  it("an ask that moved (Code: CHANGE_STALE) says someone already decided it and reads the list again", async () => {
    const f = mount({ decide: (_request, state) => { state.asks[0]!["status"] = "approved"; delete state.asks[0]!["approval"]; return err(409, "CHANGE_STALE", "That address is not waiting for a decision any more. Open the project's setup again."); } });
    fireEvent.click(await screen.findByTestId("host-allow"));
    await waitFor(() => expect(f.state.journals).toBeGreaterThanOrEqual(2));
    expect((await screen.findByTestId("host-ask-problem")).textContent).toBe("Someone already decided this address. The list has been read again.");
    expect(f.state.decides).toHaveLength(1);
    f.close();
  });

  it("a refusal from Code is said in Cloud's words, and nothing is marked as decided", async () => {
    const f = mount({ decide: () => err(403, "FORBIDDEN", "An address for a setup run changes what the project's code can reach, so only a company owner or admin, or the project's administrator, can allow or refuse it.") });
    fireEvent.click(await screen.findByTestId("host-allow"));
    expect((await screen.findByTestId("host-ask-problem")).textContent).toContain("or the project's administrator");
    expect(screen.getByTestId("host-allow")).toBeTruthy();
    f.close();
  });

  it("an answer that never came is not sent again blind: it says so, and Check reads the journal", async () => {
    const f = mount({ decide: () => err(504, "RUNTIME_UNAVAILABLE", "The outcome is unknown.") });
    fireEvent.click(await screen.findByTestId("host-allow"));
    expect((await screen.findByTestId("host-ask-unknown")).textContent).toContain("doesn't know if your answer was saved");
    expect(screen.queryByTestId("host-allow")).toBeNull();
    const reads = f.state.journals;
    fireEvent.click(screen.getByTestId("host-check"));
    await waitFor(() => expect(f.state.journals).toBeGreaterThan(reads));
    await waitFor(() => expect(screen.queryByTestId("host-ask-unknown")).toBeNull());
    expect(f.state.decides).toHaveLength(1);
    f.close();
  });

  it("an international name carries the note that it may look like another name", async () => {
    const f = mount({ asks: [ask({ host: "xn--e1afmkfd.example.com" })] });
    expect((await screen.findByTestId("host-ask-international")).textContent).toBe("An international name: it may look like another name.");
    f.close();
  });

  it("after Allow, Try again re-runs ONLY the repository that asked for it", async () => {
    const f = mount({ run: runView([runRepo("web")]) });
    fireEvent.click(await screen.findByTestId("host-allow"));
    const again = await screen.findByTestId("host-ask-try-again-web");
    fireEvent.click(again);
    await waitFor(() => expect(f.state.starts).toHaveLength(1));
    expect(f.state.starts[0]!.body).toMatchObject({ continueOf: "t1", repos: ["web"], only: true });
    f.close();
  });

  it("the repository row does not repeat the plain 'not allowed yet' sentence for an address shown above; with no journal ask it stays", async () => {
    const f = mount({ run: runView([runRepo("web")]) });
    await screen.findByTestId("host-ask");
    expect(within(await screen.findByTestId("run-repo-web")).queryByTestId("run-ask")).toBeNull();
    f.close();
    const none = mount({ asks: [], run: runView([runRepo("web")]) });
    expect((await within(await screen.findByTestId("run-repo-web")).findByTestId("run-ask")).textContent).toContain("not allowed yet");
    expect(screen.queryByTestId("host-asks")).toBeNull();
    none.close();
  });

  it("a Code that does not serve the journal (or a person it refuses) draws nothing and breaks nothing", async () => {
    const f = mount({ journal: () => err(404, "NOT_FOUND", "project not found") });
    expect(await screen.findByTestId("environment-tab")).toBeTruthy();
    await waitFor(() => expect(f.state.journals).toBeGreaterThan(0));
    expect(screen.queryByTestId("host-asks")).toBeNull();
    f.close();
  });

  it("an ask already decided before this page opened is not drawn (history stays out of the way)", async () => {
    const f = mount({ asks: [ask({ status: "approved", approval: undefined, canDecide: undefined })] });
    expect(await screen.findByTestId("environment-tab")).toBeTruthy();
    await waitFor(() => expect(f.state.journals).toBeGreaterThan(0));
    expect(screen.queryByTestId("host-asks")).toBeNull();
    f.close();
  });
});
