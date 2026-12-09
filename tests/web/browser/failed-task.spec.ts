import { expect, test } from "./fixtures.js";
import { SessionPage, WorkPage } from "./pages/index.js";

// A failed task says one thing everywhere: the header chip, the card, the footer line and the step panel.
test("a failed task reads Failed in the header and the card, gives the notice's next step, and marks its step Needs attention", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.select("Upgrade the date library");
  await work.fullPage.click();
  const task = new SessionPage(page);
  await expect(task.title).toHaveText("Upgrade the date library");
  await expect(page.getByTestId("session-status")).toContainText("Failed");
  await expect(page.getByTestId("session-status")).not.toContainText("Blocked");
  const card = page.getByTestId("decision-quiet");
  await expect(card).toContainText(/Failed \d+d ago/u);
  await expect(card).toContainText("Start a new task if you still need this done.");
  // The fixture's workflow is still open and BLOCKED (its last run failed). Since W-STOP (8c00199c4, 2026-12-07) such a task waits for a person, so the notice reads "This task stopped", never "This task failed" (the header and card keep "Failed").
  await expect(page.getByRole("status", { name: "This task stopped" })).toBeVisible();
  await expect(page.getByText("This task failed")).toHaveCount(0);
  await expect(page.getByText(/continue it in your tool|nobody has picked it up/u)).toHaveCount(0);
  // The card's log line reads as where it ended, in How we work's name; the plan line does not contradict the plan version.
  await expect(page.getByText("Failed at Build").first()).toBeVisible();
  await expect(page.getByText("IMPLEMENT")).toHaveCount(0);
  await expect(page.getByText("No plan items recorded yet")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Where this task is" }).getByRole("listitem").filter({ hasText: "Build" })).toContainText("Needs attention");
});
