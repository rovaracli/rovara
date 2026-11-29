import { expect, type Locator, type Page } from "@playwright/test";
import { FAKE_CODE_URL } from "./lessons.js";
import { ROUTES } from "./routes.js";

/** Sets a project's setup checklist on the pretend Code (none, running, ready or failed) and clears its skipped rows (guided onboarding PR 9). The setup run itself has no screen any more: only the checklist's rows read it. */
export async function setSetupRun(page: Page, project: string, status: "none" | "running" | "ready" | "failed", approved = false): Promise<void> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/setup-run`, { data: { project, status, ...(approved ? { approved: true } : {}) } });
  expect(answer.status()).toBe(200);
}

/** The project setup checklist on the project's page, Project settings, and Home's "Finish setting up" card (guided onboarding PR 9). */
export class SetupChecklistPage {
  readonly page: Page;
  readonly checklist: Locator;
  readonly progress: Locator;
  readonly settings: Locator;
  readonly homeCard: Locator;
  constructor(page: Page) {
    this.page = page;
    this.checklist = page.getByTestId("project-checklist");
    this.progress = page.getByTestId("checklist-progress");
    this.settings = page.getByTestId("project-settings");
    this.homeCard = page.getByTestId("home-finish-setup");
  }
  row(name: string): Locator { return this.page.getByTestId(`checklist-row-${name}`); }
  skip(name: string): Locator { return this.page.getByTestId(`checklist-skip-${name}`); }
  async open(project: string): Promise<void> {
    await this.page.goto(ROUTES.project(project));
    await expect(this.checklist).toBeVisible();
  }
  async openSettings(project: string): Promise<void> {
    await this.page.goto(`${ROUTES.project(project)}?tab=settings`);
    await expect(this.settings).toBeVisible();
  }
}

/** The "Also set up" section of the project's Settings tab: the eval check, the AI eval line, browser testing and the wiki build. */
export class AlsoSetUpPage {
  readonly page: Page;
  readonly section: Locator;
  constructor(page: Page) {
    this.page = page;
    this.section = page.getByTestId("settings-also");
  }
  async open(project: string): Promise<void> {
    await this.page.goto(`${ROUTES.project(project)}?tab=settings`);
    await expect(this.section).toBeVisible();
  }
}
