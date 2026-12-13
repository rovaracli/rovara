import { expect, type Locator, type Page } from "@playwright/test";
import { ROUTES } from "./routes.js";

/** Work (boards 2c and 2f): every task as one row of a table; a row opens the task's page (the peek is deleted). */
export class WorkPage {
  readonly page: Page;
  readonly root: Locator;
  readonly list: Locator;
  readonly rows: Locator;
  readonly filters: Locator;
  readonly filterBar: Locator;
  readonly search: Locator;
  readonly showSearch: Locator;
  readonly loadError: Locator;
  readonly empty: Locator;
  readonly notConnected: Locator;
  constructor(page: Page) {
    this.page = page;
    this.root = page.getByTestId("work");
    this.list = page.getByRole("region", { name: "Work list" });
    // A row is the table row's own button: a task, or a project's lesson batch.
    this.rows = this.list.locator("button.rv-qp-row");
    this.filters = this.list.getByRole("group", { name: "Filter work" });
    this.filterBar = this.list.locator(".rv-qp-tabs");
    this.search = this.root.getByRole("searchbox", { name: "Search work" });
    this.showSearch = this.root.getByRole("button", { name: "Show search" });
    this.loadError = page.getByTestId("load-error");
    this.empty = page.getByTestId("work-empty");
    this.notConnected = page.getByTestId("not-connected");
  }
  async open(task?: string): Promise<void> {
    await this.page.goto(task === undefined ? ROUTES.work : `${ROUTES.work}?task=${task}`);
  }
  /** Work loaded: the list has rows, with no error and nothing still loading. */
  async expectLoaded(): Promise<void> {
    await expect(this.root).toBeVisible();
    await expect(this.rows.first()).toBeVisible();
    await expect(this.loadError).toHaveCount(0);
    await expect(this.list.getByRole("progressbar")).toHaveCount(0);
  }
  /** The table row of a task, with its status chip (the table has no groups; the chip says who owns the next move). */
  tableRow(title: string): Locator {
    return this.list.getByRole("row").filter({ hasText: title });
  }
  status(title: string, status: string): Locator {
    return this.tableRow(title).getByRole("img", { name: status, exact: true });
  }
  rowByTitle(title: string): Locator {
    return this.rows.filter({ hasText: title });
  }
}
