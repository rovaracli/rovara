// Guided onboarding PR 2 in the browser, on the pretend Code: Connect GitHub goes to GitHub with Cloud's cookie, GitHub's return lands on onboarding
// with the outcome (a request sent, a list to choose from, connected), and a return without Cloud's cookie or with another state does nothing.
import { expect, test } from "@playwright/test";
import { FAKE_GITHUB_CODES, GithubConnectPage, HomePage, ROUTES } from "./pages/index.js";

test.beforeEach(async ({ page }) => {
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
});

test("a person without GitHub admin rights sends a request, with a link to copy for their admin", async ({ page }) => {
  const github = new GithubConnectPage(page);
  await page.goto(`${ROUTES.firstDay}?step=github`);
  const state = await github.pressConnect();
  await github.returnFromGithub({ setup_action: "request", state });
  await page.waitForURL((url) => url.pathname === ROUTES.firstDay && url.searchParams.get("github") === "result");
  await expect(github.requested).toContainText("Request sent. We'll show it here when your GitHub admin approves.");
  await expect(github.adminLink).toHaveValue("https://github.com/apps/rovara-fake/installations/new");
});

test("Rovara already on GitHub: a list to choose from; another company's account can't be chosen; choosing connects", async ({ page }) => {
  const github = new GithubConnectPage(page);
  await page.goto(`${ROUTES.firstDay}?step=github`);
  const state = await github.pressConnect();
  await github.returnFromGithub({ code: FAKE_GITHUB_CODES.choose, state });
  await expect(github.choose).toBeVisible();
  await expect(github.choices).toHaveCount(2);
  await expect(github.choices.nth(0)).toContainText("We found Rovara on example. Connect it?");
  await expect(github.choices.nth(1)).toContainText("We found Rovara on other-co. It's connected to a different Rovara company.");
  await expect(github.choices.nth(1).getByRole("button")).toHaveCount(0);
  await github.choices.nth(0).getByRole("button", { name: "Connect it" }).click();
  await expect(github.connected).toHaveText("Connected to example");
});

test("installed on GitHub and back: 'Connected to example', and the step shows Done from the company's connections", async ({ page }) => {
  const github = new GithubConnectPage(page);
  await page.goto(`${ROUTES.firstDay}?step=github`);
  const state = await github.pressConnect();
  await github.returnFromGithub({ installation_id: "5001", setup_action: "install", code: FAKE_GITHUB_CODES.connected, state });
  await expect(github.connected).toHaveText("Connected to example");
  await expect(page.getByTestId("onboard-step-github")).toContainText("Done");
  // The landing address carries one fixed word, never a value GitHub sent.
  expect(new URL(page.url()).search).toBe("?github=result");
});

test("a return with no Cloud cookie, another state, or a replay does nothing but say 'Start again from Rovara.'", async ({ page, context }) => {
  const github = new GithubConnectPage(page);
  await page.goto(`${ROUTES.firstDay}?step=github`);
  const state = await github.pressConnect();
  const other = "Q".repeat(43);
  await github.returnFromGithub({ installation_id: "5001", code: FAKE_GITHUB_CODES.connected, state: other });
  await expect(github.refused).toHaveText("Start again from Rovara.");
  await expect(github.tryAgain).toBeVisible();
  // The binding was spent by that try, and the cookie cleared: the right state now does nothing either.
  expect((await context.cookies()).some((cookie) => cookie.name === "rovara_cloud_github")).toBe(false);
  await github.returnFromGithub({ installation_id: "5001", code: FAKE_GITHUB_CODES.connected, state });
  await expect(github.refused).toHaveText("Start again from Rovara.");
  expect(page.url()).not.toContain(state);
});

// Batch 1205G: "Add another GitHub account or organization". Code binds more than one installation to a company, so the second connect is a normal connect: GitHub's install page opens, the return lands on the same page as the first
// one ("Connected to second-org", never "Start again from Rovara"), and the Connections list then holds both accounts.
test("Add another GitHub account: the new organization appears after the return, beside the first, with no 'Start again'", async ({ page }) => {
  const github = new GithubConnectPage(page);
  await page.goto(`${ROUTES.firstDay}?step=github`);
  const first = await github.pressConnect();
  await github.returnFromGithub({ installation_id: "5001", setup_action: "install", code: FAKE_GITHUB_CODES.connected, state: first });
  await expect(github.connected).toHaveText("Connected to example");
  await page.goto(ROUTES.admin.connections);
  const section = page.getByTestId("connections-github");
  await expect(section).toContainText("example");
  await expect(section).not.toContainText("second-org");
  const add = page.getByTestId("connections-github-add");
  await expect(add).toHaveText("Add another GitHub account or organization");
  let state: string | undefined;
  await page.route("https://github.com/**", async (route) => { state = new URL(route.request().url()).searchParams.get("state") ?? undefined; await route.fulfill({ status: 200, contentType: "text/html", body: "<title>GitHub</title>" }); });
  await add.click();
  await page.waitForURL((url) => url.hostname === "github.com");
  await page.unroute("https://github.com/**");
  expect(state).toMatch(/^[A-Za-z0-9_-]{43}$/u);
  expect(state).not.toBe(first);
  await github.returnFromGithub({ installation_id: "5003", setup_action: "install", code: FAKE_GITHUB_CODES.connected, state: state! });
  await expect(github.connected).toHaveText("Connected to second-org");
  await expect(github.refused).toHaveCount(0);
  expect(new URL(page.url()).search).toBe("?github=result");
  await page.goto(ROUTES.admin.connections);
  await expect(page.getByTestId("connections-github")).toContainText("example");
  await expect(page.getByTestId("connections-github")).toContainText("second-org");
});
