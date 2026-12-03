import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage } from "./pages/index.js";
import { plannedQuoteFixture, quoteFixture } from "../support/start-preview-fixture.js";

// Per-plan pricing (Code PR 1832) in the browser. The pretend Code serves no start estimates, so the quote Cloud answers the start box with is set here (the browser's own start-preview call is answered), once in the new shape
// (a Full task that prices only planning) and once in the old one (every stage included). Code's task and plan words are set the same way where the pretend Code has none.
const REGION = { name: "Quick and Full cost estimates" };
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
type Card = { id: string; kind?: string; taskId?: string; question?: string; next: { text: string; costUsd?: number }; runLimit?: { currentUsd?: number; proposedUsd: number }; evidence?: unknown[]; actions?: Array<{ kind: string }>; rejectReasons?: string[]; risk?: string };
type Shape = { next: { text: string; costUsd?: number }; runLimit?: { currentUsd?: number; proposedUsd: number }; runEstimate?: Record<string, unknown>; runEstimateFromPlan?: true; card?: (template: Card, id: string) => Card };
async function planCardOnStream(page: Page, shape: Shape): Promise<void> {
  let taskId!: (id: string) => void;
  const known = new Promise<string>((resolve) => { taskId = resolve; });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { session: { status: string; body: { task: { taskId: string; runEstimate?: unknown; runEstimateFromPlan?: true } } } };
    taskId(body.session.body.task.taskId);
    if (shape.runEstimate !== undefined) body.session.body.task.runEstimate = shape.runEstimate;
    if (shape.runEstimateFromPlan === true) body.session.body.task.runEstimateFromPlan = true;
    body.session.status = "needs_person";
    await route.fulfill({ response, json: body });
  });
  await page.route(/\/v1\/web\/decisions$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { cards: Card[]; digests: Record<string, string> };
    const id = await known, template = body.cards.find((card) => card.id.startsWith("approve_plan:"))!;
    const { runLimit: _runLimit, ...rest } = template;
    void _runLimit;
    const plain: Card = { ...rest, id: `approve_plan:${id}`, taskId: id, next: shape.next, ...(shape.runLimit === undefined ? {} : { runLimit: shape.runLimit }) };
    const card = shape.card === undefined ? plain : shape.card(plain, id);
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
  await expect(page.getByTestId("approval-cost")).toHaveText("Estimate: usually about $1.20, up to $3.10 · Limit set when you approve the plan");
});

test("a member's plan card carries no dollars: no cost lines at all", async ({ page }) => {
  await planCardOnStream(page, { next: { text: "Rovara builds the change and opens a pull request" } });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Plan for a member ${String(Date.now())}`);
  await expect(page.getByTestId("session-stream")).toBeVisible();
  await expect(page.getByTestId("approval-cost")).toHaveCount(0);
});

test("the plan card reads the task's runEstimateFromPlan: 'This plan' even when the card's words are the older ones", async ({ page }) => {
  await planCardOnStream(page, { next: { text: "Builds in 20 to 45 minutes, usually about $1.20, up to $2.80, and opens a pull request", costUsd: 2.8 }, runLimit: { currentUsd: 1, proposedUsd: 3.9 }, runEstimate: ESTIMATE, runEstimateFromPlan: true });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Plan priced by field ${String(Date.now())}`);
  const cost = page.getByTestId("approval-cost");
  await expect(cost).toContainText("This plan: usually about $1.20, up to $2.80");
  await expect(cost).not.toContainText("Estimate:");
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

// The planning card ("Planning needs more than expected") and the plan only an owner or admin approves, as the decisions read serves them.
const spendCard = (risk: "low" | "medium", member: boolean) => (template: Card, id: string): Card => ({
  ...template, id: `approve_spend:${id}`, kind: "approve_spend", taskId: id, risk,
  question: member ? "Planning needs more than expected: allow more?" : "Planning needs more than expected: allow up to $2.00 more?",
  next: member ? { text: "Planning goes on once more is allowed." } : { text: "Planning goes on with $2.00 more.", costUsd: 2 },
  evidence: [{ kind: "cost", label: "Planning", value: member ? "Used what was expected" : "Used what was expected; $2.00 more asked", state: "warning" }],
  actions: [{ kind: "approve", label: "Allow more", href: `/v1/app/decisions/approve_spend/${id}/approve`, method: "POST" }, { kind: "reject", label: "Close task", href: `/v1/app/decisions/approve_spend/${id}/reject`, method: "POST" }, { kind: "open", label: "Open", href: `/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa?decision=${encodeURIComponent("approve_spend:" + id)}`, method: "GET" }] as never,
  rejectReasons: ["wrong_problem", "wrong_approach", "too_big", "missing_test", "not_now", "other"],
});
test("the planning card asks 'allow up to $X more?', with Allow more and Close task (which asks once)", async ({ page }) => {
  await planCardOnStream(page, { next: { text: "x" }, card: spendCard("low", false) });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Planning needs more ${String(Date.now())}`);
  await expect(page.getByText("Planning needs more than expected: allow up to $2.00 more?").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Allow more" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Close task" }).first().click();
  await expect(page.getByTestId("close-task-ask")).toContainText("Close this task?");
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(page.getByTestId("close-task-ask")).toHaveCount(0);
});
test("a member's planning card names no figure", async ({ page }) => {
  await planCardOnStream(page, { next: { text: "x" }, card: spendCard("low", true) });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Planning needs more member ${String(Date.now())}`);
  await expect(page.getByText("Planning needs more than expected: allow more?").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Allow more" }).first()).toBeVisible();
  await expect(page.getByText(/more than expected: allow up to \$/u)).toHaveCount(0);
});
const adminPlan = (viewerMay: boolean) => (template: Card): Card => ({
  ...template, next: { text: "Builds in 12 to 25 minutes, This plan: usually about $20.00, up to $30.00, and opens a pull request.", costUsd: 30 },
  evidence: [...(template.evidence ?? []), { kind: "other", label: "Who approves", value: "A company owner or admin", state: "warning" }],
  actions: (template.actions ?? []).filter((action) => action.kind !== "approve" || viewerMay),
});
test("a plan above $25 says who approves; a viewer who may not gets no Approve and a plain line", async ({ page }) => {
  await planCardOnStream(page, { next: { text: "x" }, card: adminPlan(false) });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Plan above 25 viewer may not ${String(Date.now())}`);
  await expect(page.getByText("A company owner or admin").first()).toBeVisible();
  await expect(page.getByTestId("plan-needs-admin").first()).toContainText("Only a company owner or admin can approve it.");
  await expect(page.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
});
test("a plan above $25 keeps Approve for a viewer who may approve it, with the chip and no line", async ({ page }) => {
  await planCardOnStream(page, { next: { text: "x" }, card: adminPlan(true) });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Plan above 25 viewer may ${String(Date.now())}`);
  await expect(page.getByText("A company owner or admin").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve", exact: true }).first()).toBeVisible();
  await expect(page.getByTestId("plan-needs-admin")).toHaveCount(0);
});
