import { expect, type Locator, type Page } from "@playwright/test";
import { FAKE_CODE_URL } from "./lessons.js";
import { PROJECT, ROUTES } from "./routes.js";

type Row = Record<string, unknown>;
/** Sets a project's pretend Environment on the pretend Code: its rows (as Code serves them), the scan answer per repository, and the failures of the read or the save. Nothing given puts the defaults back (every repository not set up, no scan). */
export async function setEnvironment(page: Page, options: { repos?: Row[]; scans?: Record<string, { status?: number; body: unknown }>; failRead?: { status: number; code: string; message: string }; failPut?: { status: number; code: string; message: string }; failStart?: { status: number; code: string; message: string }; run?: Row; afterStart?: Row; startAnswer?: Row; messageAnswer?: { status: number; body: unknown }; journal?: unknown } = {}, project = PROJECT): Promise<void> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/environment`, { data: { project, ...options } });
  expect(answer.status()).toBe(200);
}
/** The saves that reached the pretend Code, oldest first. */
export async function environmentSaves(page: Page, project = PROJECT): Promise<Array<{ repo: string; body: unknown; person: string }>> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/environment`, { data: { project, read: true } });
  return ((await answer.json()) as { puts: Array<{ repo: string; body: unknown; person: string }> }).puts;
}
/** The Get ready run's starts and stops, and the messages to it, that reached the pretend Code. */
export async function environmentRunCalls(page: Page, project = PROJECT): Promise<{ starts: unknown[]; stops: unknown[]; messages: Array<{ session: string; body: unknown; person: string }> }> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/environment`, { data: { project, read: true } });
  return (await answer.json()) as { starts: unknown[]; stops: unknown[]; messages: Array<{ session: string; body: unknown; person: string }> };
}
/** A saved revision as Code serves it. */
export const savedRow = (repo: string, revision: number, install: string[]): Row => ({
  repo, state: "set_up", current: { repo, revision, parent: revision - 1, repoUrl: `https://github.com/example/${repo}`, digest: "a".repeat(64), savedAt: "2026-11-29T12:00:00.000Z", savedBy: { kind: "person", id: "p" }, via: "person",
    install: install.map((text) => ({ text, source: { kind: "person" } })), checks: [{ id: "unit", label: "Unit tests", text: "npm test", kind: "test", source: { kind: "person" } }] },
});

/** The project's Environment tab. */
export class EnvironmentPage {
  readonly page: Page;
  readonly tab: Locator;
  readonly headline: Locator;
  readonly editor: Locator;
  readonly text: Locator;
  readonly save: Locator;
  readonly suggest: Locator;
  readonly getReady: Locator;
  readonly run: Locator;
  constructor(page: Page) {
    this.page = page;
    this.tab = page.getByTestId("environment-tab");
    this.headline = page.getByTestId("environment-headline");
    this.editor = page.getByTestId("install-editor");
    this.text = page.getByTestId("install-text");
    this.save = page.getByTestId("install-save");
    this.suggest = page.getByTestId("install-suggest");
    this.getReady = page.getByTestId("environment-get-ready");
    this.run = page.getByTestId("run-panel");
  }
  async open(project = PROJECT): Promise<void> { await this.page.goto(`${ROUTES.project(project)}?tab=environment`); await expect(this.headline).toBeVisible(); }
  row(repo: string): Locator { return this.page.getByTestId(`environment-repo-${repo}`); }
  openScript(repo: string): Locator { return this.page.getByTestId(`environment-open-${repo}`); }
}

/** Sets a project's pretend secrets on the pretend Code (names with their state and revision; never a value), or makes the read fail. Nothing given empties the list. */
export async function setProjectSecrets(page: Page, options: { list?: Array<{ name: string; state: "set" | "being_removed" | "not_set"; revision: number; setAt?: string }>; failRead?: { status: number; code: string; message: string } } = {}, project = PROJECT): Promise<void> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/project-secrets`, { data: { project, ...options } });
  expect(answer.status()).toBe(200);
}
/** The secret writes (Add, Replace, Remove) that reached the pretend Code, oldest first. */
export async function projectSecretWrites(page: Page, project = PROJECT): Promise<Array<{ method: string; name: string; body: Record<string, unknown>; person: string }>> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/project-secrets`, { data: { project, read: true } });
  return ((await answer.json()) as { writes: Array<{ method: string; name: string; body: Record<string, unknown>; person: string }> }).writes;
}

/**
 * At 390 CSS pixels wide nothing is wider than the screen: the page does not scroll sideways, and no element reaches past the right edge unless a scrolling box of its own (a table wrapper) holds it. Returns the width to 1280 after.
 * `within`: a test id to check inside (the whole page when absent).
 */
export async function expectFitsNarrow(page: Page, within?: string): Promise<void> {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.waitForTimeout(200);
  const wide = await page.evaluate((scope) => {
    const limit = window.innerWidth + 1, found: string[] = [];
    if (document.documentElement.scrollWidth > limit) found.push(`page scrolls sideways: ${String(document.documentElement.scrollWidth)} > ${String(window.innerWidth)}`);
    const root = scope === undefined ? document.body : document.querySelector(`[data-testid="${scope}"]`) ?? document.body;
    const scrolls = (el: Element | null) => { for (let up = el; up !== null && up !== document.body; up = up.parentElement) { const x = getComputedStyle(up).overflowX; if (x === "auto" || x === "scroll" || x === "hidden") return true; } return false; };
    for (const el of root.querySelectorAll("*")) {
      const box = el.getBoundingClientRect();
      if (box.width > 0 && box.right > limit && !scrolls(el.parentElement)) found.push(`${el.tagName.toLowerCase()}${el.getAttribute("data-testid") === null ? "" : `[${el.getAttribute("data-testid")!}]`} reaches ${String(Math.round(box.right))}`);
    }
    return found.slice(0, 5);
  }, within);
  expect(wide).toEqual([]);
  await page.setViewportSize({ width: 1280, height: 900 });
}
