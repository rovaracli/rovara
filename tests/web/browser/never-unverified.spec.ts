import { expect, test, type Page } from "./fixtures.js";
import { FAKE_CODE_URL, HowWeWorkPage, PROJECT, ProjectPage } from "./pages/index.js";

// Never quietly unverified: a project with no test or check Rovara can run is said so in the start box (before Start) and on How we work's Checks card, with the CI steps Rovara could not read. On the pretend
// Code, which answers the Check stage's coverage per project. Screenshots (light) go to NEVER_UNVERIFIED_SHOT when it is set.
const WORDS = "No checks are set up for this project, so Rovara can't verify results automatically. During the task it will look for the repo's tests and run them, and add tests for the change if there are none.";
const UNREAD = "web: one step in .github/workflows/ci.yml was not read, because it's a shell script rather than a single command.";
const GITLAB = "web: .gitlab-ci.yml was not read. Rovara reads GitHub Actions files only for now.";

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
  await expect(note).toContainText(WORDS);
  await expect(page.getByTestId("start-set-up-checks")).toHaveAttribute("href", /tab=setup/);
  // Above the Start button, inside the box.
  const noteBox = await note.boundingBox(), startBox = await project.start.boundingBox();
  expect(noteBox !== null && startBox !== null && noteBox.y + noteBox.height <= startBox.y).toBe(true);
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

test("How we work's Checks card says the same, and lists the CI steps Rovara could not read", async ({ page }) => {
  await coverage(page, { runnable: false, unread: [UNREAD, GITLAB] });
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  const panel = hww.card("2. Checks");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("check-no-checks")).toContainText(WORDS);
  await expect(panel.getByTestId("check-set-up-checks")).toHaveAttribute("href", /tab=setup/);
  await expect(panel.getByTestId("check-unread").getByRole("listitem")).toHaveText([UNREAD, GITLAB]);
  const dir = process.env["NEVER_UNVERIFIED_SHOT"];
  if (dir !== undefined) { await page.setViewportSize({ width: 1200, height: 1100 }); await panel.screenshot({ path: `${dir}/never-unverified-check-step.png` }); }
});

test("How we work's Checks card lists unread CI steps even when checks exist, and shows no warning then", async ({ page }) => {
  await coverage(page, { runnable: true, unread: [UNREAD] });
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  const panel = hww.card("2. Checks");
  await expect(panel.getByTestId("check-unread")).toContainText("one step in .github/workflows/ci.yml was not read");
  await expect(panel.getByTestId("check-no-checks")).toHaveCount(0);
});


