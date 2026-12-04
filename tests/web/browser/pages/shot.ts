import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";

/** Keeps a full-page screenshot when UX_SHOTS names a folder; without it, does nothing. */
export async function shot(page: Page, name: string): Promise<void> {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true });
}
