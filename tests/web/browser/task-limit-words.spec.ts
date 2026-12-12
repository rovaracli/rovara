import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "./fixtures.js";
import { quoteFixture } from "../support/start-preview-fixture.js";
import { PROJECT, ProjectPage } from "./pages/index.js";

// LIMIT-001 in the browser, on the pretend Code: a project's per-task limit below the task's estimate is said before Start (and Start is "Start anyway"). Set TASK_LIMIT_SHOTS to a folder to save light
// and dark screenshots there.
const av = <T>(value: T) => ({ state: "available", value });
const SHOTS = process.env["TASK_LIMIT_SHOTS"];
/** Saves `<name>-light.png` and `<name>-dark.png`, then puts the page back in light. */
async function shot(page: Page, name: string): Promise<void> {
  if (SHOTS === undefined) return;
  mkdirSync(SHOTS, { recursive: true });
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.screenshot({ path: resolve(SHOTS, `${name}-${colorScheme}.png`), fullPage: false });
  }
  await page.emulateMedia({ colorScheme: "light" });
}
test("the start box warns that the project's per-task limit is below the estimate, and Start becomes 'Start anyway'", async ({ page }) => {
  await page.route("**/v1/web/projects/*/start-preview", async (route) => {
    const body = route.request().postDataJSON() as { quoteVersion?: number };
    if (body.quoteVersion !== 2) return route.continue();
    const raw = quoteFixture();
    for (const option of raw.options) Object.assign(option, {
      firstBindingLimit: av({ scope: "project_task", appliesAt: "start", requiredMicros: av(1_000_000), availableMicros: 1_000_000, blocked: false, reason: "tightest_known" }),
      limits: [{ scope: "project_task", maximumMicros: av(1_000_000), availableMicros: av(1_000_000), heldMicros: av(0), resetAt: { state: "unavailable", reason: "not_measured" } }],
    });
    return route.fulfill({ json: { ...raw, project: PROJECT, asOf: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } });
  });
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill("Rewrite the billing module");
  const warning = page.getByTestId("start-limit-warning");
  await expect(warning).toContainText("This project's per-task limit is $1.00, below this task's estimate (up to $3.00). The task will likely stop early.");
  await expect(warning).toContainText("A project admin, or a company owner or admin, can raise it in Settings.");
  await expect(warning.getByRole("link", { name: "Settings" })).toHaveAttribute("href", new RegExp(`/projects/${PROJECT}\\?tab=settings$`, "u"));
  await expect(project.start).toHaveText("Start anyway");
  await expect(page.getByText("Fits the budget")).toHaveCount(0);
  await shot(page, "task-limit-start-warning");
});
