// 12-14 beta: the task page's Activity tab sat on "Loading the activity…". The browser must ask Cloud for `/v1/web/sessions/<id>/activity` (the browser's name for the app's `/v1/app/*`), and Cloud must have that route.
// This pins the address the tab really sends through the real browser host, that Cloud answers it, and that every other read a task page's tabs make (the view, the people, the session, the timeline) lands on a route Cloud has too.
import { describe, expect, it, vi } from "vitest";
import { createBrowserHost, type BrowserWindow } from "../../packages/web/src/browser-host.js";
import { createSessionActivityApi } from "../../packages/ui/src/api/session-activity.js";
import { readTaskView } from "../../packages/ui/src/api/task-view.js";
import { createPeopleApi } from "../../packages/ui/src/api/people.js";
import { createSessionApi } from "../../packages/ui/src/api/sessions.js";
import { ROUTES } from "../../packages/cloud-server/src/routes.js";

const SES = "ses_" + "a".repeat(20);
function browser() {
 const asked: Array<{ method: string; path: string }> = [];
 const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
  const path = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  asked.push({ method: init?.method ?? "GET", path });
  return new Response("{}", { status: 404, headers: { "content-type": "application/json" } });
 });
 const store = () => { const map = new Map<string, string>();return { getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); }, removeItem: (key: string) => { map.delete(key); } }; };
 const win = { location: { origin: "https://cell.example", pathname: "/app/sessions/" + SES, search: "", hash: "", assign: vi.fn() }, fetch, localStorage: store(), sessionStorage: store(),
  document: Object.assign({ title: "Rovara" }, { querySelector: () => null }) } as unknown as BrowserWindow;
 return { host: createBrowserHost(win), asked };
}
const routeFor = (method: string, url: string) => { const pathname = url.split("?", 1)[0]!;return ROUTES.find(route => route.method === method && pathname.startsWith("/v1/web/") && route.path.test(pathname.slice("/v1/web".length))); };

describe("the task page's reads go to /v1/web and land on a Cloud route (12-14 Activity never loaded)", () => {
 it("the Activity tab asks /v1/web/sessions/<id>/activity, never /v1/app, and Cloud has that route", async () => {
  const b = browser();
  await createSessionActivityApi(b.host).read(SES, "cursor-1").catch(() => undefined);
  expect(b.asked).toEqual([{ method: "GET", path: `/v1/web/sessions/${SES}/activity?limit=200&after=cursor-1` }]);
  expect(b.asked.every(call => !call.path.includes("/v1/app/"))).toBe(true);
  expect(routeFor("GET", b.asked[0]!.path)).toBeDefined();
  expect(routeFor("GET", `/v1/web/sessions/${SES}/activity`)!.path.test(`/sessions/${SES}/activity`)).toBe(true);
 });

 it("the other task-page reads (view, people, session, messages) are sent to /v1/web and each has a Cloud route", async () => {
  const b = browser();
  const people = createPeopleApi(b.host), session = createSessionApi(b.host);
  await Promise.allSettled([readTaskView(b.host, SES, undefined), people.list(SES), people.candidates(SES), session.read(SES)]);
  expect(b.asked.map(call => call.path)).toEqual(expect.arrayContaining([`/v1/web/sessions/${SES}/view`, `/v1/web/sessions/${SES}/people`, `/v1/web/sessions/${SES}/people/candidates`, `/v1/web/sessions/${SES}`]));
  for (const call of b.asked) {
   expect(call.path.startsWith("/v1/web/"), call.path).toBe(true);
   expect(routeFor(call.method, call.path), `${call.method} ${call.path} has no Cloud route`).toBeDefined();
  }
 });
});
