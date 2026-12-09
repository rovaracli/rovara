import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeResponseReaderSchema, ProjectOverviewReaderSchema } from "@agentx/contracts/web";
import { createApiClient } from "../../packages/ui/src/api/client.js";
import { createReadClient } from "../../packages/ui/src/api/read-client.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { isBusyThrottle } from "../../packages/ui/src/api/served-read.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { createBrowserHost, type BrowserWindow } from "../../packages/web/src/browser-host.js";
import { fakeHost } from "./support/fake-host.js";
const ORIGIN = "https://cell.example", CSRF = "c".repeat(43);
const me = (csrf = CSRF) => ({ developer: { id: "a".repeat(64), name: "Maya", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [], csrf });
const empty = { cards: [], total: 0 };
function browser(implementation: (input: string, init: RequestInit | undefined) => Promise<Response>) {
 const local = new Map<string, string>(), session = new Map<string, string>();
 const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) => implementation(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, init)), assign = vi.fn();
 const win = { location: { origin: ORIGIN, pathname: "/app/live", search: "", assign }, fetch,
  localStorage: { getItem: (key: string) => local.get(key) ?? null, setItem: (key: string, value: string) => { local.set(key, value); }, removeItem: (key: string) => { local.delete(key); } },
  sessionStorage: { getItem: (key: string) => session.get(key) ?? null, setItem: (key: string, value: string) => { session.set(key, value); } },
 } as unknown as BrowserWindow;
 return { win, fetch, assign, local, session };
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
beforeEach(() => { vi.spyOn(Math, "random").mockReturnValue(0); });
afterEach(() => { vi.useRealTimers();vi.restoreAllMocks(); });
describe("browser host and shared API client", () => {
 it("maps only app paths to same-origin cookie requests and keeps credentials in memory", async () => {
  const b = browser(async (path) => json(path.endsWith("/me") ? me() : empty));const host = createBrowserHost(b.win);
  expect(await createApiClient(host).get("/v1/app/home", HomeResponseReaderSchema)).toEqual(empty);
  expect(b.fetch.mock.calls[0]![0]).toBe("/v1/web/home");expect(b.fetch.mock.calls[0]![1]?.credentials).toBe("same-origin");expect(b.fetch.mock.calls[0]![1]?.redirect).toBe("error");
  await host.transport.request({ method: "GET", path: "/v1/app/me" });
  await host.transport.request({ method: "POST", path: "/v1/app/home/cards/fixture/dismiss", body: { requestId: "fixture-request" } });
  const write = b.fetch.mock.calls.at(-1)![1]!;expect(new Headers(write.headers).get("x-rovara-csrf")).toBe(CSRF);expect(new Headers(write.headers).has("authorization")).toBe(false);expect(b.local.size).toBe(0);expect(b.session.size).toBe(0);
  for (const path of ["https://evil.example/v1/app/home", "/v1/app/../admin", "/v1/app/a%2fb", "/v1/app//home"]) await expect(host.transport.request({ method: "GET", path })).rejects.toThrow();
  expect(b.fetch).toHaveBeenCalledTimes(3);
 });
 it("recovers stale CSRF once and replays the same request body and id", async () => {
  let reads = 0, writes = 0;const b = browser(async path => path.endsWith("/me") ? json(me(++reads === 1 ? CSRF : "n".repeat(43))) : json(++writes === 1 ? { error: { code: "CSRF_STALE", message: "Your sign-in changed in another tab. Trying again." } } : empty, writes === 1 ? 403 : 200));
  const host = createBrowserHost(b.win);await host.transport.request({ method: "GET", path: "/v1/app/me" });
  const response = await host.transport.request({ method: "POST", path: "/v1/app/home/cards/fixture/dismiss", body: { requestId: "same-request", value: "unchanged" } });expect(response.status).toBe(200);
  expect(reads).toBe(2);const posts = b.fetch.mock.calls.filter(([, init]) => init?.method === "POST");expect(posts).toHaveLength(2);expect(posts[0]![1]!.body).toBe(posts[1]![1]!.body);expect(new Headers(posts[1]![1]!.headers).get("x-rovara-csrf")).toBe("n".repeat(43));
 });
 it("surfaces a second stale-CSRF refusal without looping", async () => {
  const b = browser(async path => path.endsWith("/me") ? json(me()) : json({ error: { code: "CSRF_STALE", message: "Your sign-in changed in another tab. Trying again." } }, 403));
  const host = createBrowserHost(b.win);await host.transport.request({ method: "GET", path: "/v1/app/me" });
  await expect(createApiClient(host).send("POST", "/v1/app/home/cards/fixture/dismiss", { requestId: "same" }, HomeResponseReaderSchema)).rejects.toMatchObject({ code: "CSRF_STALE", status: 403 });expect(b.fetch).toHaveBeenCalledTimes(4);
 });
 it("sends an automatic sign-in to the app's own sign-in page with the way back and a reason, and never straight to a provider", () => {
  vi.useFakeTimers();vi.setSystemTime(new Date("2026-10-23T12:00:00Z"));const b = browser(async () => json(empty));
  // A first visit: no reason to say, the way back kept.
  createBrowserHost(b.win).signIn("/app/live", { automatic: true });expect(b.assign.mock.lastCall?.[0]).toBe("/app/sign-in?reason=required&return_to=%2Fapp%2Flive");
  createBrowserHost(b.win).signIn("/app", { automatic: true });expect(b.assign.mock.lastCall?.[0]).toBe("/app/sign-in?reason=required");
  // A browser that has been signed in before: the session ended.
  b.local.set("rovara.signed-in-before", "1");
  createBrowserHost(b.win).signIn("/app/live", { automatic: true });expect(b.assign.mock.lastCall?.[0]).toBe("/app/sign-in?reason=expired&return_to=%2Fapp%2Flive");
  // A way back that is not an app path is dropped, never carried.
  createBrowserHost(b.win).signIn("https://evil.example/x", { automatic: true });expect(b.assign.mock.lastCall?.[0]).toBe("/app/sign-in?reason=expired");
  expect(b.assign.mock.calls.every(([target]) => !String(target).includes("/v1/auth/browser/authorize"))).toBe(true);
  expect(b.session.size).toBe(0);
 });
 it("keeps deliberate sign-in available, and says it failed when an automatic one follows it at once", () => {
  vi.useFakeTimers();vi.setSystemTime(new Date("2026-10-23T12:00:00Z"));const b = browser(async () => json(empty));
  createBrowserHost(b.win).signIn("/app/live");expect(b.assign.mock.lastCall?.[0]).toBe("/v1/auth/browser/authorize?return_to=%2Fapp%2Flive");
  createBrowserHost(b.win).signIn("/app/live", { automatic: true });expect(b.assign.mock.lastCall?.[0]).toBe("/app/sign-in?reason=failed&return_to=%2Fapp%2Flive");
  createBrowserHost(b.win).signIn("/app/live");expect(b.assign.mock.lastCall?.[0]).toBe("/v1/auth/browser/authorize?return_to=%2Fapp%2Flive");
  vi.advanceTimersByTime(60_000);createBrowserHost(b.win).signIn("/app/live", { automatic: true });expect(b.assign.mock.lastCall?.[0]).toBe("/app/sign-in?reason=required&return_to=%2Fapp%2Flive");
 });
 it("redirects only once for parallel authentication refusals", async () => {
  const f = fakeHost(async () => ({ status: 401, body: { error: { code: "AUTH_REQUIRED", message: "Sign in to continue." } } }));const client = createApiClient(f.host);
  await Promise.allSettled([client.get("/v1/app/home", HomeResponseReaderSchema), client.get("/v1/app/home", HomeResponseReaderSchema)]);expect(f.host.signIn).toHaveBeenCalledTimes(1);expect(f.host.signIn).toHaveBeenCalledWith("/app/live", { automatic: true });
 });
 it("separates confirmation and admin approval from an applied response, dropping unsafe links", async () => {
  const url = ORIGIN + "/v1/app/approve/apr_aaaaaaaaaaaaaaaaaaaa";
  for (const status of ["NEEDS_CONFIRMATION", "NEEDS_OWNER_APPROVAL"]) {
   const f = fakeHost(async () => ({ status: 202, body: { status, confirmUrl: url, changes: ["A permission changes"] } }));expect(await createApiClient(f.host).send("PATCH", "/v1/app/agents/fixture", { requestId: "same" }, HomeResponseReaderSchema)).toEqual({ kind: "needs_confirmation", confirmUrl: url, changes: ["A permission changes"] });
  }
  for (const confirmUrl of ["https://evil.example/v1/app/approve/apr_aaaaaaaaaaaaaaaaaaaa", url + "?ticket=fixture", "javascript:alert(1)"]) {
   const f = fakeHost(async () => ({ status: 202, body: { status: "NEEDS_CONFIRMATION", confirmUrl, changes: [] } }));const result = await createApiClient(f.host).send("PATCH", "/v1/app/agents/fixture", {}, HomeResponseReaderSchema);expect(result.kind).toBe("needs_confirmation");expect("confirmUrl" in result ? result.confirmUrl : undefined).toBeUndefined();
  }
  const f = fakeHost(async () => ({ status: 202, body: { status: "NEEDS_ADMIN_APPROVAL", spendRequestId: "spr_aaaaaaaaaaaaaaaaaaaa", message: "An owner must approve this." } }));expect(await createApiClient(f.host).send("PATCH", "/v1/app/agents/fixture", {}, HomeResponseReaderSchema)).toEqual({ kind: "needs_admin_approval", spendRequestId: "spr_aaaaaaaaaaaaaaaaaaaa", message: "An owner must approve this." });
 });
 it("hands back the sole-owner field of a confirmation only when the answer carries it", async () => {
  const url = ORIGIN + "/v1/app/approve/apr_aaaaaaaaaaaaaaaaaaaa", soleOwner = { available: true, availableAt: "2026-10-30T12:00:00.000Z" };
  const withField = fakeHost(async () => ({ status: 202, body: { status: "NEEDS_CONFIRMATION", code: "REAUTH_REQUIRED", confirmUrl: url, changes: ["A lock is removed"], soleOwner } }));
  expect(await createApiClient(withField.host).send("PUT", "/v1/app/org/model-selection-policy", {}, HomeResponseReaderSchema)).toEqual({ kind: "needs_confirmation", confirmUrl: url, changes: ["A lock is removed"], soleOwner });
  const without = fakeHost(async () => ({ status: 202, body: { status: "NEEDS_CONFIRMATION", confirmUrl: url, changes: [] } }));
  const result = await createApiClient(without.host).send("PUT", "/v1/app/org/model-selection-policy", {}, HomeResponseReaderSchema);
  expect("soleOwner" in result).toBe(false);
 });
 it("asks a raw gateway 429 once more after one second and no more", async () => {
  vi.useFakeTimers();let calls = 0;const f = fakeHost(async () => ++calls < 3 ? { status: 429, body: { message: "Too Many Requests" } } : { status: 200, body: empty });
  const pending = createApiClient(f.host).get("/v1/app/home", HomeResponseReaderSchema).catch((error: unknown) => error);await vi.advanceTimersByTimeAsync(0);expect(calls).toBe(1);
  for (const [delay, count] of [[999, 1], [1, 2], [8000, 2]]) { await vi.advanceTimersByTimeAsync(delay!);expect(calls).toBe(count); }
  expect(await pending).toMatchObject({ status: 429 });const query = createQueryClient();expect(query.getDefaultOptions().queries?.retry).toBe(false);expect(query.getDefaultOptions().queries?.staleTime).toBe(15000);expect(query.getDefaultOptions().queries?.refetchOnWindowFocus).toBe(true);query.clear();
  calls = 0;const ok = fakeHost(async () => ++calls < 2 ? { status: 429, body: { message: "Too Many Requests" } } : { status: 200, body: empty });
  const again = createApiClient(ok.host).get("/v1/app/home", HomeResponseReaderSchema);await vi.advanceTimersByTimeAsync(1000);expect(await again).toEqual(empty);expect(calls).toBe(2);
 });
 it("never retries the server's own busy 429: one call, then the busy error reaches the screen", async () => {
  vi.useFakeTimers();const busy = { error: { code: "TOO_MANY_REQUESTS", message: "Rovara is busy for a moment. Try again shortly." } };
  const f = fakeHost(async () => ({ status: 429, body: busy }));
  const result = createApiClient(f.host).get("/v1/app/home", HomeResponseReaderSchema).catch((error: unknown) => error);
  await vi.advanceTimersByTimeAsync(10_000);expect(f.request).toHaveBeenCalledTimes(1);
  const error = await result;expect(error).toMatchObject({ status: 429, code: "TOO_MANY_REQUESTS", message: busy.error.message });expect(isBusyThrottle(error)).toBe(true);
  const write = fakeHost(async () => ({ status: 429, body: busy }));
  const refused = createApiClient(write.host).send("POST", "/v1/app/agents", { requestId: "same" }, HomeResponseReaderSchema).catch((value: unknown) => value);
  await vi.advanceTimersByTimeAsync(10_000);expect(write.request).toHaveBeenCalledTimes(1);expect(await refused).toMatchObject({ status: 429, code: "TOO_MANY_REQUESTS" });
 });
 it("the view-only read client follows the same rule: busy 429 once, gateway 429 twice", async () => {
  vi.useFakeTimers();const busy = fakeHost(async () => ({ status: 429, body: { error: { code: "TOO_MANY_REQUESTS", message: "Rovara is busy for a moment. Try again shortly." } } }));
  const first = createReadClient(busy.host).get("/v1/app/home", HomeResponseReaderSchema).catch((error: unknown) => error);await vi.advanceTimersByTimeAsync(10_000);
  expect(busy.request).toHaveBeenCalledTimes(1);expect(isBusyThrottle(await first)).toBe(true);
  const gateway = fakeHost(async () => ({ status: 429, body: { message: "Too Many Requests" } }));
  const second = createReadClient(gateway.host).get("/v1/app/home", HomeResponseReaderSchema).catch((error: unknown) => error);await vi.advanceTimersByTimeAsync(10_000);
  expect(gateway.request).toHaveBeenCalledTimes(2);expect(await second).toMatchObject({ status: 429 });
 });
 it("does not retry a write without an id and retries an eligible network write with its original id", async () => {
  const f = fakeHost(async () => ({ status: 429, body: { error: { code: "TOO_MANY_REQUESTS", message: "Try later." } } }));await expect(createApiClient(f.host).send("POST", "/v1/app/agents", {}, HomeResponseReaderSchema)).rejects.toMatchObject({ status: 429 });expect(f.request).toHaveBeenCalledTimes(1);
  vi.useFakeTimers();let calls = 0;const retry = fakeHost(async () => { if (++calls === 1) throw new Error("private upstream detail");return { status: 200, body: empty }; });const pending = createApiClient(retry.host).send("POST", "/v1/app/agents", { requestId: "original" }, HomeResponseReaderSchema);await vi.advanceTimersByTimeAsync(1000);expect(await pending).toEqual({ kind: "done", value: empty });expect(retry.request.mock.calls.map(([input]) => input.body)).toEqual([{ requestId: "original" }, { requestId: "original" }]);
 });
 it("keeps unknown enums and added fields through the shared reader", async () => {
  const f = fakeHost(async () => ({ status: 200, body: { cards: [{ cardId: "offer:future", kind: "future-kind", reason: "A newer source.", buttons: [], title: "Still readable", at: "2026-10-23T12:00:00Z", future: true }], total: 1, newField: true } }));const value = await createApiClient(f.host).get("/v1/app/home", HomeResponseReaderSchema);expect(value.cards[0]!.kind).toBe("unknown");expect(value.cards[0]!.future).toBe(true);expect(value.newField).toBe(true);
 });
 it("returns fixed network errors rather than upstream details", async () => {
  const f = fakeHost(async () => { throw new Error("private upstream detail"); });const error = await createApiClient(f.host).send("POST", "/v1/app/agents", {}, HomeResponseReaderSchema).catch((value: unknown) => value);expect(error).toBeInstanceOf(ApiError);expect(String(error)).not.toContain("private upstream detail");
 });
});

it("shares the sign-in guard across clients and preserves terminal host authentication errors", async () => {
 const f = fakeHost(async () => { throw new ApiError(401, "AUTH_REQUIRED", "Sign in to continue."); });
 await Promise.allSettled([createApiClient(f.host).get("/v1/app/home", HomeResponseReaderSchema), createApiClient(f.host).get("/v1/app/home", HomeResponseReaderSchema)]);
 expect(f.request).toHaveBeenCalledTimes(2);expect(f.host.signIn).toHaveBeenCalledTimes(1);
});
it("refuses an unrecognized pending status even when it resembles admin approval", async () => {
 const f = fakeHost(async () => ({ status: 202, body: { status: "FUTURE_APPROVAL", spendRequestId: "spr_aaaaaaaaaaaaaaaaaaaa", message: "Still pending" } }));
 await expect(createApiClient(f.host).send("POST", "/v1/app/agents", {}, HomeResponseReaderSchema)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
});

it("retries server failures twice for reads and never retries a server-refused write", async () => {
 vi.useFakeTimers();const f = fakeHost(async () => ({ status: 503, body: { error: { code: "UNAVAILABLE", message: "Try later." } } }));
 const result = createApiClient(f.host).get("/v1/app/home", HomeResponseReaderSchema).catch((error: unknown) => error);
 await vi.advanceTimersByTimeAsync(0);expect(f.request).toHaveBeenCalledTimes(1);
 await vi.advanceTimersByTimeAsync(1000);expect(f.request).toHaveBeenCalledTimes(2);
 await vi.advanceTimersByTimeAsync(2000);expect(f.request).toHaveBeenCalledTimes(3);expect(await result).toMatchObject({ status: 503 });
 const write = fakeHost(async () => ({ status: 503, body: { error: { code: "UNAVAILABLE", message: "Try later." } } }));
 const refused = createApiClient(write.host).send("POST", "/v1/app/agents", { requestId: "same" }, HomeResponseReaderSchema).catch((error: unknown) => error);
 await vi.advanceTimersByTimeAsync(4000);expect(write.request).toHaveBeenCalledTimes(1);expect(await refused).toMatchObject({ status: 503 });
});
it("adds up to thirty percent jitter to a retry delay", async () => {
 vi.useFakeTimers();vi.mocked(Math.random).mockReturnValue(1);let count = 0;
 const f = fakeHost(async () => ++count === 1 ? { status: 429, body: {} } : { status: 200, body: empty });
 const pending = createApiClient(f.host).get("/v1/app/home", HomeResponseReaderSchema);
 await vi.advanceTimersByTimeAsync(1299);expect(f.request).toHaveBeenCalledTimes(1);
 await vi.advanceTimersByTimeAsync(1);expect(f.request).toHaveBeenCalledTimes(2);expect(await pending).toEqual(empty);
});

it("finishes sign-out when refreshing an ended session returns 401", async () => {
 const b = browser(async () => json({ error: { code: "AUTH_REQUIRED" } }, 401));
 await expect(createBrowserHost(b.win).signOut()).resolves.toBeUndefined();
 expect(b.assign).toHaveBeenCalledExactlyOnceWith("/v1/auth/browser/end-session");
 expect(b.fetch).toHaveBeenCalledTimes(1);
 expect(b.fetch.mock.calls[0]![0]).toBe("/v1/web/me");
});
it("still requires the live session CSRF token and a successful sign-out response", async () => {
 for (const status of [204, 403]) {
  const b = browser(async path => path.endsWith("/me") ? json(me()) : status === 204 ? new Response(null, { status }) : json({}, status));
  const result = createBrowserHost(b.win).signOut();
  if (status === 204) { await result;expect(b.assign).toHaveBeenCalledExactlyOnceWith("/v1/auth/browser/end-session"); }
  else { await expect(result).rejects.toMatchObject({ code: "SIGN_OUT_FAILED" });expect(b.assign).not.toHaveBeenCalled(); }
  expect(b.fetch.mock.calls.at(-1)![0]).toBe("/v1/auth/browser/sign-out");
  expect(new Headers(b.fetch.mock.calls.at(-1)![1]!.headers).get("x-rovara-csrf")).toBe(CSRF);
 }
});
it("does not claim signed out when refresh fails for another reason", async () => {
 for (const failure of ["server", "network"]) {
  const b = browser(async () => { if (failure === "network") throw new TypeError("network unavailable");return json({}, 503); });
  await expect(createBrowserHost(b.win).signOut()).rejects.toThrow();
  expect(b.assign).not.toHaveBeenCalled();
 }
});
it("opens a task or session page with the one decision card to focus, and nothing else in the address (beta check 2026-12-04)",()=>{
 const b=browser(async()=>json(empty)),host=createBrowserHost(b.win),task="51029e81-605a-4529-a40b-e7095acbe280";
 for(const ok of ["/s/ses_xwj4argw4aa0wom36yl8?decision=approve_plan%3A"+task,"/t/"+task+"?decision=approve_plan%3A"+task,"/s/ses_xwj4argw4aa0wom36yl8","/t/"+task]){host.navigate(ok);expect(b.assign).toHaveBeenLastCalledWith(ok);}
 for(const bad of ["/s/ses_xwj4argw4aa0wom36yl8?decision=approve_plan:"+task,"/s/ses_xwj4argw4aa0wom36yl8?decision=nope","/s/ses_xwj4argw4aa0wom36yl8?decision=approve_plan%3A"+task+"&next=https://evil.example","/s/ses_xwj4argw4aa0wom36yl8?next=x","/t/"+task+"?decision=%E0%A4%A","/t/"+task+"?decision=approve_plan%3A"+task+"&decision=approve_plan%3A"+task,"/t/"+task+"?decision=approve_plan%3a"+task,"/t/"+task+"?decision=","/t/"+task+"?","/t/"+task+"/x?decision=approve_plan%3A"+task,"/s/ses_xwj4argw4aa0wom36yl8?decision=approve_plan%253A"+task,"/s/ses_xwj4argw4aa0wom36yl8?decision=..%2F"+task])expect(()=>host.navigate(bad)).toThrow("Invalid app destination.");
});
it("navigates only app paths or the validated GitHub installation handoff",()=>{
 const b=browser(async()=>json(empty)),host=createBrowserHost(b.win),url="https://github.com/apps/rovara/installations/new?state="+"a".repeat(43);
 host.navigate(url);expect(b.assign).toHaveBeenCalledWith(url);
 for(const bad of ["https://evil.example/apps/rovara/installations/new","https://github.com.evil.example/apps/rovara/installations/new","https://github.com/acme/repo","https://github.com/apps/rovara/installations/new?redirect_uri=https://evil.example","https://github.com/apps/rovara/installations/new?next=valid","https://user@github.com/apps/rovara/installations/new","https://github.com/apps/rovara/installations/new#secret"]){expect(()=>host.navigate(bad)).toThrow("Invalid app destination.");}
});
it("navigates to Linear's consent page for a person's own link only when it is the user page for this app's callback",()=>{
 const b=browser(async()=>json(empty)),host=createBrowserHost(b.win),origin=new URL(b.win.location.origin).origin;
 const at=(extra:Record<string,string>={})=>"https://linear.app/oauth/authorize?"+new URLSearchParams({actor:"user",client_id:"linearclient1",code_challenge:"c".repeat(43),code_challenge_method:"S256",prompt:"consent",redirect_uri:origin+"/api/connect/linear/callback",response_type:"code",scope:"read",state:"s".repeat(43),...extra}).toString();
 host.navigate(at());expect(b.assign).toHaveBeenCalledWith(at());
 for(const bad of [at({scope:"read,write"}),at({redirect_uri:"https://evil.example/api/connect/linear/callback"}),at({extra:"1"}),at().replace("https://linear.app","https://evil.example")])expect(()=>host.navigate(bad)).toThrow("Invalid app destination.");
});
it("copies a private link only on explicit host bridge invocation without persisting or navigating",async()=>{const b=browser(async()=>json(empty));let copied="";const clipboard={async writeText(value:string){if(this!==clipboard)throw new Error("unbound clipboard");copied=value;}};Object.assign(b.win,{navigator:{clipboard}});const host=createBrowserHost(b.win);expect(copied).toBe("");await host.copyText?.("test-only private link");expect(copied==="test-only private link").toBe(true);expect(b.fetch.mock.calls.length).toBe(0);expect(b.assign.mock.calls.length).toBe(0);expect(b.local.size+b.session.size).toBe(0);});
it("fails copying closed with fixed text when the browser clipboard is unavailable",async()=>{const b=browser(async()=>json(empty)),host=createBrowserHost(b.win);let failed=false;try{await host.copyText?.("test-only private link");}catch(e){failed=e instanceof Error&&!e.message.includes("test-only private link");}expect(failed).toBe(true);expect(b.local.size+b.session.size).toBe(0);});

for(const failure of ["network","throttled"])it(`does not automatically retry an explicit never-retry ${failure} write`,async()=>{vi.useFakeTimers();const f=fakeHost(async()=>{if(failure==="network")throw new Error("private transport detail");return {status:429,body:{error:{code:"TOO_MANY_REQUESTS",message:"private throttle detail"}}};});const result=createApiClient(f.host).send("POST","/v1/app/projects/payments/reviewed-archive",{requestId:"retained-id"},HomeResponseReaderSchema,{retry:"never"}).catch((error:unknown)=>error);await vi.advanceTimersByTimeAsync(10000);expect(f.request).toHaveBeenCalledTimes(1);expect(await result).toMatchObject({status:failure==="network"?0:429});});
it("never-retry writes do not automatically replay on stale CSRF and do not send retry metadata",async()=>{const b=browser(async path=>path.endsWith("/me")?json(me()):json({error:{code:"CSRF_STALE",message:"private stale detail"}},403));const host=createBrowserHost(b.win);await expect(createApiClient(host).send("POST","/v1/app/projects/payments/reviewed-archive",{requestId:"retained-id"},HomeResponseReaderSchema,{retry:"never"})).rejects.toMatchObject({code:"CSRF_STALE"});const posts=b.fetch.mock.calls.filter(([,init])=>init?.method==="POST");expect(posts).toHaveLength(1);expect(new Headers(posts[0]![1]?.headers).has("retry")).toBe(false);expect(posts[0]![1]?.body).toBe(JSON.stringify({requestId:"retained-id"}));});

for(const failure of ["network","429","503"])it(`never retries an explicitly bounded GET after ${failure}`,async()=>{vi.useFakeTimers();const f=fakeHost(async()=>{if(failure==="network")throw new Error("private");return{status:Number(failure),body:{error:{code:"RUNTIME_UNAVAILABLE",message:"private"}}};});const pending=createApiClient(f.host).get("/v1/app/projects/payments/working-branches",HomeResponseReaderSchema,undefined,{retry:"never"}).catch((error:unknown)=>error);await vi.advanceTimersByTimeAsync(10000);expect(f.request).toHaveBeenCalledTimes(1);expect(await pending).toBeInstanceOf(ApiError);});
it("sends each write's body SHA-256 in x-amz-content-sha256, as CloudFront's signed function-URL origin needs, and none on reads", async () => {
 const { createHash } = await import("node:crypto");
 const sha = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");
 const b = browser(async (path) => path.endsWith("/sign-out") ? new Response(null, { status: 204 }) : json(path.endsWith("/me") ? me() : empty));
 const host = createBrowserHost(b.win);
 await host.transport.request({ method: "GET", path: "/v1/app/me" });
 const body = { requestId: "hash-request", text: "Café ünïcode" };
 await host.transport.request({ method: "POST", path: "/v1/app/home/cards/fixture/dismiss", body });
 await host.transport.request({ method: "DELETE", path: "/v1/app/home/cards/fixture" });
 await host.signOut();
 const sent = b.fetch.mock.calls.map(([path, init]) => ({ path, method: init?.method, hash: new Headers(init?.headers).get("x-amz-content-sha256"), csrf: new Headers(init?.headers).get("x-rovara-csrf") }));
 expect(sent).toEqual([
  { path: "/v1/web/me", method: "GET", hash: null, csrf: null },
  { path: "/v1/web/home/cards/fixture/dismiss", method: "POST", hash: sha(JSON.stringify(body)), csrf: CSRF },
  { path: "/v1/web/home/cards/fixture", method: "DELETE", hash: sha(""), csrf: CSRF },
  { path: "/v1/auth/browser/sign-out", method: "POST", hash: sha(""), csrf: CSRF },
 ]);
});
describe("onboarding in the browser host (DEC 253z)", () => {
 const withHash = (b: ReturnType<typeof browser>, hash: string) => { (b.win.location as { hash?: string }).hash = hash;return b; };
 it("looks up the invite link's token on Cloud's server as JSON, same origin, and never puts it in a URL", async () => {
  const token = "T".repeat(43);
  const b = withHash(browser(async () => json({ companyName: "Acme" })), `#invite=${token}`);
  expect(await createBrowserHost(b.win).lookUpInvite!()).toEqual({ companyName: "Acme" });
  expect(b.fetch).toHaveBeenCalledTimes(1);
  const [path, init] = b.fetch.mock.calls[0]!;
  expect(path).toBe("/v1/auth/browser/join");
  expect(init).toMatchObject({ method: "POST", body: JSON.stringify({ invite: token }), credentials: "same-origin", redirect: "error" });
  expect(new Headers(init!.headers).get("content-type")).toBe("application/json");
  expect(JSON.stringify(b.fetch.mock.calls[0]![0])).not.toContain(token);
 });
 it("takes Code's invite secret (its prefix, any length the link pattern allows) the same way (DEC 254h)", async () => {
  for (const secret of [`rvi_${"S".repeat(32)}`, "s".repeat(22), "s".repeat(128)]) {
   const b = withHash(browser(async () => json({ companyName: "Acme" })), `#invite=${secret}`);
   expect(await createBrowserHost(b.win).lookUpInvite!()).toEqual({ companyName: "Acme" });
   expect(b.fetch.mock.calls[0]![1]).toMatchObject({ body: JSON.stringify({ invite: secret }) });
  }
 });
 it("drops the token from the address once read", async () => {
  const b = withHash(browser(async () => json({ companyName: "Acme" })), `#invite=${"T".repeat(43)}`);
  const replaceState = vi.fn();
  (b.win as { history?: unknown }).history = { replaceState };
  (b.win.location as { pathname: string }).pathname = "/app/join";
  await createBrowserHost(b.win).lookUpInvite!();
  expect(replaceState).toHaveBeenCalledWith(null, "", "/app/join");
 });
 it("asks nothing for a link without a well-formed token, and reads any refusal or odd answer as unusable", async () => {
  for (const hash of ["", "#invite=short", `#invite=${"T".repeat(43)}&x=1`, `#other=${"T".repeat(43)}`, `#invite=${"T".repeat(129)}`, `#invite=rvi_${"T".repeat(30)}.x`, `#invite=${"T".repeat(43)}\n`]) {
   const b = withHash(browser(async () => json({ companyName: "Acme" })), hash);
   expect(await createBrowserHost(b.win).lookUpInvite!()).toBeUndefined();
   expect(b.fetch).not.toHaveBeenCalled();
  }
  for (const answer of [json({ error: { code: "INVITE_UNUSABLE", message: "x" } }, 404), json({ companyName: "" }), json({ companyName: 5 }), json({ companyName: "x".repeat(201) })]) {
   const b = withHash(browser(async () => answer), `#invite=${"T".repeat(43)}`);
   expect(await createBrowserHost(b.win).lookUpInvite!()).toBeUndefined();
  }
 });
 it("signs in to join through Cloud's own address, with no company in it", () => {
  const b = browser(async () => json({}));
  createBrowserHost(b.win).signIn("/app", { join: true });
  expect(b.assign.mock.lastCall?.[0]).toBe("/v1/auth/browser/authorize?return_to=%2Fapp&join=1");
 });
 it("takes the CSRF value from /me's no-company refusal, so a person with no company can create one", async () => {
  const b = browser(async (path) => path.endsWith("/me") ? json({ error: { code: "NO_COMPANY", message: "You're not in a company yet." }, csrf: CSRF }, 403) : json({ companyId: "org_bbbbbbbbbbbbbbbbbbbb", signInAgain: true }, 201));
  const host = createBrowserHost(b.win);
  expect((await host.transport.request({ method: "POST", path: "/v1/app/companies", body: { name: "Co", inviteCode: "inv_abcdefgh" } })).status).toBe(201);
  expect(new Headers(b.fetch.mock.calls.at(-1)![1]!.headers).get("x-rovara-csrf")).toBe(CSRF);
  // Any other refusal of /me still means "sign in".
  const other = browser(async (path) => path.endsWith("/me") ? json({ error: { code: "FORBIDDEN", message: "x" }, csrf: CSRF }, 403) : json({}));
  await expect(createBrowserHost(other.win).transport.request({ method: "POST", path: "/v1/app/companies", body: {} })).rejects.toMatchObject({ code: "AUTH_REQUIRED" });
 });
});

// TRIAGE-UAT-0530 item 2: deployment skew is detected by the browser bridge, not shared UI I/O.
it("offers reload for an invalid overview only when the no-store shell names a newer app", async () => {
 const b = browser(async path => path === "/app" ? new Response('<meta name="rovara-cloud-app" content="main-new.js">') : json({ project: { name: "payments" } }));
 Object.assign(b.win, { document: { querySelector: () => ({ getAttribute: () => "/app/assets/main-old.js" }) } });
 const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const host = createBrowserHost(b.win);
 await expect(host.transport.request({ method: "GET", path: "/v1/app/projects/payments/overview" })).rejects.toMatchObject({ code: "INVALID_RESPONSE", message: "Rovara Cloud was updated. Reload this page to continue." });
 expect(b.fetch.mock.calls.find(([path]) => path === "/app")?.[1]).toMatchObject({ cache: "no-store", credentials: "same-origin" });
 expect(JSON.stringify(warning.mock.calls)).toContain("fields");
 host.navigate(host.currentPath());expect(b.assign).toHaveBeenCalledWith("/app/live");
});

it("never logs dynamic record keys or response values in schema diagnostics", async () => {
 const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const f = fakeHost(async () => ({ status: 200, body: { privateValue: "response-value-canary" } }));
 const schema = { parse(): never { throw Object.assign(new Error("Invalid response"), { issues: [{ path: ["private_customer_key"] }, { path: ["project", "another_private_key"] }, { path: ["budget", "name"] }] }); } };
 await expect(createApiClient(f.host).get("/v1/app/home", schema)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
 expect(warning).toHaveBeenCalledWith("cloud.response_shape_failure", { fields: ["project", "budget"], paths: ["*", "project.*", "budget.name"] });
 expect(JSON.stringify(warning.mock.calls)).not.toMatch(/private|canary/);
});
for (const current of ["main-old.js", undefined]) it(`keeps an invalid overview retryable when the shell has no newer app (${String(current)})`, async () => {
 const b = browser(async path => path === "/app" ? new Response(current ? `<meta name="rovara-cloud-app" content="${current}">` : "<head></head>") : json({ project: {} }));
 Object.assign(b.win, { document: { querySelector: () => ({ getAttribute: () => "/app/assets/main-old.js" }) } });
 vi.spyOn(console, "warn").mockImplementation(() => undefined);
 await expect(createApiClient(createBrowserHost(b.win)).get("/v1/app/projects/payments/overview", ProjectOverviewReaderSchema)).rejects.toMatchObject({ code: "INVALID_RESPONSE", message: "Rovara returned an unreadable response. Reload this page." });
});

it("falls back to the readable overview error when the shell version probe stalls", async () => {
 vi.useFakeTimers();
 const b = browser(async (path, init) => path === "/app" ? new Promise<Response>((_resolve, reject) => { init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))); }) : json({ project: {} }));
 Object.assign(b.win, { document: { querySelector: () => ({ getAttribute: () => "/app/assets/main-old.js" }) } });
 vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const request = createApiClient(createBrowserHost(b.win)).get("/v1/app/projects/payments/overview", ProjectOverviewReaderSchema);
 const failed = expect(request).rejects.toMatchObject({ code: "INVALID_RESPONSE", message: "Rovara returned an unreadable response. Reload this page." });
 await vi.advanceTimersByTimeAsync(5000);await failed;
});

it("F6/R6h: actual CSRF_INVALID refreshes identity without replaying a never-retry write", async () => {
 let identities = 0;
 const b = browser(async path => path.endsWith("/me") ? json(me(++identities === 1 ? CSRF : "n".repeat(43))) : json({ error: { code: "CSRF_INVALID", message: "Stale browser token" } }, 403));
 const host = createBrowserHost(b.win);await host.transport.request({ method: "GET", path: "/v1/app/me" });
 await expect(createApiClient(host).send("POST", "/v1/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa/stop", { requestId: "frozen" }, HomeResponseReaderSchema, { retry: "never" })).rejects.toMatchObject({ code: "CSRF_INVALID" });
 expect(identities).toBe(2);expect(b.fetch.mock.calls.filter(([, input]) => input?.method === "POST")).toHaveLength(1);
});
