// Mocks 12-11 frame 08 (lane MB): Project settings in a real browser. The pretend Code does not send the parts Code lane M adds (who added a person and when, which roles may be given), so the reads that carry them
// are answered here with those parts present, the way the real Code will. With MOCKS_SHOTS_DIR set, the page is kept as f08-project-settings.png (1440 wide) next to the mock for comparison.
import { createHash } from "node:crypto";
import { expect, test } from "./fixtures.js";
import { PROJECT, ROUTES } from "./pages/index.js";
import { mockShot } from "./pages/mocks-shot.js";

const PRIYA = createHash("sha256").update("fake-code:priya").digest("hex");
const COMPANY = { members: [
  { developerId: PRIYA, name: "Priya Raman", role: "owner", identities: ["slack"], joinedAt: "2026-10-01T00:00:00Z" },
  { developerId: "b".repeat(64), name: "Sam Okafor", role: "member", identities: ["github"], joinedAt: "2026-10-02T00:00:00Z" },
  { developerId: "c".repeat(64), name: "Dana Whitfield", role: "member", identities: ["github"], joinedAt: "2026-10-03T00:00:00Z" },
  { developerId: "d".repeat(64), name: "Jo Alvarez", role: "owner", identities: ["slack"], joinedAt: "2026-09-01T00:00:00Z" },
  { developerId: "e".repeat(64), name: "Lee Tran", role: "member", identities: ["github"], joinedAt: "2026-10-04T00:00:00Z" },
] };
const PEOPLE = { grantableRoles: ["contributor", "maintainer"], members: [
  { developerId: PRIYA, name: "Priya Raman", role: "maintainer", source: "org_role" },
  { developerId: "b".repeat(64), name: "Sam Okafor", role: "maintainer", source: "grant", grantedBy: { developerId: "d".repeat(64), name: "Jo Alvarez" }, grantedAt: "2026-11-03T10:00:00Z" },
  { developerId: "c".repeat(64), name: "Dana Whitfield", role: "contributor", source: "grant", grantedBy: { developerId: PRIYA, name: "Priya Raman" }, grantedAt: "2026-11-18T10:00:00Z" },
  { developerId: "d".repeat(64), name: "Jo Alvarez", role: "maintainer", source: "org_role" },
] };

test("Project settings: people with roles, where tasks can start, the task limit and notifications", async ({ page }) => {
  await page.route("**/v1/web/org/members", route => route.fulfill({ json: COMPANY }));
  await page.route(`**/v1/web/projects/${PROJECT}/members`, route => route.request().method() === "GET" ? route.fulfill({ json: PEOPLE }) : route.fallback());
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${ROUTES.project(PROJECT)}?tab=settings`);
  const people = page.getByTestId("settings-card-people");
  await expect(people.getByRole("table", { name: "Project people" })).toBeVisible();
  await expect(people).toContainText("Company owners and admins already have full access to every project.");
  await expect(people.getByRole("combobox", { name: "Role for Dana Whitfield" })).toHaveValue("contributor");
  await expect(people.getByRole("row", { name: /Sam Okafor/u })).toContainText("Added by Jo Alvarez, 3 Nov");
  await expect(people.getByRole("row", { name: /^Jo Alvarez/u })).toContainText("Full access");
  await expect(people.getByTestId("project-people-roles")).toContainText("Maintainer");
  await expect(page.getByTestId("ticket-updates-settings")).toBeVisible();
  await expect(page.getByTestId("project-spend-limits")).toBeVisible();
  await expect(page.getByTestId("settings-card-notifications")).toBeVisible();
  // The cards come in the mock's order.
  const tops = await page.evaluate(() => ["settings-card-people", "project-integrations", "settings-card-limit", "settings-card-notifications"].map(id => document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect().top));
  expect([...tops].sort((a, b) => a - b)).toEqual(tops);
  await mockShot(page, "f08-project-settings");
});
