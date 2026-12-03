// @vitest-environment jsdom
// How we work lane 1: the task pipeline (rail and step panel), a source tag on every rule, models per step (read-only; Change only for owners and admins), and checks grouped by repo.
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { AppMeResponseReaderSchema, HowWeWorkViewReaderSchema } from "@agentx/contracts/web";
import { howWeWorkView } from "../../support/how-we-work-view.js";
import { meFixture } from "../../support/fixtures.js";
import { mount } from "./mount.js";
import { bodies, responder, ROOT } from "./fixtures.js";

const HOW = "/app/projects/payments?tab=how-we-work";
const NAMES = ["Understand", "Plan", "Plan check", "Build", "Check", "Review", "Pull request"];
const as = (orgRole: "owner" | "admin" | "member") => { const data = bodies();data.identity = AppMeResponseReaderSchema.parse(meFixture({ developer: { ...meFixture().developer, orgRole } }));return data; };
/** A project whose Build step has one rule of each source: a locked company rule, a project rule and three Rovara defaults. */
function withBuildRules(data = bodies()) {
 const view = howWeWorkView(), mark = (value: string, source: string, locked = false) => ({ value, source, locked, ...(locked ? { lockedBy: "company" } : {}) });
 data.how = HowWeWorkViewReaderSchema.parse({ ...view, stages: view.stages.map(stage => stage.id !== "build" ? stage : { ...stage, knows: { instructions: [mark("Validate input strictly.", "rovara"), mark("Never commit secrets.", "company", true), mark("Money is always Decimal.", "project"), mark("Second default.", "rovara"), mark("Third default.", "rovara")] } }) });
 return data;
}
const refusing = (refused: Record<string, { status: number; body: unknown }>, data = bodies()) => { const answer = responder(data);return async (request: Parameters<ReturnType<typeof responder>>[0]) => refused[new URL(request.path, "https://fixture.invalid").pathname] ?? answer(request); };

describe("the rail of steps", () => {
 it("is a real list of the seven steps in order, each a heading with a link, the open one marked", async () => {
  mount(HOW);
  const rail = await screen.findByRole("navigation", { name: "Steps of a task" });
  const items = within(rail).getAllByRole("listitem");
  expect(items).toHaveLength(7);
  expect(items.map(item => within(item).getByRole("heading", { level: 3 }).textContent)).toEqual(NAMES);
  expect(items.every(item => within(item).getByRole("heading").querySelector("a") !== null)).toBe(true);
  expect(within(rail).getAllByRole("link").filter(link => link.getAttribute("aria-current") === "step").map(link => link.textContent)).toEqual(["Plan"]);
 });
 it("opens the step that is picked, and keeps it in the address", async () => {
  const view = mount(HOW);
  fireEvent.click(await screen.findByRole("link", { name: "Build" }));
  expect(await screen.findByRole("heading", { name: "4 · Build" })).toBeTruthy();
  expect(view.router.state.location.search).toContain("step=build");
  expect(screen.getByRole("link", { name: "Build" }).getAttribute("aria-current")).toBe("step");
 });
 it("moves along the rail with the arrow keys, Home and End", async () => {
  mount(HOW);
  const first = await screen.findByRole("link", { name: "Understand" });
  first.focus();
  fireEvent.keyDown(first, { key: "ArrowRight" });
  expect(document.activeElement).toBe(screen.getByRole("link", { name: "Plan" }));
  fireEvent.keyDown(document.activeElement!, { key: "End" });
  expect(document.activeElement).toBe(screen.getByRole("link", { name: "Pull request" }));
  fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(screen.getByRole("link", { name: "Review" }));
  fireEvent.keyDown(document.activeElement!, { key: "Home" });
  expect(document.activeElement).toBe(first);
 });
 it("says no rules for a step that has none, and counts the ones it has", async () => {
  mount(HOW);
  const rail = await screen.findByRole("navigation", { name: "Steps of a task" });
  const item = (name: string) => within(rail).getByRole("heading", { name }).closest("li")!;
  expect(within(item("Plan check")).getByText("no rules")).toBeTruthy();
  expect(within(item("Plan")).getByText("2 rules")).toBeTruthy();
  expect(within(item("Understand")).getByText("no rules")).toBeTruthy();
 });
});

describe("a source tag on every rule", () => {
 it("tags a rule as Company · locked, Project or Rovara default, company first, and folds the rest of Rovara's defaults", async () => {
  const view = mount(HOW + "&step=build", responder(withBuildRules()));
  const panel = (await screen.findByRole("heading", { name: "4 · Build" })).closest("section")!;
  const tags = [...panel.querySelectorAll(".hww-rule > span:first-child .hww-tag")].map(tag => tag.textContent);
  expect(tags).toEqual(["Company · locked", "Rovara default", "Rovara default", "Rovara default", "Project"]);
  expect(within(panel).getByText("Never commit secrets.")).toBeTruthy();
  expect(within(panel).getByText("Money is always Decimal.")).toBeTruthy();
  const more = within(panel).getByText("Show 2 more Rovara defaults");
  expect(more.closest("details")!.hasAttribute("open")).toBe(false);
  expect(view.container.textContent).not.toMatch(/can.t tell yet/i);
 });
 it("tags Plan's own rules: Rovara default and Project", async () => {
  mount(HOW);
  const panel = (await screen.findByRole("heading", { name: "2 · Plan" })).closest("section")!;
  expect(within(panel).getByText("Rovara plan guidance")).toBeTruthy();
  expect(within(panel).getAllByText("Rovara default").length).toBeGreaterThan(0);
  expect(within(panel).getByText("Project rules").closest(".hww-row")!.textContent).toContain("Keep changes small.");
 });
 it("sends only owners and admins to the company rules, and tells everyone else it is set by the company", async () => {
  const admin = mount(HOW + "&step=build", responder(withBuildRules(as("admin"))));
  const row = (await screen.findByText("Never commit secrets.")).closest(".hww-rule")!;
  expect(within(row as HTMLElement).getByRole("link", { name: "Company rules" }).getAttribute("href")).toBe("/app/admin/how-we-work");
  admin.unmount();
  mount(HOW + "&step=build", responder(withBuildRules(as("member"))));
  const other = (await screen.findByText("Never commit secrets.")).closest(".hww-rule")!;
  expect(within(other as HTMLElement).queryByRole("link")).toBeNull();
  expect(within(other as HTMLElement).getByText("Set by your company")).toBeTruthy();
 });
 it("says only 'No project rules yet.' when a step has none, and never names a file", async () => {
  const view = mount(HOW + "&step=review");
  const panel = (await screen.findByRole("heading", { name: "6 · Review" })).closest("section")!;
  expect(within(panel).getByText("No project rules yet.")).toBeTruthy();
  expect(within(panel).getByText(/Project-wide rules don’t reach this step/)).toBeTruthy();
  expect(view.container.textContent).not.toMatch(/playbook|\.rovara|rules file/i);
 });
});

describe("the model of each step", () => {
 it("shows the model on the card and in the step, with who set it, and a Change link only to owners and admins", async () => {
  const admin = mount(HOW, responder(as("owner")));
  const panel = (await screen.findByRole("heading", { name: "2 · Plan" })).closest("section")!;
  expect(await within(panel).findByText("Opus 5.5")).toBeTruthy();
  expect(within(panel).getByRole("link", { name: /Change in Administration/ }).getAttribute("href")).toBe("/app/admin/ai-spending#ai-models");
  admin.unmount();
  const member = mount(HOW, responder(as("member")));
  const memberPanel = (await screen.findByRole("heading", { name: "2 · Plan" })).closest("section")!;
  expect(await within(memberPanel).findByText("Opus 5.5")).toBeTruthy();
  expect(within(memberPanel).queryByRole("link", { name: /Change/ })).toBeNull();
  expect(member.container.querySelectorAll(".hww-model input,.hww-model select,.hww-model button")).toHaveLength(0);
  expect(within(screen.getByRole("navigation", { name: "Steps of a task" })).getAllByText("Opus 5.5").length).toBeGreaterThan(0);
 });
 it("says Check runs commands and no AI", async () => {
  mount(HOW + "&step=check");
  const check = (await screen.findByRole("heading", { name: "5 · Check" })).closest("section")!;
  expect(within(check).getByText("None.")).toBeTruthy();
  expect(within(check).queryByRole("link", { name: /Change/ })).toBeNull();
 });
 it("names the code review's and the security review's model on Review", async () => {
  mount(HOW + "&step=review");
  const review = (await screen.findByRole("heading", { name: "6 · Review" })).closest("section")!;
  expect(await within(review).findByText("Code review")).toBeTruthy();
  expect(within(review).getByText("Security review")).toBeTruthy();
  expect(within(review.querySelector<HTMLElement>(".hww-model")!).getAllByText("Opus 5.5")).toHaveLength(2);
 });
 it("falls back to the process's own model line, and draws no error, when the model read is not offered", async () => {
  const view = mount(HOW + "&step=build", refusing({ [ROOT + "/stage-models"]: { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "no" } } } }));
  const panel = (await screen.findByRole("heading", { name: "4 · Build" })).closest("section")!;
  expect(await within(panel).findByText("Claude Sonnet 4.6")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(view.container.querySelector(".g4-error")).toBeNull();
 });
});

describe("checks grouped by repo", () => {
 it("lists one row per repo with its own checks, a check named once, and where each was found", async () => {
  const view = mount(HOW + "&step=check");
  const table = await screen.findByRole("table", { name: "Required checks, by repo" });
  const rows = within(table).getAllByRole("row").slice(1);
  expect(rows.map(row => within(row).getByRole("rowheader").textContent)).toEqual(["acme/api", "acme/web", "acme/tools"]);
  // "Unit tests (pytest)" was saved twice for acme/api (once in other letters): one tag. acme/web's own check of the same name stays in its own row.
  expect([...rows[0]!.querySelectorAll("td:nth-child(2) .hww-tag")].map(tag => tag.textContent)).toEqual(["Unit tests (pytest)", "Lint (ruff)"]);
  expect([...rows[1]!.querySelectorAll("td:nth-child(2) .hww-tag")].map(tag => tag.textContent)).toEqual(["Unit tests (pytest)"]);
  expect(within(rows[0]!).getByText(".github/workflows/ci.yml")).toBeTruthy();
  expect(within(rows[2]!).getByText("Not set up yet.")).toBeTruthy();
  expect(within(rows[2]!).getByRole("link", { name: "Open Environment" }).getAttribute("href")).toContain("tab=environment");
  const check = (await screen.findByRole("heading", { name: "5 · Check" })).closest("section")!;
  expect(within(check).getByText("3 required", { exact: false })).toBeTruthy();
  expect(view.container.textContent).not.toMatch(/Required: /);
 });
 it("counts the checks and repos on the Check card, and the panel says the same, with the repo not set up listed apart", async () => {
  mount(HOW + "&step=check");
  const rail = await screen.findByRole("navigation", { name: "Steps of a task" });
  expect(await within(rail).findByText("3 checks · 2 repos")).toBeTruthy();
  const check = (await screen.findByRole("heading", { name: "5 · Check" })).closest("section")!;
  const side = check.querySelector(".hww-row > h4 > small")!;
  expect(side.textContent).toBe("3 requiredin 2 repos1 repo not set up");
  // The card and the panel read the same numbers: checks and repos with checks.
  const card = /^(\d+) checks · (\d+) repos$/.exec(within(rail).getByText(/checks · /).textContent ?? "")!;
  expect(side.textContent).toContain(card[1] + " required");
  expect(side.textContent).toContain("in " + card[2] + " repos");
  expect(within(rail).getByText("Your commands", { exact: true })).toBeTruthy();
  expect(within(rail).queryByText(/no AI/)).toBeNull();
 });
 it("labels what the rules say, without a repo, as 'From the project's rules', and names no repo for it", async () => {
  mount(HOW + "&step=check", refusing({ [ROOT + "/environment"]: { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "no" } } } }));
  const check = (await screen.findByRole("heading", { name: "5 · Check" })).closest("section")!;
  expect(await within(check).findByText("From the project’s rules")).toBeTruthy();
  expect(within(check).getByText("npm test")).toBeTruthy();
  expect(within(check).queryByRole("table")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
 });
 it("shows a rule's check line once however many times the rules repeat it", async () => {
  const data = bodies(), view = howWeWorkView();
  data.how = HowWeWorkViewReaderSchema.parse({ ...view, stages: view.stages.map(stage => stage.id !== "check" ? stage : { ...stage, checked: { items: ["npm test", "NPM test ", "Lint"].map(value => ({ value, source: "rovara", locked: false })) } }) });
  mount(HOW + "&step=check", refusing({ [ROOT + "/environment"]: { status: 501, body: {} } }, data));
  const check = (await screen.findByRole("heading", { name: "5 · Check" })).closest("section")!;
  await waitFor(() => expect([...check.querySelectorAll(".hww-from-rules li")].map(li => li.textContent)).toEqual(["npm test", "Lint"]));
 });
});

describe("noise removed", () => {
 it("has no 'Read at' line and no 'Nothing new' or zero counters on the page", async () => {
  const data = bodies();data.weekly.weekly.needLook = [];
  const view = mount(HOW, responder(data));
  await screen.findByTestId("learned");
  await screen.findByRole("heading", { name: "History of these rules" });
  expect(view.container.textContent).not.toMatch(/Read at |Nothing new this week|\b0 in use|\b0 waiting|\b0 retired/);
 });
});
