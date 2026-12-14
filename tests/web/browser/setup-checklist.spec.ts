// The project checklist and the project's Settings in the browser, on the pretend Code (Code #841's checklist): Priya, the company owner, sees the checklist on the project's page with no setup run row, sets Invite
// teammates aside, opens Settings ("Also set up", Archive, Slack and Linear, spend), follows the old `?tab=setup` address to Settings, and sees "Finish setting up" on Home.
// The Setup tab is gone (owner 2026-11-29); tasks run without a setup.
import { expect, test } from "./fixtures.js";
import { AlsoSetUpPage, FAKE_CODE_URL, HomePage, PROJECT, ROUTES, SetupChecklistPage, setSetupRun } from "./pages/index.js";

// The checklist goes back to the pretend Code's default, so no spec depends on the order they run in (batch 12 review L3).
test.afterEach(async ({ page }) => { await setSetupRun(page, PROJECT, "none"); });

test("the owner sees the checklist without a setup run row, and Set up later sets Invite teammates aside", async ({ page }) => {
  const checklist = new SetupChecklistPage(page);
  // Where a task is queued or running the "Start your first task" step is Done and a finished checklist leaves the page, so the tasks earlier specs started are taken away first.
  expect((await page.request.post(`${FAKE_CODE_URL}/__fake/clear-started-tasks`)).status()).toBe(200);
  await checklist.open(PROJECT);
  await expect(checklist.row("setupRun")).toHaveCount(0);
  await expect(checklist.row("evalConfirm")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open Setup" })).toHaveCount(0);
  await checklist.skip("invites").click();
  await expect(checklist.row("invites")).toHaveAttribute("data-state", "skipped");
  await expect(checklist.row("invites")).toContainText("Skipped (optional)");
});

test("Settings holds Also set up, Archive, Slack and Linear; the Setup address opens the Setup tab and its environment; Home still offers Finish setting up", async ({ page }) => {
  const checklist = new SetupChecklistPage(page);
  await checklist.openSettings(PROJECT);
  await expect(new AlsoSetUpPage(page).section).toBeVisible();
  await expect(page.getByTestId("also-aievals")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "People in this project" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Review archive" })).toBeVisible();
  await expect(page.getByTestId("project-integrations")).toBeVisible();
  // One-plan C.3: the project has three tabs, Tasks, Setup and Settings; the environment is on Setup (no Environment tab of its own).
  await expect(page.getByRole("tab", { name: "Setup" })).toHaveCount(1);
  await expect(page.getByRole("tab", { name: "Environment" })).toHaveCount(0);
  await page.goto(`${ROUTES.project(PROJECT)}?tab=setup`);
  await expect(page.getByTestId("environment-tab")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Setup" })).toHaveAttribute("aria-selected", "true");
  const home = new HomePage(page);
  await page.goto(ROUTES.home);
  await home.expectLoaded();
  // Today's "Finish setting up" section (12-13 design) draws one line per project with its steps done, the next step and Continue setup.
  await expect(checklist.homeCard.first()).toContainText("steps done");
  await expect(checklist.homeCard.first()).toContainText("Continue setup");
});

test("the company setup is two steps (GitHub, Pick repos); Slack and AI still open by address", async ({ page }) => {
  await page.goto(ROUTES.firstDay);
  await expect(page.getByText("Step 2 of 2")).toBeVisible();
  await expect(page.getByTestId("onboard-step-slack")).toHaveCount(0);
  await expect(page.getByTestId("onboard-step-ai")).toHaveCount(0);
  await page.goto(`${ROUTES.firstDay}?step=slack`);
  await expect(page.getByTestId("slack-step")).toBeVisible();
  await page.goto(`${ROUTES.firstDay}?step=ai`);
  await expect(page.getByTestId("onboard-continue-repos")).toBeVisible();
});
