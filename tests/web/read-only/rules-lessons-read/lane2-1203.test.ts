// @vitest-environment jsdom
// How we work lane 2: what Rovara has learned here (Noticed, Proposed, In use, Skills) and History, below the task pipeline.
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within, type BoundFunctions, type queries } from "@testing-library/react";
import { createElement as h } from "react";
import { LEARNING_SOURCE_KEYS, LEARNING_SOURCE_WORDS } from "@agentx/contracts/web";
import type { ApiRequest, ApiResponse } from "../../../../packages/ui/src/host.js";
import type { LessonItem } from "../../../../packages/ui/src/api/learned.js";
import { keptEntries, retiredEntries, ruleEntries, skillEntries, sortHistory } from "../../../../packages/ui/src/screens/rules-lessons-read/history-model.js";
import { mount } from "./mount.js";
import { bodies, responder, LAYER, ROOT } from "./fixtures.js";

const DAY = 864e5, NOW = Date.now();
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const miss: ApiResponse = { status: 404, body: { error: { code: "NOT_FOUND", message: "No fixture read" } } };
function lesson(id: string, patch: Partial<LessonItem> = {}): LessonItem {
 return { id, version: 1, type: "convention", stages: ["IMPLEMENT"], title: `Lesson ${id}`, description: "Say it the way the team does.", body: "", scope: { repos: ["acme/api"], paths: [], languages: [] }, tier: 1, status: "active",
  counters: { loaded: 6, helpful: 5, harmful: 0 }, createdAt: NOW - 9 * DAY, updatedAt: NOW - 2 * DAY, expiresAt: NOW + 5 * DAY, citations: [], from: [{ name: "Maya R." }], measured: true, supportTasks: 3, canApprove: true, canReject: true, canRetire: true, ...patch };
}
const skillRow = (name: string, patch: Record<string, unknown> = {}) => ({ name, description: `About ${name}`, currentVersion: 1, approvals: 0, approvedByYou: false, retired: false, bytes: 400, ...patch });
const SOURCES = { project: "payments", windowDays: 30, canPause: true, sources: LEARNING_SOURCE_KEYS.map(key => ({ key, ...LEARNING_SOURCE_WORDS[key], seen: key === "pr_edits" ? 12 : 0, suggested: key === "pr_edits" ? 5 : 0, kept: key === "pr_edits" ? 3 : 0, paused: false })) };
interface World { approved?: LessonItem[]; proposed?: LessonItem[]; retired?: LessonItem[]; skills?: Record<string, unknown>[]; canDecide?: boolean; off?: boolean; mode?: Record<string, unknown>; repeats?: unknown; extra?: (path: string) => ApiResponse | undefined }
/** The pretend Code for the page: the base fixture, plus lessons by list, the mode, the sources and the skills. Reads only. */
function world(options: World = {}) {
 const base = responder(bodies()), canDecide = options.canDecide ?? true;
 return async (request: ApiRequest): Promise<ApiResponse> => {
  const url = new URL(request.path, "https://fixture.invalid"), path = url.pathname;
  const extra = options.extra?.(path);
  if (extra !== undefined) return extra;
  if (options.off && path.startsWith(ROOT + "/lessons")) return { status: 404, body: { error: { code: "LESSONS_SWITCHED_OFF", message: "Lessons are off." } } };
  if (path === ROOT + "/lessons") {
   const list = url.searchParams.get("list") ?? "approved", rows = list === "approved" ? options.approved ?? [] : list === "proposed" ? options.proposed ?? [] : options.retired ?? [];
   return ok({ project: "payments", list, canDecide, lessons: rows });
  }
  if (path === ROOT + "/lessons/mode") return ok({ project: "payments", mode: "suggest", effective: "suggest", lockedByCompany: false, canChange: true, ...options.mode });
  if (path === ROOT + "/lessons/learning-sources") return ok(SOURCES);
  if (path === ROOT + "/lessons/retire-requests") return ok({ project: "payments", requests: [], more: false });
  if (path === ROOT + "/lessons/graduation") return ok({ project: "payments", canDecide, drafts: [], rules: [] });
  if (path === ROOT + "/lessons/weekly-summary") return miss;
  if (path === ROOT + "/skills") return options.skills === undefined ? miss : ok({ project: "payments", canDecide, skills: options.skills });
  return base(request);
 };
}
const HOW = "/app/projects/payments?tab=how-we-work";
const band = async () => within(await screen.findByTestId("learned"));
const column = (view: BoundFunctions<typeof queries>, name: string) => within(view.getByRole("group", { name: new RegExp("^" + name) }));

describe("the learning band", () => {
 it("reads left to right as four columns under one heading, with the learning control beside it", async () => {
  mount(HOW, world({ approved: [lesson("les_a")], proposed: [lesson("les_p", { status: "candidate", title: "Pin the client version" })], skills: [skillRow("add-queue", { activeVersion: 1, approvals: 2 })] }));
  const view = await band();
  expect(view.getByRole("heading", { level: 2, name: "What Rovara has learned here" })).toBeTruthy();
  expect(view.getAllByRole("heading", { level: 3 }).map(heading => heading.textContent).slice(0, 4).map(text => /^(Noticed|Proposed|In use|Skills)/u.exec(text ?? "")?.[0])).toEqual(["Noticed", "Proposed", "In use", "Skills"]);
  const mode = await view.findByRole("group", { name: "Learning" });
  expect(within(mode).getAllByRole("radio").map(radio => (radio as HTMLInputElement).labels?.[0]?.textContent)).toEqual(["Off", "Suggest", "Auto"]);
  expect(within(mode).getByRole<HTMLInputElement>("radio", { name: "Suggest" }).checked).toBe(true);
 });
 it("Noticed shows this month's corrections and how many came back, and the sources as one link that opens them", async () => {
  mount(HOW, world());
  const noticed = column(await band(), "Noticed");
  expect(await noticed.findByText("12")).toBeTruthy();
  expect(noticed.getByText("2 were repeats. Repeats become proposals.")).toBeTruthy();
  fireEvent.click(await noticed.findByRole("button", { name: `${LEARNING_SOURCE_KEYS.length} sources` }));
  expect(await screen.findByTestId("learning-sources")).toBeTruthy();
 });
 it("Proposed carries the lesson's step and repositories as tags, and says who it needs", async () => {
  mount(HOW, world({ proposed: [lesson("les_p", { status: "candidate", title: "Pin the client version", stages: ["IMPLEMENT"], scope: { repos: ["acme/api", "acme/web"], paths: [], languages: [] } })] }));
  const proposed = column(await band(), "Proposed");
  const card = (await proposed.findByRole("heading", { name: "Pin the client version" })).closest("article")!;
  const tags = within(within(card).getByLabelText("Where it applies"));
  expect(tags.getByText("Build")).toBeTruthy();
  expect(tags.getByText("acme/api")).toBeTruthy();
  expect(tags.getByText("acme/web")).toBeTruthy();
  expect(proposed.getByText("1 needs you")).toBeTruthy();
  expect(within(card).getByRole("button", { name: "Keep: Pin the client version" })).toBeTruthy();
  expect(within(card).getByRole("button", { name: "Drop: Pin the client version" })).toBeTruthy();
 });
 it("In use lists the approved lessons and filters them by repository", async () => {
  mount(HOW, world({ approved: [lesson("les_a", { title: "Use the Money helper", scope: { repos: ["acme/web"], paths: [], languages: [] } }), lesson("les_b", { title: "Run make gen-client", scope: { repos: ["acme/api"], paths: [], languages: [] } }), lesson("les_c", { title: "Keep commits small", scope: { repos: [], paths: [], languages: [] } })] }));
  const inUse = column(await band(), "In use");
  expect((await inUse.findAllByText(/Loaded 6 times/u)).length).toBe(3);
  fireEvent.change(inUse.getByRole("combobox", { name: "Show lessons for" }), { target: { value: "acme/api" } });
  await waitFor(() => expect(inUse.queryByRole("heading", { name: "Use the Money helper" })).toBeNull());
  expect(inUse.getByRole("heading", { name: "Run make gen-client" })).toBeTruthy();
  expect(inUse.getByRole("heading", { name: "Keep commits small" })).toBeTruthy();
 });
 it("Skills shows each skill's standing, the one that needs this person, and opens the skill's page below the band from the card", async () => {
  mount(HOW, world({ skills: [skillRow("add-price-rule", { currentVersion: 1, approvals: 1 }), skillRow("add-endpoint", { currentVersion: 2, activeVersion: 2, approvals: 2 }), skillRow("old-one", { retired: true, activeVersion: 1, approvals: 2 })] }), h("p", null, "The skill page."));
  const skills = column(await band(), "Skills");
  expect(await skills.findByText("1 needs you")).toBeTruthy();
  expect(skills.getByText("1 of 2 approvals")).toBeTruthy();
  expect(skills.getByText("In use · version 2")).toBeTruthy();
  expect(skills.queryByText("old-one")).toBeNull();
  expect(skills.getByRole("link", { name: "All skills, 1 retired one" })).toBeTruthy();
  expect(screen.queryByText("The skill page.")).toBeNull();
  fireEvent.click(skills.getByRole("link", { name: "Read and approve add-price-rule" }));
  expect(await screen.findByText("The skill page.")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Back to what Rovara has learned" })).toBeTruthy();
 });
 it("shows no Skills column where Code serves no skills, and a calm line where there are none yet", async () => {
  const none = mount(HOW, world());
  await band();
  await waitFor(() => expect(screen.queryByRole("group", { name: "Skills" })).toBeNull());
  none.unmount();
  mount(HOW, world({ skills: [] }));
  expect(await (await band()).findByText(/None yet\. A lesson that keeps helping can be turned into a skill\./u)).toBeTruthy();
 });
 it("is calm when lessons are off: one line, no control, and the skills stay", async () => {
  mount(HOW, world({ off: true, skills: [skillRow("add-queue", { activeVersion: 1, approvals: 2 })] }));
  const view = await band();
  expect((await view.findByTestId("lessons-off")).textContent).toContain("Lessons are off.");
  expect(view.queryByRole("group", { name: "Learning" })).toBeNull();
  expect(await view.findByText("add-queue")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
 });
 it("has no read times, no zero counters, and never names a repo file", async () => {
  mount(HOW, world({ repeats: undefined }));
  const view = await band();
  await view.findByRole("group", { name: "Learning" });
  const text = document.body.textContent ?? "";
  expect(text).not.toMatch(/Read at |Nothing new this week|\b0 (in use|waiting|retired|proposed)\b/u);
  expect(text).not.toMatch(/playbook\.yaml|\.rovara|rules file|your repo/iu);
 });
 it("folds the retired lessons, the sources and the weekly summary until they are opened, and reads them only then", async () => {
  const f = mount(HOW, world({ retired: [lesson("les_r", { status: "retired", title: "Old habit", rejectedReason: "outdated" })], extra: path => path === ROOT + "/lessons/weekly-summary" ? ok({ project: "payments", on: true, source: "chosen", canChange: false }) : undefined }));
  const view = await band();
  await view.findByText("Retired and dropped lessons");
  expect(f.request.mock.calls.some(([request]) => String(request.path).includes("list=retired"))).toBe(false);
  fireEvent.click(view.getByText("Retired and dropped lessons"));
  expect(await view.findByText("Retired: out of date")).toBeTruthy();
  expect(await view.findByText("Weekly summary in chat")).toBeTruthy();
 });
});

describe("History", () => {
 it("is folded until it is opened from the version line, then lists what changed newest first, in one list", async () => {
  mount(HOW, world({ approved: [lesson("les_a", { title: "Use the Money helper", updatedAt: NOW - 3 * DAY })], retired: [lesson("les_r", { status: "retired", title: "Old habit", updatedAt: NOW - 1 * DAY })], skills: [skillRow("add-queue", { currentVersion: 2, activeVersion: 1, approvals: 1 })] }));
  const section = (await screen.findByRole("heading", { level: 2, name: "History" })).closest("section")!;
  expect(within(section).queryByRole("list", { name: "What changed" })).toBeNull();
  fireEvent.click(within(section).getByRole("button", { name: "Show history" }));
  const list = await within(section).findByRole("list", { name: "What changed" });
  await waitFor(() => expect(within(list).getAllByRole("listitem").length).toBeGreaterThanOrEqual(4));
  const rows = within(list).getAllByRole("listitem").map(item => item.textContent ?? "");
  expect(rows[0]).toContain("Lesson");
  expect(rows[0]).toContain("Old habit");
  expect(rows.findIndex(row => row.includes("Keep changes small"))).toBeGreaterThan(rows.findIndex(row => row.includes("Use the Money helper")) - 3);
  expect(rows.some(row => row.startsWith("Rules") && row.includes("Keep changes small") && row.includes("by Priya") && row.includes("Live"))).toBe(true);
  expect(rows[rows.length - 1]).toContain("add-queue: Version 1 is in use; version 2 is a draft");
  expect(within(section).getByText(/Changes to AI models are not listed here yet\./u)).toBeTruthy();
 });
 it("opens by itself from its address, and the version line link goes to it", async () => {
  mount(HOW + "#history", world());
  const section = (await screen.findByRole("heading", { level: 2, name: "History" })).closest("section")!;
  expect(await within(section).findByRole("button", { name: "Hide history" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "History" }).getAttribute("href")).toContain("#history");
 });
 it("draws only what Code serves: no rule versions where the install has none, and one calm line for an empty history", async () => {
  mount(HOW + "#history", world({ extra: path => path === "/v1/app/agents/" + LAYER + "/versions" ? ok({ versions: [] }) : undefined }));
  const section = (await screen.findByRole("heading", { level: 2, name: "History" })).closest("section")!;
  expect(await within(section).findByText("Nothing has changed here yet.")).toBeTruthy();
  expect(within(section).queryByText(/Compare|Roll back|Go back to this version/u)).toBeNull();
 });
});

describe("the history model", () => {
 it("words rule versions, kept and retired lessons and skills, with only the dates Code sent", () => {
  const rules = ruleEntries([{ version: 2, note: "Keep changes small", publishedBy: "Priya", publishedAt: "2026-11-15T12:00:00Z", current: true }, { version: 1 }]);
  expect(rules.map(entry => [entry.text, entry.by, entry.at === undefined])).toEqual([["Keep changes small", "Priya", false], ["Rules changed to version 1", undefined, true]]);
  expect(keptEntries([lesson("les_a", { title: "A", updatedAt: 5 })])).toEqual([{ key: "kept:les_a", kind: "lesson", text: "Kept: A", at: 5 }]);
  const gone = retiredEntries([lesson("les_r", { status: "rejected", rejectedReason: "too_narrow", title: "B", updatedAt: 7 }), lesson("les_s", { status: "retired", title: "C", updatedAt: 8, became: { kind: "skill", ref: "x", at: 99 } })]);
  expect(gone.map(entry => [entry.text, entry.detail, entry.at])).toEqual([["Dropped: B", "Too narrow to be a rule", 7], ["C: Became a skill", undefined, 99]]);
  expect(skillEntries([{ ...skillRow("add-queue", { currentVersion: 2, activeVersion: 1, approvals: 1 }), bytes: 1 }]).map(entry => [entry.text, entry.detail, entry.at])).toEqual([["add-queue: Version 1 is in use; version 2 is a draft", "1 of 2 approvals", undefined]]);
 });
 it("sorts dated entries newest first and leaves the undated ones last", () => {
  const sorted = sortHistory([{ key: "a", kind: "skill", text: "a" }, { key: "b", kind: "lesson", text: "b", at: 1 }, { key: "c", kind: "rules", text: "c", at: 3 }]);
  expect(sorted.map(entry => entry.key)).toEqual(["c", "b", "a"]);
 });
});
