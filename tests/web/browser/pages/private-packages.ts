import { expect, type Locator, type Page } from "@playwright/test";
import { FAKE_CODE_URL } from "./lessons.js";
import { ROUTES } from "./routes.js";

type Row = { host?: string; state?: "set" | "being_removed"; revision?: number; scopes?: string[]; setAt?: string; removedAt?: string };
/** The pretend Code's package tokens: `reset` (nothing connected), `off` (answers its unknown-route 404), or a preset status line (for GitHub Packages, or for the `host` the row names). */
export async function setPackageRegistries(page: Page, change: { reset: true } | { off: true } | { row: Row }): Promise<void> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/package-registries`, { data: change });
  expect(answer.ok()).toBe(true);
}

/** Admin, Connections, "Private packages". */
export class PrivatePackagesCard {
  readonly page: Page;
  readonly card: Locator;
  readonly state: Locator;
  constructor(page: Page) {
    this.page = page;
    this.card = page.getByTestId("private-packages");
    this.state = page.getByTestId("private-packages-state");
  }
  async open(): Promise<void> {
    await this.page.goto(ROUTES.admin.connections);
    await expect(this.card).toBeVisible();
  }
  get token(): Locator { return this.card.getByLabel("GitHub token"); }
  get npmToken(): Locator { return this.card.getByLabel("npm token"); }
  /** One registry's row (GitHub Packages: `npm.pkg.github.com`, npmjs.com: `registry.npmjs.org`). */
  row(host: string): Locator { return this.card.getByTestId(`private-packages-row-${host}`); }
  get addAnother(): Locator { return this.card.getByTestId("private-packages-add-toggle"); }
  get registryPicker(): Locator { return this.card.getByLabel("Registry", { exact: true }); }
  get scopes(): Locator { return this.card.getByRole("combobox", { name: "npm scopes" }); }
  button(name: string): Locator { return this.card.getByRole("button", { name, exact: true }); }
  async fill(token: string, scope: string, field: Locator = this.token): Promise<void> {
    await field.fill(token);
    await this.scopes.fill(scope);
    await this.scopes.press("Enter");
  }
}
