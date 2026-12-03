// "Connect your Linear account" in the browser, on the pretend Code: the company connects Linear (Connections), then the person links their own Linear account from Account (Linear's page,
// back to the same callback, Account says "Linked as ..."), the admin sees them under "People linked" and removes the link, and the person links again and unlinks it themselves. The pretend Code
// keeps its Linear state for the run, so these run in order.
import { expect, test } from "@playwright/test";
import { ConnectPage, FAKE_LINEAR_CODES, ROUTES } from "./pages/index.js";

test.describe.configure({ mode: "serial" });

test("link your Linear account from Account, see it under People linked, remove it, link again and unlink", async ({ page, baseURL }) => {
  const connect = new ConnectPage(page);
  // The company's Linear connection first (an earlier spec of the run may have made it already). The pretend Code keeps it for the whole run and
  // slack-linear.spec.ts starts from "Linear isn't connected", so what this spec connected, it disconnects at the end.
  await page.goto(ROUTES.admin.connections);
  const card = page.getByTestId("connections-linear");
  await expect(card).toBeVisible();
  let connectedHere = false;
  if (await card.getByTestId("linear-connect").isVisible()) {
    connectedHere = true;
    const company = await connect.pressAndStopAt(card.getByTestId("linear-connect"), "linear.app");
    await connect.returnFrom("linear", { code: FAKE_LINEAR_CODES.connected, state: company.state });
    await page.waitForURL((url) => url.pathname === ROUTES.admin.connections);
  }
  await expect(connect.linearPeople).toContainText("No one has linked a Linear account yet.");

  // Not linked: the button, then Linear's own page for a person (as themselves, scope read), then back to Account.
  await page.goto(ROUTES.account);
  const { state, redirectUri } = await connect.pressAndStopAt(connect.linearLinkConnect, "linear.app");
  expect(redirectUri).toBe(`${baseURL}/api/connect/linear/callback`);
  await connect.returnFrom("linear", { code: FAKE_LINEAR_CODES.connected, state });
  await page.waitForURL((url) => url.pathname === ROUTES.account && url.search === "");
  await expect(connect.linearLinkNotice).toContainText("Your Linear account is linked.");
  await expect(connect.linearDisplay).toHaveText("Priya (Linear)");
  await expect(connect.linearUnlink).toBeVisible();

  // The same return again does nothing: the state was spent, and the cookie's binding was taken.
  await connect.returnFrom("linear", { code: FAKE_LINEAR_CODES.connected, state });
  await page.waitForURL((url) => url.pathname === "/app/onboard" && url.search === "?linear=start_again");

  // The admin's list, then Remove.
  await page.goto(ROUTES.admin.connections);
  await expect(connect.linearPeopleCount).toHaveText("1");
  await expect(connect.linearPeople).toContainText("Linear name Priya (Linear)");
  await page.getByTestId("linear-person-remove").click();
  await page.getByTestId("linear-person-remove-confirm").click();
  await expect(connect.linearPeopleCount).toHaveText("0");

  // Link again, then unlink it from Account.
  await page.goto(ROUTES.account);
  await expect(connect.linearLinkConnect).toBeVisible();
  const again = await connect.pressAndStopAt(connect.linearLinkConnect, "linear.app");
  await connect.returnFrom("linear", { code: FAKE_LINEAR_CODES.connected, state: again.state });
  await expect(connect.linearDisplay).toHaveText("Priya (Linear)");
  await connect.linearUnlink.click();
  await page.getByRole("dialog", { name: "Unlink your Linear account?" }).getByRole("button", { name: "Unlink Linear" }).click();
  await expect(connect.linearLinkNotice).toHaveText("Your Linear account is unlinked.");
  await expect(connect.linearLinkConnect).toBeVisible();

  if (connectedHere) {
    await page.goto(ROUTES.admin.connections);
    await card.getByTestId("linear-disconnect").click();
    await card.getByTestId("linear-disconnect-confirm").click();
    await expect(card.getByTestId("linear-connect")).toBeVisible();
  }
});
