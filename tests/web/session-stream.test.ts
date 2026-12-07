// @vitest-environment jsdom
// The live session view a session opens on: the request, then what the agent does as it happens, with whatever needs the person in a dock at the bottom
// (the agent's questions as tabs, a decision card); the full task page is one link away (`?view=details`).
import { expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { QUIET_SETUP_WORDS } from "../../packages/ui/src/screens/session/SetupFailureNotice.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { FIRST_UPDATE_LATE_WORDS, FIRST_UPDATE_WORDS } from "../../packages/ui/src/screens/session/stream/WaitingNotes.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { understandSession } from "./support/understand-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { ownerMoney } from "./support/pr-feedback-fixture.js";

type Session = ReturnType<typeof workspaceFixture>;
const evt = (n: number) => "evt_" + n.toString(16).padStart(24, "0");
const line = (n: number, codeKind: string, text: string, type = codeKind === "status" || codeKind === "error" ? "status" : "step") => ({ eventId: evt(n), at: `2026-11-27T10:0${String(n)}:00.000Z`, type, actor: { kind: type === "status" ? "system" : "agent" }, codeKind, text });

function mount(first: Session, options: { events?: unknown[]; path?: string; answers?: () => { status: number; body: unknown }; activity?: unknown } = {}) {
 let live: Session = first, events = options.events ?? [];
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return options.activity === undefined ? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } } : { status: 200, body: options.activity };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events } };
  if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
  if (r.path.endsWith("/answers") && r.method === "POST") return options.answers?.() ?? { status: 200, body: { session: live } };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: [options.path ?? "/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, query, router, set(next: Session) { live = next; }, push(next: unknown[]) { events = next; }, close() { ui.unmount();router.dispose();query.clear(); } };
}

it("opens on the stream: the request first, then each line the agent wrote, told apart by kind", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { events: [line(1, "status", "Worker status: RUNNING"), line(2, "tool", "Read src/refund.ts"), line(3, "message", "The refund runs twice when the retry fires."), line(4, "error", "the check failed")] });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(within(log).getAllByRole("listitem")).toHaveLength(5));
 const items = within(log).getAllByRole("listitem");
 expect(items.map(item => item.getAttribute("data-kind"))).toEqual(["request", "status", "tool", "message", "error"]);
 expect(items[0]!.textContent).toContain("Fix duplicate refunds");
 expect(items[2]!.textContent).toContain("Read src/refund.ts");
 expect(screen.getByTestId("session-stream")).toBeTruthy();
 expect(screen.queryByTestId("task-page")).toBeNull();
 f.close();
});

it("adds new lines as the agent writes them", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { events: [line(1, "tool", "Read src/refund.ts")] });
 const log = await screen.findByRole("log");
 await waitFor(() => expect(within(log).getAllByRole("listitem")).toHaveLength(2));
 f.push([line(1, "tool", "Read src/refund.ts"), line(2, "tool", "Edited src/refund.ts")]);
 await act(async () => { await f.query.invalidateQueries({ queryKey: ["session", SESSION_FIXTURE_ID, "events"] }); });
 await waitFor(() => expect(within(log).getAllByRole("listitem")).toHaveLength(3));
 expect(log.textContent).toContain("Edited src/refund.ts");
 f.close();
});

it("says a new machine is starting while there are no lines yet, and that nothing needs the person", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }));
 expect([FIRST_UPDATE_WORDS, FIRST_UPDATE_LATE_WORDS]).toContain((await screen.findByTestId("session-stream-empty")).textContent);
 expect(screen.getByTestId("session-dock").textContent).toContain("Nothing needs you right now.");
 f.close();
});

it("sends an older ?view=details link to the one task page, with the stage it named open", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { path: "/s/" + SESSION_FIXTURE_ID + "?view=details#tests" });
 expect(await screen.findByTestId("session-stream")).toBeTruthy();
 expect(screen.queryByTestId("task-page")).toBeNull();
 expect(f.router.state.location.search).toBe("");
 expect(f.router.state.location.hash).toBe("#checks");
 expect(screen.queryByTestId("session-details-link")).toBeNull();
 f.close();
 const g = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { path: "/s/" + SESSION_FIXTURE_ID + "?view=details&legacy=1" });
 expect(await screen.findByTestId("task-page")).toBeTruthy();
 expect(screen.queryByTestId("session-stream")).toBeNull();
 g.close();
});

it("asks the agent's questions as tabs in the dock, and sends the answers once", async () => {
 const f = mount(understandSession());
 const dock = await screen.findByTestId("session-dock");
 const tabs = await within(dock).findAllByRole("tab");
 expect(tabs).toHaveLength(3);
 expect(tabs[0]!.getAttribute("aria-selected")).toBe("true");
 fireEvent.click(within(dock).getByRole("radio", { name: /The refunds table/u }));
 await waitFor(() => expect(within(dock).getAllByRole("tab")[1]!.getAttribute("aria-selected")).toBe("true"));
 fireEvent.change(within(dock).getByLabelText("Your answer"), { target: { value: "Yes, last year's" } });
 fireEvent.click(within(dock).getByRole("button", { name: "Review" }));
 fireEvent.click(within(dock).getByRole("button", { name: "Send answers" }));
 await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.method === "POST" && r.path.endsWith("/answers"))).toBe(true));
 const sent = f.request.mock.calls.map(([r]) => r).find(r => r.method === "POST" && r.path.endsWith("/answers"))!;
 expect(sent.body).toMatchObject({ round: 1, revision: 4, answers: [{ questionId: "q1", optionId: "b" }, { questionId: "q2", text: "Yes, last year's" }] });
 f.close();
});

it("says the task finished in the dock once it ended, with the way to its changes", async () => {
 const f = mount(workspaceFixture({ status: "succeeded" }, { status: "SUCCEEDED" }));
 const dock = await screen.findByTestId("session-dock");
 await waitFor(() => expect(dock.textContent).toContain("This task finished."));
 expect(within(dock).getByRole("link", { name: "See the changes, proof and pull request" }).getAttribute("href")).toBe("/s/" + SESSION_FIXTURE_ID + "#changes");
 f.close();
});

// The session page, Cursor style: the agent's own work (its steps, words and tool calls, from Code's activity route) is the middle of the page, and everything else
// about the task is in the list on the right, each item opening its panel beside the stream.
const OP = { operationId: "op-1", kind: "task", step: "build", status: "RUNNING", createdAt: "2026-11-27T10:00:30.000Z" };
const act1 = (sequence: number, type: string, payload: unknown) => ({ operationId: "op-1", sequence, type, timestamp: `2026-11-27T10:0${String(sequence)}:30.000Z`, payload });
const ACTIVITY = { operations: [OP], active: true, events: [
 act1(1, "progress", { type: "message_end", message: { role: "assistant", content: [{ type: "thinking", thinking: "Look at the retry first." }, { type: "text", text: "The refund runs **twice** when the retry fires." }] } }),
 act1(2, "tool_start", { type: "tool_execution_start", toolCallId: "t1", toolName: "read", args: { path: "src/refund.ts" } }),
 act1(3, "tool_end", { type: "tool_execution_end", toolCallId: "t1", toolName: "read", result: "export function refund() {}", durationMs: 1200 }),
 act1(4, "tool_start", { type: "tool_execution_start", toolCallId: "t2", toolName: "bash", args: { command: "npm test" } }),
 act1(5, "tool_end", { type: "tool_execution_end", toolCallId: "t2", toolName: "bash", isError: true, result: "1 failing" }),
] };

it("shows the agent's own work in the stream: its step, its words, its thinking folded, and each tool call as one line that opens to its result", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { events: [line(1, "status", "Worker status: RUNNING"), line(2, "tool", "Read src/refund.ts")], activity: ACTIVITY });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(log.querySelectorAll('[data-kind="tool"]').length).toBe(2));
 // The timeline's own tool line gives way to the activity's, which carries the arguments and the result; its status line stays.
 expect(log.textContent).toContain("Worker status: RUNNING");
 const tools = [...log.querySelectorAll('[data-kind="tool"]')].map(tool => tool.textContent);
 expect(tools[0]).toContain("Read src/refund.ts");
 expect(tools[0]).toContain("1.2 s");
 expect(tools[1]).toContain("Ran a command");
 expect(tools[1]).toContain("Failed");
 // The arguments and the result wait behind Details, not on the line.
 expect(log.textContent).not.toContain("npm test");
 expect(log.textContent).not.toContain("export function refund");
 expect(log.querySelector('[data-kind="tool"][data-status="failed"]')).not.toBeNull();
 expect(log.querySelector('[data-kind="step"]')?.textContent).toBe("Build · running");
 const say = log.querySelector('[data-kind="message"]')!;
 expect(say.querySelector("strong")?.textContent).toBe("twice");
 expect(within(say as HTMLElement).getByText("Thought").closest("details")?.open).toBe(false);
 f.close();
});

it("shows the stage row under the Now bar; a stage opens its panel beside the story, and the address keeps it", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }));
 const row = await screen.findByTestId("stage-row");
 expect(within(within(row).getByRole("tablist", { name: "Stages of this task" })).getAllByRole("tab").map(tab => tab.textContent)).toEqual(["Plan: not started", "Changes: not started", "Proof: not started", "Pull request: not started"]);
 expect(within(row).getAllByRole("button").map(item => item.textContent)).toEqual(["People", "Activity"]);
 expect(screen.queryByTestId("session-details-link")).toBeNull();
 fireEvent.click(within(row).getByRole("tab", { name: /^Pull request/u }));
 const rail = await screen.findByRole("complementary", { name: "About this session" });
 const panel = await within(rail).findByRole("region", { name: "Pull request" });
 expect(panel.textContent).toContain("acme/payments #42");
 expect(f.router.state.location.hash).toBe("#pull-request");
 expect(within(row).getByRole("tab", { name: /^Pull request/u }).getAttribute("aria-selected")).toBe("true");
 // The panel can be closed so the story has the whole width, and picking a stage opens it again.
 fireEvent.click(within(rail).getByRole("button", { name: "Close the Pull request panel" }));
 await waitFor(() => { expect(screen.queryByRole("complementary", { name: "About this session" })).toBeNull(); });
 expect(within(row).getByRole("tab", { name: /^Pull request/u }).getAttribute("aria-selected")).toBe("false");
 fireEvent.click(within(row).getByRole("tab", { name: /^Pull request/u }));
 expect(await screen.findByRole("complementary", { name: "About this session" })).toBeTruthy();
 f.close();
});

// SETUP-NOTICE-STREAM-1202: the session opens on the stream, so the setup-failure notice (#436) has to be there, not only on `?view=details`.
const SETUP_FAILURE = { stage: "setup", step: 9, reason: "exited", exitCode: 2, command: "uv sync", outputTail: "error: no solution found" };
const failedSetup = () => workspaceFixture({ status: "running" }, { status: "RUNNING", setupFailure: SETUP_FAILURE, setupRecheck: "Rovara checked the project's setup again." });
const PREPARE_DONE = { operations: [{ operationId: "op-0", kind: "install", step: "prepare", status: "SUCCEEDED", createdAt: "2026-11-27T10:00:00.000Z" }], active: true, events: [] };

it("SETUP-NOTICE-STREAM-1202 shows the setup-failure notice once near the top of the stream, above the log, with the same words and escaping as the details view", async () => {
 const f = mount(failedSetup(), { events: [line(1, "message", "Working on it")] });
 const notice = await screen.findByTestId("task-setup-failure");
 expect(screen.getAllByTestId("task-setup-failure")).toHaveLength(1);
 expect(notice.querySelector("p")!.textContent).toBe("Project setup failed at step 9: uv sync (exit code 2)");
 expect(notice.querySelector("details")!.open).toBe(false);
 expect(screen.getByTestId("task-setup-evidence").textContent).toBe("Rovara checked the project's setup again.");
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 expect(notice.compareDocumentPosition(log) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 f.close();
});

it("SETUP-NOTICE-STREAM-1202 draws a command with control characters as visible text, never as markup", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING", setupFailure: { ...SETUP_FAILURE, command: "<img src=x onerror=alert(1)>\u001b[31m", outputTail: "<b>bold</b>" } }));
 const notice = await screen.findByTestId("task-setup-failure");
 expect(notice.querySelector("img, b")).toBeNull();
 expect(notice.textContent).toContain("<img src=x onerror=alert(1)>");
 f.close();
});

it("SETUP-NOTICE-STREAM-1202 shows no notice when the setup finished, and the details view still shows exactly one", async () => {
 const clean = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }));
 await screen.findByTestId("session-stream");
 expect(screen.queryByTestId("task-setup-failure")).toBeNull();
 clean.close();
 const details = mount(failedSetup(), { path: "/s/" + SESSION_FIXTURE_ID + "?view=details&legacy=1" });
 expect(await screen.findByTestId("task-page")).toBeTruthy();
 expect(await screen.findAllByTestId("task-setup-failure")).toHaveLength(1);
 expect(screen.queryByTestId("session-stream")).toBeNull();
 details.close();
});

// G1205-246: a task that ended Answered changed no code, so a setup step that did not finish is not a failure: no red notice, only a quiet line inside Activity.
const answeredFailedSetup = () => workspaceFixture({ status: "succeeded" }, { status: "CLOSED", setupFailure: SETUP_FAILURE, setupRecheck: "Setup did not finish; work continues.", workflow: { ...workspaceWorkflow(), stage: "CLOSED", state: "COMPLETE", definitionVersion: "1.1.0", outcome: "ANSWERED" } });

it("G1205-246 shows no red setup-failed notice on an Answered task, only a quiet line inside Activity", async () => {
 const f = mount(answeredFailedSetup(), { activity: PREPARE_DONE });
 const step = await screen.findByText(/Getting the project ready/u, { selector: "li" });
 expect(step.textContent).toBe("Getting the project ready · " + QUIET_SETUP_WORDS);
 expect(within(step).queryByRole("link")).toBeNull();
 expect(screen.queryByTestId("task-setup-failure")).toBeNull();
 expect(screen.queryByTestId("task-setup-evidence")).toBeNull();
 expect(screen.queryByText(/Project setup failed/u)).toBeNull();
 f.close();
});

it("SETUP-NOTICE-STREAM-1202 says the 'Getting the project ready' step finished with a failed step, and links it to the notice", async () => {
 const f = mount(failedSetup(), { activity: PREPARE_DONE });
 const step = await screen.findByText(/Getting the project ready/u, { selector: "li" });
 expect(step.textContent).toBe("Getting the project ready · finished with a failed step");
 expect(step.textContent).not.toContain("—");
 const link = within(step).getByRole("link", { name: "finished with a failed step" });
 expect(link.getAttribute("href")).toBe("#" + screen.getByTestId("task-setup-failure").id);
 f.close();
 const clean = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { activity: PREPARE_DONE });
 expect((await screen.findByText(/Getting the project ready/u, { selector: "li" })).textContent).toBe("Getting the project ready · done");
 clean.close();
});

// TASK-ENDED-TOP-1202: a task that stopped or failed says so at the top of both views, with the reason in plain words and what to do next.
const BLOCKED = { status: "INTERRUPTED", workflow: { ...workspaceWorkflow(), state: "BLOCKED", stage: "IMPLEMENT", blockReason: "the build step ran out of time" } };

it("TASK-ENDED-TOP-1202 says 'This task stopped' above the log on the stream, with the reason and the next step", async () => {
 const f = mount(workspaceFixture({ status: "needs_person", you: { ...workspaceFixture().you, actions: ["retry", "close"] } }, BLOCKED), { events: [line(1, "message", "Working on it")] });
 const notice = await screen.findByTestId("task-ended-notice");
 expect(notice.textContent).toContain("This task stopped");
 expect(notice.textContent).toContain("The build step ran out of time.");
 expect(notice.textContent).toContain("You can try this step again, or close the task.");
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 expect(notice.compareDocumentPosition(log) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 f.close();
});

it("TASK-ENDED-TOP-1202 says 'This task failed' on the full task page too, and never offers an action the page does not have", async () => {
 const f = mount(workspaceFixture({ status: "failed", you: { ...workspaceFixture().you, actions: [] } }, { status: "FAILED" }), { path: "/s/" + SESSION_FIXTURE_ID + "?view=details&legacy=1" });
 const notice = await screen.findByTestId("task-ended-notice");
 expect(screen.getAllByTestId("task-ended-notice")).toHaveLength(1);
 expect(notice.textContent).toContain("This task failed");
 expect(notice.textContent).toContain("Rovara didn't say why.");
 expect(notice.textContent).toContain("Start a new task if you still need this done.");
 expect(notice.textContent).not.toContain("retry");
 f.close();
});

it("TASK-ENDED-TOP-1202 shows nothing on a task that is running or finished", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }));
 await screen.findByTestId("session-stream");
 expect(screen.queryByTestId("task-ended-notice")).toBeNull();
 f.close();
 const done = mount(workspaceFixture({ status: "succeeded" }, { status: "SUCCEEDED" }));
 await screen.findByTestId("session-stream");
 expect(screen.queryByTestId("task-ended-notice")).toBeNull();
 done.close();
});

// TASK-ERROR-WORDS-1202: a raw error code is never the message; the words are plain and the code stays in a small technical line.
const RAW = "RUNTIME_UNAVAILABLE: the model call failed: unknown attempt 1; retry the step";
const rawBlocked = () => ({ ...BLOCKED, workflow: { ...BLOCKED.workflow, blockReason: RAW } });

it("TASK-ERROR-WORDS-1202 says 'An AI call failed.' and keeps the code in a Technical detail line", async () => {
 const f = mount(workspaceFixture({ status: "needs_person", you: { ...workspaceFixture().you, actions: ["retry", "close"] } }, rawBlocked()));
 const notice = await screen.findByTestId("task-ended-notice");
 expect(notice.textContent).toContain("An AI call failed. You can try this step again");
 expect(within(notice).getByTestId("task-ended-technical").textContent).toBe("Technical detail: " + RAW);
 expect(notice.textContent.replace(RAW, "")).not.toContain("RUNTIME_UNAVAILABLE");
 f.close();
});

it("TASK-ERROR-WORDS-1202 'Try again' sends the page's own retry, once, and is not there when the page offers no retry", async () => {
 const f = mount(workspaceFixture({ status: "needs_person", you: { ...workspaceFixture().you, actions: ["retry", "close"] } }, rawBlocked()));
 const button = await screen.findByRole("button", { name: "Try again" });
 act(() => { button.click(); });
 await waitFor(() => expect(f.request.mock.calls.filter(([request]) => request.method === "POST" && request.path.endsWith("/retry"))).toHaveLength(1));
 f.close();
 const none = mount(workspaceFixture({ status: "needs_person", you: { ...workspaceFixture().you, actions: ["close"] } }, rawBlocked()));
 await screen.findByTestId("task-ended-notice");
 expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
 expect(screen.getByTestId("task-ended-notice").textContent).not.toContain("try this step again");
 none.close();
});

it("TASK-ERROR-WORDS-1202 drops an unknown code and keeps its message, and shows no technical line for a reason that has no code", async () => {
 const f = mount(workspaceFixture({ status: "needs_person" }, { ...BLOCKED, workflow: { ...BLOCKED.workflow, blockReason: "SOMETHING_ODD: the disk is full" } }));
 const notice = await screen.findByTestId("task-ended-notice");
 expect(notice.textContent).toContain("The disk is full.");
 expect(within(notice).getByTestId("task-ended-technical").textContent).toBe("Technical detail: SOMETHING_ODD: the disk is full");
 f.close();
 const plain = mount(workspaceFixture({ status: "needs_person" }, BLOCKED));
 await screen.findByTestId("task-ended-notice");
 expect(screen.queryByTestId("task-ended-technical")).toBeNull();
 plain.close();
});

// FEED-WORDS-1202: the feed says "Getting the project ready · waiting to start", not "Prepare · accepted"; a plan's raw JSON sits behind "Show the plan as data".
it("FEED-WORDS-1202 writes the feed's step and status lines in plain words", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { events: [line(1, "status", "Prepare · accepted"), line(2, "status", "Task · succeeded"), line(3, "status", "Step running."), line(4, "status", "Step failed."), line(5, "status", "Opened the pull request.")] });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(within(log).getAllByRole("listitem")).toHaveLength(6));
 const text = within(log).getAllByRole("listitem").map(item => item.textContent ?? "").join("\n");
 expect(text).toContain("Getting the project ready · waiting to start");
 expect(text).toContain("Working on the task · done");
 expect(text).toContain("This step is running.");
 expect(text).toContain("This step failed.");
 expect(text).toContain("Opened the pull request.");
 expect(text).not.toMatch(/Prepare · accepted|Task · succeeded|Step running\./u);
 f.close();
});

it("FEED-WORDS-1202 leaves a plan's raw JSON and its label out of the feed and keeps the prose around it", async () => {
 const plan = "I wrote the plan.\n\n```agentx-plan\n{\n  \"schemaVersion\": 1,\n  \"claims\": []\n}\n```\n\nIt has no claims yet.";
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { events: [line(1, "message", plan)] });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(within(log).getAllByRole("listitem")).toHaveLength(2));
 expect(log.textContent).toContain("I wrote the plan.");
 expect(log.textContent).toContain("It has no claims yet.");
 expect(log.textContent).not.toContain("schemaVersion");
 expect(log.textContent).not.toContain("Show the plan as data");
 f.close();
});

// LIMIT-001: a task a spending limit stopped is "Stopped: spending limit", never "Cancelled"; the dock offers the changes only when the task made some.
it("says 'Stopped: spending limit' in the header when a limit stopped the task, and not 'Cancelled'", async () => {
 const f = mount(workspaceFixture({ status: "stopped", stoppedBy: "limit" }, { status: "CANCELLED" }));
 const header = await screen.findByTestId("session-header");
 expect(header.textContent).toContain("Stopped: spending limit");
 expect(header.textContent).not.toContain("Cancelled");
 f.close();
});
it("still says 'Cancelled' for a task a person cancelled", async () => {
 const f = mount(workspaceFixture({ status: "cancelled" }, { status: "CANCELLED" }));
 const header = await screen.findByTestId("session-header");
 expect(header.textContent).toContain("Cancelled");
 expect(header.textContent).not.toContain("spending limit");
 f.close();
});
it("offers the way to the changes, proof and pull request only when the task made some", async () => {
 const none = mount(workspaceFixture({ status: "stopped", stoppedBy: "limit" }, { status: "CANCELLED", changedFiles: [], pullRequests: [] }));
 await screen.findByTestId("task-ended-notice");
 expect(screen.queryByRole("link", { name: "See the changes, proof and pull request" })).toBeNull();
 none.close();
 const pull = mount(workspaceFixture({ status: "stopped", stoppedBy: "limit" }, { status: "CANCELLED", changedFiles: [] }));
 expect(await within(await screen.findByTestId("session-dock")).findByRole("link", { name: "See the changes, proof and pull request" })).toBeTruthy();
 pull.close();
});

// LIMIT-001 rework: the limit stop says why at the top, once, with the real figures and what to do; the timeline and the side list say what happened in words.
const limitStopped = (made: boolean, extra: Record<string, unknown> = {}) => workspaceFixture({ status: "stopped", stoppedBy: "limit", money: ownerMoney(20_000, 10_000) as never, you: { level: "edit", owner: true, following: false, actions: ["watch", "close"] }, ...extra },
 { status: "CANCELLED", ...(made ? {} : { changedFiles: [], pullRequests: [], workflow: { ...workspaceWorkflow(), planContent: undefined } }) });
it("says why a limit stopped the task, with its figures, who can raise the limit, and Start again and Close task", async () => {
 const f = mount(limitStopped(false));
 const notice = await screen.findByTestId("task-ended-notice");
 expect(screen.getByTestId("task-limit-reason").textContent).toBe("Stopped at this task's spending limit. It spent about $0.02 of its $0.01 limit and stopped before making any changes.");
 expect(notice.textContent).toContain("Start a new task to go on. A project admin, or a company owner or admin, can change the limit new tasks start with in Settings.");
 expect(notice.textContent).not.toContain("didn't say why");
 expect(within(notice).getByRole("link", { name: "Settings" }).getAttribute("href")).toBe("/app/projects/payments?tab=settings");
 expect(within(notice).getByRole("button", { name: "Start again" })).toBeTruthy();
 expect(await within(notice).findByRole("button", { name: "Close task" })).toBeTruthy();
 f.close();
});
it("leaves 'before making any changes' out when the task changed something, and does not repeat that it was stopped under Activity", async () => {
 const f = mount(limitStopped(true));
 await screen.findByTestId("task-ended-notice");
 expect(screen.getByTestId("task-limit-reason").textContent).toBe("Stopped at this task's spending limit. It spent about $0.02 of its $0.01 limit.");
 expect(screen.queryByText("This task was stopped.")).toBeNull();
 expect(screen.getByRole("link", { name: "See the changes, proof and pull request" })).toBeTruthy();
 f.close();
});
it("says where a stopped task stopped, in words, and not the raw stage name", async () => {
 const f = mount(limitStopped(false), { events: [line(1, "status", "Task started"), line(2, "progress", "Now at UNDERSTAND")] });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(log.textContent).toContain("Stopped while understanding the request"));
 expect(log.textContent).not.toContain("UNDERSTAND");
 f.close();
});
it("says what a running task is at in words too", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING", workflow: { ...workspaceWorkflow(), state: "RUNNING", stage: "PLAN_CRITIQUE", definitionVersion: "1.1.0" } }), { events: [line(1, "progress", "Now at PLAN_CRITIQUE")] });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(log.textContent).toContain("Now checking the plan"));
 expect(log.textContent).not.toContain("PLAN_CRITIQUE");
 f.close();
});
it("does not say 'Now understanding the request' once the task waits at plan approval, nor on a stage line it has moved past (G1204-U)", async () => {
 const moved = mount(workspaceFixture({ status: "needs_person" }, { status: "RUNNING", workflow: { ...workspaceWorkflow(), state: "WAITING", stage: "PLAN_REVIEW" } }), { events: [line(1, "progress", "Now at UNDERSTAND")] });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(log.textContent).toContain("Started understanding the request"));
 expect(log.textContent).not.toContain("Now understanding the request");
 moved.close();
 const older = mount(workspaceFixture({ status: "running" }, { status: "RUNNING", workflow: { ...workspaceWorkflow(), state: "RUNNING", stage: "PLAN" } }), { events: [line(1, "progress", "Now at UNDERSTAND"), line(2, "progress", "Now at PLAN")] });
 const rows = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(rows.textContent).toContain("Now writing the plan"));
 expect(rows.textContent).toContain("Started understanding the request");
 expect(rows.textContent).not.toContain("Now understanding the request");
 older.close();
});
it("greys out Plan, Changes and Proof with 'none' when a stopped task made nothing, and keeps them when it made something", async () => {
 const none = mount(limitStopped(false));
 const row = await screen.findByTestId("stage-row");
 for (const name of ["Plan", "Changes", "Proof", "Pull request"]) { const tab = within(row).getByRole("tab", { name: new RegExp("^" + name) });expect([name, tab.hasAttribute("data-unserved"), tab.getAttribute("title")]).toEqual([name, true, name + ", none"]); }
 none.close();
 const made = mount(limitStopped(true));
 const rowMade = await screen.findByTestId("stage-row");
 expect(within(rowMade).getByRole("tab", { name: /^Changes/u }).hasAttribute("data-unserved")).toBe(false);
 expect(within(rowMade).getByRole("tab", { name: /^Proof/u }).hasAttribute("data-unserved")).toBe(false);
 made.close();
});
// A spend of 0 is only "nothing" once the stop has settled (the task is over, every call counted final, none held or awaiting usage); before that usage may still be arriving.
const settledZero = (extra: Record<string, unknown> = {}) => ({ ...ownerMoney(0, 10_000), terminal: true, finality: "final", ...extra });
it("says 'Nothing was spent' only once the stop has settled and spend is truly 0, never 'about $0.00'", async () => {
 const f = mount(limitStopped(false, { money: settledZero() }));
 await screen.findByTestId("task-ended-notice");
 expect(screen.getByTestId("task-limit-reason").textContent).toBe("Stopped at this task's spending limit. It stopped before making any changes, and nothing was spent.");
 expect(screen.getByTestId("task-ended-notice").textContent).not.toContain("$0.00");
 expect(screen.getByTestId("task-ended-notice").textContent).not.toContain("Checking");
 f.close();
 const made = mount(limitStopped(true, { money: settledZero() }));
 await screen.findByTestId("task-ended-notice");
 expect(screen.getByTestId("task-limit-reason").textContent).toBe("Stopped at this task's spending limit. Nothing was spent.");
 made.close();
});
it("says 'Checking what was spent…' while a 0 spend may still be arriving: the task not over, a call awaiting its usage, one held, or the count not complete", async () => {
 const avail = (value: number) => ({ state: "available", value }), provisional = { finality: "provisional" };
 const awaiting = { ...provisional, awaitingUsageCalls: avail(1), coverage: { expectedCalls: avail(7), finalCalls: 6, estimatedCalls: 1, awaitingUsageCalls: 1, incompatibleCurrencyCalls: 0 } };
 const unsettled: Array<[string, Record<string, unknown>]> = [
  ["provisional (the ordinary state of the money just after a stop)", ownerMoney(0, 10_000)],
  ["a call awaiting usage", settledZero(awaiting)],
  ["a call held", settledZero({ ...provisional, heldMicros: avail(5_000) })],
  ["partial", settledZero({ ...provisional, state: "partial" })],
 ];
 for (const [name, money] of unsettled) {
  const f = mount(limitStopped(false, { money }));
  await screen.findByTestId("task-ended-notice");
  const text = screen.getByTestId("task-limit-reason").textContent;
  expect(text, name).toBe("Stopped at this task's spending limit. It stopped before making any changes. Checking what was spent…");
  expect(screen.getByTestId("task-ended-notice").textContent, name).not.toContain("Nothing was spent");
  f.close();
 }
 const made = mount(limitStopped(true, { money: ownerMoney(0, 10_000) }));
 await screen.findByTestId("task-ended-notice");
 expect(screen.getByTestId("task-limit-reason").textContent).toBe("Stopped at this task's spending limit. Checking what was spent…");
 made.close();
});
