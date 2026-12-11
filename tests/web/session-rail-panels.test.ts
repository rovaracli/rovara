// @vitest-environment jsdom
// The session page's right-hand list, read the way the full task page reads the same task: the plan from the plan document, the checks from the proof index, the
// people from the people list, the files from what Code lists and what the agent edited. Code's session read of a task carries none of those parts, so a panel that waited
// for them said "No plan yet" on a task whose plan was approved. The agent's raw tool arguments stay behind a "Details" toggle.
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { changedFileRows, editedPaths, repoNamesOf, repoRelative, splitJsonTail, toolSummary } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID, sessionFixture, taskFixture } from "./support/session-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const TASK_ID = "11111111-1111-4111-8111-111111111111", PERSON = "22222222-2222-4222-8222-222222222222", OTHER = "33333333-3333-4333-8333-333333333333";
// What Code's session read of a running task carries: no plan document, no changed files, no proof; only the pull request.
const session = () => sessionFixture({ kind: "task", status: "running", step: "Building", where: { kind: "cloud" }, body: { kind: "task", task: taskFixture({ pullRequests: [{ repository: "acme/seller-intel", number: 3, url: "https://github.com/acme/seller-intel/pull/3", state: "open" }] }) } });
const PLAN = { version: 1, approved: true, summary: { headline: "Add the seller intel summary", checks: ["README mentions the summary"] }, requirements: [{ id: "R1", title: "Explain the summary", criteria: [{ id: "R1.1", when: "a seller opens the README", then: "the summary is described", taskIds: ["T1"] }] }], tasks: [{ id: "T1", title: "Edit the README", status: "done", criterionIds: ["R1.1"] }] };
const PROOF = { items: [{ id: "c1", sha256: "a".repeat(64), title: "Unit tests", kind: "test_report", verdict: "pass", criterionIds: ["R1.1"], stale: false }, { id: "c2", sha256: "b".repeat(64), title: "Plan review", kind: "review", verdict: "pass", criterionIds: [] }] };
const PEOPLE = { people: { revision: 2, orphaned: false, canManage: false, canTakeOwnership: false, people: [{ personId: PERSON, name: "Priya", role: "owner", you: true, effectiveRole: "owner" }, { personId: OTHER, name: "Sam", role: "viewer", you: false, effectiveRole: "viewer" }] } };
const OP = { operationId: "op-1", kind: "task", step: "build", status: "RUNNING", createdAt: "2026-11-27T10:00:30.000Z" };
const act = (sequence: number, type: string, payload: unknown) => ({ operationId: "op-1", sequence, type, timestamp: `2026-11-27T10:0${String(sequence)}:30.000Z`, payload });
const EDIT_ARGS = { path: "repo/seller-intel/README.md", edits: [{ oldText: "old words", newText: "new words" }] };
const ACTIVITY = { operations: [OP], active: true, events: [
 act(1, "tool_start", { type: "tool_execution_start", toolCallId: "t1", toolName: "edit", args: EDIT_ARGS }),
 act(2, "tool_end", { type: "tool_execution_end", toolCallId: "t1", toolName: "edit", result: "Edited the file" }),
 act(3, "tool_start", { type: "tool_execution_start", toolCallId: "t2", toolName: "edit", args: { path: "README.md", edits: [{ oldText: "x", newText: "y" }] } }),
 act(4, "tool_end", { type: "tool_execution_end", toolCallId: "t2", toolName: "edit", result: "Edited the file" }),
 act(5, "tool_start", { type: "tool_execution_start", toolCallId: "t3", toolName: "submit_plan_check", args: { points: [{ claim: "readme", ok: true }] } }),
 act(6, "tool_end", { type: "tool_execution_end", toolCallId: "t3", toolName: "submit_plan_check", result: "{\"accepted\":true}" }),
] };

function mount(options: { path?: string; people?: boolean; activity?: boolean; events?: unknown[]; plan?: unknown; evidence?: unknown } = {}) {
 const live = session();
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return options.activity === false ? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } } : { status: 200, body: ACTIVITY };
  if (path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (path.endsWith("/events")) return { status: 200, body: { events: options.events ?? [] } };
  if (path === "/v1/app/decisions") return { status: 404, body: {} };
  if (path === "/v1/app/tasks/" + TASK_ID + "/documents/plan") return { status: 200, body: options.plan ?? PLAN };
  if (path === "/v1/app/tasks/" + TASK_ID + "/evidence") return { status: 200, body: options.evidence ?? PROOF };
  if (path.endsWith("/people")) return options.people === false ? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } } : { status: 200, body: PEOPLE };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: [options.path ?? "/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, close() { ui.unmount();router.dispose();query.clear(); } };
}
async function open(name: string) {
 const row = await screen.findByTestId("stage-row");
 fireEvent.click(within(row).getByRole(name === "People" || name === "Activity" ? "button" : "tab", { name: new RegExp("^" + name) }));
 const rail = await screen.findByRole("complementary", { name: "About this session" });
 return within(rail).findByRole("region", { name });
}

it("Plan shows the plan the task page shows: its version, approval, summary, requirement and items", async () => {
 const f = mount();
 const panel = await open("Plan");
 await waitFor(() => expect(panel.textContent).toContain("Add the seller intel summary"));
 expect(panel.textContent).toContain("Plan v1");
 expect(panel.textContent).toContain("Approved");
 expect(panel.textContent).toContain("Explain the summary");
 expect(panel.textContent).toContain("Edit the README");
 expect(panel.textContent).not.toContain("No plan yet");
 f.close();
});

it("Changes lists each file the agent edited once, repo-relative, with the pull request's diff one press away", async () => {
 const f = mount();
 const panel = await open("Changes");
 await waitFor(() => expect(within(panel).getAllByRole("listitem")).toHaveLength(1));
 expect(within(panel).getByRole("listitem").textContent).toContain("README.md");
 expect(panel.textContent).not.toContain("repo/seller-intel");
 expect(panel.textContent).not.toContain("No changes yet");
 expect(within(panel).getByRole("button", { name: /View diff for acme\/seller-intel #3/u })).toBeTruthy();
 f.close();
});

it("Proof lists the recorded results the task page counts", async () => {
 const f = mount();
 const panel = await open("Proof");
 await waitFor(() => expect(panel.textContent).toContain("Checks that ran: 2"));
 expect(panel.textContent).toContain("Unit tests");
 expect(panel.textContent).toContain("Plan review");
 expect(panel.textContent).not.toContain("No checks");
 f.close();
});

it("People names who owns and who can see the task", async () => {
 const f = mount();
 const panel = await open("People");
 await waitFor(() => expect(within(panel).getAllByRole("listitem")).toHaveLength(2));
 const rows = within(panel).getAllByRole("listitem").map(row => row.textContent);
 expect(rows[0]).toContain("Priya");
 expect(rows[0]).toContain("Owner");
 expect(rows[1]).toContain("Sam");
 expect(rows[1]).toContain("Can view");
 f.close();
});

it("People falls back to the session's owner when Code serves no people list", async () => {
 const f = mount({ people: false });
 const panel = await open("People");
 await waitFor(() => expect(within(panel).getAllByRole("listitem")).toHaveLength(1));
 expect(panel.textContent).toContain("Priya");
 f.close();
});

it("Activity and the main feed say what each tool call did in a line, and keep the raw JSON behind Details", async () => {
 const f = mount();
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(log.textContent).toContain("Reported what the plan check found"));
 expect(log.textContent).toContain("Edited README.md");
 expect(log.textContent).not.toContain("{\"");
 const panel = await open("Activity");
 await waitFor(() => expect(panel.textContent).toContain("Reported what the plan check found"));
 expect(panel.textContent).not.toContain("{\"");
 expect(panel.textContent).not.toContain("Arguments");
 const toggles = within(panel).getAllByRole("button", { name: "Details" });
 fireEvent.click(toggles[0]!);
 await waitFor(() => expect(panel.textContent).toContain("old words"));
 f.close();
});

it("the timeline's own tool line with a JSON tail reads as one plain line", async () => {
 const f = mount({ activity: false, events: [{ eventId: "evt_" + "1".padStart(24, "0"), at: "2026-11-27T10:03:00.000Z", type: "step", actor: { kind: "agent" }, codeKind: "tool", text: "Submit plan check {\"points\":[{\"claim\":\"readme\"}]}" }] });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(log.textContent).toContain("Reported what the plan check found"));
 expect(log.textContent).not.toContain("{\"");
 expect(within(log).getByRole("button", { name: "Details" })).toBeTruthy();
 f.close();
});

const REPOS = repoNamesOf(["acme/seller-intel"]);
const editItem = (path: string, name = "edit") => ({ kind: "tool" as const, operationId: "op-1", sequence: 1, at: "2026-11-27T10:00:00.000Z", toolCallId: path, name, args: JSON.stringify({ path }), status: "done" as const });

it("reads paths, tool calls and files as plain words", () => {
 expect(repoRelative("repo/seller-intel/README.md", REPOS)).toBe("README.md");
 expect(repoRelative("/work/repo/seller-intel/src/a.ts", REPOS)).toBe("src/a.ts");
 expect(repoRelative("./README.md")).toBe("README.md");
 expect(repoRelative("src/repo/a.ts", REPOS)).toBe("src/repo/a.ts");
 // A project's own top-level `repo/` folder keeps its real path unless `repo/<name>` is a repository the task uses.
 expect(repoRelative("repo/utils/x.ts", REPOS)).toBe("repo/utils/x.ts");
 expect(repoRelative("repo/utils/x.ts")).toBe("repo/utils/x.ts");
 expect(toolSummary("edit", JSON.stringify(EDIT_ARGS), REPOS)).toBe("Edited README.md");
 expect(toolSummary("edit", "{\"path\":\"repo/seller-intel/a.ts\",\"edits\":[{\"oldText\":\"cut sho", REPOS)).toBe("Edited a.ts");
 expect(toolSummary("bash", "{\"command\":\"npm test\"}")).toBe("Ran a command");
 expect(toolSummary("submit_plan_check", "{\"points\":[]}")).toBe("Reported what the plan check found");
 expect(splitJsonTail("Submit plan check {\"a\":1}", "tool")).toEqual({ summary: "Reported what the plan check found", details: "{\"a\":1}" });
 expect(splitJsonTail("Read src/refund.ts", "tool")).toEqual({ summary: "Read src/refund.ts", details: undefined });
});

it("never rewrites or hides a line that is not a tool call", () => {
 for (const [text, kind] of [["Build failed {\"error\":\"tsc exit 2\"}", "error"], ["Error: {\"code\":\"E1\"}", "error"], ["Plan approved {\"v\":1}", "status"], ["Plan approved {\"v\":1}", "tool"], ["Task {\"id\":1}", "tool"]] as const)
  expect(splitJsonTail(text, kind)).toEqual({ summary: text, details: undefined });
 expect(splitJsonTail("Read src/a.ts {\"lines\":10}", "tool")).toEqual({ summary: "Read src/a.ts", details: "{\"lines\":10}" });
});

it("keeps a file once per repository: the same name in two repositories is two files, and a served file never hides another repository's edit", () => {
 const two = repoNamesOf(["acme/a", "acme/b"]);
 const edited = editedPaths([editItem("repo/a/README.md"), editItem("repo/b/README.md"), editItem("repo/a/README.md", "write")], two);
 expect(edited).toEqual([{ repository: "acme/a", path: "README.md" }, { repository: "acme/b", path: "README.md" }]);
 expect(changedFileRows([{ repository: "acme/a", path: "README.md", added: 1, removed: 0 }], edited, two)).toEqual([{ repository: "acme/a", path: "README.md", added: 1, removed: 0 }, { repository: "acme/b", path: "README.md" }]);
 // A checkout no pull request names yet keeps its folder in the path, so it hides nothing and is hidden by nothing.
 expect(changedFileRows([{ repository: "acme/a", path: "README.md", added: 1, removed: 0 }], editedPaths([editItem("repo/c/README.md")], repoNamesOf(["acme/a"])), repoNamesOf(["acme/a"])).map(row => row.path)).toEqual(["README.md", "repo/c/README.md"]);
 // The same file named with and without its checkout's folder is one file, even before a repository is known.
 expect(editedPaths([editItem("repo/seller-intel/README.md"), editItem("README.md")])).toEqual([{ path: "README.md" }]);
 expect(changedFileRows([{ repository: "acme/x", path: "repo/x/README.md", added: 2, removed: 1 }, { repository: "acme/x", path: "README.md", added: 1, removed: 0 }], [{ path: "README.md" }, { path: "src/a.ts" }]))
  .toEqual([{ repository: "acme/x", path: "README.md", added: 2, removed: 1 }, { repository: "acme/x", path: "src/a.ts" }]);
});

it("a failed tool call says why on its line, outside Details", async () => {
 const failing = { ...ACTIVITY, events: [
  act(1, "tool_start", { type: "tool_execution_start", toolCallId: "t9", toolName: "bash", args: { command: "npm test" } }),
  act(2, "tool_end", { type: "tool_execution_end", toolCallId: "t9", toolName: "bash", isError: true, result: "tsc exit 2: Cannot find name 'refund'\nmore output" }),
 ] };
 const f = mount();
 f.request.mockImplementation(async r => r.path.split("?", 1)[0]!.endsWith("/activity") ? { status: 200, body: failing } : r.path === "/v1/app/me" ? { status: 200, body: meFixture() } : r.path.endsWith("/presence") ? { status: 200, body: { viewingNow: [] } } : r.path.endsWith("/messages") || r.path.split("?", 1)[0]!.endsWith("/events") ? { status: 200, body: { messages: [], events: [] } } : r.path === "/v1/app/decisions" ? { status: 404, body: {} } : { status: 200, body: { session: session() } });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(log.textContent).toContain("Ran a command"));
 expect(log.textContent).toContain("Failed");
 expect(log.textContent).toContain("tsc exit 2: Cannot find name 'refund'");
 expect(log.textContent).not.toContain("more output");
 f.close();
});

// G1204-116: the rail says how many checks ran in one place, once, never as a second count above the requirements' count.
it("Proof says how many checks ran once, beside the checks, when Code counts the requirements", async () => {
 const f = mount({ evidence: { ...PROOF, requirements: { total: 3, proven: 1, results: [{ id: "R1", result: "proven", basis: "file_content" }, { id: "R2", result: "not_tested" }, { id: "R3", result: "not_tested" }] } } });
 const panel = await open("Proof");
 await waitFor(() => expect(panel.textContent).toContain("Checks that ran: 2"));
 expect(panel.textContent).not.toContain("recorded results");
 expect(panel.textContent.split("Checks that ran: 2")).toHaveLength(2);
 expect(panel.textContent.indexOf("1 of 3 requirements")).toBeLessThan(panel.textContent.indexOf("Checks that ran: 2"));
 f.close();
});

// G1204-164: right after the plan is approved nothing has run, and the tab lists the checks the plan says it will run.
it("Proof lists the planned checks before any result is recorded", async () => {
 const checkPlan = [{ id: "c1", label: "Unit tests", does: "runs npx vitest run", direction: "should fail now and pass after the change", builtin: false, claims: ["R1"], other: [] }];
 const f = mount({ plan: { ...PLAN, checkPlan }, evidence: { items: [] } });
 const panel = await open("Proof");
 await waitFor(() => expect(within(panel).getByLabelText("Planned checks")).toBeTruthy());
 expect(within(panel).getByLabelText("Planned checks").textContent).toContain("Unit tests");
 f.close();
 const none = mount({ evidence: { items: [] } });
 const quiet = await open("Proof");
 await waitFor(() => expect(quiet.textContent).toContain("No checks have run yet."));
 expect(within(quiet).queryByLabelText("Planned checks")).toBeNull();
 none.close();
});

// G1204-165: an owner looking for "share this task" on the People tab is told where it is.
it("People says where to add someone when the task can be shared", async () => {
 const f = mount();
 const panel = await open("People");
 await waitFor(() => expect(panel.textContent).toContain("To add someone, use Share in the task's menu."));
 f.close();
});
