import type { Locator, Page } from "@playwright/test";
import { ROUTES } from "./routes.js";

/** The project's How we work page (mocks 12-11 frame 06): a strip of four numbered parts, then one card for each (Rules, Checks, Lessons, Skills), then History. */
export class HowWeWorkPage {
  readonly heading: Locator;
  readonly strip: Locator;
  readonly history: Locator;
  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1, name: "How we work" });
    this.strip = page.getByRole("navigation", { name: "The four parts" });
    this.history = page.getByTestId("history");
  }
  /** One card by its heading: "1. Rules", "2. Checks", "3. Lessons" or "4. Skills". */
  card(name: "1. Rules" | "2. Checks" | "3. Lessons" | "4. Skills"): Locator {
    return this.page.getByRole("region", { name });
  }
  /** The page's own address; `search` is anything after it, for example `#skills`. */
  async open(project: string, search = ""): Promise<void> {
    await this.page.goto(`${ROUTES.project(project)}/how-we-work${search}`);
  }
}
