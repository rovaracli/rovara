import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";

/**
 * Mocks 12-11 (lane MB): keeps one full-page picture of the built screen as `<name>.png` when MOCKS_SHOTS_DIR names a folder, at the width of the mock's own frame
 * (1440 on a computer, 390 on a phone); without the variable it does nothing. The picture is compared by eye with `mocks-1211/home-admin/png/<name>.png`.
 */
export async function mockShot(page: Page, name: string, width = 1440): Promise<void> {
  const dir = process.env["MOCKS_SHOTS_DIR"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  const before = page.viewportSize() ?? { width: 1280, height: 720 };
  await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true });
  await page.setViewportSize(before);
}
