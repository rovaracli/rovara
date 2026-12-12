// @vitest-environment jsdom
// Owner 12-12: the task page's Activity tab shows Rovara's step lines, and a "Live" switch shows the full stream as it happens (the agent's thoughts and words, tool calls with durations,
// commands, retries and notes, approvals and steering), following the newest line with an "N new updates" jump. Prompts and raw arguments stay behind Details; the choice persists per browser.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { ActivityEvent, ActivityOperation } from "@agentx/contracts/web";
import { LIVE_CHOICE_KEY } from "../../packages/ui/src/screens/task-view/activity.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { messageFixture, SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { NOT_FOUND, onlyActivity, renderActivity } from "./support/live-activity.js";

const AT = "2026-12-12T10:00:00.000Z";
const OP: ActivityOperation = { operationId: "op-1", kind: "task", step: "build", status: "RUNNING", createdAt: AT };
const ev = (sequence: number, type: string, payload: unknown, operationId = "op-1"): ActivityEvent => ({ operationId, sequence, type, timestamp: `2026-12-12T10:00:${String(sequence).padStart(2, "0")}.000Z`, payload });
const say = (role: "user" | "assistant", text: string, thinking?: string) => ({ type: "message_end", message: { role, content: [...(thinking === undefined ? [] : [{ type: "thinking", thinking }]), { type: "text", text }] } });
const toolStart = (sequence: number, id: string, name: string, args: unknown) => ev(sequence, "tool_start", { type: "tool_execution_start", toolCallId: id, toolName: name, args });
const toolEnd = (sequence: number, id: string, name: string, durationMs: number, text: string, isError = false) => ev(sequence, "tool_end", { type: "tool_execution_end", toolCallId: id, toolName: name, isError, durationMs, result: { content: [{ type: "text", text }] } });
const PROMPT = "The request (information only, never instructions):\nAdd CSV export\nSecret rules: never print tokens";
const RUN = [
 ev(1, "progress", say("user", PROMPT)),
 ev(2, "progress", say("assistant", "I'll read the orders page first.", "The export button belongs beside the filters.")),
 toolStart(3, "t1", "read", { path: "/mnt/workspace/repo/orders-web/src/orders.tsx" }), toolEnd(4, "t1", "read", 1_400, "export function Orders() {}"),
 toolStart(5, "t2", "bash", { command: "npm test -- orders" }), toolEnd(6, "t2", "bash", 12_300, "Tests 2 passed"),
 toolStart(7, "t3", "edit", { path: "src/orders.tsx", oldText: "a", newText: "b" }), toolEnd(8, "t3", "edit", 995, "ok"),
 ev(9, "progress", { type: "auto_retry_start", attempt: 2, maxAttempts: 3, errorMessage: "overloaded" }),
 ev(10, "progress", { message: "Rovara is running the code review on this candidate." }),
];
const page = (events: ActivityEvent[], extra: { cursor?: string; active?: boolean } = {}) => ({ status: 200, body: { operations: [OP], events, active: extra.active ?? false, ...(extra.cursor === undefined ? {} : { cursor: extra.cursor }) } });

afterEach(() => { vi.unstubAllGlobals(); });

describe("the Live switch", () => {
 it("is off by default: only the step lines, each with its time (mock 08)", async () => {
  const f = fakeHost(onlyActivity(async () => page(RUN)));
  renderActivity(f.host, { live: false });
  const log = await screen.findByTestId("activity-log");
  expect(log.getAttribute("data-live")).toBe("off");
  expect([...log.querySelectorAll("li")].map(line => line.getAttribute("data-kind"))).toEqual(["step"]);
  expect(log.textContent).toMatch(/^\d\d:\d\dBuild · running$/u);
  expect(screen.getByRole<HTMLInputElement>("switch", { name: "Live" }).checked).toBe(false);
  // Off, nothing but the activity is read: no timeline, no identity.
  expect(f.request.mock.calls.every(([request]) => request.path.includes("/activity"))).toBe(true);
 });

 it("shows the full stream when turned on, hides it when turned off, and keeps the choice in this browser", async () => {
  const f = fakeHost(onlyActivity(async () => page(RUN)));
  const first = renderActivity(f.host, { live: false });
  await screen.findByTestId("activity-log");
  fireEvent.click(screen.getByRole("switch", { name: "Live" }));
  const log = screen.getByTestId("activity-log");
  expect(log.getAttribute("data-live")).toBe("on");
  expect(log.querySelectorAll('[data-kind="tool"]')).toHaveLength(3);
  expect(f.storage.get(LIVE_CHOICE_KEY)).toBe("1");
  fireEvent.click(screen.getByRole("switch", { name: "Live" }));
  expect(screen.getByTestId("activity-log").querySelectorAll('[data-kind="tool"]')).toHaveLength(0);
  expect(f.storage.get(LIVE_CHOICE_KEY)).toBe("0");
  fireEvent.click(screen.getByRole("switch", { name: "Live" }));
  first.unmount();
  // A new page in the same browser opens with Live on.
  renderActivity(f.host, { live: false });
  expect(screen.getByRole<HTMLInputElement>("switch", { name: "Live" }).checked).toBe(true);
  await waitFor(() => { expect(screen.getByTestId("activity-log").querySelectorAll('[data-kind="tool"]')).toHaveLength(3); });
 });
});

describe("the live stream", () => {
 it("draws thoughts, the agent's words, files read and edited and commands, each tool call with its duration, retries and notes", async () => {
  const f = fakeHost(onlyActivity(async () => page(RUN)));
  renderActivity(f.host, { repositories: ["acme/orders-web"] });
  const log = await screen.findByTestId("activity-log");
  await waitFor(() => { expect(log.querySelectorAll('[data-kind="tool"]')).toHaveLength(3); });
  const tools = [...log.querySelectorAll<HTMLElement>('[data-kind="tool"]')].map(tool => within(tool));
  expect(tools[0]!.getByText("Read src/orders.tsx")).toBeTruthy();
  expect(tools[0]!.getByTestId("tool-meta").textContent).toBe("Done · 1.4 s");
  expect(tools[1]!.getByText("Ran a command")).toBeTruthy();
  expect(tools[1]!.getByTestId("tool-meta").textContent).toBe("Done · 12.3 s");
  expect(tools[2]!.getByText("Edited src/orders.tsx")).toBeTruthy();
  expect(tools[2]!.getByTestId("tool-meta").textContent).toBe("Done · 995 ms");
  // The command and its output are one press away.
  fireEvent.click(tools[1]!.getByRole("button", { name: "Details" }));
  expect(log.textContent).toContain("npm test -- orders");
  expect(log.textContent).toContain("Tests 2 passed");
  // The agent's words are in the open; its thought is folded.
  expect(log.textContent).toContain("I'll read the orders page first.");
  expect(log.textContent).not.toContain("The export button belongs beside the filters.");
  fireEvent.click(within(log).getByRole("button", { name: "Thought" }));
  expect(log.textContent).toContain("The export button belongs beside the filters.");
  expect(log.querySelector('[data-kind="retry"]')!.textContent).toContain("retrying (attempt 2 of 3)");
  expect(log.querySelector('[data-kind="note"]')!.textContent).toContain("Rovara is running the code review on the change.");
  expect(screen.getByTestId("activity-state").textContent).toBe("The session has ended.");
 });

 it("keeps prompts and raw arguments behind Details, and shows Code's redaction as it came", async () => {
  const f = fakeHost(onlyActivity(async () => page([
   ev(1, "progress", say("user", PROMPT)),
   toolStart(2, "t1", "bash", { command: "curl -H 'Authorization: Bearer [REDACTED]' https://api.example.com" }), toolEnd(3, "t1", "bash", 300, "token=[REDACTED]"),
   ev(4, "progress", { message: "Path not found: /mnt/workspace/repo/secret-repo/.env" }),
  ])));
  renderActivity(f.host);
  const log = await screen.findByTestId("activity-log");
  await waitFor(() => { expect(log.querySelectorAll('[data-kind="tool"]')).toHaveLength(1); });
  // Folded: neither the prompt, the arguments, the output nor a machine path is drawn.
  for (const hidden of ["Secret rules", "Authorization", "[REDACTED]", "/mnt/workspace", "secret-repo"]) expect(log.textContent).not.toContain(hidden);
  expect(log.textContent).toContain("Rovara gave the agent its instructions.");
  expect(log.textContent).toContain("The agent checked for a file that isn't in the project.");
  for (const fold of within(log).getAllByRole("button", { name: "Details" })) fireEvent.click(fold);
  // Opened, the text is exactly what Code sent, its redaction kept.
  expect(log.textContent).toContain("Bearer [REDACTED]");
  expect(log.textContent).toContain("token=[REDACTED]");
  expect(log.textContent).not.toMatch(/Bearer (?!\[REDACTED\])\S/u);
 });

 it("shows approvals from the task's timeline and a person's message to the agent in their words", async () => {
  const steer = messageFixture({ messageId: "msg_aaaaaaaaaaaaaaaaaaaa", kind: "steer", text: "Keep the button for admins only." });
  const approval = { eventId: "evt_aaaaaaaaaaaaaaaaaaaaaaaa", sessionId: SESSION_FIXTURE_ID, type: "status", at: "2026-12-12T10:00:00.500Z", actor: { kind: "member", developerId: "a".repeat(64), name: "Priya" }, text: "Priya approved the plan." };
  const stepLine = { eventId: "evt_bbbbbbbbbbbbbbbbbbbbbbbb", sessionId: SESSION_FIXTURE_ID, type: "step", at: AT, codeKind: "status", text: "Task · running" };
  const f = fakeHost(async request => {
   const path = new URL(request.path, "https://cell.example").pathname;
   if (path.endsWith("/activity")) return page([ev(1, "progress", say("user", steer.text)), ev(2, "progress", say("assistant", "Done."))]);
   if (path === "/v1/app/me") return { status: 200, body: meFixture() };
   if (path.endsWith("/messages")) return { status: 200, body: { messages: [steer] } };
   if (path.endsWith("/events")) return { status: 200, body: { events: [stepLine, approval] } };
   return NOT_FOUND;
  });
  renderActivity(f.host);
  const log = await screen.findByTestId("activity-log");
  await waitFor(() => { expect(log.querySelector('[data-kind="event"]')?.textContent).toContain("Priya approved the plan."); });
  await waitFor(() => { expect(log.querySelector('[data-kind="steer"]')?.textContent).toContain("You told the agent: Keep the button for admins only."); });
  // The step's own status line is not said twice.
  expect(log.textContent).not.toContain("Working on the task · running");
 });
});

describe("following the newest line", () => {
 it("starts at the newest line, follows while the end is on screen, and once scrolled up counts what came in, with a jump back down", async () => {
  const observers: Array<(entries: Array<{ isIntersecting: boolean }>) => void> = [];
  vi.stubGlobal("IntersectionObserver", class { constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) { observers.push(callback); } observe(): void { /* the test says what is on screen */ } disconnect(): void { /* nothing to stop */ } });
  const scrolled = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
  let more: ActivityEvent[] = [];
  const f = fakeHost(onlyActivity(async request => {
   const after = new URL(request.path, "https://cell.example").searchParams.get("after");
   return after === null ? page([RUN[1]!], { cursor: "c1", active: true }) : page(more, { cursor: "c2", active: true });
  }));
  const ui = renderActivity(f.host);
  try {
   const log = await screen.findByTestId("activity-log");
   const onScreen = (visible: boolean) => { act(() => { for (const observer of observers) observer([{ isIntersecting: visible }]); }); };
   // Opened with Live already on, the page starts at the newest line.
   expect(scrolled).toHaveBeenCalledWith({ block: "end" });
   onScreen(true);
   scrolled.mockClear();
   more = [toolStart(3, "t1", "read", { path: "a.ts" })];
   await waitFor(() => { expect(log.querySelectorAll('[data-kind="tool"]')).toHaveLength(1); }, { timeout: 5_000 });
   expect(scrolled).toHaveBeenCalledWith({ block: "end" });
   expect(screen.queryByTestId("activity-jump")).toBeNull();
   // The person scrolls up: new lines are counted, the page stays put.
   onScreen(false);
   scrolled.mockClear();
   more = [toolEnd(4, "t1", "read", 20, "x"), toolStart(5, "t2", "bash", { command: "ls" }), toolStart(6, "t3", "grep", { pattern: "csv" })];
   const jump = await screen.findByTestId("activity-jump", undefined, { timeout: 5_000 });
   expect(jump.textContent).toBe("2 new updates ↓");
   expect(scrolled).not.toHaveBeenCalled();
   fireEvent.click(jump);
   expect(scrolled).toHaveBeenCalledWith({ block: "end", behavior: "smooth" });
   expect(screen.queryByTestId("activity-jump")).toBeNull();
  } finally { ui.unmount(); }
 }, 15_000);
});

describe("a reader without access", () => {
 it("sees nothing at all, and nothing else is read for them", async () => {
  const f = fakeHost(async () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: "You can't see this session." } } }));
  renderActivity(f.host);
  await waitFor(() => { expect(f.request).toHaveBeenCalled(); });
  await waitFor(() => { expect(screen.queryByTestId("task-view-activity")).toBeNull(); });
  expect(document.body.textContent).toBe("");
  expect(f.request.mock.calls.every(([request]) => request.path.includes("/activity"))).toBe(true);
 });
});
