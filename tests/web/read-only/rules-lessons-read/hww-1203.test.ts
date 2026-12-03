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
  const items = [...view.container.querySelectorAll(".hww-whole li")].map(li => li.textContent);
  expect(items).toEqual(expect.arrayContaining(["Input: say which values are accepted.", "Tests: plan one test for each option.", "Checks: list every check."]));
  expect(view.container.textContent).not.toContain("accepted. - Tests");
 });
 it("says 'No project rules yet.' and nothing about a rules file", async () => {
  const data = bodies();data.how = HowWeWorkViewReaderSchema.parse(howWeWorkView({ rules: [] }));
  const view = mount(HOW, responder(data));
  await screen.findAllByText("No project rules yet.");
  expect(view.container.textContent).not.toContain("No project rules were returned");
  expect(view.container.textContent).not.toMatch(/playbook\.yaml|\.rovara|rules file/);
 });
 it("shows every step in the rail, even one with nothing to show, and never says 'No instructions returned'", async () => {
  const view = mount(HOW);
  await screen.findByRole("heading", { name: "Build" });
  expect(within(screen.getByRole("navigation", { name: "Steps of a task" })).getAllByRole("listitem")).toHaveLength(7);
  expect(view.container.textContent).not.toContain("No instructions returned");
 });
 it("drops the sentence that points at 'existing homes'", async () => {
  const view = mount(HOW);
  await screen.findByRole("heading", { name: "Build" });
  expect(view.container.textContent).not.toContain("remain in their existing homes");
 });
 it("leaves out the History section, with no error, when the install does not offer versions", async () => {
  const view = mount(HOW, refusing({ ["/v1/app/agents/" + LAYER + "/versions"]: notYet }));
  await screen.findByRole("heading", { name: "How a task runs here" });
  await waitFor(() => expect(screen.queryByRole("heading", { name: "History of these rules" })).toBeNull());
  expect(view.container.textContent).not.toMatch(/can.t tell yet|isn.t available on this install/i);
  expect(screen.queryByRole("button", { name: "Load again" })).toBeNull();
  expect(screen.queryByRole("link", { name: "History" })).toBeNull();
 });
});

describe("How we work: one page, with a section for every old view", () => {
 it("has no pills: the old Rules, Learned, Models by stage, History and Skills views are sections of one page", async () => {
  mount(HOW);
  await screen.findByRole("heading", { name: "How a task runs here" });
  expect(screen.queryByRole("navigation", { name: "How we work" })).toBeNull();
  expect(await screen.findByRole("heading", { name: "What Rovara has learned here" })).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "History of these rules" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "History" }).getAttribute("href")).toContain("#history");
 });
 it("shows no model line and no error box when the model read is not offered", async () => {
  const view = mount(HOW, refusing({ [ROOT + "/stage-models"]: notYet }));
  await screen.findByRole("heading", { name: "How a task runs here" });
  await screen.findByText(/Claude Sonnet 4|sonnet/i, undefined, { timeout: 200 }).catch(() => undefined);
  expect(screen.queryByRole("button", { name: "Load again" })).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(view.container.querySelector(".g4-error")).toBeNull();
 });
});

describe("How we work: Learned when lessons are off", () => {
 it("does not tell the owner access was lost when the repeats read answers 404 Lessons are off", async () => {
  const data = bodies();data.weekly.weekly.needLook = [];
  const view = mount(HOW, refusing({ [ROOT + "/lessons/repeats"]: off }, data));
  await screen.findByTestId("learned");
  expect(view.container.textContent).not.toMatch(/ACCESS-LOST|no longer have access|Ask an owner to share/);
  expect(screen.queryByText("No weekly items were returned.")).toBeNull();
 });
 it("shows no 'Nothing new this week' line and no read time when the week is empty", async () => {
  const data = bodies();data.weekly.weekly.needLook = [];
  const view = mount(HOW, responder(data));
  await screen.findByTestId("learned");
  expect(view.container.textContent).not.toMatch(/Nothing new this week|Read at /);
 });
 it("leaves out the whole This week block when both of its reads are off", async () => {
  mount(HOW, refusing({ [ROOT + "/lessons/repeats"]: off, [ROOT + "/lessons/weekly"]: off }));
  await screen.findByTestId("learned");
  await waitFor(() => expect(screen.queryByRole("heading", { name: "This week" })).toBeNull());
  expect(screen.queryByRole("alert")).toBeNull();
 });
});
