// @vitest-environment jsdom
// LOCK-REASON-1202: a locked Approve shows its reason as visible text in the same wrapper as the button (never only as a hover title), on the list card and in the pane.
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { DecisionCard } from "../../packages/ui/src/design/DecisionCard.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";

const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const none = { kind: "decided" as const, outcome: "approved" as const };
const actions = () => ({ onOpenEvidence: vi.fn(async () => undefined), onApprove: vi.fn(async () => none), onReject: vi.fn(async () => none), onRequestChanges: vi.fn(async () => none), onChoose: vi.fn(async () => undefined), onStale: vi.fn() });

for (const pane of [false, true]) {
 it(`LOCK-REASON-1202 ${pane ? "in the pane" : "on the card"}: the reason is visible text beside the disabled Approve, not a title`, () => {
  const { host } = fakeHost();
  const decision = readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views["approve_dependency"]))[0]!;
  renderUi(h(MemoryRouter, null, h(AppHostProvider, { host, children: h(DecisionCard, { decision, actions: actions() as never, ...(pane ? { pane: {} } : {}) }) })));
  const approve = screen.getByRole<HTMLButtonElement>("button", { name: "Approve" });
  expect(approve.disabled).toBe(true);
  expect(approve.getAttribute("title")).toBeNull();
  const reason = screen.getByText("Locked: Open the evidence for this version before approving.");
  expect(reason.closest(".rv-button-with-reason")).toBe(approve.closest(".rv-button-with-reason"));
  expect(reason.textContent).not.toBe("");
 });
}
