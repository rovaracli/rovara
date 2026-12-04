import { expect, test, type Page } from "@playwright/test";
import { FAKE_CODE_URL, HowWeWorkPage, PROJECT, ProjectPage } from "./pages/index.js";

// Never quietly unverified: a project with no test or check Rovara can run is said so in the start box (before Start) and on How we work's Check step, with the CI steps Rovara could not read. On the pretend
// Code, which answers the Check stage's coverage per project. Screenshots (light) go to NEVER_UNVERIFIED_SHOT when it is set.
const WORDS = "This project has no tests or checks Rovara can run, so results won't be verified automatically. Rovara will try to find and run tests during the task.";
const UNREAD = "web: A CI step in .github/workflows/ci.yml was not read: it uses shell syntax (a pipe, a variable, quotes or a redirect), which Rovara does not run.";

async function coverage(page: Page, value: { runnable?: boolean; unread: string[] } | null): Promise<void> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/how-we-work`, { data: { project: PROJECT, mode: "on", coverage: value } });
  expect(answer.status()).toBe(200);
}
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { try { localStorage.setItem("rovara.theme", "light"); } catch { /* none */ } }); });
test.afterEach(async ({ page }) => { await coverage(page, null); });

test("the start box warns, before Start, when the project has no tests or checks Rovara can run", async ({ page }) => {
  await coverage(page, { runnable: false, unread: [] });
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  const note = page.getByTestId("start-no-checks");
  await expect(note).toBeVisible();
  await expect(note).toHaveText(WORDS);
  await expect(project.start).toBeVisible();
  const dir = process.env["NEVER_UNVERIFIED_SHOT"];
  if (dir !== undefined) { await page.setViewportSize({ width: 1100, height: 900 }); await project.text.fill("Add a retry flag to the export"); await page.getByTestId("start-composer").screenshot({ path: `${dir}/never-unverified-start-box.png` }); }
});

test("the start box says nothing when Rovara can run a check, or when Code does not say", async ({ page }) => {
  const project = new ProjectPage(page);
  await coverage(page, { runnable: true, unread: [] });
  await project.open(PROJECT);
  await expect(project.start).toBeVisible();
  await expect(page.getByTestId("start-no-checks")).toHaveCount(0);
  await coverage(page, { unread: [] });
  await page.reload();
  await expect(project.start).toBeVisible();
  await expect(page.getByTestId("start-no-checks")).toHaveCount(0);
  await coverage(page, null);
  await page.reload();
  await expect(project.start).toBeVisible();
  await expect(page.getByTestId("start-no-checks")).toHaveCount(0);
});

test("How we work's Check step says the same, and lists the CI steps Rovara could not read", async ({ page }) => {
  await coverage(page, { runnable: false, unread: [UNREAD, "web: CI file not read: GitLab CI."] });
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT, "?tab=how-we-work&step=check");
  const panel = hww.panel("5 · Check");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("check-no-checks")).toContainText(WORDS);
  await expect(panel.getByTestId("check-unread").getByRole("listitem")).toHaveText([UNREAD, "web: CI file not read: GitLab CI."]);
  const dir = process.env["NEVER_UNVERIFIED_SHOT"];
  if (dir !== undefined) { await page.setViewportSize({ width: 1200, height: 1100 }); await panel.screenshot({ path: `${dir}/never-unverified-check-step.png` }); }
});

test("How we work's Check step lists unread CI steps even when checks exist, and shows no warning then", async ({ page }) => {
  await coverage(page, { runnable: true, unread: [UNREAD] });
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT, "?tab=how-we-work&step=check");
  const panel = hww.panel("5 · Check");
  await expect(panel.getByTestId("check-unread")).toContainText("A CI step in .github/workflows/ci.yml was not read");
  await expect(panel.getByTestId("check-no-checks")).toHaveCount(0);
});
