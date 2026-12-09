// Auth phase 1 (design 2026-12-09): the browser host's part of the Start page (opening a pasted invite), the join problem read (S6), the "still signed in to Slack" note (S10), and the
// "Rovara (Beta)" tab title. The host only ever reads small, checked answers from Cloud's own server.
import { describe, expect, it, vi } from "vitest";
import { createBrowserHost, SIGNED_IN_METHOD_KEY, SIGNED_OUT_FROM_KEY, type BrowserWindow } from "../../packages/web/src/browser-host.js";

const CSRF = "c".repeat(43);
function browser(options: { metas?: Record<string, string>; answers?: Record<string, () => Response>; signOutStatus?: number } = {}) {
 const local = new Map<string, string>(), session = new Map<string, string>(), assign = vi.fn(), metas = options.metas ?? {};
 const titled = { title: "Rovara" };
 const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
  const path = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const answer = options.answers?.[path];
  if (answer !== undefined) return answer();
  if (path === "/v1/web/me") return new Response(JSON.stringify({ developer: { id: "a".repeat(64), name: "Maya", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [], csrf: CSRF }), { status: 200, headers: { "content-type": "application/json" } });
  if (path === "/v1/auth/browser/sign-out" && init?.method === "POST") return new Response(null, { status: options.signOutStatus ?? 204 });
  return new Response("{}", { status: 404 });
 });
 const win = { location: { origin: "https://cell.example", pathname: "/app/live", search: "", hash: "", assign }, fetch,
  localStorage: { getItem: (key: string) => local.get(key) ?? null, setItem: (key: string, value: string) => { local.set(key, value); }, removeItem: (key: string) => { local.delete(key); } },
  sessionStorage: { getItem: (key: string) => session.get(key) ?? null, setItem: (key: string, value: string) => { session.set(key, value); }, removeItem: (key: string) => { session.delete(key); } },
  document: Object.assign(titled, { querySelector: (selector: string) => { const name = /meta\[name="([^"]+)"\]/u.exec(selector)?.[1]; return name !== undefined && name in metas ? { getAttribute: () => metas[name] } : null; } }),
 } as unknown as BrowserWindow;
 return { win, fetch, assign, local, session, titled };
}
const json = (body: unknown, status = 200) => () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const PROBLEM = "/v1/auth/browser/join/problem";

describe("opening a pasted invite", () => {
 it("goes to the join page with the token in the fragment only", () => {
  const b = browser();
  createBrowserHost(b.win).openInviteLink?.("rvi_" + "A".repeat(32));
  expect(b.assign).toHaveBeenCalledExactlyOnceWith("/app/join#invite=rvi_" + "A".repeat(32));
 });
 it.each(["", "short", "a b", "<script>" + "A".repeat(30), "A".repeat(129), "A".repeat(30) + "/../x"])("negative: %j goes nowhere", token => {
  const b = browser();
  createBrowserHost(b.win).openInviteLink?.(token);
  expect(b.assign).not.toHaveBeenCalled();
 });
});

describe("what a refused join kept (S6)", () => {
 it("reads the kind, the company, the masked invited address and the address that signed in", async () => {
  const b = browser({ answers: { [PROBLEM]: json({ kind: "mismatch", companyName: "Acme", invitedEmail: "s***@acme.example", signedInEmail: "sam@gmail.example" }) } });
  expect(await createBrowserHost(b.win).joinProblem?.()).toEqual({ kind: "mismatch", companyName: "Acme", invitedEmail: "s***@acme.example", signedInEmail: "sam@gmail.example" });
 });
 it("negative: anything that is not exactly that shape is nothing", async () => {
  for (const answer of [json({}, 404), json({ kind: "other", companyName: "A", invitedEmail: "a***@b.c" }), json({ kind: "mismatch", companyName: 5, invitedEmail: "a***@b.c" }), json({ kind: "mismatch", companyName: "A\u0000", invitedEmail: "a***@b.c" }),
   json({ kind: "mismatch", companyName: "A", invitedEmail: "" }), json({ kind: "mismatch", companyName: "A".repeat(261), invitedEmail: "a***@b.c" }), () => new Response("<html>", { status: 200 }), () => { throw new Error("offline"); }]) {
   const b = browser({ answers: { [PROBLEM]: answer } });
   expect(await createBrowserHost(b.win).joinProblem?.()).toBeUndefined();
  }
 });
 it("drops a signed-in address that is not plain text, and keeps the rest", async () => {
  const b = browser({ answers: { [PROBLEM]: json({ kind: "mismatch", companyName: "Acme", invitedEmail: "s***@acme.example", signedInEmail: "a‮b@x.example" }) } });
  expect(await createBrowserHost(b.win).joinProblem?.()).toEqual({ kind: "mismatch", companyName: "Acme", invitedEmail: "s***@acme.example" });
 });
});

describe("the note that Slack and GitHub stay signed in here (S10)", () => {
 const ME = "/v1/web/me/sign-in-workspace";
 it("keeps the provider of this sign-in, hands it over once after sign-out, and forgets it", async () => {
  const b = browser({ answers: { [ME]: json({ name: "Sam", method: "slack", slackTeamId: "T0123ABCD" }) } }), host = createBrowserHost(b.win);
  await host.rememberSignInWorkspace?.();
  expect(b.local.get(SIGNED_IN_METHOD_KEY)).toBe("slack");
  await host.signOut();
  expect(b.local.has(SIGNED_IN_METHOD_KEY)).toBe(false);
  expect(host.signedOutFrom?.()).toBe("slack");
  expect(host.signedOutFrom?.()).toBeUndefined();
  expect(b.session.has(SIGNED_OUT_FROM_KEY)).toBe(false);
 });
 it("negative: an email sign-in, an unknown provider, or no method leaves no note, and a failed sign-out leaves none either", async () => {
  for (const method of ["oidc", "google", undefined]) {
   const b = browser({ answers: { [ME]: json(method === undefined ? { name: "Sam" } : { name: "Sam", method }) } }), host = createBrowserHost(b.win);
   await host.rememberSignInWorkspace?.();
   await host.signOut();
   expect(host.signedOutFrom?.()).toBeUndefined();
  }
  const failing = browser({ answers: { [ME]: json({ method: "github" }) }, signOutStatus: 500 }), host = createBrowserHost(failing.win);
  await host.rememberSignInWorkspace?.();
  await expect(host.signOut()).rejects.toMatchObject({ code: "SIGN_OUT_FAILED" });
  expect(host.signedOutFrom?.()).toBeUndefined();
  expect(failing.local.get(SIGNED_IN_METHOD_KEY)).toBe("github");
 });
 it("negative: another person's method never carries over (the next sign-in's own answer replaces it)", async () => {
  let method: string | undefined = "github";
  const b = browser({ answers: { [ME]: () => new Response(JSON.stringify(method === undefined ? {} : { method }), { status: 200, headers: { "content-type": "application/json" } }) } }), host = createBrowserHost(b.win);
  await host.rememberSignInWorkspace?.();
  method = undefined;
  await host.rememberSignInWorkspace?.();
  expect(b.local.has(SIGNED_IN_METHOD_KEY)).toBe(false);
 });
});

describe("the tab title names a labelled environment", () => {
 it("reads 'Rovara (Beta)' and '<task> · Rovara (Beta)' in Beta, and the plain words on production", () => {
  const beta = browser({ metas: { "rovara-environment": "Beta" } }), host = createBrowserHost(beta.win);
  host.setTitle?.("Rovara");
  expect(beta.titled.title).toBe("Rovara (Beta)");
  host.setTitle?.("Fix the login bug · Rovara");
  expect(beta.titled.title).toBe("Fix the login bug · Rovara (Beta)");
  host.setTitle?.("Rovara is great · Rovara work");
  expect(beta.titled.title).toBe("Rovara is great · Rovara work");
  const prod = browser();
  createBrowserHost(prod.win).setTitle?.("Fix the login bug · Rovara");
  expect(prod.titled.title).toBe("Fix the login bug · Rovara");
 });
});
