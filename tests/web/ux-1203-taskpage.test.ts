// @vitest-environment jsdom
// UX-1203 task page: no stray "When , " in the plan's acceptance lines, a review's "is running" line over once the review is over, exploration misses and retried failures read as
// neutral (not red errors) without hiding anything, the old product name never shown, and one cost line on the session page.
import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import type { SessionActivityItem } from "@agentx/contracts/web";
import { criterionLine } from "../../packages/ui/src/screens/session/stream/RailPanels.js";
import { ToolCallLine } from "../../packages/ui/src/screens/session/stream/ToolCallLine.js";
import { isNotFoundMiss, retriedFailures } from "../../packages/ui/src/screens/session/stream/critic-text.js";
import { activityKey, finishedReviewItems, plainEventText, plainNote } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { costLine, estimateRange } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

type Tool = Extract<SessionActivityItem, { kind: "tool" }>;
const tool = (sequence: number, name: string, status: Tool["status"], result?: string, operationId = "op-1"): Tool => ({ kind: "tool", operationId, sequence, at: "2026-12-03T10:00:00.000Z", toolCallId: "c" + String(sequence), name, args: "{}", status, ...(result === undefined ? {} : { result }) });
const note = (sequence: number, text: string, operationId = "op-1"): SessionActivityItem => ({ kind: "note", operationId, sequence, at: "2026-12-03T10:00:00.000Z", text });
const step = (operationId: string, status: string): SessionActivityItem => ({ kind: "step", operationId, sequence: 0, at: "2026-12-03T10:00:00.000Z", label: "review", status });

it("GAP-3 leaves the When prefix off an acceptance line whose condition is empty", () => {
 expect(criterionLine("", "README.md ends with the line")).toBe("README.md ends with the line");
 expect(criterionLine("   ", "README.md ends with the line")).toBe("README.md ends with the line");
 expect(criterionLine("a seller opens the page", "the summary shows")).toBe("When a seller opens the page, the summary shows");
});

it("GAP-1 shows the product as Rovara in progress lines, old saved ones included", () => {
 expect(plainNote("AgentX is running the security review on this candidate.", false)).toBe("Rovara is running the security review on the change.");
 expect(plainNote("Remote AgentX worker is running (3 progress events received).")).toBe("Remote Rovara worker is running (3 progress events received).");
 expect(plainEventText("AgentX is running the code review on this candidate.")).toBe("Rovara is running the code review on the change.");
});

it("GAP-2 tells a review's progress line as over once the review is over, and keeps it live while it runs", () => {
 const code = "Rovara is running the code review on this candidate.", security = "AgentX is running the security review on this candidate.";
 expect(plainNote(code, false)).toBe("Rovara is running the code review on the change.");
 expect(plainNote(code, true)).toBe("Rovara ran the code review on the change.");
 expect(plainEventText(security, true)).toBe("Rovara ran the security review on the change.");
 // Running: the only milestone is the open step, so the newest review line stays live.
 const running = [step("op-1", "RUNNING"), note(1, code), tool(2, "read", "done")];
 expect(finishedReviewItems(running, false).size).toBe(0);
 // The security review started: the code review line is over, the newest is still live.
 const second = [step("op-1", "RUNNING"), note(1, code), tool(2, "read", "done"), note(3, security)];
 expect([...finishedReviewItems(second, false)]).toEqual([activityKey(second[1]!)]);
 // The step ended, or the session did: both are over.
 expect(finishedReviewItems([step("op-1", "SUCCEEDED"), note(1, code)], false).size).toBe(1);
 expect(finishedReviewItems(running, true).size).toBe(1);
 // Another step's later line ends it too.
 expect(finishedReviewItems([step("op-1", "RUNNING"), note(1, code), step("op-2", "RUNNING")], false).size).toBe(1);
});

it("GAP-5 sorts a not-found look-up and a retried failure from a real error", () => {
 expect(isNotFoundMiss("ls", "Path not found: /mnt/workspace/.github")).toBe(true);
 expect(isNotFoundMiss("find", "ENOENT: no such file or directory, scandir '.github'")).toBe(true);
 expect(isNotFoundMiss("bash", "E902 No such file or directory")).toBe(false);
 expect(isNotFoundMiss("read", "permission denied")).toBe(false);
 const items = [tool(1, "bash", "failed", "E902 No such file or directory"), tool(2, "bash", "done", "ok"), tool(3, "bash", "failed", "boom"), tool(4, "edit", "failed", "no match", "op-2"), tool(5, "edit", "done", "ok", "op-3")];
 expect([...retriedFailures(items)]).toEqual([activityKey(items[0]!)]);
});

const draw = (item: Tool, retried: boolean) => h(MantineDesktopArea, { children: h(ToolCallLine, { item, retried }) });

it("GAP-5 draws a not-found miss and a retried failure grey with their words, and a real failure as it was", () => {
 const miss = renderUi(draw(tool(1, "ls", "failed", "Path not found: /mnt/workspace/.github"), false));
 expect(screen.getByText("Not found", { exact: false }).textContent).toContain("Not found");
 expect(document.body.textContent).not.toContain("Failed");
 expect(document.body.textContent).toContain("The agent checked for a file that isn't in the project.");
 miss.unmount();
 const retried = renderUi(draw(tool(2, "bash", "failed", "E902 No such file or directory"), true));
 expect(document.body.textContent).toContain("Failed, then retried");
 expect(document.body.textContent).toContain("E902 No such file or directory");
 retried.unmount();
 renderUi(draw(tool(3, "bash", "failed", "tsc exit 2"), false));
 expect(document.body.textContent).toContain("Failed");
 expect(document.body.textContent).not.toContain("Failed, then retried");
});

const money = (spent: number, limit: number | undefined) => ({ version: 1, taskId: "t", currency: "USD", revision: 1, asOf: "2026-12-03T10:00:00.000Z", state: "current", finality: "provisional", terminal: false,
 spentMicros: { state: "available", value: spent }, stop: { taskMaximumMicros: limit === undefined ? { state: "unavailable" } : { state: "available", value: limit } }, unpricedCalls: { state: "available", value: 0 }, coverage: { awaitingUsageCalls: 0 } }) as never;

it("GAP-4 tells spent so far, the limit and the estimate on one line, and only what was served", () => {
 expect(estimateRange({ lowUsd: 0.5, highUsd: 2 })).toBe("usually about $0.50, up to $2.00");
 expect(estimateRange({ lowUsd: 0.5 })).toBeUndefined();
 expect(costLine(money(1_230_000, 5_000_000), { lowUsd: 0.5, highUsd: 2 })).toBe("Cost: About $1.23 so far · limit $5.00 (estimate usually about $0.50, up to $2.00)");
 expect(costLine(money(1_230_000, 5_000_000), undefined)).toBe("Cost: About $1.23 so far · limit $5.00");
 expect(costLine(undefined, { lowUsd: 1, highUsd: 3, runLimitUsd: 4 })).toBe("Cost unavailable · limit $4.00 (estimate usually about $1.00, up to $3.00)");
 expect(costLine(undefined, undefined)).toBeUndefined();
 expect(costLine(money(20_000, undefined), undefined)).toBe("Cost: About $0.02 so far");
});

it("LIMIT-001 a task a limit stopped tells its spend as 'about', at cent precision, beside the limit", () => {
 const ended = (spent: number, limit: number) => ({ ...(money(spent, limit) as unknown as object), terminal: true, finality: "final" }) as never;
 expect(costLine(ended(22_765, 10_000), undefined, true, false, true)).toBe("Cost: about $0.02 · limit $0.01");
 expect(costLine(ended(22_765, 10_000), undefined, true, false, false)).toBe("Cost: $0.02 · limit $0.01");
 expect(costLine(money(22_765, 10_000), undefined, true, false, true)).toBe("Cost: About $0.02 so far · limit $0.01");
 expect(costLine(ended(7_000, 10_000), undefined, true, false, true)).toBe("Cost: under $0.01 · limit $0.01");
 expect(costLine(undefined, undefined, true, false, true)).toBeUndefined();
});

// Wired into the session page: the cost line sits under the title, and a finished review's "is running" line reads as past in the stream.
it("GAP-2 GAP-4 the session page shows the cost line and a finished review's line in the past", async () => {
 const { createMemoryRouter, RouterProvider } = await import("react-router");
 const { QueryClientProvider } = await import("@tanstack/react-query");
 const { AppHostProvider } = await import("../../packages/ui/src/host.js");
 const { SessionStreamScreen } = await import("../../packages/ui/src/screens/session/stream/SessionStreamScreen.js");
 const { createQueryClient } = await import("../../packages/ui/src/api/query.js");
 const { fakeHost } = await import("./support/fake-host.js");
 const { meFixture } = await import("./support/fixtures.js");
 const { SESSION_FIXTURE_ID } = await import("./support/session-fixture.js");
 const { workspaceFixture } = await import("./support/workspace-fixture.js");
 const { ownerMoney } = await import("./support/pr-feedback-fixture.js");
 const live = workspaceFixture({ status: "succeeded", money: ownerMoney(1_230_000) as never }, { status: "SUCCEEDED", runEstimate: { lowUsd: 0.5, highUsd: 2, runLimitUsd: 6, stopAtUsd: 6, basis: "default", samples: 0 } });
 const evt = (n: number) => "evt_" + String(n).padStart(24, "0"), line = (n: number, text: string) => ({ eventId: evt(n), at: `2026-11-27T10:0${String(n)}:00.000Z`, type: "step", actor: { kind: "agent" }, codeKind: "progress", text });
 const events = [line(1, "AgentX is running the code review on this candidate."), line(2, "The pull request was opened.")];
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events } };
  if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 const cost = await screen.findByTestId("session-cost-line");
 expect(cost.textContent).toMatch(/^Cost: .* · limit \$6\.00 \(estimate usually about \$0\.50, up to \$2\.00\)$/u);
 const log = await screen.findByTestId("session-stream-log");
 await vi.waitFor(() => { expect(log.textContent).toContain("Rovara ran the code review on the change."); });
 expect(log.textContent).not.toContain("AgentX");
 ui.unmount(); router.dispose(); query.clear();
});
