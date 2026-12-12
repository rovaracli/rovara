import { expect, test } from "./fixtures.js";
import { SessionPage, WorkPage } from "./pages/index.js";

// A task's ending has one word everywhere: the header chip, the card and the notice. The fixture's workflow is still open and BLOCKED (its last run failed), so since W-STOP (8c00199c4, 2026-12-07) it waits for a person
// and every one of them says "Stopped" (a task that truly failed says "Failed" on all three).
test("a failed task whose workflow still waits for a person reads Stopped in the header, the card and the notice, gives the notice's next step, and marks its step Needs attention", async ({ page }) => {
  const work = new WorkPage(page);
  await work.open();
  await work.select("Upgrade the date library");
  await work.openDetails();
  const task = new SessionPage(page);
  await expect(task.title).toHaveText("Upgrade the date library");
  await expect(page.getByTestId("session-status")).toContainText("Stopped");
  await expect(page.getByTestId("session-status")).not.toContainText(/Failed|Blocked/u);
  const card = page.getByTestId("decision-quiet");
  await expect(card).toContainText(/Stopped \d+d ago/u);
  await expect(card).not.toContainText("Failed");
  // Opened from Work, the task has its Cloud session (12-12), so the card offers the retry a session allows.
  await expect(card).toContainText("You can retry this step from Task actions above, or close it.");
  // The notice says the same word as the header and the card.
  await expect(page.getByRole("status", { name: "This task stopped" })).toBeVisible();
  await expect(page.getByText("This task failed")).toHaveCount(0);
  await expect(page.getByText(/continue it in your tool|nobody has picked it up/u)).toHaveCount(0);
  // The card's log line reads as where it ended, in How we work's name; the plan line does not contradict the plan version.
  await expect(page.getByText("Stopped at Build").first()).toBeVisible();
  await expect(page.getByText("Failed at Build")).toHaveCount(0);
  await expect(page.getByText("IMPLEMENT")).toHaveCount(0);
  await expect(page.getByText("No plan items recorded yet")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Where this task is" }).getByRole("listitem").filter({ hasText: "Build" })).toContainText("Needs attention");
});
