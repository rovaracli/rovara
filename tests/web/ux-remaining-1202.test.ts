// @vitest-environment jsdom
// UX-REMAINING-1202: the session page's header and tab title are cut at a whole word, with the full title on hover.
import { expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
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

it("TITLE-CUT-1202 cuts a long task title at a word in the page header and the tab title, with the full title on hover", async () => {
 const title = "Add the retry logic to the payment webhook handler and make it safe to run twice for the same event id, then document how the retries are counted";
 const f = mount(workspaceFixture({ status: "running", title }, { status: "RUNNING" }), { events: [] });
 const heading = await screen.findByTestId("session-title");
 expect(heading.getAttribute("title")).toBe(title);
 expect(heading.textContent!.endsWith("…")).toBe(true);
 expect(heading.textContent!.length).toBeLessThanOrEqual(100);
 expect(title.startsWith(heading.textContent!.slice(0, -1))).toBe(true);
 expect(title.charAt(heading.textContent!.length - 1)).toBe(" ");
 await waitFor(() => expect(f.host.setTitle).toHaveBeenCalled());
 const tab = vi.mocked(f.host.setTitle!).mock.calls.map(call => call[0]).find(name => name.endsWith(" · Rovara") && name !== "Rovara")!;
 const tabTitle = tab.slice(0, -" · Rovara".length);
 expect(tabTitle.length).toBeLessThanOrEqual(60);
 expect(tabTitle.endsWith("…")).toBe(true);
 expect(title.charAt(tabTitle.length - 1)).toBe(" ");
 f.close();
});

// SETUP-REASON-1202: "Setup did not finish; work continues." says why: the failing step when Code serves it, else that no record of the step exists.
const UNFINISHED = "Setup did not finish; work continues.";
it("SETUP-REASON-1202 names the failing step beside the unfinished-setup line", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING", setupRecheck: UNFINISHED, setupFailure: { stage: "setup", step: 9, reason: "exited", exitCode: 2, command: "uv sync" } }), { events: [] });
 expect((await screen.findByTestId("task-setup-evidence")).textContent).toBe(UNFINISHED + " Setup step 9 exit 2.");
 f.close();
});
it("SETUP-REASON-1202 says no step is on record when Code serves none, and adds nothing to the re-check line", async () => {
 const none = mount(workspaceFixture({ status: "running" }, { status: "RUNNING", setupRecheck: UNFINISHED }), { events: [] });
 expect((await screen.findByTestId("task-setup-evidence")).textContent).toBe(UNFINISHED + " Rovara has no record of which step stopped it.");
 none.close();
 const again = mount(workspaceFixture({ status: "running" }, { status: "RUNNING", setupRecheck: "Rovara checked the project's setup again." }), { events: [] });
 expect((await screen.findByTestId("task-setup-evidence")).textContent).toBe("Rovara checked the project's setup again.");
 again.close();
});

// STOPPED-CHECK-1202: a task that stopped after a failed check names the check and its summary at the top, and offers only the page's own actions.
const CHECK_STOP = { status: "INTERRUPTED", workflow: { ...workspaceWorkflow(), state: "BLOCKED", stage: "VERIFY", blockReason: "a required check failed" }, verificationReport: { reviewOnly: false, passed: [], failed: [{ label: "npm test", summary: "2 tests failed in refund.test.ts" }], notChecked: [], testsAdded: [] } };
it("STOPPED-CHECK-1202 names the failed check and its summary above the reason, with only real next steps", async () => {
 const f = mount(workspaceFixture({ status: "needs_person", you: { ...workspaceFixture().you, actions: ["steer", "retry", "close"] } }, CHECK_STOP), { events: [] });
 const notice = await screen.findByTestId("task-ended-notice");
 const checks = screen.getByTestId("task-ended-checks");
 expect(checks.textContent).toContain("This check failed:");
 expect(checks.textContent).toContain("npm test: 2 tests failed in refund.test.ts");
 expect(notice.textContent).toContain("A required check failed.");
 expect(notice.textContent).toContain("You can tell the agent what to change, try this step again, or close the task.");
 expect(notice.textContent).not.toContain("approve");
 f.close();
});
it("STOPPED-CHECK-1202 without a served failed check the notice is as before", async () => {
 const f = mount(workspaceFixture({ status: "needs_person", you: { ...workspaceFixture().you, actions: ["retry", "close"] } }, { ...CHECK_STOP, verificationReport: undefined }), { events: [] });
 await screen.findByTestId("task-ended-notice");
 expect(screen.queryByTestId("task-ended-checks")).toBeNull();
 f.close();
});

// CRITIC-FOLD-1202: the plan check's reasoning and its file lookups are one plain line each, the raw text behind "Technical detail".
const CRITIC_OP = { operationId: "op-c", kind: "task", step: "plan_critic", status: "RUNNING", createdAt: "2026-11-27T10:00:30.000Z" };
const crit = (sequence: number, type: string, payload: unknown) => ({ operationId: "op-c", sequence, type, timestamp: `2026-11-27T10:0${String(sequence)}:30.000Z`, payload });
const CRITIC = { operations: [CRITIC_OP], active: true, events: [
 crit(1, "progress", { type: "message_end", message: { role: "assistant", content: [{ type: "text", text: "Check 3 greps for a symbol that is not in the plan's file list; the claim looks unproven." }] } }),
 crit(2, "tool_start", { type: "tool_execution_start", toolCallId: "c1", toolName: "read", args: { path: "docs/missing.md" } }),
 crit(3, "tool_end", { type: "tool_execution_end", toolCallId: "c1", toolName: "read", isError: true, result: "Path not found: /mnt/workspace/repo/app/README.md" }),
] };
it("CRITIC-FOLD-1202 shows one plain line for the plan check's reasoning and its failed file lookup, and folds the raw text", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { events: [], activity: CRITIC });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(log.textContent).toContain("The plan check reviewed the plan."));
 expect(log.textContent).toContain("A file the agent looked for wasn't found.");
 // The raw text is in the page only inside closed folds (Details / Technical detail), never in a visible line.
 const outside = (needle: string) => [...log.querySelectorAll("li, p, span")].filter(node => node.children.length === 0 && node.textContent!.includes(needle) && node.closest("details") === null);
 expect(outside("greps for a symbol")).toHaveLength(0);
 expect(outside("/mnt/workspace")).toHaveLength(0);
 expect(log.textContent).not.toContain("Read /mnt/workspace");
 expect(within(log).getAllByText("Technical detail").length).toBeGreaterThanOrEqual(2);
 const fold = within(log).getAllByText("Technical detail", { selector: "summary" })[0]!.closest("details")!;
 expect(fold.open).toBe(false);
 expect(fold.textContent).toContain("greps for a symbol");
 f.close();
});
it("CRITIC-FOLD-1202 leaves a build step's own words as they were", async () => {
 const f = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }), { events: [], activity: { operations: [{ ...CRITIC_OP, step: "build" }], active: true, events: CRITIC.events } });
 const log = await screen.findByRole("log", { name: "What the agent is doing" });
 await waitFor(() => expect(log.textContent).toContain("Check 3 greps for a symbol"));
 expect(log.textContent).not.toContain("The plan check reviewed the plan.");
 f.close();
});
