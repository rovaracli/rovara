import { expect, test, type Page } from "./fixtures.js";
import { shot } from "./pages/shot.js";

// Walk polish 1204: Today and the sidebar badge say one number (Home's decision cards moved to the task page with one-plan 7.4); screens kept as screenshots (UX_SHOTS=<folder>) in light and dark.
async function open(page: Page, path: string, theme: "light" | "dark" = "light") {
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(path);
}
const numberIn = (text: string | null) => Number(/(\d+)/.exec(text ?? "")?.[1] ?? Number.NaN);

test("Today and the sidebar badge say one number: the tasks that need the person", async ({ page }) => {
  await open(page, "/app");
  const count = page.getByTestId("today-needs-you-count");
  await expect(count).toBeVisible();
  const todayCount = numberIn(await count.textContent());
  const badge = page.getByRole("complementary").getByRole("link", { name: /^Today/u });
  await expect(badge).toHaveAccessibleName(new RegExp(`^Today, ${String(todayCount)} needs? you$`, "u"));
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


test("Today, Inbox, Tasks, Setup and Settings, light and dark", async ({ page }) => {
  test.setTimeout(120_000);
  for (const theme of ["light", "dark"] as const) {
    for (const [name, path] of [["today", "/app"], ["inbox", "/app/inbox"], ["work", "/app/live"], ["settings", "/app/projects/web?tab=settings"], ["setup", "/app/projects/web?tab=setup"]] as const) {
      await open(page, path, theme);
      await page.waitForTimeout(1500);
      await shot(page, `${name}-${theme}`);
    }
  }
});
