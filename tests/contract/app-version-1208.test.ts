// Stale bundles (beta 2026-12-08): the app's small `/app/version` answer names the main script of the build the server serves now, so an open page can tell it is old without fetching the page.
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createAppHandler } from "../../packages/web/src/server/handler.js";
let directory: string;
beforeAll(async () => {
 directory = await mkdtemp(join(tmpdir(), "rovara-app-version-"));await mkdir(join(directory, "assets"));
 await writeFile(join(directory, "index.html"), '<!doctype html><html><head></head><body><script type="module" crossorigin src="./assets/main-abc123.js"></script></body></html>');
});
afterAll(async () => { if (directory !== undefined) await rm(directory, { recursive: true, force: true }); });
const event = (rawPath: string, method = "GET") => ({ rawPath, headers: {}, requestContext: { http: { method } } });
const app = () => createAppHandler({ appDirectory: directory, assetOrigin: "https://assets.example", realtimeHttpHost: "events.example.test", realtimeWsHost: "socket.example.test" });
it("answers the build's main script as JSON, never cached, with no page and no person's data", async () => {
 const response = await app()(event("/app/version"));
 expect(response.statusCode).toBe(200);expect(JSON.parse(response.body)).toEqual({ version: "main-abc123.js" });
 expect(response.headers["cache-control"]).toBe("no-store");expect(response.headers["content-type"]).toBe("application/json");expect(response.headers["x-content-type-options"]).toBe("nosniff");
});
it("answers GET only, and 503 when the build has no readable page", async () => {
 expect((await app()(event("/app/version", "POST"))).statusCode).toBe(405);
 const empty = await mkdtemp(join(tmpdir(), "rovara-app-version-empty-"));
 try { const answer = await createAppHandler({ appDirectory: empty, assetOrigin: "", realtimeHttpHost: "", realtimeWsHost: "" })(event("/app/version"));expect(answer.statusCode).toBe(503);expect(answer.headers["cache-control"]).toBe("no-store"); } finally { await rm(empty, { recursive: true, force: true }); }
});
it("the page shell itself stays no-store, so a reload always gets the newest build's script names", async () => {
 const page = await app()(event("/app"));expect(page.headers["cache-control"]).toBe("no-store");expect(page.body).toContain('<meta name="rovara-cloud-app" content="main-abc123.js">');
});
