// @vitest-environment jsdom
import type { TaskMoneyV1 } from "../../packages/contracts/src/task-money.js";
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { SessionHeader } from "../../packages/ui/src/screens/session/SessionHeader.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { sessionFixture } from "./support/session-fixture.js";
it("shows stable task identity, real status, money and execution location", () => {
 const view = sessionFixture();const f = renderUi(h(SessionHeader, { session: view, onAction: () => undefined }));
 expect(screen.getByRole("heading", { name: "Fix duplicate refunds", level: 1 })).toBeTruthy();expect(screen.getByText("Payments expert")).toBeTruthy();expect(screen.getByText("on Priya's MacBook")).toBeTruthy();expect(screen.getByText("offline")).toBeTruthy();expect(screen.getByRole("img", { name: "Running" })).toBeTruthy();expect(screen.getByText("Cost unavailable")).toBeTruthy();expect(screen.queryByText("$1.20")).toBeNull();expect(screen.queryByText("Paid by payments")).toBeNull();f.unmount();
});
it("offers follow and sharing only from explicit server actions", () => {
 const view = sessionFixture({ you: { level: "view", owner: false, following: false, actions: ["watch"] } });const f = renderUi(h(SessionHeader, { session: view, onAction: () => undefined }));
 expect(screen.getByRole("button", { name: "Follow" })).toBeTruthy();expect(screen.queryByRole("button", { name: "Share" })).toBeNull();expect(screen.queryByRole("button", { name: "Take over" })).toBeNull();f.unmount();
 const other = renderUi(h(SessionHeader, { session: sessionFixture(), onAction: () => undefined }));expect(screen.getByRole("button", { name: "Share" })).toBeTruthy();other.unmount();
});
it("shows the owner-left words as plain text, never as HTML or Markdown", () => {
 const words = "<b>Priya</b> **left** the project";
 const f = renderUi(h(SessionHeader, { session: sessionFixture({ you: { level: "view", owner: false, following: false, actions: ["watch"], ownerLeft: words } }), onAction: () => undefined }));
 const node = screen.getByTestId("session-owner-left");expect(node.textContent).toBe(words);expect(node.querySelector("b")).toBeNull();expect(node.querySelector("strong")).toBeNull();f.unmount();
 renderUi(h(SessionHeader, { session: sessionFixture(), onAction: () => undefined }));expect(screen.queryByTestId("session-owner-left")).toBeNull();
});
it("shows at most five named viewers and the remaining count", () => { const session = sessionFixture({ viewingNow: Array.from({ length: 7 }, (_, i) => ({ developerId: String(i).repeat(64), name: "Viewer " + i })) });const f = renderUi(h(SessionHeader, { session, onAction: () => undefined }));expect(screen.getByRole("group", { name: "7 people viewing" }).querySelectorAll('[data-avatar]')).toHaveLength(5);expect(screen.getByText("+2")).toBeTruthy();f.unmount(); });
for (const theme of ["light", "dark"] as const) it("keeps the task header accessible in " + theme, async () => { const f = renderUi(h(SessionHeader, { session: sessionFixture(), onAction: () => undefined }), { theme });await expectNoAxeViolations(f.container);f.unmount(); });

it("renders provisional task money instead of legacy spend and inferred payer", async () => {
 const { readFileSync } = await import("node:fs");
 const money = (JSON.parse(readFileSync("contracts/shared/task-money.v1.json", "utf8")) as { examples: TaskMoneyV1[] }).examples[0]!;
 const f = renderUi(h(SessionHeader, { session: sessionFixture({ money }), onAction: () => undefined }));
 expect(screen.getByText("under $0.01 (not yet confirmed)")).toBeTruthy();
 expect(screen.queryByText("$1.20")).toBeNull();
 f.unmount();
});
it("absent money never displays legacy dollars", () => {
 const view = renderUi(h(SessionHeader, { session: sessionFixture(), onAction: () => undefined }));
 expect(screen.queryByText("$1.20")).toBeNull();
 expect(screen.queryByText("Cost unavailable")).not.toBeNull();
 view.unmount();
});

it("shows the money stop limit only when supplied, independently of legacy limits", async () => {
 const { readFileSync } = await import("node:fs");
 for (const limit of [12_000_000, 0, undefined]) {
  const money = (JSON.parse(readFileSync("contracts/shared/task-money.v1.json", "utf8")) as { examples: TaskMoneyV1[] }).examples[0]!;
  money.stop.taskMaximumMicros = limit === undefined ? { state: "unavailable", reason: "not_measured" } : { state: "available", value: limit };
  const view = renderUi(h(SessionHeader, { session: sessionFixture({ money, cost: { spentUsd: 999, runLimitUsd: 999, payer: { kind: "member", name: "Legacy" } } }), onAction: () => undefined }));
  expect(view.container.textContent).not.toContain("$999.00");
  if (limit === undefined) expect(view.container.textContent).not.toContain(" of ");
  else expect(view.container.textContent).toContain(limit === 0 ? " · Task limit $0.00" : " · Task limit $12.00");
  view.unmount();
 }
});
