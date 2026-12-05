// @vitest-environment jsdom
// One-task Activity: a plan Rovara re-writes runs its stages again, so Code sends the same lines again (separate events of separate steps). The page shows each repeated line once with a count and the latest time,
// each repeated stage heading once marked with its try, and "Behind the scenes" once per stage with the counts added up; nothing is dropped, and a person's own line never folds. The shape is the plan run recorded on beta
// (tests/fixtures/session-activity/beta-pages.json): the same page the live route serves, drawn by the real stream.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ActivityEvent, ActivityOperation } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { foldRepeats, ordinal, type RepeatLine, type RepeatMakers } from "../../packages/ui/src/screens/session/stream/repeat-lines.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { projectActivity } from "../../packages/cloud-server/src/session-activity-routes.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
interface Page { operations: ActivityOperation[]; events: ActivityEvent[]; cursor?: string; active: boolean }
const RECORDED = (JSON.parse(readFileSync("tests/fixtures/session-activity/beta-pages.json", "utf8")) as { pages: Page[] }).pages;
const CHECKS = "Rovara tried the proposed checks on the code as the task started.";

/** The stream of a task whose activity is `pages` (the first read, then the read from its cursor). */
async function openStream(pages: readonly Page[]): Promise<HTMLElement> {
 const live = workspaceFixture({ status: "running", step: "Building" }, { workflow: { ...workspaceWorkflow(), stage: "IMPLEMENT", state: "RUNNING" } });
 const f = fakeHost(async request => {
  const path = request.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return { status: 200, body: new URLSearchParams(request.path.split("?")[1] ?? "").get("after") === null ? pages[0] : { ...pages[1], active: false } };
  if (path.endsWith("/messages")) return { status: 404, body: {} };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path === "/v1/app/decisions") return { status: 404, body: {} };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 const log = await screen.findByTestId("session-stream-log");
 await waitFor(() => expect(log.querySelectorAll('[data-kind="step"]').length).toBeGreaterThan(1));
 await waitFor(() => expect(log.querySelector('[data-kind="behind"]')).not.toBeNull());
 return log;
}
const openLines = (log: HTMLElement) => [...log.querySelectorAll(":scope > ol > li")];
const behindCount = (li: Element) => Number(/\((\d+)\)/u.exec(li.querySelector("summary")!.textContent)![1]);

describe("a plan that was re-written, as recorded on beta", () => {
 // What Code sent: the same line 4 times and each stage twice, in 8 separate steps. The page used to show them all (4 identical lines, two plan checks, four "Behind the scenes").
 it("says the repeated line once with how many times, the latest time, and each time one click away", async () => {
  const log = await openStream(RECORDED.map(page => projectActivity(page) as unknown as Page));
  const said = openLines(log).filter(li => li.textContent.includes(CHECKS));
  expect(said).toHaveLength(1);
  expect(said[0]!.getAttribute("data-kind")).toBe("repeat");
  expect(said[0]!.textContent).toContain(CHECKS + " (4 times)");
  // The latest time is on the line itself.
  expect(said[0]!.querySelector(":scope > time")).not.toBeNull();
  // Each of the four stays inside, closed until asked for.
  const inside = within(said[0] as HTMLElement);
  expect((said[0]!.querySelector("details") as HTMLDetailsElement).open).toBe(false);
  fireEvent.click(inside.getByText("Show each time"));
  expect(said[0]!.querySelectorAll('[data-kind="occurrence"]')).toHaveLength(4);
  expect(said[0]!.querySelectorAll('[data-kind="occurrence"] time')).toHaveLength(4);
  expect([...said[0]!.querySelectorAll('[data-kind="occurrence"] li')].every(li => li.textContent === CHECKS)).toBe(true);
 });

 it("shows each repeated stage once, marked with its try, and the plan check's line once with its two reads inside", async () => {
  const log = await openStream(RECORDED.map(page => projectActivity(page) as unknown as Page));
  const heads = log.querySelectorAll('li[data-kind="step"]');
  expect([...heads].map(head => head.textContent)).toEqual([
   "Getting the project ready · done",
   "Working on the task · done (2nd try, after the plan was re-written)",
   "Checking the plan · done (2nd try, after the plan was re-written)",
  ]);
  const reviewed = openLines(log).filter(li => li.textContent.includes("The plan check reviewed the plan."));
  expect(reviewed).toHaveLength(1);
  expect(reviewed[0]!.textContent).toContain("(2 times)");
  fireEvent.click(within(reviewed[0] as HTMLElement).getByText("Show each time"));
  expect(reviewed[0]!.querySelectorAll('[data-kind="occurrence"]')).toHaveLength(2);
  // The two reads said different things: each keeps its own full text.
  const texts = [...reviewed[0]!.querySelectorAll('[data-kind="occurrence"] pre')].map(pre => pre.textContent);
  expect(new Set(texts).size).toBe(2);
 });

 it("adds up Behind the scenes across the repeats: one header per stage, and every quiet line still counted", async () => {
  const log = await openStream(RECORDED.map(page => projectActivity(page) as unknown as Page));
  const groups = log.querySelectorAll('li[data-kind="behind"]');
  // Before: 8 groups (23, 3, 20, 1, 9, 3, 10, 1 = 70 lines). Now one per stage, adding to the same 70.
  expect([...groups].map(behindCount)).toEqual([38, 32]);
  expect([...groups].reduce((sum, group) => sum + behindCount(group), 0)).toBe(70);
  for (const group of groups) expect(group.querySelectorAll(":scope details > ol > li").length).toBe(behindCount(group));
 });
});

describe("what never folds", () => {
 interface Line extends RepeatLine { label: string }
 const line = (label: string, extra: Partial<Line> = {}): Line => ({ key: label + Math.random(), label, quiet: false, barrier: false, iso: "2026-12-05T10:00:00.000Z", ...extra });
 const head = (name: string): Line => line("head:" + name, { head: name });
 const said = (words: string): Line => line("said:" + words, { words });
 const quiet = (): Line => line("quiet", { quiet: true });
 const person = (label: string): Line => line(label, { barrier: true });
 const MAKE: RepeatMakers<Line> = {
  collapsed: lines => line("x" + String(lines.length) + ":" + lines[0]!.words!, { words: lines[0]!.words }),
  heading: (latest, tries, afterRewrite) => line("head:" + latest.head! + ":" + ordinal(tries) + (afterRewrite ? ":rewritten" : "")),
  isPlanCheck: name => name.startsWith("Checking the plan"),
 };
 const fold = (lines: Line[]) => foldRepeats(lines, MAKE).map(entry => (entry.quiet ? "quiet" : entry.label.replace(/\d\.\d+$/u, "")));

 it("counts a try as a person does", () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "101st", "111th"]);
 });

 it("keeps lines that read differently, and a heading whose outcome differs", () => {
  expect(fold([head("Working · done"), said("A"), said("B"), said("A"), head("Working · failed"), said("A")])).toEqual(["head:Working · done", "x2:A", "said:B", "head:Working · failed", "said:A"]);
 });

 it("never folds a person's line, nor a stage across it", () => {
  const approved = person("approved"), approvedAgain = person("approved");
  expect(fold([head("Checking the plan · done"), said("A"), approved, head("Checking the plan · done"), said("A"), approvedAgain])).toEqual(["head:Checking the plan · done", "said:A", "approved", "head:Checking the plan · done", "said:A", "approved"]);
  // Two approvals in a row are two lines.
  expect(fold([person("approved"), person("approved")])).toEqual(["approved", "approved"]);
 });

 it("marks a stage that ran again as another try, as after a re-write only when the plan check ran again", () => {
  expect(fold([head("Working · done"), head("Working · done")])).toEqual(["head:Working · done:2nd"]);
  expect(fold([head("Working · done"), head("Checking the plan · done"), head("Working · done"), head("Checking the plan · done")])).toEqual(["head:Working · done:2nd:rewritten", "head:Checking the plan · done:2nd:rewritten"]);
 });

 it("gathers a stage's quiet lines under one header and leaves a stage that ran once as it was", () => {
  expect(fold([head("Working · done"), quiet(), said("A"), quiet(), said("A")])).toEqual(["head:Working · done", "quiet", "quiet", "x2:A"]);
  expect(fold([head("Working · done"), quiet(), said("A"), quiet(), said("B")])).toEqual(["head:Working · done", "quiet", "said:A", "quiet", "said:B"]);
 });

 it("leaves a line that is only behind the scenes alone, even when it repeats", () => {
  expect(fold([head("Working · done"), line("q1", { quiet: true, words: "A" }), line("q2", { quiet: true, words: "A" })])).toEqual(["head:Working · done", "quiet", "quiet"]);
 });
});
