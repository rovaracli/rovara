import { createHash } from "node:crypto";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { brotliCompressSync, gzipSync, brotliDecompressSync, gunzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAppHandler, environmentOf } from "../../packages/web/src/server/handler.js";
import { renderShell } from "../../packages/web/src/server/shell.js";
import { appHeaders } from "../../packages/web/src/server/headers.js";
import { publicPolicy } from "../../packages/web/src/server/public-pages.js";
const CDN = "https://assets.example", HTTP = "events.example.test", WS = "socket.example.test";
const script = "console.log('fixture-only');", css = "body{color:blue}";
let directory: string;
beforeAll(async () => {
 directory = await mkdtemp(join(tmpdir(), "rovara-web-handler-"));await mkdir(join(directory, "assets"));
 await writeFile(join(directory, "index.html"), '<!doctype html><html lang="en"><head><link rel="icon" href="./assets/icon-fixture.svg"><link rel="stylesheet" crossorigin href="./assets/main-fixture.css"></head><body><div id="root"></div><script type="module" crossorigin src="./assets/main-fixture.js"></script></body></html>');
 for (const [name, content] of [["main-fixture.js", script], ["main-fixture.css", css], ["icon-fixture.svg", '<svg xmlns="http://www.w3.org/2000/svg"></svg>']] as const) {
  await writeFile(join(directory, "assets", name), content);await writeFile(join(directory, "assets", name + ".br"), brotliCompressSync(content));await writeFile(join(directory, "assets", name + ".gz"), gzipSync(content));
 }
});
afterAll(async () => { if (directory !== undefined) await rm(directory, { recursive: true, force: true }); });
const event = (rawPath: string, method = "GET", headers: Record<string, string> = {}) => ({ rawPath, headers, requestContext: { http: { method } } });
const app = (assetOrigin = CDN) => createAppHandler({ appDirectory: directory, assetOrigin, realtimeHttpHost: HTTP, realtimeWsHost: WS });
describe("the cell app shell and its immutable files", () => {
 it("serves each app route and a real session link with the exact restrictive headers", async () => {
  for (const path of ["/app", "/app/", "/app/live", "/app/projects/web/agents", "/s/ses_aaaaaaaaaaaaaaaaaaaa", "/t/6f9d0c1e-2b3a-4c5d-8e7f-001122334455"]) {
   const response = await app()(event(path));expect(response.statusCode).toBe(200);expect(response.isBase64Encoded ?? false).toBe(false);
   const nonce = /<meta name="csp-nonce" content="([A-Za-z0-9_-]+)">/.exec(response.body)?.[1];expect(nonce).toBeTruthy();
   expect(response.body).toContain('<meta name="rovara-cloud-app" content="main-fixture.js">');
   expect(response.headers).toEqual({ ...appHeaders({ assetOrigin: CDN, realtimeHttpHost: HTTP, realtimeWsHost: WS }, nonce!), "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
   expect(response.headers["content-security-policy"]).toBe(`default-src 'none'; script-src 'self' ${CDN}; style-src 'self' ${CDN} 'nonce-${nonce}'; style-src-attr 'unsafe-hashes' 'sha256-3oFxofzq3N//6J8H86e9ul4WT2OkJrtonB66gn/TLJw='; img-src 'self' data: ${CDN}; font-src ${CDN}; connect-src 'self' https://${HTTP} wss://${WS}; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; require-trusted-types-for 'script'; trusted-types 'none'`);
   expect(response.headers["x-frame-options"]).toBe("DENY");expect(response.headers["x-content-type-options"]).toBe("nosniff");expect(response.headers["referrer-policy"]).toBe("same-origin");expect(response.headers["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=()");
   expect(response.headers["cross-origin-opener-policy"]).toBe("same-origin-allow-popups");expect(response.body).not.toContain("./assets/");
   for (const name of ["main-fixture.js", "main-fixture.css", "icon-fixture.svg"]) expect(response.body).toContain(`${CDN}/app/assets/${name}`);
  }
 });
 it("sends no Referer from the pages whose address carries a one-time token (the Slack link and the People confirm), with no-store, and keeps same-origin everywhere else", async () => {
  for (const path of ["/app/account/slack/link/" + "A".repeat(32), "/app/account/slack/link", "/app/people/confirm/6f9d0c1e-2b3a-4c5d-8e7f-001122334455.33333333-3333-4333-8333-333333333333", "/app/people/confirm"]) {
   const response = await app()(event(path));expect(response.statusCode).toBe(200);
   expect(response.headers["referrer-policy"], path).toBe("no-referrer");expect(response.headers["cache-control"], path).toBe("no-store");
  }
  for (const path of ["/app/account", "/app/account/github", "/app/people", "/app/account/slack/linked"]) expect((await app()(event(path))).headers["referrer-policy"], path).toBe("same-origin");
 });
 it("pins HSTS for the cell shell and every asset encoding", async () => {
  for (const path of ["/app", "/app/live", "/s/ses_aaaaaaaaaaaaaaaaaaaa", "/app/assets/main-fixture.js", "/app/assets/main-fixture.css", "/app/assets/icon-fixture.svg"]) {
   for (const encoding of ["", "gzip", "br"]) {
    const response = await app("")(event(path, "GET", { "accept-encoding": encoding }));
    expect(response.statusCode).toBe(200);
    expect(response.headers["strict-transport-security"]).toBe("max-age=31536000; includeSubDomains");
   }
  }
 });
 it("creates a fresh nonce per shell response", async () => {
  const handler = app();const first = await handler(event("/app")), second = await handler(event("/app"));
  expect(first.body).not.toBe(second.body);expect(first.headers["content-security-policy"]).not.toBe(second.headers["content-security-policy"]);
 });
 it("refuses malformed links, traversal and other methods", async () => {
  for (const path of ["/s/not-an-id", "/t/not-an-id", "/t/6f9d0c1e-2b3a-4c5d-8e7f-001122334455/extra", "/t/", "/s/ses_aaaaaaaaaaaaaaaaaaaa/extra", "/other", "/app/assets/../index.html", "/app/assets/%2e%2e/index.html", "/app/assets/a%2fb.js", "/app/assets/a%5cb.js", "/app/assets/a\\b.js", "/app/assets//main-fixture.js", "/app/assets/missing.js"]) expect((await app("")(event(path))).statusCode, path).toBe(404);
  const post = await app()(event("/app", "POST"));expect(post.statusCode).toBe(405);expect(post.headers.allow).toBe("GET");
 });
 it("leaves CloudFront files to the distribution", async () => { expect((await app()(event("/app/assets/main-fixture.js"))).statusCode).toBe(404); });
 it("serves cell-hosted Brotli, gzip and plain bytes with immutable cache and Vary", async () => {
  for (const [accept, encoding] of [["br, gzip", "br"], ["gzip", "gzip"], ["", undefined], ["br;q=0, gzip", "gzip"], ["br;q=0, gzip;q=1, *;q=1", "gzip"], ["gzip;q=0", undefined]] as const) {
   const response = await app("")(event("/app/assets/main-fixture.js", "GET", { "accept-encoding": accept }));
   expect(response.statusCode).toBe(200);expect(response.isBase64Encoded).toBe(true);expect(response.headers["content-encoding"]).toBe(encoding);expect(response.headers.vary).toBe("accept-encoding");expect(response.headers["cache-control"]).toBe("public, max-age=31536000, immutable");expect(response.headers["content-type"]).toBe("text/javascript; charset=utf-8");
   const bytes = Buffer.from(response.body, "base64");expect((encoding === "br" ? brotliDecompressSync(bytes) : encoding === "gzip" ? gunzipSync(bytes) : bytes).toString()).toBe(script);
  }
  const shell = await app("")(event("/app"));expect(shell.body).toContain('href="/app/assets/icon-fixture.svg"');expect(shell.headers["content-security-policy"]).not.toContain(CDN);
 });
 it("serves stylesheet and icon bytes with types accepted under nosniff", async () => {
  for (const [file, type, content] of [["main-fixture.css", "text/css; charset=utf-8", css], ["icon-fixture.svg", "image/svg+xml", '<svg xmlns="http://www.w3.org/2000/svg"></svg>']]) {
   const response = await app("")(event("/app/assets/" + file));expect(response.statusCode).toBe(200);expect(response.headers["content-type"]).toBe(type);expect(response.headers["x-content-type-options"]).toBe("nosniff");expect(Buffer.from(response.body, "base64").toString()).toBe(content);
  }
 });
 it("refuses origins or nonces that could escape their shell or policy context", () => {
  for (const origin of ["http://assets.example", "https://fixture@assets.example", "https://:fixture@assets.example", "https://assets.example/path", "https://assets.example/?v=1", "https://assets.example/#v"]) expect(() => appHeaders({ assetOrigin: origin, realtimeHttpHost: HTTP, realtimeWsHost: WS }, "fixture")).toThrow("Invalid web hosting configuration.");
  expect(() => appHeaders({ assetOrigin: CDN, realtimeHttpHost: HTTP, realtimeWsHost: WS }, "fixture'quoted")).toThrow("Invalid response nonce.");
  expect(() => renderShell("<head></head>", CDN, 'fixture"quoted')).toThrow("Invalid response nonce.");
  for (const host of ["*.example", "bad..host", "https://example", "example;script-src"]) expect(appHeaders({ assetOrigin: "", realtimeHttpHost: host, realtimeWsHost: host }, "fixture")["content-security-policy"]).toContain("connect-src 'self';");
 });
 it("omits unavailable realtime hosts instead of opening a wildcard connection policy", () => {
  const headers = appHeaders({ assetOrigin: "", realtimeHttpHost: "", realtimeWsHost: "" }, "fixture");expect(headers["content-security-policy"]).toContain("connect-src 'self';");expect(headers["content-security-policy"]).not.toContain("*");
 });
});

describe("the app's style policy", () => {
 it("allows exactly one style attribute, WebKit's own select style, and never unsafe-inline", () => {
  const policy = appHeaders({ assetOrigin: CDN, realtimeHttpHost: HTTP, realtimeWsHost: WS }, "nonceFixture")["content-security-policy"]!;
  const directive = (name: string) => policy.split("; ").find(part => part === name || part.startsWith(name + " "));
  expect(directive("style-src-attr")).toBe("style-src-attr 'unsafe-hashes' 'sha256-3oFxofzq3N//6J8H86e9ul4WT2OkJrtonB66gn/TLJw='");
  // That hash is the base64 SHA-256 of the one string WebKit writes on a native <select>.
  expect(createHash("sha256").update("text-overflow:inherit").digest("base64")).toBe("3oFxofzq3N//6J8H86e9ul4WT2OkJrtonB66gn/TLJw=");
  expect(policy).not.toContain("unsafe-inline");
  expect(policy.match(/style-src-attr/g)).toHaveLength(1);
  expect(directive("style-src")).toBe("style-src 'self' " + CDN + " 'nonce-nonceFixture'");
 });
});

describe("the addresses people type (auth phase 0, item 3)", () => {
 it("moves /, /login, /signin, /logout and /signout to the app's own pages, with a redirect that changes nothing", async () => {
  for (const [from, to] of [["/", "/app"], ["/login", "/app/sign-in"], ["/signin", "/app/sign-in"], ["/logout", "/app/sign-out"], ["/signout", "/app/sign-out"]] as const) {
   const response = await app()(event(from));
   expect(response.statusCode, from).toBe(302);expect(response.headers.location, from).toBe(to);expect(response.headers["cache-control"]).toBe("no-store");expect(response.headers["strict-transport-security"]).toBe("max-age=31536000; includeSubDomains");expect(response.body).toBe("");
  }
 });
 it("a sign-out address is only a page (GET): a POST to it is refused, and look-alike addresses stay not found", async () => {
  for (const path of ["/logout", "/signout", "/login", "/"]) expect((await app()(event(path, "POST"))).statusCode, path).toBe(405);
  for (const path of ["/logout/", "/Logout", "/login/x", "/signin%2f", "//", "/sign-out"]) expect((await app()(event(path))).statusCode, path).toBe(404);
 });
 it("serves the sign-in and sign-out pages as the app shell", async () => {
  for (const path of ["/app/sign-in", "/app/sign-out", "/app/signed-out"]) { const response = await app()(event(path));expect(response.statusCode).toBe(200);expect(response.body).toContain('<meta name="rovara-cloud-app"'); }
 });
});

describe("the page's environment (auth phase 0, items 10 and 12)", () => {
 it("carries the Request access form address, from CLOUD_REQUEST_ACCESS_URL, only when it is an https link that cannot break out of the tag", async () => {
  expect(environmentOf({ CLOUD_REQUEST_ACCESS_URL: "https://forms.example.com/x" })).toEqual({ slackLinkCommand: false, requestAccessUrl: "https://forms.example.com/x" });
  expect(environmentOf({ CLOUD_REQUEST_ACCESS_URL: "" })).toEqual({ slackLinkCommand: false });
  const handler = createAppHandler({ appDirectory: directory, assetOrigin: CDN, realtimeHttpHost: HTTP, realtimeWsHost: WS, environment: { requestAccessUrl: "https://forms.example.com/x" } });
  expect((await handler(event("/app/create-company"))).body).toContain('<meta name="rovara-request-access-url" content="https://forms.example.com/x">');
  expect((await app()(event("/app"))).body).not.toContain("rovara-request-access-url");
  for (const bad of ['https://x.example/"><script>alert(1)</script>', "javascript:alert(1)", "http://x.example", "https://x.example/a b", "https://x.example/?a=1&b=2", "https://x.example/\n"]) expect(renderShell("<head></head>", CDN, "n1", { requestAccessUrl: bad })).not.toContain("rovara-request-access-url");
 });
 it("production's page carries no label and no command", async () => {
  const body = (await app()(event("/app"))).body;
  expect(body).not.toContain("rovara-environment");expect(body).not.toContain("rovara-slack-link-command");
 });
 it("a labelled page carries the label and, where installed, the Slack command, as two meta tags", async () => {
  const handler = createAppHandler({ appDirectory: directory, assetOrigin: CDN, realtimeHttpHost: HTTP, realtimeWsHost: WS, environment: { label: "Beta", slackLinkCommand: true } });
  const body = (await handler(event("/app/account"))).body;
  expect(body).toContain('<meta name="rovara-environment" content="Beta">');expect(body).toContain('<meta name="rovara-slack-link-command" content="on">');
 });
 it("drops a label that is not a short plain word, so nothing can break out of the tag", () => {
  for (const label of ['Beta"><script>alert(1)</script>', "<b>", "", "a".repeat(30), "9Beta", "Be\nta"]) expect(renderShell("<head></head>", CDN, "n1", { label })).not.toContain("rovara-environment");
 });
 it("reads the label and command from the deployment's variables, and nothing else", () => {
  expect(environmentOf({})).toEqual({ slackLinkCommand: false });
  expect(environmentOf({ CLOUD_ENVIRONMENT_LABEL: "Beta", CLOUD_SLACK_LINK_COMMAND: "on" })).toEqual({ label: "Beta", slackLinkCommand: true });
  expect(environmentOf({ CLOUD_ENVIRONMENT_LABEL: "", CLOUD_SLACK_LINK_COMMAND: "true" })).toEqual({ slackLinkCommand: false });
 });
});

describe("the public signup switch (public entry, B2): off, every address is as it was", () => {
 const withPolicy = (env: Record<string, string>) => createAppHandler({ appDirectory: directory, assetOrigin: CDN, realtimeHttpHost: HTTP, realtimeWsHost: WS, publicPolicy: publicPolicy(env), environment: environmentOf(env) });
 it("off (nothing set, or only the other switches set): / is the 302 to /app and /pricing and /docs/quickstart are not served", async () => {
  for (const env of [{}, { ROVARA_PUBLIC_GRANTS: "on", ROVARA_SUPPORT_EMAIL: "help@example.org", ROVARA_FUNNEL: "on" }, { ROVARA_PUBLIC_SIGNUP: "off" }]) {
   const handler = withPolicy(env);
   const root = await handler(event("/"));
   expect(root.statusCode).toBe(302);expect(root.headers.location).toBe("/app");expect(root.headers["cache-control"]).toBe("no-store");expect(root.body).toBe("");
   for (const path of ["/pricing", "/docs/quickstart"]) expect((await handler(event(path))).statusCode, path).toBe(404);
   for (const path of ["/", "/pricing", "/docs/quickstart"]) expect((await handler(event(path, "POST"))).statusCode, path).toBe(405);
   expect((await handler(event("/app"))).body).not.toContain("rovara-public");
  }
 });
 it("on: / is the public home and the two pages are served, and the app page carries the one fact (and the help fact only with a support address)", async () => {
  const handler = withPolicy({ ROVARA_PUBLIC_SIGNUP: "on" });
  for (const path of ["/", "/pricing", "/docs/quickstart"]) { const page = await handler(event(path));expect(page.statusCode, path).toBe(200);expect(page.body, path).toContain("<title>"); }
  const shell = (await handler(event("/app"))).body;
  expect(shell).toContain('<meta name="rovara-public-entry" content="on">');expect(shell).not.toContain("rovara-public-help");
  expect((await withPolicy({ ROVARA_PUBLIC_SIGNUP: "on", ROVARA_SUPPORT_EMAIL: "help@example.org" })(event("/app"))).body).toContain('<meta name="rovara-public-help" content="on">');
 });
 it("reads the fact from the signup switch alone; a live campaign state cannot change it, and the environment is as before when off", () => {
  expect(environmentOf({ ROVARA_PUBLIC_SIGNUP: "on" })).toEqual({ slackLinkCommand: false, publicEntry: true });
  expect(environmentOf({ ROVARA_PUBLIC_SIGNUP: "on", ROVARA_SUPPORT_EMAIL: "help@example.org" })).toEqual({ slackLinkCommand: false, publicEntry: true, publicHelp: true });
  for (const env of [{}, { ROVARA_PUBLIC_GRANTS: "on" }, { ROVARA_PUBLIC_SIGNUP: "true" }, { ROVARA_SUPPORT_EMAIL: "help@example.org" }]) expect(environmentOf(env)).toEqual({ slackLinkCommand: false });
  expect(renderShell("<head></head>", CDN, "n1", { publicHelp: true })).not.toContain("rovara-public");
 });
});
