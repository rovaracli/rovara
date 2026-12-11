// @vitest-environment jsdom
// Mocks 12-11 frame 06: How we work is one connected page of four parts (Rules, Checks, Lessons, Skills), built from what Code sends today.
// The fields Code has not shipped yet are read through one adapter; a part with no field is not drawn, and no value is made up.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { howWeWorkView } from "./support/how-we-work-view.js";
import { mount } from "./read-only/rules-lessons-read/mount.js";
import { bodies, responder, ROOT } from "./read-only/rules-lessons-read/fixtures.js";
import { CODE_FIELDS, checkWhen, defaultsNotUsed, firstLine, languagesFound, playbookRepo, ruleGroups, ruleTotal, skillUse, skillUseWords } from "../../packages/ui/src/screens/rules-lessons-read/how-we-work-v2.js";
import { checkGroups, checkTotal } from "../../packages/ui/src/screens/rules-lessons-read/pipeline-model.js";

afterEach(() => { cleanup(); });
const PAGE = "/app/projects/payments/how-we-work";
const rule = (value: string, source: "project" | "company" | "rovara", extra: Record<string, unknown> = {}) => ({ value, source, locked: source !== "project", ...(source === "company" ? { lockedBy: "company" } : {}), ...extra });
/** The view Code sends: the strict fixture, with rules and loose new fields added after it (the reader keeps unknown keys). */
const viewWith = (patch: Record<string, unknown>) => ({ ...howWeWorkView(), ...patch }) as never;

describe("the adapter for fields Code has not shipped", () => {
 it("reads each provisional field from one place and returns nothing when it is missing or the wrong shape", () => {
  expect(languagesFound({ [CODE_FIELDS.languages]: ["Python 3.12", " pytest ", 4, ""] })).toEqual(["Python 3.12", "pytest"]);
  expect(languagesFound({})).toEqual([]);
  expect(languagesFound(undefined)).toEqual([]);
  expect(defaultsNotUsed({ [CODE_FIELDS.defaultsUnused]: ["Go"] })).toEqual(["Go"]);
  expect(playbookRepo({ [CODE_FIELDS.playbookRepo]: "acme/playbook" })).toBe("acme/playbook");
  expect(playbookRepo({ [CODE_FIELDS.playbookRepo]: 7 })).toBeUndefined();
  expect(checkWhen({ [CODE_FIELDS.checkWhen]: "every task" })).toBe("every task");
  expect(checkWhen({})).toBeUndefined();
 });
 it("words how a skill is used only when Code says, and never invents a count", () => {
  expect(skillUse({})).toBeUndefined();
  expect(skillUseWords(undefined)).toBeUndefined();
  expect(skillUseWords(skillUse({ [CODE_FIELDS.skillUsedBy]: { rules: 1, tasks: 6 } }))).toBe("used by 1 rule · 6 tasks");
  expect(skillUseWords(skillUse({ [CODE_FIELDS.skillUsedBy]: { checks: 2, tasks: 0 } }))).toBe("used by 2 checks");
  expect(skillUseWords(skillUse({ [CODE_FIELDS.skillUsedBy]: { rules: 0, checks: 0, tasks: 0 } }))).toBe("not used yet");
 });
 it("shortens a rule to its first sentence", () => {
  expect(firstLine("Keep changes small. Explain why in the pull request.")).toBe("Keep changes small.");
  expect(firstLine("a".repeat(200)).length).toBe(96);
 });
});

describe("rules by where they come from", () => {
 it("groups every rule once by its origin: the repo, the company, Rovara's defaults, kept in Rovara, made from a lesson", () => {
  const how = viewWith({ rules: [rule("Keep changes small.", "project"), rule("Always sign commits.", "company"), rule("Rovara plan guidance.", "rovara"), rule("Add tests for new code.", "project", { from: "app" }), rule("Log request ids.", "project", { [CODE_FIELDS.ruleLesson]: { title: "Log request ids", day: "Nov 18" } })] });
  const groups = ruleGroups(how);
  expect(groups.map(group => group.origin)).toEqual(["repo", "company", "defaults", "app", "lesson"]);
  expect(groups.map(group => group.who)).toEqual(["Anyone, in the repo", "Company admins", "Maintainers, here", "Maintainers, here", "Maintainers, here"]);
  expect(groups.find(group => group.origin === "lesson")?.madeFrom).toBe("Log request ids, Nov 18");
  // The same rule carried by two steps counts once.
  expect(groups.find(group => group.origin === "repo")?.rules.filter(one => one.text === "Keep changes small.")).toHaveLength(1);
  expect(ruleTotal(groups)).toBe(groups.reduce((sum, group) => sum + group.rules.length, 0));
 });
 it("names the playbook repo and the language only when Code sends them", () => {
  const plain = ruleGroups(viewWith({ rules: [rule("Always sign commits.", "company"), rule("Rovara plan guidance.", "rovara")] }));
  expect(plain.find(group => group.origin === "company")?.where).toBeUndefined();
  expect(plain.find(group => group.origin === "defaults")?.title).toBe("Rovara defaults");
  const sent = ruleGroups(viewWith({ rules: [rule("Always sign commits.", "company"), rule("Rovara plan guidance.", "rovara")], [CODE_FIELDS.playbookRepo]: "acme/playbook", [CODE_FIELDS.languages]: ["Python 3.12", "pytest"] }));
  expect(sent.find(group => group.origin === "company")?.where).toBe("Playbook repo: acme/playbook");
  expect(sent.find(group => group.origin === "defaults")?.title).toBe("Rovara defaults for Python");
 });
});

describe("checks by repo", () => {
 it("lists each check once under the repo it runs in, and counts only saved checks", () => {
  const data = bodies();
  const groups = checkGroups(data.environment) ?? [];
  expect(groups.map(group => group.repo)).toEqual(["acme/api", "acme/web", "acme/tools"]);
  expect(groups.find(group => group.repo === "acme/tools")?.state).toBe("not_set_up");
  expect(checkTotal(groups)).toBeGreaterThan(0);
 });
});

describe("the page", () => {
 it("shows the four numbered parts with counts read from the reads, and one card for each", async () => {
  mount(PAGE, responder(), undefined, { canEdit: false, repoCount: 3 });
  expect(await screen.findByRole("heading", { level: 1, name: "How we work" })).toBeTruthy();
  const strip = await screen.findByRole("navigation", { name: "The four parts" });
  for (const part of ["1. Rules", "2. Checks", "3. Lessons", "4. Skills"]) expect(within(strip).getByText(part)).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "1. Rules" })).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "2. Checks" })).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "3. Lessons" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Open lessons" }).getAttribute("href")).toBe("/app/projects/payments/how-we-work/lessons");
 });
 it("draws the rules table with who can change each group, and leaves out the Rovara found line when Code sends no languages", async () => {
  mount(PAGE, responder(), undefined, { canEdit: false });
  const table = await screen.findByRole("table");
  expect(within(table).getByText("Your repo")).toBeTruthy();
  expect(within(table).getByText("Anyone, in the repo")).toBeTruthy();
  expect(screen.queryByTestId("rules-found")).toBeNull();
  expect(screen.queryByTestId("defaults-unused")).toBeNull();
 });
 it("draws the Rovara found line and the unused defaults only when Code sends them", async () => {
  const data = bodies();
  data.how = { ...data.how, [CODE_FIELDS.languages]: ["Python 3.12", "pytest"], [CODE_FIELDS.defaultsUnused]: ["Go"] };
  mount(PAGE, responder(data), undefined, { canEdit: false, repoCount: 2 });
  expect((await screen.findByTestId("rules-found")).textContent).toBe("Rovara found: Python 3.12, pytest · 3 repos");
  expect(screen.getByTestId("defaults-unused").textContent).toContain("Rovara's Go defaults are not used here");
 });
 it("groups the checks by repo, with a calm line for a repo that is not set up", async () => {
  mount(PAGE, responder(), undefined, { canEdit: false });
  const first = await screen.findByRole("heading", { name: "acme/api" });
  expect(first).toBeTruthy();
  expect(screen.getByRole("heading", { name: "acme/tools" })).toBeTruthy();
  expect(screen.getAllByText("Unit tests (pytest)").length).toBeGreaterThan(0);
  expect(screen.getByText(/Not set up yet\./u)).toBeTruthy();
 });
 it("makes no write on mount and offers no editing to a person who may not edit", async () => {
  mount(PAGE, responder(), undefined, { canEdit: false });
  await screen.findByRole("heading", { name: "1. Rules" });
  expect(screen.queryByRole("button", { name: "Edit rules" })).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
 });
 it("links the Lessons card to the waiting lessons when some wait", async () => {
  const answer = responder();
  const withLessons = async (request: Parameters<typeof answer>[0]) => {
   const url = new URL(request.path, "https://fixture.invalid");
   if (url.pathname === ROOT + "/lessons/mode") return { status: 200, body: { project: "payments", mode: "suggest", effective: "suggest", lockedByCompany: false, canChange: true } };
   if (url.pathname === ROOT + "/lessons" && url.searchParams.get("list") === "proposed") return { status: 200, body: { project: "payments", list: "proposed", canDecide: true, lessons: [{ ...bodies().page.lessons[0]!, id: "les_wait0001", status: "proposed" }] } };
   return answer(request);
  };
  mount(PAGE, withLessons, undefined, { canEdit: false });
  const review = await screen.findByRole("link", { name: "Review them" });
  expect(review.getAttribute("href")).toBe("/app/projects/payments/how-we-work/lessons?tab=waiting");
  expect(await screen.findByText("1 waiting for you")).toBeTruthy();
  expect(screen.getByTestId("learning-state").textContent).toContain("On");
 });

 /** Every provisional field of this page missing: no box, heading or line is drawn for it, and nothing is empty. */
 it("draws no empty box, heading or line when Code sends none of the new fields", async () => {
  const answer = responder();
  const plain = async (request: Parameters<typeof answer>[0]) => new URL(request.path, "https://x.example").pathname === ROOT + "/skills" ? { status: 200, body: { project: "payments", canDecide: true, skills: [{ name: "add-queue-handler", description: "d", currentVersion: 2, activeVersion: 2, approvals: 2, approvedByYou: false, retired: false, bytes: 400 }] } } : answer(request);
  const view = mount(PAGE, plain, undefined, { canEdit: false });
  await screen.findByRole("table");
  await screen.findByText("add-queue-handler");
  const text = view.container.textContent ?? "";
  for (const absent of ["Rovara found", "Playbook repo", "from a lesson", "are not used here", "used by", "not used yet", "Seen "]) expect(text, absent).not.toContain(absent);
  const empty = [...view.container.querySelectorAll("h1,h2,h3,h4,b,small,dt,dd,th,p,li")].filter(node => (node.textContent ?? "").trim() === "" && node.querySelector("a,button,input,svg") === null);
  expect(empty.map(node => node.outerHTML)).toEqual([]);
  for (const row of view.container.querySelectorAll("tr[data-origin]")) expect((row.textContent ?? "").trim().length).toBeGreaterThan(0);
  expect(screen.getByText("In use · version 2")).toBeTruthy();
 });
 it("draws when a check runs and how a skill is used only when Code sends them", async () => {
  const data = bodies();
  const repos = data.environment.repos.map((repo, index) => index !== 0 || repo.current === undefined ? repo : { ...repo, current: { ...repo.current, checks: repo.current.checks.map((check, at) => at === 0 ? { ...check, [CODE_FIELDS.checkWhen]: "when db/ changes" } : check) } });
  data.environment = { ...data.environment, repos };
  const answer = responder(data);
  const withSkills = async (request: Parameters<typeof answer>[0]) => new URL(request.path, "https://x.example").pathname === ROOT + "/skills" ? { status: 200, body: { project: "payments", canDecide: true, skills: [{ name: "add-queue-handler", description: "d", currentVersion: 2, activeVersion: 2, approvals: 2, approvedByYou: false, retired: false, bytes: 400, [CODE_FIELDS.skillUsedBy]: { rules: 1, tasks: 6 } }] } } : answer(request);
  mount(PAGE, withSkills, undefined, { canEdit: false });
  expect(await screen.findByText("when db/ changes")).toBeTruthy();
  expect(await screen.findByText("used by 1 rule · 6 tasks")).toBeTruthy();
 });
 it("shows the rule's file, the playbook repo and the lesson a rule came from only when Code sends them", async () => {
  const how = viewWith({ rules: [rule("Use pytest.", "project", { from: "repo", file: ".rovara/playbook.yaml" }), rule("Sign commits.", "company"), rule("Log request ids.", "project", { from: "app", id: "r1", fromLesson: { title: "Log request ids", day: "Nov 18" } })], [CODE_FIELDS.playbookRepo]: "acme/playbook" });
  const data = bodies();
  data.how = how;
  const view = mount(PAGE, responder(data), undefined, { canEdit: false });
  await screen.findByRole("table");
  const text = view.container.textContent ?? "";
  expect(text).toContain(".rovara/playbook.yaml");
  expect(text).toContain("Playbook repo: acme/playbook");
  expect(text).toContain("from a lesson, Log request ids, Nov 18");
 });
});
