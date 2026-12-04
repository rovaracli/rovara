import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { PROJECT, ProjectPage } from "./pages/index.js";
import { shot } from "./pages/shot.js";

// Design card 1204: the "Approve this design?" card on the task's page says what the design is (what it covers, how it works, the files, what stays), "Open the details" opens the full design beside
// the card, and the Plan panel shows the design as sections. Screens are kept with UX_SHOTS=<folder>, light and dark. The pretend Code serves no design, so the page's reads are given one.
const view = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const DESIGN = {
  taskId: "x", document: "design", version: 1, approved: false, current: true, summary: { headline: "Retry failed payments", checks: [] },
  requirements: [
    { id: "1", title: "Payments that time out are retried.", criteria: [{ id: "1.1", when: "", then: "The retry waits longer each time.", taskIds: [] }, { id: "1.2", when: "", then: "Three tries at most, then the failure is shown to the customer.", taskIds: [] }] },
    { id: "2", title: "A payment is never charged twice.", criteria: [{ id: "2", when: "", then: "A payment is never charged twice.", taskIds: [] }] },
  ],
  notChanging: ["The refund flow stays as it is.", "Card tokens are not touched."], files: ["src/retry.ts", "src/charge.ts", "tests/retry.test.ts"], risks: ["A slow gateway could hold a retry open for a long time."], cited: ["src/charge.ts:10-24"],
};

test("the design card shows the design, Open the details opens it beside the card, the Plan panel reads it as sections", async ({ page }) => {
  test.setTimeout(120_000);
  let taskId = "";
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = (await response.json()) as { session: { body: { task: { taskId: string } } } };
    taskId = body.session.body.task.taskId;
    await route.fulfill({ response, json: body });
  });
  await page.route(/\/v1\/web\/decisions$/u, (route) => { const cards: unknown = JSON.parse(JSON.stringify(view.views["approve_design"]).replaceAll("11111111-1111-4111-8111-111111111111", taskId === "" ? "11111111-1111-4111-8111-111111111111" : taskId)); return route.fulfill({ json: cards }); });
  await page.route(/\/tasks\/[^/]+\/documents\/design$/u, (route) => route.fulfill({ json: DESIGN }));
  await page.route(/\/tasks\/[^/]+\/documents\/plan$/u, (route) => route.fulfill({ status: 404, json: { error: { code: "NOT_FOUND", message: "this task has no plan document yet" } } }));
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(`Design card ${String(Date.now())}`);
  // The cards are read before the session names its task: read them again once it has.
  await expect.poll(() => taskId).not.toBe("");
  await page.reload();
  const dock = page.getByTestId("session-dock");
  await expect(dock.getByRole("list", { name: "What you are approving" })).toBeVisible();
  await expect(dock.getByRole("list", { name: "How it will work" })).toContainText("The retry waits longer each time.");
  await expect(dock.getByRole("list", { name: "Files that change" })).toContainText("src/retry.ts");
  await expect(dock.getByRole("list", { name: "Not changing" })).toContainText("The refund flow stays as it is.");
  expect(await dock.innerText()).not.toContain("schemaVersion");
  const url = page.url();
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await shot(page, `design-card-${theme}`);
  }
  await dock.getByRole("button", { name: "Open the details" }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByTestId("decision-details")).toContainText("Three tries at most, then the failure is shown to the customer.");
  await expect(drawer).toContainText("Risks to know");
  expect(page.url()).toBe(url);
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.waitForTimeout(600); // the drawer finishes sliding in
    await shot(page, `design-details-${theme}`);
  }
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  const rail = page.getByRole("complementary", { name: "About this session" });
  await rail.getByRole("button", { name: "Plan", exact: true }).click();
  const panel = rail.getByRole("region", { name: "Plan", exact: true });
  await expect(panel).toContainText("design waiting for your approval");
  await expect(panel).toContainText("Not changing");
  await expect(panel).toContainText("src/retry.ts");
  expect(await panel.innerText()).not.toContain("{\"");
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await shot(page, `design-plan-panel-${theme}`);
  }
});
