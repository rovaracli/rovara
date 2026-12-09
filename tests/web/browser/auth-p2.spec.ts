// Auth wave 2 (design 1209) in the browser, on the pretend Code: the link offer (S4), asking to join and approving (S7, S14), Account, Security (sessions and sign-in alerts), and
// sign in again in place (#26). Negative cases ride along: a wrong state is never used, a member cannot see or decide requests, another person's session ref is refused.
import { expect, test, type Page } from "./fixtures.js";
import { HomePage, ROUTES, authP2, cloudCall, setFakePerson, setNoCompany, standInForProvider } from "./pages/index.js";

test.afterEach(async ({ page }) => {
  await authP2(page, { reset: true });
  await setFakePerson(page, "sam"); await setNoCompany(page, false);
  await setFakePerson(page, "priya"); await setNoCompany(page, false);
});

/** A fresh sign-in as this person, with or without a company (Cloud keeps Code's access answer per login, so the change is seen by signing in again). */
async function freshSignIn(page: Page, person: "priya" | "sam", options: { company: boolean }): Promise<void> {
  await setFakePerson(page, person);
  await setNoCompany(page, !options.company);
  await page.context().clearCookies();
}

/** Opens Home and waits until the person is signed in and the app has loaded. */
async function signedInHome(page: Page): Promise<void> {
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
}

test.describe("S4 link offer", () => {
  test("a person with an offer is moved to 'Is this you?', connects through the provider and lands on a clean address that says so; the session ends so they sign in again", async ({ page }) => {
    await freshSignIn(page, "sam", { company: false });
    await authP2(page, { person: "sam", offer: { state: "offered", signedInWith: "slack", existingMethods: ["github"] } });
    await standInForProvider(page);
    await page.goto(ROUTES.home);
    await expect(page.getByRole("heading", { name: "Is this you?" })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/app/link-account");
    await expect(page.getByTestId("link-account-offer")).toContainText("You signed in with Slack. It looks like you already have a Rovara account that signs in with GitHub.");
    await page.getByTestId("link-account-connect-github").click();
    await expect(page.getByTestId("link-account-notice")).toHaveText("GitHub is connected. Sign in again and you'll land in your account.");
    // The address never carries the link's words, and the sign-in under it has ended.
    const url = new URL(page.url());
    expect(url.pathname).toBe("/app/link-account");
    expect(url.search).toBe("");
    expect(page.url()).not.toMatch(/link_code|link_id|state=|idc_|idl_/u);
    expect((await page.context().cookies()).filter((cookie) => cookie.name === "rovara_cloud_session" && cookie.value !== "")).toEqual([]);
    await page.getByTestId("link-account-sign-in").click();
    await page.waitForURL((address) => address.pathname === ROUTES.noCompany);
  });

  test("a return with the wrong state is never used: the person lands back on the offer with one fixed sentence, still signed in", async ({ page }) => {
    await freshSignIn(page, "sam", { company: false });
    await authP2(page, { person: "sam", offer: { state: "offered", signedInWith: "slack", existingMethods: ["github"] } });
    await standInForProvider(page, { state: "il_" + "Z".repeat(32) });
    await page.goto(ROUTES.home);
    await page.getByTestId("link-account-connect-github").click();
    await expect(page.getByTestId("link-account-notice")).toHaveText("That couldn't be connected. Try again.");
    expect(new URL(page.url()).search).toBe("");
    // Not signed out, and Code's link was not finished: the offer is still there to try again (the state Code holds is "started", which still offers).
    await expect(page.getByTestId("link-account-offer")).toBeVisible();
    expect((await page.context().cookies()).some((cookie) => cookie.name === "rovara_cloud_session" && cookie.value !== "")).toBe(true);
  });

  test("'No, keep these separate' tells Code and goes to the no-company page", async ({ page }) => {
    await freshSignIn(page, "sam", { company: false });
    await authP2(page, { person: "sam", offer: { state: "offered", signedInWith: "slack", existingMethods: ["github"] } });
    await page.goto(ROUTES.home);
    await page.getByTestId("link-account-decline").click();
    await page.waitForURL((address) => address.pathname === ROUTES.noCompany);
    await expect(page.getByTestId("found-for-you")).toHaveCount(0);
  });
});

test.describe("S3 and S7: asking to join, and S14: approving", () => {
  test("a person with no company sees what was found for them, asks to join, and the owner approves it on People, Joining", async ({ page }) => {
    await freshSignIn(page, "sam", { company: false });
    await authP2(page, { person: "sam", found: [{ companyName: "Example Co", status: "can_request" }] });
    await page.goto(ROUTES.home);
    await expect(page.getByTestId("found-for-you")).toContainText("Found for you");
    await expect(page.getByTestId("found-company")).toContainText("Example Co");
    await page.getByTestId("found-ask").click();
    await page.waitForURL((address) => address.pathname === "/app/join-request");
    await expect(page.getByRole("heading", { name: "Request sent" })).toBeVisible();
    await expect(page.getByTestId("join-request-row")).toContainText("2 owners and admins can see your request.");
    // The owner opens the Slack message's link and lands on People, Joining.
    const asked = await authP2(page, {});
    expect(asked.requests).toHaveLength(1);
    await freshSignIn(page, "priya", { company: true });
    await page.goto("/app/people");
    // The sign-in page presses itself (the default helper); the Slack link then lands on People, Joining.
    await expect(page.getByTestId("join-request")).toContainText("Sam");
    expect(new URL(page.url()).pathname).toBe("/app/admin/people/joining");
    await expect(page.getByTestId("join-request")).toContainText("In your Slack workspace");
    await page.getByTestId("join-approve").click();
    await expect(page.getByTestId("joining-done")).toHaveText("Sam can now sign in as a member.");
    await expect(page.getByTestId("join-none")).toBeVisible();
    expect((await authP2(page, {})).decisions).toHaveLength(1);
  });

  test("the owner declines, and saves a join policy", async ({ page }) => {
    await freshSignIn(page, "priya", { company: true });
    await authP2(page, { waiting: [{ name: "Maya Chen", email: "maya@example.test" }] });
    await page.goto("/app/admin/people/joining");
    await expect(page.getByTestId("join-request")).toContainText("Maya Chen");
    await page.getByTestId("join-decline").click();
    await expect(page.getByTestId("joining-done")).toHaveText("You declined Maya Chen.");
    await page.getByText("Invite only", { exact: true }).click();
    await expect(page.getByTestId("join-policy-detail")).toContainText("People join only with an invite");
    await page.getByTestId("join-policy-save").click();
    await expect(page.getByTestId("joining-done")).toHaveText("Saved.");
  });

  test("a member does not see the approve list: the page is not theirs, /app/people lands on Home, and Cloud refuses the call before Code", async ({ page }) => {
    await freshSignIn(page, "sam", { company: true });
    await authP2(page, { person: "priya", waiting: [{ name: "Maya Chen" }] });
    await signedInHome(page);
    await page.goto("/app/people");
    await page.waitForURL((address) => address.pathname === ROUTES.home);
    await page.goto("/app/admin/people/joining");
    await expect(page.getByTestId("join-request")).toHaveCount(0);
    await expect(page.getByText("Maya Chen")).toHaveCount(0);
    const refused = await cloudCall(page, "GET", "/company/join");
    expect(refused.status).toBe(403);
    expect(JSON.stringify(refused.body)).not.toContain("Maya");
    const decide = await cloudCall(page, "POST", `/company/join/requests/${"a".repeat(64)}/approve`, { body: {} });
    expect(decide.status).toBe(403);
    expect((await authP2(page, {})).decisions).toEqual([]);
  });

  test("every join write needs the session's CSRF token", async ({ page }) => {
    await freshSignIn(page, "priya", { company: true });
    await signedInHome(page);
    expect((await cloudCall(page, "PUT", "/company/join/policy", { body: { policy: "auto_join" }, csrf: false })).status).toBe(403);
    expect((await cloudCall(page, "POST", `/company/join/requests/${"a".repeat(64)}/approve`, { body: {}, csrf: false })).status).toBe(403);
  });
});

test.describe("Account, Security", () => {
  test("another person's session ref is refused with the same words as one that never existed, and a write without the CSRF token never reaches Code", async ({ page }) => {
    await freshSignIn(page, "priya", { company: true });
    await signedInHome(page);
    // Sam's session handle (the pretend Code derives it from his id): not Priya's, so Code says not found; a handle that is not one never reaches Code.
    const other = await cloudCall(page, "DELETE", `/me/sessions/${"0".repeat(32)}`);
    const never = await cloudCall(page, "DELETE", `/me/sessions/${"f".repeat(32)}`);
    expect(other.status).toBe(404);
    expect(other.body).toEqual(never.body);
    expect((await cloudCall(page, "DELETE", "/me/sessions/not-a-handle")).status).toBe(404);
    expect((await cloudCall(page, "POST", "/me/sessions/revoke-all", { body: {}, csrf: false })).status).toBe(403);
    // Nothing was ended: both of Priya's sessions are still listed.
    await page.goto("/app/account/security");
    await expect(page.getByTestId("session")).toHaveCount(2);
  });
});

test.describe("Account, Security: signing out", () => {
  // These end the person's sign-in, so the app moves to its sign-in page; the test presses Sign in itself (the default helper would press it at once).
  test.use({ autoSignIn: false });
  const open = async (page: Page, path: string) => { await page.goto(path); await page.getByTestId("signed-out-sign-in").click(); };

  test("lists the sessions, ends another one, refuses 'That was me' from the new method and keeps the alert, then 'This wasn't me' signs out", async ({ page }) => {
    await freshSignIn(page, "priya", { company: true });
    const seeded = await authP2(page, { alerts: [{ kind: "added", method: "github", by: "self", refuseWasMe: true }] });
    await open(page, ROUTES.account);
    await page.getByRole("link", { name: /Where you're signed in/u }).click();
    await page.waitForURL((address) => address.pathname === "/app/account/security");
    await expect(page.getByTestId("session")).toHaveCount(2);
    await expect(page.getByTestId("session-current")).toHaveText("This one");
    await expect(page.getByTestId("alert")).toContainText("added GitHub as a way to sign in");
    // End the other session: Cloud reads Code's own CSRF value just before and sends it; the list shrinks.
    await page.getByTestId("session").nth(1).getByTestId("session-end").click();
    await expect(page.getByTestId("security-done")).toHaveText("That session was ended.");
    await expect(page.getByTestId("session")).toHaveCount(1);
    // "That was me" from a sign-in that uses the new method: Code refuses in its fixed words; the alert stays.
    await page.getByTestId("alert-was-me").click();
    await expect(page.getByTestId("alert-problem")).toHaveText("Confirm this from a sign-in that does not use the new method.");
    await expect(page.getByTestId("alert")).toHaveCount(1);
    // "This wasn't me": signs out everywhere, and the app moves to its sign-in page.
    await page.getByTestId("alert-not-me").click();
    await expect(page).toHaveURL(/\/app\/sign-in\?reason=/u);
    expect(seeded.alerts).toHaveLength(1);
  });

  test("end all other sessions keeps this one; sign out everywhere ends it", async ({ page }) => {
    await freshSignIn(page, "priya", { company: true });
    await open(page, "/app/account/security");
    await expect(page.getByTestId("session")).toHaveCount(2);
    await page.getByTestId("end-others").click();
    await page.getByTestId("confirm-others-yes").click();
    await expect(page.getByTestId("security-done")).toHaveText("Every other session was ended. This one stays.");
    await expect(page.getByTestId("session")).toHaveCount(1);
    await page.getByTestId("end-all").click();
    await page.getByTestId("confirm-all-yes").click();
    await expect(page).toHaveURL(/\/app\/sign-in\?reason=/u);
  });
});

test("#26: the session ends while a page is open, the page stays, and a small sign-in window brings the person back in place", async ({ page, context }) => {
  await freshSignIn(page, "priya", { company: true });
  await page.goto("/app/account/security");
  await expect(page.getByTestId("session")).toHaveCount(2);
  // A marker only this page load has: a reload or navigation would lose it.
  await page.evaluate(() => { (window as unknown as { __kept: string }).__kept = "still here"; });
  // The person's sessions end elsewhere. Their next action on this page finds out.
  await authP2(page, { endSessions: true });
  await page.getByTestId("session").nth(1).getByTestId("session-end").click();
  await expect(page.getByRole("dialog", { name: "Your session ended" })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/app/account/security");
  expect(await page.evaluate(() => (window as unknown as { __kept?: string }).__kept)).toBe("still here");
  // Sign in again, in a window.
  const popup = context.waitForEvent("page");
  await page.getByTestId("session-ended-sign-in").click();
  const signIn = await popup;
  await signIn.getByTestId("signed-out-sign-in").click();
  await signIn.waitForEvent("close");
  await expect(page.getByRole("dialog", { name: "Your session ended" })).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe("/app/account/security");
  expect(await page.evaluate(() => (window as unknown as { __kept?: string }).__kept)).toBe("still here");
  // The page works again with the new sign-in (its reads and writes carry the new session's CSRF value).
  await expect(page.getByTestId("session").first()).toBeVisible();
  await page.getByTestId("end-others").click();
  await page.getByTestId("confirm-others-yes").click();
  await expect(page.getByTestId("security-done")).toHaveText("Every other session was ended. This one stays.");
});
