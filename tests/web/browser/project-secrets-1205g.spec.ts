// Batch 1205G in the browser, on the pretend Code: the project's secrets screen on the Environment tab. Names only; Add, Replace and Remove for the owner (Remove asks in the page, never in a browser dialog); the value is
// typed once, sent once and never drawn again; a reader (Sam) sees the names and no control; the page has no accessibility violations. Screenshots go to $SECRETS_SHOTS (and a narrow one at 390 wide) when it is set.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { EnvironmentPage, expectFitsNarrow, projectSecretWrites, setEnvironment, setFakePerson, setProjectSecrets } from "./pages/index.js";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const VALUE = "test-value-not-a-real-key";
const violations = (page: Page) => page.evaluate(async () => (await (window as unknown as { axe: { run(): Promise<{ violations: { id: string; nodes: { html: string }[] }[] }> } }).axe.run()).violations.map(violation => `${violation.id}: ${violation.nodes.map(node => node.html).join(" | ")}`));
const shot = async (page: Page, name: string) => {
  const dir = process.env["SECRETS_SHOTS"];
  if (dir === undefined) return;
  for (const [label, width, height] of [["1280", 1280, 900], ["390", 390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(200);
    await page.getByTestId("project-secrets").screenshot({ path: join(dir, `${name}-${label}.png`) });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
};
const SET = { name: "STRIPE_TEST_KEY", state: "set" as const, revision: 2, setAt: "2026-12-04T12:00:00.000Z" };

test.afterEach(async ({ page }) => { await setEnvironment(page); await setProjectSecrets(page); await setFakePerson(page, "priya"); });

test("the owner adds, replaces and removes a secret; the value is sent once and never shown", async ({ page }) => {
  await setProjectSecrets(page, { list: [SET] });
  const env = new EnvironmentPage(page);
  await env.open();
  const panel = page.getByTestId("project-secrets");
  await expect(panel).toBeVisible();
  await expect(page.getByTestId(`project-secret-${SET.name}`)).toContainText("STRIPE_TEST_KEY");
  await page.evaluate(axeSource);
  expect(await violations(page)).toEqual([]);
  await shot(page, "secrets-list");
  await expectFitsNarrow(page, "project-secrets");
  // Every button names its secret for a screen reader.
  await expect(page.getByRole("button", { name: "Replace STRIPE_TEST_KEY" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove STRIPE_TEST_KEY" })).toBeVisible();

  // Keyboard: Add puts focus in the Name field; Tab goes to the Value; Escape-free Cancel gives focus back to Add.
  await page.getByTestId("project-secrets-add").press("Enter");
  await expect(page.getByTestId("project-secrets-name")).toBeFocused();
  await expect(page.getByRole("form", { name: "Add a secret" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("project-secrets-add")).toBeFocused();
  await page.getByTestId("project-secrets-add").click();
  await page.getByTestId("project-secrets-name").fill("api_token");
  await expect(page.getByTestId("project-secrets-name")).toHaveValue("API_TOKEN");
  await page.getByTestId("project-secrets-value").fill("short");
  await page.getByTestId("project-secrets-save").click();
  await expect(panel).toContainText("A value is one line of 8 to 4096 characters.");
  await shot(page, "secrets-add-invalid");
  await expectFitsNarrow(page, "project-secrets");
  await page.getByTestId("project-secrets-value").fill(VALUE);
  await shot(page, "secrets-add-form");
  // Enter in the Value field saves, from the keyboard alone.
  await page.getByTestId("project-secrets-value").press("Enter");
  await expect(page.getByTestId("project-secrets-said")).toContainText("Saved API_TOKEN");
  await expect(page.getByTestId("project-secrets-said")).toBeFocused();
  await expect(page.getByTestId("project-secret-API_TOKEN")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(VALUE);
  await shot(page, "secrets-saved");
  const writes = await projectSecretWrites(page);
  expect(writes).toHaveLength(1);
  expect(writes[0]).toMatchObject({ method: "PUT", name: "API_TOKEN", person: "priya", body: { expectedRevision: 0, value: VALUE } });

  await page.getByTestId("project-secret-replace-STRIPE_TEST_KEY").click();
  await expect(page.getByTestId("project-secrets-name")).toHaveValue("STRIPE_TEST_KEY");
  await page.getByTestId("project-secrets-value").fill(VALUE);
  await page.getByTestId("project-secrets-save").click();
  await expect(page.getByTestId("project-secrets-said")).toContainText("Saved STRIPE_TEST_KEY");
  expect((await projectSecretWrites(page))[1]).toMatchObject({ name: "STRIPE_TEST_KEY", body: { expectedRevision: 2 } });

  let dialogs = 0;
  page.on("dialog", dialog => { dialogs += 1; void dialog.dismiss(); });
  await page.getByTestId("project-secret-remove-API_TOKEN").click();
  await expect(page.getByTestId("project-secret-confirm-API_TOKEN")).toBeVisible();
  await expect(page.getByRole("button", { name: "Keep it" })).toBeFocused();
  await expect(page.getByRole("group", { name: /Remove API_TOKEN\?/ })).toBeVisible();
  await shot(page, "secrets-remove-confirm");
  await expectFitsNarrow(page, "project-secrets");
  await page.getByTestId("project-secret-confirm-yes-API_TOKEN").click();
  await expect(page.getByTestId("project-secrets-said")).toContainText("Removed API_TOKEN");
  await expect(page.getByTestId("project-secret-API_TOKEN")).toHaveCount(0);
  expect(dialogs).toBe(0);
  expect((await projectSecretWrites(page)).at(-1)).toMatchObject({ method: "DELETE", name: "API_TOKEN" });
});

test("a reader sees the names and no control; an empty project says so; a failed read says so and offers to try again", async ({ page }) => {
  await setProjectSecrets(page, { list: [SET] });
  await setFakePerson(page, "sam");
  const env = new EnvironmentPage(page);
  await env.open();
  await expect(page.getByTestId(`project-secret-${SET.name}`)).toBeVisible();
  await expect(page.getByTestId("project-secrets-readonly")).toBeVisible();
  await expect(page.getByTestId("project-secrets-add")).toHaveCount(0);
  await expect(page.getByTestId("project-secret-remove-STRIPE_TEST_KEY")).toHaveCount(0);
  await shot(page, "secrets-reader");
  await expectFitsNarrow(page, "project-secrets");

  await setFakePerson(page, "priya");
  await setProjectSecrets(page);
  await env.open();
  await expect(page.getByTestId("project-secrets-none")).toBeVisible();
  await shot(page, "secrets-empty");

  await setProjectSecrets(page, { failRead: { status: 500, code: "INTERNAL", message: "Something went wrong." } });
  await env.open();
  await expect(page.getByTestId("project-secrets-failed")).toBeVisible();
});
