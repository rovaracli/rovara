import { expect, test, type Page } from "./fixtures.js";
import { PROJECT, ProjectPage } from "./pages/index.js";
import { plannedQuoteFixture, quoteFixture } from "../support/start-preview-fixture.js";

// Per-plan pricing (Code PR 1832) in the browser. The pretend Code serves no start estimates, so the quote Cloud answers the start box with is set here (the browser's own start-preview call is answered), once in the new shape
// (a Full task that prices only planning) and once in the old one (every stage included). Code's task and plan words are set the same way where the pretend Code has none.
const REGION = { name: "Cost estimates" };
type Raw = ReturnType<typeof quoteFixture>;
const fresh = (raw: Raw, project: string) => ({ ...raw, project, asOf: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() });

const labelled: string[] = [];
async function serveQuotes(page: Page, quote: (text: string) => Raw): Promise<string[]> {
  const asked: string[] = [];
  await page.route("**/v1/web/projects/*/start-preview", async (route) => {
    const body = route.request().postDataJSON() as { inputText?: string; quoteVersion?: number; scopeLabels?: boolean };
    if (body.quoteVersion !== 2) return route.continue();
    asked.push(body.inputText ?? "");
    if (body.scopeLabels === true) labelled.push(body.inputText ?? "");
    return route.fulfill({ json: fresh(quote(body.inputText ?? ""), PROJECT) });
  });
  return asked;
}

test("the start box prices a Full task's planning only, says the rest is priced from the plan, and Quick keeps its whole price", async ({ page }) => {
  await serveQuotes(page, () => plannedQuoteFixture());
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill("Rewrite the billing module");
  const region = page.getByRole("region", REGION);
  await expect(region).toContainText("Planning: up to about $0.60");
  await expect(region).toContainText("The rest is priced from the plan, before any code changes.");
  await expect(region).toContainText("Just do it: typically about $1.00 to $3.00");
  await expect(region).not.toContainText(/Plan first: (?:typically )?about \$\d/u);
});

test("the start box reads an older Code's quote as before: a whole-task range for Full, no planning words", async ({ page }) => {
  await serveQuotes(page, () => quoteFixture());
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill("Rewrite the billing module");
  const region = page.getByRole("region", REGION);
  await expect(region).toContainText("Plan first: typically about $4.00 to $10.00");
  await expect(region).not.toContainText("Planning: up to");
  await expect(region).not.toContainText("priced from the plan");
});

test("the Quick quote follows the request text: a longer text naming files asks again and shows the new price, with no change notice", async ({ page }) => {
  const asked = await serveQuotes(page, (text) => plannedQuoteFixture(text.includes("src/a.ts") ? 6_000_000 : 3_000_000));
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill("Fix the typo");
  const region = page.getByRole("region", REGION);
  await expect(region).toContainText("Just do it: typically about $1.00 to $3.00");
  await project.text.fill("Fix the typo in src/a.ts");
  await expect(region).toContainText("Just do it: typically about $2.00 to $6.00");
  expect(asked).toEqual(["Fix the typo", "Fix the typo in src/a.ts"]);
  await expect(page.getByText(/Cost estimate changed/u)).toHaveCount(0);
});

test("the start box asks Code for scope labels, and still shows the quote when Code answers without them", async ({ page }) => {
  labelled.length = 0;
  await serveQuotes(page, () => plannedQuoteFixture());
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill("Rewrite the billing module again");
  await expect(page.getByRole("region", REGION)).toContainText("Planning: up to about $0.60");
  expect(labelled).toContain("Rewrite the billing module again");
});
