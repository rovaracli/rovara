import { expect, test, type Page } from "@playwright/test";
import { shot } from "./pages/shot.js";

// Walk polish 1204: Home, Inbox and the sidebar badge say one number; screens kept as screenshots (UX_SHOTS=<folder>) in light and dark.
async function open(page: Page, path: string, theme: "light" | "dark" = "light") {
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(path);
}
const numberIn = (text: string | null) => Number(/(\d+)/.exec(text ?? "")?.[1] ?? Number.NaN);

test("Home, Inbox and the sidebar badge count the same things that need the person", async ({ page }) => {
  await open(page, "/app");
  const header = page.getByTestId("home").locator("p").filter({ hasText: /things? needs? you/ }).first();
  await expect(header).toBeVisible();
  const homeCount = numberIn(await header.textContent());
  const badge = page.getByRole("link", { name: /^Home, \d+ waiting/ });
  await expect(badge).toBeVisible();
  expect(numberIn(await badge.getAttribute("aria-label"))).toBe(homeCount);
  await expect(badge.locator(".mantine-Badge-label")).toHaveText(String(homeCount));
  await page.goto("/app/inbox");
  const summary = page.getByTestId("inbox").getByText(/items? needs? you/).first();
  await expect(summary).toBeVisible();
  expect(numberIn(await summary.textContent())).toBe(homeCount);
});

test("Home, Inbox, Work, How we work, Environment and Wiki, light and dark", async ({ page }) => {
  test.setTimeout(120_000);
  for (const theme of ["light", "dark"] as const) {
    for (const [name, path] of [["home", "/app"], ["inbox", "/app/inbox"], ["work", "/app/live"], ["how-we-work", "/app/projects/web?tab=how-we-work"], ["environment", "/app/projects/web?tab=environment"], ["wiki", "/app/projects/web?tab=wiki"]] as const) {
      await open(page, path, theme);
      await page.waitForTimeout(1500);
      await shot(page, `${name}-${theme}`);
    }
  }
});
