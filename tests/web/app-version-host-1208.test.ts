// The browser host's answer to "is there a newer build?": the small `/app/version` route against the main script this page loaded (beta 2026-12-08, stale bundles).
import { describe, expect, it, vi } from "vitest";
import { createBrowserHost } from "../../packages/web/src/browser-host.js";
describe("the browser host's answer", () => {
 const origin = "https://cell.example";
 function host(version: unknown, loaded: string | null, ok = true) {
  const fetch = vi.fn(async () => ok ? new Response(JSON.stringify({ version }), { status: 200 }) : new Response("{}", { status: 503 }));
  const win = { location: { origin, pathname: "/app/live", search: "", assign: vi.fn() }, fetch,
   document: { querySelector: () => (loaded === null ? null : { getAttribute: () => loaded }) },
   localStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }, sessionStorage: { getItem: () => null, setItem: () => undefined } } as unknown as Parameters<typeof createBrowserHost>[0];
  return { host: createBrowserHost(win), fetch };
 }
 it("is yes only when /app/version names a different main script than the page loaded", async () => {
  expect(await host("main-new.js", "https://cdn.example/app/assets/main-old.js").host.newerAppAvailable!()).toBe(true);
  expect(await host("main-old.js", "https://cdn.example/app/assets/main-old.js").host.newerAppAvailable!()).toBe(false);
  expect(await host("main-new.js", null).host.newerAppAvailable!()).toBe(false);
  expect(await host("../evil", "https://cdn.example/app/assets/main-old.js").host.newerAppAvailable!()).toBe(false);
  expect(await host("main-new.js", "https://cdn.example/app/assets/main-old.js", false).host.newerAppAvailable!()).toBe(false);
 });
 it("asks the small version route, not the page, and never from the cache", async () => {
  const h2 = host("main-new.js", "https://cdn.example/app/assets/main-old.js");await h2.host.newerAppAvailable!();
  expect(h2.fetch).toHaveBeenCalledWith("/app/version", expect.objectContaining({ cache: "no-store", credentials: "same-origin" }));
 });
});
