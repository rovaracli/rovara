import { expect, type Locator, type Page } from "@playwright/test";
import { ROUTES } from "./routes.js";

/** Presses Start; the task opens in this same tab (one tab, no popup), on the session's live page. */
export async function startsInThisTab(page: Page, press: () => Promise<void>): Promise<void> {
  await press();
  await page.waitForURL(SessionPage.SHARE_ADDRESS);
  await expect(page.getByTestId("session-stream")).toBeVisible();
}

export class NewSessionPage {
  readonly heading: Locator;
  readonly project: Locator;
  readonly machine: Locator;
  readonly request: Locator;
  readonly start: Locator;
  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: "New session", exact: true });
    this.project = page.getByRole("combobox", { name: /^Project: /u });
    this.machine = page.getByRole("combobox", { name: /^Machine: /u });
    this.request = page.getByRole("textbox", { name: "What should Rovara Code do?" });
    this.start = page.getByRole("button", { name: /^Start(?: session|,)/u });
  }

  async selectProject(name: string): Promise<void> {
    await this.project.click();
    await this.page.getByLabel("Search projects", { exact: true }).fill(name);
    await this.page.getByRole("option", { name, exact: true }).click();
  }
}

/** A task's page (the web app calls a task and its page a session). */
export class SessionPage {
  readonly page: Page;
  readonly header: Locator;
  readonly title: Locator;
  readonly status: Locator;
  readonly notFound: Locator;
  readonly loadError: Locator;
  /** The task page's pane (the same pane as Work's, at full width). */
  readonly pane: Locator;
  readonly stepRail: Locator;
  readonly backToWork: Locator;
  readonly steerBox: Locator;
  readonly more: Locator;
  constructor(page: Page) {
    this.page = page;
    this.header = page.getByTestId("session-header");
    this.title = page.getByTestId("session-title");
    this.status = page.getByTestId("session-status");
    this.notFound = page.getByTestId("not-found");
    this.loadError = page.getByTestId("load-error");
    this.pane = page.getByRole("article", { name: /^Task: / });
    this.stepRail = page.getByRole("list", { name: "Steps of this task" });
    this.backToWork = page.getByTestId("session-header").getByRole("link", { name: "Work", exact: true });
    this.steerBox = page.getByRole("form", { name: /^Steer / });
    this.more = page.getByTestId("task-page").locator("details.rv-task-more");
  }
  /** A step of the rail (Request, Spec, Build, Proof, Pull request). */
  step(label: string): Locator {
    return this.stepRail.getByRole("button", { name: new RegExp(`^${label}`, "u") });
  }
  /** The decision card: "Your decision" and the other kinds' headings. */
  decision(name = "Your decision"): Locator {
    return this.pane.getByRole("region", { name, exact: true });
  }
  /** The task's one page (the live stream); its stage row opens each stage's work in the side panel. */
  get stream(): Locator { return this.page.getByTestId("session-stream"); }
  /** From the task's one page to the older details page, which stays reachable by its own address (`&legacy=1`) until it is removed (no change when already there). */
  async details(): Promise<void> {
    // Either view first: a task opened by its own id (no session) is already the task page.
    await expect(this.page.getByTestId("task-page").or(this.stream).first()).toBeVisible();
    if (await this.page.getByTestId("task-page").count() > 0) return;
    const address = new URL(this.page.url());
    await this.page.goto(address.pathname + "?view=details&legacy=1");
    await expect(this.page.getByTestId("task-page")).toBeVisible();
  }
  /** The stage row under the Now bar, and one of its stages. */
  get stageRow(): Locator { return this.page.getByTestId("stage-row"); }
  stage(label: string): Locator { return this.stageRow.getByRole("tab", { name: new RegExp(`^${label}`, "u") }); }
  /** The Now bar: the one current decision, or what Rovara is doing. */
  get nowBar(): Locator { return this.page.getByTestId("session-dock"); }
  /** The side panel the selected stage opens. */
  get panel(): Locator { return this.page.getByRole("complementary", { name: "About this session" }); }
  /** Open the rebuilt page's disclosure before driving its existing controls. */
  async openSection(name: string): Promise<void> {
    await this.details();
    const section = this.page.getByTestId("task-page").locator("details").filter({ has: this.page.locator("summary strong", { hasText: new RegExp(`^${name}$`, "u") }) }).first();
    if (await section.getAttribute("open") === null) await section.locator(":scope > summary").click();
  }
  async selectStep(label: string): Promise<void> {
    await this.openSection("Plan and changes");
    await this.step(label).click();
  }
  async taskAction(name: string): Promise<void> {
    await this.details();
    await this.page.getByRole("button", { name: "Task actions", exact: true }).click();
    await this.page.getByRole("menuitem", { name, exact: true }).click();
  }
  /** A task's page by its own id (any task the person can read, whether or not Cloud started it). */
  async openTask(taskId: string): Promise<void> {
    await this.page.goto(ROUTES.session(taskId));
  }
  /** The address people share for a task (what Start opens). */
  static readonly SHARE_ADDRESS = /\/s\/(ses_[0-9a-z]{20})$/u;
  async open(sessionId: string): Promise<void> {
    await this.page.goto(ROUTES.session(sessionId));
  }
  /** The task's page loaded with this title and a status, and no load error. */
  async expectLoaded(title: string): Promise<void> {
    await expect(this.title).toHaveText(title);
    await expect(this.status).toBeVisible();
    await expect(this.loadError).toHaveCount(0);
  }
  /** The id in the address the page is on. */
  sessionIdFromAddress(): string {
    const match = SessionPage.SHARE_ADDRESS.exec(new URL(this.page.url()).pathname);
    if (match?.[1] === undefined) throw new Error(`Not on a task page: ${this.page.url()}`);
    return match[1];
  }
}

/** The People panel on a task's page (web task channel K3): the list, the add form and the confirm step. */
export class PeoplePanel {
  readonly page: Page;
  readonly panel: Locator;
  readonly rows: Locator;
  readonly waiting: Locator;
  readonly message: Locator;
  constructor(page: Page) {
    this.page = page;
    this.panel = page.getByTestId("people-panel");
    this.rows = this.panel.getByTestId("people-row");
    this.waiting = this.panel.getByTestId("people-waiting");
    this.message = this.panel.getByTestId("people-message");
  }
  async open(): Promise<void> {
    await new SessionPage(this.page).details();
    const section = this.page.getByTestId("task-page").locator("details.rv-task-section").filter({ has: this.panel });
    if (await section.getAttribute("open") === null) await section.locator(":scope > summary").click();
    await this.panel.locator("summary").click();
    await expect(this.rows.first()).toBeVisible();
  }
  row(name: string): Locator {
    return this.rows.filter({ hasText: name });
  }
  roleOf(name: string): Locator {
    return this.panel.getByRole("combobox", { name: `Role for ${name}` });
  }
}
