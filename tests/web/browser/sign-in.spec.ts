import { expect, test } from "./fixtures.js";
import { AccountPage, HomePage, PERSON, PROJECT, ProjectPage, ROUTES, ShellPage, SignedOutPage } from "./pages/index.js";

test("opening the app signs the person in through Code and lands on Home", async ({ page }) => {
  await new HomePage(page).open();
  await new HomePage(page).expectLoaded();
  await new ShellPage(page).expectSignedInAs(PERSON);
  expect(new URL(page.url()).pathname).toBe(ROUTES.home);
});

test.describe("the sign-in page itself", () => {
  test.use({ autoSignIn: false });

  test("a first visit opens the app's own sign-in page with the way back; pressing Sign in lands on that address", async ({ page }) => {
    await page.goto(ROUTES.project(PROJECT));
    await expect(new SignedOutPage(page).root).toBeVisible();
    const url = new URL(page.url());
    expect(url.pathname).toBe("/app/sign-in");
    expect(url.searchParams.get("reason")).toBe("required");
    expect(url.searchParams.get("return_to")).toBe(ROUTES.project(PROJECT));
    // A first visit says nothing about an ended session or a sign-out.
    await expect(page.getByTestId("signed-out-message")).toHaveCount(0);
    await page.getByTestId("signed-out-sign-in").click();
    await expect(new ProjectPage(page).text).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(ROUTES.project(PROJECT));
  });

  test("/login and /logout are pages, and /logout signs out only when the button is pressed", async ({ page }) => {
    await page.goto("/login");
    expect(new URL(page.url()).pathname).toBe("/app/sign-in");
    await page.getByTestId("signed-out-sign-in").click();
    await new HomePage(page).expectLoaded();
    await page.goto("/logout");
    expect(new URL(page.url()).pathname).toBe("/app/sign-out");
    await expect(page.getByRole("heading", { name: "Sign out of Rovara?" })).toBeVisible();
    await page.getByTestId("sign-out-cancel").click();
    await new HomePage(page).expectLoaded();
    await page.goto("/signout");
    await page.getByTestId("sign-out-confirm-button").click();
    await expect(new SignedOutPage(page).root).toBeVisible();
    await expect(page.getByTestId("signed-out-message")).toHaveText("You've signed out.");
  });

  test("the signed-out page signs in again and returns to Home", async ({ page }) => {
    const signedOut = new SignedOutPage(page);
    await signedOut.open();
    await signedOut.signIn.click();
    await new HomePage(page).expectLoaded();
    await new ShellPage(page).expectSignedInAs(PERSON);
  });
});

test("an address opened before signing in is the one you land on afterwards", async ({ page }) => {
  await page.goto(ROUTES.project(PROJECT));
  await expect(new ProjectPage(page).text).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(ROUTES.project(PROJECT));
  await new ShellPage(page).expectSignedInAs(PERSON);
});

test("Account appearance supports the keyboard and persists across screens", async ({ page }) => {
  const account = new AccountPage(page);
  await page.emulateMedia({ colorScheme: "light" });
  await account.open();
  await account.appearance("System").focus();
  await page.keyboard.press("ArrowLeft");
  await expect(account.appearance("Dark")).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", "dark");
  await new ProjectPage(page).open(PROJECT);
  await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", "dark");
  await account.open();
  await expect(account.appearance("Dark")).toBeChecked();
});
