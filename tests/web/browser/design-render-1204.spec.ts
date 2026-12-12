import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "./fixtures.js";
import { PROJECT, ProjectPage, SessionPage } from "./pages/index.js";

// Batch 1204AF: the Design panel of the one task page shows the design a design document carries (approach, changes, trade-offs, risks, the requirements it covers), and the chips of "Covers requirements" open the
// requirement in the Requirements panel. A design written before that shows its requirements as before, with a quiet note. Screens are kept with UX_SHOTS=<folder>.
const at = "2026-12-04T12:00:00.000Z";
const artifact = (type: string, index: number) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: at });
const CLAIMS = ["A payment that times out is retried up to three times.", "A payment is never charged twice."];
const DESIGN = {
  approach: "A retry loop wraps the charge call and waits twice as long after each failure. The payment's own id is stored as a key, so a repeated charge does nothing.",
  changes: [
    { area: "repo/payments/src/retry.ts", change: "Adds the retry loop with a growing wait.", why: "It is the behaviour the first requirement asks for." },
    { area: "repo/payments/src/charge.ts", change: "Passes the payment id as an idempotency key.", why: "A retry can never charge twice." },
  ],
  interfaces: [{ what: "charge() options", change: "Takes an optional retry limit; the default is three." }],
  alternatives: [{ option: "Retry in the queue worker", whyNot: "It would retry charges the caller already gave up on." }],
  risks: [{ risk: "A slow gateway holds a retry open.", mitigation: "Each try has its own timeout." }],
  covers: [{ requirementId: "1", how: "The loop retries." }, { requirementId: "2", how: "The key stops a second charge." }],
};
const doc = (name: string, design: boolean) => ({ taskId: "x", document: name, version: 1, approved: true, current: true, versions: [1], summary: { headline: name === "design" ? "Retry with a growing wait" : "Retries are bounded", checks: [] }, requirements: CLAIMS.map((claim, index) => ({ id: String(index + 1), title: claim, criteria: [{ id: String(index + 1), when: "", then: claim, taskIds: [] }] })), notChanging: [], files: name === "design" && !design ? ["repo/payments/src/retry.ts"] : [], risks: [], cited: [], ...(name === "design" && design ? { design: DESIGN } : {}) });

async function setUp(page: Page, withDesign: boolean): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 1300 });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { session: { status: string; body: { task: { workflow?: Record<string, unknown> } } } };
    const task = body.session.body.task;
    body.session.status = "running";
    task.workflow = { ...(task.workflow ?? {}), path: "FULL", stage: "IMPLEMENT", state: "RUNNING", artifacts: ["requirements", "design"].map((name, index) => artifact(name, index)) };
    await route.fulfill({ response, json: body });
  });
  for (const name of ["requirements", "design"] as const) await page.route(new RegExp("/tasks/[^/]+/documents/" + name + "$", "u"), (route) => route.fulfill({ json: doc(name, withDesign) }));
  await page.route(/\/v1\/web\/decisions$/u, (route) => route.fulfill({ json: { cards: [], total: 0, tabs: {}, details: {}, digests: {}, dropped: 0 } }));
}
async function shot(page: Page, name: string): Promise<void> {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  await expect(page.getByRole("navigation", { name: "Workspace" })).toBeVisible();
  await page.screenshot({ path: join(dir, `${name}.png`) });
}
async function open(page: Page, title: string): Promise<SessionPage> {
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(`${title} ${String(Date.now())}`);
  const task = new SessionPage(page);
  await expect(task.stageRow).toBeVisible();
  await page.reload();
  await expect(task.stageRow).toBeVisible();
  return task;
}

test("the Design panel shows the design, and a requirement chip opens that requirement in the Requirements panel", async ({ page }) => {
  await setUp(page, true);
  const task = await open(page, "Design render");
  await task.stage("Design").click();
  const design = task.panel.getByRole("region", { name: "Design", exact: true });
  await expect(design.getByTestId("design-sections")).toBeVisible();
  await expect(design.getByRole("heading", { level: 3 })).toHaveText(["Approach", "What changes", "Interfaces", "Considered and not chosen", "Risks", "Covers requirements"]);
  await expect(design).toContainText("src/retry.ts");
  await expect(design).not.toContainText("repo/payments/");
  await expect(design).not.toContainText("A payment is never charged twice.");
  await shot(page, "design-panel-full-design");
  await design.getByRole("link", { name: "2 A payment is never charged twice." }).click();
  await expect(task.stage("Requirements")).toHaveAttribute("aria-selected", "true");
  const row = task.panel.locator("#requirements-requirement-2");
  await expect(row).toHaveAttribute("data-linked", "true");
  await expect(row).toContainText("A payment is never charged twice.");
  await expect(row).toBeInViewport();
  await shot(page, "requirements-panel-linked-requirement");
});

test("a design written before full designs shows its requirements as before, with a quiet note", async ({ page }) => {
  await setUp(page, false);
  const task = await open(page, "Old design");
  await task.stage("Design").click();
  const design = task.panel.getByRole("region", { name: "Design", exact: true });
  await expect(design.getByTestId("design-old-note")).toHaveText("This design was written before Rovara wrote full designs.");
  await expect(design).toContainText("A payment is never charged twice.");
  await expect(design.getByTestId("design-sections")).toHaveCount(0);
  await shot(page, "design-panel-old-design");
});
