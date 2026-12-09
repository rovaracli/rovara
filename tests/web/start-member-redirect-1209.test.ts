// @vitest-environment jsdom
// A person who is already in a company never sees "You're not in a company yet": the Start page, the old no-company address and Create a company send them to Home, using the
// same nav read the app shell uses. A person in no company, and a signed-out person, still get the pages as before.
import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { App } from "../../packages/ui/src/App.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture } from "./support/fixtures.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const NO_COMPANY: ApiResponse = { status: 403, body: { error: { code: "NO_COMPANY", message: "You're not in a company yet." } } };
const SIGNED_OUT: ApiResponse = { status: 401, body: { error: { code: "AUTH_REQUIRED", message: "Sign in." } } };

function open(path: string, nav: ApiResponse) {
 const f = fakeHost(async (request: ApiRequest) => request.path === "/v1/app/nav" ? nav : request.path === "/v1/app/me/sign-in-workspace" ? { status: 200, body: { name: "Sam Lee" } } : NO_COMPANY);
 const navigate = vi.fn<(to: string) => void>();
 f.host.currentPath = () => path;
 f.host.navigate = navigate;
 f.host.signInOffer = async () => ({ slack: true, github: true });
 const view = renderUi(h(App, { host: f.host, createRouter: routes => createMemoryRouter(routes, { initialEntries: [path] }) }));
 return { ...f, navigate, close: () => view.unmount() };
}
const navReads = (m: ReturnType<typeof open>) => m.request.mock.calls.filter(([request]) => request.path === "/v1/app/nav").length;

describe("a member on the company pages", () => {
 for (const path of ["/app/start", "/app/create-company", "/app/no-company", "/app/start?x=1"]) {
  it(`${path} goes to Home and never shows the no-company words`, async () => {
   const m = open(path, { status: 200, body: navFixture() });
   await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app"));
   expect(m.navigate).toHaveBeenCalledTimes(1);
   expect(screen.queryByTestId("start")).toBeNull();
   expect(screen.queryByTestId("create-company")).toBeNull();
   expect(document.body.textContent ?? "").not.toMatch(/not in a company yet/iu);
   m.close();
  });
 }
 it("uses the nav read the shell uses, once, with no new server call", async () => {
  const m = open("/app/start", { status: 200, body: navFixture() });
  await waitFor(() => expect(m.navigate).toHaveBeenCalledWith("/app"));
  expect(navReads(m)).toBe(1);
  expect(m.request.mock.calls.map(([request]) => request.path).filter(path => path !== "/v1/app/nav")).toEqual([]);
  m.close();
 });
});

describe("a person in no company, or signed out, on the company pages", () => {
 it("still sees Start, and is not moved anywhere", async () => {
  const m = open("/app/start", NO_COMPANY);
  expect(await screen.findByRole("heading", { name: "Welcome, Sam. Let's find your team." })).toBeTruthy();
  expect(screen.getByTestId("start")).toBeTruthy();
  expect(screen.getByTestId("start-create")).toBeTruthy();
  expect(m.navigate).not.toHaveBeenCalled();
  m.close();
 });
 it("still sees Create a company, and is not moved anywhere", async () => {
  const m = open("/app/create-company", NO_COMPANY);
  expect(await screen.findByTestId("create-company")).toBeTruthy();
  expect(m.navigate).not.toHaveBeenCalled();
  m.close();
 });
 it("the old /app/no-company address still opens Start", async () => {
  const m = open("/app/no-company", NO_COMPANY);
  expect(await screen.findByTestId("start")).toBeTruthy();
  m.close();
 });
 it("shows the page as before when the nav cannot be read (signed out, or Rovara unreachable), without waiting on a retry", async () => {
  for (const nav of [SIGNED_OUT, { status: 503, body: { error: { code: "UNAVAILABLE", message: "x" } } }]) {
   const m = open("/app/start", nav);
   expect(await screen.findByTestId("start")).toBeTruthy();
   expect(navReads(m)).toBe(1);
   expect(m.navigate).not.toHaveBeenCalledWith("/app");
   m.close();
  }
 });
});
