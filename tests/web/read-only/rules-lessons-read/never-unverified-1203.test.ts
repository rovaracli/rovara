// @vitest-environment jsdom
// Never quietly unverified: How we work's Check step says when Rovara has no test or check it can run for the project, and lists the CI steps it could not read.
import { describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { HOW_WE_WORK_NO_CHECKS_WORDS, HowWeWorkStageSchema, HowWeWorkViewReaderSchema } from "@agentx/contracts/web";
import { howWeWorkView } from "../../support/how-we-work-view.js";
import { mount } from "./mount.js";
import { bodies, responder } from "./fixtures.js";

const CHECK = "/app/projects/payments?tab=how-we-work&step=check";
const UNREAD = "payments: one step in .github/workflows/ci.yml was not read, because it's a shell script rather than a single command.";
const GITLAB = "payments: .gitlab-ci.yml was not read. Rovara reads GitHub Actions files only for now.";
function withCoverage(coverage: { runnable?: boolean; unread: string[] } | undefined) {
 const data = bodies(), view = howWeWorkView();
 data.how = HowWeWorkViewReaderSchema.parse({ ...view, stages: view.stages.map(stage => stage.id !== "check" ? stage : { ...stage, ...(coverage === undefined ? {} : { checkCoverage: coverage }) }) });
 return data;
}

describe("the Check step's coverage", () => {
 it("says the project has nothing Rovara can run, in the owner's words, with the unread CI steps listed", async () => {
  mount(CHECK, responder(withCoverage({ runnable: false, unread: [UNREAD, GITLAB] })));
  const panel = await screen.findByRole("region", { name: "5 · Check" });
  expect(within(panel).getByTestId("check-no-checks").textContent).toBe("Not verified automatically. " + HOW_WE_WORK_NO_CHECKS_WORDS);
  expect(HOW_WE_WORK_NO_CHECKS_WORDS).toBe("No checks are set up for this project, so Rovara can't verify results automatically. During the task it will look for the repo's tests and run them, and add tests for the change if there are none.");
  expect(within(panel).queryByRole("link", { name: "Set up checks" })).toBeNull();
  expect(within(within(panel).getByTestId("check-unread")).getAllByRole("listitem").map(item => item.textContent)).toEqual([UNREAD, GITLAB]);
 });
 it("offers a Set up checks link to the Environment page only to a person who may edit the project", async () => {
  mount(CHECK, responder(withCoverage({ runnable: false, unread: [] })), undefined, { canEdit: true });
  const link = within(await screen.findByTestId("check-no-checks")).getByRole("link", { name: "Set up checks" });
  expect(link.getAttribute("href")).toContain("tab=environment");
 });
 it("lists the unread steps without the warning when Rovara can run a check", async () => {
  mount(CHECK, responder(withCoverage({ runnable: true, unread: [UNREAD] })));
  const panel = await screen.findByRole("region", { name: "5 · Check" });
  expect(within(panel).queryByTestId("check-no-checks")).toBeNull();
  expect(within(panel).getByTestId("check-unread").textContent).toContain("one step in .github/workflows/ci.yml was not read");
 });
 it("says nothing when the coverage is not served, or open (Code could not tell)", async () => {
  mount(CHECK, responder(withCoverage(undefined)));
  const panel = await screen.findByRole("region", { name: "5 · Check" });
  expect(within(panel).queryByTestId("check-no-checks")).toBeNull();
  expect(within(panel).queryByTestId("check-unread")).toBeNull();
 });
 it("only the Check step carries it", async () => {
  mount("/app/projects/payments?tab=how-we-work&step=build", responder(withCoverage({ runnable: false, unread: [UNREAD] })));
  const panel = await screen.findByRole("region", { name: "4 · Build" });
  expect(within(panel).queryByTestId("check-no-checks")).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: "Check" }));
  expect(await screen.findByTestId("check-no-checks")).toBeTruthy();
 });
 it("the contract refuses a coverage with an unknown field or too many unread steps", () => {
  const stage = howWeWorkView().stages.find(entry => entry.id === "check")!;
  expect(HowWeWorkStageSchema.safeParse({ ...stage, checkCoverage: { runnable: false, unread: [], extra: 1 } }).success).toBe(false);
  expect(HowWeWorkStageSchema.safeParse({ ...stage, checkCoverage: { unread: Array.from({ length: 21 }, (_, index) => "step " + String(index)) } }).success).toBe(false);
  expect(HowWeWorkStageSchema.safeParse({ ...stage, checkCoverage: { unread: ["a"] } }).success).toBe(true);
 });
});
