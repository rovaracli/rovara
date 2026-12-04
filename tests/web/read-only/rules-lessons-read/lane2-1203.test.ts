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
const CARD = { lessonId: "les_a", version: 1, title: "Use the Money helper", description: "d", type: "convention", tier: 1, target: "rule", targets: ["rule", "check", "skill"], paths: ["src/money/**"], proof: { tasks: 12, days: 41 }, needs: { required: 1, have: 0, you: false } };
const TIDY = { period: 30, lessons: [{ lessonId: "les_old1", version: 1, title: "Old A", type: "fact", tasks: 1, days: 20 }, { lessonId: "les_old2", version: 1, title: "Old B", type: "fact", tasks: 0, days: 25 }] };
const DRAFT = { id: "chk_0123456789abcdef", lessonId: "les_old1", title: "Check semicolons", request: "Add a check.", paths: ["scripts/**"], createdAt: NOW };
interface World { approved?: LessonItem[]; proposed?: LessonItem[]; retired?: LessonItem[]; skills?: Record<string, unknown>[]; canDecide?: boolean; off?: boolean; graduation?: Record<string, unknown>; mode?: Record<string, unknown>; repeats?: unknown; extra?: (path: string) => ApiResponse | undefined }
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
  if (path === ROOT + "/lessons/graduation") return ok({ project: "payments", canDecide, drafts: [], rules: [], ...options.graduation });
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
  expect((await noticed.findByTestId("lesson-repeats")).textContent).toBe("12 corrections this month · 2 repeated");
  expect(noticed.getByText("Corrections this month. Repeats become proposals.")).toBeTruthy();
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
 it("keeps the retired lessons and the sources as quiet links that read only when opened, and leaves the weekly summary to Settings", async () => {
  const f = mount(HOW, world({ retired: [lesson("les_r", { status: "retired", title: "Old habit", rejectedReason: "outdated" })], extra: path => path === ROOT + "/lessons/weekly-summary" ? ok({ project: "payments", on: true, source: "chosen", canChange: false }) : undefined }));
  const view = await band();
  await view.findByText("Retired and dropped lessons");
  expect(f.request.mock.calls.some(([request]) => String(request.path).includes("list=retired"))).toBe(false);
  fireEvent.click(view.getByRole("button", { name: "Retired and dropped lessons" }));
  expect(await view.findByText("Retired: out of date")).toBeTruthy();
  expect(view.queryByText("Weekly summary in chat")).toBeNull();
 });
});

describe("the redesigned band", () => {
 it("is one framed card with ONE learning control, no old decision panel, and no loose block above the columns", async () => {
  mount(HOW, world({ approved: [lesson("les_a")], graduation: { card: CARD, tidy: TIDY, drafts: [DRAFT] } }));
  const view = await band();
  await view.findByRole("group", { name: "Learning" });
  expect(view.getAllByRole("radio")).toHaveLength(3);
  expect(view.queryByRole("heading", { name: "Lessons waiting for a decision" })).toBeNull();
  expect(view.queryByRole("heading", { name: "Make this permanent?" })).toBeNull();
  expect(view.queryByRole("heading", { name: "Draft tasks" })).toBeNull();
  expect(screen.getByTestId("learned").querySelector(".hww-lhead")).not.toBeNull();
 });
 it("shows a banner only when something waits, and each part points at its column", async () => {
  mount(HOW, world({ approved: [lesson("les_a")], proposed: [lesson("les_p", { status: "candidate" })], graduation: { card: CARD } }));
  const banner = await screen.findByTestId("needs-you");
  expect(within(banner).getByRole("button", { name: "1 proposed lesson" })).toBeTruthy();
  expect(within(banner).getByRole("button", { name: "1 lesson can be made permanent" })).toBeTruthy();
 });
 it("draws no banner when nothing waits, and none for a person who cannot decide", async () => {
  const quiet = mount(HOW, world({ approved: [lesson("les_a")], extra: path => path === ROOT + "/lessons/weekly" ? ok({ project: "payments", weekly: { needLook: [], picks: [] } }) : undefined }));
  await (await band()).findByRole("group", { name: "Learning" });
  expect(screen.queryByTestId("needs-you")).toBeNull();
  quiet.unmount();
  mount(HOW, world({ canDecide: false, proposed: [lesson("les_p", { status: "candidate" })], graduation: { canDecide: false } }));
  await (await band()).findByRole("group", { name: "Proposed" });
  expect(screen.queryByTestId("needs-you")).toBeNull();
 });
 it("puts Make permanent? on the lesson's own card in In use, and opens the same choices there", async () => {
  mount(HOW, world({ approved: [lesson("les_a", { title: "Use the Money helper" }), lesson("les_b", { title: "Other" })], graduation: { card: CARD } }));
  const inUse = column(await band(), "In use");
  const card = (await inUse.findByRole("heading", { name: "Use the Money helper" })).closest("article")!;
  fireEvent.click(within(card).getByRole("button", { name: "Make permanent" }));
  const choices = await within(card).findByTestId("permanent-card");
  expect(within(choices).getByRole("button", { name: "Make it a rule" })).toBeTruthy();
  expect(inUse.getAllByRole("button", { name: "Make permanent" })).toHaveLength(1);
 });
 it("puts '2 used least: review' in the In use header and opens the same checklist in place", async () => {
  mount(HOW, world({ approved: [lesson("les_a")], graduation: { tidy: TIDY } }));
  const inUse = column(await band(), "In use");
  fireEvent.click(await inUse.findByRole("button", { name: /2 least used: retire\? Review/u }));
  const checklist = await inUse.findByTestId("tidy-card");
  expect(within(checklist).getAllByRole("checkbox")).toHaveLength(2);
 });
 it("keeps the draft tasks as one quiet link under Proposed", async () => {
  mount(HOW, world({ graduation: { drafts: [DRAFT] } }));
  const proposed = column(await band(), "Proposed");
  fireEvent.click(await proposed.findByText("Draft tasks Rovara wrote (1)"));
  expect(await proposed.findByRole("button", { name: `Copy the request: ${DRAFT.title}` })).toBeTruthy();
 });
 it("shows at most three cards in a column, with Show all N", async () => {
  mount(HOW, world({ approved: [1, 2, 3, 4, 5].map(n => lesson("les_" + String(n), { title: "Lesson number " + String(n) })) }));
  const inUse = column(await band(), "In use");
  await inUse.findByRole("heading", { name: "Lesson number 1" });
  expect(inUse.getAllByRole("article")).toHaveLength(3);
  fireEvent.click(inUse.getByRole("button", { name: "Show all 5" }));
  expect(inUse.getAllByRole("article")).toHaveLength(5);
 });
 it("is a compact card: a title, the rule, one row of chips, one line of facts, one amber line, actions, and the rest under Details", async () => {
  mount(HOW, world({ proposed: [lesson("les_p", { status: "candidate", title: "Pin the client", description: "Pin it.", body: "The long version of the lesson.", contradicts: "les_x", supportTasks: 2 })] }));
  const card = (await column(await band(), "Proposed").findByRole("heading", { name: "Pin the client" })).closest("article")!;
  const view = within(card);
  expect(card.querySelectorAll(".hww-tags")).toHaveLength(1);
  expect(card.querySelectorAll(".hww-meta")).toHaveLength(1);
  expect(card.querySelector(".hww-meta")!.textContent).toContain("Learned from 2 tasks");
  expect(card.querySelector(".hww-warn")!.textContent).toBe("Contradicts another lesson.");
  expect(view.getByRole("button", { name: "Keep: Pin the client" }).className).toContain("primary");
  expect(view.getByRole("button", { name: "Drop: Pin the client" }).className).not.toContain("primary");
  const details = card.querySelector(".hww-details")!;
  expect(view.getByRole("button", { name: "Details" }).getAttribute("aria-expanded")).toBe("false");
  expect((details as HTMLElement).hidden).toBe(true);
  expect(details.textContent).toContain("The long version of the lesson.");
  expect(details.textContent).toContain("Contradicts another lesson. Keep only the one that is right.");
  expect(card.textContent?.split("Keep only the one that is right.").length).toBe(2);
 });
 it("polish: one header pattern, one action row with Details on the left, full rule under Details, and no stretched or shaded column", async () => {
  const LONG = "Wrap every webhook call in the retry helper so a slow partner never leaves a payment half done, and log the request id each time it runs.";
  mount(HOW, world({ approved: [lesson("les_a", { title: "Use the Money helper", description: LONG }), lesson("les_b", { title: "Other" })], proposed: [lesson("les_p", { status: "candidate", title: "Pin the client version" }), lesson("les_q", { status: "candidate", title: "Name the queue" })], graduation: { card: CARD }, skills: [skillRow("add-queue", { approvals: 1 }), skillRow("add-job", { activeVersion: 1, approvals: 2 })] }));
  const view = await band();
  await within(column(view, "Proposed").getByRole("heading", { level: 3 })).findByText("2 need you");
  const heads = view.getAllByRole("heading", { level: 3 }).slice(0, 4).map(heading => heading.textContent);
  expect(heads).toEqual(["Noticed", expect.stringMatching(/^Proposed2/u), expect.stringMatching(/^In use2/u), expect.stringMatching(/^Skills2/u)]);
  expect(heads[1]).toMatch(/2 need you$/u);
  expect(heads[2]).not.toMatch(/need you/u);
  expect(screen.getByTestId("learned").querySelector(".hww-col-soft")).toBeNull();
  const card = (await column(view, "In use").findByRole("heading", { name: "Use the Money helper" })).closest("article")!;
  const row = card.querySelector(".hww-foot-row")!;
  expect(card.querySelectorAll(".hww-foot-row")).toHaveLength(1);
  expect(within(row as HTMLElement).getByRole("button", { name: "Make permanent" }).className).toContain("secondary");
  expect(within(row as HTMLElement).getByRole("button", { name: "Retire: Use the Money helper" }).className).toContain("quiet");
  expect(row.firstElementChild?.textContent).toBe("Details");
  expect(card.querySelector(".hww-details")!.textContent).toContain(LONG);
  expect(card.querySelector(".hww-details")!.hasAttribute("hidden")).toBe(true);
  fireEvent.click(within(row as HTMLElement).getByRole("button", { name: "Details" }));
  expect(card.querySelector(".hww-details")!.hasAttribute("hidden")).toBe(false);
  expect(column(view, "Proposed").getByText(/^Decide them all at once from/u).className).toBe("hww-quiet");
  const skill = within(await screen.findByRole("article", { name: "add-queue" }));
  expect(skill.getByRole("link", { name: /add-queue/u }).closest("p")!.className).toContain("hww-act-start");
 });
 it("shows each lesson once in the band", async () => {
  mount(HOW, world({ approved: [lesson("les_a", { title: "Use the Money helper" })], graduation: { card: CARD, tidy: { period: 30, lessons: [{ lessonId: "les_a", version: 1, title: "Use the Money helper", type: "fact", tasks: 1, days: 3 }] } }, skills: [] }));
  const view = await band();
  await view.findByRole("heading", { name: "Use the Money helper" });
  expect(view.getAllByText("Use the Money helper")).toHaveLength(1);
 });
 it("leaves the weekly summary to Settings and puts Retired, Sources and lesson health in a quiet footer", async () => {
  mount(HOW, world({}));
  const view = await band();
  const foot = view.getByRole("contentinfo");
  expect(within(foot).getByRole("button", { name: "Retired and dropped lessons" })).toBeTruthy();
  expect(await within(foot).findByRole("button", { name: /^Where Rovara learns from/u })).toBeTruthy();
  expect(view.queryByText("Weekly summary in chat")).toBeNull();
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
