// @vitest-environment jsdom
// "What Rovara may do" on Admin, Settings (owner 2026-12-03): the company's maximum autonomy. It shows the level now with the three levels in plain words (Code's real levels, nothing invented), lets a company owner or
// admin change it with one Save that sends exactly a request id, the revision read and the level, shows a person who may not change it the level read-only, and says what happened in Cloud's fixed words (never the server's text).
import { describe, expect, it } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { AGENT_GUARDRAILS_PATH, MAY_DO_LEVELS, readMayDo } from "../../packages/ui/src/api/agent-guardrails.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

const me = "a".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const LEAK = "SENSITIVE-SERVER-DETAIL";
const RID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const view = (maxAutonomy: string, revision = 0, canChange = true): ApiResponse => ({ status: 200, body: { maxAutonomy, revision, canChange } });

function mount(role: "owner" | "admin", respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse>) {
  const nav = AppNavSchema.parse({ me: { developerId: me, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
  const identity = AppMeResponseSchema.parse({ developer: { id: me, name: "Priya", orgRole: role }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
  const f = fakeHost(async (r) => (r.path === "/v1/app/nav" ? { status: 200, body: nav } : r.path === "/v1/app/me" ? { status: 200, body: identity } : r.path === "/v1/app/org/settings" ? err(404, "NOT_FOUND", "route not found") : r.path === AGENT_GUARDRAILS_PATH ? respond(r) : err(404, "NOT_FOUND", "route not found")));
  const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/admin/settings"] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
  return { ...f, ...ui, close: () => { ui.unmount(); router.dispose(); query.clear(); } };
}
const sent = (f: ReturnType<typeof mount>, method: string) => f.request.mock.calls.map(([request]) => request).filter((request) => request.method === method && request.path === AGENT_GUARDRAILS_PATH);
const card = async () => screen.findByTestId("what-rovara-may-do");

describe("the levels", () => {
  it("are Code's three, weakest first, each with plain words", () => {
    expect(MAY_DO_LEVELS.map((level) => level.value)).toEqual(["suggest", "prepare", "run"]);
    expect(MAY_DO_LEVELS.map((level) => level.label)).toEqual(["Suggest only", "Prepare", "Run"]);
    for (const level of MAY_DO_LEVELS) expect(`${level.words} ${level.more}`).not.toMatch(/—|–/u);
    // Run is stored but does nothing more than Prepare today: its first words say so plainly.
    expect(MAY_DO_LEVELS.find((level) => level.value === "run")?.words).toMatch(/^For now, the same as Prepare/u);
    // Suggest only holds back a pull request only where the repository has no checks (merge tracking marks a draft ready on passing checks at every level): the words must not say a person always marks it ready.
    const suggest = MAY_DO_LEVELS.find((level) => level.value === "suggest")!.words;
    expect(suggest).toMatch(/once their checks pass/u);
    expect(suggest).toMatch(/no checks of its own, a person marks/u);
    expect(suggest).not.toMatch(/opens draft pull requests and a person marks them ready/u);
  });
  it("the reader accepts exactly the shape Cloud sends", () => {
    expect(readMayDo({ maxAutonomy: "run", revision: 2, canChange: false })).toEqual({ maxAutonomy: "run", revision: 2, canChange: false });
    for (const bad of [{ maxAutonomy: "root", revision: 0, canChange: true }, { maxAutonomy: "run", revision: -1, canChange: true }, { maxAutonomy: "run", revision: 0 }, null, "x"]) expect(() => readMayDo(bad)).toThrow();
  });
});

describe("What Rovara may do, on Company settings", () => {
  it("an admin sees the level now, the three levels in plain words, and no request but the one read; the page has no accessibility violations", async () => {
    const f = mount("admin", () => view("prepare"));
    const box = await card();
    expect(screen.getByRole("heading", { name: "What Rovara may do" })).toBeTruthy();
    expect((await within(box).findByTestId("may-do-now")).textContent).toBe("Prepare");
    expect(within(box).getByText("Not chosen yet, so this is what Rovara starts with.")).toBeTruthy();
    expect(within(box).getByText("Rovara opens pull requests as drafts and marks them ready once their checks pass. Where a repository has no checks of its own, a person marks the pull request ready.")).toBeTruthy();
    expect(within(box).getByText("Rovara marks its pull request ready for review when its checks pass.")).toBeTruthy();
    for (const level of ["suggest", "prepare", "run"]) expect(within(box).getByTestId(`may-do-${level}`)).toBeTruthy();
    expect(within(box).getByRole("radio", { name: /Prepare/u }).getAttribute("aria-checked")).toBe("true");
    expect(sent(f, "GET")).toHaveLength(1);
    expect(sent(f, "PUT")).toHaveLength(0);
    expect(within(box).getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
    await expectNoAxeViolations(document.body);
    f.close();
  });

  it("Save sends exactly the request id, the revision read and the level; the card then shows the new level and says it was saved", async () => {
    let level = "prepare", revision = 0;
    const f = mount("owner", (r) => {
      if (r.method === "PUT") { const body = r.body as { maxAutonomy: string }; level = body.maxAutonomy; revision += 1; }
      return view(level, revision);
    });
    const box = await card();
    await within(box).findByTestId("may-do-now");
    fireEvent.click(within(box).getByRole("radio", { name: /Suggest only/u }));
    fireEvent.click(within(box).getByRole("button", { name: "Save" }));
    expect((await within(box).findByTestId("may-do-said")).textContent).toBe("Saved. Rovara follows this from now on.");
    const put = sent(f, "PUT");
    expect(put).toHaveLength(1);
    expect(Object.keys(put[0]!.body as object).sort()).toEqual(["expectedRevision", "maxAutonomy", "requestId"]);
    expect(put[0]!.body).toMatchObject({ expectedRevision: 0, maxAutonomy: "suggest" });
    expect((put[0]!.body as { requestId: string }).requestId).toMatch(RID);
    expect(within(box).getByTestId("may-do-now").textContent).toBe("Suggest only");
    f.close();
  });

  it("a stale save shows Cloud's fixed sentence, never the server's text, and the card reads the setting again", async () => {
    const f = mount("admin", (r) => (r.method === "PUT" ? err(409, "CHANGE_STALE", LEAK) : view("prepare", 1)));
    const box = await card();
    await within(box).findByTestId("may-do-now");
    fireEvent.click(within(box).getByRole("radio", { name: /Run/u }));
    fireEvent.click(within(box).getByRole("button", { name: "Save" }));
    const problem = await within(box).findByTestId("may-do-error");
    expect(problem.textContent).not.toContain(LEAK);
    expect(problem.textContent).toBe("This changed since you opened it. Reload it and try again.");
    await waitFor(() => expect(sent(f, "GET").length).toBeGreaterThan(1));
    f.close();
  });

  it("a person who may not change it sees the level read-only: no Save, no radio that can be chosen, and no write is ever sent", async () => {
    const f = mount("admin", () => view("suggest", 3, false));
    const box = await card();
    expect((await within(box).findByTestId("may-do-now")).textContent).toBe("Suggest only");
    expect(within(box).getByTestId("may-do-readonly").textContent).toBe("Only a company owner or admin can change this.");
    expect(within(box).queryByRole("button", { name: "Save" })).toBeNull();
    fireEvent.click(within(box).getByRole("radio", { name: /Run/u }));
    expect(sent(f, "PUT")).toHaveLength(0);
    f.close();
  });

  it("a setting that can't be read says so and that Rovara asks first; a Code that doesn't serve it says so calmly", async () => {
    const unreadable = mount("admin", () => err(503, "RUNTIME_UNAVAILABLE", LEAK));
    const box = await card();
    const line = await within(box).findByTestId("may-do-unreadable");
    expect(line.textContent).toContain("Rovara asks before it acts on its own");
    expect(line.textContent).not.toContain(LEAK);
    unreadable.close();
    const absent = mount("admin", () => err(501, "NOT_ON_CODE_YET", "What Rovara may do isn't available on this Rovara yet."));
    expect((await within(await card()).findByTestId("may-do-absent")).textContent).toBe("What Rovara may do isn't available on this Rovara yet.");
    absent.close();
  });
});
