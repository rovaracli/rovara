// Guided onboarding PR 11 in the browser, on the pretend Code: Add to Slack in onboarding (optional, "Set up later"), Slack's return bound to Cloud's cookie, the
// "signed in from A but added to B" question, a project's Slack channel (picker, /invite then Check, change, remove) and its Linear team (Connect Linear, pick,
// remove) in Project settings. The pretend Code keeps its Slack and Linear state for the run, so these run in order.
import { expect, test } from "./fixtures.js";
import { shot } from "./pages/shot.js";
import { ConnectPage, FAKE_LINEAR_CODES, FAKE_SLACK_CODES, HomePage, ROUTES } from "./pages/index.js";

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ page }) => {
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
});

test("Add to Slack is optional and not a setup step any more: it opens by address, then Add to Slack, Slack, and back: 'Rovara is in Example Slack'", async ({ page, baseURL }) => {
  const connect = new ConnectPage(page);
  // The guided setup is two steps (Connect GitHub, Pick repos): no Slack step in it.
  await page.goto(ROUTES.firstDay);
  await expect(page.getByTestId("onboard-step-github")).toBeVisible();
  await expect(page.getByTestId("onboard-step-repositories")).toBeVisible();
  await expect(page.getByTestId("onboard-step-slack")).toHaveCount(0);
  // The old address still opens the step.
  await page.goto(`${ROUTES.firstDay}?step=slack`);
  await expect(connect.slackStep).toHaveAttribute("data-state", "open");
  await expect(connect.slackStep).toContainText("Optional");
  const { state, redirectUri } = await connect.pressAndStopAt(connect.slackAdd, "slack.com");
  expect(redirectUri).toBe(`${baseURL}/api/connect/slack/callback`);
  await connect.returnFrom("slack", { code: FAKE_SLACK_CODES.connected, state });
  await page.waitForURL((url) => url.pathname === ROUTES.firstDay && url.search === "?slack=result");
  await expect(connect.slackConnected).toHaveText("Rovara is in Example Slack.");
  await page.goto(`${ROUTES.firstDay}?step=slack`);
  await expect(connect.slackConnectedLine).toHaveText("Rovara is in Example Slack.");
});

test("a Slack return without Cloud's cookie, with another state, or a replay does nothing but say 'Start again from Rovara.'", async ({ page, context }) => {
  const connect = new ConnectPage(page);
  // Slack is connected by now, so the step shows done; a refused return's "Try again" starts a fresh Add to Slack.
  await page.goto(`${ROUTES.firstDay}?slack=start_again&step=slack`);
  const { state } = await connect.pressAndStopAt(connect.slackAdd, "slack.com");
  await connect.returnFrom("slack", { code: FAKE_SLACK_CODES.connected, state: "Q".repeat(43) });
  await expect(connect.slackRefused).toHaveText("Start again from Rovara.");
  expect((await context.cookies()).some((cookie) => cookie.name === "rovara_cloud_slack")).toBe(false);
  await connect.returnFrom("slack", { code: FAKE_SLACK_CODES.connected, state });
  await expect(connect.slackRefused).toHaveText("Start again from Rovara.");
  expect(new URL(page.url()).search).toBe("?slack=start_again");
});

test("added to another workspace than the sign-in's: 'You signed in from … but added Rovara to …. Keep it?'", async ({ page }) => {
  const connect = new ConnectPage(page);
  await page.goto(`${ROUTES.firstDay}?slack=start_again&step=slack`);
  const { state } = await connect.pressAndStopAt(connect.slackAdd, "slack.com");
  await connect.returnFrom("slack", { code: FAKE_SLACK_CODES.other, state });
  await expect(connect.slackMismatch).toContainText("You signed in from Example Slack but added Rovara to Side Project Slack. Keep it?");
  await connect.slackKeep.click();
  await expect(connect.slackConnected).toHaveText("Rovara is in Side Project Slack.");
});

test("Project settings: link a private channel after /invite and Check, change it, remove it", async ({ page }) => {
  const connect = new ConnectPage(page);
  await page.goto(`${ROUTES.project("web")}?tab=settings`);
  await expect(connect.channelRow).toBeVisible();
  await connect.channelSelect.selectOption("GPRIVATE1");
  await connect.channelLink.click();
  await expect(connect.inviteNeeded).toContainText("Type `/invite @Rovara` in the channel, then press Check.");
  await connect.channelCheck.click();
  await expect(connect.channelLinked).toHaveText("Linked to #private-team.");
  await connect.channelChange.click();
  await connect.channelSelect.selectOption("CWEBDEV01");
  await connect.channelLink.click();
  await expect(connect.channelLinked).toHaveText("Linked to #web-dev.");
  await connect.channelRemove.click();
  await expect(connect.channelNote).toContainText("Channel removed.");
});

test("Project settings: find a channel by searching its name or pasting its id, and the linked card shows its name", async ({ page }) => {
  const connect = new ConnectPage(page);
  await page.goto(`${ROUTES.project("web")}?tab=settings`);
  await expect(connect.channelRow).toBeVisible();
  const picker = page.getByTestId("slack-channel-picker");
  await picker.getByTestId("slack-channel-search").fill("web-d");
  await expect(connect.channelSelect.locator("option:not([value=''])")).toHaveText(["#web-dev"]);
  await picker.getByTestId("slack-channel-search").fill("CWEBDEV01");
  await picker.getByTestId("slack-channel-use-id").click();
  await expect(connect.channelSelect).toHaveValue("CWEBDEV01");
  await connect.channelLink.click();
  await expect(connect.channelLinked).toHaveText("Linked to #web-dev.");
  await page.reload();
  await expect(connect.channelLinked).toHaveText("Linked to #web-dev.");
  await connect.channelRemove.click();
  await expect(connect.channelNote).toContainText("Channel removed.");
});

test("an open Slack picker survives a narrow window, a focus and a visibility change (nothing is unmounted)", async ({ page }) => {
  const connect = new ConnectPage(page);
  await page.goto(`${ROUTES.project("web")}?tab=settings`);
  await expect(connect.channelRow).toBeVisible();
  await connect.channelSelect.selectOption("GPRIVATE1");
  await connect.channelLink.click();
  await expect(connect.inviteNeeded).toBeVisible();
  // Mark the very elements: a remount would make new ones without the mark.
  await page.evaluate(() => { document.querySelector('[data-testid="slack-invite-needed"]')?.setAttribute("data-mark", "same"); document.querySelector('[data-testid="slack-channel-picker"]')?.setAttribute("data-mark", "same"); });
  await page.setViewportSize({ width: 600, height: 720 });
  await page.evaluate(() => { window.dispatchEvent(new Event("focus")); document.dispatchEvent(new Event("visibilitychange")); });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => { window.dispatchEvent(new Event("focus")); document.dispatchEvent(new Event("visibilitychange")); });
  await page.waitForTimeout(500);
  await expect(page.locator('[data-testid="slack-invite-needed"][data-mark="same"]')).toBeVisible();
  await expect(page.locator('[data-testid="slack-channel-picker"][data-mark="same"]')).toBeVisible();
  await connect.channelCheck.click();
  await expect(connect.channelLinked).toHaveText("Linked to #private-team.");
  await connect.channelRemove.click();
  await expect(connect.channelNote).toContainText("Channel removed.");
});

test("Project settings: the Slack channel picker is one control with one label (search box and list share it)", async ({ page }) => {
  const connect = new ConnectPage(page);
  await page.goto(`${ROUTES.project("web")}?tab=settings`);
  await expect(connect.channelRow).toBeVisible();
  const picker = page.getByTestId("slack-channel-picker");
  await expect(picker.locator("label")).toHaveCount(1);
  await expect(picker.getByLabel("Slack channel")).toBeVisible();
  await picker.getByTestId("slack-channel-search").fill("web");
  await expect(connect.channelSelect.locator("option", { hasText: "#web-dev" })).toHaveCount(1);
  await shot(page, "slack-picker-light");
});

test("Project settings: Connect Linear, back to the same page, pick the project's team, remove it", async ({ page, baseURL }) => {
  const connect = new ConnectPage(page);
  await page.goto(`${ROUTES.project("web")}?tab=settings`);
  await expect(connect.linearRow).toContainText("Connect Linear once");
  const { state, redirectUri } = await connect.pressAndStopAt(connect.linearConnect, "linear.app");
  expect(redirectUri).toBe(`${baseURL}/api/connect/linear/callback`);
  // Cancel at Linear first: nothing happens, and a fresh press is needed.
  await connect.returnFrom("linear", { error: "access_denied", state });
  await page.waitForURL((url) => url.pathname === ROUTES.project("web") && url.search === "?tab=settings&linear=cancelled");
  await expect(connect.linearRefused).toHaveText("Linear wasn't connected. You can connect it any time.");
  const again = await connect.pressAndStopAt(connect.linearConnect.first(), "linear.app");
  await connect.returnFrom("linear", { code: FAKE_LINEAR_CODES.connected, state: again.state });
  await page.waitForURL((url) => url.pathname === ROUTES.project("web") && url.search === "?tab=settings&linear=result");
  await expect(connect.linearConnected).toHaveText("Connected to Linear workspace Example Linear.");
  await connect.teamSelect.selectOption("lin-team-web");
  await connect.teamSave.click();
  await expect(connect.team).toHaveText("Team: Web team (WEB)");
  await connect.teamRemove.click();
  await expect(page.getByTestId("linear-note")).toHaveText("Linear team removed.");
});
