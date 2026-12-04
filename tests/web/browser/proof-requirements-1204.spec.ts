import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { PROJECT, ProjectPage, SessionPage } from "./pages/index.js";

// G1204-100/109: the task page's Proof section and the rail's Checks panel show Code's "N of M requirements proven" with ONE row for every requirement Code counted, so the count never disagrees with the rows.
// Screens are kept with UX_SHOTS=<folder>, light and dark. The pretend Code serves no proof, so the page's reads are given the shapes Code's evidence index and Cloud's plan read send.
const PLAN = {
  version: 1, approved: true, summary: { headline: "Retry failed payments", checks: [] },
  requirements: [
    { id: "1", title: "Payments that time out are retried.", criteria: [{ id: "1.1", when: "", then: "The retry waits longer each time.", taskIds: [] }] },
    { id: "2", title: "A payment is never charged twice.", criteria: [{ id: "2", when: "", then: "A payment is never charged twice.", taskIds: [] }] },
  ],
  tasks: [],
};
// Code's table: claim 1 (with sub-claim 1.1) and claim 2 are THREE requirements, but the plan shows two criteria (1.1 and 2). One is proven, one passed without proving it, one has no check.
const EVIDENCE = {
  items: [
    { id: "c1", sha256: "a".repeat(64), title: "Unit tests", kind: "test_report", verdict: "pass", criterionIds: ["1", "1.1"], stale: false, commit: "c".repeat(40) },
    { id: "c2", sha256: "b".repeat(64), title: "Type check", kind: "check_result", verdict: "pass", criterionIds: [], stale: false, commit: "c".repeat(40) },
  ],
  requirements: { total: 3, proven: 1, results: [{ id: "1", result: "passed" }, { id: "1.1", result: "proven", basis: "file_content" }, { id: "2", result: "not_tested" }] },
};

async function shot(page: Page, target: Locator, name: string): Promise<void> {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await target.screenshot({ path: join(dir, `${name}-${theme}.png`) });
  }
}

test("the Proof section and the rail's Checks panel list every requirement Code counted, and say why one is not proven", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route(/\/tasks\/[^/]+\/documents\/plan$/u, (route) => route.fulfill({ json: PLAN }));
  await page.route(/\/tasks\/[^/]+\/evidence$/u, (route) => route.fulfill({ json: EVIDENCE }));
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(`Requirements proof ${String(Date.now())}`);
  const rail = page.getByRole("complementary", { name: "About this session" });
  await rail.getByRole("button", { name: "Checks", exact: true }).click();
  const panel = rail.getByRole("region", { name: "Checks", exact: true });
  await expect(panel).toContainText("1 of 3 requirements proven by Rovara's checks");
  await expect(panel.locator("li[data-requirement]")).toHaveCount(3);
  await expect(panel.locator("li[data-requirement='2']")).toContainText("No check covered it");
  await expect(panel.locator("li[data-requirement='1']")).toContainText("Checked, but this kind of check can't prove it");
  await shot(page, panel, "rail-checks");
  await page.getByTestId("session-details-link").click();
  await expect(page.getByTestId("task-page")).toBeVisible();
  const task = new SessionPage(page);
  await task.openSection("Checks and reviews");
  const proof = page.getByTestId("task-page").getByRole("region", { name: "Proof", exact: true });
  await expect(proof).toContainText("1 of 3 requirements proven by Rovara's checks");
  await expect(proof.locator("tr[data-requirement]")).toHaveCount(3);
  await expect(proof.locator("tr[data-requirement='2']")).toContainText("Not proven");
  await expect(proof.locator("tr[data-requirement='2']")).toContainText("No check covered it");
  await expect(proof.locator("tr[data-requirement='1']")).toContainText("Checked, but this kind of check can't prove it");
  await expect(proof).not.toContainText("Pass");
  await shot(page, proof, "task-page-proof");
  await shot(page, page.getByTestId("task-page"), "task-page-full");
});
