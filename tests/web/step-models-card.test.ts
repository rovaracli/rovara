// @vitest-environment jsdom
// DEC 254zzz84 (1): the "AI models for each step" card (setup's AI and spending step and Company settings). An owner or admin picks a model for each step from the
// company's offered list, or puts it back on the company's model; a pick is a draft that says so, and "Save step models" sends it with the revision the card read (the same explicit save as the company and learning models). A member sees it read only. A step's
// price shows when Code knows it. Refusals are the server's fixed sentences.
import { describe, expect, it } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { priceText, readAgentModels } from "../../packages/ui/src/api/agent-models.js";
import { STEP_MODELS_WORDS, StepModelsCard } from "../../packages/ui/src/screens/setup/StepModelsCard.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";

const me = "a".repeat(64);
const OFFERED = ["claude-sonnet-5-5", "zai.glm-5", "qwen.qwen3-coder-480b-a35b-v1:0"];
const STAGES = ["understand", "plan", "plan_check", "build", "code_review", "security_review", "pull_request"];
type Respond = (r: ApiRequest) => ApiResponse | Promise<ApiResponse>;

function mount(role: "owner" | "admin" | "member", respond: Respond) {
 const f = fakeHost(async r => respond(r));
 const query = createQueryClient();
 const router = createMemoryRouter([{ path: "/app/setup", element: h(StepModelsCard, { developerId: me, role }) }], { initialEntries: ["/app/setup"] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, close: () => { view.unmount(); router.dispose(); query.clear(); } };
}
function cloud(canChange: boolean, refuse?: ApiResponse) {
 const state = { revision: 0, steps: {} as Record<string, string> };
 const writes: ApiRequest[] = [];
 const respond: Respond = (r) => {
  if (r.path !== "/v1/app/org/agent-models") return { status: 404, body: {} };
  if (r.method === "POST") {
   writes.push(r);
   if (refuse !== undefined) return refuse;
   const body = r.body as { action: string; stage: string; model?: string };
   const group = ["understand", "plan"].includes(body.stage) ? ["understand", "plan"] : ["code_review", "security_review"].includes(body.stage) ? ["code_review", "security_review"] : [body.stage];
   for (const stage of group) { if (body.action === "clear") delete state.steps[stage]; else state.steps[stage] = body.model!; }
   state.revision += 1;
   return { status: 200, body: { ok: true, revision: state.revision } };
  }
  return { status: 200, body: { revision: state.revision, offered: OFFERED, canChange, steps: STAGES.map(stage => ({ stage, setting: state.steps[stage] ?? null, refused: false,
   effective: { model: state.steps[stage] ?? "claude-sonnet-5-5", companyDefault: state.steps[stage] === undefined, ...(stage === "build" ? { priceUsdPerMillion: { input: 3, output: 15 } } : {}) } })) } };
 };
 return { state, writes, respond };
}

describe("the step models card", () => {
 it("an owner picks a step's model from the offered list; the change names the revision it read", async () => {
  const c = cloud(true);
  const m = mount("owner", c.respond);
  const coding = await screen.findByLabelText("Build");
  expect([...(coding as HTMLSelectElement).options].map(o => o.value).filter(v => v !== "")).toEqual(["@company", ...OFFERED]);
  expect(screen.getByTestId("step-model-price-build").textContent).toBe("$3 in / $15 out per million tokens");
  expect(screen.queryByTestId("second-review-model-row")).toBeNull();
  await expectNoAxeViolations(document.body);
  expect(screen.getByTestId("step-model-price-plan").textContent).toBe(STEP_MODELS_WORDS.noPrice);
  fireEvent.change(coding, { target: { value: "zai.glm-5" } });
  // Picking saves nothing: the card says so and keeps Save step models for the person to press.
  expect(c.writes).toEqual([]);
  expect(screen.getByTestId("step-models-unsaved").textContent).toBe(STEP_MODELS_WORDS.unsaved);
  expect(screen.getByRole<HTMLButtonElement>("button", { name: STEP_MODELS_WORDS.save }).disabled).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: STEP_MODELS_WORDS.save }));
  expect((await screen.findByTestId("step-models-saved")).textContent).toBe("Saved.");
  expect(screen.queryByTestId("step-models-unsaved")).toBeNull();
  expect(c.writes.map(w => w.body)).toEqual([{ action: "set", stage: "build", model: "zai.glm-5", expectedRevision: 0 }]);
  await waitFor(() => expect((screen.getByLabelText<HTMLSelectElement>("Build")).value).toBe("zai.glm-5"));
  // Back to the company's model: a clear, with the new revision.
  fireEvent.change(screen.getByLabelText("Build"), { target: { value: "@company" } });
  fireEvent.click(screen.getByRole("button", { name: STEP_MODELS_WORDS.save }));
  await waitFor(() => expect(c.writes).toHaveLength(2));
  expect(c.writes[1]!.body).toEqual({ action: "clear", stage: "build", expectedRevision: 1 });
  m.close();
 });

 it("says which steps share a model (Code's edit groups): each picker of a group names the other, and a save moves both", async () => {
  const c = cloud(true);
  const m = mount("owner", c.respond);
  await screen.findByLabelText("Plan");
  const note = (stage: string) => screen.getByTestId(`step-model-also-${stage}`).textContent;
  expect(note("plan")).toBe("Also used for Understand");
  expect(note("understand")).toBe("Also used for Plan");
  expect(note("code_review")).toBe("Also used for Security review");
  expect(note("security_review")).toBe("Also used for Code review");
  expect(screen.queryByTestId("step-model-also-build")).toBeNull();
  // Both pickers of a group show even when both run on the same model, and a save through either moves both.
  fireEvent.change(screen.getByLabelText("Understand"), { target: { value: "zai.glm-5" } });
  fireEvent.click(screen.getByRole("button", { name: STEP_MODELS_WORDS.save }));
  await waitFor(() => expect(c.writes).toHaveLength(1));
  expect(c.writes[0]!.body).toEqual({ action: "set", stage: "understand", model: "zai.glm-5", expectedRevision: 0 });
  await waitFor(() => expect(screen.getByLabelText<HTMLSelectElement>("Plan").value).toBe("zai.glm-5"));
  expect(screen.getByLabelText<HTMLSelectElement>("Understand").value).toBe("zai.glm-5");
  m.close();
 });

 it("a member sees the steps read only and can change nothing", async () => {
  const c = cloud(false);
  const m = mount("member", c.respond);
  await screen.findByTestId("step-models-read-only");
  expect(screen.queryByLabelText("Build")).toBeNull();
  expect(screen.getByTestId("step-model-build").textContent).toContain("Rovara's default (currently claude-sonnet-5-5)");
  expect(c.writes).toEqual([]);
  m.close();
 });

 it("shows the server's refusal words", async () => {
  const c = cloud(true, { status: 400, body: { error: { code: "MODEL_NOT_OFFERED", message: "That model isn't offered to this company now, or this change isn't allowed. Reload and pick from the list." } } });
  const m = mount("admin", c.respond);
  fireEvent.change(await screen.findByLabelText("Plan check"), { target: { value: "zai.glm-5" } });
  fireEvent.click(screen.getByRole("button", { name: STEP_MODELS_WORDS.save }));
  expect((await screen.findByTestId("step-models-error")).textContent).toBe("That model isn't offered to this company now, or this change isn't allowed. Reload and pick from the list.");
  m.close();
 });

 it("says 'not available yet' when this Rovara doesn't serve step models", async () => {
  const m = mount("owner", () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "x" } } }));
  expect((await screen.findByTestId("step-models-read-error")).textContent).toBe(STEP_MODELS_WORDS.notYet);
  m.close();
 });
});

describe("steps that no offered model can run (after switching who pays)", () => {
 const refusedAll = (canChange: boolean) => {
  const writes: ApiRequest[] = [];
  const respond: Respond = r => {
   if (r.method === "POST") { writes.push(r); return { status: 200, body: { ok: true, revision: 1 } }; }
   return { status: 200, body: { revision: 0, offered: OFFERED, canChange, steps: STAGES.map(stage => ({ stage, setting: null, refused: true, effective: null })) } };
  };
  return { writes, respond };
 };
 it("every step, Understand and Security review included, says Unavailable and has its own picker named like How we work", async () => {
  const c = refusedAll(true);
  const m = mount("owner", c.respond);
  for (const name of ["Plan", "Plan check", "Build", "Code review", "Pull request feedback", "Understand", "Security review"]) expect(await screen.findByLabelText(name)).toBeTruthy();
  for (const stage of ["understand", "plan", "plan_check", "build", "code_review", "security_review", "pull_request"]) expect(screen.getByTestId(`step-model-${stage}`).textContent).toContain("Unavailable: no model your AI source offers can run this step now. Pick another model for it.");
  m.close();
 });
 it("picking a model for Understand or Security review is saved for that step", async () => {
  const c = refusedAll(true);
  const m = mount("admin", c.respond);
  fireEvent.change(await screen.findByLabelText("Understand"), { target: { value: "zai.glm-5" } });
  fireEvent.change(await screen.findByLabelText("Security review"), { target: { value: "claude-sonnet-5-5" } });
  expect(c.writes).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: STEP_MODELS_WORDS.save }));
  // Two steps in one Save: the second is sent against the revision Code answered for the first.
  await waitFor(() => expect(c.writes).toHaveLength(2));
  expect(c.writes[0]!.body).toEqual({ action: "set", stage: "understand", model: "zai.glm-5", expectedRevision: 0 });
  expect(c.writes[1]!.body).toEqual({ action: "set", stage: "security_review", model: "claude-sonnet-5-5", expectedRevision: 1 });
  m.close();
 });
 it("a member sees the unavailable steps with no picker", async () => {
  const c = refusedAll(false);
  const m = mount("member", c.respond);
  await screen.findByTestId("step-models-read-only");
  expect(screen.queryByLabelText("Understand")).toBeNull(); expect(screen.queryByLabelText("Security review")).toBeNull();
  expect(screen.getByTestId("step-model-understand").textContent).toContain("Unavailable");
  m.close();
 });
});

describe("prices", () => {
 it("where Code knows no step's price, the rate stays explicitly unavailable", async () => {
  const steps = STAGES.map(stage => ({ stage, setting: null, refused: false, effective: { model: "claude-sonnet-5-5", companyDefault: true } }));
  const m = mount("owner", () => ({ status: 200, body: { revision: 0, offered: OFFERED, canChange: true, steps } }));
  expect((await screen.findByTestId("step-model-build")).textContent).toContain("Runs on claude-sonnet-5-5 (company model).");
  expect(screen.getByTestId("step-model-price-build").textContent).toBe("Price unavailable.");
  m.close();
 });
});

describe("what a live model's row says", () => {
 it("a row says Tested, 'Price unknown' in place of a price, and the free-model warning, only for the models that carry those facts", async () => {
  const model = (stage: string) => stage === "build" ? "vendor/tested" : stage === "plan" ? "vendor/new:free" : "claude-sonnet-5-5";
  const steps = STAGES.map(stage => ({ stage, setting: null, refused: false, effective: { model: model(stage), companyDefault: true, ...(stage === "build" ? { priceUsdPerMillion: { input: 3, output: 15 } } : {}) } }));
  const facts = { "vendor/tested": { tested: true }, "vendor/new:free": { free: true, priceKnown: false } };
  const m = mount("owner", () => ({ status: 200, body: { revision: 0, offered: ["vendor/tested", "vendor/new:free", "claude-sonnet-5-5"], facts, canChange: true, steps } }));
  const build = await screen.findByTestId("step-model-build");
  expect(build.textContent).toContain("Tested");
  expect(screen.getByTestId("step-model-price-build").textContent).toBe("$3 in / $15 out per million tokens");
  const plan = screen.getByTestId("step-model-plan");
  expect(screen.getByTestId("step-model-price-plan").textContent).toBe("Price unknown - not counted against limits until reported");
  expect(plan.textContent).toContain("Free, rate-limited, and the provider may keep or use your prompts.");
  expect(plan.textContent).not.toContain("Tested");
  // A model with no facts keeps today's words.
  const check = screen.getByTestId("step-model-plan_check");
  expect(screen.getByTestId("step-model-price-plan_check").textContent).toBe("Price unavailable.");
  expect(check.textContent).not.toMatch(/Tested|Free, rate-limited|Price unknown/);
  m.close();
 });
 it("the reader keeps the facts and refuses one that is not the shape", () => {
  const good = { revision: 1, offered: ["vendor/m"], canChange: true, steps: [] };
  expect(readAgentModels({ ...good, facts: { "vendor/m": { tested: true, free: true, priceKnown: false } } }).facts).toEqual({ "vendor/m": { tested: true, free: true, priceKnown: false } });
  expect(readAgentModels(good).facts).toBeUndefined();
  for (const bad of [{ "vendor/m": { tested: false } }, { "vendor/m": { priceKnown: true } }, { "vendor/m": { free: "yes" } }, []]) expect(() => readAgentModels({ ...good, facts: bad })).toThrow();
 });
});

describe("the reader", () => {
 it("refuses a body that is not the shape, never half drawn", () => {
  const good = { revision: 1, offered: ["zai.glm-5"], canChange: true, steps: [{ stage: "build", setting: null, refused: false, effective: { model: "zai.glm-5", companyDefault: true } }] };
  expect(readAgentModels(good).steps).toHaveLength(1);
  for (const bad of [null, {}, { ...good, offered: [] }, { ...good, steps: [{ ...good.steps[0], stage: "deploy" }] }, { ...good, steps: [{ ...good.steps[0], setting: "<b>" }] }, { ...good, steps: [{ ...good.steps[0], effective: { model: "zai.glm-5", companyDefault: true, priceUsdPerMillion: { input: -1, output: 1 } } }] }]) {
   expect(() => readAgentModels(bad)).toThrow();
  }
  expect(priceText(undefined)).toBeUndefined();
  expect(priceText({ input: 0.25, output: 1.25 })).toBe("$0.25 in / $1.25 out per million tokens");
  expect(priceText({ input: 0.075, output: 3.3 })).toBe("$0.075 in / $3.30 out per million tokens");
  expect(priceText({ input: 0.0004, output: 15 })).toBe("$0.0004 in / $15 out per million tokens");
 });
});
