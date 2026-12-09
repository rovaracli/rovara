import { expect, test, type Page } from "./fixtures.js";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { HomePage, InboxPage, PROJECT, ProjectPage, SessionPage, seedInbox } from "./pages/index.js";

// Batch 1204Y: a task has ONE page. The Now bar under the header holds the one current decision (Approve / Request changes inline); the stage row is its progress and its menu; the story is the wide column
// and the work opens in a side panel. An older `?view=details` link lands on the page with the right stage open, and the Inbox and Home decide the same card with the same buttons.
// The pretend Code gives a started task no plan card, so the decisions read is given one for it (and remembers once it is approved), as plan-pricing.spec.ts does.

/** Screens are kept when UX_SHOTS names a folder. */
async function shot(page: Page, name: string): Promise<void> {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}

const fixtures = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const FIXTURE_TASK = "11111111-1111-4111-8111-111111111111";
interface Card { id: string; taskId?: string; [key: string]: unknown }
/** Serves the plan card for the task the page reads (until it is approved) and takes the approval; returns what was sent. */
async function planWaiting(page: Page): Promise<{ sent: string[]; taskId: () => string }> {
  const state = { id: "", decided: false, sent: [] as string[] };
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { session: { body: { task: { taskId: string } } } };
    state.id = body.session.body.task.taskId;
    await route.fulfill({ response, json: body });
  });
  await page.route(/\/v1\/web\/decisions$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { cards: Card[]; digests: Record<string, string>; details: Record<string, unknown>; choices?: Record<string, unknown> };
    if (state.id === "" || state.decided) { await route.fulfill({ response, json: { ...body, cards: [], total: 0, tabs: {}, digests: {}, details: {}, choices: {} } }); return; }
    // The card in Code's own shape (with Request changes), for this task.
    const view = JSON.parse(JSON.stringify(fixtures.views["approve_plan"]).replaceAll(FIXTURE_TASK, state.id)) as { cards: Card[] };
    await route.fulfill({ response, json: { ...body, ...view } });
  });
  await page.route(/\/v1\/web\/decisions\/approve_plan\/[^/]+\/(approve|request-changes)$/u, async (route) => {
    state.sent.push(route.request().url().split("/").slice(-1)[0]!);
    state.decided = true;
    await route.fulfill({ json: { cardId: "approve_plan:plan1", outcome: "approved", remainingTabs: [] } });
  });
  return { sent: state.sent, taskId: () => state.id };
}

test("the Now bar holds the decision with Approve inline, stays put, and shows the receipt once it is approved", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const waiting = await planWaiting(page);
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Now bar ${String(Date.now())}`);
  await expect.poll(() => waiting.taskId()).not.toBe("");
  await page.reload();
  const task = new SessionPage(page);
  const bar = task.nowBar;
  await expect(bar.getByText("Approve this plan and start the build?")).toBeVisible();
  const approve = bar.getByRole("button", { name: "Approve", exact: true });
  await expect(approve).toBeInViewport({ ratio: 1 });
  await expect(bar.getByRole("button", { name: "Request changes" })).toBeVisible();
  const toTop = () => page.evaluate(() => { window.scrollTo(0, 0); for (const element of document.querySelectorAll("*")) element.scrollTop = 0; });
  await toTop();
  // The bar is above the stage row and the story.
  const before = await bar.boundingBox(), row = await task.stageRow.boundingBox();
  expect(before!.y + before!.height).toBeLessThanOrEqual(row!.y + 1);
  await shot(page, "now-bar-waiting");
  await approve.click();
  await expect.poll(() => waiting.sent).toEqual(["approve"]);
  // The decision's buttons are gone; since the one-card settle (415188322) the bar keeps the receipt in the card's place instead of emptying.
  await expect(bar.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "Request changes" })).toHaveCount(0);
  await expect(bar.getByTestId("decision-settled")).toContainText(/^Approved by you/u);
  // The bar is still there, in the same place, saying what is going on.
  await expect(bar).toBeVisible();
  await toTop();
  const after = await bar.boundingBox();
  expect(after!.y).toBe(before!.y);
});

test("the stage row is the menu: a stage opens its work in the side panel, and the address keeps it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Stage switching ${String(Date.now())}`);
  const task = new SessionPage(page);
  await expect(task.stageRow).toBeVisible();
  const names = await task.stageRow.getByRole("tab").evaluateAll((tabs) => tabs.map((tab) => (tab.textContent ?? "").split(":")[0]));
  expect(names).toEqual(["Plan", "Changes", "Proof", "Pull request"]);
  for (const [label, hash] of [["Changes", "#changes"], ["Proof", "#checks"], ["Pull request", "#pull-request"], ["Plan", "#plan"]] as const) {
    await task.stage(label).click();
    await expect(task.stage(label)).toHaveAttribute("aria-selected", "true");
    await expect(task.panel.getByRole("region", { name: label, exact: true })).toBeVisible();
    expect(new URL(page.url()).hash).toBe(hash);
  }
  // The story stays the wide column while the panel is open.
  const story = await page.getByTestId("session-stream").locator(".rv-stream-main").boundingBox(), panel = await task.panel.boundingBox();
  expect(story!.width).toBeGreaterThan(panel!.width);
  await shot(page, "stage-switching");
});

test("an older ?view=details link lands on the one page with the right stage open", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Details redirect ${String(Date.now())}`);
  const task = new SessionPage(page);
  const id = task.sessionIdFromAddress();
  await page.goto(`/s/${id}?view=details#tests`);
  await expect(task.stageRow).toBeVisible();
  await expect(page.getByTestId("task-page")).toHaveCount(0);
  const address = new URL(page.url());
  expect(address.pathname).toBe(`/s/${id}`);
  expect(address.search).toBe("");
  expect(address.hash).toBe("#checks");
  await expect(task.stage("Proof")).toHaveAttribute("aria-selected", "true");
  // With no stage named, it lands on the page's own first view.
  await page.goto(`/s/${id}?view=details`);
  await expect(task.stageRow).toBeVisible();
  expect(new URL(page.url()).search).toBe("");
});

test("the Inbox shows the same decision, approves it in place and leaves a receipt", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const title = `Inbox approve ${String(Date.now())}`;
  const waiting = await planWaiting(page);
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(title);
  await expect.poll(() => waiting.taskId()).not.toBe("");
  await seedInbox(page, { off: false, clear: true, rows: [{ taskTitle: title, kind: "needs_you", atMs: Date.now() }] });
  const inbox = new InboxPage(page);
  await inbox.open();
  const attention = page.getByRole("region", { name: "Inbox attention" });
  await attention.getByRole("button", { name: new RegExp(title, "u") }).first().click();
  const preview = page.getByRole("region", { name: "Inbox preview" });
  const decision = preview.getByTestId("inbox-decision");
  await expect(decision.getByText("Approve this plan and start the build?")).toBeVisible();
  await expect(decision.getByRole("button", { name: "Request changes" })).toBeVisible();
  // The facts are on one line (no label over a value), and the build time is said once.
  await expect(decision.locator("[data-decision-facts]")).toBeVisible();
  await expect(decision.locator("dt")).toHaveCount(0);
  const next = (await decision.locator("[data-decision-next]").textContent()) ?? "";
  expect(next.match(/minutes/gu)?.length).toBe(1);
  // One way to the task: the pane's "Open task" button, not also the card's "Open the details".
  await expect(preview.getByRole("link", { name: "Open task" })).toHaveCount(1);
  await expect(preview.getByText("Open the details")).toHaveCount(0);
  await shot(page, "inbox-approve");
  await decision.getByRole("button", { name: "Approve", exact: true }).click();
  await expect.poll(() => waiting.sent).toEqual(["approve"]);
  await expect(preview.getByTestId("inbox-receipt")).toContainText("You approved the plan");
  await expect(preview.getByTestId("inbox-decision")).toHaveCount(0);
  await shot(page, "inbox-approved");
});

test("Home decides the same card with the same buttons", async ({ page }) => {
  const waiting = await planWaiting(page);
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`Home approve ${String(Date.now())}`);
  await expect.poll(() => waiting.taskId()).not.toBe("");
  const home = new HomePage(page);
  await home.open();
  await expect(home.decisions).toBeVisible();
  const card = home.decisions.getByRole("listitem").first();
  await expect(card.getByRole("button", { name: "Request changes" })).toBeVisible();
  await card.getByRole("button", { name: "Approve", exact: true }).click();
  await expect.poll(() => waiting.sent).toEqual(["approve"]);
  await expect(home.decisions).toHaveCount(0);
});
