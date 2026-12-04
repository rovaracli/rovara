// @vitest-environment jsdom
// G1204-105: pressing Approve never swaps the card's buttons. The press saves its own request while it is sent, and that save used to read as "an earlier approval is unconfirmed",
// so Approve became a grey "Check" and the card shifted under the cursor (onto "Request changes").
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { DecisionCard, type DecisionCardActions } from "../../packages/ui/src/design/DecisionCard.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { TaskPageBoundary } from "../../packages/ui/src/screens/session/task-page-policy.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const cardOf = (view: string) => readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views[view]))[0]!;

async function press(view: string, pane: boolean) {
 let release: () => void = () => undefined, locked = false;
 const actions: DecisionCardActions = {
  onOpenEvidence: async () => undefined, onReject: async () => ({ kind: "decided", outcome: "rejected" }), onStale: () => undefined,
  // What the real press does: its request is saved (locked) while it is sent, which tells every listener a task action changed.
  onHasUnknownApproval: async () => locked,
  onApprove: () => new Promise(resolve => { locked = true;globalThis.dispatchEvent(new Event("rovara-task-action"));release = () => { locked = false;globalThis.dispatchEvent(new Event("rovara-task-action"));resolve({ kind: "decided", outcome: "approved" }); }; }),
  onRequestChanges: async () => ({ kind: "decided", outcome: "rejected" }),
 };
 const ui = renderUi(h(AppHostProvider, { host: fakeHost(async () => ({ status: 200, body: {} })).host, children: h(MantineDesktopArea, { children: h(MemoryRouter, { children: h(TaskPageBoundary, { children: h(DecisionCard, { decision: cardOf(view), actions, ...(pane ? { pane: {} } : {}) }) }) }) }) }));
 const names = () => screen.getAllByRole("button").map(button => button.textContent?.trim());
 const before = names();
 fireEvent.click(screen.getByRole("button", { name: "Approve" }));
 await waitFor(() => expect(screen.getByRole("button", { name: "Approving…" })).toBeTruthy());
 await act(async () => { await Promise.resolve(); });
 const during = names();
 const approving = screen.getByRole<HTMLButtonElement>("button", { name: "Approving…" });
 const outcome = { before, during, disabled: approving.disabled, check: screen.queryByRole("button", { name: "Check" }) !== null, release };
 return { ui, outcome };
}

for (const [label, view, pane] of [["the stream's card", "approve_plan", false], ["the plan card on the task page", "approve_plan", true]] as const) {
 it("G1204-105 " + label + " keeps the same buttons while Approve is sending: Approving… is disabled, nothing becomes Check", async () => {
  const { ui, outcome } = await press(view, pane);
  expect(outcome.check).toBe(false);
  expect(outcome.disabled).toBe(true);
  expect(outcome.during).toEqual(outcome.before.map(name => (name === "Approve" ? "Approving…" : name)));
  expect(screen.getByRole("button", { name: /Request changes/ })).toBeTruthy();
  await act(async () => { outcome.release(); });
  await waitFor(() => expect(screen.queryByRole("button", { name: "Approving…" })).toBeNull());
  expect(screen.queryByRole("button", { name: "Check" })).toBeNull();
  ui.unmount();
 });
}

// Review of #499: a press that fails gives the card its Approve button back with the error beside it, and a second press while one is sending sends nothing more.
it("G1204-105 a failed Approve is not a stuck 'Approving…': the button returns enabled with the error, and a second press while sending sends one request", async () => {
 let sent = 0, fail: (reason: Error) => void = () => undefined;
 const actions: DecisionCardActions = {
  onOpenEvidence: async () => undefined, onReject: async () => ({ kind: "decided", outcome: "rejected" }), onStale: () => undefined, onRequestChanges: async () => ({ kind: "decided", outcome: "rejected" }),
  onApprove: () => new Promise((_resolve, reject) => { sent += 1;fail = reject; }),
 };
 const ui = renderUi(h(AppHostProvider, { host: fakeHost(async () => ({ status: 200, body: {} })).host, children: h(MantineDesktopArea, { children: h(MemoryRouter, { children: h(TaskPageBoundary, { children: h(DecisionCard, { decision: cardOf("approve_plan"), actions, pane: {} }) }) }) }) }));
 fireEvent.click(screen.getByRole("button", { name: "Approve" }));
 const approving = await screen.findByRole<HTMLButtonElement>("button", { name: "Approving…" });
 fireEvent.click(approving);
 expect(sent).toBe(1);
 await act(async () => { fail(new Error("Rovara could not reach Code.")); });
 await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: "Approve" }).disabled).toBe(false));
 expect(screen.getByText("Rovara could not reach Code.")).toBeTruthy();
 expect(screen.queryByRole("button", { name: "Approving…" })).toBeNull();
 ui.unmount();
});
