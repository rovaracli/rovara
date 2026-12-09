// DEC 253z onboarding in the browser, on the pretend Code: a person Code names no company for lands on "You're not in a company yet", creates
// a company with an operator's invite code (Code's fixed words on a wrong one) and lands on the first-day flow after signing in again; an
// invite link opens "Join <company> on Rovara" and joins through Code's sign-in, and a link that can't be used says the one sentence.
import { expect, test } from "./fixtures.js";
import { CompanyOnboardingPage, FAKE_INVITE_CODE, HomePage, ROUTES, setFakePerson, setNoCompany } from "./pages/index.js";

test.afterEach(async ({ page }) => { await setFakePerson(page, "sam"); await setNoCompany(page, false); await setFakePerson(page, "priya"); await setNoCompany(page, false); });

test("a person with no company is sent to create one, and lands on the first-day flow once it's made", async ({ page }) => {
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
  await setNoCompany(page, true);
  // Cloud keeps Code's access answer per login for a short while (Rovara-cloud 7c58fa0de, the access cache), so a change made at the pretend Code mid-login is not
  // seen at once. A real person reaches this page from a fresh sign-in; so does the test: the session cookie goes, and the app signs in again (fixtures.ts presses Sign in).
  await page.context().clearCookies();
  const screens = new CompanyOnboardingPage(page);
  await page.goto(ROUTES.home);
  await expect(screens.noCompany).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(ROUTES.start);
  await expect(page.getByRole("heading", { name: "Let's find your team" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Have an invite?" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Already use Rovara another way?" })).toBeVisible();
  await screens.create.click();
  await expect(screens.createForm).toBeVisible();
  await expect(screens.submit).toBeDisabled();
  await screens.name.fill("Nova Labs");
  await screens.code.fill("inv_wrongcode0001");
  await screens.submit.click();
  await expect(screens.error).toHaveText("This access code can't be used. Ask the Rovara team for a new one.");
  await screens.code.fill(FAKE_INVITE_CODE);
  // AUTH-P1 (item 17): no second sign-in. Cloud gives the session its company, so the browser goes straight to setup and never visits Code's sign-in again.
  const signIns: string[] = [];
  page.on("request", (request) => { if (new URL(request.url()).pathname === "/v1/auth/authorize" || new URL(request.url()).pathname === "/v1/auth/browser/authorize") signIns.push(request.url()); });
  await screens.submit.click();
  await page.waitForURL((url) => url.pathname === ROUTES.firstDay);
  expect(signIns).toEqual([]);
  // The company is named once (when it was made): no second naming screen, and the old address opens the app.
  await page.goto("/app/welcome");
  await page.waitForURL((url) => url.pathname === "/app");
  await expect(page.getByLabel("Company name")).toHaveCount(0);
});

test("a person who is already in a company is sent Home from the Start, create-company and no-company addresses, never shown 'not in a company yet'", async ({ page }) => {
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
  for (const path of [ROUTES.start, "/app/create-company", "/app/no-company"]) {
    await page.goto(path);
    await page.waitForURL((url) => url.pathname === "/app");
    await home.expectLoaded();
    await expect(page.getByText("You're not in a company yet")).toHaveCount(0);
  }
});

test("an invite link carries Code's secret, opens the join page with the company's name, and joins a person with no company through Code's sign-in; a used or broken link says one sentence", async ({ page }) => {
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
  // An admin's invite, made through the app's own route (Code pre-approves the email; Cloud keeps the invite).
  const inviteUrl = await page.evaluate(async () => {
    const me = await (await fetch("/v1/web/me")).json() as { csrf: string };
    const answer = await fetch("/v1/web/org/invites", { method: "POST", headers: { "content-type": "application/json", "x-rovara-csrf": me.csrf }, body: JSON.stringify({ requestId: crypto.randomUUID(), role: "member", email: "sam@example.test" }) });
    return (await answer.json() as { inviteUrl: string }).inviteUrl;
  });
  const link = new URL(inviteUrl);
  expect(link.pathname).toBe(ROUTES.join);
  // DEC 254h: the link carries Code's single-use invite secret (the pretend Code's prefix), in the fragment only.
  expect(link.hash).toMatch(/^#invite=rvi_[A-Za-z0-9_-]{32}$/u);
  const secret = link.hash.slice("#invite=".length);
  // Try a different verified account, then one with no verified email. Both refusals keep the invite live.
  await page.context().clearCookies();
  await setFakePerson(page, "priya");
  await setNoCompany(page, true);
  const screens = new CompanyOnboardingPage(page);
  const seen: string[] = [];
  page.on("request", (request) => { seen.push(request.url()); });
  await page.goto(link.pathname + link.hash);
  await expect(page.getByRole("heading", { name: /^Join .+ on Rovara$/u })).toBeVisible();
  // Read once and dropped from the address.
  expect(page.url()).not.toContain(secret);
  await screens.joinSignIn.click();
  await page.waitForURL((url) => url.pathname === ROUTES.join && url.searchParams.get("email") === "mismatch");
  await expect(page.getByRole("heading", { name: "This invite is for another email" })).toBeVisible();
  await expect(screens.joinEmailRefused).toContainText("different email");
  await expect(page.getByTestId("join-what-next")).toContainText("Sign in another way");
  // Neither the page nor the address holds the invited address whole (it is masked) or the invite's secret.
  expect(await page.content()).not.toContain("sam@example.test");
  expect(page.url()).not.toContain("sam@");
  await setFakePerson(page, "sam", null);
  await page.goto(link.pathname + link.hash);
  await screens.joinSignIn.click();
  await page.waitForURL((url) => url.pathname === ROUTES.join && url.searchParams.get("email") === "unverified");
  await expect(page.getByRole("heading", { name: "This sign-in has no verified email" })).toBeVisible();
  expect(await page.content()).not.toContain("sam@example.test");
  // The intended account can retry from the original invite fragment after either refusal.
  await setFakePerson(page, "sam");
  await page.goto(link.pathname + link.hash);
  await screens.joinSignIn.click();
  await page.waitForURL((url) => url.pathname === ROUTES.home && url.searchParams.get("joined") === "1");
  // After the link, only Code's authorize URL carried the secret: no Cloud address did.
  const carrying = seen.filter((url) => url.includes(secret));
  expect(carrying.length).toBe(3);
  expect(carrying.every((url) => new URL(url).pathname === "/v1/auth/authorize")).toBe(true);
  expect(page.url()).not.toContain(secret);
  expect(await page.content()).not.toContain(secret);
  // Used now: the same link can't be used again.
  await page.goto(link.pathname + link.hash);
  await expect(screens.joinUnusable).toContainText("This invite can't be used. Ask your company admin for a new one.");
  await page.goto(`${ROUTES.join}#invite=${"q".repeat(43)}`);
  await expect(screens.joinUnusable).toContainText("This invite can't be used. Ask your company admin for a new one.");
});

test("a wrong account does not spend the invite: 'Sign in another way' joins the right account from the same page, with no second look at the link (item 18)", async ({ page }) => {
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
  const inviteUrl = await page.evaluate(async () => {
    const me = await (await fetch("/v1/web/me")).json() as { csrf: string };
    const answer = await fetch("/v1/web/org/invites", { method: "POST", headers: { "content-type": "application/json", "x-rovara-csrf": me.csrf }, body: JSON.stringify({ requestId: crypto.randomUUID(), role: "member", email: "sam@example.test" }) });
    return (await answer.json() as { inviteUrl: string }).inviteUrl;
  });
  const link = new URL(inviteUrl);
  await page.context().clearCookies();
  await setFakePerson(page, "priya");
  await setNoCompany(page, true);
  const screens = new CompanyOnboardingPage(page);
  await page.goto(link.pathname + link.hash);
  await screens.joinSignIn.click();
  await page.waitForURL((url) => url.pathname === ROUTES.join && url.searchParams.get("email") === "mismatch");
  await expect(page.getByTestId("join-what-next")).toContainText("Sign in another way");
  // The wrong person tries once more: still refused, still no company.
  await page.getByTestId(/^join-another/u).first().click();
  await page.waitForURL((url) => url.pathname === ROUTES.join && url.searchParams.get("email") === "mismatch");
  // The invited person signs in another way, from this page (the link is not opened again).
  await setFakePerson(page, "sam");
  await page.getByTestId(/^join-another/u).first().click();
  await page.waitForURL((url) => url.pathname === ROUTES.home && url.searchParams.get("joined") === "1");
  // The invite is spent now: the same link says the one sentence.
  await page.goto(link.pathname + link.hash);
  await expect(screens.joinUnusable).toContainText("This invite can't be used. Ask your company admin for a new one.");
});
