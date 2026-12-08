// @vitest-environment jsdom
// Beta 2026-12-08: a throttled read (429 TOO_MANY_REQUESTS, "Rovara is busy for a moment. Try again shortly.") was shown as the screen's own failure
// ("couldn't load the people in your company ... send the reference to Rovara support"). Every ReadState now says it is busy, offers "Load again", and gives no support reference.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { isBusyThrottle } from "../../packages/ui/src/api/served-read.js";
import { BUSY_READ_WORDS } from "../../packages/ui/src/design/BusyRead.js";
import { ReadState as WikiReadState } from "../../packages/ui/src/screens/wiki-skills-read/ReadState.js";
import { ReadState as MoneyReadState } from "../../packages/ui/src/screens/company-money-ai-read/ReadState.js";
import { ReadState as AccountReadState } from "../../packages/ui/src/screens/account-setup-read/ReadState.js";
import { ReadState as RulesReadState } from "../../packages/ui/src/screens/rules-lessons-read/ReadState.js";
import { mount } from "./read-only/company-admin-read/mount.js";
import { reply } from "./read-only/company-admin-read/fixtures.js";

afterEach(cleanup);
const BUSY = new ApiError(429, "TOO_MANY_REQUESTS", BUSY_READ_WORDS);
const BROKEN = new ApiError(503, "RUNTIME_UNAVAILABLE", "Read refused");
const read = (error: unknown) => ({ data: undefined, dataUpdatedAt: 0, isPending: false, isFetching: false, isError: true, isFetchedAfterMount: true, isPaused: false, failureCount: 1, error, failureReason: error, status: "error", refetch: () => undefined });
const render = (node: ReturnType<typeof h>) => renderToStaticMarkup(h(QueryClientProvider, { client: new QueryClient() }, node));
const none = () => null;

describe("isBusyThrottle", () => {
 it("is the 429 / TOO_MANY_REQUESTS answer and nothing else", () => {
  expect(isBusyThrottle(BUSY)).toBe(true);
  expect(isBusyThrottle(new ApiError(429, "REQUEST_FAILED", "x"))).toBe(true);
  expect(isBusyThrottle(new ApiError(200, "TOO_MANY_REQUESTS", "x"))).toBe(true);
  for (const other of [BROKEN, new ApiError(403, "FORBIDDEN", "x"), new Error("x"), undefined, null]) expect(isBusyThrottle(other)).toBe(false);
  // An access signal is never read as busy, whatever code rides on it: it must still wipe.
  for (const status of [401, 403, 404]) expect(isBusyThrottle(new ApiError(status, "TOO_MANY_REQUESTS", "x"))).toBe(false);
  expect(isBusyThrottle(new ApiError(429, "ACCESS_ENDED", "x"))).toBe(false);
 });
});

describe("the admin Overview (company-admin-read)", () => {
 it("says Rovara is busy, offers Load again, and gives no failure text or support reference for a 429", async () => {
  await mount("/app/admin", r => r.path === "/v1/app/org/members" ? { status: 429, body: { error: { code: "TOO_MANY_REQUESTS", message: BUSY_READ_WORDS } } } : reply(r));
  const busy = await screen.findByTestId("read-busy");
  expect(busy.textContent).toContain(BUSY_READ_WORDS);
  expect(busy.querySelector("button")?.textContent).toBe("Load again");
  expect(document.body.textContent).not.toContain("couldn't load the people");
  expect(document.body.textContent).not.toContain("send the reference");
  expect(document.body.textContent).not.toMatch(/Ref [A-Z-]+READ-FAILED/);
 });
 it("still shows its own failure text for a real error", async () => {
  await mount("/app/admin", r => r.path === "/v1/app/org/members" ? { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Read refused" } } } : reply(r));
  await screen.findByText("Rovara couldn't read this page");
  expect(document.body.textContent).toContain("Rovara couldn't load the people in your company");
  expect(screen.queryByTestId("read-busy")).toBeNull();
 });
});

describe("every other ReadState", () => {
 const wiki = (error: unknown) => render(h(WikiReadState, { read: read(error), children: "facts" }));
 const money = (error: unknown) => render(h(MoneyReadState, { read: read(error) as never, label: "Spending", children: none }));
 const account = (error: unknown, variant: "page" | "section") => render(h(AccountReadState, { query: read(error) as never, label: "Connections", variant, children: none }));
 const rules = (error: unknown) => render(h(RulesReadState, { read: read(error), children: none }));
 const cases: Array<[string, (error: unknown) => string]> = [["wiki-skills-read", wiki], ["company-money-ai-read", money], ["account-setup-read page", e => account(e, "page")], ["account-setup-read section", e => account(e, "section")], ["rules-lessons-read", rules]];
 it.each(cases)("%s: a 429 is busy words and Load again, with no reference line", (_name, draw) => {
  const html = draw(BUSY);
  expect(html).toContain(BUSY_READ_WORDS);
  expect(html).toContain("Load again");
  expect(html).not.toMatch(/Ref\b|reference|couldn(?:&#x27;|')t/i);
 });
 it.each(cases)("%s: a real error keeps the screen's own failure", (_name, draw) => {
  const html = draw(BROKEN);
  expect(html).not.toContain(BUSY_READ_WORDS);
  expect(html.length).toBeGreaterThan(0);
 });
});
