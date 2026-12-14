// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { PlanChangeTable } from "../../packages/ui/src/screens/session/PlanChangeFrame.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
afterEach(cleanup);

it("P1: with no served version the proposed plan header never invents one", () => {
 renderUi(h(PlanChangeTable, { facts: { version: undefined, headline: "Retry safely", checks: [], estimate: undefined, taskCount: 0 } }));
 expect(screen.getByRole("columnheader", { name: "Plan · proposed" }).textContent).toBe("Plan · proposed");
});
