// @vitest-environment jsdom
// AI-STORES V3-5b: Coding AI on the pinned legacy page: Vertex AI beside the keys, and "lessons only for now" beside Gemini and Vertex. (Original: the Learning AI key page, company admins.) The key is write-only (sent once, never
// shown, never in the page after), every change is sent at once (no step-up since owner DEC 254zzz73), writes carry the provider, a request id and the revision read;
// the learning cap and the lessons-paused reasons are shown; "not connected yet" when Cloud has no product AI settings.
import { beforeEach, describe, expect, it } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
// LEGACY HARNESS (WIRING-1B): this pinned test drives the screen that used to be mounted at /app/admin/{money/report,ai-spending,product-ai}; see support/legacy-admin-routes.ts.
import { appRoutes } from "./support/legacy-admin-routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { readLearningAi } from "../../packages/ui/src/api/admin-learning-ai.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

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
const accounts = { anthropic: { connected: false }, openai: { connected: false }, gemini: { connected: false } };
const view = (over: Record<string, unknown> = {}) => ({ revision: 2, canChange: true, accounts, vertex: { connected: false }, vertexRemovedUntil: null, vertexSetup: null, lessonsOnly: ["gemini", "vertex"], lessonsOnlyWords: "Lessons only for now. Rovara's agents can't run on this yet.", learningCap: { monthlyUsdMicros: 5_000_000, companyMonthlyUsdMicros: 50_000_000 }, lessonsOn: true, pausedNow: [], pauseReasons: [], removed: [], ...over });

describe("Coding AI: the readers", () => {
 it("reads Vertex and the lessons-only providers only in the shapes Cloud answers", () => {
  expect(readLearningAi(view({ vertex: { connected: true, projectId: "acme-evals", location: "us-central1", updatedAt: 5 }, lessonsOnly: ["gemini", "<b>", 3] }))).toMatchObject({ vertex: { connected: true, projectId: "acme-evals", location: "us-central1" }, lessonsOnly: ["gemini"] });
  expect(readLearningAi(view({ vertex: { connected: true, projectId: "BAD" } })).vertex.projectId).toBeUndefined();
  expect(readLearningAi({ revision: 1, accounts: {} }).vertex).toEqual({ connected: false });
  expect(readLearningAi({ revision: 1, accounts: {} }).lessonsOnly).toEqual([]);
 });
});

describe("Coding AI: Vertex and the lessons-only words", () => {
 it("is one list of sources: Gemini and Vertex say lessons only for now, the others say agents, and the picker opens the one form of the source chosen", async () => {
  const f = mount("/app/admin/learning-ai", () => ({ status: 200, body: view() }));
  try {
   const table = await screen.findByRole("list", { name: "Coding AI sources" });
   const row = (name: RegExp) => within(within(table).getByText(name).closest("li")!);
   expect(row(/^Google AI Studio/u).getByText("Lessons only for now. Rovara's agents can't run on this yet.")).toBeTruthy();
   expect(row(/^Vertex AI/u).getByText("Lessons only for now. Rovara's agents can't run on this yet.")).toBeTruthy();
   expect(row(/^Anthropic/u).getByText(/Agents and lessons/u)).toBeTruthy();
   expect(row(/^AWS Bedrock/u).getByText("Agents and lessons")).toBeTruthy();
   // One form at a time: Anthropic's key (nothing is connected), not every provider's.
   expect(await screen.findByLabelText("Paste the Anthropic key")).toBeTruthy();
   expect(screen.queryByLabelText("Paste the OpenAI key")).toBeNull();
   expect(screen.queryByLabelText("Google Cloud project ID")).toBeNull();
   fireEvent.change(screen.getByLabelText("AI provider"), { target: { value: "gemini" } });
   expect((await screen.findByTestId("lessons-only-gemini")).textContent).toBe("Lessons only for now. Rovara's agents can't run on this yet.");
   fireEvent.change(screen.getByLabelText("AI provider"), { target: { value: "vertex" } });
   expect((await screen.findByTestId("lessons-only-vertex")).textContent).toBe("Lessons only for now. Rovara's agents can't run on this yet.");
   expect(screen.queryByLabelText("Paste the Anthropic key")).toBeNull();
   expect(screen.getByText(/write, review and test code in every project/u)).toBeTruthy();
   expect(screen.getAllByText("AI for coding").length).toBeGreaterThan(0);
  } finally { f.close(); }
 });
 it("connects Vertex to Coding AI: the company's setup goes to the learning route with a request id and the revision read, no secret field", async () => {
  const sent: ApiRequest[] = [];
  let vertex = false;
  const f = mount("/app/admin/learning-ai", (r) => { if (r.method === "PUT") { sent.push(r); vertex = true; } return { status: 200, body: view(vertex ? { vertex: { connected: true, projectId: "acme-evals", location: "us-central1", updatedAt: Date.UTC(2026, 10, 15) } } : {}) }; });
  try {
   fireEvent.change(await screen.findByLabelText("AI provider"), { target: { value: "vertex" } });
   fireEvent.change(await screen.findByLabelText("Google Cloud project ID"), { target: { value: "acme-evals" } });
   fireEvent.change(screen.getByLabelText("Workload identity provider"), { target: { value: "//iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/rovara-pool/providers/rovara-aws" } });
   fireEvent.click(screen.getByRole("button", { name: "Test and save" }));
   await waitFor(() => { expect(sent).toHaveLength(1); });
   expect(sent[0]!.path).toBe("/v1/app/org/learning-ai/vertex");
   expect(sent[0]!.body).toMatchObject({ projectId: "acme-evals", location: "us-central1", serviceAccount: null, expectedRevision: 2 });
   expect(String((sent[0]!.body as Record<string, unknown>).requestId)).toMatch(/^[0-9a-f-]{36}$/u);
   await screen.findByText(/Connected to/u);
  } finally { f.close(); }
 });
 it("a Vertex refusal shows Cloud's words and the setup step that fixes it", async () => {
  const f = mount("/app/admin/learning-ai", (r) => r.method === "PUT"
   ? { status: 400, body: { error: { code: "CONFIG_INVALID", message: "Google refused this Vertex AI setup: check the project, the workload identity provider and the service account.", reason: "vertex_refused" } } }
   : { status: 200, body: view() });
  try {
   fireEvent.change(await screen.findByLabelText("AI provider"), { target: { value: "vertex" } });
   fireEvent.change(await screen.findByLabelText("Google Cloud project ID"), { target: { value: "acme-evals" } });
   fireEvent.change(screen.getByLabelText("Workload identity provider"), { target: { value: "//iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/rovara-pool/providers/rovara-aws" } });
   fireEvent.click(screen.getByRole("button", { name: "Test and save" }));
   expect((await screen.findAllByText(/Google refused this Vertex AI setup/u)).length).toBeGreaterThan(0);
  } finally { f.close(); }
 });
 it("the Coding AI guide has its own words (the company's, for lessons and answers), the same three commands, and none of the project's sentences", async () => {
  const f = mount("/app/admin/learning-ai", () => ({ status: 200, body: view({ vertexSetup: { awsAccountId: "210987654321", roleName: "RovaraVertexFederation-beta", companyId: "org_aaaaaaaaaaaaaaaaaaaa" } }) }));
  try {
   fireEvent.change(await screen.findByLabelText("AI provider"), { target: { value: "vertex" } });
   const guide = await screen.findByTestId("vertex-guide");
   expect(guide.textContent).toContain("Connect Vertex AI for Coding AI in three steps");
   expect(guide.textContent).toContain("used for lessons and answers across every project");
   expect(guide.textContent).toContain("Rovara's agents can't run on Vertex AI yet");
   expect(guide.textContent).not.toContain("If this project's tests use workload identity");
   expect(guide.textContent).not.toContain("Connect Vertex AI in three steps");
   expect(screen.getByText(/Rovara's lessons can't use Vertex AI until it is/u)).toBeTruthy();
   // The commands are the gateway client's, whoever the guide is for.
   expect(screen.getByTestId("vertex-step-1").textContent).toContain("assertion.arn == 'arn:aws:sts::210987654321:assumed-role/RovaraVertexFederation-beta/org_aaaaaaaaaaaaaaaaaaaa'");
  } finally { f.close(); }
 });
});

const agentAi = (over: Record<string, unknown> = {}) => ({ version: 1, source: "anthropic_key", choices: [{ source: "anthropic_key", available: true }, { source: "bedrock_byo", available: false }], ...over });
const both = (learning: Record<string, unknown>, agent: Record<string, unknown>) => (r: ApiRequest): ApiResponse => ({ status: 200, body: r.path === "/v1/app/org/agent-ai" ? agent : learning });

describe("Coding AI: the one list and its picker", () => {
 it("opens on the source that is connected, says each source's status, and offers only the sources Cloud lists", async () => {
  const f = mount("/app/admin/learning-ai", both(view({ accounts: { ...accounts, openai: { connected: true, updatedAt: 5 } } }), agentAi()));
  try {
   const table = await screen.findByRole("list", { name: "Coding AI sources" });
   const status = (name: RegExp) => within(within(table).getByText(name).closest("li")!).getByTestId(/^source-status-/u).textContent;
   await waitFor(() => { expect(status(/^OpenAI/u)).toBe("Connected"); });
   await waitFor(() => { expect(status(/^Anthropic/u)).toBe("Not connected"); });
   await waitFor(() => { expect(status(/^AWS Bedrock/u)).toBe("Not connected"); });
   expect(within(table).queryByText(/^OpenRouter/u)).toBeNull();
   expect(within(table).queryByText(/OpenAI-compatible address/u)).toBeNull();
   expect(await screen.findByLabelText("Replace the OpenAI key")).toBeTruthy();
   expect(screen.queryByLabelText("Paste the Anthropic key")).toBeNull();
   expect([...screen.getByLabelText("AI provider").querySelectorAll("option")].map(o => o.getAttribute("value")).filter(v => v !== "" && v !== null).sort()).toEqual(["anthropic", "bedrock", "gemini", "openai", "vertex"]);
  } finally { f.close(); }
 });
 it("lists OpenRouter and the address where Cloud lists them, and a connected Bedrock; the address is picked into its own form", async () => {
  const f = mount("/app/admin/learning-ai", both(view({ accounts: { ...accounts, openrouter: { connected: false } } }), agentAi({ choices: [{ source: "anthropic_key", available: true }, { source: "bedrock_byo", available: true }, { source: "custom_endpoint", available: true }], endpointConnected: true, keysRevision: 4 })));
  try {
   const table = await screen.findByRole("list", { name: "Coding AI sources" });
   const status = (name: RegExp) => within(within(table).getByText(name).closest("li")!).getByTestId(/^source-status-/u).textContent;
   await waitFor(() => { expect(status(/^AWS Bedrock/u)).toBe("Connected"); });
   await waitFor(() => { expect(status(/^Another OpenAI-compatible address/u)).toBe("Connected"); });
   await waitFor(() => { expect(status(/^OpenRouter/u)).toBe("Not connected"); });
   fireEvent.change(screen.getByLabelText("AI provider"), { target: { value: "endpoint" } });
   expect(await screen.findByLabelText("Address (https, port 443)")).toBeTruthy();
   expect(screen.queryByLabelText("Paste the Anthropic key")).toBeNull();
   // The lessons status is the list's, whatever source is open.
   expect(screen.getAllByText("Lessons").length).toBeGreaterThan(0);
  } finally { f.close(); }
 });
 it("a source that could not be read says so instead of 'not connected'", async () => {
  const f = mount("/app/admin/learning-ai", (r) => ({ status: r.path === "/v1/app/org/agent-ai" ? 503 : 200, body: r.path === "/v1/app/org/agent-ai" ? { error: { code: "UNAVAILABLE", message: "x" } } : view() }));
  try {
   const table = await screen.findByRole("list", { name: "Coding AI sources" });
   await waitFor(() => { expect(within(within(table).getByText(/^AWS Bedrock/u).closest("li")!).getByTestId("source-status-bedrock").textContent).toBe("Can't tell right now"); });
  } finally { f.close(); }
 });
});

describe("Coding AI: a key test that could not be done", () => {
 const unreachable = "Rovara couldn't reach Anthropic to test this key, so nothing was saved. This is a connection problem from Rovara to Anthropic, not a problem with your key. Try again in a moment.";
 const refusal = (status: number, reason?: string) => ({ status, body: { error: { code: status === 503 ? "RUNTIME_UNAVAILABLE" : "CONFIG_INVALID", message: reason === undefined ? "Learning AI keys are unavailable right now. Try again." : unreachable, ...(reason === undefined ? {} : { reason }) } } });

 it("says Rovara could not reach the provider, and releases the page: nothing was saved, so no 'not confirmed' hold", async () => {
  const sent: ApiRequest[] = [];
  const f = mount("/app/admin/learning-ai", (r) => { if (r.method === "PUT") { sent.push(r); return refusal(503, "provider_unreachable"); } return { status: 200, body: view() }; });
  try {
   fireEvent.change(await screen.findByLabelText("Paste the Anthropic key"), { target: { value: `sk-ant-${"Zq".repeat(20)}` } });
   fireEvent.click(screen.getByRole("button", { name: "Connect key" }));
   expect((await screen.findAllByText(unreachable)).length).toBeGreaterThan(0);
   expect(screen.queryByText(/didn't confirm/u)).toBeNull();
   expect(screen.queryByRole("button", { name: /Continue with these settings/u })).toBeNull();
   expect(sent).toHaveLength(1);
   // The page is free to try again at once (the key field is empty again: a key is sent once and never kept).
   fireEvent.change(screen.getByLabelText("Paste the Anthropic key"), { target: { value: `sk-ant-${"Yp".repeat(20)}` } });
   fireEvent.click(screen.getByRole("button", { name: "Connect key" }));
   await waitFor(() => { expect(sent).toHaveLength(2); });
  } finally { f.close(); }
 });

 it("a plain 503 with no reason is still an unknown outcome and holds the page, as before", async () => {
  const f = mount("/app/admin/learning-ai", (r) => (r.method === "PUT" ? refusal(503) : { status: 200, body: view() }));
  try {
   fireEvent.change(await screen.findByLabelText("Paste the Anthropic key"), { target: { value: `sk-ant-${"Zq".repeat(20)}` } });
   fireEvent.click(screen.getByRole("button", { name: "Connect key" }));
   expect((await screen.findAllByText(/hasn't been confirmed|didn't confirm|isn't confirmed/u)).length).toBeGreaterThan(0);
  } finally { f.close(); }
 });
});
