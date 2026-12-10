import { expect, type Locator, type Page } from "@playwright/test";
import { ROUTES } from "./routes.js";

/** Today (one-plan 7.4): "Needs you", Working and Recently done, from Code's task view on one list read. */
export class HomePage {
  readonly page: Page;
  readonly root: Locator;
  readonly loadError: Locator;
  readonly needsYou: Locator;
  readonly empty: Locator;
  constructor(page: Page) {
    this.page = page;
    this.root = page.getByTestId("today");
    this.loadError = page.getByTestId("today-error");
    this.needsYou = page.getByTestId("today-needs-you");
    this.empty = page.getByTestId("today-needs-you-empty");
  }
  async open(): Promise<void> {
    await this.page.goto(ROUTES.home);
  }
  /** Today rendered: its "Needs you" list (or its empty line) is on screen and it did not end in a load error. */
  async expectLoaded(): Promise<void> {
    await expect(this.root).toBeVisible();
    await expect(this.needsYou).toBeVisible();
    await expect(this.loadError).toHaveCount(0);
  }
}
