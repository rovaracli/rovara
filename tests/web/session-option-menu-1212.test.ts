// @vitest-environment jsdom
// Beta matrix 12-12 (R1212-36): typing a project name in the Give-work picker and choosing quickly took the FIRST row of the unfiltered list. What is typed decides the list and the highlighted row, and Enter picks the highlighted match.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { SessionOptionMenu } from "../../packages/ui/src/screens/session/SessionOptionMenu.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const OPTIONS = [{ value: "e2e-ci-gated-x8zn3e", label: "e2e-ci-gated-x8zn3e" }, { value: "fx-node-small", label: "fx-node-small" }, { value: "fx-orders-ui-ygt09v", label: "fx-orders-ui-ygt09v" }];
function draw(onChange: (value: string) => void) {
 renderUi(h(MantineDesktopArea, null, h(SessionOptionMenu, { label: "Project", emptyLabel: "Choose project", icon: null, options: OPTIONS, value: null, onChange, searchable: true })));
}

describe("the project picker", () => {
 it("lists only what was typed, and Enter picks the first match, never the first row of the unfiltered list", async () => {
  const picked = vi.fn();
  draw(picked);
  fireEvent.click(screen.getByRole("combobox", { name: /^Project: / }));
  const search = await screen.findByLabelText("Search projects");
  fireEvent.change(search, { target: { value: "fx-orders" } });
  await waitFor(() => { expect(screen.getAllByRole("option", { hidden: true }).map(option => option.textContent)).toEqual(["fx-orders-ui-ygt09v"]); });
  fireEvent.keyDown(search, { key: "Enter" });
  expect(picked).toHaveBeenCalledTimes(1);
  expect(picked).toHaveBeenCalledWith("fx-orders-ui-ygt09v");
 });
 it("Enter with no match, or with nothing typed, picks nothing", async () => {
  const picked = vi.fn();
  draw(picked);
  fireEvent.click(screen.getByRole("combobox", { name: /^Project: / }));
  const search = await screen.findByLabelText("Search projects");
  fireEvent.keyDown(search, { key: "Enter" });
  fireEvent.change(search, { target: { value: "no such project" } });
  fireEvent.keyDown(search, { key: "Enter" });
  expect(picked).not.toHaveBeenCalled();
 });
});
