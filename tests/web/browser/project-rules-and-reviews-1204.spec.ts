import { expect, test, type Page, type Route } from "./fixtures.js";
import { HowWeWorkPage, PROJECT } from "./pages/index.js";
import { howWeWorkView } from "../support/how-we-work-view.js";

// Release 2, Cloud parts: (1) How we work shows where each project rule is from (the repository's .rovara/playbook.yaml, or kept in Rovara), its repo, and where the two overlap; the file's rules are read only and
// only the rules kept in Rovara are edited. (2) The task page splits review results into Must fix and Notes, shows round two's Fixed / Not fixed with evidence, and says plainly when a task stopped with serious
// findings open. The pretend Code serves neither new field, so each spec answers the page's reads itself. `R2_SHOT_DIR` (set by hand) saves light-mode screenshots.
const SHOTS = process.env["R2_SHOT_DIR"];
const OVERLAP = "The repository's file and Rovara both give instructions here. The agent is told both; check they agree.";
const FILE = { source: "project", locked: false, from: "repo" }, kept = (id: string, over: Record<string, unknown> = {}) => ({ source: "project", locked: false, from: "app", id, ...over });
const KEPT = { version: 3, rules: [{ id: "r1", text: "Every change adds or updates a test." }, { id: "r2", text: "Use the api repo's own formatter.", stage: "build", repo: "api" }] };

async function light(page: Page): Promise<void> {
  await page.addInitScript(() => { try { localStorage.setItem("rovara.theme", "light"); } catch { /* none */ } });
  await page.emulateMedia({ colorScheme: "light" });
}
const json = (route: Route, body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
/** The project's overview as the pretend Code serves it, with the repositories and the person's right to change settings as the spec says. */
async function overview(page: Page, over: { repositories?: number; canEditSettings?: boolean }): Promise<void> {
  await page.route(`**/v1/web/projects/${PROJECT}/overview*`, async (route) => {
    const response = await route.fetch(), body = await response.json() as { project: { repositories: Array<Record<string, unknown>> }; you: Record<string, unknown> };
    const extra = Math.max(0, (over.repositories ?? 1) - body.project.repositories.length);
    for (let index = 0; index < extra; index++) body.project.repositories.push({ fullName: `example/service-${String(index + 2)}`, defaultBranch: "main" });
    if (over.canEditSettings !== undefined) body.you["canEditSettings"] = over.canEditSettings;
    await json(route, body);
  });
}
async function serveRules(page: Page, rules: { status: number; body: unknown } = { status: 200, body: KEPT }): Promise<Array<Record<string, unknown>>> {
  const saves: Array<Record<string, unknown>> = [];
  await page.route(`**/v1/web/projects/${PROJECT}/rules`, async (route) => {
    if (route.request().method() === "PUT") { saves.push(route.request().postDataJSON() as Record<string, unknown>);await json(route, { ...KEPT, version: 4 }); } else await json(route, rules.body, rules.status);
  });
  return saves;
}
async function serveHow(page: Page, over: Record<string, unknown> = {}): Promise<void> {
  const base = howWeWorkView();
  const stages = base.stages.map((stage) => stage.id === "build" ? { ...stage, knows: { ...stage.knows, instructions: [
    { value: "Run the repository's linter before finishing.", ...FILE },
    { value: "Use the api repo's own formatter.", ...kept("r2", { repo: "api" }) },
    { value: "Every change adds or updates a test.", ...kept("r1") },
  ] } } : stage);
  const view = { ...base, project: PROJECT, rules: [{ value: "Keep changes small.", ...FILE }, { value: "Every change adds or updates a test.", ...kept("r1") }], stages, overlaps: [{ scope: "project", note: OVERLAP }, { scope: "build", note: OVERLAP }], ...over };
  await page.route(`**/v1/web/projects/${PROJECT}/how-we-work`, (route) => json(route, view));
}
async function shot(page: Page, name: string, around: ReturnType<Page["locator"]>): Promise<void> {
  if (SHOTS === undefined) return;
  await page.setViewportSize({ width: 1440, height: 1100 });
  await around.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
}

test.describe("How we work: project rules by source", () => {
  test("the Rules card groups rules by where they come from, with who can change each group", async ({ page }) => {
    await light(page);
    await overview(page, { repositories: 2, canEditSettings: true });
    await serveHow(page);
    await serveRules(page);
    const hww = new HowWeWorkPage(page);
    await hww.open(PROJECT);
    const rules = hww.card("1. Rules");
    await expect(rules).toBeVisible();
    const repo = rules.locator('tr[data-origin="repo"]');
    await expect(repo).toContainText("Anyone, in the repo");
    await expect(repo).toContainText("Keep changes small.");
    const kept = rules.locator('tr[data-origin="app"]');
    await expect(kept).toContainText("Maintainers, here");
    await expect(kept).toContainText("Every change adds or updates a test.");
    await shot(page, "how-we-work-rules-by-source-light", rules);
  });

  test("a project admin edits the rules kept in Rovara and the save goes to Rovara's rules only", async ({ page }) => {
    await light(page);
    await overview(page, { repositories: 1, canEditSettings: true });
    await serveHow(page);
    const saves = await serveRules(page);
    const hww = new HowWeWorkPage(page);
    await hww.open(PROJECT);
    await page.getByRole("button", { name: "Edit rules" }).click();
    const editor = page.getByTestId("kept-rules-editor");
    await expect(editor.getByTestId("kept-rule-draft")).toHaveCount(2);
    await editor.getByRole("textbox", { name: "Rule 1" }).fill("Every change adds or updates a test, always.");
    await shot(page, "how-we-work-edit-rules-kept-in-rovara-light", editor);
    await editor.getByRole("button", { name: "Save rules" }).click();
    await expect(editor.getByTestId("kept-rules-saved")).toBeVisible();
    expect(saves).toHaveLength(1);
    expect(saves[0]).toMatchObject({ expectedVersion: 3, rules: [{ id: "r1", text: "Every change adds or updates a test, always." }, { id: "r2", stage: "build", repo: "api" }] });
  });

  test("a viewer reads every rule and can change none", async ({ page }) => {
    await light(page);
    await overview(page, { repositories: 2, canEditSettings: false });
    await serveHow(page);
    await serveRules(page);
    const hww = new HowWeWorkPage(page);
    await hww.open(PROJECT);
    const rules = hww.card("1. Rules");
    await expect(rules.locator('tr[data-origin="repo"]')).toBeVisible();
    await expect(page.getByRole("button", { name: /Edit/u })).toHaveCount(0);
    await shot(page, "how-we-work-viewer-read-only-light", rules);
  });
});
