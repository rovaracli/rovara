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
  const header = page.getByTestId("home-count-label");
  await expect(header).toBeVisible();
  await expect(header).toHaveText(/^\d+ things? needs? you$/);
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

test("Home: a locked Approve and Not now share a row, and Open the evidence reads as a link", async ({ page }) => {
  await open(page, "/app");
  const card = page.locator("li, article, section").filter({ hasText: "Merge pull request 42?" }).filter({ has: page.getByRole("button", { name: /Approve/ }) }).last();
  const approve = await card.getByRole("button", { name: /Approve/ }).first().boundingBox(), notNow = await card.getByText("Not now", { exact: true }).first().boundingBox();
  expect(Math.abs(approve!.y - notNow!.y)).toBeLessThan(12);
  expect(notNow!.x - (approve!.x + approve!.width)).toBeLessThan(40);
  const evidence = card.getByText("Open the evidence", { exact: false }).first();
  expect(await evidence.evaluate(node => getComputedStyle(node).textDecorationLine)).toContain("underline");
});

test("Inbox: one lesson is not '1 lessons', and the row says where it opens", async ({ page }) => {
  await open(page, "/app/inbox");
  const inbox = page.getByTestId("inbox");
  await expect(inbox).toBeVisible();
  // Other specs change the pretend Code's lessons, so the count is whatever is waiting; the words around it are what is checked.
  const row = inbox.getByText("Review lessons");
  await expect(row.first()).toBeVisible();
  await expect(inbox).toContainText(/\d+ lessons? proposed/);
  await expect(inbox).not.toContainText(/(^|[^\d])1 lessons/);
  await expect(inbox).not.toContainText("lessons shown");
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
