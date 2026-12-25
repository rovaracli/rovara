import { expect, test } from "./fixtures.js";

// With the public signup switch off (the default server), every address and the sign-up page are what they were before the public entry existed.
test.describe("public entry with the signup switch off", () => {
  test.use({ autoSignIn: false });
  test("/ moves to the app, the public pages are not served, and the sign-up page keeps its old words and its one plain button", async ({ page, request }) => {
    const root = await request.get("/", { maxRedirects: 0 });
    expect(root.status()).toBe(302);
    expect(root.headers()["location"]).toBe("/app");
    for (const path of ["/pricing", "/docs/quickstart"]) expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
    for (const method of ["head", "post"] as const) expect((await request[method]("/", { maxRedirects: 0 })).status(), method).toBe(302);
    await page.goto("/app/signup");
    await expect(page.getByRole("heading", { name: "Start with Rovara" })).toBeVisible();
    await expect(page.getByText("A free trial starts when you connect GitHub.")).toBeVisible();
    await expect(page.getByText("Turn a useful way of working into something your team can use together.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign up or sign in" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Quickstart|Pricing|Get help/u })).toHaveCount(0);
  });
});
