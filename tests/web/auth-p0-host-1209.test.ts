// Auth phase 0 (design 2026-12-09, items 2, 4, 10, 12): the browser host's sign-out that asks for a next step, the page's environment, and the one-time "sign in with GitHub next".
import { describe, expect, it, vi } from "vitest";
import { createBrowserHost, END_SESSION_PATH, SIGN_IN_NEXT_KEY, SIGNED_IN_BEFORE_KEY, type BrowserWindow } from "../../packages/web/src/browser-host.js";

const CSRF = "c".repeat(43);
function browser(metas: Record<string, string> = {}, signOutStatus = 204) {
 const local = new Map<string, string>(), session = new Map<string, string>(), assign = vi.fn();
 const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
  const path = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (path === "/v1/web/me") return new Response(JSON.stringify({ developer: { id: "a".repeat(64), name: "Maya", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [], csrf: CSRF }), { status: 200, headers: { "content-type": "application/json" } });
  if (path === "/v1/auth/browser/sign-out" && init?.method === "POST") return new Response(null, { status: signOutStatus });
  return new Response("{}", { status: 404 });
 });
 const win = { location: { origin: "https://cell.example", pathname: "/app/live", search: "", assign }, fetch,
  localStorage: { getItem: (key: string) => local.get(key) ?? null, setItem: (key: string, value: string) => { local.set(key, value); }, removeItem: (key: string) => { local.delete(key); } },
  sessionStorage: { getItem: (key: string) => session.get(key) ?? null, setItem: (key: string, value: string) => { session.set(key, value); }, removeItem: (key: string) => { session.delete(key); } },
  document: { querySelector: (selector: string) => { const name = /meta\[name="([^"]+)"\]/u.exec(selector)?.[1]; return name !== undefined && name in metas ? { getAttribute: () => metas[name] } : null; } },
 } as unknown as BrowserWindow;
 return { win, fetch, assign, local, session };
}

describe("sign-out that names a next step", () => {
 it("ends the sign-in and goes to the end-session address; a plain sign-out asks for no next step", async () => {
  const b = browser(), host = createBrowserHost(b.win);
  await host.signOut();
  expect(b.assign).toHaveBeenLastCalledWith(END_SESSION_PATH);
  expect(b.session.get(SIGN_IN_NEXT_KEY)).toBeUndefined();
 });
 it("'switch' asks the sign-in page to say so; 'github' also leaves a one-time note that the sign-in page starts GitHub, read once", async () => {
  const b = browser(), host = createBrowserHost(b.win);
  await host.signOut({ next: "switch" });
  expect(b.assign).toHaveBeenLastCalledWith(END_SESSION_PATH + "?reason=switch");
  expect(host.pendingSignIn?.()).toBeUndefined();
  await host.signOut({ next: "github" });
  expect(b.assign).toHaveBeenLastCalledWith(END_SESSION_PATH + "?reason=switch");
  expect(host.pendingSignIn?.()).toBe("github");
  expect(host.pendingSignIn?.()).toBeUndefined();
 });
 it("takes only the exact word 'github' as a next step; anything else stored is ignored and cleared", () => {
  const b = browser(), host = createBrowserHost(b.win);
  for (const stored of ["slack", "GitHub", "github ", "javascript:1"]) { b.session.set(SIGN_IN_NEXT_KEY, stored);expect(host.pendingSignIn?.()).toBeUndefined();expect(b.session.get(SIGN_IN_NEXT_KEY)).toBeUndefined(); }
 });
 it("a failed sign-out leaves no next step behind and does not move the browser", async () => {
  const b = browser({}, 500), host = createBrowserHost(b.win);
  await expect(host.signOut({ next: "github" })).rejects.toMatchObject({ code: "SIGN_OUT_FAILED" });
  expect(b.assign).not.toHaveBeenCalled();
  expect(host.pendingSignIn?.()).toBeUndefined();
 });
 it("forgets that this browser signed in before, so the next visit reads as a first visit", async () => {
  const b = browser(), host = createBrowserHost(b.win);
  b.local.set(SIGNED_IN_BEFORE_KEY, "1");
  await host.signOut();
  expect(b.local.has(SIGNED_IN_BEFORE_KEY)).toBe(false);
 });
});

describe("the page's environment", () => {
 it("reads the Request access form address from its meta tag, only when it is an https link", () => {
  expect(createBrowserHost(browser({ "rovara-request-access-url": "https://forms.example.com/x?id=1" }).win).environment?.()).toEqual({ slackLinkCommand: false, requestAccessUrl: "https://forms.example.com/x?id=1" });
  for (const bad of ["javascript:alert(1)", "http://forms.example.com/x", 'https://x.example/"><script>', "https://x.example/a b", "https://x.example/?a=1&b=2", ""]) expect(createBrowserHost(browser({ "rovara-request-access-url": bad }).win).environment?.()).toEqual({ slackLinkCommand: false });
 });
 it("reads the label and the Slack command from the page's two meta tags", () => {
  expect(createBrowserHost(browser({ "rovara-environment": "Beta", "rovara-slack-link-command": "on" }).win).environment?.()).toEqual({ label: "Beta", slackLinkCommand: true });
 });
 it("is no label and no command on production's page", () => {
  expect(createBrowserHost(browser().win).environment?.()).toEqual({ slackLinkCommand: false });
 });
 it("takes only a short plain word as a label, and only 'on' as the command", () => {
  for (const label of ["<b>Beta</b>", "Beta\"><script>", "", "x".repeat(40), "1Beta"]) expect(createBrowserHost(browser({ "rovara-environment": label, "rovara-slack-link-command": "yes" }).win).environment?.()).toEqual({ slackLinkCommand: false });
 });
});

describe("Sign in with GitHub, asking for GitHub's account chooser", () => {
 it("adds prompt=select_account only for GitHub and only when asked", () => {
  const targets: string[] = [];
  for (const options of [{ method: "github" as const, chooseAccount: true }, { method: "github" as const }, { method: "slack" as const, chooseAccount: true }, { chooseAccount: true }]) {
   const b = browser();createBrowserHost(b.win).signIn("/app", options);targets.push(String(b.assign.mock.lastCall?.[0]));
  }
  expect(targets).toEqual([
   "/v1/auth/browser/authorize?return_to=%2Fapp&method=github&prompt=select_account",
   "/v1/auth/browser/authorize?return_to=%2Fapp&method=github",
   "/v1/auth/browser/authorize?return_to=%2Fapp&method=slack",
   "/v1/auth/browser/authorize?return_to=%2Fapp",
  ]);
 });
});

describe("the sign-in page's way back (return_to), checked by the host before it is used", () => {
 it("sends any hostile return_to to the plain app, for a deliberate sign-in and for the app's own move to the sign-in page", () => {
  for (const hostile of ["https://evil.example/x", "//evil.example", "/\\evil.example", "\\\\evil.example", "/app\\evil.example", "/app//evil.example", "/app/../v1/web/me", "/app/%2e%2e/v1/web/me", "/app/%2F%2Fevil.example", "/app/%5Cevil.example", "/app/./x", "javascript:alert(1)", "/v1/auth/browser/end-session", "/APP"]) {
   const deliberate = browser();createBrowserHost(deliberate.win).signIn(hostile, { method: "github" });
   expect(deliberate.assign.mock.lastCall?.[0], hostile).toBe("/v1/auth/browser/authorize?return_to=%2Fapp&method=github");
   const automatic = browser();createBrowserHost(automatic.win).signIn(hostile, { automatic: true });
   expect(automatic.assign.mock.lastCall?.[0], hostile).toBe("/app/sign-in?reason=required");
  }
  const ok = browser();createBrowserHost(ok.win).signIn("/app/projects/web", { method: "github" });
  expect(ok.assign.mock.lastCall?.[0]).toBe("/v1/auth/browser/authorize?return_to=%2Fapp%2Fprojects%2Fweb&method=github");
 });
});
