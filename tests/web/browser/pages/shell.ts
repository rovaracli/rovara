import { expect, type Locator, type Page } from "@playwright/test";

/** The frame around every signed-in screen. */
export class ShellPage {
  readonly page: Page;
  readonly accountMenu: Locator;
  readonly accountSettings: Locator;
  readonly collapseSidebar: Locator;
  readonly expandSidebar: Locator;
  readonly workShortcut: Locator;
  readonly newSession: Locator;
  readonly workspaceNewSession: Locator;
  constructor(page: Page) {
    this.page = page;
    this.accountMenu = page.getByTestId("account-menu");
    this.accountSettings = page.getByRole("menuitem", { name: "Settings", exact: true });
    this.collapseSidebar = page.getByRole("button", { name: "Collapse sidebar" });
    this.newSession = page.getByRole("link", { name: "Give work", exact: true }).first();
    this.workspaceNewSession = page.getByRole("region", { name: "Workspace", exact: true }).getByRole("link", { name: "Give work", exact: true });
    this.expandSidebar = page.getByRole("button", { name: "Expand sidebar" });
    this.workShortcut = page.getByRole("navigation", { name: "Workspace shortcuts" }).getByRole("link", { name: "Tasks", exact: true });
  }
  /** Signed in as this person: their name is on the account menu. */
  async expectSignedInAs(name: string): Promise<void> {
    await expect(this.accountMenu.getByText(name, { exact: true })).toBeVisible();
  }
}

/** What a screen shows when Rovara Code cannot answer it (a route Code does not serve yet). */
export class UnavailablePage {
  readonly page: Page;
  readonly message: Locator;
  readonly loading: Locator;
  constructor(page: Page) {
    this.page = page;
    this.message = page.getByTestId("load-error");
    this.loading = page.getByRole("progressbar");
  }
  /** Within the expect timeout the screen stops loading and says plainly that Code does not offer this yet. */
  async expectNotAvailableYet(): Promise<void> {
    await expect(this.message).toBeVisible();
    // The agent directory has a forwarder now (L4-MF3): a Code that does not serve it answers 501 and Cloud words it as the directory's own sentence.
    await expect(this.message).toContainText(/Not available yet\.|isn't available on this Rovara yet/u);
    await expect(this.loading).toHaveCount(0);
  }
}
