import { expect, test } from "@playwright/test";
import { PROJECT, ProjectPage } from "./pages/index.js";

// Batch 1204U: opens every side-panel tab (Requirements, Design, Plan) and the details-page sections and keeps a screenshot of each under test-results.
// The pretend Code keeps no documents, so the session says the task kept them and the page's document reads are given a plan, a design and requirements.
const doc = (name: string, title: string, version = 1) => ({
  taskId: "x", document: name, version, approved: true, current: true, versions: [1], summary: { headline: title, checks: [{ id: "unit", does: "runs the retry tests", direction: "fails before the change", proves: ["claim 1"] }] },
  requirements: [{ id: "1", title: "Payments that time out are retried.", criteria: [{ id: "1", when: "", then: "Payments that time out are retried.", taskIds: [] }] }],
  notChanging: ["The refund flow stays as it is."], files: ["src/retry.ts"], risks: [], cited: [],
});
const artifacts = ["requirements", "design", "plan"].map((type, index) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: "2026-12-04T12:00:00.000Z" }));

test("each side panel tab and details section opens and shows its document", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = (await response.json()) as { session: { body: { task: { workflow?: Record<string, unknown> } } } };
    const task = body.session.body.task;
    task.workflow = { ...(task.workflow ?? {}), artifacts };
    await route.fulfill({ response, json: body });
  });
  for (const name of ["requirements", "design", "plan"]) await page.route(new RegExp("/tasks/[^/]+/documents/" + name + "$", "u"), (route) => route.fulfill({ json: doc(name, "Retry failed payments") }));
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(`Task views ${String(Date.now())}`);
  const url = page.url();
  for (const tab of ["Requirements", "Design", "Plan"]) {
    const entry = page.getByRole("button", { name: tab, exact: true }).or(page.getByRole("tab", { name: tab, exact: true })).or(page.getByRole("link", { name: tab, exact: true })).first();
    await entry.click();
    await expect(page.getByText(tab + " v1", { exact: true })).toBeVisible();
    await expect(page.getByText("Payments that time out are retried.").first()).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("panel-" + tab.toLowerCase() + ".png") });
  }
  await page.goto(url.split("#")[0]! + "?view=details");
  for (const name of ["requirements", "design"]) {
    const section = page.getByTestId("section-" + name);
    await section.locator("summary").click();
    await expect(section.getByText("Payments that time out are retried.").first()).toBeVisible();
    await section.scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath("details-" + name + ".png") });
  }
});
