import { expect, type Page } from "@playwright/test";
import { FAKE_CODE_URL } from "./lessons.js";

/** The pretend Code's auth wave 2 controls (tests/support/fake-code-auth-p2.ts): a spec's stand-in for what happens elsewhere. */
export async function authP2(page: Page, payload: Record<string, unknown>): Promise<{ alerts?: string[]; waiting?: Array<{ personId: string; name: string }>; decisions: string[]; requests: Array<{ companyId: string; status: string; personId: string }>; linkReturn?: { redirectUri: string; state: string; linkId: string; code: string } }> {
  const answer = await page.request.post(`${FAKE_CODE_URL}/__fake/auth-p2`, { data: payload });
  expect(answer.status()).toBe(200);
  return await answer.json() as Awaited<ReturnType<typeof authP2>>;
}

/** Cloud's own call from the page's session (the CSRF value is the one Cloud gave this browser), for the negative cases a button never makes. */
export async function cloudCall(page: Page, method: string, path: string, options: { body?: unknown; csrf?: boolean } = {}): Promise<{ status: number; body: { error?: { code: string; message: string } } & Record<string, unknown> }> {
  type Answer = { status: number; body: { error?: { code: string; message: string } } & Record<string, unknown> };
  return await page.evaluate(async ({ method, path, body, withCsrf }): Promise<Answer> => {
    const headers: Record<string, string> = { accept: "application/json" };
    if (withCsrf) headers["x-rovara-csrf"] = ((await (await fetch("/v1/web/me")).json()) as { csrf: string }).csrf;
    if (body !== undefined) headers["content-type"] = "application/json";
    const answer = await fetch(`/v1/web${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const parsed = await answer.json().catch(() => ({})) as Answer["body"];
    return { status: answer.status, body: parsed };
  }, { method, path, body: options.body, withCsrf: options.csrf !== false });
}

/** Stands in for the provider (GitHub): the page Cloud sends the browser to answers with the return through Code, the way the provider's own redirect does. `state` overrides the returned state (a mismatch). */
export async function standInForProvider(page: Page, options: { state?: string } = {}): Promise<void> {
  await page.route("https://github.com/**", async (route) => {
    const linkId = new URL(route.request().url()).searchParams.get("link") ?? "";
    const made = await authP2(page, { linkReturn: linkId });
    const back = made.linkReturn!;
    const target = new URL(back.redirectUri);
    target.searchParams.set("state", options.state ?? back.state);
    target.searchParams.set("link_id", back.linkId);
    target.searchParams.set("link_code", back.code);
    await route.fulfill({ status: 302, headers: { location: target.toString() } });
  });
}
