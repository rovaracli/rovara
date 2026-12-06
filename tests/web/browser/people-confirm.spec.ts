// The People confirm page, in the app (`/app/people/confirm/<token>`): a role change that waits for a person's confirmation is confirmed on the app's own page, with the app's sign-in and styling, no longer on a
// bare page of Rovara Code. The token is the task id and the request id; it leaves the address on arrival. The pretend Code serves the pending request the change makes. Screens are kept when UX_SHOTS names a folder.
import { expect, test } from "@playwright/test";
import { PeoplePanel, PROJECT, ProjectPage, SessionPage } from "./pages/index.js";
import { shot } from "./pages/shot.js";

test("a change that waits for confirmation is confirmed on the app's own page", async ({ page, baseURL }) => {
  const title = `People confirm in the app ${String(Date.now())}`;
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.startWork(title);
  await expect(page).toHaveURL(SessionPage.SHARE_ADDRESS);
  await new SessionPage(page).expectLoaded(title);
  const people = new PeoplePanel(page);
  await people.open();
  await people.panel.getByRole("combobox", { name: "Person" }).selectOption({ label: "Sam" });
  await people.panel.getByRole("combobox", { name: "Add as" }).selectOption({ label: "Can view" });
  await people.panel.getByRole("button", { name: "Add person" }).click();
  await expect(people.row("Sam")).toContainText("Can view");

  // Making Sam an owner waits for the confirm step; Cloud's answer carries this app's own page address.
  const waiting = page.waitForResponse((response) => response.request().method() !== "GET" && response.status() === 202);
  await people.roleOf("Sam").selectOption({ label: "Owner" });
  const answer = (await (await waiting).json()) as { confirmUrl: string };
  expect(answer.confirmUrl).toMatch(new RegExp(`^${baseURL!.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}/app/people/confirm/[0-9a-f-]{36}\\.[0-9a-f-]{36}$`, "u"));

  await page.goto(new URL(answer.confirmUrl).pathname);
  await expect(page.getByTestId("people-confirm-ready")).toBeVisible();
  await expect(page).toHaveURL(`${baseURL}/app/people/confirm`);
  await expect(page.getByTestId("people-confirm-effect")).toContainText("Sam");
  await expect(page.getByTestId("people-confirm-by")).toHaveText("Priya");
  await expect(page.getByTestId("people-confirm-company")).toHaveText("Example Co");
  await expect(page.getByTestId("people-confirm-expires")).toBeVisible();
  await shot(page, "people-confirm");
  // Cancel goes Home and changes nothing: the same request is still waiting on a fresh link.
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.waitForURL((url) => url.pathname === "/app");
  await page.goto(new URL(answer.confirmUrl).pathname);
  await expect(page.getByTestId("people-confirm-ready")).toBeVisible();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByTestId("people-confirm-words")).toHaveText("Done. You can close this page.");
  // Reloading after the token left the address says the link can't be read.
  await page.reload();
  await expect(page.getByTestId("people-confirm-words")).toHaveAttribute("data-state", "gone");
});
