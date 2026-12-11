// @vitest-environment jsdom
// How we work: History, the one section of the page that kept its tests when the learning band moved to the Lessons page (mocks 12-11).
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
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
 it("opens by itself from its address", async () => {
  mount(HOW + "#history", world());
  const section = (await screen.findByRole("heading", { level: 2, name: "History" })).closest("section")!;
  expect(await within(section).findByRole("button", { name: "Hide history" })).toBeTruthy();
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
