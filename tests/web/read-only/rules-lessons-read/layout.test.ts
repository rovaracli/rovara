// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { mount } from "./mount.js";
import { bodies, responder } from "./fixtures.js";

const pages = [["/app/admin/how-we-work", "Rules", ["Company"]], ["/app/admin/how-we-work/recipes", "Setup recipes", ["Company"]]] as const;
const views = [["/app/projects/payments?tab=how-we-work", "How a task runs here"], ["/app/projects/payments?tab=lessons", "What Rovara has learned here"], ["/app/projects/payments?tab=how-we-work&view=models", "How a task runs here"], ["/app/projects/payments?tab=how-we-work&view=history", "History"]] as const;
describe("G4 layouts on the shared design system", () => {
 for (const [path, heading] of views) {
  it("fills the host's How we work tab with one page and no page title or pills of its own: " + path, async () => {
   const view = mount(path);
   expect(await screen.findByRole("heading", { level: 2, name: heading })).toBeTruthy();
   expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
   expect(view.container.querySelector(".g4-pills")).toBeNull();
  });
 }
 for (const [path, title, crumbs] of pages) {
  it("uses the shared page header with a plain current crumb: " + path, async () => {
   const view = mount(path);
   expect(await screen.findByRole("heading", { level: 1, name: title })).toBeTruthy();
   const trail = within(view.container.querySelector(".rv-page-header")!.querySelector("nav")!);
   expect(trail.getAllByRole("listitem").map(item => item.textContent)).toEqual([...crumbs]);
   expect(view.container.querySelectorAll(".rv-page-breadcrumbs a")).toHaveLength(0);
   expect(view.container.querySelector(".rv-page-breadcrumbs [aria-current=page]")?.textContent).toBe(crumbs[crumbs.length - 1]);
  });
 }
 it("lists the served rule versions in the page's History section, newest first, with no compare or roll back", async () => {
  const data = bodies();
  data.history.versions.push({ version: 1, publishedBy: "Ana", publishedAt: "2026-10-21T14:05:00Z", note: "First rules" });
  const view = mount(undefined, responder(data));
  const section = (await screen.findByRole("heading", { level: 2, name: "History" })).closest("section")!;
  expect(section.id).toBe("history");
  // It stays folded until it is opened, and reads nothing before.
  expect(within(section).queryByRole("list", { name: "What changed" })).toBeNull();
  fireEvent.click(within(section).getByRole("button", { name: "Show history" }));
  const list = await within(section).findByRole("list", { name: "What changed" });
  const rules = within(list).getAllByRole("listitem").filter(item => item.textContent?.startsWith("Rules"));
  expect(rules.map(item => item.textContent)).toEqual([expect.stringContaining("Keep changes small"), expect.stringContaining("First rules")]);
  expect(rules[0]!.textContent).toContain("by Priya");
  expect(within(rules[0]!).getByText("Live")).toBeTruthy();
  expect(within(section).queryByRole("button", { name: /Compare|Roll back|Go back/ })).toBeNull();
  expect(view.container.textContent).not.toMatch(/Compare|Roll back|Edit rules/);
 });
 it("shows each step's model on its card and in the open step, read-only, with where it comes from", async () => {
  const view = mount("/app/projects/payments?tab=how-we-work&step=plan");
  const rail = await screen.findByRole("navigation", { name: "Steps of a task" });
  expect((await within(rail).findAllByText("Opus 5.5")).length).toBeGreaterThan(0);
  expect(view.container.textContent).not.toContain("anthropic/");
  const panel = (await screen.findByRole("heading", { name: "2 · Plan" })).closest("section")!;
  expect(await within(panel).findByText("Opus 5.5")).toBeTruthy();
  expect(within(panel.querySelector<HTMLElement>(".hww-model")!).getByText("Rovara default")).toBeTruthy();
  expect(within(rail).getByText("Your commands", { exact: true })).toBeTruthy();
  expect(view.container.querySelectorAll(".hww-panel input,.hww-panel select,.hww-panel textarea,.hww-panel form")).toHaveLength(0);
 });
 it("leaves out the process facts this read does not report instead of saying 'can't tell yet'", async () => {
  const view = mount();
  await screen.findByRole("heading", { name: "Design review" });
  expect(screen.queryByRole("heading", { name: "Instructions from the repo" })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Plan self-check" })).toBeNull();
  expect(view.container.textContent).not.toMatch(/can.t tell yet/i);
  expect(view.container.textContent).not.toContain("isn’t available on this install");
 });
 it("counts the recipes in the header meta and lists each recipe's served contents", async () => {
  const view = mount("/app/admin/how-we-work/recipes");
  expect(await screen.findByText("1 recipe")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Open Node service" })).toBeTruthy();
  const specs = within(view.container.querySelector(".g4-specs")!);
  expect(specs.getByRole("heading", { name: "Setup commands" })).toBeTruthy();
  expect(specs.getByText("npm ci")).toBeTruthy();
 });
 it("draws a failed read as the 4e error block with one way to try again and no cached facts", async () => {
  const view = mount(undefined, async () => ({ status: 400, body: {} }));
  const alert = await screen.findByRole("alert");
  expect(alert.classList.contains("g4-error")).toBe(true);
  expect(within(alert).getByRole("heading", { level: 2 }).textContent).toBe("Rovara couldn\u2019t read this page");
  expect(within(alert).getAllByRole("term").map(t => t.textContent)).toEqual(["What happened", "What is safe", "What to do"]);
  expect(within(alert).getAllByRole("button").map(b => b.textContent)).toEqual(["Load again", "Copy"]);
  expect(alert.textContent).toContain("PROJECT-READ-FAILED");
  expect(view.container.textContent).not.toContain("Keep changes small.");
 });
 it("draws lost access as the same 4e block with its own reference, and wipes the data", async () => {
  const view = mount("/app/projects/payments?tab=how-we-work", async () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: "Access ended" } } }));
  const alert = await screen.findByRole("alert");
  expect(alert.classList.contains("g4-error")).toBe(true);
  expect(alert.getAttribute("data-kind")).toBe("denied");
  expect(within(alert).getByText("You no longer have access to this page. Earlier information is hidden.")).toBeTruthy();
  expect(within(alert).getAllByRole("button").map(b => b.textContent)).toEqual(["Load again", "Copy"]);
  expect(alert.textContent).toContain("PROJECT-ACCESS-LOST");
  expect(view.container.textContent).not.toContain("Keep changes small.");
 });
 it("draws loading as skeleton rows beside one status line, never an empty state", async () => {
  const view = mount(undefined, () => new Promise(() => undefined));
  const status = await screen.findByRole("status");
  expect(status.textContent).toBe("Reading this section…");
  expect(view.container.querySelectorAll(".g4-skeleton-rows[aria-hidden=true] .rv-skeleton").length).toBeGreaterThan(0);
  expect(view.container.textContent).not.toMatch(/No project rules/);
 });
});

describe("G4 stale line (owner DEC 254zzz324 render path)", () => {
 it("draws one quiet line per page however many sections kept their data, in the viewer's own zone", async () => {
  const { StaleScope, StaleMark, StaleSlot } = await import("../../../../packages/ui/src/screens/rules-lessons-read/stale.js");
  const { renderUi } = await import("../../support/render.js");
  const { h } = await import("../../support/h.js");
  const early = Date.UTC(2026, 10, 21, 12, 5), late = Date.UTC(2026, 10, 21, 12, 40);
  const view = renderUi(h(StaleScope, null, h(StaleSlot), h(StaleMark, { at: late }), h(StaleMark, { at: early })));
  const lines = await screen.findAllByRole("status");
  expect(lines).toHaveLength(1);
  const expected = new Date(early).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  expect(lines[0]!.textContent).toBe(`Updated ${expected} · Reconnecting`);
  view.unmount();
 });
});
