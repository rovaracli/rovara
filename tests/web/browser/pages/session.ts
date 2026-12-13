import { expect, type Locator, type Page } from "@playwright/test";
import { ROUTES } from "./routes.js";

/** Presses Start; the task opens in this same tab (one tab, no popup), on the session's task page (Code's task view; the pretend Code serves a started task none, so the page says so). */
export async function startsInThisTab(page: Page, press: () => Promise<void>): Promise<void> {
  await press();
  await page.waitForURL(SessionPage.SHARE_ADDRESS);
  await expect(taskView(page)).toBeVisible();
}

/** The session's task page: Code's task view, or its honest "can't show it" line. */
const taskView = (page: Page): Locator => page.getByTestId("task-view").or(page.getByTestId("task-view-unreadable")).first();

export class NewSessionPage {
  readonly heading: Locator;
  readonly project: Locator;
  readonly machine: Locator;
  readonly request: Locator;
  readonly start: Locator;
  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: "Give work", exact: true });
    this.project = page.getByRole("combobox", { name: /^Project: /u });
    this.machine = page.getByRole("combobox", { name: /^Machine: /u });
    this.request = page.getByRole("textbox", { name: "What should Rovara do?" });
    this.start = page.getByRole("button", { name: /^Start(?: session|,|$)/u });
  }

  async selectProject(name: string): Promise<void> {
    await this.project.click();
    await this.page.getByLabel("Search projects", { exact: true }).fill(name);
    await this.page.getByRole("option", { name, exact: true }).click();
  }
}

/** A task's page (the web app calls a task and its page a session). The older details page is deleted: this is Code's task view (or its honest "can't show it" line). */
export class SessionPage {
  readonly page: Page;
  readonly notFound: Locator;
  readonly loadError: Locator;
  constructor(page: Page) {
    this.page = page;
    this.notFound = page.getByTestId("not-found");
    this.loadError = page.getByTestId("load-error");
  }
  /** The address people share for a task (what Start opens). */
  static readonly SHARE_ADDRESS = /\/s\/(ses_[0-9a-z]{20})$/u;
  async open(sessionId: string): Promise<void> {
    await this.page.goto(ROUTES.session(sessionId));
  }
  /** The task's page opened: Code's task view (or its "can't show it" line), and no load error. */
  async expectOpened(): Promise<void> {
    await expect(taskView(this.page)).toBeVisible();
    await expect(this.loadError).toHaveCount(0);
  }
  /** The id in the address the page is on. */
  sessionIdFromAddress(): string {
    const match = SessionPage.SHARE_ADDRESS.exec(new URL(this.page.url()).pathname);
    if (match?.[1] === undefined) throw new Error(`Not on a task page: ${this.page.url()}`);
    return match[1];
  }
}
