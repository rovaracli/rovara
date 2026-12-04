import type { Locator, Page } from "@playwright/test";
import { ROUTES } from "./routes.js";

/** The project's How we work page: the task pipeline (a rail of seven steps and the open step's panel), then what Rovara has learned. */
export class HowWeWorkPage {
  readonly rail: Locator;
  readonly steps: Locator;
  readonly heading: Locator;
  /** What Rovara has learned here: the band under the pipeline, its four columns, and History. */
  readonly learned: Locator;
  readonly history: Locator;
  constructor(private readonly page: Page) {
    this.rail = page.getByRole("navigation", { name: "Steps of a task" });
    this.steps = this.rail.getByRole("listitem");
    this.heading = page.getByRole("heading", { level: 2, name: "How a task runs here" });
    this.learned = page.getByTestId("learned");
    this.history = page.getByTestId("history");
  }
  /** One of the band's columns: Noticed, Proposed, In use or Skills. */
  column(name: "Noticed" | "Proposed" | "In use" | "Skills"): Locator {
    return this.learned.getByRole("group", { name: new RegExp(`^${name}`, "u") });
  }
  step(name: string): Locator {
    return this.rail.getByRole("link", { name, exact: true });
  }
  panel(heading: string): Locator {
    return this.page.getByRole("region", { name: heading });
  }
  /** `search` is the part after the project's address, for example `?tab=how-we-work&step=build` or an old `?tab=how-we-work&view=models`. */
  async open(project: string, search = "?tab=how-we-work"): Promise<void> {
    await this.page.goto(`${ROUTES.project(project)}${search}`);
  }
}
