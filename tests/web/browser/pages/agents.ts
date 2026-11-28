import type { Locator, Page } from "@playwright/test";

export class AgentsPage {
 readonly search: Locator;
 readonly mine: Locator;
 readonly empty: Locator;
 constructor(readonly page: Page) {
  this.search = page.getByRole("searchbox", { name: "Find in these workflows" });
  this.mine = page.getByRole("tab", { name: "Mine", exact: true });
  this.empty = page.getByText("No loaded workflows match your search.");
 }
 async open(): Promise<void> { await this.page.goto("/app/agents"); }
 link(name: string): Locator { return this.page.getByRole("link", { name, exact: true }); }
 profile(name: string) {
  const dialog = this.page.getByRole("dialog", { name });
  return { dialog, run: dialog.getByRole("button", { name: "How it runs" }), close: dialog.getByRole("button", { name: "Close dialog" }) };
 }
}
