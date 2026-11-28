import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import { AGENT_FIXTURE_ID, agentDirectory, agentProfile } from "../support/agent-fixture.js";
import { AgentsPage } from "./pages/agents.js";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

test("the desktop agent directory filters and opens a profile alongside the workspace", async ({ page }) => {
 const policyViolations: string[] = [];
 await page.exposeFunction("recordAgentPolicyViolation", (directive: string) => { policyViolations.push(directive); });
 await page.addInitScript(() => {
  const report = (window as unknown as { recordAgentPolicyViolation: (directive: string) => void }).recordAgentPolicyViolation;
  document.addEventListener("securitypolicyviolation", event => report(event.violatedDirective));
 });
 await page.route(url => url.pathname === "/v1/web/agents", route => route.fulfill({ json: agentDirectory() }));
 await page.route(url => url.pathname === `/v1/web/agents/${AGENT_FIXTURE_ID}`, route => route.fulfill({ json: agentProfile() }));
 const agents = new AgentsPage(page);
 await agents.open();
 const agent = agents.link("Payments Expert");
 await expect(agent).toBeVisible();
 await agents.search.fill("unmatched query");
 await expect(agents.empty).toBeVisible();
 await agents.search.clear();
 await agents.mine.click();
 await expect(page).toHaveURL(/scope=mine/u);
 await agent.click();
 const profile = agents.profile("Payments Expert");
 await expect(profile.dialog).toContainText("Investigate customer payment failures.");
 await profile.run.click();
 await expect(profile.run).toHaveAttribute("aria-expanded", "false");
 await profile.close.click();
 await expect(agent).toBeFocused();
 await page.evaluate(axeSource);
 for (const colorScheme of ["light", "dark"] as const) {
  await page.emulateMedia({ colorScheme });
  await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme);
  const ids = await page.evaluate(async () => {
   const { axe } = window as unknown as { axe: { run(): Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } };
   return (await axe.run()).violations.map(violation => ({ id: violation.id, targets: violation.nodes.map(node => node.target) }));
  });
  expect(ids).toEqual([]);
 }
 expect(policyViolations).toEqual([]);
});
