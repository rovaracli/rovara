// Browser testing in a project's setup (owner DEC 417/420/421) in the browser, on the pretend Code: Priya (a company owner) sets it up from the checklist's row through the real router and the real Cloud route, checks, approves
// and pauses; Sam (a developer) sees it read-only; a Code without the routes shows no row.
import { expect, test } from "@playwright/test";
import { BrowserTestingPage, PROJECT, SetupTabPage, browserTestingWrites, setBrowserTesting, setFakePerson, setSetupRun } from "./pages/index.js";
import { btView } from "../support/browser-testing-fixtures.js";

test.afterEach(async ({ page }) => { await setBrowserTesting(page, {}); await setSetupRun(page, PROJECT, "none"); await setFakePerson(page, "priya"); });
const view = (state: Parameters<typeof btView>[0], over: Record<string, unknown> = {}) => btView(state, { project: PROJECT, ...over });

test("the owner sets it up from the checklist: Start, Check, Approve, then Pause and Resume; every change reaches Code once, with the listed members only", async ({ page }) => {
  await setSetupRun(page, PROJECT, "ready", true);
  await setBrowserTesting(page, { view: view("not-set-up"), next: view("draft") });
  const tab = new SetupTabPage(page), bt = new BrowserTestingPage(page);
  await tab.open(PROJECT);
  await expect(bt.row).toContainText("Browser testing");
  await expect(bt.row.getByTestId("also-browser-line")).toContainText("Not set up.");
  await bt.row.getByRole("link", { name: "Open" }).click();
  await expect(bt.root).toBeVisible();
  await expect(bt.chip).toHaveText("Not set up");
  await bt.button("Start setting up").click();
  await expect(bt.chip).toHaveText("Draft");
  await expect(page.getByTestId("bt-card-start")).toContainText("npm run start");
  await expect(page.getByTestId("bt-account-viewer")).toContainText("Not tried yet");
  await setBrowserTesting(page, { view: view("draft"), next: view("waiting") });
  await bt.open();
  await bt.button("Check the setup").click();
  await expect(bt.chip).toHaveText("Waiting for approval");
  await setBrowserTesting(page, { view: view("waiting"), next: view("on") });
  await bt.open();
  await bt.button("Approve browser testing").click();
  await expect(bt.chip).toHaveText("On");
  await expect(page.getByTestId("bt-banner-on")).toContainText("Browser testing is on for web.");
  await setBrowserTesting(page, { view: view("on"), next: view("paused") });
  await bt.open();
  await bt.button("Pause browser testing").click();
  await page.getByRole("dialog").getByRole("button", { name: "Pause browser testing" }).click();
  await expect(bt.chip).toHaveText("Paused");
  const writes = await browserTestingWrites(page);
  expect(writes.map((one) => `${one.method} ${one.path.replace(`/v1/app/projects/${PROJECT}/browser-testing`, "")}`)).toEqual(["POST /pause"]);
  expect(JSON.stringify(writes[0]!.body)).not.toMatch(/password|secret|address/iu);
});

test("a developer sees browser testing read-only: the facts and no control", async ({ page }) => {
  await setFakePerson(page, "sam");
  await setSetupRun(page, PROJECT, "ready", true);
  await setBrowserTesting(page, { view: view("on", { canManage: false, viewerRole: "member" }) });
  const bt = new BrowserTestingPage(page);
  await bt.open();
  await expect(bt.root).toContainText("Only a company owner or admin can change browser testing.");
  await expect(bt.root.getByRole("button")).toHaveCount(0);
});

test("a Code without the routes shows no row and the page says it is not available yet", async ({ page }) => {
  await setSetupRun(page, PROJECT, "ready", true);
  await setBrowserTesting(page, { off: true });
  const bt = new BrowserTestingPage(page);
  await new SetupTabPage(page).open(PROJECT);
  await expect(bt.row).toHaveCount(0);
  await page.goto(`/app/projects/${PROJECT}/browser-testing`);
  await expect(page.getByTestId("bt-not-yet")).toBeVisible();
});

test("the Setup tab's Also for this project row links to the page", async ({ page }) => {
  await setBrowserTesting(page, { view: view("on") });
  await new SetupTabPage(page).open(PROJECT);
  await page.getByTestId("also-browser-open").click();
  await expect(page.getByTestId("bt-page")).toBeVisible();
});
