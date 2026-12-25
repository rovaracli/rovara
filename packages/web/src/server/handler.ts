import { publicPage, publicPolicy, type PublicPolicy } from "./public-pages.js";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { SessionIdSchema } from "@agentx/contracts/web";
import { HSTS, appHeaders, assetOrigin, type AppEnvironment } from "./headers.js";
import { notFound, serveAsset, type AppResponse } from "./assets.js";
import { mainBundleOf, renderShell, type ShellEnvironment } from "./shell.js";
/** A task opened by its Code id (`/t/<taskId>`, K2): the page asks Cloud for the task's session and goes to it. */
const TASK_PAGE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
/** Pages whose address carries a one-time token: they send no Referer at all (the token is read once and removed from the address, and nothing may carry it to another page). */
const TOKEN_PAGE = /^\/app\/(?:account\/slack\/link(?:\/|$)|people\/confirm(?:\/|$))/u;
export interface AppEvent { rawPath?: string; headers?: Record<string, string | undefined>; requestContext?: { http?: { method?: string } } }
export interface AppHandlerOptions extends AppEnvironment { publicPolicy?: PublicPolicy; appDirectory: string; /** Where this runs, for the page (a label on non-production; whether `/rovara link` is installed). Absent: none. */ environment?: ShellEnvironment }
/** Addresses people type or bookmark, sent to the app's own page (a GET that only moves the browser: nothing here signs anyone out). */
const MOVED: Readonly<Record<string, string>> = { "/": "/app", "/login": "/app/sign-in", "/signin": "/app/sign-in", "/logout": "/app/sign-out", "/signout": "/app/sign-out" };
export function createAppHandler(options: AppHandlerOptions): (event: AppEvent) => Promise<AppResponse> {
 const env = { ...options, assetOrigin: assetOrigin(options.assetOrigin) };
 return async event => {
  if (event.requestContext?.http?.method !== "GET") return { statusCode: 405, headers: { "strict-transport-security": HSTS, allow: "GET", "cache-control": "no-store" }, body: "This address answers GET only." };
  const path = event.rawPath ?? "";
  if (path.startsWith("/app/assets/")) {
   if (env.assetOrigin !== "") return notFound();
   const headers = Object.fromEntries(Object.entries(event.headers ?? {}).map(([key, value]) => [key.toLowerCase(), value]));
   return serveAsset(env.appDirectory, path.slice("/app/assets/".length), headers["accept-encoding"] ?? "");
  }
  // The build this server serves, for an open page to compare with its own (packages/ui/src/shell/VersionBanner.tsx). It names no person and reads nothing of Code's; never cached, so a new build shows at once.
  if (path === "/app/version") {
   const json = { "strict-transport-security": HSTS, "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" };
   try { const version = mainBundleOf(await readFile(join(env.appDirectory, "index.html"), "utf8"));return version === undefined ? { statusCode: 503, headers: json, body: "{}" } : { statusCode: 200, headers: json, body: JSON.stringify({ version }) }; }
   catch { return { statusCode: 503, headers: json, body: "{}" }; }
  }
  const nonce = randomBytes(18).toString("base64url");
  // The public pages (and `/` as the public home) exist only while the public signup switch is on. Off, `/` moves to the app as it always did and the other two addresses are not served.
  const policy = options.publicPolicy ?? publicPolicy({});
  const page = policy.entry ? publicPage(path, env, nonce, policy) : undefined;
  if (page !== undefined) return page;
  const moved = Object.hasOwn(MOVED, path) ? MOVED[path] : undefined;
  if (moved !== undefined) return { statusCode: 302, headers: { "strict-transport-security": HSTS, location: moved, "cache-control": "no-store" }, body: "" };
  const session = (path.startsWith("/s/") && SessionIdSchema.safeParse(path.slice(3)).success) || (path.startsWith("/t/") && TASK_PAGE_ID.test(path.slice(3)));
  if (!(path === "/app" || path.startsWith("/app/") || session)) return notFound();
  const headers = { ...appHeaders(env, nonce), "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...(TOKEN_PAGE.test(path) ? { "referrer-policy": "no-referrer" } : {}) };
  try { return { statusCode: 200, headers, body: renderShell(await readFile(join(env.appDirectory, "index.html"), "utf8"), env.assetOrigin, nonce, options.environment) }; }
  catch { return { statusCode: 503, headers, body: "Rovara is temporarily unavailable. Try again shortly." }; }
 };
}
/** The page's environment from the deployment's variables: CLOUD_ENVIRONMENT_LABEL (a word such as "Beta"; unset on production) and CLOUD_SLACK_LINK_COMMAND ("on" where the command is installed), and CLOUD_REQUEST_ACCESS_URL (an https address that replaces the default "Request access" form; unset: the default). */
export function environmentOf(variables: Record<string, string | undefined>): ShellEnvironment {
 const entry = publicPolicy(variables);
 return { ...(variables.CLOUD_ENVIRONMENT_LABEL === undefined || variables.CLOUD_ENVIRONMENT_LABEL === "" ? {} : { label: variables.CLOUD_ENVIRONMENT_LABEL }), slackLinkCommand: variables.CLOUD_SLACK_LINK_COMMAND === "on", ...(variables.CLOUD_REQUEST_ACCESS_URL === undefined || variables.CLOUD_REQUEST_ACCESS_URL === "" ? {} : { requestAccessUrl: variables.CLOUD_REQUEST_ACCESS_URL }), ...(entry.entry ? { publicEntry: true, ...(entry.email === undefined ? {} : { publicHelp: true }) } : {}) };
}
export const handler = createAppHandler({
 appDirectory: join(process.env.LAMBDA_TASK_ROOT ?? resolve(process.cwd(), "packages/web/dist"), "app"),
 publicPolicy: publicPolicy(process.env), assetOrigin: process.env.ASSET_ORIGIN ?? "", environment: environmentOf(process.env), realtimeHttpHost: process.env.REALTIME_HTTP_HOST ?? "", realtimeWsHost: process.env.REALTIME_WS_HOST ?? "",
});
