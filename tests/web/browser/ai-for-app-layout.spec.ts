// TEMPORARY (round 4): screenshots of "AI for this app" rows with 0, 1, 3 and 7 connected providers, and the Coding AI dialog, light and dark. Not committed.
import { expect, test, type Page } from "@playwright/test";
const OUT = process.env.SHOTS_OUT ?? "/tmp/shots";
const json = (body: unknown, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const numbers = { tasks: 2, prsOpened: 2, prsMerged: 1, costCents: 6123, unpricedCalls: 1, costIsFloor: true, pricedTasks: 1, foreignCurrencyTasks: 0, endToEndMs: 7500000, endToEndSoFar: true };
const report = { range: {}, asOf: "2026-11-21T15:20:00Z", totals: numbers, projects: ["web"], byFeature: [], byProject: [{ ...numbers, key: "web", name: "web" }], canChange: true, features: [] };
const ORDER = ["gemini", "vertex", "bedrock", "anthropic", "openai", "openrouter", "endpoint"] as const;
const product = (n: number, over: Record<string, unknown> = {}) => {
  const on = new Set(ORDER.slice(0, n));
  const status = (p: string) => (on.has(p as never) ? { connected: true, updatedAt: Date.UTC(2026, 10, 29) } : { connected: false });
  return { project: "web", revision: 3, canChange: true, key: status("gemini"), removedUntil: null, vertex: on.has("vertex") ? { connected: true, projectId: "acme-evals", location: "us-central1", updatedAt: Date.UTC(2026, 10, 29) } : { connected: false },
    bedrock: on.has("bedrock") ? { connected: true, region: "us-west-2", models: [] } : { connected: false },
    providers: { anthropic: status("anthropic"), openai: status("openai"), openrouter: status("openrouter"), endpoint: status("endpoint") }, canConnectEndpoint: true,
    evalBudget: { calls: 20, costMicros: 2_000_000 }, evalApproval: null, paused: null,
    projectLimit: { message: "This project: $50 a month unless you change it." }, companyLimit: { message: "Company limit for app AI: none set.", reached: false }, ...over };
};
async function setup(page: Page, theme: "light" | "dark", routes: Record<string, unknown>) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript((t) => { try { localStorage.setItem("rovara.theme", t); } catch { /* none */ } }, theme);
  await page.route("**/v1/web/org/report*", (r) => (r.request().method() === "GET" ? r.fulfill(json(report)) : r.fallback()));
  for (const [path, body] of Object.entries(routes)) await page.route(`**/v1/web${path}`, (r) => (r.request().method() === "GET" ? r.fulfill(json(body)) : r.fallback()));
}
for (const theme of ["light", "dark"] as const) {
  for (const n of [0, 1, 3, 7]) {
    test(`project rows with ${String(n)} connected (${theme})`, async ({ page }) => {
      await setup(page, theme, { "/projects/web/product-ai": product(n, n === 3 ? { paused: { source: "openrouter", scope: "project", message: "AI is paused for this project. One call cost more than expected on OpenRouter. Other projects are not affected." } } : {}) });
      await page.goto("/app/admin/product-ai");
      await expect(page.getByRole("heading", { name: "AI for this app" }).first()).toBeVisible();
      await expect(page.locator(".g2-row").first()).toBeVisible();
      if (OUT !== undefined) await page.screenshot({ path: `${OUT}/rows-${String(n)}-${theme}.png`, fullPage: true });
      const width = await page.evaluate(() => { const copy = document.querySelector(".g2-row .g2-copy"); const row = document.querySelector(".g2-row"); const card = document.querySelector(".g2-rows"); return { copy: copy?.getBoundingClientRect().width ?? 0, rowRight: row?.getBoundingClientRect().right ?? 0, cardRight: card?.getBoundingClientRect().right ?? 0, overflow: Array.from(document.querySelectorAll(".g2-row *")).some((e) => (e as HTMLElement).getBoundingClientRect().right > (card?.getBoundingClientRect().right ?? 0) + 1) }; });
      expect(width.copy).toBeGreaterThan(300);
      expect(width.overflow).toBe(false);
    });
  }
  test(`coding AI dialog (${theme})`, async ({ page }) => {
    await setup(page, theme, {
      "/org/learning-ai": { revision: 2, canChange: true, accounts: { anthropic: { connected: true, updatedAt: 5 }, openai: { connected: false }, gemini: { connected: true, updatedAt: 5, refusedAt: 9 }, openrouter: { connected: false } }, vertex: { connected: true, projectId: "acme-ml-prod", location: "us-central1", updatedAt: 5 }, lessonsOnly: ["gemini", "vertex"], lessonsOnlyWords: "Lessons only for now. Rovara's agents can't run on this yet.", learningCap: { monthlyUsdMicros: 5_000_000, companyMonthlyUsdMicros: 50_000_000 }, lessonsOn: true, pausedNow: [], pauseReasons: [], removed: [] },
      "/org/agent-ai": { version: 1, source: "anthropic_key", choices: [{ source: "anthropic_key", available: true }, { source: "bedrock_byo", available: true }, { source: "custom_endpoint", available: true }], endpointConnected: true, keysRevision: 4 },
    });
    await page.goto("/app/admin/ai-spending");
    await page.getByRole("button", { name: "Connect company AI" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("list", { name: "Coding AI sources" })).toBeVisible();
    await expect(dialog.getByTestId("source-status-vertex")).toHaveText("Connected");
    if (OUT !== undefined) await dialog.screenshot({ path: `${OUT}/coding-dialog-${theme}.png` });
    const clipped = await dialog.evaluate((d) => { const w = d.querySelector("[aria-label=\"Coding AI sources\"]") as HTMLElement; return { scroll: w.scrollWidth, client: w.clientWidth }; });
    expect(clipped.scroll).toBeLessThanOrEqual(clipped.client + 1);
    await expect(dialog.getByText("Lessons only for now. Rovara's agents can't run on this yet.").first()).toBeVisible();
  });
}
