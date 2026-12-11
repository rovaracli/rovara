// @vitest-environment jsdom
// "Design review" on Admin, Settings (owner 2026-12-11): design review is allowed by default; a company owner or admin may forbid it. The card shows the default, changes it with one press against the revision read,
// says what happened in Cloud's fixed words (never the server's text), offers nothing when the stored setting does not read, and is not drawn for a plain member.
import { describe, expect, it } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { DESIGN_REVIEW_COMPANY_PATH, designReviewWords, readDesignReviewCompany } from "../../packages/ui/src/api/design-review-company.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

const me = "a".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const LEAK = "SENSITIVE-SERVER-DETAIL";
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const state = (allowed: boolean, revision = 0, extra: Record<string, unknown> = {}): ApiResponse => ({ status: 200, body: { revision, allowed, lock: {}, unreadable: false, canChange: true, ...extra } });

function mount(role: "owner" | "admin" | "member", respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse>) {
  const nav = AppNavSchema.parse({ me: { developerId: me, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
  const identity = AppMeResponseSchema.parse({ developer: { id: me, name: "Priya", orgRole: role }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
  const f = fakeHost(async (r) => (r.path === "/v1/app/nav" ? { status: 200, body: nav } : r.path === "/v1/app/me" ? { status: 200, body: identity } : r.path === "/v1/app/org/settings" ? err(404, "NOT_FOUND", "route not found") : respond(r)));
  const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/admin/settings"] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
  return { ...f, ...ui, close: () => { ui.unmount(); router.dispose(); query.clear(); } };
}
const sent = (f: ReturnType<typeof mount>, method: string) => f.request.mock.calls.map(([request]) => request).filter((request) => request.method === method && request.path === DESIGN_REVIEW_COMPANY_PATH);
const card = async () => screen.findByTestId("design-review-company");

describe("the reader", () => {
  it("accepts exactly the shape Cloud sends and says whether a company rule holds the lock", () => {
    expect(readDesignReviewCompany({ revision: 0, allowed: true, lock: {}, unreadable: false, canChange: true })).toEqual({ allowed: true, revision: 0, unreadable: false, locked: false });
    expect(readDesignReviewCompany({ revision: 2, allowed: false, lock: { allowSkip: false }, unreadable: false })).toMatchObject({ allowed: false, locked: true });
    for (const bad of [{ revision: -1, allowed: true, lock: {}, unreadable: false }, { revision: 0, allowed: "yes", lock: {}, unreadable: false }, { revision: 0, allowed: true, unreadable: false }, { revision: 0, allowed: true, lock: [], unreadable: false }, null, "x"]) expect(() => readDesignReviewCompany(bad)).toThrow();
  });
  it("says each refusal in Cloud's own sentence, never the server's", () => {
    expect(designReviewWords(new ApiError(409, "CHANGE_STALE", LEAK))).toBe("This changed since you opened it. Reload it and try again.");
    expect(designReviewWords(new ApiError(403, "FORBIDDEN", LEAK))).toBe("Only a company owner or admin can see or change whether design review is allowed.");
    expect(designReviewWords(new ApiError(500, "RUNTIME_UNAVAILABLE", LEAK))).not.toContain(LEAK);
    expect(designReviewWords(new Error(LEAK))).not.toContain(LEAK);
  });
});

describe("Design review, on Company settings", () => {
  it("shows the default (allowed, not chosen yet) and no request but the one read; the page has no accessibility violations", async () => {
    const f = mount("admin", () => state(true));
    const box = await card();
    expect((await within(box).findByTestId("design-review-now")).textContent).toBe("Allowed");
    expect(within(box).getByText("Not chosen yet, so this is what the company starts with.")).toBeTruthy();
    expect(within(box).getByTestId("design-review-words").textContent).toBe("Each project's maintainers choose how much of it runs for their project.");
    expect(sent(f, "GET")).toHaveLength(1);
    expect(sent(f, "POST")).toHaveLength(0);
    await expectNoAxeViolations(document.body);
    f.close();
  });

  it("one press forbids it, sending exactly the action, the revision read and the choice; the card then shows it and offers to allow it again", async () => {
    let allowed = true, revision = 0;
    const f = mount("owner", (r) => { if (r.method === "POST") { allowed = (r.body as { allowed: boolean }).allowed; revision += 1; return state(allowed, revision, { status: "applied" }); } return state(allowed, revision); });
    const box = await card();
    await within(box).findByTestId("design-review-now");
    fireEvent.click(within(box).getByRole("button", { name: "Do not allow design review" }));
    expect((await within(box).findByTestId("design-review-said")).textContent).toBe("Saved. Design review is not allowed.");
    expect(sent(f, "POST").map((r) => r.body)).toEqual([{ action: "allow", expectedRevision: 0, allowed: false }]);
    expect(within(box).getByTestId("design-review-now").textContent).toBe("Not allowed");
    expect(within(box).getByTestId("design-review-words").textContent).toBe("Tasks skip design review in every project until it is allowed again.");
    fireEvent.click(within(box).getByRole("button", { name: "Allow design review" }));
    await waitFor(() => expect(within(box).getByTestId("design-review-now").textContent).toBe("Allowed"));
    expect(sent(f, "POST").map((r) => r.body)).toEqual([{ action: "allow", expectedRevision: 0, allowed: false }, { action: "allow", expectedRevision: 1, allowed: true }]);
    f.close();
  });

  it("a stale change says Cloud's fixed sentence, never the server's text, and the card reads the setting again", async () => {
    const f = mount("admin", (r) => (r.method === "POST" ? err(409, "CHANGE_STALE", LEAK) : state(true, 1)));
    const box = await card();
    await within(box).findByTestId("design-review-now");
    fireEvent.click(within(box).getByRole("button", { name: "Do not allow design review" }));
    const problem = await within(box).findByTestId("design-review-error");
    expect(problem.textContent).toBe("This changed since you opened it. Reload it and try again.");
    expect(problem.textContent).not.toContain(LEAK);
    await waitFor(() => expect(sent(f, "GET").length).toBeGreaterThan(1));
    f.close();
  });

  it("a stored setting that does not read offers nothing to change; a rule that locks it is said; an unreadable answer says so with Try again", async () => {
    const unreadable = mount("admin", () => state(true, 4, { unreadable: true, lock: { allowSkip: false } }));
    const box = await card();
    expect((await within(box).findByTestId("design-review-stored-unreadable")).textContent).toBe("The saved setting couldn't be read, so it can't be changed from here.");
    expect(within(box).getByTestId("design-review-locked")).toBeTruthy();
    expect(within(box).queryByRole("button", { name: /design review/u })).toBeNull();
    unreadable.close();
    const failed = mount("admin", () => err(503, "RUNTIME_UNAVAILABLE", LEAK));
    const line = await within(await card()).findByTestId("design-review-unreadable");
    expect(line.textContent).not.toContain(LEAK);
    expect(within(await card()).getByRole("button", { name: "Try again" })).toBeTruthy();
    failed.close();
    const absent = mount("owner", () => err(501, "NOT_ON_CODE_YET", "x"));
    expect((await within(await card()).findByTestId("design-review-absent")).textContent).toBe("Design review settings aren't available on this Rovara yet.");
    absent.close();
  });

  it("is not drawn for a plain member, and Code is never asked", async () => {
    const f = mount("member", () => state(true));
    await screen.findByRole("heading", { name: "What Rovara may do" }).catch(() => undefined);
    await waitFor(() => expect(f.request.mock.calls.length).toBeGreaterThan(0));
    expect(screen.queryByTestId("design-review-company")).toBeNull();
    expect(sent(f, "GET")).toHaveLength(0);
    f.close();
  });
});
