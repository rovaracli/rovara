import { expect, type Locator, type Page } from "@playwright/test";
import { ROUTES } from "./routes.js";
import { startsInNewTab } from "./session.js";

/** A project's page, where work is started. */
export class ProjectPage {
  readonly page: Page;
  readonly text: Locator;
  readonly start: Locator;
  readonly startError: Locator;
  readonly newSession: Locator;
  readonly sessionPicker: Locator;
  constructor(page: Page) {
    this.page = page;
    this.text = page.getByTestId("start-work-text");
    this.start = page.getByTestId("start-work-submit");
    this.startError = page.getByTestId("start-work-error");
    this.newSession = page.getByRole("button", { name: "New session", exact: true });
    this.sessionPicker = page.getByRole("dialog", { name: "New session" });
  }
  async open(project: string): Promise<void> {
    await this.page.goto(ROUTES.project(project));
    await expect(this.text).toBeVisible();
  }
  /**
   * Describe the work and press Start. The task's session opens in a new tab (its live stream) and this page says so; the new tab is checked and closed,
   * and this page follows its "Open it here" link, so the spec goes on in the same tab.
   */
  async startWork(description: string): Promise<void> {
    await this.text.fill(description);
    await expect(this.start).toBeEnabled();
    await startsInNewTab(this.page, () => this.start.click());
  }
}
