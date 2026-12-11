// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import { mount } from "./mount.js";
import { bodies, responder } from "./fixtures.js";

describe("REVIEW-1 How we work read hierarchy", () => {
 it("keeps the approved read regions in order and leaves out facts this read does not report", async () => {
  mount();
  const follows = await screen.findByRole("heading", { name: "1. Rules" });
  const design = await screen.findByRole("heading", { name: "Design review" });
  expect(follows.compareDocumentPosition(design) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Instructions from the repo" })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Plan self-check" })).toBeNull();
  expect(await screen.findByText("On for new tasks")).toBeTruthy();
  expect(screen.queryByText(/We found AGENTS.md/)).toBeNull();
 });
 for (const [mode, expected] of [["always", "On for new tasks"], ["auto", "When the task needs design decisions"], ["never", "Off for new tasks"]] as const) {
  it("reads design review " + mode + " from the current playbook", async () => {
   const data = bodies();data.playbook.playbook.designReview!.mode = mode;
   mount(undefined, responder(data));
   expect(await screen.findByText(expected)).toBeTruthy();
   expect(screen.queryByText("Use company default · effective On")).toBeNull();
  });
 }
 it("uses company availability before a stored design-review setting", async () => {
  const data = bodies();data.playbook.designReviewAllowed = false;
  mount(undefined, responder(data));
  expect(await screen.findByText("Not enabled for this company.")).toBeTruthy();
  expect(screen.queryByText("On for new tasks")).toBeNull();
 });
 it("does not infer design review from a playbook without the setting, and leaves the row out", async () => {
  const data = bodies();delete data.playbook.playbook.designReview;
  mount(undefined, responder(data));
  await screen.findByRole("heading", { name: "1. Rules" });
  await waitFor(() => expect(screen.queryByRole("heading", { name: "Design review" })).toBeNull());
  expect(screen.queryByText("On for new tasks")).toBeNull();
  expect(screen.queryByText(/can.t tell yet/i)).toBeNull();
 });
 it("hides the design review row when playbook settings are not offered, with no Load again", async () => {
  const answer = responder();mount(undefined, async r => r.path.endsWith("/playbook") ? { status: 501, body: {} } : answer(r));
  await screen.findByRole("heading", { name: "1. Rules" });
  await waitFor(() => expect(screen.queryByRole("heading", { name: "Design review" })).toBeNull());
  expect(screen.queryByText(/can.t tell yet/i)).toBeNull();
  expect(screen.queryByRole("button", { name: "Load again" })).toBeNull();
  expect(screen.queryByText("On for new tasks")).toBeNull();
 });
 it("R1 drops previously read design-review facts after an access refusal", async () => {
  let fail = false;const answer = responder();
  const view = mount(undefined, async r => fail && r.path.endsWith("/playbook") ? { status: 403, body: {} } : answer(r));
  await screen.findByText("On for new tasks");fail = true;
  await act(async () => { await view.query.invalidateQueries(); });
  expect(await screen.findByText("Rovara couldn’t read this section")).toBeTruthy();
  expect(screen.queryByText("On for new tasks")).toBeNull();
  const settings = screen.getByRole("region", { name: "Design review" });
  expect(within(settings).getByRole("button", { name: "Load again" })).toBeTruthy();
 });
});
