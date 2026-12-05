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
const stageLine = (n: number, at: string, stage: string) => ({ eventId: "evt_" + n.toString(16).padStart(24, "0"), at, type: "step", actor: { kind: "agent" }, codeKind: "progress", text: "Now at " + stage });
/** What Code's timeline says for the recorded run: each stage begins with its own line, and the plan stage begins again before the second plan check. */
const STAGES = [stageLine(1, "2026-11-27T02:01:38.000Z", "UNDERSTAND"), stageLine(2, "2026-11-27T02:02:01.000Z", "PLAN"), stageLine(3, "2026-11-27T02:02:36.000Z", "PLAN_CRITIQUE"), stageLine(4, "2026-11-27T02:03:04.000Z", "PLAN"), stageLine(5, "2026-11-27T02:04:05.000Z", "PLAN_CRITIQUE")];
const CHECKS = "Rovara tried the proposed checks on the code as the task started.";

/** The stream of a task whose activity is `pages` (the first read, then the read from its cursor). */
async function openStream(pages: readonly Page[], timeline: readonly unknown[] = [], next?: () => Page | undefined, hasBehind = true): Promise<HTMLElement> {
 const live = workspaceFixture({ status: "running", step: "Building" }, { workflow: { ...workspaceWorkflow(), stage: "IMPLEMENT", state: "RUNNING" } });
 const f = fakeHost(async request => {
  const path = request.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return { status: 200, body: new URLSearchParams(request.path.split("?")[1] ?? "").get("after") === null ? pages[0] : (next?.() ?? { ...pages[1], active: false }) };
  if (path.endsWith("/messages")) return { status: 404, body: {} };
  if (path.endsWith("/events")) return { status: 200, body: { events: timeline } };
  if (path === "/v1/app/decisions") return { status: 404, body: {} };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 const log = await screen.findByTestId("session-stream-log");
 await waitFor(() => expect(log.querySelectorAll('[data-kind="step"]').length).toBeGreaterThan(hasBehind ? 1 : 0));
 if (hasBehind) await waitFor(() => expect(log.querySelector('[data-kind="behind"]')).not.toBeNull());
 return log;
}
const openLines = (log: HTMLElement) => [...log.querySelectorAll(":scope > ol > li")];
const behindCount = (li: Element) => Number(/\((\d+)\)/u.exec(li.querySelector("summary")!.textContent)![1]);

const pagesOf = () => RECORDED.map(page => projectActivity(page) as unknown as Page);

describe("a plan that was re-written, as recorded on beta", () => {
 it("says a line the same stage said again once with how many times and the latest time, each time one click away", async () => {
  const log = await openStream(pagesOf(), STAGES);
  const said = openLines(log).filter(li => li.getAttribute("data-kind") === "repeat" && li.textContent.includes(CHECKS));
  // Stage by stage: the first stages said it on their own (a stage line sits between), and the plan stage that ran again said it twice.
  expect(said).toHaveLength(1);
  expect(said[0]!.textContent).toContain(CHECKS + " (2 times)");
  expect(said[0]!.querySelector(":scope > time")).not.toBeNull();
  // G1205-201: the folded line's visible time is the short one every other line uses ("05:01"); the seconds stay in the list of each time and on hover.
  expect(said[0]!.querySelector(":scope > time")!.textContent).toMatch(/^\d\d:\d\d$/u);
  expect(openLines(log).filter(li => li.textContent.includes(CHECKS))).toHaveLength(3);
  const toggle = within(said[0] as HTMLElement).getByRole("button");
  expect(said[0]!.querySelector('[data-kind="occurrence"]')).toBeNull();
  fireEvent.click(toggle);
  expect(said[0]!.querySelectorAll('[data-kind="occurrence"]')).toHaveLength(2);
  expect(said[0]!.querySelectorAll('[data-kind="occurrence"] time')).toHaveLength(2);
  for (const time of said[0]!.querySelectorAll('[data-kind="occurrence"] > time')) expect(time.textContent).toMatch(/^\d\d:\d\d:\d\d$/u);
  expect(said[0]!.getAttribute("title")).toMatch(/^\d\d:\d\d:\d\d$/u);
  expect([...said[0]!.querySelectorAll('[data-kind="occurrence"] li')].every(li => li.textContent === CHECKS)).toBe(true);
 });

 it("marks the plan check's second run as a re-write only when the plan stage began again between the two", async () => {
  const log = await openStream(pagesOf(), STAGES);
  const checks = [...log.querySelectorAll('li[data-kind="step"]')].filter(li => li.textContent.startsWith("Checking the plan")).map(li => li.textContent);
  expect(checks).toEqual(["Checking the plan · done", "Checking the plan · done (2nd try, after the plan was re-written)"]);
  cleanup();
  // The same run with no "plan stage again" line: still a second try, but nothing says the plan was re-written.
  const plain = await openStream(pagesOf(), [STAGES[0]!, STAGES[1]!, STAGES[2]!, STAGES[4]!]);
  expect([...plain.querySelectorAll('li[data-kind="step"]')].filter(li => li.textContent.startsWith("Checking the plan")).map(li => li.textContent)).toEqual(["Checking the plan · done", "Checking the plan · done (2nd try)"]);
 });

 it("shows every stage heading and every behind-the-scenes line, with the counts adding to what Code sent", async () => {
  const log = await openStream(pagesOf(), STAGES);
  const heads = [...log.querySelectorAll('li[data-kind="step"]')].map(li => li.textContent.split(" (")[0]);
  expect(heads.filter(head => head === "Working on the task · done")).toHaveLength(2);
  const groups = [...log.querySelectorAll('li[data-kind="behind"]')];
  // Each header lists exactly what it counts, and the recorded run's 70 lines behind the scenes are all still there.
  for (const group of groups) expect(group.querySelectorAll(":scope details > ol > li").length).toBe(behindCount(group));
  expect(groups.reduce((sum, group) => sum + behindCount(group), 0)).toBe(70);
 });

 it("reads out as a button that says whether it is open, with the count", async () => {
  const log = await openStream(pagesOf(), STAGES);
  const line = openLines(log).find(li => li.getAttribute("data-kind") === "repeat")!;
  const button = within(line as HTMLElement).getByRole("button", { name: "Show each time (2 times)" });
  expect(button.tagName).toBe("BUTTON");
  expect(button.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(button);
  const open = within(line as HTMLElement).getByRole("button", { name: "Hide each time (2 times)" });
  expect(open.getAttribute("aria-expanded")).toBe("true");
  expect(line.querySelector('[id="' + open.getAttribute("aria-controls")! + '"]')).not.toBeNull();
 });
});

// A run made by hand: one stage whose steps (each its own operation) say the same note, with the outcome and extra events chosen per step.
const SAID = "Rovara tried the proposed checks on the code as the task started.";
const at = (second: number) => "2026-11-27T02:05:" + String(second).padStart(2, "0") + ".000Z";
interface Step { id: string; status: string; events: Array<{ type: string; message?: string }> }
function pageOf(steps: readonly Step[], extra: { cursor?: string; active?: boolean } = {}): Page {
 // Each step starts a few seconds after the one before, and its events follow its start.
 const operations = steps.map((step, index) => ({ operationId: step.id, kind: "task", status: step.status, createdAt: at(10 + index * 10) }));
 const events = steps.flatMap((step, index) => step.events.map((event, count) => ({ operationId: step.id, sequence: count + 1, type: event.type, timestamp: at(11 + index * 10 + count), payload: event.message === undefined ? {} : { message: event.message } })));
 return { operations, events, active: extra.active ?? true, ...(extra.cursor === undefined ? {} : { cursor: extra.cursor }) };
}
const said = (times: number): Step["events"] => Array.from({ length: times }, () => ({ type: "progress", message: SAID }));
const STAGE_PLAN = [stageLine(1, "2026-11-27T02:04:00.000Z", "PLAN")];
const stepHeads = (log: HTMLElement) => [...log.querySelectorAll('li[data-kind="step"]')].map(li => li.textContent);

describe("a step that failed, and a person's action, among the repeats", () => {
 it("never hides a failed step inside the count of the steps that worked", async () => {
  const page = pageOf([{ id: "op-a", status: "SUCCEEDED", events: said(2) }, { id: "op-b", status: "FAILED", events: [...said(1), { type: "error", message: "The step failed." }] }, { id: "op-c", status: "SUCCEEDED", events: said(1) }]);
  const log = await openStreamOf(page);
  expect(stepHeads(log)).toEqual(["Working on the task · done", "Working on the task · failed", "Working on the task · done"]);
  const lines = openLines(log).filter(li => li.textContent.includes(SAID));
  // 2 times in the first step; the failed step's own line and the later step's line stay lines of their own.
  expect(lines.map(li => li.getAttribute("data-kind"))).toEqual(["repeat", "note", "note"]);
  expect(lines[0]!.textContent).toContain("(2 times)");
  expect(openLines(log).some(li => li.textContent.includes("The step failed."))).toBe(true);
 });

 it("never folds two errors that read the same", async () => {
  const page = pageOf([{ id: "op-a", status: "FAILED", events: [{ type: "error", message: "The step failed." }, { type: "error", message: "The step failed." }] }]);
  const log = await openStreamOf(page);
  expect(openLines(log).filter(li => li.textContent.includes("The step failed."))).toHaveLength(2);
  expect(log.querySelector('[data-kind="repeat"]')).toBeNull();
 });
});

/** The stream of a run made by hand (a stage line first, so its steps are one stage). */
const openStreamOf = async (page: Page, next?: () => Page | undefined): Promise<HTMLElement> => {
 const log = await openStream([page, { ...page, events: [] }], STAGE_PLAN, next, false);
 return log;
};

describe("a new repeat arriving while the task runs", () => {
 it("raises the count in place and keeps what the person opened", async () => {
  const first = pageOf([{ id: "op-a", status: "RUNNING", events: said(2) }], { cursor: "c1" });
  let later: Page | undefined = { operations: first.operations, events: [{ operationId: "op-a", sequence: 3, type: "progress", timestamp: at(50), payload: { message: SAID } }], active: true, cursor: "c2" };
  const log = await openStreamOf(first, () => { const out = later;later = undefined;return out ?? { operations: first.operations, events: [], active: true, cursor: "c2" }; });
  const line = () => openLines(log).find(li => li.getAttribute("data-kind") === "repeat")!;
  const before = line();
  expect(before.textContent).toContain("(2 times)");
  fireEvent.click(within(before as HTMLElement).getByRole("button"));
  expect(before.querySelectorAll('[data-kind="occurrence"]')).toHaveLength(2);
  const lines = openLines(log).length;
  await waitFor(() => expect(line().textContent).toContain("(3 times)"), { timeout: 6_000 });
  // The same element, still open, with the new time added; no line was added to the page.
  expect(line()).toBe(before);
  expect(within(line() as HTMLElement).getByRole("button").getAttribute("aria-expanded")).toBe("true");
  expect(line().querySelectorAll('[data-kind="occurrence"]')).toHaveLength(3);
  expect(openLines(log)).toHaveLength(lines);
 });
});

describe("what never folds", () => {
 interface Line extends RepeatLine { label: string }
 const line = (label: string, extra: Partial<Line> = {}): Line => ({ key: label + Math.random(), label, quiet: false, barrier: false, iso: "2026-12-05T10:00:00.000Z", ...extra });
 const head = (name: string): Line => line("head:" + name, { head: name });
 const said = (words: string): Line => line("said:" + words, { words });
 const quiet = (): Line => line("quiet", { quiet: true });
 const person = (label: string): Line => line(label, { barrier: true });
 const stage = (name: string): Line => line("stage:" + name, { barrier: true, stageStart: true });
 const MAKE: RepeatMakers<Line> = { collapsed: lines => line("x" + String(lines.length) + ":" + lines[0]!.words!, { words: lines[0]!.words }) };
 const fold = (lines: Line[]) => foldRepeats(lines, MAKE).map(entry => (entry.quiet ? "quiet" : entry.label.replace(/\d\.\d+$/u, "")));

 it("counts a try as a person does", () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "101st", "111th"]);
 });

 it("keeps lines that read differently, and a step whose outcome differs", () => {
  expect(fold([stage("PLAN"), head("Working · done"), said("A"), said("B"), said("A"), head("Working · failed"), said("A")])).toEqual(["stage:PLAN", "head:Working · done", "x2:A", "said:B", "head:Working · failed", "said:A"]);
 });

 it("never folds a person's line, nor a line across one", () => {
  const approved = person("approved"), approvedAgain = person("approved");
  expect(fold([stage("PLAN"), head("Checking the plan · done"), said("A"), approved, head("Checking the plan · done"), said("A"), approvedAgain])).toEqual(["stage:PLAN", "head:Checking the plan · done", "said:A", "approved", "head:Checking the plan · done", "said:A", "approved"]);
  expect(fold([person("approved"), person("approved")])).toEqual(["approved", "approved"]);
 });

 it("never folds across a stage line, nor across a step that reads differently (a line with a different line between them)", () => {
  expect(fold([stage("PLAN"), head("Working · done"), said("A"), stage("PLAN_CRITIQUE"), head("Working · done"), said("A")])).toEqual(["stage:PLAN", "head:Working · done", "said:A", "stage:PLAN_CRITIQUE", "head:Working · done", "said:A"]);
  expect(fold([stage("PLAN"), head("Working · done"), said("A"), head("Checking the plan · done"), head("Working · done"), said("A")])).toEqual(["stage:PLAN", "head:Working · done", "said:A", "head:Checking the plan · done", "head:Working · done", "said:A"]);
 });

 it("folds a line into an earlier one only inside a stage when the steps between them read the same", () => {
  expect(fold([stage("PLAN"), head("Working · done"), said("A"), head("Working · done"), said("A")])).toEqual(["stage:PLAN", "head:Working · done", "x2:A", "head:Working · done"]);
  // With no stage line before them the steps cannot be said to be one stage, so a line folds only inside its own step.
  expect(fold([head("Working · done"), said("A"), head("Working · done"), said("A"), said("A")])).toEqual(["head:Working · done", "said:A", "head:Working · done", "x2:A"]);
 });

 it("leaves quiet lines where they are, even when they repeat", () => {
  expect(fold([stage("PLAN"), head("Working · done"), quiet(), said("A"), quiet(), said("A")])).toEqual(["stage:PLAN", "head:Working · done", "quiet", "x2:A", "quiet"]);
  expect(fold([stage("PLAN"), head("Working · done"), line("q1", { quiet: true, words: "A" }), line("q2", { quiet: true, words: "A" })])).toEqual(["stage:PLAN", "head:Working · done", "quiet", "quiet"]);
 });
});
