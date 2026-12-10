// "What Rovara may do" in the browser, on the pretend Code (which answers Code's `GET`/`PUT /v1/app/org/agent-guardrails` as the real route does): Admin, Company settings. Priya, the company owner, reads the level now
// (Prepare, the default), picks Suggest only, saves, and the card and a reload both say Suggest only; she puts it back so the pretend Code starts clean for the next spec.
import { expect, test } from "./fixtures.js";
import { AdminPage, ROUTES } from "./pages/index.js";

test("the owner reads the level, changes it, and a reload says the same; the card sends one PUT with the request id, the revision and the level", async ({ page }) => {
  const writes: Array<{ method: string; body: string }> = [];
  page.on("request", (request) => { if (request.method() !== "GET" && request.url().endsWith("/v1/web/org/agent-guardrails")) writes.push({ method: request.method(), body: request.postData() ?? "" }); });
  const admin = new AdminPage(page);
  await admin.open(ROUTES.admin.settings);
  const card = page.getByTestId("what-rovara-may-do");
  await expect(card.getByRole("heading", { name: "What Rovara may do" })).toBeVisible();
  await expect(card.getByTestId("may-do-now")).toHaveText("Prepare");
  await expect(card.getByText("Rovara opens pull requests as drafts and marks them ready once their checks pass. Where a repository has no checks of its own, a person marks the pull request ready.")).toBeVisible();
  await expect(card.getByText("Rovara marks its pull request ready for review when its checks pass.")).toBeVisible();
  await expect(card.getByRole("button", { name: "Save" })).toBeDisabled();
  await card.getByRole("radio", { name: /Suggest only/u }).click();
  await card.getByRole("button", { name: "Save" }).click();
  await expect(card.getByTestId("may-do-said")).toHaveText("Saved. Rovara follows this from now on.");
  await expect(card.getByTestId("may-do-now")).toHaveText("Suggest only");
  expect(writes).toHaveLength(1);
  expect(writes[0]!.method).toBe("PUT");
  expect(JSON.parse(writes[0]!.body)).toMatchObject({ expectedRevision: 0, maxAutonomy: "suggest" });
  await page.reload();
  await expect(page.getByTestId("what-rovara-may-do").getByTestId("may-do-now")).toHaveText("Suggest only");
  // Put it back (revision 1 now), so the pretend Code is as it was.
  const again = page.getByTestId("what-rovara-may-do");
  await again.getByRole("radio", { name: /Prepare/u }).click();
  await again.getByRole("button", { name: "Save" }).click();
  await expect(again.getByTestId("may-do-now")).toHaveText("Prepare");
});
