// @vitest-environment jsdom
// The task page's Activity tab with Live on (was #379 "What the agent is doing" on the session page), against a fake host that answers as Cloud's /activity route does: the pages recorded on beta (tests/fixtures/session-activity/beta-pages.json), each
// cut by Cloud's own projection, and hand-made pages for the rest. The panel polls with the cursor, rebuilds the items with the shared formatter, shows every text as text, keeps long arguments, results and
// thinking collapsed, stops when the session ends, and catches up from the last cursor when the tab comes back.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { ActivityEvent, ActivityOperation } from "@agentx/contracts/web";
import { ACTIVITY_EVENTS_KEPT, keepEvents, nextWait, withEveryStep } from "../../packages/ui/src/screens/session/session-activity.js";
import { statusWords, stepWords } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { projectActivity } from "../../packages/cloud-server/src/session-activity-routes.js";
import { fakeHost } from "./support/fake-host.js";
import { renderActivity } from "./support/live-activity.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";

interface Page { operations: ActivityOperation[]; events: ActivityEvent[]; cursor?: string; active: boolean }
const RECORDED = (JSON.parse(readFileSync("tests/fixtures/session-activity/beta-pages.json", "utf8")) as { pages: Page[] }).pages;
const ACTIVITY = `/v1/app/sessions/${SESSION_FIXTURE_ID}/activity`;
const AT = "2026-11-26T10:00:00.000Z";
const OP = { operationId: "op-1", kind: "task", step: "build", status: "RUNNING", createdAt: AT };
const event = (sequence: number, type: string, payload: unknown, operationId = "op-1"): ActivityEvent => ({ operationId, sequence, type, timestamp: `2026-11-26T10:00:${String(sequence).padStart(2, "0")}.000Z`, payload });

type Answer = { status: number; body: unknown };
/** Answers each read in turn (the last one again when they run out), and records the cursor each asked from. */
function setup(answers: Array<Answer | ((after: string | null) => Answer)>) {
  const asked: Array<string | null> = [];
  const f = fakeHost(async request => {
    const url = new URL(request.path, "https://cell.example");
    if (url.pathname !== ACTIVITY) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
    const after = url.searchParams.get("after");
    asked.push(after);
    const next = answers[Math.min(asked.length - 1, answers.length - 1)]!;
    return typeof next === "function" ? next(after) : next;
  });
  const ui = renderActivity(f.host);
  return { f, ui, asked };
}
const ok = (page: Page): Answer => ({ status: 200, body: page });
const hidden = (value: boolean) => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => value ? "hidden" : "visible" });document.dispatchEvent(new Event("visibilitychange")); };
afterEach(() => { hidden(false); });

describe("Activity, Live on: what the agent is doing", () => {
  it("shows the recorded run: a heading for each step, the agent's messages and each tool call with how it ended, reading the second page at once with the first page's cursor", async () => {
    const pages = RECORDED.map(page => projectActivity(page) as unknown as Page);
    const { asked } = setup([ok(pages[0]!), ok({ ...pages[1]!, active: false })]);
    await screen.findByText("The session has ended.");
    expect(asked).toEqual([null, RECORDED[0]!.cursor!]);
    const log = screen.getByTestId("activity-log");
    const steps = [...log.querySelectorAll('[data-kind="step"]')].map(step => (step.textContent ?? "").replace(/^\d\d:\d\d/u, ""));
    expect(steps[0]).toBe("Getting ready · done");
    expect(steps).toContain("Checking the plan · done");
    expect(log.querySelectorAll('[data-kind="tool"][data-status="done"]').length).toBeGreaterThan(10);
    expect(log.querySelectorAll('[data-kind="tool"][data-status="running"]').length).toBe(0);
    expect(log.querySelectorAll('[data-kind="message"]').length).toBeGreaterThan(5);
    // A heading for every step, including the one that sent no events (prepare), in the order they ran.
    expect(steps).toHaveLength(RECORDED[1]!.operations.length);
    expect(steps.map(step => step.split(" · ")[0])).toEqual(RECORDED[1]!.operations.map(operation => stepWords(operation.step ?? operation.kind)));
    expect(statusWords("SUCCEEDED")).toBe("done");
    // What the agent was given (a long prompt) starts folded: not drawn until its Details is pressed.
    const given = log.querySelector<HTMLElement>('[data-kind="given"]')!;
    expect(within(given).getByRole("button", { name: "Details" }).getAttribute("aria-expanded")).toBe("false");
  });

  it("shows every text as text: markup, links and script from the model or the repository are never made into elements", async () => {
    const evil = "<img src=x onerror=alert(1)> [click](javascript:alert(1)) **bold** <script>alert(2)</script>";
    setup([ok({ operations: [OP], events: [
      event(1, "progress", { type: "message_end", message: { role: "assistant", content: [{ type: "text", text: evil }] } }),
      event(2, "tool_start", { type: "tool_execution_start", toolCallId: "t1", toolName: "<b>bash</b>", args: { command: evil } }),
      event(3, "tool_end", { type: "tool_execution_end", toolCallId: "t1", toolName: "<b>bash</b>", isError: false, durationMs: 5, result: { content: [{ type: "text", text: evil }] } }),
      event(4, "progress", { message: "note \u001b[31mred\u001b[0m" }),
    ], active: false })]);
    const log = await screen.findByTestId("activity-log");
    // The agent's prose is markdown without HTML: no image, script or unsafe link is made; the tool's own name and arguments are text behind Details.
    expect(log.querySelector("img, script, a, b")).toBeNull();
    // A link is drawn as its address (the words it dresses it in are never shown).
    expect(log.textContent).toContain("javascript:alert(1)");
    expect(log.textContent).not.toContain("click");
    for (const fold of within(log).getAllByRole("button", { name: "Details" })) fireEvent.click(fold);
    expect(log.querySelector("img, script, a, b")).toBeNull();
    expect(log.textContent).toContain("<b>bash</b>");
    // A terminal escape is shown, not obeyed.
    expect(log.textContent).toContain("[U+001B][31mred");
  });

  it("keeps long arguments, long results and the agent's thinking collapsed, and short ones inline", async () => {
    const longArgs = { path: "src/" + "a".repeat(200) + ".ts" };
    setup([ok({ operations: [OP], events: [
      event(1, "progress", { type: "message_end", message: { role: "assistant", content: [{ type: "thinking", thinking: "I should read the file first." }, { type: "text", text: "Reading the file." }] } }),
      event(2, "tool_start", { type: "tool_execution_start", toolCallId: "t1", toolName: "read", args: longArgs }),
      event(3, "tool_end", { type: "tool_execution_end", toolCallId: "t1", toolName: "read", isError: false, durationMs: 1500, result: { content: [{ type: "text", text: "line 1\nline 2" }] } }),
      event(4, "tool_start", { type: "tool_execution_start", toolCallId: "t2", toolName: "ls", args: { path: "." } }),
      event(5, "tool_end", { type: "tool_execution_end", toolCallId: "t2", toolName: "ls", isError: true, durationMs: 3, result: "ENOENT" }),
    ], active: false })]);
    const log = await screen.findByTestId("activity-log");
    const thought = within(log).getByRole("button", { name: "Thought" });
    expect(thought.getAttribute("aria-expanded")).toBe("false");
    expect(log.textContent).not.toContain("I should read the file first.");
    fireEvent.click(thought);
    expect(log.textContent).toContain("I should read the file first.");
    expect(log.textContent).toContain("Reading the file.");
    const [read, ls] = [...log.querySelectorAll<HTMLElement>('[data-kind="tool"]')];
    expect(read!.getAttribute("data-status")).toBe("done");
    expect(read!.textContent).toContain("Read src/aaaa");
    expect(read!.textContent).toContain("Done · 1.5 s");
    // Raw arguments and the result stay behind Details until pressed.
    expect(read!.textContent).not.toContain("line 1");
    fireEvent.click(within(read!).getByRole("button", { name: "Details" }));
    expect(read!.textContent).toContain("line 1");
    expect(ls!.getAttribute("data-status")).toBe("failed");
    // A look-up that found nothing is the agent exploring, not a task error: grey, with its duration.
    expect(ls!.textContent).toContain("Not found · 3 ms");
    expect(ls!.textContent).toContain("ENOENT");
    expect(ls!.textContent).not.toContain('{"path":"."}');
  });

  it("shows a running tool call, then the same call ended when its end arrives, and stops asking once the session has ended", async () => {
    const start = event(1, "tool_start", { type: "tool_execution_start", toolCallId: "t1", toolName: "bash", args: { command: "npm test" } });
    const end = event(2, "tool_end", { type: "tool_execution_end", toolCallId: "t1", toolName: "bash", isError: false, durationMs: 900, result: { content: [{ type: "text", text: "ok" }] } });
    const { asked, f } = setup([ok({ operations: [OP], events: [start], cursor: "c1", active: true }), ok({ operations: [{ ...OP, status: "SUCCEEDED" }], events: [end], cursor: "c2", active: false })]);
    await waitFor(() => { expect(screen.getByTestId("activity-log").querySelector('[data-status="running"]')).not.toBeNull(); });
    expect(screen.getByTestId("activity-state").textContent).toBe("Live. New steps appear within a few seconds.");
    await screen.findByText("The session has ended.", undefined, { timeout: 3_000 });
    const tools = screen.getByTestId("activity-log").querySelectorAll('[data-kind="tool"]');
    expect(tools).toHaveLength(1);
    expect(tools[0]!.getAttribute("data-status")).toBe("done");
    expect(screen.getByTestId("activity-log").querySelector('[data-kind="step"]')!.textContent).toMatch(/Build · done$/u);
    expect(asked).toEqual([null, "c1"]);
    await new Promise(resolve => setTimeout(resolve, 1_200));
    expect(f.request.mock.calls.filter(([request]) => request.path.includes("/activity"))).toHaveLength(2);
  });

  it("pauses while the tab is in the background and catches up from the last cursor when it comes back", async () => {
    const { asked } = setup([ok({ operations: [OP], events: [event(1, "progress", { message: "Planning." })], cursor: "c1", active: true }), (after) => ok({ operations: [OP], events: after === "c1" ? [event(2, "progress", { message: "Building." })] : [], cursor: "c2", active: false })]);
    await screen.findByText("Planning.");
    hidden(true);
    await new Promise(resolve => setTimeout(resolve, 1_300));
    expect(asked).toEqual([null]);
    expect(screen.getByTestId("activity-state").textContent).toBe("Paused while this tab is in the background.");
    hidden(false);
    await screen.findByText("Building.");
    expect(asked).toEqual([null, "c1"]);
    await screen.findByText("The session has ended.");
  });

  it("a tab opened in the background still reads the first page (never sits on Loading), then waits for the tab to come back before it reads on", async () => {
    hidden(true);
    const { asked } = setup([ok({ operations: [OP], events: [event(1, "progress", { message: "Planning." })], cursor: "c1", active: true }), ok({ operations: [OP], events: [event(2, "progress", { message: "Building." })], cursor: "c2", active: false })]);
    await screen.findByText("Planning.");
    await new Promise(resolve => setTimeout(resolve, 1_300));
    expect(asked).toEqual([null]);
    hidden(false);
    await screen.findByText("Building.");
    expect(asked).toEqual([null, "c1"]);
  });

  it("says so when Code has no activity route yet, shows nothing to someone who can't see the session, and offers Try again when a read is refused", async () => {
    const older = setup([{ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Not yet." } } }]);
    await screen.findByText("Live activity isn't on this Rovara Code yet.");
    older.ui.unmount();
    const theirs = setup([{ status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "That session doesn't exist, or you can't see it." } } }]);
    await waitFor(() => { expect(theirs.asked).toHaveLength(1); });
    await waitFor(() => { expect(screen.queryByTestId("task-view-activity")).toBeNull(); });
    theirs.ui.unmount();
    const refused = setup([{ status: 400, body: { error: { code: "CONFIG_INVALID", message: "the activity cursor is not valid" } } }, ok({ operations: [], events: [], active: true })]);
    await screen.findByText("Couldn't load what the agent is doing.");
    screen.getByRole("button", { name: "Try again" }).click();
    await screen.findByText("Nothing yet. The agent's steps, messages and tool calls appear here as it works.");
    expect(refused.asked).toEqual([null, null]);
  });

  it("heads every listed step once, in the order the steps ran, and keeps a step's items together", () => {
    const ops = [{ ...OP, operationId: "a", step: undefined, kind: "prepare" }, { ...OP, operationId: "b" }, { ...OP, operationId: "c", step: "review" }];
    const items = [{ kind: "step" as const, operationId: "b", sequence: 0, at: AT, label: "build" }, { kind: "note" as const, operationId: "b", sequence: 1, at: AT, text: "n" }, { kind: "step" as const, operationId: "x", sequence: 0, at: AT, label: "Step" }];
    expect(withEveryStep(items, ops).map(item => item.operationId + ":" + item.kind)).toEqual(["a:step", "b:step", "b:note", "c:step", "x:step"]);
  });

  it("paces its reads like the terminal's watch, and keeps each event once, at most the newest ACTIVITY_EVENTS_KEPT", () => {
    expect(nextWait({ events: [], full: true }, 5_000)).toBe(0);
    expect(nextWait({ events: [event(1, "progress", {})], full: false }, 5_000)).toBe(1_000);
    expect(nextWait({ events: [], full: false }, 1_000)).toBe(1_500);
    expect(nextWait({ events: [], full: false }, 4_000)).toBe(5_000);
    const a = event(1, "progress", { message: "a" }), b = event(2, "progress", { message: "b" });
    expect(keepEvents([a], [a, b])).toEqual([a, b]);
    const many = Array.from({ length: ACTIVITY_EVENTS_KEPT }, (_, n) => event(n + 1, "progress", {}, "op-old"));
    const kept = keepEvents(many, [b]);
    expect(kept).toHaveLength(ACTIVITY_EVENTS_KEPT);
    expect(kept.at(-1)).toBe(b);
    expect(kept[0]!.sequence).toBe(2);
  });
});
