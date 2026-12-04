// @vitest-environment jsdom
// G1203-46: the project's How we work page showed no AI model on the cards or in the step. Code serves no per-project stage-models read and its how-we-work view says
// "not decided here" (who.model is null), so the page had nothing to draw. The fixtures answered /stage-models, which Cloud never serves, so they hid it.
// These tests give the page what beta really gives it: the stage-models read refused (404), Code's V3 view with no model, and the company's step models as Cloud
// projects them (agentModelsView over Code's own page) for a company that made NO choice.
import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { AppMeResponseReaderSchema, HowWeWorkViewReaderSchema } from "@agentx/contracts/web";
import { agentModelsView } from "../../../../packages/cloud-server/src/agent-models-routes.js";
import { howWeWorkView } from "../../support/how-we-work-view.js";
import { meFixture } from "../../support/fixtures.js";
import { mount } from "./mount.js";
import { bodies, responder, ROOT } from "./fixtures.js";

const HOW = "/app/projects/payments?tab=how-we-work";
const COMPANY_MODELS = "/v1/app/org/agent-models";
/** Code's answer for a read it does not serve on this install. */
const NOT_SERVED = { status: 404, body: { error: { code: "ROUTE_NOT_SERVED", message: "This information is not available on this install yet." } } };
const STAGES = ["understand", "plan", "plan_check", "build", "code_review", "security_review", "pull_request"] as const;
const id = (modelId: string) => ({ provider: modelId.startsWith("claude-") ? "anthropic" : "amazon-bedrock", modelId });
/** Code's own `GET /v1/app/agent-models` page (state + offered) for a company: `choices` are the steps it set, every other step runs the default. */
function codePage(choices: Partial<Record<(typeof STAGES)[number], string>> = {}, byDefault = "claude-opus-5-5") {
 return {
  state: { revision: Object.keys(choices).length === 0 ? 0 : 1, steps: STAGES.map(stage => {
   const chosen = choices[stage];
   return { stage, setting: chosen === undefined ? null : { model: id(chosen) }, effective: { model: id(chosen ?? byDefault), reason: chosen === undefined ? "BUILTIN_DEFAULT" : "PROJECT_CHOICE" } };
  }) },
  offered: { version: 1, models: [{ model: "claude-opus-5-5" }, { model: "claude-sonnet-5" }] },
 };
}
/** The page as beta serves it: no stage-models route, Code's view without a model on any step, the company's models from Cloud's projection. */
function beta(page: unknown, role: "owner" | "member" = "owner") {
 const data = bodies();
 data.identity = AppMeResponseReaderSchema.parse(meFixture({ developer: { ...meFixture().developer, orgRole: role } }));
 const view = howWeWorkView();
 data.how = HowWeWorkViewReaderSchema.parse({ ...view, stages: view.stages.map(stage => ({ ...stage, who: { ...stage.who, model: { value: null, source: "rovara", locked: false } } })) });
 const projected = agentModelsView(page);
 if (projected === undefined) throw new Error("the fixture is not a page Cloud accepts");
 const answer = responder(data);
 return async (request: Parameters<typeof answer>[0]) => {
  const path = new URL(request.path, "https://fixture.invalid").pathname;
  if (path === ROOT + "/stage-models") return NOT_SERVED;
  if (path === COMPANY_MODELS) return { status: 200, body: { ...projected, canChange: role === "owner" } };
  return answer(request);
 };
};

describe("the model of each step on a company that made no choice (G1203-46)", () => {
 it("shows Rovara's default model on every AI step card and in the Plan panel, tagged Rovara default, and None on Check", async () => {
  const view = mount(HOW, beta(codePage()));
  const rail = await screen.findByRole("navigation", { name: "Steps of a task" });
  const cards = within(rail).getAllByRole("listitem");
  const modelOf = (card: HTMLElement) => card.querySelector(".hww-step-model")?.textContent;
  await waitFor(() => expect(modelOf(cards[0]!)).toBe("Claude Opus 5.5"));
  expect(cards.map(modelOf)).toEqual(["Claude Opus 5.5", "Claude Opus 5.5", "Claude Opus 5.5", "Claude Opus 5.5", "Your commands", "Claude Opus 5.5", undefined]);
  const panel = (await screen.findByRole("heading", { name: "2 · Plan" })).closest("section")!;
  const model = (await within(panel).findByText("Claude Opus 5.5")).closest(".hww-model") as HTMLElement;
  expect(model.textContent).toContain("Rovara default");
  expect(within(model).getByRole("link", { name: /Change in Administration/ }).getAttribute("href")).toBe("/app/admin/ai-spending#ai-models");
  expect(within(panel).getByRole("heading", { name: "AI model" })).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(view.container.querySelector(".g4-error")).toBeNull();
 });
 it("names both reviews on Review, and says None on Check", async () => {
  const view = mount(HOW + "&step=review", beta(codePage({}, "zai.glm-5")));
  const review = (await screen.findByRole("heading", { name: "6 · Review" })).closest("section")!;
  expect(await within(review).findByText("Code review")).toBeTruthy();
  expect(within(review).getByText("Security review")).toBeTruthy();
  expect(within(review.querySelector<HTMLElement>(".hww-model")!).getAllByText("zai.glm-5")).toHaveLength(2);
  view.unmount();
  mount(HOW + "&step=check", beta(codePage()));
  const check = (await screen.findByRole("heading", { name: "5 · Check" })).closest("section")!;
  expect(within(check).getByText("None.")).toBeTruthy();
 });
 it("tags a step the company set Company, and every other step Rovara default", async () => {
  mount(HOW + "&step=build", beta(codePage({ build: "claude-sonnet-5" })));
  const build = (await screen.findByRole("heading", { name: "4 · Build" })).closest("section")!;
  const chosen = (await within(build).findByText("Claude Sonnet 5")).closest(".hww-model") as HTMLElement;
  expect(chosen.textContent).toContain("Company");
  expect(chosen.textContent).not.toContain("Rovara default");
  const card = (name: string) => within(screen.getByRole("navigation", { name: "Steps of a task" })).getByRole("link", { name }).closest("li")!;
  expect(card("Build").querySelector(".hww-step-model")?.textContent).toBe("Claude Sonnet 5");
  expect(card("Plan").querySelector(".hww-step-model")?.textContent).toBe("Claude Opus 5.5");
 });
 it("shows a plain member the model without the Change link", async () => {
  mount(HOW, beta(codePage(), "member"));
  const panel = (await screen.findByRole("heading", { name: "2 · Plan" })).closest("section")!;
  expect(await within(panel).findByText("Claude Opus 5.5")).toBeTruthy();
  expect(within(panel).queryByRole("link", { name: /Change/ })).toBeNull();
 });
 it("says nothing, and draws no error, when neither model read is served", async () => {
  const answer = beta(codePage());
  const view = mount(HOW, async request => {
   const path = new URL(request.path, "https://fixture.invalid").pathname;
   return path === COMPANY_MODELS ? NOT_SERVED : answer(request);
  });
  await screen.findByRole("heading", { name: "How a task runs here" });
  expect((await screen.findByRole("heading", { name: "2 · Plan" })).closest("section")!.textContent).not.toMatch(/can.t tell yet/i);
  expect([...view.container.querySelectorAll(".hww-step-model")].map(one => one.textContent)).toEqual(["Your commands"]);
  expect(screen.queryByRole("alert")).toBeNull();
 });
});
