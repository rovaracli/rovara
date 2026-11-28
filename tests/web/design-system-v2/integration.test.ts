// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import * as design from "../../../packages/ui/src/design/index.js";
import { HeldState } from "../../../packages/ui/src/design/HeldState.js";
import { PageHeader } from "../../../packages/ui/src/design/PageHeader.js";
import { h } from "../support/h.js";
import { renderUi } from "../support/render.js";
afterEach(cleanup);

it("exposes the integrated parts through the shared design entry point", () => {
 for (const name of ["StatusChip", "DecisionFrame", "TaskTimeline", "ConfirmationDialog", "OutcomeNotConfirmed", "MessageDelivery", "HeldState"]) {
  expect(design).toHaveProperty(name, expect.any(Function));
 }
});
it("uses the canonical accessible Unknown chip for held observations", () => {
 renderUi(h(HeldState));
 expect(screen.getByRole("img", { name: "Unknown" }).getAttribute("data-state")).toBe("unknown");
});
it("uses canonical named-waiting chips in the header without losing visible escaping", () => {
 renderUi(h(PageHeader, { title: "Task", status: { state: "waiting_for", waitingFor: "Sam\u202e" } }));
 expect(screen.getByRole("img", { name: "Waiting for Sam[U+202E]" }).getAttribute("data-state")).toBe("waiting_for");
});
