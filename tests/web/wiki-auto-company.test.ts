// @vitest-environment jsdom
// Batch WIKI-AUTO-SWITCH (owner 2026-12-13): "Build the wiki automatically for new projects" on Company settings (owners and admins). One switch for the company's default; a project connected from now on takes it unless the
// person connecting it says otherwise, and projects that already exist keep their own choice. The page sends exactly the id and the choice; Code's words are shown as plain text.
import { beforeEach, describe, expect, it } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

const me = "a".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const SAID = "Words from the server, shown as sent.";
const PATH = "/v1/app/company/wiki-auto";
const RID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const view = (on: boolean, canManage = true) => ({ status: 200, body: { on, canManage, question: "Build the wiki automatically?", estimateLine: "Cost not measured yet: no finished build to measure from. Capped at $25." } });
beforeEach(() => undefined);

function mount(role: "owner" | "admin" | "member", respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse>) {
  const nav = AppNavSchema.parse({ me: { developerId: me, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
  const identity = AppMeResponseSchema.parse({ developer: { id: me, name: "Priya", orgRole: role }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
  const f = fakeHost(async (r) => (r.path === "/v1/app/nav" ? { status: 200, body: nav } : r.path === "/v1/app/me" ? { status: 200, body: identity } : r.path === "/v1/app/org/settings" ? err(404, "NOT_FOUND", "route not found") : respond(r)));
  const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/admin/settings"] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
  return { ...f, ...ui, queryClient: query, close: () => { ui.unmount(); router.dispose(); query.clear(); } };
}
const calls = (f: ReturnType<typeof mount>, method: string) => f.request.mock.calls.map(([request]) => request).filter((request) => request.method === method && request.path === PATH);
const section = async () => screen.findByTestId("company-wiki-auto");

describe("Wiki for new projects, on Company settings", () => {
  it("an owner sees the switch (ON when never saved), the sentence that existing projects keep their choice, and Code's estimate line", async () => {
    const f = mount("owner", () => view(true));
    const box = await section();
    const control = await within(box).findByRole("switch", { name: "Build the wiki automatically for new projects" });
    expect(control.getAttribute("aria-checked")).toBe("true");
    expect(within(box).getByTestId("company-wiki-auto-state").textContent).toContain("Projects that already exist keep their own choice.");
    expect(within(box).getByTestId("company-wiki-auto-estimate").textContent).toContain("Capped at $25.");
    expect(screen.getByRole("heading", { name: "Wiki for new projects" })).toBeTruthy();
    await expectNoAxeViolations(document.body);
    f.close();
  });

  it("turning it off sends exactly the id and on:false, once per change, and the switch then reads off; a refusal keeps the state and shows the server's words; the same id is repeated on a retry", async () => {
    let on = true, refuse = true;
    const f = mount("admin", (r) => {
      if (r.method === "PUT") {
        if (refuse) { refuse = false; return err(403, "FORBIDDEN", SAID); }
        on = (r.body as { on: boolean }).on;
        return view(on);
      }
      return view(on);
    });
    const control = await screen.findByRole("switch", { name: "Build the wiki automatically for new projects" });
    fireEvent.click(control);
    expect((await screen.findByTestId("company-wiki-auto-error")).textContent).toBe(SAID);
    expect(control.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(control);
    await waitFor(() => expect(screen.getByRole("switch", { name: "Build the wiki automatically for new projects" }).getAttribute("aria-checked")).toBe("false"));
    const sent = calls(f, "PUT");
    expect(sent).toHaveLength(2);
    const body = sent[1]!.body as { requestId: string; on: boolean };
    expect(Object.keys(body).sort()).toEqual(["on", "requestId"]);
    expect(body.on).toBe(false);
    expect(body.requestId).toMatch(RID);
    expect((sent[0]!.body as { requestId: string }).requestId).toBe(body.requestId);
    f.close();
  });

  it("a person who may not change it sees it disabled; a Code without it says so; an unreadable answer is the fixed sentence", async () => {
    const reader = mount("owner", () => view(false, false));
    expect((await screen.findByRole<HTMLButtonElement>("switch", { name: "Build the wiki automatically for new projects" })).disabled).toBe(true);
    reader.close();
    const old = mount("owner", () => err(501, "NOT_ON_CODE_YET", "x"));
    expect((await screen.findByTestId("company-wiki-auto-absent")).textContent).toBe("This setting isn't available on this Rovara yet.");
    old.close();
    const broken = mount("owner", () => ({ status: 200, body: { on: "yes" } }));
    expect((await screen.findByTestId("company-wiki-auto-absent")).textContent).toBe("The automatic wiki setting could not be read just now. Try again.");
    broken.close();
  });
});
