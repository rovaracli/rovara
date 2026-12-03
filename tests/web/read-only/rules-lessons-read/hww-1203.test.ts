// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { ruleLines } from "../../../../packages/ui/src/screens/rules-lessons-read/RuleText.js";
import { isNotOffered } from "../../../../packages/ui/src/screens/rules-lessons-read/not-offered.js";
import { ReadState } from "../../../../packages/ui/src/screens/rules-lessons-read/ReadState.js";
import { ApiError } from "../../../../packages/ui/src/api/errors.js";
import { h } from "../../support/h.js";
import { renderUi } from "../../support/render.js";
import { howWeWorkView } from "../../support/how-we-work-view.js";
import { HowWeWorkViewReaderSchema } from "@agentx/contracts/web";
import { mount } from "./mount.js";
import { bodies, responder, ROOT, LAYER } from "./fixtures.js";

const HOW = "/app/projects/payments?tab=how-we-work";
const RUN_ON = "Plan the input rules. - Input: say which values are accepted. - Tests: plan one test for each option. - Checks: list every check.";
/** The answer table with some reads replaced by a refusal. */
function refusing(refused: Record<string, { status: number; body: unknown }>, data = bodies()) {
 const answer = responder(data);
 return async (request: Parameters<ReturnType<typeof responder>>[0]) => { const path = new URL(request.path, "https://fixture.invalid").pathname; return refused[path] ?? answer(request); };
}
const off = { status: 404, body: { error: { code: "LESSONS_SWITCHED_OFF", message: "Lessons are off." } } };
const notYet = { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Not connected." } } };

describe("rule text lines", () => {
 it("splits a run-on rule with inline labelled bullets into a lead line and list items", () => {
  expect(ruleLines(RUN_ON)).toEqual([
   { kind: "text", text: "Plan the input rules." },
   { kind: "item", text: "Input: say which values are accepted." },
   { kind: "item", text: "Tests: plan one test for each option." },
   { kind: "item", text: "Checks: list every check." },
  ]);
 });
 it("keeps real line breaks and turns '- ' lines into items", () => {
  expect(ruleLines("Keep it small.\n\n- one\n- two\nDone.")).toEqual([{ kind: "text", text: "Keep it small." }, { kind: "item", text: "one" }, { kind: "item", text: "two" }, { kind: "text", text: "Done." }]);
 });
 it("leaves an ordinary hyphen alone", () => {
  expect(ruleLines("Use well-known names - not clever ones.")).toEqual([{ kind: "text", text: "Use well-known names - not clever ones." }]);
 });
});

describe("what counts as not offered", () => {
 it("is 501, NOT_ON_CODE_YET, ROUTE_NOT_SERVED and LESSONS_SWITCHED_OFF, never an access code", () => {
  expect(isNotOffered(new ApiError(501, "NOT_ON_CODE_YET", "x"))).toBe(true);
  expect(isNotOffered(new ApiError(404, "LESSONS_SWITCHED_OFF", "Lessons are off."))).toBe(true);
  expect(isNotOffered(new ApiError(404, "ROUTE_NOT_SERVED", "x"))).toBe(true);
  expect(isNotOffered(new ApiError(404, "NOT_FOUND", "x"))).toBe(false);
  expect(isNotOffered(new ApiError(403, "FORBIDDEN", "x"))).toBe(false);
  expect(isNotOffered(new ApiError(501, "ACCESS_ENDED", "x"))).toBe(false);
 });
 const read = (error: unknown) => ({ data: undefined, dataUpdatedAt: 0, isPending: false, isFetching: false, isError: true, failureCount: 1, error, refetch: vi.fn() });
 it("ReadState draws one calm line with no button for a read that is not offered", () => {
  const view = renderUi(h(ReadState<string>, { read: read(new ApiError(501, "NOT_ON_CODE_YET", "x")), children: data => h("p", null, data) }));
  expect(view.container.textContent).toBe("This isn’t available yet.");
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
 });
 it("ReadState hides the section when asked and never calls LESSONS_SWITCHED_OFF lost access", () => {
  const view = renderUi(h(ReadState<string>, { read: read(new ApiError(404, "LESSONS_SWITCHED_OFF", "Lessons are off.")), unavailable: null, children: data => h("p", null, data) }));
  expect(view.container.textContent).toBe("");
  expect(screen.queryByText(/no longer have access/)).toBeNull();
 });
});

describe("How we work: rules read cleanly", () => {
 it("shows a run-on rule as a lead line and a proper list", async () => {
  const data = bodies();data.how = HowWeWorkViewReaderSchema.parse(howWeWorkView({ rules: [{ value: RUN_ON, source: "project", locked: false }] }));
  const view = mount(HOW, responder(data));
  await screen.findByText("Plan the input rules.");
  const items = [...view.container.querySelectorAll("#g4-rules li")].map(li => li.textContent);
  expect(items).toEqual(expect.arrayContaining(["Input: say which values are accepted.", "Tests: plan one test for each option.", "Checks: list every check."]));
  expect(view.container.textContent).not.toContain("accepted. - Tests");
 });
 it("says what to do instead of 'No project rules were returned'", async () => {
  const data = bodies();data.how = HowWeWorkViewReaderSchema.parse(howWeWorkView({ rules: [] }));
  const view = mount(HOW, responder(data));
  await screen.findAllByText("No project rules yet. Add them in .rovara/playbook.yaml.");
  expect(view.container.textContent).not.toContain("No project rules were returned");
 });
 it("leaves out a step that has nothing to show, and never says 'No instructions returned'", async () => {
  const view = mount(HOW);
  await screen.findByRole("heading", { name: "Build" });
  expect(view.container.textContent).not.toContain("No instructions returned");
 });
 it("drops the sentence that points at 'existing homes'", async () => {
  const view = mount(HOW);
  await screen.findByRole("heading", { name: "Build" });
  expect(view.container.textContent).not.toContain("remain in their existing homes");
 });
 it("hides the history rail and widens the rules when the install does not offer versions", async () => {
  const view = mount(HOW, refusing({ ["/v1/app/agents/" + LAYER + "/versions"]: notYet }));
  await screen.findByRole("heading", { name: "Rules for every task in this project" });
  await waitFor(() => expect(screen.queryByRole("region", { name: "What changed, and when" })).toBeNull());
  expect(view.container.querySelector(".g4-split")?.classList.contains("g4-solo")).toBe(true);
  expect(view.container.textContent).not.toMatch(/can.t tell yet|isn.t available on this install/i);
  expect(screen.queryByRole("button", { name: "Load again" })).toBeNull();
 });
});

describe("How we work: pills for reads this install does not offer", () => {
 it("offers no Models by stage or History pill when neither read is offered", async () => {
  mount(HOW, refusing({ [ROOT + "/stage-models"]: notYet, ["/v1/app/agents/" + LAYER + "/versions"]: notYet }));
  const nav = await screen.findByRole("navigation", { name: "How we work" });
  await waitFor(() => expect(within(nav).queryByText("Models by stage")).toBeNull());
  await waitFor(() => expect(within(nav).queryByText("History")).toBeNull());
  expect(within(nav).getByText("Rules")).toBeTruthy();
  expect(within(nav).getByText("Learned")).toBeTruthy();
 });
 it("keeps both pills when both reads answer", async () => {
  mount(HOW);
  const nav = await screen.findByRole("navigation", { name: "How we work" });
  await screen.findByRole("heading", { name: "Rules for every task in this project" });
  expect(await within(nav).findByText("Models by stage")).toBeTruthy();
  expect(await within(nav).findByText("History")).toBeTruthy();
 });
 it("draws no Models by stage or History pill until their check has answered, then draws both", async () => {
  const answer = responder(bodies());
  let release: () => void = () => undefined;
  const gate = new Promise<void>(resolve => { release = resolve; });
  mount(HOW, async request => { const path = new URL(request.path, "https://fixture.invalid").pathname;if (path === ROOT + "/stage-models" || path === "/v1/app/agents/" + LAYER + "/versions") await gate;return answer(request); });
  const nav = await screen.findByRole("navigation", { name: "How we work" });
  expect(within(nav).getByText("Rules")).toBeTruthy();
  expect(within(nav).getByText("Learned")).toBeTruthy();
  expect(within(nav).queryByText("Models by stage")).toBeNull();
  expect(within(nav).queryByText("History")).toBeNull();
  release();
  expect(await within(nav).findByText("Models by stage")).toBeTruthy();
  expect(await within(nav).findByText("History")).toBeTruthy();
 });
 it("a direct link to an unavailable view shows one calm line, not a box with a button", async () => {
  const view = mount(HOW + "&view=models", refusing({ [ROOT + "/stage-models"]: notYet }));
  await screen.findByText("This isn’t available yet.");
  expect(screen.queryByRole("button", { name: "Load again" })).toBeNull();
  expect(view.container.textContent).not.toMatch(/can.t tell yet/i);
 });
});

describe("How we work: Learned when lessons are off", () => {
 it("does not tell the owner access was lost when the repeats read answers 404 Lessons are off", async () => {
  const data = bodies();data.weekly.weekly.needLook = [];
  const view = mount(HOW + "&view=learned", refusing({ [ROOT + "/lessons/repeats"]: off }, data));
  expect(await screen.findByText("Nothing new this week.")).toBeTruthy();
  await screen.findByTestId("learned");
  expect(view.container.textContent).not.toMatch(/ACCESS-LOST|no longer have access|Ask an owner to share/);
  expect(screen.queryByText("No weekly items were returned.")).toBeNull();
 });
 it("leaves out the whole This week block when both of its reads are off", async () => {
  mount(HOW + "&view=learned", refusing({ [ROOT + "/lessons/repeats"]: off, [ROOT + "/lessons/weekly"]: off }));
  await screen.findByTestId("learned");
  await waitFor(() => expect(screen.queryByRole("heading", { name: "This week" })).toBeNull());
  expect(screen.queryByRole("alert")).toBeNull();
 });
});
