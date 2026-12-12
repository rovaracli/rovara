import { expect, test, type Page } from "./fixtures.js";
import { HomePage, WorkPage } from "./pages/index.js";
import { FAKE_CODE_URL } from "./pages/lessons.js";

// The tasks the person was ADDED to (web task channel K4), on the pretend Code: their own rows on Work (the rebuilt table has no groups); Today does not list them. The pretend Code keeps its state in memory,
// so every spec puts it back as it was.
const INVOLVED_TASK = "Migrate the invoices table";
const OWN_TASK = "Speed up the search index";

async function control(page: Page, data: Record<string, unknown>): Promise<{ taskId?: string }> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/involved`, { data });
  expect(answer.status()).toBe(200);
  return await answer.json() as { taskId?: string };
}
test.afterEach(async ({ page }) => { await control(page, { reset: true }); });

test("Work lists the tasks I was added to under Involved, apart from my own, and opens one beside the list", async ({ page }) => {
  const added = await control(page, { involve: true, as: "priya", title: INVOLVED_TASK });
  const work = new WorkPage(page);
  await work.open();
  await work.expectLoaded();
  // My own work is where it was; the involved task is one more row of the table (the table has no groups), and it is never shown as waiting on me.
  await expect(work.status(OWN_TASK, "Running")).toBeVisible();
  await expect(work.rowByTitle(INVOLVED_TASK)).toHaveCount(1);
  await expect(work.rowByTitle(INVOLVED_TASK)).toBeVisible();
  await expect(work.status(INVOLVED_TASK, "Needs you")).toHaveCount(0);
  await work.rowByTitle(INVOLVED_TASK).click();
  await expect(work.paneTitle).toHaveText(INVOLVED_TASK);
  await expect(page).toHaveURL(new RegExp(`[?&]task=${added.taskId}`, "u"));
  await expect(work.pane.getByTestId("decision-quiet")).toContainText("You're involved in this task");
  await expect(work.loadError).toHaveCount(0);
});

test("Work shows nothing extra and no error when Code does not serve the involved list yet", async ({ page }) => {
  await control(page, { involve: true, as: "priya", title: INVOLVED_TASK });
  for (const mode of ["404", "501", "400", "old"]) {
    await control(page, { mode });
    const work = new WorkPage(page);
    await work.open();
    await work.expectLoaded();
    await expect(page.getByTestId("involved-unavailable")).toHaveCount(0);
    await expect(work.rowByTitle(INVOLVED_TASK)).toHaveCount(0);
  }
});

test("Today is the person's own work: a task I was added to is not listed there, and Tasks in the sidebar opens it in Work", async ({ page }) => {
  // One-plan Today (Needs you, Working, Recently done) replaced Home and its short list of involved tasks: those tasks live under Involved in Work.
  const added = await control(page, { involve: true, as: "priya", title: INVOLVED_TASK });
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
  await expect(home.root).not.toContainText(INVOLVED_TASK);
  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Tasks", exact: true }).click();
  const work = new WorkPage(page);
  await work.expectLoaded();
  await expect(work.rowByTitle(INVOLVED_TASK)).toBeVisible();
  await work.rowByTitle(INVOLVED_TASK).click();
  await expect(page).toHaveURL(new RegExp(`/app/live\\?task=${added.taskId}`, "u"));
  await expect(work.paneTitle).toHaveText(INVOLVED_TASK);
});
