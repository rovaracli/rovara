import { expect, test } from "./fixtures.js";
import { ROUTES, setNoCompany } from "./pages/index.js";

test.describe("public entry with the default closed campaign", () => {
  test.use({ autoSignIn: false });
  test("public pages, support preview and signup work before sign-in on a narrow phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 760 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Give Rovara a GitHub task");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Pricing" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Start with one repository.");
    await expect(page.locator("main")).not.toContainText("$50");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Quickstart" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Run your first task and check the result");
    await page.getByRole("button", { name: "Preview support details" }).click();
    await expect(page.getByRole("button", { name: "Copy details" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.goto("/");
    await page.locator('a[href="/app/signup"]').first().click();
    await expect(page.getByRole("heading", { name: "Start with Rovara" })).toBeVisible();
  });
});

test("the eligible Start page sends only the confirmed name, mode and request ID and keeps the invite path", async ({ page }) => {
  // Simulate only the eligibility and refusal replies. The real API and Code tests cover authorization.
  const sent: unknown[] = [];
  await page.route("**/v1/web/companies/eligibility", route => route.fulfill({ json: { state: "eligible" } }));
  await page.route("**/v1/web/companies", async route => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 403, json: { error: { code: "VERIFY_NETWORK", message: "Please confirm your GitHub sign-in." } } });
  });
  try {
    await setNoCompany(page, true);
    await page.goto(ROUTES.home);
    const name = page.getByLabel("Workspace name");
    await expect(name).toBeVisible();
    expect(sent).toHaveLength(0);
    await name.fill("Tiny tools");
    await page.getByRole("button", { name: "Create workspace" }).click();
    await expect(page.getByRole("button", { name: "Confirm with GitHub" })).toBeVisible();
    expect(sent).toHaveLength(1);
    const payload = sent[0] as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(["mode", "name", "requestId"]);
    expect(payload).toMatchObject({ mode: "github", name: "Tiny tools" });
    expect(payload.requestId).toMatch(/^[0-9a-f-]{36}$/u);
    await expect(page.getByRole("link", { name: "Use an access code" })).toHaveAttribute("href", "/app/create-company");
    await expect(page.getByRole("heading", { name: "Have an invite?" })).toBeVisible();
  } finally { await setNoCompany(page, false); }
});
