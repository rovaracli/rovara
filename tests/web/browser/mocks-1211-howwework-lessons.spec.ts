// Mocks 12-11 frames 06 (How we work) and 07 (Lessons) in a real browser, on the pretend Code (project "web": approved, proposed and retired lessons, skills, rule versions).
// The how-we-work view is answered here with the fields Code lane M has not shipped yet (languages found, playbook repo, a rule's file and the lesson it came from), so the picture shows the
// page as the mock draws it; with those fields missing the page leaves each part out (tests/web/mocks-1211-howwework.test.ts). With MOCKS_SHOTS_DIR set the screens are kept as pictures.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page, type Route } from "./fixtures.js";
import { HowWeWorkPage, LessonsPage, PROJECT } from "./pages/index.js";
import { mockShot } from "./pages/mocks-shot.js";
import { howWeWorkView } from "../support/how-we-work-view.js";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
async function violations(page: Page): Promise<string[]> {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run(context: string): Promise<{ violations: { id: string; nodes: { target: unknown }[] }[] }> } };
    return (await axe.run("main")).violations.map(violation => `${violation.id}: ${JSON.stringify(violation.nodes.map(node => node.target))}`);
  });
}
const json = (route: Route, body: unknown) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
const own = (value: string, over: Record<string, unknown> = {}) => ({ value, source: "project", locked: false, ...over });
/** The view with the rules grouped five ways and the not-yet-shipped fields Code lane M will add. */
async function serveRichView(page: Page): Promise<void> {
  const base = howWeWorkView(), instructions = base.stages.flatMap(stage => stage.knows.instructions).length;
  expect(instructions).toBeGreaterThan(0);
  const view = { ...base, project: PROJECT, languagesFound: ["Python 3.12", "pytest", "ruff", "TypeScript"], playbookRepo: "acme/playbook", defaultsNotUsed: ["Go"], rules: [
    own("Use pytest for tests.", { from: "repo", file: ".rovara/playbook.yaml" }), own("Keep changes small. One reason per pull request.", { from: "repo" }),
    { value: "Every pull request links its issue.", source: "company", locked: true, lockedBy: "company" }, { value: "Follow PEP 8 and run ruff before finishing.", source: "rovara", locked: false },
    own("Name the check you ran in the pull request.", { from: "app", id: "r1" }), own("Log a request id with every error.", { from: "app", id: "r2", fromLesson: { title: "Log request ids", day: "Nov 18" } }),
  ] };
  await page.route(`**/v1/web/projects/${PROJECT}/how-we-work`, route => json(route, view));
}

test("How we work: four numbered parts, then one card for each, with the rules grouped by where they come from", async ({ page }) => {
  await serveRichView(page);
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await expect(hww.heading).toBeVisible();
  for (const name of ["1. Rules", "2. Checks", "3. Lessons", "4. Skills"] as const) await expect(hww.card(name)).toBeVisible();
  await expect(hww.strip.getByRole("link")).toHaveCount(4);
  const rules = hww.card("1. Rules");
  await expect(rules.getByTestId("rules-found")).toContainText("Rovara found: Python 3.12, pytest, ruff, TypeScript");
  for (const [origin, who] of [["repo", "Anyone, in the repo"], ["company", "Company admins"], ["defaults", "Maintainers, here"], ["app", "Maintainers, here"], ["lesson", "Maintainers, here"]] as const) {
    const line = rules.locator(`tr[data-origin="${origin}"]`);
    await expect(line).toContainText(who);
  }
  await expect(rules.getByTestId("defaults-unused")).toContainText("Rovara's Go defaults are not used here");
  await expect(rules.locator('tr[data-origin="company"]')).toContainText("Playbook repo: acme/playbook");
  await expect(hww.card("3. Lessons").getByRole("link", { name: "Open lessons" })).toHaveAttribute("href", `/app/projects/${PROJECT}/how-we-work/lessons`);
  await mockShot(page, "f06-how-we-work");
});

test("How we work on the plain view: parts Code has not sent are left out, not made up", async ({ page }) => {
  await page.route(`**/v1/web/projects/${PROJECT}/how-we-work`, route => json(route, { ...howWeWorkView(), project: PROJECT }));
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await expect(hww.card("1. Rules")).toBeVisible();
  await expect(page.getByTestId("rules-found")).toHaveCount(0);
  await expect(page.getByTestId("defaults-unused")).toHaveCount(0);
});

test("a skill opens below the cards from Open skills, and the way back is one link", async ({ page }) => {
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await hww.card("4. Skills").getByRole("link", { name: "Open skills" }).click();
  await expect(page).toHaveURL(/how-we-work#skills$/u);
  await expect(page.getByRole("region", { name: "Skills" }).getByRole("link", { name: "Back to How we work" })).toBeVisible();
  await page.getByRole("link", { name: "Back to How we work" }).click();
  await expect(hww.card("4. Skills")).toBeVisible();
});

test("History lists what changed from data Code already serves, and says model changes are not listed yet", async ({ page }) => {
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await expect(hww.history.getByRole("list", { name: "What changed" })).toHaveCount(0);
  await hww.history.getByRole("button", { name: "Show history" }).click();
  const list = hww.history.getByRole("list", { name: "What changed" });
  await expect(list.getByRole("listitem").first()).toBeVisible();
  await expect(hww.history).toContainText("Changes to AI models are not listed here yet.");
  await hww.history.getByRole("button", { name: "Hide history" }).click();
  await expect(list).toHaveCount(0);
});

test("the weekly summary of lessons is a control in Settings, under Notifications, not on the Lessons page", async ({ page }) => {
  await page.goto(`/app/projects/${PROJECT}?tab=settings`);
  await expect(page.getByRole("heading", { level: 2, name: "Notifications" })).toBeVisible();
  await expect(page.getByTestId("weekly-summary")).toContainText("Weekly lessons summary");
  await new LessonsPage(page).openHowWeWork(PROJECT, "waiting");
  await expect(page.getByText("Weekly lessons summary")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Project settings, Notifications" })).toBeVisible();
});

test("the Settings tab links to How we work, and the old addresses open the new pages", async ({ page }) => {
  await page.goto(`/app/projects/${PROJECT}?tab=settings`);
  await expect(page.getByRole("link", { name: "Open How we work" })).toHaveAttribute("href", `/app/projects/${PROJECT}/how-we-work`);
  await page.goto(`/app/projects/${PROJECT}?tab=skills`);
  await expect(page).toHaveURL(/how-we-work#skills$/u);
  await page.goto(`/app/projects/${PROJECT}?tab=how-we-work&view=history`);
  await expect(page).toHaveURL(/how-we-work#history$/u);
});

test("Lessons: four steps, Waiting for you first, a card with Approve, Edit and Reject, and the step stays in the address", async ({ page }) => {
  const lessons = new LessonsPage(page);
  await page.goto(`/app/projects/${PROJECT}/how-we-work/lessons`);
  await expect(page.getByRole("heading", { level: 1, name: "Lessons" })).toBeVisible();
  await expect(lessons.learned.getByRole("tab")).toHaveCount(4);
  await expect(lessons.learned.getByRole("tab", { name: /^Waiting for you/u })).toHaveAttribute("aria-selected", "true");
  const cards = lessons.learned.getByRole("list", { name: "Lessons waiting for you" });
  await expect(cards).toBeVisible();
  const first = cards.getByRole("article").first();
  for (const name of ["Approve", "Edit", "Reject"]) await expect(first.getByRole("button", { name: new RegExp("^" + name + ":", "u") })).toBeVisible();
  await expect(first.getByTestId("lesson-meta")).toContainText(/needs one (more person|maintainer)/u);
  await expect(lessons.learned.getByRole("switch", { name: "Learning is on" })).toBeChecked();
  await mockShot(page, "f07-lessons");
  await lessons.learned.getByRole("tab", { name: /^In use/u }).click();
  await expect(page).toHaveURL(/tab=in-use/u);
  const table = lessons.learned.getByRole("table", { name: "Lessons in use" });
  await expect(table.getByRole("columnheader", { name: "Helped" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Marked wrong" })).toBeVisible();
  await lessons.learned.getByRole("tab", { name: /^Removed/u }).click();
  await expect(lessons.learned.getByRole("list", { name: "Removed lessons" })).toBeVisible();
});

test("Lessons: Reject and Edit open their form first and send nothing until the person confirms", async ({ page }) => {
  const writes: string[] = [];
  page.on("request", request => { if (request.method() !== "GET" && request.url().includes("/lessons")) writes.push(request.method() + " " + new URL(request.url()).pathname); });
  await page.goto(`/app/projects/${PROJECT}/how-we-work/lessons?tab=waiting`);
  const first = page.getByRole("list", { name: "Lessons waiting for you" }).getByRole("article").first();
  await first.getByRole("button", { name: /^Reject:/u }).click();
  await expect(first.getByRole("button", { name: "Reject lesson" })).toBeDisabled();
  await first.getByRole("button", { name: "Cancel" }).click();
  await first.getByRole("button", { name: /^Edit:/u }).click();
  await expect(first.getByLabel("Title")).toBeVisible();
  await first.getByRole("button", { name: "Cancel" }).click();
  expect(writes).toEqual([]);
});

for (const scheme of ["light", "dark"] as const) {
  test(`How we work and Lessons have no accessibility violations in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await serveRichView(page);
    const hww = new HowWeWorkPage(page);
    await hww.open(PROJECT);
    await expect(hww.card("1. Rules")).toBeVisible();
    await expect(hww.card("3. Lessons")).toBeVisible();
    expect(await violations(page), "how we work").toEqual([]);
    for (const tab of ["waiting", "in-use", "removed", "noticed"] as const) {
      await new LessonsPage(page).openHowWeWork(PROJECT, tab);
      await expect(page.getByTestId("lessons-page")).toBeVisible();
      await expect(page.getByRole("tab", { selected: true })).toBeVisible();
      expect(await violations(page), "lessons " + tab).toEqual([]);
    }
  });
}
