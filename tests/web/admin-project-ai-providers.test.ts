// @vitest-environment jsdom
// AI-STORES V3-5a/c: "AI your app uses (for testing)", the project's own store, on the pinned legacy page: seven providers, one form each. The key is write-only; an OpenAI-compatible address is a
// company admin's alone; this project's stop is said in words. The live page (company-money-ai-read) draws the same ProjectProviders.
import { beforeEach, describe, expect, it } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
// LEGACY HARNESS (WIRING-1B): this pinned test drives the screen that used to be mounted at /app/admin/{money/report,ai-spending,product-ai}; see support/legacy-admin-routes.ts.
import { appRoutes } from "./support/legacy-admin-routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { parseProjectEndpointModels, readProductAi } from "../../packages/ui/src/api/admin-product-ai.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { chooseProvider, chosenProvider } from "./support/choose-provider.js";

const me = "a".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const seeded = new Map<string, string>();
beforeEach(() => { seeded.clear(); });
function mount(path: string, respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse>) {
 const nav = AppNavSchema.parse({ me: { developerId: me, name: "Priya", orgRole: "owner" }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
 const identity = AppMeResponseSchema.parse({ developer: { id: me, name: "Priya", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
 const f = fakeHost(async r => (r.path === "/v1/app/nav" ? { status: 200, body: nav } : r.path === "/v1/app/me" ? { status: 200, body: identity } : respond(r)));
 const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
 for (const [key, value] of seeded) f.storage.set(key, value);
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [path] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...f, ...view, close: () => { view.unmount(); router.dispose(); query.clear(); } };
}

const base = (over: Record<string, unknown> = {}) => ({ project: "web", revision: 3, canChange: true, key: { connected: false }, removedUntil: null, vertex: { connected: false }, bedrock: { connected: false }, providers: { anthropic: { connected: false }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected: false } }, canConnectEndpoint: false, evalBudget: { calls: 400, costMicros: 4_000_000 }, evalApproval: null, ...over });
async function open(project = "web") {
 fireEvent.change(await screen.findByLabelText("Project"), { target: { value: project } });
 fireEvent.click(screen.getByRole("button", { name: "Open" }));
}
const choose = chooseProvider;

describe("the readers", () => {
 it("reads providers, the admin-only flag and the stop only in the shapes Cloud answers, and anything else is not a clear answer", () => {
  expect(readProductAi(base({ providers: { anthropic: { connected: true, updatedAt: 5 }, openai: "x" }, canConnectEndpoint: true })).providers).toMatchObject({ anthropic: { connected: true, updatedAt: 5 }, openai: { connected: false }, endpoint: { connected: false } });
  expect(readProductAi(base({ canConnectEndpoint: "yes" })).canConnectEndpoint).toBe(false);
  expect(readProductAi(base()).paused).toBeUndefined();
  expect(readProductAi(base({ paused: null })).paused).toBeNull();
  expect(readProductAi(base({ paused: { unknown: true } })).paused).toEqual({ unknown: true });
  expect(readProductAi(base({ paused: { source: "openrouter", scope: "project", message: "AI is paused for this project." } })).paused).toMatchObject({ scope: "project" });
  // A stop that is not the shape reads as unknown, never as nothing stopped.
  expect(readProductAi(base({ paused: { scope: "everyone" } })).paused).toEqual({ unknown: true });
  expect(readProductAi(base({ paused: { source: "openrouter", scope: "project", message: "x".repeat(401) } })).paused).toEqual({ unknown: true });
 });
 it("reads the endpoint form's models: a catalog model or a typed price per line, 1 to 20, nothing half-said", () => {
  expect(parseProjectEndpointModels("our-coder = $3 / $15\ngpt-mini = openai/gpt-5-mini")).toEqual([{ name: "our-coder", price: { inputMicrosPerMTok: 3_000_000, outputMicrosPerMTok: 15_000_000 } }, { name: "gpt-mini", catalog: { provider: "openai", modelId: "gpt-5-mini" } }]);
  expect(parseProjectEndpointModels("m = $0.25 / $1.25")).toEqual([{ name: "m", price: { inputMicrosPerMTok: 250_000, outputMicrosPerMTok: 1_250_000 } }]);
  for (const bad of ["", "m", "m =", "= openai/x", "m = openai", "m = $3", "m = $0 / $1", "m = $x / $1", Array.from({ length: 21 }, (_, i) => `m${String(i)} = openai/x`).join("\n")]) expect(parseProjectEndpointModels(bad), bad).toBeUndefined();
 });
});

describe("AI your app uses (for testing): the project's own providers", () => {
 it("offers the seven providers and asks which one: nothing is chosen for the person", async () => {
  const f = mount("/app/admin/product-ai", () => ({ status: 200, body: base() }));
  try {
   await open();
   const cards = await screen.findAllByRole("radio");
   expect(cards.map(card => card.getAttribute("data-testid")?.replace("choose-", "")).sort()).toEqual(["anthropic", "bedrock", "endpoint", "gemini", "openai", "openrouter", "vertex"]);
   expect(await chosenProvider()).toBe("");
   expect(screen.queryByLabelText("Paste the AI Studio key")).toBeNull();
  } finally { f.close(); }
 });
 it("opens on the provider that is connected", async () => {
  const f = mount("/app/admin/product-ai", () => ({ status: 200, body: base({ providers: { anthropic: { connected: true }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected: false } } }) }));
  try { await open(); await screen.findAllByRole("radio"); expect(await chosenProvider()).toBe("anthropic"); } finally { f.close(); }
 });
 it.each([["anthropic", "Anthropic", "sk-ant-"], ["openai", "OpenAI", "sk-proj-"], ["openrouter", "OpenRouter", "sk-or-v1-"]])("sends a %s key once with its provider, the request id and the revision, and never shows it back", async (provider, name, prefix) => {
  const sent: ApiRequest[] = [];
  let connected = false;
  const f = mount("/app/admin/product-ai", (r) => { if (r.method === "PUT") { sent.push(r); connected = true; } return { status: 200, body: base({ providers: { anthropic: { connected: false }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected: false }, [provider]: { connected } } }) }; });
  try {
   await open(); await choose(provider);
   const secret = `${prefix}${"Zq".repeat(20)}`;
   fireEvent.change(await screen.findByLabelText(`Paste the ${name} key`), { target: { value: secret } });
   fireEvent.click(screen.getByRole("button", { name: "Connect key" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.path).toBe("/v1/app/projects/web/product-ai/key");
   expect(sent[0]!.body).toMatchObject({ provider, key: secret, expectedRevision: 3 });
   expect(String((sent[0]!.body as Record<string, unknown>).requestId)).toMatch(/^[0-9a-f-]{36}$/u);
   await screen.findByText(new RegExp(`A ${name} key is connected`, "u"));
   expect(document.body.innerHTML).not.toContain(secret);
  } finally { f.close(); }
 });
 it("says where a key belongs before sending when it plainly belongs to another provider, and sends nothing", async () => {
  const sent: ApiRequest[] = [];
  const f = mount("/app/admin/product-ai", (r) => { if (r.method === "PUT") sent.push(r); return { status: 200, body: base() }; });
  try {
   await open(); await choose("openai");
   fireEvent.change(await screen.findByLabelText("Paste the OpenAI key"), { target: { value: `sk-or-v1-${"a".repeat(30)}` } });
   fireEvent.click(screen.getByRole("button", { name: "Connect key" }));
   expect((await screen.findAllByText(/This looks like an OpenRouter key/u)).length).toBeGreaterThan(0);
   expect(sent).toEqual([]);
  } finally { f.close(); }
 });
 it("removes a project's OpenRouter key by naming the provider", async () => {
  const sent: ApiRequest[] = [];
  const f = mount("/app/admin/product-ai", (r) => { if (r.method === "DELETE") sent.push(r); return { status: 200, body: base({ providers: { anthropic: { connected: false }, openai: { connected: false }, openrouter: { connected: true, updatedAt: 5 }, endpoint: { connected: false } } }) }; });
  try {
   await open();
   fireEvent.click(await screen.findByRole("button", { name: "Remove OpenRouter key" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.path).toBe("/v1/app/projects/web/product-ai/key");
   expect(sent[0]!.body).toMatchObject({ provider: "openrouter", expectedRevision: 3 });
  } finally { f.close(); }
 });
});

describe("AI your app uses (for testing): the OpenAI-compatible address", () => {
 it("a company admin connects it with a typed price and a catalog model; the address and key go once and are never shown", async () => {
  const sent: ApiRequest[] = [];
  let connected = false;
  const f = mount("/app/admin/product-ai", (r) => { if (r.method === "PUT") { sent.push(r); connected = true; } return { status: 200, body: base({ canConnectEndpoint: true, providers: { anthropic: { connected: false }, openai: { connected: false }, openrouter: { connected: false }, endpoint: { connected } } }) }; });
  try {
   await open(); await choose("endpoint");
   const secret = `llm-${"k".repeat(20)}`;
   fireEvent.change(await screen.findByLabelText("Address (https, port 443)"), { target: { value: "https://litellm.example.com/v1" } });
   fireEvent.change(screen.getByLabelText("Key"), { target: { value: secret } });
   fireEvent.change(screen.getByLabelText("Models, one per line"), { target: { value: "our-coder = $3 / $15\ngpt-mini = openai/gpt-5-mini" } });
   fireEvent.click(screen.getByRole("button", { name: "Connect address" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.path).toBe("/v1/app/projects/web/product-ai/endpoint");
   expect(sent[0]!.body).toMatchObject({ baseUrl: "https://litellm.example.com/v1", key: secret, expectedRevision: 3, models: [{ name: "our-coder", price: { inputMicrosPerMTok: 3_000_000, outputMicrosPerMTok: 15_000_000 } }, { name: "gpt-mini", catalog: { provider: "openai", modelId: "gpt-5-mini" } }] });
   await screen.findByText(/An address is connected/u);
   expect(document.body.innerHTML).not.toContain(secret);
   expect(document.body.innerHTML).not.toContain("litellm.example.com");
   expect(screen.getByLabelText("Key")).toHaveProperty("value", "");
  } finally { f.close(); }
 });
 it("a model line that doesn't read sends nothing and says how to write it", async () => {
  const sent: ApiRequest[] = [];
  const f = mount("/app/admin/product-ai", (r) => { if (r.method === "PUT") sent.push(r); return { status: 200, body: base({ canConnectEndpoint: true }) }; });
  try {
   await open(); await choose("endpoint");
   fireEvent.change(await screen.findByLabelText("Address (https, port 443)"), { target: { value: "https://litellm.example.com/v1" } });
   fireEvent.change(screen.getByLabelText("Key"), { target: { value: `llm-${"k".repeat(20)}` } });
   fireEvent.change(screen.getByLabelText("Models, one per line"), { target: { value: "no price here" } });
   fireEvent.click(screen.getByRole("button", { name: "Connect address" }));
   expect((await screen.findByRole("alert")).textContent).toContain("List 1 to 20 models");
   expect(sent).toEqual([]);
  } finally { f.close(); }
 });
 it("a project maintainer gets no form: only the words that a company admin connects it", async () => {
  const f = mount("/app/admin/product-ai", () => ({ status: 200, body: base({ canConnectEndpoint: false }) }));
  try {
   await open(); await choose("endpoint");
   expect(await screen.findByTestId("endpoint-admin-only")).toBeTruthy();
   expect(screen.queryByLabelText("Address (https, port 443)")).toBeNull();
   expect(screen.queryByRole("button", { name: "Connect address" })).toBeNull();
  } finally { f.close(); }
 });
 it("says the address must be public https on 443 and that the gateway must require its key", async () => {
  const f = mount("/app/admin/product-ai", () => ({ status: 200, body: base({ canConnectEndpoint: true }) }));
  try {
   await open(); await choose("endpoint");
   expect((await screen.findByText(/public https on port 443/u)).textContent).toContain("must require its key");
  } finally { f.close(); }
 });
});

describe("AI your app uses (for testing): Bedrock and the stop words", () => {
 it("makes the setup command for the project's own role, then tests and saves the role", async () => {
  const sent: ApiRequest[] = [];
  const f = mount("/app/admin/product-ai", (r) => {
   if (r.method === "POST") { sent.push(r); return { status: 200, body: { command: "aws cloudformation deploy --stack-name x" } }; }
   if (r.method === "PUT") { sent.push(r); return { status: 200, body: base() }; }
   return { status: 200, body: base() };
  });
  try {
   await open(); await choose("bedrock");
   fireEvent.change(await screen.findByLabelText("Bedrock region"), { target: { value: "us-west-2" } });
   fireEvent.change(screen.getByLabelText("Models, one per line: name = model id"), { target: { value: "claude-sonnet = us.anthropic.claude-sonnet-4-5-v1:0" } });
   fireEvent.click(screen.getByRole("button", { name: "Make the AWS setup command" }));
   expect((await screen.findByText(/aws cloudformation deploy/u)).tagName).toBe("PRE");
   expect(sent[0]).toMatchObject({ method: "POST", path: "/v1/app/projects/web/product-ai/bedrock/setup", body: { region: "us-west-2", models: { "claude-sonnet": "us.anthropic.claude-sonnet-4-5-v1:0" }, allowGlobal: false } });
   fireEvent.change(screen.getByLabelText("Bedrock role ARN"), { target: { value: "arn:aws:iam::123456789012:role/rovara-web" } });
   fireEvent.click(screen.getByRole("button", { name: "Test and save Bedrock" }));
   await waitFor(() => { expect(sent).toHaveLength(2); });
   expect(sent[1]).toMatchObject({ method: "PUT", path: "/v1/app/projects/web/product-ai/bedrock", body: { roleArn: "arn:aws:iam::123456789012:role/rovara-web", region: "us-west-2", allowGlobal: false, expectedRevision: 3 } });
  } finally { f.close(); }
 });
 it("shows this project's stop in the gateway's words, and 'couldn't read' when the stop is unknown; nothing when nothing is stopped", async () => {
  const words = "AI is paused for this project. One call cost more than expected on OpenRouter. Other projects are not affected.";
  for (const [paused, expectId] of [[{ source: "openrouter", scope: "project", message: words }, "paused"], [{ unknown: true }, "paused-unknown"], [null, undefined]] as const) {
   const f = mount("/app/admin/product-ai", () => ({ status: 200, body: base({ paused }) }));
   try {
    await open(); await screen.findAllByRole("radio");
    if (expectId === undefined) { expect(screen.queryByTestId("paused")).toBeNull(); expect(screen.queryByTestId("paused-unknown")).toBeNull(); }
    else expect((await screen.findByTestId(expectId)).textContent).toContain(expectId === "paused" ? words : "Couldn't read whether AI is paused");
   } finally { f.close(); }
  }
 });
});

describe("AI your app uses (for testing): the limit words", () => {
 it("reads the two limit lines only as words of a bounded length", () => {
  expect(readProductAi(base({ projectLimit: { message: "This project: $50 a month unless you change it." }, companyLimit: { message: "Company limit for app AI: none set.", reached: false } }))).toMatchObject({ projectLimit: { message: "This project: $50 a month unless you change it." }, companyLimit: { reached: false } });
  expect(readProductAi(base({ companyLimit: { message: "x", reached: "yes" } })).companyLimit).toEqual({ message: "x", reached: null });
  expect(readProductAi(base({ projectLimit: { message: "x".repeat(301) }, companyLimit: { reached: true } })).projectLimit).toBeUndefined();
  expect(readProductAi(base({ companyLimit: { reached: true } })).companyLimit).toBeUndefined();
 });
 it("shows the project's month and the company limit; when the company limit is reached it is an alert that every project is paused", async () => {
  const reached = "Your company's monthly AI limit ($100) is reached. Every project is paused until an admin raises it or the month ends.";
  for (const [companyLimit, id, role] of [[{ message: "Company limit for app AI: none set.", reached: false }, "company-limit", null], [{ message: reached, reached: true }, "company-limit-reached", "alert"], [{ message: "Company limit for app AI: $100 a month.", reached: null }, "company-limit", null]] as const) {
   const f = mount("/app/admin/product-ai", () => ({ status: 200, body: base({ projectLimit: { message: "This project: $50 a month unless you change it." }, companyLimit }) }));
   try {
    await open();
    expect((await screen.findByTestId("project-limit")).textContent).toBe("This project: $50 a month unless you change it.");
    const line = await screen.findByTestId(id);
    expect(line.textContent).toBe(companyLimit.message);
    expect(line.getAttribute("role")).toBe(role);
    // One company line only: a reached limit is not also drawn as a note.
    expect(screen.queryByTestId(id === "company-limit" ? "company-limit-reached" : "company-limit")).toBeNull();
   } finally { f.close(); }
  }
 });
});
