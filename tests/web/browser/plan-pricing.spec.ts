import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage } from "./pages/index.js";
import { plannedQuoteFixture, quoteFixture } from "../support/start-preview-fixture.js";

// Per-plan pricing (Code PR 1832) in the browser. The pretend Code serves no start estimates, so the quote Cloud answers the start box with is set here (the browser's own start-preview call is answered), once in the new shape
// (a Full task that prices only planning) and once in the old one (every stage included). Code's task and plan words are set the same way where the pretend Code has none.
const REGION = { name: "Quick and Full cost estimates" };
type Raw = ReturnType<typeof quoteFixture>;
const fresh = (raw: Raw, project: string) => ({ ...raw, project, asOf: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() });

async function serveQuotes(page: Page, quote: (text: string) => Raw): Promise<string[]> {
  const asked: string[] = [];
  await page.route("**/v1/web/projects/*/start-preview", async (route) => {
    const body = route.request().postDataJSON() as { inputText?: string; quoteVersion?: number };
    if (body.quoteVersion !== 2) return route.continue();
    asked.push(body.inputText ?? "");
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
  await expect(region).toContainText("Quick: usually about $1.00, up to $3.00");
  await expect(region).not.toContainText(/Full: usually about/u);
});

test("the start box reads an older Code's quote as before: a whole-task range for Full, no planning words", async ({ page }) => {
  await serveQuotes(page, () => quoteFixture());
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill("Rewrite the billing module");
  const region = page.getByRole("region", REGION);
  await expect(region).toContainText("Full: usually about $4.00, up to $10.00");
  await expect(region).not.toContainText("Planning: up to");
  await expect(region).not.toContainText("priced from the plan");
});

test("the Quick quote follows the request text: a longer text naming files asks again and shows the new price, with no change notice", async ({ page }) => {
  const asked = await serveQuotes(page, (text) => plannedQuoteFixture(text.includes("src/a.ts") ? 6_000_000 : 3_000_000));
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill("Fix the typo");
  const region = page.getByRole("region", REGION);
  await expect(region).toContainText("Quick: usually about $1.00, up to $3.00");
  await project.text.fill("Fix the typo in src/a.ts");
  await expect(region).toContainText("Quick: usually about $2.00, up to $6.00");
  expect(asked).toEqual(["Fix the typo", "Fix the typo in src/a.ts"]);
  await expect(page.getByText(/Cost estimate changed/u)).toHaveCount(0);
});

// The plan card on the session's stream (the pretend Code has no plan approval for a started task): the session read is given Code's estimate for the task, and the decisions read a plan card for it, in each shape.
type Card = { id: string; taskId?: string; next: { text: string; costUsd?: number }; runLimit?: { currentUsd?: number; proposedUsd: number } };
async function planCardOnStream(page: Page, shape: { next: { text: string; costUsd?: number }; runLimit?: { currentUsd?: number; proposedUsd: number }; runEstimate?: Record<string, unknown> }): Promise<void> {
  let taskId!: (id: string) => void;
  const known = new Promise<string>((resolve) => { taskId = resolve; });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { session: { status: string; body: { task: { taskId: string; runEstimate?: unknown } } } };
    taskId(body.session.body.task.taskId);
    if (shape.runEstimate !== undefined) body.session.body.task.runEstimate = shape.runEstimate;
    body.session.status = "needs_person";
    await route.fulfill({ response, json: body });
  });
  await page.route(/\/v1\/web\/decisions$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { cards: Card[]; digests: Record<string, string> };
    const id = await known, template = body.cards.find((card) => card.id.startsWith("approve_plan:"))!;
    const { runLimit: _runLimit, ...rest } = template;
    void _runLimit;
    const card: Card = { ...rest, id: `approve_plan:${id}`, taskId: id, next: shape.next, ...(shape.runLimit === undefined ? {} : { runLimit: shape.runLimit }) };
    await route.fulfill({ response, json: { ...body, cards: [card], total: 1, digests: { [card.id]: "a".repeat(64) } } });
  });
}
const ESTIMATE = { lowUsd: 1.2, highUsd: 2.8, runLimitUsd: 3.9, stopAtUsd: 3.9, basis: "default", samples: 0 };

test("the plan card says 'This plan' and the limit if you approve when the plan was priced from its own plan", async ({ page }) => {
  await planCardOnStream(page, { next: { text: "Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request", costUsd: 2.8 }, runLimit: { currentUsd: 1, proposedUsd: 3.9 }, runEstimate: ESTIMATE });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Plan priced from the plan ${String(Date.now())}`);
  const cost = page.getByTestId("approval-cost");
  await expect(cost).toContainText("This plan: usually about $1.20, up to $2.80");
  await expect(cost).not.toContainText("Estimate:");
  // One limit line, from the card's choices, in place of "Task limit: now / once you approve".
  await expect(page.getByText("Limit if you approve: $3.90 (spent so far plus up to)")).toHaveCount(1);
  await expect(page.getByText(/Task limit: .* once you approve/u)).toHaveCount(0);
});

test("the plan card keeps the older Estimate line when Code has not changed its words", async ({ page }) => {
  await planCardOnStream(page, { next: { text: "Builds in about 25 minutes, about $3.10, opens a pull request", costUsd: 3.1 }, runEstimate: { ...ESTIMATE, highUsd: 3.1, runLimitUsd: 6.2, stopAtUsd: 6.2 } });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Plan priced whole ${String(Date.now())}`);
  await expect(page.getByTestId("approval-cost")).toHaveText("Estimate: usually about $1.20, up to $3.10 · limit $6.20");
});

test("a member's plan card carries no dollars: no cost lines at all", async ({ page }) => {
  await planCardOnStream(page, { next: { text: "Rovara builds the change and opens a pull request" } });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Plan for a member ${String(Date.now())}`);
  await expect(page.getByTestId("session-stream")).toBeVisible();
  await expect(page.getByTestId("approval-cost")).toHaveCount(0);
});
