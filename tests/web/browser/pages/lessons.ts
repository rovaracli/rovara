import { expect, type Locator, type Page } from "@playwright/test";
import { ROUTES } from "./routes.js";

/** The pretend Code's own address (the config's port), for its "lessons on or off" switch. */
export const FAKE_CODE_URL = `http://127.0.0.1:${process.env.ROVARA_E2E_CODE_PORT ?? "18790"}`;
/** Turns the pretend Code's lessons on or off (off: every lessons route answers "Lessons are off.", as Code does while its switch is off). */
export async function setLessons(page: Page, on: boolean): Promise<void> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/lessons`, { data: { on } });
  expect(answer.status()).toBe(200);
}

/** The lessons screens (DEC 231): the Work inbox's batch row and card, the project's Lessons page, and Lessons used on the task page. */
export class LessonsPage {
  readonly page: Page;
  readonly batch: Locator;
  readonly results: Locator;
  readonly learned: Locator;
  readonly used: Locator;
  readonly off: Locator;
  constructor(page: Page) {
    this.page = page;
    this.batch = page.getByTestId("lesson-batch");
    this.results = page.getByTestId("lesson-results");
    this.learned = page.getByTestId("lessons-page");
    this.used = page.getByTestId("lessons-used");
    this.off = page.getByTestId("lessons-off");
  }
  /** The batch row of a project in Work's table (its status chip says Needs you). */
  batchRow(project: string): Locator {
    return this.page.getByRole("region", { name: "Work list" }).locator(`button.rv-qp-row[data-batch="${project}"]`);
  }
  lesson(title: string): Locator {
    return this.batch.getByRole("article", { name: title });
  }
  async openWork(): Promise<void> {
    await this.page.goto(ROUTES.work);
  }
  /** The project's Lessons page (`/how-we-work/lessons`), on one of its four steps: noticed, waiting, in-use or removed. */
  async openHowWeWork(project: string, tab: "noticed" | "waiting" | "in-use" | "removed" = "in-use"): Promise<void> {
    await this.page.goto(`${ROUTES.project(project)}/how-we-work/lessons?tab=${tab}`);
  }
  /** "Browse by code area" is a quiet fold under the In use table: open it, then the tree of repositories and folders is on the page. */
  async openAreas(): Promise<Locator> {
    const areas = this.learned.getByTestId("areas");
    if (!(await areas.isVisible())) await this.learned.getByText("Browse by code area").click();
    return areas;
  }
  /** "Where Rovara learns from" is a quiet fold in the Noticed step: open it, then its list is on the page. */
  async openSources(): Promise<Locator> {
    const sources = this.learned.getByTestId("learning-sources");
    await this.page.getByRole("tab", { name: /^Noticed/u }).click();
    if (!(await sources.isVisible())) await this.learned.getByText(/^Where Rovara learns from/u).click();
    return sources;
  }
  async openTask(taskId: string): Promise<void> {
    // The older details page, which lists the lessons used; a task's own address now opens the task page (12-12), so this goes by the page's own address.
    await this.page.goto(ROUTES.session(taskId) + "?view=details&legacy=1");
  }
}
