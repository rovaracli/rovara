// @vitest-environment jsdom
// How we work, the rules kept in Rovara: only they can be edited, by a project admin or a company owner or admin, from the one Edit rules button, and nothing is ever written to the repository.
// (Where each rule comes from is drawn by the page's Rules card: tests/web/mocks-1211-howwework.test.ts.)
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HowWeWorkViewReaderSchema } from "@agentx/contracts/web";
import { howWeWorkView } from "../../support/how-we-work-view.js";
import type { ApiRequest, ApiResponse } from "../../../../packages/ui/src/host.js";
import { mount } from "./mount.js";
import { bodies, responder, ROOT } from "./fixtures.js";

const BUILD = "/app/projects/payments/how-we-work";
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

describe("who may change which rules", () => {
 it("a viewer reads every rule and has no way to change one", async () => {
  const s = serving(view());
  mount(BUILD, s.answer, undefined, { canEdit: false });
  await screen.findByRole("heading", { name: "1. Rules" });
  expect(await screen.findByText("Keep changes small.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Edit rules" })).toBeNull();
  expect(s.writes).toEqual([]);
 });
 it("a project admin gets one Edit rules button, for the rules kept in Rovara, and the rules from the repo say who can change them", async () => {
  mount(BUILD, serving(view()).answer, undefined, { canEdit: true });
  expect(await screen.findByRole("button", { name: "Edit rules" })).toBeTruthy();
  expect(screen.getByText("Anyone, in the repo")).toBeTruthy();
 });
 it("offers nothing to write to the repository, to anyone", async () => {
  mount(BUILD, serving(view()).answer, undefined, { canEdit: true });
  await screen.findByRole("button", { name: "Edit rules" });
  const names = [...screen.getAllByRole("button"), ...screen.getAllByRole("link")].map(control => control.textContent ?? "");
  expect(names.filter(name => /(write|save|commit|push|open a pull request).*(repo|file|branch)|(repo|file).*(write|save|commit|push)|\.rovara|playbook/iu.test(name))).toEqual([]);
 });
 it("offers no editor where this install does not keep rules in Rovara", async () => {
  mount(BUILD, serving(view(), { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "x" } } }).answer, undefined, { canEdit: true });
  await screen.findByRole("heading", { name: "1. Rules" });
  await waitFor(() => { expect(screen.queryByRole("button", { name: "Edit rules" })).toBeNull(); });
 });
});

describe("editing the rules kept in Rovara", () => {
 async function openEditor(s = serving(view())) {
  const m = mount(BUILD, s.answer, undefined, { canEdit: true });
  fireEvent.click(await screen.findByRole("button", { name: "Edit rules" }));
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
