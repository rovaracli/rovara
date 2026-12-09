// @vitest-environment jsdom
// KEYS-0 (owner decision, 2026-11-29): API keys stay out of the product until the full keys lane ships. No Admin tab, no Account link or page,
// the old addresses land on Admin home or Account, and nothing asks Cloud for keys. KEYS-3 removes this guard when the new screen ships.
import { afterEach, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { ADMIN_SECTIONS, visibleAdminSections } from "../../packages/ui/src/screens/admin/admin-nav.js";
import { mount } from "./read-only/company-admin-read/mount.js";

const KEYS_WORDS = /api.?keys?|automation.?keys?|script.?tokens?/iu;
let open: Array<() => void> = [];
afterEach(() => { for (const close of open) close(); open = []; });
async function go(path: string) { const app = await mount(path); open.push(app.close); return app; }

it("no Admin tab or address names API keys, for any role", () => {
 for (const role of ["owner", "admin", "member"] as const) {
  for (const section of visibleAdminSections(role)) for (const tab of section.tabs) expect(`${tab.id} ${tab.label} ${tab.to}`).not.toMatch(KEYS_WORDS);
 }
 expect(ADMIN_SECTIONS.flatMap(section => section.tabs).filter(tab => KEYS_WORDS.test(`${tab.id} ${tab.label} ${tab.to}`))).toEqual([]);
});

it("People and access shows its tabs without API keys", async () => {
 await go("/app/admin/people");
 const tabs = await screen.findByRole("tablist", { name: "People and access" });
 expect(within(tabs).getAllByRole("tab").map(tab => tab.textContent)).toEqual(["Members", "Invites", "Joining", "Teams", "Roles", "Sign-in"]);
 expect(screen.queryByRole("link", { name: KEYS_WORDS })).toBeNull();
});

it("the old Admin API keys address lands on Admin home", async () => {
 const app = await go("/app/admin/people/api-keys?from=bookmark");
 await waitFor(() => expect(app.router.state.location.pathname).toBe("/app/admin"));
 expect(await screen.findByRole("navigation", { name: "Administration" })).toBeTruthy();
 expect(document.body.textContent).not.toMatch(KEYS_WORDS);
});

it("the old Account automation keys address lands on Account, which has no keys link and asks for no keys", async () => {
 const app = await go("/app/account/automation-keys");
 await waitFor(() => expect(app.router.state.location.pathname).toBe("/app/account"));
 expect(await screen.findByRole("heading", { name: "Account", level: 1 })).toBeTruthy();
 expect(screen.queryByRole("link", { name: KEYS_WORDS })).toBeNull();
 expect(document.body.textContent).not.toMatch(KEYS_WORDS);
 expect(app.request.mock.calls.map(call => call[0].path).filter(path => path.includes("script-tokens"))).toEqual([]);
});
