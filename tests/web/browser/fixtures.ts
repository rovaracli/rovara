// The browser tests' `test`: the app no longer sends a signed-out visit straight to a provider; it opens its own sign-in page (auth phase 0, item 4). A person presses Sign in there,
// so by default every test does the same the moment that button appears (the pretend Code approves at once). A test about the sign-in page itself turns it off with
// `test.use({ autoSignIn: false })` and presses the button itself.
import { test as base } from "@playwright/test";
export * from "@playwright/test";
export const test = base.extend<{ autoSignIn: boolean }>({
  autoSignIn: [true, { option: true }],
  page: async ({ page, autoSignIn }, provide) => {
    if (autoSignIn) await page.addLocatorHandler(page.getByTestId("signed-out-sign-in"), async (button) => { await button.click(); });
    await provide(page);
  },
});
