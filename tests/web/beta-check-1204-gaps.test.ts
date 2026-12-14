// @vitest-environment jsdom
// The small gaps of the 1204 beta check: G1204-39 (a clicked decision button says it is working), G1204-43 (a repeated plan-check sentence is said once),
// G1204-47 (a failed task in the Work panel), G1204-49 (the setup failure box), G1204-38 (the rail's long lines).
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { DecisionCard, type DecisionCardActions } from "../../packages/ui/src/design/DecisionCard.js";
import { DecisionProblems, distinctProblems } from "../../packages/ui/src/design/DecisionProblems.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { SessionHeader } from "../../packages/ui/src/screens/session/SessionHeader.js";
import { sessionFixture } from "./support/session-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { renderUi } from "./support/render.js";

it("G1204-39 the clicked Approve button shows a spinner and 'Approving…' while the decision is being sent, once", async () => {
 const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
 const decision = readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views["approve_plan_with_choices"]))[0]!;
 let finish!: () => void;
 const pending = new Promise<void>(resolve => { finish = resolve; });
 const actions = {
  onOpenEvidence: vi.fn(async () => undefined),
  onApprove: vi.fn<DecisionCardActions["onApprove"]>(async () => { await pending;return { kind: "decided", outcome: "approved" }; }),
  onReject: vi.fn<DecisionCardActions["onReject"]>(async () => ({ kind: "decided", outcome: "rejected" })),
  onStale: vi.fn(),
 } satisfies DecisionCardActions;
 const { host } = fakeHost();
 renderUi(h(MemoryRouter, null, h(AppHostProvider, { host, children: h(DecisionCard, { decision, actions, pane: {} }) })));
 const approve = screen.getByRole<HTMLButtonElement>("button", { name: "Approve" });
 fireEvent.click(screen.getByRole("checkbox", { name: /I agree Rovara may spend up to \$5.00/u }));
 expect(approve.querySelector("[data-rv-spinner]")).toBeNull();
 fireEvent.click(approve);
 expect(approve.textContent).toBe("Approving…");
 expect(approve.querySelector("[data-rv-spinner]")).not.toBeNull();
 expect(approve.getAttribute("aria-busy")).toBe("true");
 fireEvent.click(approve);
 expect(actions.onApprove).toHaveBeenCalledTimes(1);
 await act(async () => { finish();await pending; });
});

it("G1204-43 says a repeated sentence once, with the stronger label", () => {
 const point = (text: string, severity: string) => ({ text, severity });
 expect(distinctProblems(["Note: No CI checks.", "Why not"], [point("No CI checks.", "note")])).toEqual({ lines: ["Why not"], points: [point("No CI checks.", "note")] });
 expect(distinctProblems([], [point("Same.", "note"), point("Same.", "blocking"), point("Other.", "note")]).points.map(entry => entry.severity + ":" + entry.text)).toEqual(["blocking:Same.", "note:Other."]);
 const group = { tab: undefined, title: "Why this needs a look", lines: ["Note: No CI checks."] } as never;
 renderUi(h(MantineDesktopArea, { children: h(DecisionProblems, { details: [group], tab: undefined, points: [point("No CI checks.", "note")] }) }));
 const text = document.body.textContent ?? "";
 expect(text.split("No CI checks.").length - 1).toBe(1);
 expect(text).toContain("Worth a look: No CI checks.");
 expect(text).not.toContain("Note:");
});

it("G1204-55 the header's status says Running once, not as the chip and again as hidden text", () => {
 renderUi(h(SessionHeader, { session: sessionFixture({ status: "running" }), onAction: () => undefined, chipState: "running" }));
 const status = screen.getByTestId("session-status");
 expect((status.textContent ?? "").split("Running").length - 1).toBe(1);
 expect(status.querySelector(".rv-session-status-text")).toBeNull();
});
