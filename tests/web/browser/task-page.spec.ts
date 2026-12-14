import { expect, test } from "./fixtures.js";
import { SessionPage } from "./pages/index.js";

// The task's own address on the pretend Code. The older details page this file once drove (the step rail, steer box, Stop, Continue in my tool, comments on criteria) is deleted (owner 12-13);
// the task page is Code's task view, covered in task-view-1210.spec.ts.

// 12-12: a task's own address opens its session on the task page (as /t/<task> does); a task nobody has, or one Cloud cannot open, reads as not found.
test("a task nobody has says it was not found, and a task's own address opens the task page", async ({ page }) => {
  await page.goto("/app/sessions/99999999-9999-4999-8999-999999999999");
  await expect(new SessionPage(page).notFound).toBeVisible();
  await page.goto("/app/sessions/11111111-1111-4111-8111-111111111111");
  await expect(page).toHaveURL(/\/s\/ses_[0-9a-z]{20}$/u);
  await expect(page.getByTestId("task-page")).toHaveCount(0);
});
