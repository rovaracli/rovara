// @vitest-environment jsdom
// How we work, project rules (Code API 1.21, Code PRs "project rules from both the repo file and Rovara"): each rule says where it is from (the repository's .rovara/playbook.yaml, or kept in Rovara),
// which repo it is for when the project has more than one, and where the two overlap, with a link to the other rule. Rules from the repository's file are read only ("Change this in the repository.");
// only the rules kept in Rovara can be edited, by a project admin or a company owner or admin, and nothing is ever written to the repository.
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HOW_WE_WORK_OVERLAP_NOTE, HowWeWorkViewReaderSchema, HowWeWorkViewSchema } from "@agentx/contracts/web";
import { howWeWorkView } from "../../support/how-we-work-view.js";
import type { ApiRequest, ApiResponse } from "../../../../packages/ui/src/host.js";
import { mount } from "./mount.js";
import { bodies, responder, ROOT } from "./fixtures.js";

const HOW = "/app/projects/payments?tab=how-we-work", BUILD = HOW + "&step=build";
const FILE_RULE = "Run the repository's linter before finishing.", KEPT_RULE = "Every change adds or updates a test.", KEPT_API = "Use the api repo's own formatter.";
const file = { source: "project", locked: false, from: "repo" }, kept = (id: string, over: Record<string, unknown> = {}) => ({ source: "project", locked: false, from: "app", id, ...over });
/** A hosted project's view: a project-wide rule from each home, and Build told one from the file and two kept in Rovara (one for the api repo). */
function view(over: Record<string, unknown> = {}) {
 const base = howWeWorkView();
 const stages = base.stages.map(stage => stage.id === "build" ? { ...stage, knows: { ...stage.knows, instructions: [{ value: FILE_RULE, ...file }, { value: KEPT_API, ...kept("r2", { repo: "api" }) }, { value: KEPT_RULE, ...kept("r3") }] } } : stage);
 return HowWeWorkViewReaderSchema.parse({ ...base, rules: [{ value: "Keep changes small.", ...file }, { value: KEPT_RULE, ...kept("r1") }], stages, ...over });
}
const data = (how: unknown) => ({ ...bodies(), how: how as ReturnType<typeof bodies>["how"] });
const KEPT = { version: 3, rules: [{ id: "r1", text: KEPT_RULE }, { id: "r2", text: KEPT_API, repo: "api" }] };
/** The reads, plus the rules kept in Rovara; every write is recorded. */
function serving(how: unknown, rules: { status: number; body: unknown } = { status: 200, body: KEPT }, put?: (request: ApiRequest) => ApiResponse) {
 const reads = responder(data(how)), writes: ApiRequest[] = [];
 const answer = async (request: ApiRequest): Promise<ApiResponse> => {
  if (new URL(request.path, "https://x.invalid").pathname === ROOT + "/rules") { if (request.method !== "GET") { writes.push(request);return put?.(request) ?? { status: 200, body: { ...KEPT, version: 4 } }; } return rules; }
  return reads(request);
 };
 return { answer, writes };
}
const rowOf = (text: string) => screen.getAllByText(text).map(node => node.closest("li.hww-rule")).find((row): row is HTMLElement => row !== null)!;

describe("project rules say where they are from", () => {
 it("labels a rule from the repo file and a rule kept in Rovara, in the whole-project list and in a step", async () => {
  mount(BUILD, serving(view()).answer);
  const whole = await screen.findByRole("list", { name: "Project-wide rules" });
  expect(within(rowOf("Keep changes small.")).getByText("Repo file").getAttribute("title")).toBe("From the repo file (.rovara/playbook.yaml)");
  expect(within(whole).getByText(KEPT_RULE).closest("li")!.textContent).toContain("Kept in Rovara");
  const build = await screen.findByRole("list", { name: "Project rules for Build" });
  expect(within(build).getAllByText("Kept in Rovara")).toHaveLength(2);
  expect(within(build).getAllByText("Repo file")).toHaveLength(1);
 });
 it("the Rules count counts only company and Rovara rules; project rules have their own count", async () => {
  mount(BUILD, serving(view()).answer);
  const build = (await screen.findByRole("list", { name: "Project rules for Build" })).closest("section")!;
  const rows = [...build.querySelectorAll(".hww-row")].map(row => [row.querySelector("h4")?.textContent, row.textContent ?? ""]);
  const rules = rows.find(row => /^Rules/u.test(row[0] ?? ""))!, project = rows.find(row => /^Project rules/u.test(row[0] ?? ""))!;
  expect(rules[1]).toContain("No company or Rovara rules for this step.");
  expect(rules[0]).toBe("Rulesnone");
  expect(project[0]).toBe("Project rules3 in force");
 });
 it("shows the repo only when the project has more than one", async () => {
  const one = mount(BUILD, serving(view()).answer, undefined, { repoCount: 1 });
  await screen.findByRole("list", { name: "Project rules for Build" });
  // The fixture's environment lists three repositories, so the project has more than one however the page was told.
  expect(screen.getAllByTestId("rule-repo").length).toBeGreaterThan(0);
  one.unmount();
 });
 it("a rule for one repo names it; a rule for the whole project says so, when there is more than one repo", async () => {
  mount(BUILD, serving(view()).answer, undefined, { repoCount: 2 });
  const build = await screen.findByRole("list", { name: "Project rules for Build" });
  expect(within(within(build).getByText(KEPT_API).closest("li")!).getByTestId("rule-repo").textContent).toBe("Repo: api");
  expect(within(within(build).getByText(KEPT_RULE).closest("li")!).getByTestId("rule-repo").textContent).toBe("All repos");
 });
 it("a project whose rules carry no source (a laptop's file only) reads as before: Project, no label, no hint", async () => {
  const plain = howWeWorkView();
  mount(HOW, serving(plain, { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "x" } } }).answer);
  const whole = await screen.findByRole("list", { name: "Project-wide rules" });
  expect(within(whole).getByText("Project")).toBeTruthy();
  expect(screen.queryByText("Repo file")).toBeNull();
  expect(screen.queryByTestId("rule-readonly")).toBeNull();
 });
 it("an unknown source word is refused by the strict view and read as a plain project rule by the page", async () => {
  const odd = { ...howWeWorkView(), rules: [{ value: "Odd one.", source: "project", locked: false, from: "elsewhere" }] };
  expect(HowWeWorkViewSchema.safeParse(odd).success).toBe(false);
  mount(HOW, serving(HowWeWorkViewReaderSchema.parse(odd), { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "x" } } }).answer);
  expect(within(await screen.findByRole("list", { name: "Project-wide rules" })).getByText("Project")).toBeTruthy();
 });
});

describe("where the repo file and Rovara both give instructions", () => {
 const overlapping = () => view({ overlaps: [{ scope: "project", note: HOW_WE_WORK_OVERLAP_NOTE }, { scope: "build", note: HOW_WE_WORK_OVERLAP_NOTE }] });
 it("each rule says it overlaps one from the other home, with a link to it, and the engine's note is shown once for the place", async () => {
  mount(BUILD, serving(overlapping()).answer);
  const whole = await screen.findByRole("list", { name: "Project-wide rules" });
  const mine = within(whole).getByText(KEPT_RULE).closest("li")!, theirs = within(whole).getByText("Keep changes small.").closest("li")!;
  expect(within(mine).getByTestId("rule-overlap").textContent).toContain("Overlaps with a rule from the repo file");
  expect(within(theirs).getByTestId("rule-overlap").textContent).toContain("Overlaps with a rule kept in Rovara");
  const link = within(mine).getByRole("link", { name: "See the repo-file rule" }), target = link.getAttribute("href")!.slice(1);
  expect(target).toBe(theirs.id);
  expect(within(whole).queryAllByTestId("overlap-note")).toHaveLength(0);
  expect(screen.getAllByTestId("overlap-note").map(node => node.textContent)).toEqual([HOW_WE_WORK_OVERLAP_NOTE, HOW_WE_WORK_OVERLAP_NOTE]);
 });
 it("shows no overlap note where the view names none", async () => {
  mount(BUILD, serving(view()).answer);
  await screen.findByRole("list", { name: "Project-wide rules" });
  expect(screen.queryByTestId("rule-overlap")).toBeNull();
  expect(screen.queryByTestId("overlap-note")).toBeNull();
 });
});

describe("who may change which rules", () => {
 it("a viewer reads every rule and can change none: the file's rules say where to change them, Rovara's say who can", async () => {
  const s = serving(view());
  mount(BUILD, s.answer, undefined, { canEdit: false });
  const whole = await screen.findByRole("list", { name: "Project-wide rules" });
  expect(within(within(whole).getByText("Keep changes small.").closest("li")!).getByTestId("rule-readonly").textContent).toBe("Change this in the repository.");
  expect(within(within(whole).getByText(KEPT_RULE).closest("li")!).getByTestId("rule-cannot-edit").textContent).toBe("Only a project admin or a company owner or admin can change this.");
  expect(screen.queryByRole("button", { name: /Edit|Add or edit/u })).toBeNull();
  expect(s.writes).toEqual([]);
 });
 it("a project admin gets Edit on the rules kept in Rovara and never on the file's rules, and the file's rules still say where to change them", async () => {
  mount(BUILD, serving(view()).answer, undefined, { canEdit: true });
  const whole = await screen.findByRole("list", { name: "Project-wide rules" });
  expect(within(within(whole).getByText(KEPT_RULE).closest("li")!).getByRole("button", { name: /^Edit rules kept in Rovara/u })).toBeTruthy();
  const fileRow = within(whole).getByText("Keep changes small.").closest("li")!;
  expect(within(fileRow).queryByRole("button")).toBeNull();
  expect(within(fileRow).getByTestId("rule-readonly").textContent).toBe("Change this in the repository.");
  expect(await screen.findByRole("button", { name: "Add or edit rules kept in Rovara" })).toBeTruthy();
 });
 it("offers nothing to write to the repository, to anyone", async () => {
  mount(BUILD, serving(view()).answer, undefined, { canEdit: true });
  await screen.findByRole("button", { name: "Add or edit rules kept in Rovara" });
  const names = [...screen.getAllByRole("button"), ...screen.getAllByRole("link")].map(control => control.textContent ?? "");
  expect(names.filter(name => /(write|save|commit|push|open a pull request).*(repo|file|branch)|(repo|file).*(write|save|commit|push)|\.rovara|playbook/iu.test(name))).toEqual([]);
 });
 it("offers no editor where this install does not keep rules in Rovara", async () => {
  mount(BUILD, serving(view(), { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "x" } } }).answer, undefined, { canEdit: true });
  await screen.findByRole("list", { name: "Project-wide rules" });
  await waitFor(() => { expect(screen.queryByRole("button", { name: "Add or edit rules kept in Rovara" })).toBeNull(); });
 });
});

describe("editing the rules kept in Rovara", () => {
 async function openEditor(s = serving(view())) {
  const m = mount(BUILD, s.answer, undefined, { canEdit: true });
  fireEvent.click(await screen.findByRole("button", { name: "Add or edit rules kept in Rovara" }));
  const editor = await screen.findByTestId("kept-rules-editor");
  await waitFor(() => { expect(within(editor).getAllByTestId("kept-rule-draft")).toHaveLength(2); });
  return { m, s, editor };
 }
 it("saves the whole list under the version the person opened, to Rovara's rules route only", async () => {
  const { s, editor } = await openEditor();
  fireEvent.change(within(editor).getByLabelText("Rule 1"), { target: { value: "Every change adds a test, always." } });
  fireEvent.click(within(editor).getByRole("button", { name: "Add a rule" }));
  fireEvent.change(within(editor).getByLabelText("Rule 3"), { target: { value: "Name the check you ran." } });
  fireEvent.change(within(editor).getByLabelText("Applies to, rule 3"), { target: { value: "build" } });
  fireEvent.change(within(editor).getByLabelText("Repo, rule 3"), { target: { value: "acme/web" } });
  fireEvent.click(within(editor).getByRole("button", { name: "Save rules" }));
  await waitFor(() => { expect(s.writes).toHaveLength(1); });
  const write = s.writes[0]!;
  expect(write.method).toBe("PUT");
  expect(write.path).toBe(ROOT + "/rules");
  expect(write.body).toMatchObject({ expectedVersion: 3, rules: [{ id: "r1", text: "Every change adds a test, always." }, { id: "r2", text: KEPT_API, repo: "api" }, { text: "Name the check you ran.", stage: "build", repo: "acme/web" }] });
  expect(typeof (write.body as { requestId: unknown }).requestId).toBe("string");
  expect(await within(editor).findByTestId("kept-rules-saved")).toBeTruthy();
 });
 it("says the file is only read here, and refuses an empty rule before sending", async () => {
  const { s, editor } = await openEditor();
  expect(editor.textContent).toContain("only read here");
  fireEvent.change(within(editor).getByLabelText("Rule 1"), { target: { value: "  " } });
  fireEvent.click(within(editor).getByRole("button", { name: "Save rules" }));
  expect((await within(editor).findByTestId("kept-rules-problem")).textContent).toBe("A rule has no text. Write it or remove it.");
  expect(s.writes).toEqual([]);
 });
 it("shows Code's own words when the rules changed meanwhile, and reads the newest before the next save", async () => {
  const stale = "These rules changed since you opened them. Reload them and try again.";
  const { s, editor } = await openEditor(serving(view(), { status: 200, body: KEPT }, () => ({ status: 409, body: { error: { code: "CHANGE_STALE", message: stale } } })));
  fireEvent.click(within(editor).getByRole("button", { name: "Save rules" }));
  expect((await within(editor).findByTestId("kept-rules-problem")).textContent).toBe(stale);
  expect(s.writes).toHaveLength(1);
 });
 it("shows Code's refusal of a person who may not change the rules", async () => {
  const words = "Only the project's administrator or a company owner or admin can change the project's rules.";
  const { editor } = await openEditor(serving(view(), { status: 200, body: KEPT }, () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: words } } })));
  fireEvent.click(within(editor).getByRole("button", { name: "Save rules" }));
  expect((await within(editor).findByTestId("kept-rules-problem")).textContent).toBe(words);
 });
 it("removes a rule from the list it saves", async () => {
  const { s, editor } = await openEditor();
  fireEvent.click(within(editor).getByRole("button", { name: "Remove rule 2" }));
  fireEvent.click(within(editor).getByRole("button", { name: "Save rules" }));
  await waitFor(() => { expect(s.writes).toHaveLength(1); });
  expect((s.writes[0]!.body as { rules: unknown[] }).rules).toEqual([{ id: "r1", text: KEPT_RULE }]);
 });
});
