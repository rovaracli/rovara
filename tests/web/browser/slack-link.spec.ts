// "Your Slack account" in the browser, on the pretend Code: a Slack DM's link (a stand-in makes the pending link) opens the confirm page in the app, the person confirms, Account says "Slack linked" and then shows
// Linked, the admin sees the person under "People linked" on the Slack card and removes the link, and Account is back to "Not linked". Also the refusals a person can meet (a link that ran out, a Slack account
// someone else already linked) and the member's view of Connections. The pretend Code keeps its Slack state for the run, so these run in order; screens are kept when UX_SHOTS names a folder.
import { expect, test } from "./fixtures.js";
import { ConnectPage, HomePage, FAKE_SLACK_CODES, ROUTES, makeSlackLink, setFakePerson, setNoCompany } from "./pages/index.js";
import { shot } from "./pages/shot.js";

test.describe.configure({ mode: "serial" });
test.afterEach(async ({ page }) => { await setNoCompany(page, false); await setFakePerson(page, "priya"); });
// The pretend Code does not serve the reads beside the Slack row (connected sign-ins, the person's GitHub link, the Slack learning switch), so Account would show them as "not connected yet". They are answered here as a
// working Code would, so the screens show the page as a person sees it: a Rovara sign-in with Connect Slack and Connect GitHub, GitHub not linked, learning on.
test.beforeEach(async ({ page }) => {
  const answer = (pattern: string, body: unknown) => page.route(pattern, (route) => route.request().method() === "GET" ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }) : route.fallback());
  await answer("**/v1/web/me/sign-ins", { signIns: [{ method: "cloud", primary: true }] });
  await answer("**/v1/web/me/github", { linked: false });
  await answer("**/v1/web/me/lessons-slack", { optOut: false });
});

const CONFIRM = "/app/account/slack/link";
const CONNECT = "Connect Slack user Priya R to your Rovara account in Example Co";
const EXPIRED_SENTENCE = "This link has expired or was already used. To get a new link, send any message to Rovara in Slack.";

test("link your Slack account from a Slack DM's link, see Linked in Account, see it under People linked, remove it", async ({ page, baseURL }) => {
  const connect = new ConnectPage(page);
  // The company's Slack workspace first (the Slack card's People linked shows while Rovara is in the workspace). slack-linear.spec.ts starts from "not connected", so it is disconnected again at the end.
  await page.goto(ROUTES.admin.connections);
  const card = page.getByTestId("connections-slack");
  await expect(card).toBeVisible();
  let connectedHere = false;
  if (await card.getByTestId("connections-slack-add").isVisible()) {
    connectedHere = true;
    const company = await connect.pressAndStopAt(card.getByTestId("connections-slack-add"), "slack.com");
    await connect.returnFrom("slack", { code: FAKE_SLACK_CODES.connected, state: company.state });
    await page.waitForURL((url) => url.pathname === ROUTES.admin.connections);
  }
  await makeSlackLink(page, { reset: true }).then(() => undefined);
  await expect(connect.slackPeople).toContainText("No one has linked a Slack account yet.");

  // Account before: no Connect button, a line saying how to link from Slack, and the plain line under Connected sign-ins.
  await page.goto(ROUTES.account);
  const row = page.getByRole("listitem", { name: "Your Slack account" });
  await expect(row).toContainText("Not linked. Use Connect Slack under How you sign in: it signs you in with Slack and links it to you.");
  await expect(row.getByRole("button")).toHaveCount(0);
  // The explainer sits inside the "How you sign in" card, under Connected sign-ins; GitHub and Linear rows keep their names.
  const signIn = page.getByRole("region", { name: "How you sign in" });
  await expect(signIn.getByTestId("signins-explain")).toHaveText("Connect Slack lets you sign in with Slack. It is also your one Slack link: it links that Slack account to you in your company's workspace, so Rovara knows your Slack messages are you. You can see and unlink it under Your Slack account below.");
  await expect(signIn.getByRole("button", { name: "Connect Slack" })).toBeVisible();
  await expect(signIn.getByRole("button", { name: "Connect GitHub" })).toBeVisible();
  await expect(page.getByRole("listitem", { name: "Your GitHub account" })).toContainText("No GitHub account connected");
  await shot(page, "account-not-linked");

  // The DM's link opens the confirm page; the token leaves the address at once.
  const token = await makeSlackLink(page, { display: "Priya R", emailMatch: "match" });
  await page.goto(`${CONFIRM}/${token}`);
  await expect(connect.slackConfirmReady).toBeVisible();
  await expect(page).toHaveURL(`${baseURL}${CONFIRM}`);
  await expect(page.getByTestId("slack-confirm-body")).toHaveText("Slack user Priya R (U01…K3M) in Example Slack will be linked to Priya in Example Co. After that, Rovara runs what that Slack user asks as you, in the projects you can use.");
  await expect(page.getByTestId("slack-confirm-email")).toHaveText("Their Slack email matches yours.");
  await expect(page.getByTestId("slack-confirm-expires")).toContainText("expires in");
  await expect(page.getByRole("button", { name: CONNECT })).toBeVisible();
  await expect(page.getByText("Environment")).toHaveCount(0);
  await shot(page, "confirm-email-match");
  // Reloading after the token left the address says the link is used up.
  await page.reload();
  await expect(connect.slackConfirmRefused).toHaveAttribute("data-state", "EXPIRED_OR_USED");

  // Confirm for real: Account says what was linked, then shows Linked.
  await page.goto(`${CONFIRM}/${token}`);
  await page.getByRole("button", { name: CONNECT }).click();
  await page.waitForURL((url) => url.pathname === ROUTES.account && url.search === "");
  await expect(connect.slackLinkNotice).toHaveText("Slack user Priya R in Example Slack is now linked to your Rovara account. Go back to Slack and send your message again.");
  await shot(page, "success-notice");
  await expect(connect.slackDisplay).toHaveText("Priya R");
  await expect(row).toContainText("Linked");
  await expect(connect.slackUnlink).toBeVisible();
  await shot(page, "account-linked");
  // A reload says nothing more of the link (the notice was in the history state, never in the address).
  await page.reload();
  await expect(connect.slackDisplay).toBeVisible();
  await expect(connect.slackLinkNotice).toHaveCount(0);

  // The same link again is used up; a second link for the same Slack user says it is already hers.
  await page.goto(`${CONFIRM}/${token}`);
  await expect(connect.slackConfirmRefused).toHaveAttribute("data-state", "EXPIRED_OR_USED");
  const again = await makeSlackLink(page, { display: "Priya R" });
  await page.goto(`${CONFIRM}/${again}`);
  await expect(connect.slackConfirmRefused).toHaveAttribute("data-state", "ALREADY_YOURS");
  await expect(page.getByTestId("slack-confirm-words")).toHaveText("This Slack account is already linked to you.");

  // The admin's list, then Remove.
  await page.goto(ROUTES.admin.connections);
  await expect(connect.slackPeopleCount).toHaveText("1");
  await expect(connect.slackPeople).toContainText("Slack account Priya R (U01…K3M)");
  await shot(page, "connections-slack-people-linked");
  await page.getByTestId("slack-person-remove").click();
  await page.getByTestId("slack-person-remove-confirm").click();
  await expect(connect.slackPeopleCount).toHaveText("0");

  // Account is back to Not linked; link again from a fresh link and unlink it from Account.
  await page.goto(ROUTES.account);
  await expect(row).toContainText("Not linked.");
  await page.goto(`${CONFIRM}/${await makeSlackLink(page, { display: "Priya R" })}`);
  await page.getByRole("button", { name: CONNECT }).click();
  await expect(connect.slackDisplay).toHaveText("Priya R");
  await connect.slackUnlink.click();
  const dialog = page.getByRole("dialog", { name: "Unlink this Slack account?" });
  await expect(dialog).toContainText("Rovara will stop running Slack messages from it as you. You can link it again any time.");
  await dialog.getByRole("button", { name: "Unlink Slack account" }).click();
  await expect(connect.slackLinkNotice).toHaveText("Your Slack account is unlinked.");
  await expect(row).toContainText("Not linked.");

  if (connectedHere) {
    await page.goto(ROUTES.admin.connections);
    await card.getByTestId("slack-disconnect").click();
    await card.getByTestId("slack-disconnect-confirm").click();
    await expect(card.getByTestId("connections-slack-add")).toBeVisible();
  }
});

test("a link that ran out, a Slack account someone else linked, and a different email are said in plain words", async ({ page }) => {
  const connect = new ConnectPage(page);
  const expired = await makeSlackLink(page, { reset: true, expiresInMs: 1 });
  await page.waitForTimeout(50);
  await page.goto(`${CONFIRM}/${expired}`);
  await expect(connect.slackConfirmRefused).toHaveAttribute("data-state", "EXPIRED_OR_USED");
  await expect(page.getByTestId("slack-confirm-words")).toHaveText(EXPIRED_SENTENCE);
  await expect(page.getByText("Environment")).toHaveCount(0);
  await shot(page, "confirm-expired");

  await page.goto(`${CONFIRM}/${await makeSlackLink(page, { refuse: "linked_to_other" })}`);
  await expect(connect.slackConfirmRefused).toHaveAttribute("data-state", "LINKED_TO_OTHER");
  await expect(page.getByTestId("slack-confirm-words")).toHaveText("That Slack account is already linked to another person in your company. Ask a company owner or admin to remove the old link.");
  await shot(page, "confirm-linked-to-other");
  await page.getByRole("button", { name: "Go to Account" }).click();
  await page.waitForURL((url) => url.pathname === ROUTES.account);

  await page.goto(`${CONFIRM}/${await makeSlackLink(page, { emailMatch: "different" })}`);
  await expect(page.getByTestId("slack-confirm-email")).toHaveText("Their Slack email is different from yours.");
  await page.getByRole("button", { name: "Not me" }).click();
  await page.waitForURL((url) => url.pathname === ROUTES.account);
  await expect(page.getByRole("listitem", { name: "Your Slack account" })).toContainText("Not linked.");
  await expect(connect.slackLinkNotice).toContainText("Nothing was linked.");
});

test("a member never reaches the Connections page, so Rovara never asks for People linked; Account still shows the member's own Slack row", async ({ page }) => {
  await setFakePerson(page, "sam");
  const asked: string[] = [];
  page.on("request", (request) => { const path = new URL(request.url()).pathname; if (path.startsWith("/v1/web/company/slack/people")) asked.push(path); });
  await page.goto(ROUTES.admin.connections);
  await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();
  await expect(page.getByTestId("slack-people")).toHaveCount(0);
  await shot(page, "connections-member-view");
  await page.goto(ROUTES.account);
  await expect(page.getByRole("listitem", { name: "Your Slack account" })).toContainText("Not linked.");
  await shot(page, "account-member-view");
  expect(asked).toEqual([]);
});

test("signed out: the link goes through the app's normal sign-in and comes back to this page with the one confirm button", async ({ page, context, baseURL }) => {
  // Every spec starts in a browser with no app session: the link is opened cold, the app signs in through Code on its own, and lands on the same page, token out of the address.
  const connect = new ConnectPage(page);
  const token = await makeSlackLink(page, { reset: true, display: "Priya R", emailMatch: "match" });
  expect(await context.cookies(baseURL)).toEqual([]);
  await page.goto(`${CONFIRM}/${token}`);
  await expect(connect.slackConfirmReady).toBeVisible();
  expect((await context.cookies(baseURL)).length).toBeGreaterThan(0);
  await expect(page).toHaveURL(`${baseURL}${CONFIRM}`);
  await expect(page.getByRole("button", { name: CONNECT })).toBeVisible();
  await expect(page.getByText("Environment")).toHaveCount(0);
  await shot(page, "confirm-signed-out-returns");
});

test("signed in through an identity that is in no company: the page says so, names who can invite them, and offers no Slack sign-in and no new company", async ({ page, baseURL }) => {
  // G1205-241: the person signed in as a separate identity Rovara knows no company for. The link's own page says it plainly, in place.
  const token = await makeSlackLink(page, { reset: true, display: "Priya R" });
  await new HomePage(page).open();
  await new HomePage(page).expectLoaded();
  await setNoCompany(page, true);
  // A fresh login, as a real person has: Cloud keeps Code's access answer per login for a short while (the access cache, 7c58fa0de), so the change above shows only on a new sign-in.
  await page.context().clearCookies();
  await page.goto(`${CONFIRM}/${token}`);
  const screen = page.getByTestId("slack-link-no-company");
  await expect(screen).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`^${baseURL}${CONFIRM}/`, "u"));
  await expect(screen).toContainText("You're not in a company yet, so this Slack account can't be linked. Ask a company owner or admin to invite you, then open the link again.");
  await expect(page.getByRole("button")).toHaveText(["Use another sign-in method", "Sign out"]);
  await expect(page.getByText(/sign in with slack|create your company|environment/iu)).toHaveCount(0);
  await shot(page, "confirm-not-in-company");
});

test("at phone width (390) the confirm page and the no-company page do not scroll sideways and the long button text wraps", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const noSideScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && document.body.scrollWidth <= window.innerWidth);
  await page.goto(`${CONFIRM}/${await makeSlackLink(page, { reset: true, display: "Priya R" })}`);
  const yes = page.getByRole("button", { name: CONNECT });
  await expect(yes).toBeVisible();
  expect(await noSideScroll()).toBe(true);
  // Wrapped: the label is taller than one line, stays inside the button, and the button inside the screen.
  const box = (await yes.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(box.height).toBeGreaterThan(48);
  expect(await yes.evaluate((element) => element.scrollWidth <= element.clientWidth + 1 && getComputedStyle(element).whiteSpace !== "nowrap")).toBe(true);
  await new HomePage(page).open();
  await new HomePage(page).expectLoaded();
  await setNoCompany(page, true);
  await page.context().clearCookies(); // a fresh login, so the change shows (the access cache, as above)
  await page.goto(`${CONFIRM}/${await makeSlackLink(page, { display: "Priya R" })}`);
  await expect(page.getByTestId("slack-link-no-company")).toBeVisible();
  expect(await noSideScroll()).toBe(true);
});
