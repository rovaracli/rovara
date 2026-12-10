// @vitest-environment jsdom
// TE-H1: the "Browser evidence" row of Settings > Also set up. A company owner or admin loads, saves and removes the project's recipe (start command, port, ready page, pages with their file patterns); a project of several
// repositories asks which one the app lives in, a project of one never asks and sends that one; anyone else is told in plain words and nothing is asked. Code's own sentence for a refusal is shown as it came.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { AlsoSetUp } from "../../packages/ui/src/screens/project/AlsoSetUp.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const PATH = "/v1/app/projects/payments/browser-evidence";
const saved = { startCommand: "npm run dev", port: 3000, readyPath: "/", repository: "web", mask: [".secret"], routes: [{ path: "/pricing", files: ["src/pricing/**"] }] };
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const one = [{ name: "web", fullName: "acme/web" }], two = [{ name: "web", fullName: "acme/web" }, { name: "api", fullName: "acme/api" }];

function mount(options: { companyAdmin?: boolean; repositories?: ReadonlyArray<{ name?: string; fullName: string }>; start?: { version: number; recipe?: unknown }; save?: (request: ApiRequest) => ApiResponse } = {}) {
  let held = options.start ?? { version: 0 };
  const f = fakeHost(async (request) => {
    const path = request.path.split("?")[0]!;
    if (path === `${PATH}`) {
      if (request.method === "GET" || request.method === undefined) return { status: 200, body: held };
      if (options.save !== undefined && request.method === "PUT") { const out = options.save(request); if (out.status === 200) held = out.body as typeof held; return out; }
      const body = request.body as { expectedVersion: number; recipe?: unknown };
      held = request.method === "DELETE" ? { version: 0 } : { version: body.expectedVersion + 1, recipe: body.recipe };
      return { status: 200, body: held };
    }
    if (path === "/v1/app/projects/payments/ci-eval-check" || path.endsWith("/wiki/build") || path.includes("/wiki")) return err(501, "NOT_ON_CODE_YET", "Not available yet.");
    return err(404, "NOT_FOUND", "Not found.");
  });
  const query = createQueryClient();
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineAppearance, { children: h(AlsoSetUp, { project: "payments", companyAdmin: options.companyAdmin ?? true, repositories: options.repositories ?? one }) }) }) }), { theme: "light" });
  const calls = () => f.request.mock.calls.map(([r]) => r).filter((r) => r.path.split("?")[0] === PATH);
  return { ...f, ...ui, query, calls, close() { ui.unmount(); query.clear(); } };
}
const open = async () => { fireEvent.click(await screen.findByTestId("also-browser-evidence-open")); return within(await screen.findByTestId("browser-evidence-form")); };
const type = (element: HTMLElement, value: string) => { fireEvent.change(element, { target: { value } }); };

describe("Settings: Browser evidence", () => {
  it("says it is off when nothing is saved, and on with the page count when a recipe is", async () => {
    const off = mount();
    await waitFor(() => expect(screen.getByTestId("also-browser-evidence-line").textContent).toBe("Off. Rovara takes no before and after pictures of your pages."));
    off.close();
    const on = mount({ start: { version: 2, recipe: saved } });
    await waitFor(() => expect(screen.getByTestId("also-browser-evidence-line").textContent).toBe("On. Rovara opens 1 page before and after a change."));
    on.close();
  });

  it("loads the saved recipe into the form", async () => {
    const f = mount({ start: { version: 2, recipe: saved } });
    const form = await open();
    expect(form.getByLabelText<HTMLInputElement>("Start command").value).toBe("npm run dev");
    expect(form.getByLabelText<HTMLInputElement>("Port").value).toBe("3000");
    expect(form.getByLabelText<HTMLInputElement>("Page path 1").value).toBe("/pricing");
    expect(form.getByLabelText<HTMLTextAreaElement>("Files 1").value).toBe("src/pricing/**");
    f.close();
  });

  it("saves a new recipe with the repository the project has, never asking for it when there is one", async () => {
    const f = mount();
    const form = await open();
    expect(screen.queryByTestId("browser-evidence-repository")).toBeNull();
    type(form.getByLabelText("Start command"), " npm run dev ");
    type(form.getByLabelText("Page path 1"), "/pricing");
    type(form.getByLabelText("Files 1"), "src/pricing/**\n\n components/Price.tsx ");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    await waitFor(() => expect(screen.getByTestId("browser-evidence-done").textContent).toBe("Saved."));
    const put = f.calls().find((r) => r.method === "PUT")!;
    expect(put.body).toMatchObject({ expectedVersion: 0, recipe: { startCommand: "npm run dev", port: 3000, repository: "web", routes: [{ path: "/pricing", files: ["src/pricing/**", "components/Price.tsx"] }] } });
    expect(typeof (put.body as { requestId: string }).requestId).toBe("string");
    expect(screen.getByTestId("also-browser-evidence-line").textContent).toContain("On.");
    f.close();
  });

  it("asks which repository when the project has several, refuses to save without one, and sends the one chosen", async () => {
    const f = mount({ repositories: two });
    const form = await open();
    const picker = form.getByTestId<HTMLSelectElement>("browser-evidence-repository");
    expect([...picker.options].map((option) => option.value)).toEqual(["", "web", "api"]);
    type(form.getByLabelText("Start command"), "npm start");
    type(form.getByLabelText("Page path 1"), "/");
    type(form.getByLabelText("Files 1"), "app/**");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    expect((await screen.findByTestId("browser-evidence-problem")).textContent).toBe("Choose the repository the app lives in.");
    expect(f.calls().filter((r) => r.method === "PUT")).toEqual([]);
    type(picker, "api");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    await waitFor(() => expect(f.calls().some((r) => r.method === "PUT")).toBe(true));
    expect((f.calls().find((r) => r.method === "PUT")!.body as { recipe: { repository: string } }).recipe.repository).toBe("api");
    f.close();
  });

  it("keeps the saved repository selected and the members the form does not edit when saving again", async () => {
    const f = mount({ repositories: two, start: { version: 3, recipe: saved } });
    const form = await open();
    expect(form.getByTestId<HTMLSelectElement>("browser-evidence-repository").value).toBe("web");
    type(form.getByLabelText("Start command"), "npm run start");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    await waitFor(() => expect(f.calls().some((r) => r.method === "PUT")).toBe(true));
    expect(f.calls().find((r) => r.method === "PUT")!.body).toMatchObject({ expectedVersion: 3, recipe: { startCommand: "npm run start", repository: "web", mask: [".secret"] } });
    f.close();
  });

  it("checks the form before asking, in plain sentences", async () => {
    const f = mount();
    const form = await open();
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    expect((await screen.findByTestId("browser-evidence-problem")).textContent).toBe("Say how the app starts.");
    type(form.getByLabelText("Start command"), "npm run dev");
    type(form.getByLabelText("Port"), "80");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    await waitFor(() => expect(screen.getByTestId("browser-evidence-problem").textContent).toBe("The port is a number from 1024 to 65535."));
    type(form.getByLabelText("Port"), "3000");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    await waitFor(() => expect(screen.getByTestId("browser-evidence-problem").textContent).toBe("Add at least one page."));
    type(form.getByLabelText("Page path 1"), "pricing");
    type(form.getByLabelText("Files 1"), "src/**");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    await waitFor(() => expect(screen.getByTestId("browser-evidence-problem").textContent).toBe("Each page path starts with /."));
    expect(f.calls().filter((r) => r.method === "PUT")).toEqual([]);
    f.close();
  });

  it("adds and removes pages", async () => {
    const f = mount({ start: { version: 1, recipe: saved } });
    const form = await open();
    fireEvent.click(form.getByRole("button", { name: "Add a page" }));
    expect(form.getAllByTestId("browser-evidence-page")).toHaveLength(2);
    fireEvent.click(form.getAllByRole("button", { name: "Remove this page" })[1]!);
    expect(form.getAllByTestId("browser-evidence-page")).toHaveLength(1);
    f.close();
  });

  it("shows Code's own sentence when it refuses the recipe", async () => {
    const f = mount({ save: () => err(400, "CONFIG_INVALID", "That recipe is not valid. Check the start command, the port, the pages and the sign-in form.") });
    const form = await open();
    type(form.getByLabelText("Start command"), "npm run dev");
    type(form.getByLabelText("Page path 1"), "/");
    type(form.getByLabelText("Files 1"), "app/**");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    expect((await screen.findByTestId("browser-evidence-problem")).textContent).toMatch(/^That recipe is not valid/u);
    f.close();
  });

  it("repeats a request id for the same save after a failure, and makes a new one once the form is edited", async () => {
    let attempts = 0;
    const f = mount({ save: () => { attempts += 1; return attempts < 3 ? err(503, "RUNTIME_UNAVAILABLE", "Try again in a moment.") : { status: 200, body: { version: 1, recipe: saved } }; } });
    const form = await open();
    type(form.getByLabelText("Start command"), "npm run dev");
    type(form.getByLabelText("Page path 1"), "/");
    type(form.getByLabelText("Files 1"), "app/**");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    await waitFor(() => expect(screen.getByTestId("browser-evidence-problem").textContent).toBe("Try again in a moment."));
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    await waitFor(() => expect(f.calls().filter((r) => r.method === "PUT")).toHaveLength(2));
    const [first, second] = f.calls().filter((r) => r.method === "PUT").map((r) => (r.body as { requestId: string }).requestId);
    expect(second).toBe(first);
    await waitFor(() => expect(screen.getByTestId("browser-evidence-problem")).toBeTruthy());
    type(form.getByLabelText("Port"), "3001");
    fireEvent.click(form.getByTestId("browser-evidence-save"));
    await waitFor(() => expect(f.calls().filter((r) => r.method === "PUT")).toHaveLength(3));
    expect((f.calls().filter((r) => r.method === "PUT")[2]!.body as { requestId: string }).requestId).not.toBe(first);
    f.close();
  });

  it("removes the saved recipe with the version it opened, and says it is off", async () => {
    const f = mount({ start: { version: 4, recipe: saved } });
    const form = await open();
    fireEvent.click(form.getByTestId("browser-evidence-remove"));
    await waitFor(() => expect(screen.getByTestId("browser-evidence-done").textContent).toBe("Removed. Browser evidence is off."));
    expect(f.calls().find((r) => r.method === "DELETE")!.body).toMatchObject({ expectedVersion: 4 });
    expect(screen.getByTestId("also-browser-evidence-line").textContent).toContain("Off.");
    f.close();
  });

  it("tells a person who is not a company owner or admin so, and asks Code nothing", async () => {
    const f = mount({ companyAdmin: false });
    expect(await screen.findByTestId("also-browser-evidence-line")).toBeTruthy();
    expect(screen.getByTestId("also-browser-evidence-line").textContent).toBe("Only a company owner or admin can set up browser evidence.");
    expect(screen.queryByTestId("also-browser-evidence-open")).toBeNull();
    expect(f.calls()).toEqual([]);
    f.close();
  });

  it("is absent while Code does not serve it", async () => {
    const f = mount();
    f.close();
    const absent = fakeHost(async (request) => request.path.includes("browser-evidence") ? err(501, "NOT_ON_CODE_YET", "Not available yet.") : err(501, "NOT_ON_CODE_YET", "Not available yet."));
    const query = createQueryClient();
    const ui = renderUi(h(AppHostProvider, { host: absent.host, children: h(QueryClientProvider, { client: query, children: h(MantineAppearance, { children: h(AlsoSetUp, { project: "payments", companyAdmin: true, repositories: one }) }) }) }), { theme: "light" });
    await waitFor(() => expect(absent.request).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId("also-browser-evidence")).toBeNull());
    ui.unmount(); query.clear();
  });
});
